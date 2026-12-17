from typing import Any
from fastapi.testclient import TestClient
import pytest

from app.core.ai_security import assistant_rate_limiter
from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.main import create_app
from app.services import rag_assistant


_MINI_SCHEMES: list[dict[str, Any]] = [
    {
        'id': 'sch-pragati',
        'slug': 'central-aicte-pragati',
        'title': 'AICTE Pragati Scholarship for Girl Students (Degree & Diploma)',
        'summary': 'Supports female students pursuing AICTE-approved technical education.',
        'category': 'Technical Education',
        'government_level': 'central',
        'state_or_ut': None,
        'ministry_name': 'AICTE / Ministry of Education',
        'official_page_url': 'https://www.aicte-india.org/schemes/students-development-schemes/Pragati/General-Instructions',
        'official_source_id': 'src-aicte',
        'benefits_summary': 'Rs. 50,000 per annum toward tuition and incidentals',
        'application_deadline': 'Annual cycle on NSP (Verify live dates)',
        'last_verified_at': '2026-12-16T00:00:00Z',
        'status': 'published',
    },
    {
        'id': 'sch-csss',
        'slug': 'central-pm-usp-csss',
        'title': 'PM-USP Central Sector Scheme of Scholarships (CSSS)',
        'summary': 'National merit-cum-means scholarship based on Class XII Board percentile.',
        'category': 'Higher Education',
        'government_level': 'central',
        'state_or_ut': None,
        'ministry_name': 'Department of Higher Education, Ministry of Education',
        'official_page_url': 'https://scholarships.gov.in/',
        'official_source_id': 'src-nsp',
        'benefits_summary': 'Rs. 12,000/yr (UG) and Rs. 20,000/yr (PG)',
        'application_deadline': 'Annual cycle on NSP',
        'last_verified_at': '2026-12-16T00:00:00Z',
        'status': 'published',
    },
]

_MINI_RULES: list[dict[str, Any]] = [
    {
        'id': 'r-p-1',
        'scheme_id': 'sch-pragati',
        'rule_key': 'gender',
        'rule_label': 'Female Applicant',
        'rule_operator': 'eq',
        'rule_value': 'female',
        'description': 'Applicant must be a female student.',
        'is_mandatory': True,
        'sort_order': 1,
    },
    {
        'id': 'r-p-2',
        'scheme_id': 'sch-pragati',
        'rule_key': 'aicte_approved_institution',
        'rule_label': 'AICTE Approved Course',
        'rule_operator': 'eq',
        'rule_value': 'true',
        'description': 'Admitted to AICTE-approved technical diploma/degree.',
        'is_mandatory': True,
        'sort_order': 2,
    },
    {
        'id': 'r-p-3',
        'scheme_id': 'sch-pragati',
        'rule_key': 'annual_family_income_inr',
        'rule_label': 'Annual Family Income <= Rs. 8,00,000',
        'rule_operator': 'lte',
        'rule_value': '800000',
        'description': 'Total annual family income must not exceed Rs. 8 lakh.',
        'is_mandatory': True,
        'sort_order': 3,
    },
]

_MINI_DOCS: list[dict[str, Any]] = [
    {
        'id': 'd-p-1',
        'scheme_id': 'sch-pragati',
        'document_name': 'Family Income Certificate',
        'document_code': 'INCOME_CERT',
        'issuing_authority': 'Tahsildar / Revenue Authority',
        'notes': 'Valid for current financial year.',
        'is_mandatory': True,
        'sort_order': 1,
    },
]


@pytest.fixture()
def semifinal_client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    assistant_rate_limiter.clear()

    async def fake_select(
        self: SupabaseRestClient,
        table: str,
        *,
        params: dict[str, str] | None = None,
        user_token: str | None = None,
    ) -> list[dict[str, Any]]:
        params = params or {}
        if table == 'official_sources':
            return [
                {
                    'id': 'src-aicte',
                    'name': 'AICTE Pragati Portal',
                    'portal_url': 'https://www.aicte-india.org/',
                    'ministry_or_authority': 'AICTE',
                    'description': 'Official AICTE scholarship guidelines',
                    'is_verified': True,
                },
                {
                    'id': 'src-nsp',
                    'name': 'National Scholarship Portal',
                    'portal_url': 'https://scholarships.gov.in/',
                    'ministry_or_authority': 'Ministry of Education',
                    'description': 'National portal',
                    'is_verified': True,
                },
            ]
        if table == 'verified_schemes':
            rows = list(_MINI_SCHEMES)
            if params.get('slug', '').startswith('eq.'):
                target = params['slug'][3:]
                rows = [r for r in rows if r['slug'] == target]
            return rows
        if table == 'eligibility_rules':
            return list(_MINI_RULES)
        if table == 'required_documents':
            return list(_MINI_DOCS)
        return []

    monkeypatch.setattr(SupabaseRestClient, 'select', fake_select)
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        supabase_url='https://example.supabase.co',
        supabase_publishable_key='sb_publishable_test',
        gemini_api_key='fake-gemini-key',
        adaption_api_key='fake-adaption-key',
        email_otp_mode='off',
    )
    return TestClient(app)


