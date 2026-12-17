import json
from pathlib import Path
import re
import sys
from typing import Any

from fastapi.testclient import TestClient
import jwt
import pytest

from app.core.ai_security import assistant_rate_limiter
from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.main import create_app
from app.services.ai_providers import AiProviderOutcome

TEST_JWT_SECRET = 'test-hs256-secret-key-for-janasathi-phase4-reports'
TEST_HMAC_SECRET = 'test-hmac-secret-key-for-janasathi-phase4-reports'


def _mint_jwt(sub: str, email: str, session_id: str = 'sess-rep-1') -> str:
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


def _extract_pdf_text(pdf_bytes: bytes) -> list[str]:
    qa_site = Path(r'D:\Janasathi AI\reports\phase4-report-qa\.qa-site')
    if str(qa_site) not in sys.path:
        sys.path.insert(0, str(qa_site))
    import pypdfium2 as pdfium  # noqa: PLC0415

    doc = pdfium.PdfDocument(pdf_bytes)
    pages_txt: list[str] = []
    for page in doc:
        tp = page.get_textpage()
        pages_txt.append(tp.get_text_bounded())
    return pages_txt


@pytest.fixture()
def report_env(monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
    assistant_rate_limiter._hits.clear()  # noqa: SLF001

    state: dict[str, Any] = {
        'adaption_calls': 0,
        'profiles': {
            '11111111-1111-1111-1111-111111111111': {
                'id': '11111111-1111-1111-1111-111111111111',
                'full_name': 'Karthik Reddy SensitiveDisplay',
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
                    'annual_family_income_inr': 200000,
                },
            },
        },
        'saved_schemes': {
            '11111111-1111-1111-1111-111111111111': [{'scheme_slug': 'ap-post-matric-rtf'}],
        },
        'progress': {
            '11111111-1111-1111-1111-111111111111': [
                {
                    'scheme_slug': 'ap-post-matric-rtf',
                    'status': 'preparing_documents',
                    'checklist_state': {'INCOME_CERT': True},
                    'notes': 'Secret personal Aadhaar 1234-5678-9012 and phone 9876543210',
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
            'application_deadline': '2026-12-31 (NSP AY 2026-27)',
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
    ]

    rules = [
        {'id': 'rtf-1', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'state_or_ut', 'rule_label': 'State Domicile', 'rule_operator': 'eq', 'rule_value': 'Andhra Pradesh', 'description': 'AP resident', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'rtf-2', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'education_level', 'rule_label': 'Post-Matric Course Level', 'rule_operator': 'in', 'rule_value': 'iti,polytechnic,ug,pg,phd', 'description': 'Post-matric course', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'rtf-3', 'scheme_id': 'sch-ap-rtf', 'rule_key': 'annual_family_income_inr', 'rule_label': 'Annual Family Income', 'rule_operator': 'lte', 'rule_value': '250000', 'description': '<= Rs. 2,50,000', 'is_mandatory': True, 'sort_order': 3},
        {'id': 'csss-1', 'scheme_id': 'sch-csss', 'rule_key': 'class12_percentile', 'rule_label': 'Class 12 Board Percentile', 'rule_operator': 'gte', 'rule_value': '80', 'description': '>=80th percentile', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'csss-2', 'scheme_id': 'sch-csss', 'rule_key': 'annual_family_income_inr', 'rule_label': 'Annual Family Income', 'rule_operator': 'lte', 'rule_value': '450000', 'description': '<= Rs. 4,50,000', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'prag-1', 'scheme_id': 'sch-pragati', 'rule_key': 'gender', 'rule_label': 'Applicant Gender', 'rule_operator': 'eq', 'rule_value': 'female', 'description': 'Girl students only', 'is_mandatory': True, 'sort_order': 1},
    ]

    docs = [
        {'id': 'doc-1', 'scheme_id': 'sch-ap-rtf', 'document_name': 'Integrated Income Certificate', 'document_code': 'INCOME_CERT', 'issuing_authority': 'MeeSeva / Tahsildar', 'notes': 'Valid below Rs. 2.5L', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'doc-2', 'scheme_id': 'sch-ap-rtf', 'document_name': 'Integrated Caste Certificate', 'document_code': 'CASTE_CERT', 'issuing_authority': 'MeeSeva', 'notes': 'For BC/SC/ST/Kapu/EBC', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'doc-3', 'scheme_id': 'sch-ap-rtf', 'document_name': 'Aadhaar-linked Bank Passbook', 'document_code': 'AADHAAR_BANK', 'issuing_authority': 'NPCI Mapped Bank', 'notes': 'Active NPCI account', 'is_mandatory': True, 'sort_order': 3},
        {'id': 'doc-4', 'scheme_id': 'sch-csss', 'document_name': 'Class 12 Board Marksheet', 'document_code': 'CLASS12_MARKSHEET', 'issuing_authority': 'State/CBSE Board', 'notes': 'Must verify >=80th percentile', 'is_mandatory': True, 'sort_order': 1},
        {'id': 'doc-5', 'scheme_id': 'sch-csss', 'document_name': 'Family Income Certificate', 'document_code': 'INCOME_CERT', 'issuing_authority': 'Tahsildar', 'notes': 'Under Rs. 4.5L', 'is_mandatory': True, 'sort_order': 2},
        {'id': 'doc-6', 'scheme_id': 'sch-pragati', 'document_name': 'Bonafide Technical Certificate', 'document_code': 'BONAFIDE', 'issuing_authority': 'College Principal', 'notes': 'First-year AICTE college', 'is_mandatory': True, 'sort_order': 1},
    ]

    def _uid_from_token(user_token: str | None) -> str:
        assert user_token
        payload = jwt.decode(
            user_token,
            TEST_JWT_SECRET,
            algorithms=['HS256'],
            audience='authenticated',
        )
        return str(payload['sub'])

    async def fake_select(
        self: SupabaseRestClient,
        table: str,
        *,
        params: dict[str, str] | None = None,
        user_token: str | None = None,
    ) -> list[dict[str, Any]]:
        params = params or {}
        if table == 'verified_schemes':
            slug_filter = str(params.get('slug', ''))
            if slug_filter.startswith('in.(') and slug_filter.endswith(')'):
                wanted = {s.strip() for s in slug_filter[4:-1].split(',') if s.strip()}
                return [s for s in schemes if s['slug'] in wanted]
            return list(schemes)
        if table == 'official_sources':
            return list(sources)
        if table == 'eligibility_rules':
            return list(rules)
        if table == 'required_documents':
            return list(docs)
        if table == 'citizen_profiles':
            uid = _uid_from_token(user_token)
            prof = state['profiles'].get(uid)
            return [dict(prof)] if prof else []
        if table == 'saved_schemes':
            uid = _uid_from_token(user_token)
            return list(state['saved_schemes'].get(uid, []))
        if table == 'application_progress':
            uid = _uid_from_token(user_token)
            return list(state['progress'].get(uid, []))
        return []

    async def fake_adaption_call(
        *,
        settings: Settings,
        instructions: str,
        input_payload: Any,
        max_output_tokens: int | None = None,
    ) -> AiProviderOutcome:
        state['adaption_calls'] += 1
        return AiProviderOutcome(
            ok=True,
            text=json.dumps(
                {
                    'preparation_summary': 'Genuine Adaption roadmap: Income Certificate is confirmed (33%). Next complete your MeeSeva Caste Certificate and NPCI bank verification.',
                    'priority_actions': [
                        {
                            'action_id': 'adaption-caste-cert',
                            'title': 'Verify Integrated Caste Certificate',
                            'explanation': 'Download latest MeeSeva BC certificate and verify text quality.',
                            'priority': 'high',
                            'completion_criteria': 'Checked in preparation checklist.',
                            'destination_route': '/documents',
                            'destination_label': 'Document Scanner',
                            'dependencies': [],
                            'linked_document_code': 'CASTE_CERT',
                            'is_completed': False,
                        },
                        {
                            'action_id': 'adaption-bank-seed',
                            'title': 'Confirm NPCI-seeded passbook locally',
                            'explanation': 'Verify active Aadhaar bank seeding without sharing raw IDs.',
                            'priority': 'high',
                            'completion_criteria': 'Checked locally in checklist.',
                            'destination_route': '/journey',
                            'destination_label': 'Checklist',
                            'dependencies': ['adaption-caste-cert'],
                            'linked_document_code': 'AADHAAR_BANK',
                            'is_completed': False,
                        },
                    ],
                    'important_limitations': ['Portal approval rests with Social Welfare Dept.'],
                }
            ),
            provider='adaption',
            model='qwen3.5-397b',
        )

    monkeypatch.setattr(SupabaseRestClient, 'select', fake_select)
    monkeypatch.setattr('app.services.adaption_planner.call_adaption_responses', fake_adaption_call)

    app = create_app()

    def override_settings() -> Settings:
        return Settings(
            _env_file=None,
            supabase_url='https://example.supabase.co',
            supabase_publishable_key='sb_publishable_test_key',
            supabase_jwt_secret=TEST_JWT_SECRET,
            attestation_hmac_secret=TEST_HMAC_SECRET,
            adaption_api_key='test-adaption-secret-value',
            adaption_model='qwen3.5-397b',
            adaption_base_url='https://api.prod.adaptionlabs.ai/api/v1',
        )

    app.dependency_overrides[get_settings] = override_settings
    client = TestClient(app)
    return {'client': client, 'state': state}


def test_individual_report_attested_adaption_privacy_and_clickable_links(
    report_env: dict[str, Any],
) -> None:
    client: TestClient = report_env['client']
    state: dict[str, Any] = report_env['state']
    token = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik.private@example.com')

    # Generate an attested Adaption plan first
    plan_resp = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token}'},
        json={'scheme_slug': 'ap-post-matric-rtf', 'language': 'en', 'mode': 'generate'},
    )
    assert plan_resp.status_code == 200
    plan_data = plan_resp.json()
    assert plan_data['attestation_token']
    assert state['adaption_calls'] == 1

    snapshot = {
        'scheme_slug': 'ap-post-matric-rtf',
        'model_used': plan_data['model_used'],
        'context_fingerprint': plan_data['context_fingerprint'],
        'preparation_summary': plan_data['preparation_summary'],
        'priority_actions': plan_data['priority_actions'],
        'important_limitations': plan_data['important_limitations'],
        'attestation_token': plan_data['attestation_token'],
    }

    # Privacy default: include_citizen_name=False omits citizen name & all PII
    prev_resp = client.post(
        '/api/v1/reports/scholarship/preview',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'scheme_slug': 'ap-post-matric-rtf',
            'language': 'en',
            'include_citizen_name': False,
            'adaption_plan_snapshot': snapshot,
        },
    )
    assert prev_resp.status_code == 200
    prev = prev_resp.json()
    assert prev['included_citizen_name'] is None
    assert prev['readiness_percentages'] == [33]
    assert prev['roadmap_provider'] == 'adaption'
    assert prev['roadmap_model'] == 'qwen3.5-397b'
    assert prev['roadmap_stale'] is False
    assert prev['multilingual_shaping_supported'] is True

    # Download PDF (verify Adaption AI NOT re-called!)
    pdf_resp = client.post(
        '/api/v1/reports/scholarship/pdf',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'scheme_slug': 'ap-post-matric-rtf',
            'language': 'en',
            'include_citizen_name': False,
            'adaption_plan_snapshot': snapshot,
        },
    )
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers['content-type'].startswith('application/pdf')
    assert state['adaption_calls'] == 1
    pdf_bytes = pdf_resp.content
    assert pdf_bytes[:5] == b'%PDF-'
    assert len(pdf_bytes) > 8000
    assert b'jnanabhumi.ap.gov.in' in pdf_bytes

    pages_txt = _extract_pdf_text(pdf_bytes)
    joined_txt = '\n'.join(pages_txt)
    assert 'AP Post-Matric Scholarship' in joined_txt
    assert 'Potentially Eligible' in joined_txt
    assert 'Genuine Adaption roadmap' in joined_txt
    assert '33%' in joined_txt
    # Strict privacy checks:
    assert 'Karthik' not in joined_txt
    assert 'SensitiveDisplay' not in joined_txt
    assert '1234-5678-9012' not in joined_txt
    assert '9876543210' not in joined_txt
    assert 'karthik.private@example.com' not in joined_txt


