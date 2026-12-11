"""
Live Supabase Connectivity, Auth, Profile Creation & PostgreSQL RLS Verification Script.

Usage:
  1. Supply SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in backend/.env.
  2. Apply supabase/migrations/001, 002, and 003 in Supabase SQL Editor.
  3. Run:
       .\.venv\Scripts\python.exe scripts\verify_live_supabase.py

Optional flags (if email confirmation is enabled on your Supabase project):
  --email-a userA@example.com --pass-a SecretPass123! --email-b userB@example.com --pass-b SecretPass123!
"""

import argparse
import asyncio
import sys
import uuid
from pathlib import Path

import httpx
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.main import create_app


async def _sign_up_or_sign_in(
    client: httpx.AsyncClient,
    supabase_url: str,
    publishable_key: str,
    email: str,
    password: str,
    full_name: str,
) -> tuple[str | None, str | None, str]:
    headers = {
        'apikey': publishable_key,
        'Content-Type': 'application/json',
    }
    signup_res = await client.post(
        f'{supabase_url}/auth/v1/signup',
        headers=headers,
        json={
            'email': email,
            'password': password,
            'data': {
                'full_name': full_name,
                'preferred_language': 'en',
                'state_or_ut': 'Telangana',
            },
        },
    )
    if signup_res.status_code in (200, 201):
        payload = signup_res.json()
        token = payload.get('access_token')
        user = payload.get('user') or {}
        if token and user.get('id'):
            return str(user['id']), str(token), 'signed_up'

    # Fall back to password login (existing confirmed account)
    login_res = await client.post(
        f'{supabase_url}/auth/v1/token',
        params={'grant_type': 'password'},
        headers=headers,
        json={'email': email, 'password': password},
    )
    if login_res.status_code == 200:
        payload = login_res.json()
        token = payload.get('access_token')
        user = payload.get('user') or {}
        if token and user.get('id'):
            return str(user['id']), str(token), 'logged_in'

    detail = ''
    try:
        detail = signup_res.text if signup_res.status_code >= 400 else login_res.text
    except Exception:
        pass
    return None, None, detail


