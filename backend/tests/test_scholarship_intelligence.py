from typing import Any
from fastapi import HTTPException
from fastapi.testclient import TestClient
import jwt
import pytest

from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.main import create_app

TEST_JWT_SECRET = 'test-hs256-secret-key-for-janasathi-phase2-only'


def _mint_jwt(sub: str, email: str, session_id: str = 'sess-int-1') -> str:
    return jwt.encode(
        {
            'sub': sub,
            'email': email,
            'session_id': session_id,
            'aal': 'aal1',
            'aud': 'authenticated',
            'role': 'authenticated',
            'email_confirmed_at': '2026-12-01T00:00:00Z',
        },
        TEST_JWT_SECRET,
        algorithm='HS256',
    )


@pytest.fixture()
def intelligence_env(monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
    state: dict[str, Any] = {
        'simulate_missing_matching_col': False,
        'profiles': {
            '11111111-1111-1111-1111-111111111111': {
                'id': '11111111-1111-1111-1111-111111111111',
                'full_name': 'Karthik Reddy',
                'preferred_language': 'en',
                'state_or_ut': 'Andhra Pradesh',
                'district': 'Guntur',
                'age_band': '19',
                'occupation': 'B.Tech 1st Year',
                'matching_profile': {
                    'age': 19,
                    'state_or_ut': 'Andhra Pradesh',
                    'education_level': 'ug_technical_year1',
                    'application_type': 'fresh',
                    'annual_family_income_inr': 180000,
                    'gender': 'male',
                    'social_category': 'BC',
                    'class12_percentile': 86.5,
                    'attendance_percent': 88.0,
                    'no_other_scholarship': True,
                    'ap_convener_quota': True,
                    'ap_land_within_limit': True,
                    'ap_no_four_wheeler': True,
                    'ap_urban_property_within_limit': True,
                    'ap_no_govt_employee_or_pensioner': True,
                    'ap_no_income_tax_payee': True,
                },
            },
            '22222222-2222-2222-2222-222222222222': {
                'id': '22222222-2222-2222-2222-222222222222',
                'full_name': 'Meena Kumari',
                'preferred_language': 'hi',
                'state_or_ut': 'Bihar',
                'district': 'Patna',
                'age_band': '18',
                'occupation': 'Diploma 1st Year',
                'matching_profile': {
                    'state_or_ut': 'Bihar',
                    'education_level': 'diploma_year1',
                    'gender': 'female',
                    'annual_family_income_inr': 220000,
                },
            },
        },
        'saved_schemes': {
            '11111111-1111-1111-1111-111111111111': [
                {'scheme_slug': 'ap-post-matric-rtf'},
            ],
        },
        'progress': {
            '11111111-1111-1111-1111-111111111111': [
                {
                    'scheme_slug': 'ap-post-matric-rtf',
                    'status': 'preparing_documents',
                    'checklist_state': {'INCOME_CERT': True},
                }
            ],
        },
    }

    sources = [
        {
            'id': 'src-jnb',
            'name': 'Jnanabhumi (Government of Andhra Pradesh)',
            'portal_url': 'https://jnanabhumi.ap.gov.in/',
            'ministry_or_authority': 'Social Welfare Dept, AP',
            'description': 'AP portal',
            'is_verified': True,
        },
        {
            'id': 'src-myscheme',
            'name': 'myScheme / NSP',
            'portal_url': 'https://scholarships.gov.in/',
            'ministry_or_authority': 'Ministry of Education',
            'description': 'Central NSP',
            'is_verified': True,
        },
    ]

    schemes = [
        {
            'id': 'sch-ap-rtf',
            'slug': 'ap-post-matric-rtf',
            'title': 'AP Post-Matric Scholarship — RTF',
            'summary': 'Tuition fee reimbursement for AP Convener Quota students.',
            'category': 'Education & Scholarships',
            'government_level': 'state',
            'state_or_ut': 'Andhra Pradesh',
            'ministry_name': 'Social Welfare Dept, AP',
            'source_id': 'src-jnb',
            'official_page_url': 'https://jnanabhumi.ap.gov.in/',
            'benefits_summary': 'Full tuition fee reimbursement per GO norms',
            'application_deadline': 'Unknown — active AY 2026-27 dates not published',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
        {
            'id': 'sch-csss',
            'slug': 'central-pm-usp-csss',
            'title': 'PM-USP Central Sector Scheme (CSSS)',
            'summary': 'Merit scholarship for regular UG/PG degree students above 80th percentile.',
            'category': 'Education & Scholarships',
            'government_level': 'central',
            'state_or_ut': None,
            'ministry_name': 'Department of Higher Education',
            'source_id': 'src-myscheme',
            'official_page_url': 'https://www.myscheme.gov.in/schemes/pm-usp-csss',
            'benefits_summary': 'Rs. 12,000/yr (UG) & Rs. 20,000/yr (PG)',
            'application_deadline': '2026-12-31 (NSP AY 2026-27 open till 31 Dec 2026)',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
        {
            'id': 'sch-pragati',
            'slug': 'central-aicte-pragati',
            'title': 'AICTE Pragati Scholarship for Girl Students',
            'summary': 'Technical education support exclusively for girl students.',
            'category': 'Women & Child Support',
            'government_level': 'central',
            'state_or_ut': None,
            'ministry_name': 'AICTE',
            'source_id': 'src-myscheme',
            'official_page_url': 'https://www.aicte-india.org/schemes/students-development-schemes/Pragati',
            'benefits_summary': 'Rs. 50,000 per annum',
            'application_deadline': '2026-12-31 (NSP AY 2026-27)',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
        {
            'id': 'sch-nmms',
            'slug': 'central-nmms-scholarship',
            'title': 'National Means-cum-Merit Scholarship (NMMS)',
            'summary': 'Scholarship for Class IX–XII regular school students.',
            'category': 'Education & Scholarships',
            'government_level': 'central',
            'state_or_ut': None,
            'ministry_name': 'Ministry of Education',
            'source_id': 'src-myscheme',
            'official_page_url': 'https://scholarships.gov.in/',
            'benefits_summary': 'Rs. 12,000 per annum',
            'application_deadline': '2026-12-31',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
    ]

    rules = [
        {'id': 'rtf-1', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'state_or_ut', 'rule_label': 'State Domicile', 'rule_operator': 'eq', 'rule_value': 'Andhra Pradesh', 'description': 'AP resident', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'rtf-2', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'education_level', 'rule_label': 'Post-Matric Course Level', 'rule_operator': 'in', 'rule_value': 'iti,polytechnic,ug,pg,phd', 'description': 'Post-matric course', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'rtf-3', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_convener_quota', 'rule_label': 'Convener Quota Admission', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'Convener quota', 'is_mandatory': True, 'sort_order': 3},
        {'id': 'rtf-4', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'annual_family_income_inr', 'rule_label': 'Annual Family Income', 'rule_operator': 'lte', 'rule_value': '250000', 'description': '<= Rs. 2,50,000', 'is_mandatory': True, 'sort_order': 4},
        {'id': 'rtf-5', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'social_category', 'rule_label': 'Eligible Social Category', 'rule_operator': 'in', 'rule_value': 'SC,ST,BC,EBC,Kapu,Minority,PwD', 'description': 'Category', 'is_mandatory': True, 'sort_order': 5},
        {'id': 'rtf-6', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'attendance_percent', 'rule_label': 'Aggregate Attendance %', 'rule_operator': 'gte', 'rule_value': '75', 'description': '>=75%', 'is_mandatory': True, 'sort_order': 6},
        {'id': 'rtf-7', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_land_within_limit', 'rule_label': 'Agricultural Land Limit', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'Within land cap', 'is_mandatory': True, 'sort_order': 7},
        {'id': 'rtf-8', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_no_four_wheeler', 'rule_label': 'No Four-Wheeler Restriction', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'No 4-wheeler', 'is_mandatory': True, 'sort_order': 8},
        {'id': 'rtf-9', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_urban_property_within_limit', 'rule_label': 'Urban Property Limit', 'rule_operator': 'eq', 'rule_value': 'true', 'description': '<1500 sq ft', 'is_mandatory': True, 'sort_order': 9},
        {'id': 'rtf-10', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_no_govt_employee_or_pensioner', 'rule_label': 'No Govt Employee / Pensioner', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'No govt emp', 'is_mandatory': True, 'sort_order': 10},
        {'id': 'rtf-11', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_no_income_tax_payee', 'rule_label': 'No Income Tax Payee', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'No tax payee', 'is_mandatory': True, 'sort_order': 11},

        {'id': 'csss-1', 'scheme_id': 'sch-csss', 'rule_key': 'application_type', 'rule_label': 'Application Type', 'rule_operator': 'in', 'rule_value': 'fresh,renewal', 'description': 'Fresh or Renewal', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'csss-2', 'scheme_id': 'sch-csss', 'rule_key': 'education_level', 'rule_label': 'Regular Degree Stage', 'rule_operator': 'in', 'rule_value': 'ug_year1,ug_technical_year1,ug,ug_final,ug_technical_lateral,pg', 'description': 'Regular UG/PG only', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'csss-3', 'scheme_id': 'sch-csss', 'rule_key': 'class12_percentile', 'rule_label': 'Class 12 Board Percentile', 'rule_operator': 'gte', 'rule_value': '80', 'description': '>=80th percentile', 'is_mandatory': True, 'sort_order': 3},
        {'id': 'csss-4', 'scheme_id': 'sch-csss', 'rule_key': 'previous_exam_percent', 'rule_label': 'Renewal Exam Marks %', 'rule_operator': 'gte', 'rule_value': '50', 'description': '>=50% (Renewal)', 'is_mandatory': True, 'sort_order': 4},
        {'id': 'csss-5', 'scheme_id': 'sch-csss', 'rule_key': 'attendance_percent', 'rule_label': 'Renewal Attendance %', 'rule_operator': 'gte', 'rule_value': '75', 'description': '>=75% (Renewal)', 'is_mandatory': True, 'sort_order': 5},
        {'id': 'csss-6', 'scheme_id': 'sch-csss', 'rule_key': 'annual_family_income_inr', 'rule_label': 'Annual Family Income', 'rule_operator': 'lte', 'rule_value': '450000', 'description': '<= Rs. 4,50,000', 'is_mandatory': True, 'sort_order': 6},
        {'id': 'csss-7', 'scheme_id': 'sch-csss', 'rule_key': 'no_other_scholarship', 'rule_label': 'No Concurrent Scholarship', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'No concurrent award', 'is_mandatory': True, 'sort_order': 7},

        {'id': 'prag-1', 'scheme_id': 'sch-pragati', 'rule_key': 'gender', 'rule_label': 'Applicant Gender', 'rule_operator': 'eq', 'rule_value': 'female', 'description': 'Girl students only', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'prag-2', 'scheme_id': 'sch-pragati', 'rule_key': 'education_level', 'rule_label': 'Technical Degree / Diploma Entry', 'rule_operator': 'in', 'rule_value': 'diploma_year1,diploma_lateral,ug_technical_year1,ug_technical_lateral', 'description': 'Technical entry', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'prag-3', 'scheme_id': 'sch-pragati', 'rule_key': 'annual_family_income_inr', 'rule_label': 'Annual Family Income', 'rule_operator': 'lte', 'rule_value': '800000', 'description': '<= Rs. 8,00,000', 'is_mandatory': True, 'sort_order': 3},
        {'id': 'prag-4', 'scheme_id': 'sch-pragati', 'rule_key': 'aicte_approved_institution', 'rule_label': 'AICTE Approved Institution', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'AICTE approved', 'is_mandatory': True, 'sort_order': 4},

        {'id': 'nmms-1', 'scheme_id': 'sch-nmms', 'rule_key': 'education_level', 'rule_label': 'Regular School Class', 'rule_operator': 'in', 'rule_value': 'class_9,school_9_12', 'description': 'Class IX-XII school', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'nmms-2', 'scheme_id': 'sch-nmms', 'rule_key': 'govt_or_aided_school', 'rule_label': 'Govt / Aided School', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'Govt/local/aided school', 'is_mandatory': True, 'sort_order': 2},
    ]

    docs = [
        {'id': 'd-rtf-1', 'scheme_id': 'sch-ap-rtf', 'document_name': 'MeeSeva Income Certificate', 'document_code': 'INCOME_CERT', 'issuing_authority': 'Tahsildar / MeeSeva', 'notes': 'Valid AP income cert', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'd-rtf-2', 'scheme_id': 'sch-ap-rtf', 'document_name': 'Caste Certificate', 'document_code': 'CASTE_CERT', 'issuing_authority': 'MeeSeva', 'notes': 'Community certificate', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'd-csss-1', 'scheme_id': 'sch-csss', 'document_name': 'Class 12 Board Percentile Sheet', 'document_code': 'CLASS12_MARKS', 'issuing_authority': 'State/Central Board', 'notes': 'Top 20th percentile proof', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'd-prag-1', 'scheme_id': 'sch-pragati', 'document_name': 'Admission Letter', 'document_code': 'ADMISSION_FEE', 'issuing_authority': 'AICTE Institute', 'notes': 'First year admission', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'd-prag-2', 'scheme_id': 'sch-pragati', 'document_name': 'Bank Passbook & Photo', 'document_code': 'BANK_PHOTO', 'issuing_authority': 'Bank', 'notes': 'Optional extra form', 'is_mandatory': False, 'sort_order': 2},
    ]

    async def fake_select(
        self: SupabaseRestClient,
        table: str,
        *,
        params: dict[str, str],
        user_token: str | None = None,
    ) -> list[dict[str, Any]]:
        if table == 'official_sources':
            return sources
        if table == 'verified_schemes':
            rows = list(schemes)
            if 'slug' in params and params['slug'].startswith('in.('):
                wanted = {x.strip() for x in params['slug'][4:-1].split(',')}
                rows = [r for r in rows if r['slug'] in wanted]
            return rows
        if table == 'eligibility_rules':
            return rules
        if table == 'required_documents':
            return docs
        if table == 'citizen_profiles' and user_token:
            if state['simulate_missing_matching_col'] and 'matching_profile' in params.get('select', ''):
                raise HTTPException(status_code=400, detail='Supabase query failed (400).')
            uid = jwt.decode(user_token, TEST_JWT_SECRET, algorithms=['HS256'], audience='authenticated')['sub']
            row = state['profiles'].get(uid)
            if not row:
                return []
            if 'matching_profile' not in params.get('select', ''):
                return [{k: v for k, v in row.items() if k != 'matching_profile'}]
            return [row]
        if table == 'saved_schemes' and user_token:
            uid = jwt.decode(user_token, TEST_JWT_SECRET, algorithms=['HS256'], audience='authenticated')['sub']
            return state['saved_schemes'].get(uid, [])
        if table == 'application_progress' and user_token:
            uid = jwt.decode(user_token, TEST_JWT_SECRET, algorithms=['HS256'], audience='authenticated')['sub']
            return state['progress'].get(uid, [])
        return []

    async def fake_upsert(
        self: SupabaseRestClient,
        table: str,
        *,
        payload: dict[str, Any],
        user_token: str,
        on_conflict: str,
    ) -> dict[str, Any]:
        if table == 'citizen_profiles':
            if state['simulate_missing_matching_col'] and 'matching_profile' in payload:
                raise HTTPException(status_code=400, detail='Supabase upsert failed (400).')
            uid = payload['id']
            existing = dict(state['profiles'].get(uid, {'id': uid}))
            existing.update(payload)
            state['profiles'][uid] = existing
            return existing
        return dict(payload)

    monkeypatch.setattr(SupabaseRestClient, 'select', fake_select)
    monkeypatch.setattr(SupabaseRestClient, 'upsert', fake_upsert)

    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        environment='development',
        supabase_url='https://gnuxbeornkzxibozjdhz.supabase.co',
        supabase_publishable_key='sb_publishable_test_only',
        supabase_jwt_secret=TEST_JWT_SECRET,
    )
    return {'client': TestClient(app), 'state': state}


def test_complete_profile_matching_classification_and_readiness(intelligence_env: dict[str, Any]) -> None:
    client: TestClient = intelligence_env['client']
    token_a = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik@example.in')

    res = client.post(
        '/api/v1/intelligence/match',
        headers={'Authorization': f'Bearer {token_a}'},
        json={'use_saved_profile': True},
    )
    assert res.status_code == 200
    body = res.json()

    assert body['source_mode'] == 'saved_profile_merged'
    assert body['total_evaluated'] == 4
    assert body['potentially_eligible_count'] == 2
    assert body['needs_more_info_count'] == 0
    assert body['not_eligible_count'] == 2

    pe_slugs = {s['slug'] for s in body['potentially_eligible']}
    assert pe_slugs == {'ap-post-matric-rtf', 'central-pm-usp-csss'}
    ne_slugs = {s['slug'] for s in body['not_eligible']}
    assert ne_slugs == {'central-aicte-pragati', 'central-nmms-scholarship'}

    # Genuine preparation readiness carried cleanly for Karthik's bookmarked AP RTF (1/2 docs)
    rtf = next(s for s in body['potentially_eligible'] if s['slug'] == 'ap-post-matric-rtf')
    assert rtf['profile_coverage_percent'] == 100
    assert rtf['satisfied_count'] == 11
    assert rtf['preparation']['is_bookmarked'] is True
    assert rtf['preparation']['completed_documents'] == 1
    assert rtf['preparation']['total_documents'] == 2
    assert rtf['preparation']['readiness_percent'] == 50
    assert rtf['next_action']['action_type'] == 'prepare_documents'

    # Unmet schemes recommend reviewing unmet rules, never applying blindly
    pragati = next(s for s in body['not_eligible'] if s['slug'] == 'central-aicte-pragati')
    assert pragati['next_action']['action_type'] == 'review_unmet'


def test_incomplete_guest_profile_and_smart_missing_fields(intelligence_env: dict[str, Any]) -> None:
    client: TestClient = intelligence_env['client']
    # Anonymous guest specifying only AP male 1st-year engineering student
    res = client.post(
        '/api/v1/intelligence/match',
        json={
            'use_saved_profile': False,
            'profile': {
                'state_or_ut': 'Andhra Pradesh',
                'education_level': 'ug_technical_year1',
                'gender': 'male',
            },
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body['source_mode'] == 'request_only'
    assert body['needs_more_info_count'] == 2  # AP RTF + PM-USP CSSS
    assert body['not_eligible_count'] == 2     # Pragati (male) + NMMS (UG != school)

    missing_keys = {f['field_key'] for f in body['missing_profile_fields']}
    # Must NOT nag student about govt_or_aided_school (only for disqualified NMMS) or aicte_approved_institution (only for disqualified Pragati)
    assert 'govt_or_aided_school' not in missing_keys
    assert 'aicte_approved_institution' not in missing_keys
    assert 'annual_family_income_inr' in missing_keys
    assert 'class12_percentile' in missing_keys


def test_comparison_matrix_and_unsuitable_scheme_guardrail(intelligence_env: dict[str, Any]) -> None:
    client: TestClient = intelligence_env['client']
    token_a = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik@example.in')

    # Rejects >3 compared schemes
    bad = client.post(
        '/api/v1/intelligence/compare',
        json={'scheme_slugs': ['ap-post-matric-rtf', 'central-pm-usp-csss', 'central-aicte-pragati', 'central-nmms-scholarship']},
    )
    assert bad.status_code in (400, 422)

    # Compare eligible AP RTF + eligible PM-USP CSSS + ineligible Pragati
    res = client.post(
        '/api/v1/intelligence/compare',
        headers={'Authorization': f'Bearer {token_a}'},
        json={
            'scheme_slugs': ['ap-post-matric-rtf', 'central-pm-usp-csss', 'central-aicte-pragati'],
            'use_saved_profile': True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data['compared_count'] == 3
    slugs = [s['slug'] for s in data['schemes']]
    assert slugs == ['ap-post-matric-rtf', 'central-pm-usp-csss', 'central-aicte-pragati']

    # Unsuitable scheme warning diff must appear transparently
    assert any(
        d['tone'] == 'warning' and 'AICTE Pragati' in d['detail']
        for d in data['differences']
    )
    assert any(d['dimension'] == 'Income Conditions' for d in data['differences'])


def test_profile_matching_isolation_and_pre_migration_resilience(intelligence_env: dict[str, Any]) -> None:
    client: TestClient = intelligence_env['client']
    token_b = _mint_jwt('22222222-2222-2222-2222-222222222222', 'meena@example.in')

    # Citizen B sees her own diploma/Bihar matches, never Karthik's AP bookmarks or percentile
    match_b = client.post(
        '/api/v1/intelligence/match',
        headers={'Authorization': f'Bearer {token_b}'},
        json={'use_saved_profile': True},
    ).json()
    assert match_b['effective_profile']['state_or_ut'] == 'Bihar'
    assert match_b['effective_profile'].get('class12_percentile') is None
    rtf_b = next(s for s in match_b['results'] if s['slug'] == 'ap-post-matric-rtf')
    assert rtf_b['verdict'] == 'not_eligible'
    assert rtf_b['preparation']['is_bookmarked'] is False
    assert rtf_b['preparation']['completed_documents'] == 0

    # Pre-migration 006 DB column fallback: profile GET & PUT continue cleanly without crashing
    intelligence_env['state']['simulate_missing_matching_col'] = True
    get_res = client.get('/api/v1/profile', headers={'Authorization': f'Bearer {token_b}'})
    assert get_res.status_code == 200
    put_res = client.put(
        '/api/v1/profile',
        headers={'Authorization': f'Bearer {token_b}'},
        json={
            'full_name': 'Meena Kumari',
            'preferred_language': 'hi',
            'state_or_ut': 'Bihar',
            'district': 'Patna',
            'age_band': '18',
            'occupation': 'Diploma 1st Year',
            'matching_profile': {
                'state_or_ut': 'Bihar',
                'education_level': 'diploma_year1',
                'annual_family_income_inr': 200000,
            },
        },
    )
    assert put_res.status_code == 200
    assert put_res.json()['matching_profile']['annual_family_income_inr'] == 200000