def test_stale_adaption_detection_and_spoofed_snapshot_rejection(
    report_env: dict[str, Any],
) -> None:
    client: TestClient = report_env['client']
    state: dict[str, Any] = report_env['state']
    token = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik@example.com')

    plan_resp = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token}'},
        json={'scheme_slug': 'ap-post-matric-rtf', 'language': 'en', 'mode': 'generate'},
    )
    plan_data = plan_resp.json()
    snapshot = {
        'scheme_slug': 'ap-post-matric-rtf',
        'model_used': plan_data['model_used'],
        'context_fingerprint': plan_data['context_fingerprint'],
        'preparation_summary': plan_data['preparation_summary'],
        'priority_actions': plan_data['priority_actions'],
        'important_limitations': plan_data['important_limitations'],
        'attestation_token': plan_data['attestation_token'],
    }

    # Check another document -> roadmap must flag stale AND recompute 67% readiness authoritatively
    state['progress']['11111111-1111-1111-1111-111111111111'][0]['checklist_state']['CASTE_CERT'] = True
    stale_prev = client.post(
        '/api/v1/reports/scholarship/preview',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'scheme_slug': 'ap-post-matric-rtf',
            'language': 'en',
            'adaption_plan_snapshot': snapshot,
        },
    ).json()
    assert stale_prev['readiness_percentages'] == [67]
    assert stale_prev['roadmap_provider'] == 'adaption'
    assert stale_prev['roadmap_stale'] is True

    # Tamper with summary -> signature check rejects spoofed AI text cleanly and uses deterministic fallback!
    spoofed = {
        **snapshot,
        'preparation_summary': 'You are 100% approved for Rs. 99,999 bonus guarantee.',
    }
    tampered_prev = client.post(
        '/api/v1/reports/scholarship/preview',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'scheme_slug': 'ap-post-matric-rtf',
            'language': 'en',
            'adaption_plan_snapshot': spoofed,
        },
    ).json()
    assert tampered_prev['roadmap_provider'] == 'deterministic-fallback'
    assert tampered_prev['roadmap_model'] is None

    tampered_pdf = client.post(
        '/api/v1/reports/scholarship/pdf',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'scheme_slug': 'ap-post-matric-rtf',
            'language': 'en',
            'adaption_plan_snapshot': spoofed,
        },
    )
    txt = '\n'.join(_extract_pdf_text(tampered_pdf.content))
    assert '99,999' not in txt
    assert 'Deterministic Checklist (Non-AI)' in txt


