from datetime import datetime, timezone
import re
from typing import Any, Literal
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


def _derive_scheme_metadata(
    scheme: dict[str, Any],
    rules: list[dict[str, Any]],
    *,
    today_iso: str,
) -> tuple[list[str], str, list[str], Literal['open', 'closed', 'unconfirmed']]:
    """Derive deterministic filter tags solely from curated scheme columns and official rules."""
    edu_tags: list[str] = []
    seen_edu: set[str] = set()

    def _add_edu(tag: str) -> None:
        if tag not in seen_edu:
            seen_edu.add(tag)
            edu_tags.append(tag)

    rule_map = {str(r.get('rule_key') or ''): str(r.get('rule_value') or '') for r in rules}
    raw_edu = {tok.strip().lower() for tok in rule_map.get('education_level', '').split(',') if tok.strip()}
    if raw_edu & {'class_9', 'school_9_12', 'class_11_12'}:
        _add_edu('school')
    if raw_edu & {'iti', 'polytechnic', 'diploma', 'diploma_year1', 'diploma_lateral'}:
        _add_edu('iti_diploma')
    if raw_edu & {'ug', 'ug_year1', 'ug_technical_year1', 'ug_technical_lateral', 'ug_final', 'graduate'}:
        _add_edu('ug')
    if 'pg' in raw_edu:
        _add_edu('pg')
    if 'phd' in raw_edu:
        _add_edu('phd')

    slug_l = str(scheme.get('slug') or '').lower()
    title_l = str(scheme.get('title') or '').lower()
    cat_l = str(scheme.get('category') or '').lower()
    if 'coaching' in title_l or 'first_time_coaching_applicant' in rule_map:
        _add_edu('coaching')

    if 'vidyalaxmi' in slug_l or 'education loan' in title_l:
        scholarship_type = 'Education Loan & Interest Subsidy'
    elif 'vidyonnathi' in slug_l or 'overseas' in slug_l:
        scholarship_type = 'Competitive Coaching & Overseas'
    elif 'accessibility' in cat_l or 'disability_percent' in rule_map or 'swanath' in slug_l:
        scholarship_type = 'Inclusive & Disability Support'
    elif 'women' in cat_l or 'single_girl_child' in rule_map:
        scholarship_type = 'Girl Child Support'
    elif 'aicte' in slug_l or 'technical' in title_l:
        scholarship_type = 'Technical & Engineering'
    elif any(k in slug_l for k in ('inspire', 'nfst', 'top-class', 'csss', 'nmms', 'sjsgc')):
        scholarship_type = 'Merit & Research Fellowship'
    else:
        scholarship_type = 'Fee & Maintenance Support'

    cat_tags: list[str] = []
    seen_cat: set[str] = set()

    def _add_cat(tag: str) -> None:
        if tag not in seen_cat:
            seen_cat.add(tag)
            cat_tags.append(tag)

    raw_cats = {tok.strip().upper() for tok in rule_map.get('social_category', '').split(',') if tok.strip()}
    if 'SC' in raw_cats:
        _add_cat('SC')
    if 'ST' in raw_cats:
        _add_cat('ST')
    if raw_cats & {'OBC', 'BC', 'EBC', 'DNT', 'KAPU'}:
        _add_cat('OBC / BC / EBC / DNT')
    if 'MINORITY' in raw_cats:
        _add_cat('Minority')
    if rule_map.get('gender', '').strip().lower() == 'female' or rule_map.get('single_girl_child') == 'true':
        _add_cat('Girl Students')
    if 'disability_percent' in rule_map or 'PWD' in raw_cats:
        _add_cat('PwD (>=40%)')
    if 'swanath_eligible_category' in rule_map:
        _add_cat('Orphan / Armed Forces Ward')
    if not cat_tags:
        _add_cat('Open / All Categories')

    deadline = str(scheme.get('application_deadline') or '').strip()
    deadline_l = deadline.lower()
    if deadline_l.startswith('closed') or ('closed' in deadline_l.split(';')[0] and 'open' not in deadline_l.split(';')[0]):
        window_status: Literal['open', 'closed', 'unconfirmed'] = 'closed'
    else:
        iso_match = re.match(r'^(\d{4}-\d{2}-\d{2})\b', deadline)
        if iso_match:
            window_status = 'open' if iso_match.group(1) >= today_iso else 'closed'
        else:
            window_status = 'unconfirmed'

    return edu_tags, scholarship_type, cat_tags, window_status