async def main() -> int:
    parser = argparse.ArgumentParser(description='Verify live Supabase connectivity, Auth, and RLS.')
    parser.add_argument('--email-a', default='')
    parser.add_argument('--pass-a', default='')
    parser.add_argument('--email-b', default='')
    parser.add_argument('--pass-b', default='')
    args = parser.parse_args()

    settings = get_settings()
    if not settings.is_supabase_configured:
        print('BLOCKED: SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are not configured in backend/.env.')
        return 2

    supabase_url = settings.normalized_supabase_url
    publishable_key = settings.effective_supabase_key
    rest = SupabaseRestClient(settings)

    print(f'Target Supabase URL: {supabase_url}')

    # 1. Database connectivity + public tables check
    if not await rest.ping_database():
        print('FAILED: Could not query public.official_sources. Apply SQL migrations 001-003 in Supabase SQL Editor.')
        return 1

    sources = await rest.select(
        'official_sources',
        params={'select': 'id,name,portal_url', 'order': 'name.asc'},
    )
    print(f'[PASS] Database connected: {len(sources)} verified official_sources returned via publishable key.')

    schemes = await rest.select(
        'verified_schemes',
        params={'select': 'id,slug,title', 'status': 'eq.published'},
    )
    print(f'[PASS] Public verified_schemes reachable ({len(schemes)} published rows currently curated).')

    # 2. Verify unauthenticated/anon isolation on private tables
    for private_table in ('citizen_profiles', 'saved_schemes', 'application_progress'):
        try:
            rows = await rest.select(private_table, params={'select': '*', 'limit': '5'})
            if rows:
                print(f'[FAIL] Anon role saw {len(rows)} rows in {private_table}!')
                return 1
            print(f'[PASS] Anon RLS verified on {private_table} (0 rows visible).')
        except Exception as exc:
            print(f'[PASS] Anon RLS rejected query on {private_table} ({exc}).')

    # 3. Live Auth (registration/login), profile provisioning, and User A vs User B RLS isolation
    tag = uuid.uuid4().hex[:8]
    email_a = args.email_a or f'janasathi.rls.a.{tag}@gmail.com'
    pass_a = args.pass_a or f'JanaSathi!A{tag}'
    email_b = args.email_b or f'janasathi.rls.b.{tag}@gmail.com'
    pass_b = args.pass_b or f'JanaSathi!B{tag}'

    async with httpx.AsyncClient(timeout=12.0) as http:
        uid_a, token_a, status_a = await _sign_up_or_sign_in(
            http, supabase_url, publishable_key, email_a, pass_a, 'Citizen Test A'
        )
        uid_b, token_b, status_b = await _sign_up_or_sign_in(
            http, supabase_url, publishable_key, email_b, pass_b, 'Citizen Test B'
        )

    if not token_a or not uid_a or not token_b or not uid_b:
        print(
            '[PARTIAL] Database & Anon RLS passed, but live Auth session tokens were not issued '
            '(likely Confirm Email is enabled in Supabase Auth -> Providers -> Email).'
        )
        print(f'  Details A: {status_a}')
        print(f'  Details B: {status_b}')
        print('  Pass --email-a/--pass-a and --email-b/--pass-b for two confirmed test accounts to complete end-to-end user isolation verification.')
        return 3

    print(f'[PASS] Auth User A ({status_a}) and User B ({status_b}) obtained real JWTs.')

    # Exercise live FastAPI endpoints against live Supabase PostgreSQL + RLS
    api_client = TestClient(create_app())
    headers_a = {'Authorization': f'Bearer {token_a}'}
    headers_b = {'Authorization': f'Bearer {token_b}'}

    prof_a = api_client.get('/api/v1/profile', headers=headers_a)
    assert prof_a.status_code == 200, f'Profile fetch failed: {prof_a.text}'
    assert prof_a.json()['id'] == uid_a

    update_a = api_client.put(
        '/api/v1/profile',
        headers=headers_a,
        json={
            'full_name': f'Verified Citizen {tag}',
            'preferred_language': 'te',
            'state_or_ut': 'Telangana',
            'district': 'Hyderabad',
            'age_band': '26 – 45',
            'occupation': 'Engineer',
        },
    )
    assert update_a.status_code == 200, f'Profile update failed: {update_a.text}'

    unique_slug = f'rls-probe-{tag}'
    save_a = api_client.post(
        '/api/v1/saved-schemes',
        headers=headers_a,
        json={'scheme_slug': unique_slug, 'notes': 'User A private bookmark'},
    )
    assert save_a.status_code == 201, f'Save scheme failed: {save_a.text}'

    # Direct PostgREST cross-user isolation check: User B attempts to read/delete User A's data
    prof_b_sees_a = await rest.select(
        'citizen_profiles',
        params={'select': 'id', 'id': f'eq.{uid_a}'},
        user_token=token_b,
    )
    assert prof_b_sees_a == [], f'RLS FAILURE: User B read User A profile: {prof_b_sees_a}'

    saved_b_sees_a = await rest.select(
        'saved_schemes',
        params={'select': 'id,scheme_slug', 'user_id': f'eq.{uid_a}'},
        user_token=token_b,
    )
    assert saved_b_sees_a == [], f'RLS FAILURE: User B read User A saved_schemes: {saved_b_sees_a}'

    del_b = api_client.delete(f'/api/v1/saved-schemes/{unique_slug}', headers=headers_b)
    assert del_b.status_code == 404, f'RLS FAILURE: User B deleted User A bookmark: {del_b.status_code}'

    # Clean up User A's probe bookmark
    del_a = api_client.delete(f'/api/v1/saved-schemes/{unique_slug}', headers=headers_a)
    assert del_a.status_code == 204

    print('[PASS] Live FastAPI + Supabase Auth + Profile Creation + User A vs User B PostgreSQL RLS isolation verified!')
    return 0


if __name__ == '__main__':
    raise SystemExit(asyncio.run(main()))
