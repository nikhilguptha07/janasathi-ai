import asyncio
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from app.core.ai_security import assistant_rate_limiter, extract_client_ip
from app.core.config import Settings, get_settings
from app.core.doc_security import (
    MAX_BATCH_FILES,
    MAX_DOCUMENT_BYTES,
    validate_document_signature,
)
from app.core.security import AuthenticatedCitizen, get_optional_citizen
from app.db.supabase_rest import SupabaseRestClient
from app.schemas.models import (
    DocumentAnalyzeResponse,
    DocumentReadinessRequest,
    DocumentsStatusResponse,
    ExtractedDocumentResult,
    SchemeReadinessResult,
    SupportedLanguage,
)
from app.services.document_analyzer import analyze_single_document, get_document_label
from app.services.readiness_engine import READINESS_DISCLAIMER, compute_scheme_readiness

_GLOBAL_SHORT_CIRCUIT_STATUSES = {
    'missing_key',
    'service_unavailable',
    'quota_exceeded',
    'auth_error',
    'model_not_found',
}

router = APIRouter(prefix='/documents', tags=['Document Intelligence & Readiness'])


async def _load_scheme_and_docs(
    *,
    settings: Settings,
    scheme_slug: str,
) -> tuple[dict, list[dict]]:
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Supabase is not configured on the backend server.',
        )
    client = SupabaseRestClient(settings)
    rows = await client.select(
        'verified_schemes',
        params={
            'select': '*',
            'slug': f'eq.{scheme_slug.strip()}',
            'status': 'eq.published',
            'limit': '1',
        },
    )
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f'Verified scheme "{scheme_slug}" was not found.',
        )
    scheme = rows[0]
    docs = await client.select(
        'required_documents',
        params={
            'select': 'id,scheme_id,document_name,document_code,issuing_authority,notes,is_mandatory,sort_order',
            'scheme_id': f'eq.{scheme["id"]}',
            'order': 'sort_order.asc',
        },
    )
    return scheme, docs


@router.get('/status', response_model=DocumentsStatusResponse)
async def get_documents_status(
    settings: Settings = Depends(get_settings),
) -> DocumentsStatusResponse:
    return DocumentsStatusResponse(
        max_file_size_bytes=MAX_DOCUMENT_BYTES,
        max_batch_files=MAX_BATCH_FILES,
        supported_formats=['PDF', 'JPG', 'JPEG', 'PNG'],
        raw_documents_retained=False,
        gemini_configured=settings.is_gemini_configured,
        gemini_model=settings.gemini_model,
        adaption_configured=settings.is_adaption_configured,
        adaption_model=settings.adaption_model,
    )


