from collections import defaultdict
from typing import Any
from fastapi import APIRouter, Depends
from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.schemas.models import (
    EligibilityEvaluateRequest,
    EligibilityEvaluateResponse,
)
from app.services.eligibility_engine import ELIGIBILITY_DISCLAIMER, evaluate_schemes

router = APIRouter(tags=['Eligibility'])


@router.post('/eligibility/evaluate', response_model=EligibilityEvaluateResponse)
async def evaluate_citizen_eligibility(
    payload: EligibilityEvaluateRequest,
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
    scheme_params: dict[str, str] = {
        'select': 'id,slug,title,summary,category,government_level,state_or_ut,ministry_name,source_id,official_page_url,benefits_summary,application_deadline,last_verified_at',
        'status': 'eq.published',
        'order': 'title.asc',
    }
    if payload.scheme_slugs:
        cleaned = [s.strip() for s in payload.scheme_slugs if s.strip()]
        if cleaned:
            scheme_params['slug'] = f'in.({",".join(cleaned)})'

    schemes = await client.select('verified_schemes', params=scheme_params)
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

    sources = await client.select(
        'official_sources',
        params={
            'select': 'id,name,portal_url,ministry_or_authority,description,is_verified',
            'is_verified': 'eq.true',
        },
    )
    sources_by_id = {str(src['id']): src for src in sources}

    scheme_ids = [str(s['id']) for s in schemes]
    id_filter = f'in.({",".join(scheme_ids)})'

    rules = await client.select(
        'eligibility_rules',
        params={
            'select': 'id,scheme_id,rule_key,rule_label,rule_operator,rule_value,description,is_mandatory,sort_order',
            'scheme_id': id_filter,
            'order': 'sort_order.asc',
        },
    )
    docs = await client.select(
        'required_documents',
        params={
            'select': 'id,scheme_id,document_name,document_code,issuing_authority,notes,is_mandatory,sort_order',
            'scheme_id': id_filter,
            'order': 'sort_order.asc',
        },
    )

    rules_by_scheme: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in rules:
        rules_by_scheme[str(r['scheme_id'])].append(r)

    docs_by_scheme: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for d in docs:
        docs_by_scheme[str(d['scheme_id'])].append(d)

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
