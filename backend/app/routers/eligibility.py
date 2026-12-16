from fastapi import APIRouter, Depends
from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedCitizen, get_optional_citizen
from app.db.supabase_rest import SupabaseRestClient
from app.schemas.models import (
    EligibilityEvaluateRequest,
    EligibilityEvaluateResponse,
)
from app.services.eligibility_engine import (
    ELIGIBILITY_DISCLAIMER,
    evaluate_schemes,
    load_verified_scheme_bundle,
)

router = APIRouter(tags=['Eligibility'])


@router.post('/eligibility/evaluate', response_model=EligibilityEvaluateResponse)
async def evaluate_citizen_eligibility(
    payload: EligibilityEvaluateRequest,
    _citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> EligibilityEvaluateResponse:
    """
    Deterministic, public-accessible eligibility transparency endpoint.
    Evaluates documented official criteria individually for Guests and Authenticated citizens
    using the Supabase Publishable Key (`apikey` header) without bypassing RLS.
    """
    if not settings.is_supabase_configured:
        return EligibilityEvaluateResponse(
            disclaimer=ELIGIBILITY_DISCLAIMER,
            supabase_configured=False,
            total_evaluated=0,
            potentially_eligible_count=0,
            needs_more_info_count=0,
            not_eligible_count=0,
            results=[],
        )

    client = SupabaseRestClient(settings)
    schemes, sources_by_id, rules_by_scheme, docs_by_scheme = await load_verified_scheme_bundle(
        client,
        scheme_slugs=payload.scheme_slugs,
    )
    if not schemes:
        return EligibilityEvaluateResponse(
            disclaimer=ELIGIBILITY_DISCLAIMER,
            supabase_configured=True,
            total_evaluated=0,
            potentially_eligible_count=0,
            needs_more_info_count=0,
            not_eligible_count=0,
            results=[],
        )

    evaluated = evaluate_schemes(
        schemes=schemes,
        sources_by_id=sources_by_id,
        rules_by_scheme=rules_by_scheme,
        docs_by_scheme=docs_by_scheme,
        request=payload,
    )

    return EligibilityEvaluateResponse(
        disclaimer=ELIGIBILITY_DISCLAIMER,
        supabase_configured=True,
        total_evaluated=len(evaluated),
        potentially_eligible_count=sum(1 for r in evaluated if r.verdict == 'potentially_eligible'),
        needs_more_info_count=sum(1 for r in evaluated if r.verdict == 'needs_more_info'),
        not_eligible_count=sum(1 for r in evaluated if r.verdict == 'not_eligible'),
        results=evaluated,
    )