@router.post('/analyze', response_model=DocumentAnalyzeResponse)
async def analyze_documents_and_readiness(
    http_request: Request,
    files: list[UploadFile] = File(...),
    ai_consent: bool = Form(default=False),
    scheme_slug: str | None = Form(default=None),
    language: SupportedLanguage = Form(default='en'),
    include_adaption_plan: bool = Form(default=True),
    manual_confirmations: str = Form(default=''),
    _citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> DocumentAnalyzeResponse:
    """
    Validates uploaded PDF/JPG/JPEG/PNG documents (<=10 MB), requires explicit
    consent, extracts ONLY non-sensitive metadata in-memory via Gemini without
    persisting raw files, and deterministically evaluates scholarship readiness.
    """
    if not ai_consent:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Explicit citizen consent (ai_consent=true) is required before temporary AI document analysis.',
        )

    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Please attach at least one PDF, JPG, JPEG, or PNG document.',
        )

    if len(files) > MAX_BATCH_FILES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'At most {MAX_BATCH_FILES} files can be analyzed per batch.',
        )

    client_ip = extract_client_ip(http_request)
    assistant_rate_limiter.check(
        f'docs:{client_ip}',
        max_requests=max(10, settings.ai_rate_limit_requests),
        window_seconds=settings.ai_rate_limit_window_seconds,
    )

    validated_payloads: list[tuple[str, str, bytes]] = []
    for upload in files:
        # Read at most MAX_DOCUMENT_BYTES + 1 bytes cleanly so oversized payloads reject immediately
        raw_bytes = await upload.read(MAX_DOCUMENT_BYTES + 1)
        await upload.close()
        canonical_mime = validate_document_signature(
            filename=upload.filename or 'document',
            declared_content_type=upload.content_type,
            raw_bytes=raw_bytes,
        )
        validated_payloads.append((upload.filename or 'document', canonical_mime, raw_bytes))

    semaphore = asyncio.Semaphore(4)

    async def _bounded_analyze(fname: str, mime_type: str, raw_bytes: bytes):
        async with semaphore:
            return await analyze_single_document(
                settings=settings,
                file_name=fname,
                mime_type=mime_type,
                raw_bytes=raw_bytes,
                language=language,
            )

    # Probe the first file before fanning out the rest of a multi-file upload:
    # if Gemini is globally unavailable (missing key, 503 after retries, quota, auth, 404),
    # short-circuit remaining files cleanly without redundant upstream failures.
    first_fname, first_mime, first_bytes = validated_payloads[0]
    first_outcome = await _bounded_analyze(first_fname, first_mime, first_bytes)
    first_result, first_status, first_notice = first_outcome

    batch_outcomes = [first_outcome]
    if len(validated_payloads) > 1:
        if first_status in _GLOBAL_SHORT_CIRCUIT_STATUSES:
            for fname, mime_type, raw_bytes in validated_payloads[1:]:
                batch_outcomes.append(
                    (
                        ExtractedDocumentResult(
                            file_name=fname,
                            mime_type=mime_type,
                            file_size_bytes=len(raw_bytes),
                            document_type='unreadable',
                            document_label=get_document_label('unreadable', language),
                            confidence='unreadable',
                            manual_review_needed=True,
                            uncertainty_reason=first_result.uncertainty_reason,
                            provider_used=None,
                        ),
                        first_status,
                        first_notice,
                    )
                )
        else:
            remaining_outcomes = await asyncio.gather(
                *(
                    _bounded_analyze(fname, mime_type, raw_bytes)
                    for fname, mime_type, raw_bytes in validated_payloads[1:]
                )
            )
            batch_outcomes.extend(remaining_outcomes)

    analyzed: list[ExtractedDocumentResult] = []
    statuses: list[str] = []
    notices: list[str] = []

    for result, prov_status, prov_notice in batch_outcomes:
        analyzed.append(result)
        statuses.append(prov_status)
        if prov_notice:
            notices.append(prov_notice)

    unique_statuses = set(statuses)
    if unique_statuses == {'ok'}:
        overall_status: str = 'ok'
    elif 'ok' in unique_statuses:
        overall_status = 'partial'
    else:
        # Deterministic priority for uniform non-ok statuses
        for candidate in ('missing_key', 'service_unavailable', 'quota_exceeded', 'timeout', 'provider_error'):
            if candidate in unique_statuses:
                overall_status = candidate
                break
        else:
            overall_status = 'provider_error'

    readiness: SchemeReadinessResult | None = None
    if scheme_slug and scheme_slug.strip():
        scheme, req_docs = await _load_scheme_and_docs(settings=settings, scheme_slug=scheme_slug)
        confirmed_list = [x.strip() for x in manual_confirmations.split(',') if x.strip()]
        readiness = await compute_scheme_readiness(
            settings=settings,
            scheme=scheme,
            required_docs=req_docs,
            analyzed_documents=analyzed,
            manual_confirmations=confirmed_list,
            language=language,
            include_adaption_plan=include_adaption_plan,
        )

    return DocumentAnalyzeResponse(
        disclaimer=READINESS_DISCLAIMER,
        language=language,
        ai_consent_recorded=True,
        raw_documents_retained=False,
        gemini_status=overall_status,  # type: ignore[arg-type]
        gemini_model=settings.gemini_model,
        provider_notice='; '.join(dict.fromkeys(notices)) if notices else None,
        analyzed_documents=analyzed,
        readiness=readiness,
    )


@router.post('/readiness', response_model=SchemeReadinessResult)
async def recalculate_readiness(
    http_request: Request,
    payload: DocumentReadinessRequest,
    _citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> SchemeReadinessResult:
    """
    Recomputes deterministic application readiness and optional Adaption AI preparation
    plan from already-extracted non-sensitive metadata and manual checklist confirmations.
    """
    client_ip = extract_client_ip(http_request)
    assistant_rate_limiter.check(
        f'readiness:{client_ip}',
        max_requests=settings.ai_rate_limit_requests * 2,
        window_seconds=settings.ai_rate_limit_window_seconds,
    )
    scheme, req_docs = await _load_scheme_and_docs(settings=settings, scheme_slug=payload.scheme_slug)
    return await compute_scheme_readiness(
        settings=settings,
        scheme=scheme,
        required_docs=req_docs,
        analyzed_documents=payload.analyzed_documents,
        manual_confirmations=payload.manual_confirmations,
        language=payload.language,
        include_adaption_plan=payload.include_adaption_plan,
    )
