from __future__ import annotations

from typing import Any

import jwt
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.security import clear_auth_verification_cache
from app.db.supabase_rest import SupabaseRestClient
from app.main import create_app

TEST_JWT_SECRET = 'phase2-email-verification-test-secret-key-at-least-32-bytes'
CITIZEN_A_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
CITIZEN_A_EMAIL = 'verified.student@example.in'
CITIZEN_UNVERIFIED_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
CITIZEN_UNVERIFIED_EMAIL = 'pending.student@example.in'


def _mint_jwt(
    sub: str,
    email: str,
    *,
    email_confirmed_at: str | None = None,
    confirmed_at: str | None = None,
    email_confirmed: bool | None = None,
    user_metadata: dict[str, Any] | None = None,
) -> str:
    payload: dict[str, Any] = {
        'sub': sub,
        'email': email,
        'aud': 'authenticated',
        'role': 'authenticated',
    }
    if email_confirmed_at is not None:
        payload['email_confirmed_at'] = email_confirmed_at
    if confirmed_at is not None:
        payload['confirmed_at'] = confirmed_at
    if email_confirmed is not None:
        payload['email_confirmed'] = email_confirmed
    if user_metadata is not None:
        payload['user_metadata'] = user_metadata
    return jwt.encode(payload, TEST_JWT_SECRET, algorithm='HS256')


@pytest.fixture()
def email_guard_env(monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
    clear_auth_verification_cache()
    state: dict[str, Any] = {
        'auth_lookup_calls': 0,
        'auth_user_response': None,
        'auth_lookup_error': False,
        'profiles': {
            CITIZEN_A_ID: {
                'id': CITIZEN_A_ID,
                'full_name': 'Verified Student',
                'preferred_language': 'en',
                'state_or_ut': 'Andhra Pradesh',
                'district': 'Guntur',
                'age_band': '19',
                'occupation': 'B.Tech 1st Year',
                'matching_profile': {
                    'state_or_ut': 'Andhra Pradesh',
                    'education_level': 'ug_technical_year1',
                    'annual_family_income_inr': 180000,
                },
                'updated_at': '2026-12-01T00:00:00Z',
            },
        },
        'sources': [
            {
                'id': 'src-jnb',
                'name': 'Jnanabhumi (Government of Andhra Pradesh)',
                'portal_url': 'https://jnanabhumi.ap.gov.in/',
                'ministry_or_authority': 'Social Welfare Dept, AP',
                'description': 'AP portal',
                'is_verified': True,
            },
        ],
        'schemes': [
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
        ],
        'rules': [
            {
                'id': 'rtf-1',
                'scheme_id': 'sch-ap-rtf',
                'rule_key': 'state_or_ut',
                'rule_label': 'State Domicile',
                'rule_operator': 'eq',
                'rule_value': 'Andhra Pradesh',
                'description': 'Applicant must reside in Andhra Pradesh.',
                'is_mandatory': True,
                'sort_order': 1,
            },
        ],
        'documents': [
            {
                'id': 'd-rtf-1',
                'scheme_id': 'sch-ap-rtf',
                'document_name': 'MeeSeva Income Certificate',
                'document_code': 'INCOME_CERT',
                'issuing_authority': 'Tahsildar / MeeSeva',
                'notes': 'Valid AP income cert',
                'is_mandatory': True,
                'sort_order': 1,
            },
        ],
        'saved': [],
        'progress': [],
    }

    async def fake_auth_user(token: str, settings: Settings) -> dict[str, Any]:
        state['auth_lookup_calls'] += 1
        if state['auth_lookup_error']:
            raise HTTPException(
                status_code=503,
                detail='Authentication server could not be reached to confirm user email verification status.',
            )
        if state['auth_user_response'] is not None:
            return dict(state['auth_user_response'])
        return {'id': CITIZEN_UNVERIFIED_ID, 'email': CITIZEN_UNVERIFIED_EMAIL, 'email_confirmed_at': None}

    async def fake_select(
        self: SupabaseRestClient,
        table: str,
        *,
        user_token: str | None = None,
        params: dict[str, Any] | None = None,
    ) -> list[dict[str, Any]]:
        if table == 'official_sources':
            return list(state['sources'])
        if table == 'verified_schemes':
            return list(state['schemes'])
        if table == 'eligibility_rules':
            return list(state['rules'])
        if table == 'required_documents':
            return list(state['documents'])
        if table == 'citizen_profiles':
            uid = CITIZEN_A_ID if user_token else ''
            row = state['profiles'].get(uid)
            return [dict(row)] if row else []
        if table == 'saved_schemes':
            return list(state['saved'])
        if table == 'application_progress':
            return list(state['progress'])
        return []

    monkeypatch.setattr('app.core.security.fetch_supabase_auth_user', fake_auth_user)
    monkeypatch.setattr(SupabaseRestClient, 'select', fake_select)

    app = create_app()
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        supabase_url='https://example.supabase.co',
        supabase_publishable_key='sb_publishable_test_key',
        supabase_jwt_secret=TEST_JWT_SECRET,
    )
    return {'client': TestClient(app), 'state': state}


