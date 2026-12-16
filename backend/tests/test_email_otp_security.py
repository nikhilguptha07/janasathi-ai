import asyncio
from datetime import datetime, timedelta, timezone
from pathlib import Path
import re
import sqlite3
from typing import Any

import httpx
import jwt
import pytest
from fastapi.testclient import TestClient

from app.core.ai_security import assistant_rate_limiter
from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.main import create_app
from app.services.email_provider import EmailDispatchResult, email_provider
from app.services.email_template import build_login_otp_email
from app.services.otp_store import SupabasePostgresOtpStore

TEST_JWT_SECRET = 'test-hs256-secret-key-for-janasathi-phase2-only'
TEST_OTP_HMAC_SECRET = 'super-strong-hmac-secret-for-unit-tests-only-64-chars-long!!'


def _mint_test_jwt(
    sub: str,
    email: str,
    *,
    session_id: str = 'sess-1111',
    audience: str = 'authenticated',
) -> str:
    return jwt.encode(
        {
            'sub': sub,
            'email': email,
            'session_id': session_id,
            'aal': 'aal1',
            'aud': audience,
            'role': 'authenticated',
        },
        TEST_JWT_SECRET,
        algorithm='HS256',
    )


def _setup_mock_supabase_and_resend(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    *,
    rollout_mode: str = 'required',
    email_confirmed: bool = True,
    resend_api_key: str = 're_test_key',
    resend_from_email: str = 'JANASATHI AI Security <security@janasathi.example>',
    resend_ok: bool = True,
) -> dict[str, Any]:
    assistant_rate_limiter._hits.clear()
    captured: dict[str, Any] = {
        'emails': [],
        'profiles': {},
        'saved': {},
        'progress': {},
    }
    db_file = str(tmp_path / 'otp_test.sqlite3')

    # Mock authoritative Supabase `/auth/v1/user` identity fetch
    async def fake_fetch_auth_user(token: str, settings: Settings) -> dict[str, Any]:
        claims = jwt.decode(
            token,
            TEST_JWT_SECRET,
            algorithms=['HS256'],
            audience='authenticated',
        )
        return {
            'id': claims['sub'],
            'email': claims['email'],
            'email_confirmed_at': '2026-12-10T00:00:00Z' if email_confirmed else None,
        }

    monkeypatch.setattr('app.core.security.fetch_supabase_auth_user', fake_fetch_auth_user)
    monkeypatch.setattr('app.routers.auth_otp.fetch_supabase_auth_user', fake_fetch_auth_user)

    # Capture transactional Resend payloads cleanly without network
    async def fake_send_email(
        self: Any,
        *,
        settings: Settings,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
        idempotency_key: str | None = None,
    ) -> EmailDispatchResult:
        if not settings.resend_api_key.strip() or not settings.resend_from_email.strip():
            return EmailDispatchResult(
                ok=False,
                provider='resend',
                status_code=503,
                error='Email verification delivery is not configured on the server.',
            )
        if not resend_ok:
            return EmailDispatchResult(
                ok=False,
                provider='resend',
                status_code=503,
                error='Resend provider outage during test.',
            )
        code_match = re.search(r'\b(\d{6})\b', text_body)
        captured['emails'].append(
            {
                'to': to_email,
                'subject': subject,
                'html': html_body,
                'text': text_body,
                'otp': code_match.group(1) if code_match else '',
            }
        )
        return EmailDispatchResult(ok=True, provider='resend', message_id='msg_123', status_code=200)

    monkeypatch.setattr(type(email_provider), 'send_email', fake_send_email)

    async def fake_select(
        self: SupabaseRestClient,
        table: str,
        *,
        params: dict[str, str],
        user_token: str | None = None,
    ) -> list[dict[str, Any]]:
        if table == 'verified_schemes':
            return [
                {
                    'id': 'sch-1',
                    'slug': 'pm-usp-csss',
                    'title': 'PM-USP CSSS',
                    'summary': 'Public scheme',
                    'category': 'Education & Scholarships',
                    'government_level': 'central',
                    'state_or_ut': None,
                    'ministry_name': 'Ministry of Education',
                    'source_id': 'src-1',
                    'official_page_url': 'https://scholarships.gov.in/',
                    'status': 'published',
                }
            ]
        if table == 'official_sources':
            return [
                {
                    'id': 'src-1',
                    'name': 'National Scholarship Portal',
                    'portal_url': 'https://scholarships.gov.in/',
                    'ministry_or_authority': 'MoE',
                    'description': '',
                    'is_verified': True,
                }
            ]
        if table in ('eligibility_rules', 'required_documents'):
            return []
        if table == 'citizen_profiles' and user_token:
            uid = jwt.decode(user_token, TEST_JWT_SECRET, algorithms=['HS256'], audience='authenticated')['sub']
            row = captured['profiles'].get(uid) or {'id': uid, 'full_name': 'Verified Citizen'}
            return [row]
        if table == 'saved_schemes':
            return []
        if table == 'application_progress':
            return []
        return []

    async def fake_upsert(
        self: SupabaseRestClient,
        table: str,
        *,
        payload: dict[str, Any],
        user_token: str,
        on_conflict: str,
    ) -> dict[str, Any]:
        uid = payload.get('id') or payload.get('user_id')
        if table == 'citizen_profiles':
            row = {**payload, 'updated_at': '2026-12-16T10:00:00Z'}
            captured['profiles'][uid] = row
            return row
        return {**payload, 'id': 'item-1', 'updated_at': '2026-12-16T10:00:00Z'}

    monkeypatch.setattr(SupabaseRestClient, 'select', fake_select)
    monkeypatch.setattr(SupabaseRestClient, 'upsert', fake_upsert)

    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        environment='development',
        supabase_url='https://gnuxbeornkzxibozjdhz.supabase.co',
        supabase_publishable_key='sb_publishable_test_only',
        supabase_jwt_secret=TEST_JWT_SECRET,
        email_otp_mode=rollout_mode,  # type: ignore[arg-type]
        email_otp_ttl_seconds=300,
        email_otp_resend_cooldown_seconds=60,
        email_otp_max_attempts=5,
        email_otp_session_ttl_seconds=43200,
        otp_hmac_secret=TEST_OTP_HMAC_SECRET,
        otp_sqlite_path=db_file,
        resend_api_key=resend_api_key,
        resend_from_email=resend_from_email,
    )
    return {'client': TestClient(app), 'captured': captured, 'db_file': db_file}


