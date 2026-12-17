from typing import Any
import jwt
import pytest
from fastapi.testclient import TestClient
from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.main import create_app


TEST_JWT_SECRET = 'test-hs256-secret-key-for-janasathi-phase2-only'


def _mint_test_jwt(
    sub: str,
    email: str,
    audience: str = 'authenticated',
    email_confirmed_at: str | None = '2026-12-01T00:00:00Z',
) -> str:
    payload: dict[str, Any] = {'sub': sub, 'email': email, 'aud': audience, 'role': 'authenticated'}
    if email_confirmed_at is not None:
        payload['email_confirmed_at'] = email_confirmed_at
    return jwt.encode(
        payload,
        TEST_JWT_SECRET,
        algorithm='HS256',
    )


class InMemoryRlsSupabaseStore:
    """
    Simulates Supabase PostgREST + PostgreSQL Row Level Security enforcement
    so FastAPI routes and token-forwarding isolation can be verified offline.
    """

    def __init__(self) -> None:
        self.official_sources = [
            {
                'id': 'src-1',
                'name': 'National Scholarship Portal',
                'portal_url': 'https://scholarships.gov.in/',
                'ministry_or_authority': 'MeitY',
                'description': 'Official scholarship portal',
                'is_verified': True,
            }
        ]
        self.verified_schemes = [
            {
                'id': 'sch-1',
                'slug': 'post-matric-test-ref',
                'title': 'Sample Published Reference',
                'summary': 'Verified schema structure record for API integration tests.',
                'category': 'Education & Scholarships',
                'government_level': 'central',
                'state_or_ut': None,
                'ministry_name': 'Ministry of Education',
                'source_id': 'src-1',
                'official_page_url': 'https://scholarships.gov.in/',
                'status': 'published',
                'last_verified_at': '2026-12-01T00:00:00Z',
            },
            {
                'id': 'sch-draft',
                'slug': 'unpublished-draft-scheme',
                'title': 'Hidden Draft Scheme',
                'summary': 'Must not leak via public API.',
                'category': 'Education & Scholarships',
                'government_level': 'state',
                'state_or_ut': 'Telangana',
                'ministry_name': 'State Dept',
                'source_id': 'src-1',
                'official_page_url': 'https://scholarships.gov.in/',
                'status': 'draft',
                'last_verified_at': None,
            },
        ]
        self.eligibility_rules = [
            {
                'id': 'rule-1',
                'scheme_id': 'sch-1',
                'rule_key': 'enrollment',
                'rule_label': 'Institution Enrollment',
                'rule_operator': 'text',
                'rule_value': 'Enrolled in recognized institution',
                'description': 'Must hold valid admission',
                'is_mandatory': True,
                'sort_order': 1,
            }
        ]
        self.required_documents = [
            {
                'id': 'doc-1',
                'scheme_id': 'sch-1',
                'document_name': 'Bonafide Student Certificate',
                'document_code': 'BONAFIDE',
                'issuing_authority': 'Educational Institution',
                'notes': 'Signed by head of institution',
                'is_mandatory': True,
                'sort_order': 1,
            }
        ]
        self.citizen_profiles: dict[str, dict[str, Any]] = {}
        self.saved_schemes: dict[tuple[str, str], dict[str, Any]] = {}
        self.application_progress: dict[tuple[str, str], dict[str, Any]] = {}

    @staticmethod
    def _extract_sub(user_token: str | None) -> str | None:
        if not user_token:
            return None
        decoded = jwt.decode(
            user_token,
            TEST_JWT_SECRET,
            algorithms=['HS256'],
            audience='authenticated',
        )
        return str(decoded['sub'])


@pytest.fixture()
def unconfigured_client() -> TestClient:
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        supabase_url='',
        supabase_publishable_key='',
        supabase_anon_key='',
        supabase_jwt_secret='',
    )
    return TestClient(app)