def test_ineligible_and_guest_missing_info_reports_and_cross_account_isolation(
    report_env: dict[str, Any],
) -> None:
    client: TestClient = report_env['client']
    token1 = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik@example.com')
    token2 = _mint_jwt('22222222-2222-2222-2222-222222222222', 'meena@example.com')

    # Male citizen exporting AICTE Pragati -> Mandatory Conditions Not Met
    inelig_pdf = client.post(
        '/api/v1/reports/scholarship/pdf',
        headers={'Authorization': f'Bearer {token1}'},
        json={'scheme_slug': 'central-aicte-pragati', 'language': 'en'},
    )
    assert inelig_pdf.status_code == 200
    inelig_txt = re.sub(r'\s+', ' ', '\n'.join(_extract_pdf_text(inelig_pdf.content)))
    assert 'Mandatory Conditions Not Met' in inelig_txt
    assert 'Applicant Gender' in inelig_txt

    # Guest with incomplete profile on PM-USP CSSS -> uses ONLY guest profile & confirmations
    guest_pdf = client.post(
        '/api/v1/reports/scholarship/pdf',
        json={
            'scheme_slug': 'central-pm-usp-csss',
            'language': 'en',
            'include_citizen_name': True,
            'guest_display_name': 'Guest Student Alpha',
            'manual_confirmations': ['INCOME_CERT'],
            'profile': {'annual_family_income_inr': 200000},
        },
    )
    assert guest_pdf.status_code == 200
    guest_txt = re.sub(r'\s+', ' ', '\n'.join(_extract_pdf_text(guest_pdf.content)))
    assert 'Additional Information Required' in guest_txt
    assert 'Guest Student Alpha' in guest_txt
    assert '50%' in guest_txt
    assert 'Karthik' not in guest_txt

    # Account 2 (Meena) must never see Account 1's INCOME_CERT=True or name even if guest_display_name passed
    acc2_prev = client.post(
        '/api/v1/reports/scholarship/preview',
        headers={'Authorization': f'Bearer {token2}'},
        json={
            'scheme_slug': 'ap-post-matric-rtf',
            'language': 'en',
            'include_citizen_name': True,
            'guest_display_name': 'Spoofed Karthik',
        },
    ).json()
    assert acc2_prev['included_citizen_name'] == 'Meena Kumari'
    assert acc2_prev['readiness_percentages'] == [0]

    # Forged / bad Bearer token must fail strictly with 401
    bad_auth = client.post(
        '/api/v1/reports/scholarship/pdf',
        headers={'Authorization': 'Bearer invalid.jwt.token'},
        json={'scheme_slug': 'ap-post-matric-rtf', 'language': 'en'},
    )
    assert bad_auth.status_code == 401