def test_email_template_contains_security_notices_and_no_pii() -> None:
    for lang in ('en', 'te', 'hi'):
        subject, html, text = build_login_otp_email(
            otp_code='482913',
            ttl_seconds=300,
            language=lang,  # type: ignore[arg-type]
        )
        assert 'JANASATHI AI' in subject
        assert '482913' in html and '482913' in text
        assert 'From Complexity to Clarity.' in html
        assert '5' in html and '5' in text
        assert 'Aadhaar' not in html
        assert '<svg' in html


def test_rollout_off_preserves_existing_password_login_and_access(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    env = _setup_mock_supabase_and_resend(monkeypatch, tmp_path, rollout_mode='off')
    client: TestClient = env['client']
    token = _mint_test_jwt('user-legacy-1', 'legacy@example.in', session_id='sess-legacy')

    st = client.get('/api/v1/auth/otp/status', headers={'Authorization': f'Bearer {token}'})
    assert st.status_code == 200
    body = st.json()
    assert body['rollout_mode'] == 'off'
    assert body['email_otp_required'] is False
    assert body['two_factor_method'] == 'none'

    prof = client.get('/api/v1/profile', headers={'Authorization': f'Bearer {token}'})
    assert prof.status_code == 200


def test_unverified_session_blocked_across_private_routes_and_guests_unaffected(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    env = _setup_mock_supabase_and_resend(monkeypatch, tmp_path, rollout_mode='required')
    client: TestClient = env['client']
    token = _mint_test_jwt('11111111-1111-1111-1111-111111111111', 'student@example.in', session_id='sess-a1')

    # Spoofed client headers must NEVER bypass verification
    forged_headers = {
        'Authorization': f'Bearer {token}',
        'X-OTP-Verified': 'true',
        'X-Email-Verified': 'true',
    }

    for method, path, payload in [
        ('GET', '/api/v1/profile', None),
        ('PUT', '/api/v1/profile', {'full_name': 'Attempt', 'preferred_language': 'en'}),
        ('GET', '/api/v1/saved-schemes', None),
        ('POST', '/api/v1/saved-schemes', {'scheme_slug': 'pm-usp-csss'}),
        ('DELETE', '/api/v1/saved-schemes/pm-usp-csss', None),
        ('GET', '/api/v1/progress', None),
        ('PUT', '/api/v1/progress/pm-usp-csss', {'status': 'preparing_documents'}),
        ('PUT', '/api/v1/auth/otp/preference', {'enabled': False}),
        ('POST', '/api/v1/eligibility/evaluate', {'age': 19, 'state_or_ut': 'Andhra Pradesh'}),
        ('POST', '/api/v1/documents/readiness', {'scheme_slug': 'pm-usp-csss', 'language': 'en', 'analyzed_documents': [], 'manual_confirmations': [], 'include_adaption_plan': False}),
        ('POST', '/api/v1/assistant/chat', {'message': 'Explain PM-USP CSSS', 'language': 'en'}),
    ]:
        res = client.request(method, path, headers=forged_headers, json=payload)
        assert res.status_code == 403, f'Expected 403 on {method} {path}, got {res.status_code}'
        assert 'EMAIL_OTP_REQUIRED' in res.json()['detail']

    # Guest (anonymous, no Bearer) must still browse schemes, evaluate eligibility, and chat cleanly
    assert client.get('/api/v1/schemes').status_code == 200
    assert client.post('/api/v1/eligibility/evaluate', json={'age': 19}).status_code == 200
    assert client.post('/api/v1/assistant/chat', json={'message': 'Hello', 'language': 'en'}).status_code == 200


def test_full_otp_lifecycle_cooldown_attempts_replay_and_cross_session_isolation(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    env = _setup_mock_supabase_and_resend(monkeypatch, tmp_path, rollout_mode='required')
    client: TestClient = env['client']
    user_a = '11111111-1111-1111-1111-111111111111'
    user_b = '22222222-2222-2222-2222-222222222222'
    token_a_s1 = _mint_test_jwt(user_a, 'saikiran@example.in', session_id='sess-a-1')
    token_a_s2 = _mint_test_jwt(user_a, 'saikiran@example.in', session_id='sess-a-2')
    token_b_s1 = _mint_test_jwt(user_b, 'other@example.in', session_id='sess-b-1')

    # 1. Request OTP challenge
    ch = client.post(
        '/api/v1/auth/otp/challenge',
        headers={'Authorization': f'Bearer {token_a_s1}'},
        json={'language': 'en', 'force_resend': False},
    )
    assert ch.status_code == 200
    c_body = ch.json()
    challenge_id = c_body['challenge']['challenge_id']
    assert len(env['captured']['emails']) == 1
    real_otp = env['captured']['emails'][0]['otp']
    assert real_otp not in str(c_body)
    assert 'otp_hmac' not in str(c_body)
    assert re.match(r'^\d{6}$', real_otp)

    # Confirm OTP is NEVER stored in plaintext inside SQLite durable storage
    with sqlite3.connect(env['db_file']) as conn:
        rows = conn.execute('SELECT id, otp_hmac, email_masked FROM email_otp_challenges').fetchall()
        assert len(rows) == 1
        assert real_otp not in str(rows[0])
        assert rows[0][2] == 'sa***n@ex***.in'

    # 2. Refresh status does NOT burn cooldown or re-email (reuses pending challenge)
    st_refresh = client.post(
        '/api/v1/auth/otp/challenge',
        headers={'Authorization': f'Bearer {token_a_s1}'},
        json={'language': 'en', 'force_resend': False},
    )
    assert st_refresh.status_code == 200
    assert st_refresh.json()['dispatched'] is False
    assert len(env['captured']['emails']) == 1

    # 3. Resend within 60s cooldown returns 429
    cooldown_res = client.post(
        '/api/v1/auth/otp/challenge',
        headers={'Authorization': f'Bearer {token_a_s1}'},
        json={'language': 'en', 'force_resend': True},
    )
    assert cooldown_res.status_code == 429
    assert 'Retry-After' in cooldown_res.headers

    # 4. Cross-account and cross-session replay MUST fail cleanly
    wrong_user = client.post(
        '/api/v1/auth/otp/verify',
        headers={'Authorization': f'Bearer {token_b_s1}'},
        json={'challenge_id': challenge_id, 'code': real_otp},
    )
    assert wrong_user.status_code == 404

    wrong_session = client.post(
        '/api/v1/auth/otp/verify',
        headers={'Authorization': f'Bearer {token_a_s2}'},
        json={'challenge_id': challenge_id, 'code': real_otp},
    )
    assert wrong_session.status_code == 404

    # 5. Wrong OTP decrements remaining attempts
    wrong_code = '000000' if real_otp != '000000' else '999999'
    bad = client.post(
        '/api/v1/auth/otp/verify',
        headers={'Authorization': f'Bearer {token_a_s1}'},
        json={'challenge_id': challenge_id, 'code': wrong_code},
    )
    assert bad.status_code == 400
    assert '4 attempts remaining' in bad.json()['detail']

    # 6. Verify succeeds ONCE and unlocks sess-a-1 (but NOT sess-a-2!)
    ok = client.post(
        '/api/v1/auth/otp/verify',
        headers={'Authorization': f'Bearer {token_a_s1}'},
        json={'challenge_id': challenge_id, 'code': real_otp},
    )
    assert ok.status_code == 200
    assert ok.json()['verified'] is True

    # Replay of same valid code is rejected (single-use)
    replay = client.post(
        '/api/v1/auth/otp/verify',
        headers={'Authorization': f'Bearer {token_a_s1}'},
        json={'challenge_id': challenge_id, 'code': real_otp},
    )
    assert replay.status_code == 409

    # Verified sess-a-1 opens dashboard endpoints; new login sess-a-2 stays 403!
    assert client.get('/api/v1/profile', headers={'Authorization': f'Bearer {token_a_s1}'}).status_code == 200
    assert client.get('/api/v1/profile', headers={'Authorization': f'Bearer {token_a_s2}'}).status_code == 403

    # 7. Logout revokes sess-a-1 immediately
    out = client.post('/api/v1/auth/otp/logout-session', headers={'Authorization': f'Bearer {token_a_s1}'})
    assert out.status_code == 204
    assert client.get('/api/v1/profile', headers={'Authorization': f'Bearer {token_a_s1}'}).status_code == 403


def test_attempt_limit_expired_code_and_resend_invalidation(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    env = _setup_mock_supabase_and_resend(monkeypatch, tmp_path, rollout_mode='required')
    client: TestClient = env['client']
    token = _mint_test_jwt('11111111-1111-1111-1111-111111111111', 'saikiran@example.in', session_id='sess-lim')

    ch1 = client.post('/api/v1/auth/otp/challenge', headers={'Authorization': f'Bearer {token}'}, json={}).json()
    cid1 = ch1['challenge']['challenge_id']
    otp1 = env['captured']['emails'][0]['otp']
    wrong = '111111' if otp1 != '111111' else '222222'

    for i in range(4):
        r = client.post('/api/v1/auth/otp/verify', headers={'Authorization': f'Bearer {token}'}, json={'challenge_id': cid1, 'code': wrong})
        assert r.status_code == 400
    exhausted = client.post('/api/v1/auth/otp/verify', headers={'Authorization': f'Bearer {token}'}, json={'challenge_id': cid1, 'code': wrong})
    assert exhausted.status_code == 429
    # Even correct code is rejected once 5 attempts exhausted
    assert client.post('/api/v1/auth/otp/verify', headers={'Authorization': f'Bearer {token}'}, json={'challenge_id': cid1, 'code': otp1}).status_code == 429

    # Bypass cooldown timestamp cleanly in SQLite to simulate 61s elapsed and resend
    past = (datetime.now(timezone.utc) - timedelta(seconds=5)).isoformat()
    with sqlite3.connect(env['db_file']) as conn:
        conn.execute('UPDATE email_otp_challenges SET resend_available_at = ?', (past,))
        conn.commit()

    ch2 = client.post(
        '/api/v1/auth/otp/challenge',
        headers={'Authorization': f'Bearer {token}'},
        json={'force_resend': True},
    ).json()
    cid2 = ch2['challenge']['challenge_id']
    otp2 = env['captured']['emails'][1]['otp']
    assert cid2 != cid1

    # Simulate expiry of challenge 2 cleanly
    with sqlite3.connect(env['db_file']) as conn:
        conn.execute('UPDATE email_otp_challenges SET expires_at = ? WHERE id = ?', (past, cid2))
        conn.commit()
    exp_res = client.post('/api/v1/auth/otp/verify', headers={'Authorization': f'Bearer {token}'}, json={'challenge_id': cid2, 'code': otp2})
    assert exp_res.status_code == 400
    assert 'expired' in exp_res.json()['detail'].lower()


def test_atomic_concurrent_verification_allows_exactly_one_success(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    env = _setup_mock_supabase_and_resend(monkeypatch, tmp_path, rollout_mode='required')
    client: TestClient = env['client']
    token = _mint_test_jwt('11111111-1111-1111-1111-111111111111', 'saikiran@example.in', session_id='sess-race')

    ch = client.post('/api/v1/auth/otp/challenge', headers={'Authorization': f'Bearer {token}'}, json={}).json()
    cid = ch['challenge']['challenge_id']
    otp = env['captured']['emails'][0]['otp']

    async def _run_concurrent() -> list[int]:
        transport = httpx.ASGITransport(app=client.app)
        async with httpx.AsyncClient(transport=transport, base_url='http://testserver') as ac:
            r1, r2 = await asyncio.gather(
                ac.post('/api/v1/auth/otp/verify', headers={'Authorization': f'Bearer {token}'}, json={'challenge_id': cid, 'code': otp}),
                ac.post('/api/v1/auth/otp/verify', headers={'Authorization': f'Bearer {token}'}, json={'challenge_id': cid, 'code': otp}),
            )
            return sorted([r1.status_code, r2.status_code])

    statuses = asyncio.run(_run_concurrent())
    assert statuses == [200, 409]


def test_optional_mode_and_email_provider_failure_recovery(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    # Unconfigured/failing Resend must NOT fake delivery or lock user out
    env = _setup_mock_supabase_and_resend(
        monkeypatch,
        tmp_path,
        rollout_mode='optional',
        resend_ok=False,
    )
    client: TestClient = env['client']
    token = _mint_test_jwt('11111111-1111-1111-1111-111111111111', 'opt@example.in', session_id='sess-opt')

    # Non-opted user keeps full access
    assert client.get('/api/v1/profile', headers={'Authorization': f'Bearer {token}'}).status_code == 200

    # Attempting opt-in enrollment while mail fails returns 503 and does NOT enable OTP
    fail_enroll = client.post('/api/v1/auth/otp/enroll/challenge', headers={'Authorization': f'Bearer {token}'}, json={})
    assert fail_enroll.status_code == 503
    assert client.get('/api/v1/auth/otp/status', headers={'Authorization': f'Bearer {token}'}).json()['email_otp_enabled_for_user'] is False

    # Now restore healthy Resend & confirm opt-in completes safely
    env_ok = _setup_mock_supabase_and_resend(monkeypatch, tmp_path / 'ok', rollout_mode='optional', resend_ok=True)
    client_ok: TestClient = env_ok['client']
    enroll = client_ok.post('/api/v1/auth/otp/enroll/challenge', headers={'Authorization': f'Bearer {token}'}, json={})
    assert enroll.status_code == 200
    cid = enroll.json()['challenge']['challenge_id']
    otp = env_ok['captured']['emails'][0]['otp']
    done = client_ok.post('/api/v1/auth/otp/enroll/verify', headers={'Authorization': f'Bearer {token}'}, json={'challenge_id': cid, 'code': otp})
    assert done.status_code == 200
    assert client_ok.get('/api/v1/auth/otp/status', headers={'Authorization': f'Bearer {token}'}).json()['email_otp_enabled_for_user'] is True

    # New session now requires OTP; existing verified session can cleanly disable optional OTP
    assert client_ok.get('/api/v1/profile', headers={'Authorization': f'Bearer {token}'}).status_code == 200
    token_new = _mint_test_jwt('11111111-1111-1111-1111-111111111111', 'opt@example.in', session_id='sess-opt-2')
    assert client_ok.get('/api/v1/profile', headers={'Authorization': f'Bearer {token_new}'}).status_code == 403
    assert client_ok.put('/api/v1/auth/otp/preference', headers={'Authorization': f'Bearer {token_new}'}, json={'enabled': False}).status_code == 403
    disable = client_ok.put('/api/v1/auth/otp/preference', headers={'Authorization': f'Bearer {token}'}, json={'enabled': False})
    assert disable.status_code == 200
    assert disable.json()['email_otp_enabled_for_user'] is False
    assert client_ok.get('/api/v1/profile', headers={'Authorization': f'Bearer {token_new}'}).status_code == 200


def test_production_mode_refuses_sqlite_and_postgres_rpc_is_invoked(monkeypatch: pytest.MonkeyPatch) -> None:
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        environment='production',
        supabase_url='https://gnuxbeornkzxibozjdhz.supabase.co',
        supabase_publishable_key='sb_publishable_test',
        supabase_secret_key='',
        supabase_jwt_secret=TEST_JWT_SECRET,
        email_otp_mode='required',
        otp_hmac_secret=TEST_OTP_HMAC_SECRET,
    )
    async def fake_user(*_args: Any, **_kwargs: Any) -> dict[str, Any]:
        return {'id': 'u1', 'email': 'a@b.in', 'email_confirmed_at': '2026-01-01T00:00:00Z'}
    monkeypatch.setattr('app.routers.auth_otp.fetch_supabase_auth_user', fake_user)

    client = TestClient(app)
    token = _mint_test_jwt('u1', 'a@b.in', session_id='s1')
    res = client.get('/api/v1/auth/otp/status', headers={'Authorization': f'Bearer {token}'})
    assert res.status_code == 503

    # Verify Postgres store uses server-only secret key cleanly on isolated RPC endpoint
    pg_calls: list[dict[str, Any]] = []

    class FakeAsyncClient:
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            pass
        async def __aenter__(self) -> 'FakeAsyncClient':
            return self
        async def __aexit__(self, *args: Any) -> None:
            pass
        async def request(self, method: str, url: str, **kwargs: Any) -> httpx.Response:
            pg_calls.append({'method': method, 'url': url, 'headers': kwargs.get('headers'), 'json': kwargs.get('json')})
            return httpx.Response(200, json=[{'outcome': 'verified', 'attempts_remaining': 5, 'session_expires_at': '2026-12-16T20:00:00+00:00'}])

    monkeypatch.setattr(httpx, 'AsyncClient', FakeAsyncClient)
    pg_store = SupabasePostgresOtpStore(
        Settings(
            _env_file=None,
            supabase_url='https://gnuxbeornkzxibozjdhz.supabase.co',
            supabase_publishable_key='sb_pub',
            supabase_secret_key='sb_secret_server_only_mock',
        )
    )
    rpc_res = asyncio.run(
        pg_store.verify_challenge_atomic(
            challenge_id='cid-1',
            user_id='u1',
            session_id='s1',
            otp_hmac='abc',
            session_ttl_seconds=43200,
        )
    )
    assert rpc_res.outcome == 'verified'
    assert pg_calls[0]['url'].endswith('/rest/v1/rpc/verify_email_otp_challenge_atomic')
    assert pg_calls[0]['headers']['apikey'] == 'sb_secret_server_only_mock'