_CATEGORY_KEY_TO_LABEL: dict[str, str] = {
    'sc': 'SC',
    'st': 'ST',
    'obc_bc_ebc_dnt': 'OBC / BC / EBC / DNT',
    'minority': 'Minority',
    'girl_students': 'Girl Students',
    'pwd': 'PwD (>=40%)',
    'orphan_ward': 'Orphan / Armed Forces Ward',
    'open_all': 'Open / All Categories',
}


@router.get('/schemes', response_model=SchemeListResponse)
async def list_schemes(
    q: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=80),
    level: str | None = Query(default=None, pattern='^(central|state|joint)$'),
    state: str | None = Query(default=None, max_length=80),
    education_stage: str | None = Query(default=None, max_length=40),
    scholarship_type: str | None = Query(default=None, max_length=80),
    student_category: str | None = Query(default=None, max_length=40),
    application_status: Literal['open', 'closed', 'unconfirmed'] | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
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
    has_derived_filters = any([education_stage, scholarship_type, student_category, application_status])
    params: dict[str, str] = {
        'select': '*',
        'status': 'eq.published',
        'order': 'title.asc',
        'limit': '100' if has_derived_filters else str(limit),
        'offset': '0' if has_derived_filters else str(offset),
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
    if not rows:
        return SchemeListResponse(
            items=[],
            total=0,
            supabase_configured=True,
            source='supabase',
            message='No published schemes match your query in Supabase verified_schemes.',
        )

    scheme_ids = [str(r['id']) for r in rows if r.get('id')]
    rules_by_scheme: dict[str, list[dict[str, Any]]] = {}
    if scheme_ids:
        rule_rows = await client.select(
            'eligibility_rules',
            params={
                'select': 'scheme_id,rule_key,rule_value',
                'scheme_id': f'in.({",".join(scheme_ids)})',
            },
        )
        for rr in rule_rows:
            rules_by_scheme.setdefault(str(rr.get('scheme_id') or ''), []).append(rr)

    today_iso = datetime.now(timezone.utc).date().isoformat()
    enriched_items: list[SchemeSummaryOut] = []
    for row in rows:
        sid = str(row.get('id') or '')
        edu_tags, sch_type, cat_tags, win_status = _derive_scheme_metadata(
            row,
            rules_by_scheme.get(sid, []),
            today_iso=today_iso,
        )
        enriched_items.append(
            SchemeSummaryOut(
                **row,
                education_tags=edu_tags,
                scholarship_type=sch_type,
                target_categories=cat_tags,
                application_window_status=win_status,
            )
        )

    filtered = enriched_items
    if education_stage and education_stage.lower() != 'all':
        stage_l = education_stage.strip().lower()
        filtered = [item for item in filtered if stage_l in item.education_tags]

    if scholarship_type and scholarship_type.lower() != 'all':
        st_l = scholarship_type.strip().lower()
        filtered = [item for item in filtered if item.scholarship_type.lower() == st_l]

    if student_category and student_category.lower() != 'all':
        target_cat_label = _CATEGORY_KEY_TO_LABEL.get(student_category.strip().lower(), student_category.strip())
        filtered = [item for item in filtered if target_cat_label in item.target_categories]

    if application_status:
        filtered = [item for item in filtered if item.application_window_status == application_status]

    total_matched = len(filtered)
    paged_items = filtered[offset : offset + limit] if has_derived_filters else filtered

    return SchemeListResponse(
        items=paged_items,
        total=total_matched,
        supabase_configured=True,
        source='supabase',
        message=(
            f'Loaded {len(paged_items)} verified schemes from Supabase.'
            if paged_items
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
            'select': '*',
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