@pytest.fixture()
def rls_client(monkeypatch: pytest.MonkeyPatch) -> tuple[TestClient, InMemoryRlsSupabaseStore]:
    store = InMemoryRlsSupabaseStore()

    async def fake_ping(self: SupabaseRestClient) -> bool:
        return True

    async def fake_select(
        self: SupabaseRestClient,
        table: str,
        *,
        params: dict[str, str],
        user_token: str | None = None,
    ) -> list[dict[str, Any]]:
        uid = store._extract_sub(user_token)
        if table == 'official_sources':
            rows = [r for r in store.official_sources if r['is_verified']]
            if 'id' in params:
                target = params['id'].removeprefix('eq.')
                rows = [r for r in rows if r['id'] == target]
            return rows

        if table == 'verified_schemes':
            rows = [r for r in store.verified_schemes if r['status'] == 'published']
            if 'slug' in params:
                slug = params['slug'].removeprefix('eq.')
                rows = [r for r in rows if r['slug'] == slug]
            if 'category' in params:
                cat = params['category'].removeprefix('eq.')
                rows = [r for r in rows if r['category'] == cat]
            if 'government_level' in params:
                lvl = params['government_level'].removeprefix('eq.')
                rows = [r for r in rows if r['government_level'] == lvl]
            if 'or' in params:
                term = params['or'].split('*')[1].lower() if '*' in params['or'] else ''
                rows = [
                    r
                    for r in rows
                    if term in r['title'].lower() or term in r['summary'].lower()
                ]
            return rows

        if table == 'eligibility_rules':
            sid = params['scheme_id'].removeprefix('eq.')
            return [r for r in store.eligibility_rules if r['scheme_id'] == sid]

        if table == 'required_documents':
            sid = params['scheme_id'].removeprefix('eq.')
            return [r for r in store.required_documents if r['scheme_id'] == sid]

        if table == 'citizen_profiles':
            assert uid is not None, 'RLS requires authenticated JWT'
            row = store.citizen_profiles.get(uid)
            return [row] if row else []

        if table == 'saved_schemes':
            assert uid is not None, 'RLS requires authenticated JWT'
            return [r for (owner, _), r in store.saved_schemes.items() if owner == uid]

        if table == 'application_progress':
            assert uid is not None, 'RLS requires authenticated JWT'
            return [r for (owner, _), r in store.application_progress.items() if owner == uid]

        return []

    async def fake_upsert(
        self: SupabaseRestClient,
        table: str,
        *,
        payload: dict[str, Any],
        user_token: str,
        on_conflict: str,
    ) -> dict[str, Any]:
        uid = store._extract_sub(user_token)
        assert uid is not None

        if table == 'citizen_profiles':
            assert payload['id'] == uid, 'RLS forbids writing another user profile'
            row = {
                'id': uid,
                'full_name': payload.get('full_name', ''),
                'preferred_language': payload.get('preferred_language', 'en'),
                'state_or_ut': payload.get('state_or_ut', ''),
                'district': payload.get('district', ''),
                'age_band': payload.get('age_band', ''),
                'occupation': payload.get('occupation', ''),
                'updated_at': '2026-12-11T14:00:00Z',
            }
            store.citizen_profiles[uid] = row
            return row

        if table == 'saved_schemes':
            assert payload['user_id'] == uid, 'RLS forbids saving under another user_id'
            slug = payload['scheme_slug']
            row = {
                'id': f'saved-{uid}-{slug}',
                'user_id': uid,
                'scheme_id': payload.get('scheme_id'),
                'scheme_slug': slug,
                'notes': payload.get('notes', ''),
                'created_at': '2026-12-11T14:00:00Z',
            }
            store.saved_schemes[(uid, slug)] = row
            return row

        if table == 'application_progress':
            assert payload['user_id'] == uid, 'RLS forbids modifying another user progress'
            slug = payload['scheme_slug']
            row = {
                'id': f'prog-{uid}-{slug}',
                'user_id': uid,
                'scheme_id': payload.get('scheme_id'),
                'scheme_slug': slug,
                'status': payload.get('status', 'not_started'),
                'checklist_state': payload.get('checklist_state', {}),
                'notes': payload.get('notes', ''),
                'updated_at': '2026-12-11T14:00:00Z',
            }
            store.application_progress[(uid, slug)] = row
            return row

        raise AssertionError(f'Unexpected table {table}')

    async def fake_delete(
        self: SupabaseRestClient,
        table: str,
        *,
        params: dict[str, str],
        user_token: str,
    ) -> int:
        uid = store._extract_sub(user_token)
        assert uid is not None
        if table == 'saved_schemes':
            slug = params['scheme_slug'].removeprefix('eq.')
            if (uid, slug) in store.saved_schemes:
                del store.saved_schemes[(uid, slug)]
                return 1
            return 0
        return 0

    monkeypatch.setattr(SupabaseRestClient, 'ping_database', fake_ping)
    monkeypatch.setattr(SupabaseRestClient, 'select', fake_select)
    monkeypatch.setattr(SupabaseRestClient, 'upsert', fake_upsert)
    monkeypatch.setattr(SupabaseRestClient, 'delete', fake_delete)

    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        supabase_url='https://gnuxbeornkzxibozjdhz.supabase.co',
        supabase_publishable_key='sb_publishable_test_key_only',
        supabase_jwt_secret=TEST_JWT_SECRET,
    )
    return TestClient(app), store


def test_publishable_key_headers_never_leak_key_as_bearer() -> None:
    settings = Settings(
        _env_file=None,
        supabase_url='https://gnuxbeornkzxibozjdhz.supabase.co',
        supabase_publishable_key='sb_publishable_example_public_key_123',
    )
    rest = SupabaseRestClient(settings)

    anon_headers = rest._headers()
    assert anon_headers['apikey'] == 'sb_publishable_example_public_key_123'
    assert 'Authorization' not in anon_headers

    user_jwt = _mint_test_jwt('user-1', 'citizen@example.in')
    auth_headers = rest._headers(user_token=user_jwt)
    assert auth_headers['apikey'] == 'sb_publishable_example_public_key_123'
    assert auth_headers['Authorization'] == f'Bearer {user_jwt}'


