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
            'id': 'src-myscheme',
            'name': 'myScheme (National Portal)',
            'portal_url': 'https://www.myscheme.gov.in/',
            'ministry_or_authority': 'NeGD / MeitY',
            'description': 'myScheme',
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
            'summary': 'Tuition fee reimbursement for AP Convener Quota students.',
            'category': 'Education & Scholarships',
            'government_level': 'state',
            'state_or_ut': 'Andhra Pradesh',
            'ministry_name': 'Social Welfare Department, AP',
            'source_id': 'src-jnanabhumi',
            'official_page_url': 'https://jnanabhumi.ap.gov.in/',
            'benefits_summary': 'Full tuition fee reimbursement',
            'application_deadline': 'Unknown — active AY 2026-27 cycle dates not published on Jnanabhumi landing page',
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
            'application_deadline': 'Unknown — active AY 2026-27 notification dates not published',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
        {
            'id': 'sch-csss',
            'slug': 'central-pm-usp-csss',
            'title': 'PM-USP Central Sector Scheme (CSSS)',
            'summary': 'Central scholarship for top Class 12 Board percentile graduates.',
            'category': 'Education & Scholarships',
            'government_level': 'central',
            'state_or_ut': None,
            'ministry_name': 'Ministry of Education',
            'source_id': 'src-myscheme',
            'official_page_url': 'https://www.myscheme.gov.in/schemes/pm-usp-csss',
            'benefits_summary': 'Rs. 12,000/yr UG; Rs. 20,000/yr PG',
            'application_deadline': '2026-12-31 (NSP AY 2026-27 open 02 Jun 2026–31 Dec 2026)',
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
            'official_page_url': 'https://scholarships.gov.in/public/schemeGuidelines/AICTE/AICTE_2012_G.pdf',
            'benefits_summary': 'Rs. 50,000/yr',
            'application_deadline': '2026-12-31 (NSP AY 2026-27 open 01 Jun 2026–31 Dec 2026)',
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
            'official_page_url': 'https://www.education.gov.in/en/national-means-cum-merit-scholarship-scheme-nmmss',
            'benefits_summary': 'Rs. 12,000/yr',
            'application_deadline': '2026-12-31 (Student Application till 31 Dec 2026; Institute verification closed 30 Nov 2026)',
            'status': 'published',
            'last_verified_at': '2026-12-11T00:00:00Z',
        },
    ]

    rules = [
        # AP RTF mandatory rules (including Convener Quota & individual asset restrictions)
        {'id': 'rtf-1', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'state_or_ut', 'rule_label': 'State Domicile', 'rule_operator': 'eq', 'rule_value': 'Andhra Pradesh', 'description': 'Must reside in AP.', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'rtf-2', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'education_level', 'rule_label': 'Post-Matric Course Level', 'rule_operator': 'in', 'rule_value': 'iti,polytechnic,ug,pg,phd', 'description': 'Enrolled in post-matric course.', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'rtf-3', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_convener_quota', 'rule_label': 'Convener Quota Admission', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'Convener quota Category-A.', 'is_mandatory': True, 'sort_order': 3},
        {'id': 'rtf-4', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'annual_family_income_inr', 'rule_label': 'Annual Family Income', 'rule_operator': 'lte', 'rule_value': '250000', 'description': 'Income <= Rs. 2,50,000.', 'is_mandatory': True, 'sort_order': 4},
        {'id': 'rtf-5', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'social_category', 'rule_label': 'Eligible Category', 'rule_operator': 'in', 'rule_value': 'SC,ST,BC,EBC,Kapu,Minority,PwD', 'description': 'Target social/PwD category.', 'is_mandatory': True, 'sort_order': 5},
        {'id': 'rtf-6', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'attendance_percent', 'rule_label': 'Aggregate Attendance', 'rule_operator': 'gte', 'rule_value': '75', 'description': 'At least 75% attendance.', 'is_mandatory': True, 'sort_order': 6},
        {'id': 'rtf-7', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_land_within_limit', 'rule_label': 'Agricultural Land Cap', 'rule_operator': 'eq', 'rule_value': 'true', 'description': '<10 acres wet / <25 acres dry.', 'is_mandatory': True, 'sort_order': 7},
        {'id': 'rtf-8', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_no_four_wheeler', 'rule_label': 'Four-Wheeler Restriction', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'No personal four-wheeler.', 'is_mandatory': True, 'sort_order': 8},
        {'id': 'rtf-9', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_urban_property_within_limit', 'rule_label': 'Urban Property Limit', 'rule_operator': 'eq', 'rule_value': 'true', 'description': '<1500 sq.ft built-up.', 'is_mandatory': True, 'sort_order': 9},
        {'id': 'rtf-10', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_no_govt_employee_or_pensioner', 'rule_label': 'Govt Employee Restriction', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'No regular govt employee/pensioner.', 'is_mandatory': True, 'sort_order': 10},
        {'id': 'rtf-11', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'ap_no_income_tax_payee', 'rule_label': 'Income Tax Restriction', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'No income-tax payee in family.', 'is_mandatory': True, 'sort_order': 11},

        # NTR Vidyonnathi
        {'id': 'nv-1', 'scheme_id': 'sch-vidyonnathi', 'rule_key': 'age_min', 'rule_label': 'Minimum Age', 'rule_operator': 'gte', 'rule_value': '21', 'description': 'At least 21 years old.', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'nv-2', 'scheme_id': 'sch-vidyonnathi', 'rule_key': 'age_max', 'rule_label': 'Category-Aware Maximum Age', 'rule_operator': 'lte', 'rule_value': '37', 'description': '32 Kapu/Brahmin/Minority/EBC, 35 BC, 37 SC/ST, 42 PwD.', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'nv-3', 'scheme_id': 'sch-vidyonnathi', 'rule_key': 'social_category', 'rule_label': 'Eligible Social Category', 'rule_operator': 'in', 'rule_value': 'SC,ST,BC,EBC,Kapu,Minority,Brahmin', 'description': 'Eligible categories.', 'is_mandatory': True, 'sort_order': 3},

        # PM-USP CSSS Fresh vs Renewal & Board Percentile
        {'id': 'csss-1', 'scheme_id': 'sch-csss', 'rule_key': 'application_type', 'rule_label': 'Application Type', 'rule_operator': 'in', 'rule_value': 'fresh,renewal', 'description': 'Fresh or Renewal.', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'csss-2', 'scheme_id': 'sch-csss', 'rule_key': 'education_level', 'rule_label': 'Degree Course Enrollment', 'rule_operator': 'in', 'rule_value': 'ug_year1,ug_technical_year1,ug,ug_final,ug_technical_lateral,pg', 'description': 'Regular UG/PG degree only (diplomas excluded).', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'csss-3', 'scheme_id': 'sch-csss', 'rule_key': 'class12_percentile', 'rule_label': 'Class 12 Board Stream Percentile', 'rule_operator': 'gte', 'rule_value': '80', 'description': 'Above 80th board percentile (Fresh only).', 'is_mandatory': True, 'sort_order': 3},
        {'id': 'csss-4', 'scheme_id': 'sch-csss', 'rule_key': 'previous_exam_percent', 'rule_label': 'Previous Exam Marks %', 'rule_operator': 'gte', 'rule_value': '50', 'description': 'Minimum 50% exam marks (Renewal only).', 'is_mandatory': True, 'sort_order': 4},
        {'id': 'csss-5', 'scheme_id': 'sch-csss', 'rule_key': 'attendance_percent', 'rule_label': 'Attendance %', 'rule_operator': 'gte', 'rule_value': '75', 'description': 'Minimum 75% attendance (Renewal only).', 'is_mandatory': True, 'sort_order': 5},
        {'id': 'csss-6', 'scheme_id': 'sch-csss', 'rule_key': 'annual_family_income_inr', 'rule_label': 'Gross Annual Family Income', 'rule_operator': 'lte', 'rule_value': '450000', 'description': 'Income <= Rs. 4,50,000.', 'is_mandatory': True, 'sort_order': 6},
        {'id': 'csss-7', 'scheme_id': 'sch-csss', 'rule_key': 'no_other_scholarship', 'rule_label': 'No Concurrent Scholarship', 'rule_operator': 'eq', 'rule_value': 'true', 'description': 'No other scholarship.', 'is_mandatory': True, 'sort_order': 7},

        # Saksham
        {'id': 'sak-1', 'scheme_id': 'sch-saksham', 'rule_key': 'disability_percent', 'rule_label': 'Minimum Disability Percentage', 'rule_operator': 'gte', 'rule_value': '40', 'description': 'Not less than 40% disability.', 'is_mandatory': True, 'sort_order': 1},

        # NMMS
        {'id': 'nmms-1', 'scheme_id': 'sch-nmms', 'rule_key': 'previous_exam_percent', 'rule_label': 'Minimum Qualifying Marks', 'rule_operator': 'gte', 'rule_value': '55', 'description': '55% general, 50% SC/ST.', 'is_mandatory': True, 'sort_order': 1},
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


def test_guest_access_to_regional_schemes_and_scheme_specific_urls(phase3_client: TestClient) -> None:
    res = phase3_client.get('/api/v1/schemes?level=state&state=Andhra Pradesh')
    assert res.status_code == 200
    body = res.json()
    assert body['total'] == 2
    assert all(item['state_or_ut'] == 'Andhra Pradesh' for item in body['items'])

    # Verify evaluated criteria carry scheme-specific official URLs
    eval_res = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={'scheme_slugs': ['central-pm-usp-csss', 'central-aicte-saksham', 'central-nmms-scholarship']},
    )
    assert eval_res.status_code == 200
    by_slug = {r['slug']: r for r in eval_res.json()['results']}
    assert by_slug['central-pm-usp-csss']['official_source_url'] == 'https://www.myscheme.gov.in/schemes/pm-usp-csss'
    assert by_slug['central-aicte-saksham']['official_source_url'] == 'https://scholarships.gov.in/public/schemeGuidelines/AICTE/AICTE_2012_G.pdf'
    assert by_slug['central-nmms-scholarship']['official_source_url'] == 'https://www.education.gov.in/en/national-means-cum-merit-scholarship-scheme-nmmss'


def test_missing_mandatory_information_returns_additional_info_required(phase3_client: TestClient) -> None:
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
    assert scheme['missing_info_count'] == 10
    statuses = {c['rule_key']: c['status'] for c in scheme['criteria']}
    assert statuses['state_or_ut'] == 'satisfied'
    assert statuses['ap_convener_quota'] == 'additional_information_required'
    assert statuses['ap_no_four_wheeler'] == 'additional_information_required'
    assert statuses['ap_land_within_limit'] == 'additional_information_required'
    assert statuses['ap_urban_property_within_limit'] == 'additional_information_required'


def test_pm_usp_csss_percentile_strictness_and_fresh_vs_renewal(phase3_client: TestClient) -> None:
    # 1. Missing application_type must return additional_information_required even if marks % is high
    res_missing_type = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'education_level': 'ug_year1',
            'previous_exam_percent': 92.0,
            'annual_family_income_inr': 300000,
            'no_other_scholarship': True,
            'scheme_slugs': ['central-pm-usp-csss'],
        },
    )
    assert res_missing_type.status_code == 200
    csss_missing = res_missing_type.json()['results'][0]
    assert csss_missing['verdict'] == 'needs_more_info'
    statuses = {c['rule_key']: c['status'] for c in csss_missing['criteria']}
    assert statuses['application_type'] == 'additional_information_required'
    assert statuses['class12_percentile'] == 'additional_information_required'

    # 2. Fresh CSSS with high raw marks % (previous_exam_percent=95) but missing board percentile -> needs_more_info
    res_raw_marks_only = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'application_type': 'fresh',
            'education_level': 'ug_year1',
            'previous_exam_percent': 95.0,
            'annual_family_income_inr': 450000,
            'no_other_scholarship': True,
            'scheme_slugs': ['central-pm-usp-csss'],
        },
    )
    assert res_raw_marks_only.status_code == 200
    assert res_raw_marks_only.json()['results'][0]['verdict'] == 'needs_more_info'

    # 3. Fresh CSSS complete pass (>=80th board percentile, 1st-year regular UG, income <=4.5L, no other scholarship)
    res_fresh_pass = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'application_type': 'fresh',
            'education_level': 'ug_technical_year1',
            'class12_percentile': 80.0,
            'annual_family_income_inr': 450000,
            'no_other_scholarship': True,
            'scheme_slugs': ['central-pm-usp-csss'],
        },
    )
    assert res_fresh_pass.status_code == 200
    assert res_fresh_pass.json()['results'][0]['verdict'] == 'potentially_eligible'

    # 4. Fresh CSSS with 79.9 board percentile or diploma_year1 -> not_eligible
    res_fresh_fail = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'application_type': 'fresh',
            'education_level': 'diploma_year1',
            'class12_percentile': 79.9,
            'annual_family_income_inr': 450000,
            'no_other_scholarship': True,
            'scheme_slugs': ['central-pm-usp-csss'],
        },
    )
    assert res_fresh_fail.status_code == 200
    assert res_fresh_fail.json()['results'][0]['verdict'] == 'not_eligible'

    # 5. Renewal CSSS passes with >=50% exam marks & >=75% attendance without re-submitting Class 12 percentile
    res_renewal_pass = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'application_type': 'renewal',
            'education_level': 'ug',
            'previous_exam_percent': 50.0,
            'attendance_percent': 75.0,
            'annual_family_income_inr': 450000,
            'no_other_scholarship': True,
            'scheme_slugs': ['central-pm-usp-csss'],
        },
    )
    assert res_renewal_pass.status_code == 200
    assert res_renewal_pass.json()['results'][0]['verdict'] == 'potentially_eligible'

    # 6. Renewal CSSS fails when marks < 50% or attendance < 75%
    res_renewal_fail = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'application_type': 'renewal',
            'education_level': 'ug',
            'previous_exam_percent': 49.9,
            'attendance_percent': 74.0,
            'annual_family_income_inr': 450000,
            'no_other_scholarship': True,
            'scheme_slugs': ['central-pm-usp-csss'],
        },
    )
    assert res_renewal_fail.status_code == 200
    assert res_renewal_fail.json()['results'][0]['verdict'] == 'not_eligible'


