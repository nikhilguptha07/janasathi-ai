import json
from typing import Any

from fastapi.testclient import TestClient
import jwt
import pytest

from app.core.ai_security import assistant_rate_limiter
from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.main import create_app
from app.services.ai_providers import AiProviderOutcome

TEST_JWT_SECRET = 'test-hs256-secret-key-for-janasathi-phase3-adaption'


def _mint_jwt(sub: str, email: str, session_id: str = 'sess-prep-1') -> str:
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
def prep_env(monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
    assistant_rate_limiter._hits.clear()  # noqa: SLF001

    state: dict[str, Any] = {
        'adaption_calls': [],
        'adaption_outcome': None,
        'adaption_configured': True,
        'profiles': {
            '11111111-1111-1111-1111-111111111111': {
                'id': '11111111-1111-1111-1111-111111111111',
                'full_name': 'Karthik Reddy SensitiveName',
                'preferred_language': 'en',
                'state_or_ut': 'Andhra Pradesh',
                'district': 'Guntur SensitiveDistrict',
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
                'age_band': '19',
                'occupation': 'B.A 1st Year',
                'matching_profile': {
                    'state_or_ut': 'Bihar',
                    'education_level': 'ug_year1',
                    'gender': 'female',
                    'application_type': 'fresh',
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
                    'notes': 'Call me at 9876543210 or sensitive@example.com for Aadhaar check',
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
        {'id': 'doc-3', 'scheme_id': 'sch-ap-rtf', 'document_name': 'Aadhaar-linked Bank Passbook', 'document_code': 'AADHAAR_BANK', 'issuing_authority': 'NPCI Mapped Bank', 'notes': 'Active NPCI seeded account', 'is_mandatory': True, 'sort_order': 3},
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
        state['adaption_calls'].append(
            {
                'instructions': instructions,
                'input_payload': input_payload,
                'max_output_tokens': max_output_tokens,
            }
        )
        if state['adaption_outcome'] is not None:
            return state['adaption_outcome']
        return AiProviderOutcome(
            ok=True,
            text=json.dumps(
                {
                    'preparation_summary': '1 of 3 mandatory AP Post-Matric RTF documents confirmed. Prepare your Caste Certificate and verify bank seeding before applying on Jnanabhumi.',
                    'priority_actions': [
                        {
                            'action_id': 'prep-caste-cert',
                            'title': 'Obtain MeeSeva Integrated Caste Certificate',
                            'explanation': 'Request an integrated BC caste certificate via MeeSeva and validate text readability in Document Scanner.',
                            'priority': 'high',
                            'completion_criteria': 'Integrated Caste Certificate checked off in preparation checklist.',
                            'destination_route': '/documents',
                            'destination_label': 'Scan Caste Certificate',
                            'dependencies': [],
                            'linked_document_code': 'CASTE_CERT',
                            'is_completed': True,  # Intentionally True to verify server ignores AI completion claim
                        },
                        {
                            'action_id': 'confirm-bank-seed',
                            'title': 'Confirm NPCI-linked bank passbook privately',
                            'explanation': 'Do not upload raw Aadhaar or bank numbers to external AI; confirm active NPCI seeding locally in your checklist.',
                            'priority': 'high',
                            'completion_criteria': 'Aadhaar-linked Bank Passbook marked ready.',
                            'destination_route': '/journey',
                            'destination_label': 'Confirm Bank Seeding',
                            'dependencies': ['prep-caste-cert'],
                            'linked_document_code': 'AADHAAR_BANK',
                            'is_completed': False,
                        },
                        {
                            'action_id': 'submit-jnanabhumi',
                            'title': 'Verify AY dates & submit on Jnanabhumi',
                            'explanation': 'Check https://jnanabhumi.ap.gov.in/ for active academic year dates before final portal submission.',
                            'priority': 'medium',
                            'completion_criteria': 'Submitted on official Jnanabhumi portal.',
                            'destination_route': '/schemes/ap-post-matric-rtf',
                            'destination_label': 'Open Official Scheme Page',
                            'dependencies': ['confirm-bank-seed'],
                            'linked_document_code': None,
                            'is_completed': False,
                        },
                    ],
                    'important_limitations': [
                        'Final tuition fee reimbursement sanction depends strictly on Jnanabhumi verification.'
                    ],
                }
            ),
            provider='adaption',
            model=settings.adaption_model,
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
            adaption_api_key='test-adaption-secret-value' if state['adaption_configured'] else '',
            adaption_model='qwen3.5-397b',
            adaption_base_url='https://api.prod.adaptionlabs.ai/api/v1',
        )

    app.dependency_overrides[get_settings] = override_settings
    client = TestClient(app)
    return {'client': client, 'state': state}


def test_preparation_plan_adaption_grounding_pii_redaction_and_completion_truth(
    prep_env: dict[str, Any],
) -> None:
    client: TestClient = prep_env['client']
    state: dict[str, Any] = prep_env['state']
    token = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik.private@example.com')

    resp = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token}'},
        json={'scheme_slug': 'ap-post-matric-rtf', 'language': 'en', 'mode': 'generate'},
    )
    assert resp.status_code == 200
    body = resp.json()

    assert body['provider_used'] == 'adaption'
    assert body['model_used'] == 'qwen3.5-397b'
    assert body['ai_status'] == 'active'
    assert body['eligibility_verdict'] == 'potentially_eligible'
    assert body['documents_total'] == 3
    assert body['documents_completed'] == 1
    assert body['readiness_percentage'] == 33
    assert body['checklist_state'] == {
        'INCOME_CERT': True,
        'CASTE_CERT': False,
        'AADHAAR_BANK': False,
    }
    # AI returned is_completed=True for CASTE_CERT, but server must NOT trust it because CASTE_CERT is False
    caste_action = next(a for a in body['priority_actions'] if a['linked_document_code'] == 'CASTE_CERT')
    assert caste_action['is_completed'] is False

    # Verify strict PII scrubbing before sending payload to Adaption AI
    assert len(state['adaption_calls']) == 1
    sent_payload = state['adaption_calls'][0]['input_payload']
    assert 'Karthik' not in sent_payload
    assert 'SensitiveName' not in sent_payload
    assert 'SensitiveDistrict' not in sent_payload
    assert '9876543210' not in sent_payload
    assert 'sensitive@example.com' not in sent_payload
    assert 'karthik.private@example.com' not in sent_payload
    assert '11111111-1111-1111-1111-111111111111' not in sent_payload


def test_preparation_plan_not_eligible_blocks_optimistic_ai_claim(
    prep_env: dict[str, Any],
) -> None:
    client: TestClient = prep_env['client']
    state: dict[str, Any] = prep_env['state']
    token = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik@example.com')

    state['adaption_outcome'] = AiProviderOutcome(
        ok=True,
        text=json.dumps(
            {
                'preparation_summary': 'You are fully eligible for AICTE Pragati! Proceed to submit your application now.',
                'priority_actions': [
                    {
                        'action_id': 'apply-now',
                        'title': 'Submit scholarship form',
                        'explanation': 'Submit right away.',
                        'priority': 'high',
                        'completion_criteria': 'Submitted',
                        'destination_route': '/schemes/central-aicte-pragati',
                        'destination_label': 'Open Portal',
                        'dependencies': [],
                        'linked_document_code': None,
                        'is_completed': False,
                    }
                ],
                'important_limitations': ['None'],
            }
        ),
        provider='adaption',
        model='qwen3.5-397b',
    )

    resp = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token}'},
        json={'scheme_slug': 'central-aicte-pragati', 'language': 'en', 'mode': 'generate'},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body['eligibility_verdict'] == 'not_eligible'
    assert body['ai_status'] == 'validation_rejected'
    assert body['provider_used'] == 'deterministic-fallback'
    assert body['model_used'] is None
    assert any(a['destination_route'] in {'/eligibility', '/schemes'} for a in body['priority_actions'])


@pytest.mark.parametrize(
    'bad_payload',
    [
        {
            'preparation_summary': 'Visit https://unofficial-agent-portal.example/apply immediately for AP scholarship.',
            'priority_actions': [
                {
                    'action_id': 'fake-link',
                    'title': 'Check link',
                    'explanation': 'Open external mirror.',
                    'priority': 'high',
                    'completion_criteria': 'Visited',
                    'destination_route': '/documents',
                    'destination_label': 'Docs',
                    'dependencies': [],
                }
            ],
            'important_limitations': [],
        },
        {
            'preparation_summary': 'You will get Rs. 99,999 every semester upon applying cleanly.',
            'priority_actions': [
                {
                    'action_id': 'fake-amount',
                    'title': 'Claim bonus',
                    'explanation': 'Verify Rs. 99,999 credit.',
                    'priority': 'high',
                    'completion_criteria': 'Claimed',
                    'destination_route': '/documents',
                    'destination_label': 'Docs',
                    'dependencies': [],
                }
            ],
            'important_limitations': [],
        },
        {
            'preparation_summary': 'Official deadline is 2026-11-30 so submit before closure.',
            'priority_actions': [
                {
                    'action_id': 'fake-deadline',
                    'title': 'Beat deadline',
                    'explanation': 'Last date 2026-11-30 guaranteed.',
                    'priority': 'high',
                    'completion_criteria': 'Done',
                    'destination_route': '/documents',
                    'destination_label': 'Docs',
                    'dependencies': [],
                }
            ],
            'important_limitations': [],
        },
    ],
)
def test_preparation_plan_rejects_hallucinated_urls_amounts_and_deadlines(
    prep_env: dict[str, Any],
    bad_payload: dict[str, Any],
) -> None:
    client: TestClient = prep_env['client']
    state: dict[str, Any] = prep_env['state']
    token = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik@example.com')

    state['adaption_outcome'] = AiProviderOutcome(
        ok=True,
        text=json.dumps(bad_payload),
        provider='adaption',
        model='qwen3.5-397b',
    )

    resp = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token}'},
        json={'scheme_slug': 'ap-post-matric-rtf', 'language': 'en', 'mode': 'generate'},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body['ai_status'] == 'validation_rejected'
    assert body['provider_used'] == 'deterministic-fallback'
    assert body['model_used'] is None


@pytest.mark.parametrize(
    ('outcome', 'expected_status'),
    [
        (AiProviderOutcome(ok=True, text='Here is your plan without json', provider='adaption', model='qwen3.5-397b'), 'invalid_response'),
        (AiProviderOutcome(ok=False, text='', error_code='timeout', error_message='Request timed out', provider='adaption', model='qwen3.5-397b'), 'timeout'),
        (AiProviderOutcome(ok=False, text='', error_code='quota_exceeded', error_message='429 limit reached', provider='adaption', model='qwen3.5-397b'), 'quota_exceeded'),
    ],
)
def test_preparation_plan_graceful_fallbacks_never_mislabel_provider(
    prep_env: dict[str, Any],
    outcome: AiProviderOutcome,
    expected_status: str,
) -> None:
    client: TestClient = prep_env['client']
    state: dict[str, Any] = prep_env['state']
    token = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik@example.com')
    state['adaption_outcome'] = outcome

    resp = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token}'},
        json={'scheme_slug': 'ap-post-matric-rtf', 'language': 'en', 'mode': 'generate'},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body['ai_status'] == expected_status
    assert body['provider_used'] == 'deterministic-fallback'
    assert body['model_used'] is None
    assert len(body['priority_actions']) >= 2