def test_unconfigured_health_and_schemes_are_honest(unconfigured_client: TestClient) -> None:
    health = unconfigured_client.get('/api/v1/health')
    assert health.status_code == 200
    body = health.json()
    assert body['supabase_configured'] is False
    assert body['database_reachable'] is False
    assert body['status'] == 'degraded'

    schemes = unconfigured_client.get('/api/v1/schemes')
    assert schemes.status_code == 200
    s_body = schemes.json()
    assert s_body['items'] == []
    assert s_body['total'] == 0
    assert s_body['source'] == 'unconfigured'


def test_protected_routes_require_valid_bearer_token(
    rls_client: tuple[TestClient, InMemoryRlsSupabaseStore],
) -> None:
    client, _ = rls_client
    for method, path in [
        ('GET', '/api/v1/profile'),
        ('PUT', '/api/v1/profile'),
        ('GET', '/api/v1/saved-schemes'),
        ('POST', '/api/v1/saved-schemes'),
        ('GET', '/api/v1/progress'),
    ]:
        res = client.request(method, path)
        assert res.status_code == 401

    bad_aud = _mint_test_jwt('user-a', 'a@example.in', audience='anon')
    res = client.get('/api/v1/profile', headers={'Authorization': f'Bearer {bad_aud}'})
    assert res.status_code == 401


def test_public_schemes_listing_details_and_draft_exclusion(
    rls_client: tuple[TestClient, InMemoryRlsSupabaseStore],
) -> None:
    client, _ = rls_client

    listing = client.get('/api/v1/schemes')
    assert listing.status_code == 200
    data = listing.json()
    assert data['total'] == 1
    assert data['items'][0]['slug'] == 'post-matric-test-ref'

    # Draft scheme must remain hidden
    draft = client.get('/api/v1/schemes/unpublished-draft-scheme')
    assert draft.status_code == 404

    detail = client.get('/api/v1/schemes/post-matric-test-ref')
    assert detail.status_code == 200
    d_body = detail.json()
    assert d_body['official_source']['name'] == 'National Scholarship Portal'
    assert len(d_body['eligibility_rules']) == 1
    assert len(d_body['required_documents']) == 1


def test_user_data_isolation_across_profile_saved_and_progress(
    rls_client: tuple[TestClient, InMemoryRlsSupabaseStore],
) -> None:
    client, _ = rls_client
    token_a = _mint_test_jwt('11111111-1111-1111-1111-111111111111', 'a@example.in')
    token_b = _mint_test_jwt('22222222-2222-2222-2222-222222222222', 'b@example.in')

    headers_a = {'Authorization': f'Bearer {token_a}'}
    headers_b = {'Authorization': f'Bearer {token_b}'}

    # User A sets profile, saves a scheme, and logs progress
    put_profile_a = client.put(
        '/api/v1/profile',
        headers=headers_a,
        json={
            'full_name': 'Asha Devi',
            'preferred_language': 'hi',
            'state_or_ut': 'Bihar',
            'district': 'Patna',
            'age_band': '18 – 25',
            'occupation': 'Student / Researcher',
        },
    )
    assert put_profile_a.status_code == 200
    assert put_profile_a.json()['full_name'] == 'Asha Devi'

    save_a = client.post(
        '/api/v1/saved-schemes',
        headers=headers_a,
        json={'scheme_slug': 'education-scholarships', 'notes': 'Asha bookmark'},
    )
    assert save_a.status_code == 201

    prog_a = client.put(
        '/api/v1/progress/education-scholarships',
        headers=headers_a,
        json={
            'status': 'preparing_documents',
            'checklist_state': {'aadhaar': True},
            'notes': 'Gathering bonafide',
        },
    )
    assert prog_a.status_code == 200

    # User B must NEVER see User A's profile, saved schemes, or progress
    prof_b = client.get('/api/v1/profile', headers=headers_b)
    assert prof_b.status_code == 200
    assert prof_b.json()['id'] == '22222222-2222-2222-2222-222222222222'
    assert prof_b.json()['full_name'] == ''

    saved_b = client.get('/api/v1/saved-schemes', headers=headers_b)
    assert saved_b.status_code == 200
    assert saved_b.json() == []

    prog_b = client.get('/api/v1/progress', headers=headers_b)
    assert prog_b.status_code == 200
    assert prog_b.json() == []

    # User B attempting to delete User A's bookmark gets 404 and leaves A's data intact
    del_b = client.delete('/api/v1/saved-schemes/education-scholarships', headers=headers_b)
    assert del_b.status_code == 404

    saved_a = client.get('/api/v1/saved-schemes', headers=headers_a)
    assert len(saved_a.json()) == 1