def test_ap_mandatory_asset_quota_category_and_vidyonnathi_age_rules(phase3_client: TestClient) -> None:
    valid_ap_rtf = {
        'state_or_ut': 'Andhra Pradesh',
        'education_level': 'ug_technical_year1',
        'ap_convener_quota': True,
        'annual_family_income_inr': 250000,
        'social_category': 'BC',
        'attendance_percent': 75.0,
        'ap_land_within_limit': True,
        'ap_no_four_wheeler': True,
        'ap_urban_property_within_limit': True,
        'ap_no_govt_employee_or_pensioner': True,
        'ap_no_income_tax_payee': True,
        'scheme_slugs': ['ap-post-matric-rtf'],
    }
    assert phase3_client.post('/api/v1/eligibility/evaluate', json=valid_ap_rtf).json()['results'][0]['verdict'] == 'potentially_eligible'

    # Failing ANY single mandatory AP asset, quota, attendance, or category check marks scheme not_eligible
    for field, bad_val in [
        ('ap_convener_quota', False),
        ('ap_no_four_wheeler', False),
        ('ap_land_within_limit', False),
        ('ap_urban_property_within_limit', False),
        ('ap_no_govt_employee_or_pensioner', False),
        ('ap_no_income_tax_payee', False),
        ('attendance_percent', 74.9),
        ('social_category', 'General'),
    ]:
        payload = dict(valid_ap_rtf, **{field: bad_val})
        res = phase3_client.post('/api/v1/eligibility/evaluate', json=payload).json()['results'][0]
        assert res['verdict'] == 'not_eligible', f'Expected not_eligible when {field}={bad_val}'

    # General category student WITH >=40% disability qualifies under PwD for AP RTF
    pwd_payload = dict(valid_ap_rtf, social_category='General', disability_percent=40)
    assert phase3_client.post('/api/v1/eligibility/evaluate', json=pwd_payload).json()['results'][0]['verdict'] == 'potentially_eligible'

    # NTR Vidyonnathi category-aware age ceiling tests
    assert phase3_client.post('/api/v1/eligibility/evaluate', json={'age': 32, 'social_category': 'Kapu', 'scheme_slugs': ['ap-ntr-vidyonnathi']}).json()['results'][0]['verdict'] == 'potentially_eligible'
    assert phase3_client.post('/api/v1/eligibility/evaluate', json={'age': 33, 'social_category': 'Kapu', 'scheme_slugs': ['ap-ntr-vidyonnathi']}).json()['results'][0]['verdict'] == 'not_eligible'
    assert phase3_client.post('/api/v1/eligibility/evaluate', json={'age': 37, 'social_category': 'SC', 'scheme_slugs': ['ap-ntr-vidyonnathi']}).json()['results'][0]['verdict'] == 'potentially_eligible'
    assert phase3_client.post('/api/v1/eligibility/evaluate', json={'age': 38, 'social_category': 'SC', 'scheme_slugs': ['ap-ntr-vidyonnathi']}).json()['results'][0]['verdict'] == 'not_eligible'
    assert phase3_client.post('/api/v1/eligibility/evaluate', json={'age': 42, 'social_category': 'Kapu', 'disability_percent': 40, 'scheme_slugs': ['ap-ntr-vidyonnathi']}).json()['results'][0]['verdict'] == 'potentially_eligible'
    assert phase3_client.post('/api/v1/eligibility/evaluate', json={'age': 35, 'scheme_slugs': ['ap-ntr-vidyonnathi']}).json()['results'][0]['verdict'] == 'needs_more_info'


def test_nmms_sc_st_relaxation_and_saksham_disability_boundary(phase3_client: TestClient) -> None:
    res_pass = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'disability_percent': 40,
            'previous_exam_percent': 50.0,
            'social_category': 'SC',
            'scheme_slugs': ['central-aicte-saksham', 'central-nmms-scholarship'],
        },
    )
    by_slug = {r['slug']: r for r in res_pass.json()['results']}
    assert by_slug['central-aicte-saksham']['verdict'] == 'potentially_eligible'
    assert by_slug['central-nmms-scholarship']['verdict'] == 'potentially_eligible'

    res_fail = phase3_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'disability_percent': 39,
            'previous_exam_percent': 50.0,
            'social_category': 'General',
            'scheme_slugs': ['central-aicte-saksham', 'central-nmms-scholarship'],
        },
    )
    fail_by_slug = {r['slug']: r for r in res_fail.json()['results']}
    assert fail_by_slug['central-aicte-saksham']['verdict'] == 'not_eligible'
    assert fail_by_slug['central-nmms-scholarship']['verdict'] == 'not_eligible'
