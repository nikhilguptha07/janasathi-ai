from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from app.core.ai_security import assistant_rate_limiter, extract_client_ip
from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedCitizen, get_optional_citizen
from app.db.supabase_rest import SupabaseRestClient
from app.routers.intelligence import _load_citizen_workspace_context
from app.schemas.models import (
    ComparisonReportRequest,
    ReportPreviewResponse,
    ScholarshipReportRequest,
)
from app.services.eligibility_engine import load_verified_scheme_bundle
from app.services.report_pdf import render_comparison_pdf, render_scholarship_readiness_pdf
from app.services.report_service import (
    build_comparison_report_bundle,
    build_comparison_report_preview,
    build_scholarship_report_bundle,
    build_scholarship_report_preview,
)

router = APIRouter(prefix='/reports', tags=['Intelligence & Readiness Reports'])


async def _prepare_single_bundle(
    http_request: Request,
    payload: ScholarshipReportRequest,
    citizen: AuthenticatedCitizen | None,
    settings: Settings,
):
    client_ip = extract_client_ip(http_request)
    assistant_rate_limiter.check(
        f'report-single:{citizen.user_id if citizen else client_ip}',
        max_requests=max(30, settings.ai_rate_limit_requests),
        window_seconds=settings.ai_rate_limit_window_seconds,
    )
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Supabase is not configured on the backend server.',
        )

    client = SupabaseRestClient(settings)
    slug = payload.scheme_slug.strip()
    schemes, sources_by_id, rules_by_scheme, docs_by_scheme = await load_verified_scheme_bundle(
        client,
        scheme_slugs=[slug],
    )
    if not schemes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f'Verified scheme "{slug}" was not found.',
        )

    scheme = schemes[0]
    scheme_id = str(scheme['id'])
    profile_row, saved_slugs, progress_by_slug = await _load_citizen_workspace_context(client, citizen)
    return await build_scholarship_report_bundle(
        settings=settings,
        request=payload,
        scheme=scheme,
        rules=rules_by_scheme.get(scheme_id, []),
        required_doc_rows=docs_by_scheme.get(scheme_id, []),
        sources_by_id=sources_by_id,
        is_authenticated=(citizen is not None),
        profile_row=profile_row,
        saved_slugs=saved_slugs,
        progress_row=progress_by_slug.get(slug),
    )


async def _prepare_compare_bundle(
    http_request: Request,
    payload: ComparisonReportRequest,
    citizen: AuthenticatedCitizen | None,
    settings: Settings,
):
    client_ip = extract_client_ip(http_request)
    assistant_rate_limiter.check(
        f'report-compare:{citizen.user_id if citizen else client_ip}',
        max_requests=max(30, settings.ai_rate_limit_requests),
        window_seconds=settings.ai_rate_limit_window_seconds,
    )
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Supabase is not configured on the backend server.',
        )

    clean_slugs = list(dict.fromkeys(s.strip() for s in payload.scheme_slugs if s.strip()))
    if not clean_slugs or len(clean_slugs) > 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Select between 1 and 3 verified scholarships to export a comparison report.',
        )

    client = SupabaseRestClient(settings)
    schemes, sources_by_id, rules_by_scheme, docs_by_scheme = await load_verified_scheme_bundle(
        client,
        scheme_slugs=clean_slugs,
    )
    if not schemes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='No matching verified scholarships were found for comparison.',
        )

    profile_row, saved_slugs, progress_by_slug = await _load_citizen_workspace_context(client, citizen)
    return await build_comparison_report_bundle(
        settings=settings,
        request=payload.model_copy(update={'scheme_slugs': clean_slugs}),
        schemes=schemes,
        rules_by_scheme=rules_by_scheme,
        docs_by_scheme=docs_by_scheme,
        sources_by_id=sources_by_id,
        is_authenticated=(citizen is not None),
        profile_row=profile_row,
        saved_slugs=saved_slugs,
        progress_by_slug=progress_by_slug,
    )


@router.post('/scholarship/preview', response_model=ReportPreviewResponse)
async def preview_scholarship_report(
    http_request: Request,
    payload: ScholarshipReportRequest,
    citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> ReportPreviewResponse:
    bundle = await _prepare_single_bundle(http_request, payload, citizen, settings)
    return build_scholarship_report_preview(bundle)


@router.post('/scholarship/pdf')
async def download_scholarship_report_pdf(
    http_request: Request,
    payload: ScholarshipReportRequest,
    citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> Response:
    bundle = await _prepare_single_bundle(http_request, payload, citizen, settings)
    pdf_bytes = render_scholarship_readiness_pdf(bundle)
    return Response(
        content=pdf_bytes,
        media_type='application/pdf',
        headers={
            'Content-Disposition': f'attachment; filename="{bundle.filename}"',
            'X-Report-Filename': bundle.filename,
            'Cache-Control': 'no-store',
        },
    )


@router.post('/comparison/preview', response_model=ReportPreviewResponse)
async def preview_comparison_report(
    http_request: Request,
    payload: ComparisonReportRequest,
    citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> ReportPreviewResponse:
    bundle = await _prepare_compare_bundle(http_request, payload, citizen, settings)
    return build_comparison_report_preview(bundle)


@router.post('/comparison/pdf')
async def download_comparison_report_pdf(
    http_request: Request,
    payload: ComparisonReportRequest,
    citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> Response:
    bundle = await _prepare_compare_bundle(http_request, payload, citizen, settings)
    pdf_bytes = render_comparison_pdf(bundle)
    return Response(
        content=pdf_bytes,
        media_type='application/pdf',
        headers={
            'Content-Disposition': f'attachment; filename="{bundle.filename}"',
            'X-Report-Filename': bundle.filename,
            'Cache-Control': 'no-store',
        },
    )