def test_comparison_three_schemes_and_multilingual_te_hi_shaping(
    report_env: dict[str, Any],
) -> None:
    client: TestClient = report_env['client']
    token1 = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik@example.com')

    # 3-scheme comparison PDF
    comp_resp = client.post(
        '/api/v1/reports/comparison/pdf',
        headers={'Authorization': f'Bearer {token1}'},
        json={
            'scheme_slugs': ['ap-post-matric-rtf', 'central-pm-usp-csss', 'central-aicte-pragati'],
            'language': 'en',
        },
    )
    assert comp_resp.status_code == 200
    assert comp_resp.headers['content-type'].startswith('application/pdf')
    comp_txt = '\n'.join(_extract_pdf_text(comp_resp.content))
    assert 'Side-by-Side Verified Scholarship Comparison' in comp_txt
    assert 'AP Post-Matric Scholarship' in comp_txt
    assert 'PM-USP Central Sector Scheme' in comp_txt
    assert 'AICTE Pragati' in comp_txt
    assert '33%' in comp_txt

    # More than 3 schemes rejected cleanly
    over_limit = client.post(
        '/api/v1/reports/comparison/pdf',
        json={
            'scheme_slugs': ['s1', 's2', 's3', 's4'],
            'language': 'en',
        },
    )
    assert over_limit.status_code == 422

    # Telugu & Hindi PDF generation shape verification (zero garbled font/URL leakage)
    for lang, expected_marker in [('te', 'సమాచారం'), ('hi', 'पात्रता')]:
        r = client.post(
            '/api/v1/reports/scholarship/pdf',
            headers={'Authorization': f'Bearer {token1}'},
            json={'scheme_slug': 'ap-post-matric-rtf', 'language': lang},
        )
        assert r.status_code == 200
        assert r.content[:5] == b'%PDF-'
        txt = re.sub(r'\s+', ' ', '\n'.join(_extract_pdf_text(r.content)))
        assert expected_marker in txt
        assert 'https://jnanabhumi.ap.gov.in/' in txt
        assert 'MUUn' not in txt
