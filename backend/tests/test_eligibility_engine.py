from typing import Any
import pytest
from fastapi.testclient import TestClient
from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.main import create_app


@pytest.fixture()
def phase3_client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    sources = [
        {
            'id': 'src-jnanabhumi',
            'name': 'Jnanabhumi (Government of Andhra Pradesh)',
            'portal_url': 'https://jnanabhumi.ap.gov.in/',
            'ministry_or_authority': 'Social Welfare Dept, AP',
            'description': 'AP portal',
            'is_verified': True,
        },
        {
            'id': 'src-nsp',
            'name': 'National Scholarship Portal',
            'portal_url': 'https://scholarships.gov.in/',
            'ministry_or_authority': 'MeitY',
            'description': 'NSP',
            'is_verified': True,
        },
    ]

    schemes = [
        {
            'id': 'sch-ap-rtf',
            'slug': 'ap-post-matric-rtf',
            'title': 'Andhra Pradesh Post-Matric Scholarship — RTF',
            'summary': 'Tuition fee reimbursement for AP students.',
            'category': 'Education & Scholarships',
            'government_level': 'state',
            'state_or_ut': 'Andhra Pradesh',
            'ministry_name': 'Social Welfare Department, AP',
            'source_id': 'src-jnanabhumi',
            'official_page_url': 'https://jnanabhumi.ap.gov.in/',
            'benefits_summary': 'Full tuition fee reimbursement',
            'application_deadline': 'Unknown — check official portal',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
        {
            'id': 'sch-vidyonnathi',
            'slug': 'ap-ntr-vidyonnathi',
            'title': 'NTR Vidyonnathi Scheme (Andhra Pradesh)',
            'summary': 'Free UPSC coaching for AP graduates.',
            'category': 'Education & Scholarships',
            'government_level': 'state',
            'state_or_ut': 'Andhra Pradesh',
            'ministry_name': 'Social Welfare Department, AP',
            'source_id': 'src-jnanabhumi',
            'official_page_url': 'https://jnanabhumi.ap.gov.in/',
            'benefits_summary': 'Free coaching + stipend',
            'application_deadline': 'Unknown — check official portal',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
        {
            'id': 'sch-csss',
            'slug': 'central-pm-usp-csss',
            'title': 'PM-USP Central Sector Scheme (CSSS)',
            'summary': 'Central scholarship for top Class 12 graduates.',
            'category': 'Education & Scholarships',
            'government_level': 'central',
            'state_or_ut': None,
            'ministry_name': 'Ministry of Education',
            'source_id': 'src-nsp',
            'official_page_url': 'https://scholarships.gov.in/',
            'benefits_summary': 'Rs. 12,000/yr UG; Rs. 20,000/yr PG',
            'application_deadline': '2026-12-31',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
        {
            'id': 'sch-saksham',
            'slug': 'central-aicte-saksham',
            'title': 'AICTE Saksham Scholarship Scheme',
            'summary': 'Technical education support for specially abled students.',
            'category': 'Accessibility & Social Security',
            'government_level': 'central',
            'state_or_ut': None,
            'ministry_name': 'AICTE',
            'source_id': 'src-nsp',
            'official_page_url': 'https://scholarships.gov.in/',
            'benefits_summary': 'Rs. 50,000/yr',
            'application_deadline': '2026-12-31',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
        {
            'id': 'sch-nmms',
            'slug': 'central-nmms-scholarship',
            'title': 'National Means-cum-Merit Scholarship (NMMS)',
            'summary': 'School scholarship for Class IX–XII.',
            'category': 'Education & Scholarships',
            'government_level': 'central',
            'state_or_ut': None,
            'ministry_name': 'Ministry of Education',
            'source_id': 'src-nsp',
            'official_page_url': 'https://scholarships.gov.in/',
            'benefits_summary': 'Rs. 12,000/yr',
            'application_deadline': 'Unknown — check official portal',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
    ]

    rules = [
        {
            'id': 'r1',
            'scheme_id': 'sch-ap-rtf',
            'rule_key': 'state_or_ut',
            'rule_label': 'State Domicile',
            'rule_operator': 'eq',
            'rule_value': 'Andhra Pradesh',
            'description': 'Must reside in AP.',
            'is_mandatory': True,
            'sort_order': 1,
        },
        {
            'id': 'r2',
            'scheme_id': 'sch-ap-rtf',
            'rule_key': 'annual_family_income_inr',
            'rule_label': 'Annual Family Income',
            'rule_operator': 'lte',
            'rule_value': '250000',
            'description': 'Income <= Rs. 2,50,000.',
            'is_mandatory': True,
            'sort_order': 2,
        },
        {
            'id': 'r3',
            'scheme_id': 'sch-ap-rtf',
            'rule_key': 'education_level',
            'rule_label': 'Course Level',
            'rule_operator': 'in',
            'rule_value': 'iti,polytechnic,ug,pg,phd',
            'description': 'Enrolled in post-matric course.',
            'is_mandatory': True,
            'sort_order': 3,
        },
        {
            'id': 'r4',
            'scheme_id': 'sch-vidyonnathi',
            'rule_key': 'age_min',
            'rule_label': 'Minimum Age',
            'rule_operator': 'gte',
            'rule_value': '21',
            'description': 'At least 21 years old.',
            'is_mandatory': True,
            'sort_order': 1,
        },
        {
            'id': 'r5',
            'scheme_id': 'sch-vidyonnathi',
            'rule_key': 'age_max',
            'rule_label': 'Maximum Age',
            'rule_operator': 'lte',
            'rule_value': '37',
            'description': 'Up to 37 years old.',
            'is_mandatory': True,
            'sort_order': 2,
        },
        {
            'id': 'r6',
            'scheme_id': 'sch-csss',
            'rule_key': 'education_level',
            'rule_label': 'Degree Course Enrollment',
            'rule_operator': 'in',
            'rule_value': 'ug_year1,ug,pg',
            'description': 'Regular UG/PG degree only (diplomas excluded).',
            'is_mandatory': True,
            'sort_order': 1,
        },
        {
            'id': 'r7',
            'scheme_id': 'sch-csss',
            'rule_key': 'class12_percentile',
            'rule_label': 'Class 12 Percentile',
            'rule_operator': 'gte',
            'rule_value': '80',
            'description': 'Above 80th percentile.',
            'is_mandatory': True,
            'sort_order': 2,
        },
        {
            'id': 'r8',
            'scheme_id': 'sch-saksham',
            'rule_key': 'disability_percent',
            'rule_label': 'Minimum Disability Percentage',
            'rule_operator': 'gte',
            'rule_value': '40',
            'description': 'Not less than 40% disability.',
            'is_mandatory': True,
            'sort_order': 1,
        },
        {
            'id': 'r9',
            'scheme_id': 'sch-nmms',
            'rule_key': 'previous_exam_percent',
            'rule_label': 'Minimum Qualifying Marks',
            'rule_operator': 'gte',
            'rule_value': '55',
            'description': '55% general, 50% SC/ST.',
            'is_mandatory': True,
            'sort_order': 1,
        },
    ]

    docs = [
        {
            'id': 'd1',
            'scheme_id': 'sch-ap-rtf',
            'document_name': 'MeeSeva Income Certificate',
            'document_code': 'INCOME_CERT',
            'issuing_authority': 'Tahsildar / MeeSeva',
            'notes': 'Valid AP income cert',
            'is_mandatory': True,
            'sort_order': 1,
        }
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
            if 'slug' in params:
                val = params['slug']
                if val.startswith('in.('):
                    wanted = {x.strip() for x in val[4:-1].split(',')}
                    rows = [r for r in rows if r['slug'] in wanted]
                elif val.startswith('eq.'):
                    rows = [r for r in rows if r['slug'] == val.removeprefix('eq.')]
            if 'government_level' in params:
                rows = [r for r in rows if r['government_level'] == params['government_level'].removeprefix('eq.')]
            if 'state_or_ut' in params:
                target = params['state_or_ut'].removeprefix('ilike.').lower()
                rows = [r for r in rows if (r.get('state_or_ut') or '').lower() == target]
            return rows
        if table == 'eligibility_rules':
            return rules
        if table == 'required_documents':
            return docs
        return []

    monkeypatch.setattr(SupabaseRestClient, 'select', fake_select)
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        supabase_url='https://gnuxbeornkzxibozjdhz.supabase.co',
        supabase_publishable_key='sb_publishable_test_key',
    )
    return TestClient(app)


def test_guest_access_to_regional_schemes_and_evaluator(phase3_client: TestClient) -> None:
    res = phase3_client.get('/api/v1/schemes?level=state&state=Andhra Pradesh')
    assert res.status_code == 200
    body = res.json()
    assert body['total'] == 2
    assert all(item['state_or_ut'] == 'Andhra Pradesh' for item in body['items'])


def test_missing_information_returns_additional_info_required(phase3_client: TestClient) -> None:
    res = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={'state_or_ut': 'Andhra Pradesh', 'scheme_slugs': ['ap-post-matric-rtf']},
    )
    assert res.status_code == 200
    data = res.json()
    assert 'never guarantees government approval' in data['disclaimer']
    scheme = data['results'][0]
    assert scheme['verdict'] == 'needs_more_info'
    assert scheme['satisfied_count'] == 1
    assert scheme['missing_info_count'] == 2
    statuses = {c['rule_key']: c['status'] for c in scheme['criteria']}
    assert statuses['state_or_ut'] == 'satisfied'
    assert statuses['annual_family_income_inr'] == 'additional_information_required'
    assert statuses['education_level'] == 'additional_information_required'


def test_income_age_disability_percentile_and_education_boundaries(phase3_client: TestClient) -> None:
    # Exact upper boundary pass: income=250000, ug_technical_year1, age=21, percentile=80, disability=40
    res_pass = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'state_or_ut': 'Andhra Pradesh',
            'annual_family_income_inr': 250000,
            'education_level': 'ug_technical_year1',
            'age': 21,
            'class12_percentile': 80.0,
            'disability_percent': 40,
            'previous_exam_percent': 50.0,
            'social_category': 'SC',
        },
    )
    assert res_pass.status_code == 200
    by_slug = {r['slug']: r for r in res_pass.json()['results']}
    assert by_slug['ap-post-matric-rtf']['verdict'] == 'potentially_eligible'
    assert by_slug['ap-ntr-vidyonnathi']['verdict'] == 'potentially_eligible'
    assert by_slug['central-pm-usp-csss']['verdict'] == 'potentially_eligible'
    assert by_slug['central-aicte-saksham']['verdict'] == 'potentially_eligible'
    assert by_slug['central-nmms-scholarship']['verdict'] == 'potentially_eligible'

    # Boundary failures: income=250001, age=38, diploma_year1 (excluded from degree-only CSSS),
    # disability=39, previous_exam=50 with General (needs 55%)
    res_fail = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'state_or_ut': 'Telangana',
            'annual_family_income_inr': 250001,
            'education_level': 'diploma_year1',
            'age': 38,
            'class12_percentile': 79.9,
            'disability_percent': 39,
            'previous_exam_percent': 50.0,
            'social_category': 'General',
        },
    )
    assert res_fail.status_code == 200
    fail_by_slug = {r['slug']: r for r in res_fail.json()['results']}
    assert fail_by_slug['ap-post-matric-rtf']['verdict'] == 'not_eligible'
    assert fail_by_slug['ap-ntr-vidyonnathi']['verdict'] == 'not_eligible'
    assert fail_by_slug['central-pm-usp-csss']['verdict'] == 'not_eligible'
    assert fail_by_slug['central-aicte-saksham']['verdict'] == 'not_eligible'
    assert fail_by_slug['central-nmms-scholarship']['verdict'] == 'not_eligible'
