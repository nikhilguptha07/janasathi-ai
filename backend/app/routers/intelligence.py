from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedCitizen, get_optional_citizen
from app.db.supabase_rest import SupabaseRestClient
from app.routers.citizen import _fetch_profile_row_resilient
from app.schemas.models import (
    EligibilityEvaluateRequest,
    PersonalizedMatchRequest,
    PersonalizedMatchResponse,
    ScholarshipCompareRequest,
    ScholarshipCompareResponse,
)
from app.services.eligibility_engine import (
    ELIGIBILITY_DISCLAIMER,
    load_verified_scheme_bundle,
)
from app.services.scholarship_intelligence import (
    COVERAGE_FORMULA_EXPLANATION,
    build_personalized_match_response,
    build_scholarship_compare_response,
    merge_citizen_profile_inputs,
)

router = APIRouter(prefix='/intelligence', tags=['Personalized Scholarship Intelligence'])


from fastapi import Request
from app.core.ai_security import assistant_rate_limiter, extract_client_ip
from app.schemas.models import PreparationPlanRequest, PreparationPlanResponse
from app.services.adaption_planner import generate_preparation_plan


@router.post('/preparation-plan', response_model=PreparationPlanResponse)
async def create_or_refresh_preparation_plan(
    http_request: Request,
    payload: PreparationPlanRequest,
    citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> PreparationPlanResponse:
    """
    Generate or deterministically refresh an evidence-grounded preparation plan
    using Adaption AI (primary) with strict schema/hallucination validation and
    deterministic checklist fallback.
    """
    if payload.mode == 'generate':
        client_ip = extract_client_ip(http_request)
        assistant_rate_limiter.check(
            f'prep:{client_ip}',
            max_requests=settings.ai_rate_limit_requests,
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
    return await generate_preparation_plan(
        settings=settings,
        request=payload,
        scheme=scheme,
        rules=rules_by_scheme.get(scheme_id, []),
        required_doc_rows=docs_by_scheme.get(scheme_id, []),
        sources_by_id=sources_by_id,
        profile_row=profile_row,
        saved_slugs=saved_slugs,
        progress_row=progress_by_slug.get(slug),
    )


async def _load_citizen_workspace_context(
    client: SupabaseRestClient,
    citizen: AuthenticatedCitizen | None,
) -> tuple[dict[str, Any] | None, set[str], dict[str, dict[str, Any]]]:
    """Fetch isolated citizen profile, saved slugs, and application progress when signed in."""
    if not citizen:
        return None, set(), {}

    profile_row = await _fetch_profile_row_resilient(
        client,
        user_id=citizen.user_id,
        user_token=citizen.access_token,
    )
    saved_rows = await client.select(
        'saved_schemes',
        params={
            'select': 'scheme_slug',
            'user_id': f'eq.{citizen.user_id}',
        },
        user_token=citizen.access_token,
    )
    progress_rows = await client.select(
        'application_progress',
        params={
            'select': 'scheme_slug,status,checklist_state',
            'user_id': f'eq.{citizen.user_id}',
        },
        user_token=citizen.access_token,
    )
    saved_slugs = {str(r['scheme_slug']) for r in saved_rows if r.get('scheme_slug')}
    progress_by_slug = {
        str(r['scheme_slug']): r for r in progress_rows if r.get('scheme_slug')
    }
    return profile_row, saved_slugs, progress_by_slug


@router.post('/match', response_model=PersonalizedMatchResponse)
async def match_scholarships(
    payload: PersonalizedMatchRequest,
    citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> PersonalizedMatchResponse:
    """
    Evaluate all verified schemes deterministically against the student's profile,
    classify into Potentially Eligible / Additional Info Required / Mandatory Conditions Not Met,
    aggregate genuinely missing fields, and return deterministic next actions.
    """
    if not settings.is_supabase_configured:
        return PersonalizedMatchResponse(
            disclaimer=ELIGIBILITY_DISCLAIMER,
            coverage_explanation=COVERAGE_FORMULA_EXPLANATION,
            supabase_configured=False,
            source_mode='request_only',
            evaluated_at='',
            effective_profile=payload.profile or EligibilityEvaluateRequest(),
            total_evaluated=0,
            potentially_eligible_count=0,
            needs_more_info_count=0,
            not_eligible_count=0,
        )

    client = SupabaseRestClient(settings)
    profile_row, saved_slugs, progress_by_slug = await _load_citizen_workspace_context(
        client,
        citizen,
    )
    effective_profile, source_mode = merge_citizen_profile_inputs(
        profile_row=profile_row,
        override_payload=payload.profile,
        use_saved_profile=payload.use_saved_profile,
    )
    schemes, sources_by_id, rules_by_scheme, docs_by_scheme = await load_verified_scheme_bundle(
        client,
        scheme_slugs=payload.scheme_slugs,
    )
    if not schemes:
        return PersonalizedMatchResponse(
            disclaimer=ELIGIBILITY_DISCLAIMER,
            coverage_explanation=COVERAGE_FORMULA_EXPLANATION,
            supabase_configured=True,
            source_mode=source_mode,  # type: ignore[arg-type]
            evaluated_at='',
            effective_profile=effective_profile,
            total_evaluated=0,
            potentially_eligible_count=0,
            needs_more_info_count=0,
            not_eligible_count=0,
        )

    return build_personalized_match_response(
        schemes=schemes,
        sources_by_id=sources_by_id,
        rules_by_scheme=rules_by_scheme,
        docs_by_scheme=docs_by_scheme,
        effective_profile=effective_profile,
        source_mode=source_mode,
        saved_slugs=saved_slugs,
        progress_by_slug=progress_by_slug,
    )


@router.post('/compare', response_model=ScholarshipCompareResponse)
async def compare_scholarships(
    payload: ScholarshipCompareRequest,
    citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> ScholarshipCompareResponse:
    """
    Compare 1–3 verified scholarships side-by-side across benefits, region, academic/income rules,
    mandatory documents, readiness, official links, and deterministic personal eligibility.
    """
    deduped_slugs: list[str] = []
    for raw_slug in payload.scheme_slugs:
        cleaned = raw_slug.strip()
        if cleaned and cleaned not in deduped_slugs:
            deduped_slugs.append(cleaned)
    if not deduped_slugs or len(deduped_slugs) > 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Select between 1 and 3 unique scholarship slugs to compare.',
        )

    if not settings.is_supabase_configured:
        return ScholarshipCompareResponse(
            disclaimer=ELIGIBILITY_DISCLAIMER,
            supabase_configured=False,
            compared_count=0,
            effective_profile=payload.profile or EligibilityEvaluateRequest(),
        )

    client = SupabaseRestClient(settings)
    profile_row, saved_slugs, progress_by_slug = await _load_citizen_workspace_context(
        client,
        citizen,
    )
    effective_profile, _ = merge_citizen_profile_inputs(
        profile_row=profile_row,
        override_payload=payload.profile,
        use_saved_profile=payload.use_saved_profile,
    )
    schemes, sources_by_id, rules_by_scheme, docs_by_scheme = await load_verified_scheme_bundle(
        client,
        scheme_slugs=deduped_slugs,
    )

    return build_scholarship_compare_response(
        requested_slugs=deduped_slugs,
        schemes=schemes,
        sources_by_id=sources_by_id,
        rules_by_scheme=rules_by_scheme,
        docs_by_scheme=docs_by_scheme,
        effective_profile=effective_profile,
        saved_slugs=saved_slugs,
        progress_by_slug=progress_by_slug,
    )