@pytest.mark.parametrize(
    ('prompt', 'language'),
    [
        ('What documents do I need for this scholarship?', 'en'),
        ('ఈ స్కాలర్‌షిప్ కు ఏ పత్రాలు కావాలి?', 'te'),
        ('इस छात्रवृत्ति के लिए कौन से दस्तावेज़ चाहिए?', 'hi'),
    ],
)
def test_ambiguous_document_request_never_calls_ai_without_scheme(
    semifinal_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
    prompt: str,
    language: str,
) -> None:
    calls: list[str] = []

    async def fail_gemini(*args: Any, **kwargs: Any) -> Any:
        calls.append('gemini')
        raise AssertionError('Gemini must not be called for ambiguous document requests')

    async def fail_adaption(*args: Any, **kwargs: Any) -> Any:
        calls.append('adaption')
        raise AssertionError('Adaption must not be called for ambiguous document requests')

    monkeypatch.setattr(rag_assistant, 'call_gemini_generate', fail_gemini)
    monkeypatch.setattr(rag_assistant, 'call_adaption_responses', fail_adaption)

    res = semifinal_client.post(
        '/api/v1/assistant/chat',
        json={
            'message': prompt,
            'language': language,
            'scheme_slugs': [],
            'include_adaption_brief': True,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert calls == []
    assert body['model_used'] is None
    assert body['citations'] == []
    assert body['grounded_in_verified_data'] is True
    assert 'AICTE Pragati' in body['reply']


def test_comparison_query_not_treated_as_ambiguous_doc_query(
    semifinal_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def mock_gemini(*args: Any, **kwargs: Any) -> Any:
        from app.services.ai_providers import AiProviderOutcome

        return AiProviderOutcome(
            ok=True,
            provider='gemini',
            model='gemini-test',
            text='PM-USP CSSS Fresh applications require Class 12 percentile; Renewal requires marks and attendance.',
        )

    monkeypatch.setattr(rag_assistant, 'call_gemini_generate', mock_gemini)
    res = semifinal_client.post(
        '/api/v1/assistant/chat',
        json={
            'message': 'Compare PM-USP CSSS Fresh Class 12 Board percentile vs Renewal requirements.',
            'language': 'en',
            'scheme_slugs': [],
            'include_adaption_brief': False,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body['engine'] == 'gemini-via-fastapi'
    assert 'Class 12 percentile' in body['reply']


def test_rag_assistant_localized_messages_avoid_database_jargon() -> None:
    for lang, pack in rag_assistant._LOCALIZED_MESSAGES.items():
        combined = ' '.join(pack.values())
        for banned in ('Supabase', 'PostgreSQL', 'డేటాబేస్', 'डेटाबेस', 'Deterministic'):
            assert banned not in combined, f'{lang} localized copy contained {banned!r}'


def test_pragati_unmet_gender_and_skipped_income_preserve_strict_verdict(
    semifinal_client: TestClient,
) -> None:
    res = semifinal_client.post(
        '/api/v1/eligibility/evaluate',
        json={
            'gender': 'male',
            'aicte_approved_institution': True,
            'annual_family_income_inr': None,
        },
    )
    assert res.status_code == 200
    pragati = next(r for r in res.json()['results'] if r['slug'] == 'central-aicte-pragati')
    assert pragati['verdict'] == 'not_eligible'
    criteria_by_key = {c['rule_key']: c for c in pragati['criteria']}
    assert criteria_by_key['gender']['status'] == 'not_satisfied'
    assert criteria_by_key['aicte_approved_institution']['status'] == 'satisfied'
    assert criteria_by_key['annual_family_income_inr']['status'] == 'additional_information_required'