def test_preparation_plan_adaptive_refresh_and_material_change_detection(
    prep_env: dict[str, Any],
) -> None:
    client: TestClient = prep_env['client']
    state: dict[str, Any] = prep_env['state']
    token = _mint_jwt('11111111-1111-1111-1111-111111111111', 'karthik@example.com')

    gen_resp = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token}'},
        json={'scheme_slug': 'ap-post-matric-rtf', 'language': 'en', 'mode': 'generate'},
    )
    assert gen_resp.status_code == 200
    fp1 = gen_resp.json()['context_fingerprint']
    assert len(state['adaption_calls']) == 1

    # Citizen checks CASTE_CERT in persisted progress and performs cheap refresh_state
    state['progress']['11111111-1111-1111-1111-111111111111'][0]['checklist_state']['CASTE_CERT'] = True
    ref_resp = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'scheme_slug': 'ap-post-matric-rtf',
            'language': 'en',
            'mode': 'refresh_state',
            'previous_fingerprint': fp1,
        },
    )
    assert ref_resp.status_code == 200
    ref_body = ref_resp.json()
    # refresh_state MUST NOT call Adaption AI again
    assert len(state['adaption_calls']) == 1
    assert ref_body['ai_status'] == 'deterministic_refresh'
    assert ref_body['readiness_percentage'] == 67
    assert ref_body['documents_completed'] == 2
    assert ref_body['material_change_detected'] is True

    same_resp = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'scheme_slug': 'ap-post-matric-rtf',
            'language': 'en',
            'mode': 'refresh_state',
            'previous_fingerprint': ref_body['context_fingerprint'],
        },
    )
    assert same_resp.status_code == 200
    assert same_resp.json()['material_change_detected'] is False


