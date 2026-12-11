import re
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.schemas.models import (
    EligibilityRuleOut,
    OfficialSourceOut,
    RequiredDocumentOut,
    SchemeDetailOut,
    SchemeListResponse,
    SchemeSummaryOut,
)

router = APIRouter(tags=['Schemes'])


def _sanitize_filter_value(raw: str | None) -> str:
    if not raw:
        return ''
    return re.sub(r'[(),*%_\\]', ' ', raw).strip()


@router.get('/official-sources', response_model=list[OfficialSourceOut])
async def list_official_sources(
    settings: Settings = Depends(get_settings),
) -> list[OfficialSourceOut]:
    if not settings.is_supabase_configured:
        return []
    client = SupabaseRestClient(settings)
    rows = await client.select(
        'official_sources',
        params={
            'select': 'id,name,portal_url,ministry_or_authority,description,is_verified',
            'is_verified': 'eq.true',
            'order': 'name.asc',
        },
    )
    return [OfficialSourceOut(**row) for row in rows]


@router.get('/schemes', response_model=SchemeListResponse)
async def list_schemes(
    q: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=80),
    level: str | None = Query(default=None, pattern='^(central|state|joint)$'),
    state: str | None = Query(default=None, max_length=80),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    settings: Settings = Depends(get_settings),
) -> SchemeListResponse:
    if not settings.is_supabase_configured:
        return SchemeListResponse(
            items=[],
            total=0,
            supabase_configured=False,
            source='unconfigured',
            message='Supabase is not configured yet. Supply SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to query verified schemes.',
        )

    client = SupabaseRestClient(settings)
    params: dict[str, str] = {
        'select': 'id,slug,title,summary,category,government_level,state_or_ut,ministry_name,official_page_url,benefits_summary,application_deadline,last_verified_at',
        'status': 'eq.published',
        'order': 'title.asc',
        'limit': str(limit),
        'offset': str(offset),
    }

    if category and category.lower() != 'all':
        params['category'] = f'eq.{_sanitize_filter_value(category)}'

    if level:
        params['government_level'] = f'eq.{level}'

    clean_state = _sanitize_filter_value(state)
    if clean_state and clean_state.lower() != 'all':
        params['state_or_ut'] = f'ilike.{clean_state}'

    clean_q = _sanitize_filter_value(q)
    if clean_q:
        params['or'] = (
            f'(title.ilike.*{clean_q}*,summary.ilike.*{clean_q}*,ministry_name.ilike.*{clean_q}*)'
        )

    rows = await client.select('verified_schemes', params=params)
    items = [SchemeSummaryOut(**row) for row in rows]
    return SchemeListResponse(
        items=items,
        total=len(items),
        supabase_configured=True,
        source='supabase',
        message=(
            f'Loaded {len(items)} verified schemes from Supabase.'
            if items
            else 'No published schemes match your query in Supabase verified_schemes.'
        ),
    )


@router.get('/schemes/{slug}', response_model=SchemeDetailOut)
async def get_scheme_details(
    slug: str,
    settings: Settings = Depends(get_settings),
) -> SchemeDetailOut:
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Supabase is not configured on the backend server.',
        )

    client = SupabaseRestClient(settings)
    rows = await client.select(
        'verified_schemes',
        params={
            'select': 'id,slug,title,summary,category,government_level,state_or_ut,ministry_name,source_id,official_page_url,benefits_summary,application_deadline,last_verified_at',
            'slug': f'eq.{slug.strip()}',
            'status': 'eq.published',
            'limit': '1',
        },
    )
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f'Verified scheme "{slug}" was not found.',
        )

    scheme = rows[0]
    scheme_id = str(scheme['id'])
    source_id = str(scheme['source_id'])

    sources = await client.select(
        'official_sources',
        params={
            'select': 'id,name,portal_url,ministry_or_authority,description,is_verified',
            'id': f'eq.{source_id}',
            'limit': '1',
        },
    )
    rules = await client.select(
        'eligibility_rules',
        params={
            'select': 'id,rule_key,rule_label,rule_operator,rule_value,description,is_mandatory,sort_order',
            'scheme_id': f'eq.{scheme_id}',
            'order': 'sort_order.asc',
        },
    )
    docs = await client.select(
        'required_documents',
        params={
            'select': 'id,document_name,document_code,issuing_authority,notes,is_mandatory,sort_order',
            'scheme_id': f'eq.{scheme_id}',
            'order': 'sort_order.asc',
        },
    )

    return SchemeDetailOut(
        id=scheme['id'],
        slug=scheme['slug'],
        title=scheme['title'],
        summary=scheme['summary'],
        category=scheme['category'],
        government_level=scheme['government_level'],
        state_or_ut=scheme.get('state_or_ut'),
        ministry_name=scheme['ministry_name'],
        official_page_url=scheme['official_page_url'],
        benefits_summary=scheme.get('benefits_summary') or 'Unknown — check official portal',
        application_deadline=scheme.get('application_deadline') or 'Unknown — check official portal',
        last_verified_at=scheme.get('last_verified_at'),
        official_source=OfficialSourceOut(**sources[0]) if sources else None,
        eligibility_rules=[EligibilityRuleOut(**rule) for rule in rules],
        required_documents=[RequiredDocumentOut(**doc) for doc in docs],
    )