def test_confirmed_citizen_can_access_protected_routes_and_optional_routes(
    email_guard_env: dict[str, Any],
) -> None:
    client: TestClient = email_guard_env['client']
    confirmed_token = _mint_jwt(
        CITIZEN_A_ID,
        CITIZEN_A_EMAIL,
        email_confirmed_at='2026-12-01T00:00:00Z',
    )
    headers = {'Authorization': f'Bearer {confirmed_token}'}

    profile_res = client.get('/api/v1/profile', headers=headers)
    assert profile_res.status_code == 200
    assert profile_res.json()['id'] == CITIZEN_A_ID
    assert profile_res.json()['full_name'] == 'Verified Student'

    saved_res = client.get('/api/v1/saved-schemes', headers=headers)
    assert saved_res.status_code == 200

    progress_res = client.get('/api/v1/progress', headers=headers)
    assert progress_res.status_code == 200

    match_res = client.post(
        '/api/v1/intelligence/match',
        headers=headers,
        json={'use_saved_profile': True},
    )
    assert match_res.status_code == 200
    assert match_res.json()['total_evaluated'] == 1


def test_unverified_citizen_is_rejected_with_403_across_protected_and_optional_apis(
    email_guard_env: dict[str, Any],
) -> None:
    client: TestClient = email_guard_env['client']
    unverified_token = _mint_jwt(CITIZEN_UNVERIFIED_ID, CITIZEN_UNVERIFIED_EMAIL)
    headers = {'Authorization': f'Bearer {unverified_token}'}

    for method, path, body in (
        ('GET', '/api/v1/profile', None),
        ('GET', '/api/v1/saved-schemes', None),
        ('GET', '/api/v1/progress', None),
        ('POST', '/api/v1/eligibility/evaluate', {'state_or_ut': 'Andhra Pradesh'}),
        ('POST', '/api/v1/intelligence/match', {'use_saved_profile': False}),
    ):
        res = client.request(method, path, headers=headers, json=body)
        assert res.status_code == 403, f'{method} {path} should block unverified email'
        assert 'EMAIL_NOT_CONFIRMED' in str(res.json()['detail'])


def test_forged_user_metadata_cannot_bypass_server_email_confirmation_check(
    email_guard_env: dict[str, Any],
) -> None:
    client: TestClient = email_guard_env['client']
    state: dict[str, Any] = email_guard_env['state']
    state['auth_user_response'] = {
        'id': CITIZEN_UNVERIFIED_ID,
        'email': CITIZEN_UNVERIFIED_EMAIL,
        'email_confirmed_at': None,
        'user_metadata': {'email_verified': True},
    }

    spoofed_token = _mint_jwt(
        CITIZEN_UNVERIFIED_ID,
        CITIZEN_UNVERIFIED_EMAIL,
        user_metadata={'email_verified': True},
    )
    res = client.get('/api/v1/profile', headers={'Authorization': f'Bearer {spoofed_token}'})
    assert res.status_code == 403
    assert 'EMAIL_NOT_CONFIRMED' in str(res.json()['detail'])


def test_authoritative_supabase_auth_lookup_confirms_token_and_fails_closed_on_outage(
    email_guard_env: dict[str, Any],
) -> None:
    client: TestClient = email_guard_env['client']
    state: dict[str, Any] = email_guard_env['state']
    token = _mint_jwt(CITIZEN_A_ID, CITIZEN_A_EMAIL)

    # First verify fail-closed when /auth/v1/user lookup is unreachable -> 503 (never 200)
    state['auth_lookup_error'] = True
    fail_res = client.get('/api/v1/profile', headers={'Authorization': f'Bearer {token}'})
    assert fail_res.status_code == 503

    # Restore Supabase /auth/v1/user returning confirmed timestamp -> 200 and cached positively
    state['auth_lookup_error'] = False
    state['auth_user_response'] = {
        'id': CITIZEN_A_ID,
        'email': CITIZEN_A_EMAIL,
        'email_confirmed_at': '2026-12-01T00:00:00Z',
    }

    ok_res = client.get('/api/v1/profile', headers={'Authorization': f'Bearer {token}'})
    assert ok_res.status_code == 200
    calls_after_first = state['auth_lookup_calls']

    # Positive confirmation is cached within TTL to avoid repeated network calls
    cached_res = client.get('/api/v1/saved-schemes', headers={'Authorization': f'Bearer {token}'})
    assert cached_res.status_code == 200
    assert state['auth_lookup_calls'] == calls_after_first


def test_guest_access_remains_open_and_obsolete_otp_routes_are_removed(
    email_guard_env: dict[str, Any],
) -> None:
    client: TestClient = email_guard_env['client']

    guest_schemes = client.get('/api/v1/schemes')
    assert guest_schemes.status_code == 200
    assert guest_schemes.json()['total'] == 1

    guest_eval = client.post('/api/v1/eligibility/evaluate', json={'state_or_ut': 'Andhra Pradesh'})
    assert guest_eval.status_code == 200

    unauth_profile = client.get('/api/v1/profile')
    assert unauth_profile.status_code == 401

    bad_jwt = client.get('/api/v1/profile', headers={'Authorization': 'Bearer bad.jwt.token'})
    assert bad_jwt.status_code == 401

    for otp_method, otp_path in (
        ('GET', '/api/v1/auth/otp/status'),
        ('POST', '/api/v1/auth/otp/send'),
        ('POST', '/api/v1/auth/otp/verify'),
        ('POST', '/api/v1/auth/otp/logout'),
    ):
        res = client.request(otp_method, otp_path)
        assert res.status_code == 404