def test_preparation_plan_multilingual_te_hi_and_account_isolation(
    prep_env: dict[str, Any],
) -> None:
    client: TestClient = prep_env['client']
    state: dict[str, Any] = prep_env['state']

    # Guest / second citizen must never see Karthik's progress or Andhra Pradesh domicile
    token2 = _mint_jwt('22222222-2222-2222-2222-222222222222', 'meena@example.com')
    resp_te = client.post(
        '/api/v1/intelligence/preparation-plan',
        headers={'Authorization': f'Bearer {token2}'},
        json={'scheme_slug': 'central-pm-usp-csss', 'language': 'te', 'mode': 'refresh_state'},
    )
    assert resp_te.status_code == 200
    body_te = resp_te.json()
    assert body_te['documents_completed'] == 0
    assert body_te['eligibility_verdict'] == 'needs_more_info'
    assert 'class12_percentile' in body_te['missing_profile_fields']
    assert 'అదనపు' in body_te['eligibility_verdict_label']

    # Unconfigured credential fallback in Hindi
    state['adaption_configured'] = False
    resp_hi = client.post(
        '/api/v1/intelligence/preparation-plan',
        json={'scheme_slug': 'central-pm-usp-csss', 'language': 'hi', 'mode': 'generate'},
    )
    assert resp_hi.status_code == 200
    body_hi = resp_hi.json()
    assert body_hi['ai_status'] == 'credential_required'
    assert body_hi['provider_used'] == 'deterministic-fallback'
    assert 'अतिरिक्त जानकारी' in body_hi['eligibility_verdict_label']
