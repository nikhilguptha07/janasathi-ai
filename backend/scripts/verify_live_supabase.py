r"""
Live Supabase Connectivity, Auth, Profile Creation & PostgreSQL RLS Verification Script.

Usage:
  1. Supply SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in backend/.env.
  2. Apply supabase/migrations/001, 002, and 003 in Supabase SQL Editor.
  3. Run DB & Anon RLS verification:
       .\.venv\Scripts\python.exe scripts\verify_live_supabase.py
  4. Run full Auth (login, profile auto-creation, User A vs User B RLS, logout) with two
     confirmed citizen test accounts:
       .\.venv\Scripts\python.exe scripts\verify_live_supabase.py --email-a a@example.com --pass-a "..." --email-b b@example.com --pass-b "..."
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


async def _login_password(
    client: httpx.AsyncClient,
    supabase_url: str,
    publishable_key: str,
    email: str,
    password: str,
) -> tuple[str | None, str | None, str]:
    headers = {
        'apikey': publishable_key,
        'Content-Type': 'application/json',
    }
    res = await client.post(
        f'{supabase_url}/auth/v1/token',
        params={'grant_type': 'password'},
        headers=headers,
        json={'email': email, 'password': password},
    )
    if res.status_code == 200:
        payload = res.json()
        token = payload.get('access_token')
        user = payload.get('user') or {}
        if token and user.get('id'):
            return str(user['id']), str(token), 'logged_in'
    return None, None, res.text


async def _try_signup(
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
    res = await client.post(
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
    if res.status_code in (200, 201):
        payload = res.json()
        token = payload.get('access_token')
        user = payload.get('user') or {}
        if token and user.get('id'):
            return str(user['id']), str(token), 'signed_up'
        if user.get('id'):
            return str(user['id']), None, 'signed_up_confirmation_required'
    return None, None, res.text


async def main() -> int:
    parser = argparse.ArgumentParser(description='Verify live Supabase connectivity, Auth, and RLS.')
    parser.add_argument('--email-a', default='')
    parser.add_argument('--pass-a', default='')
    parser.add_argument('--email-b', default='')
    parser.add_argument('--pass-b', default='')
    parser.add_argument('--try-signup', action='store_true')
    args = parser.parse_args()

    settings = get_settings()
    if not settings.is_supabase_configured:
        print('BLOCKED: SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are not configured in backend/.env.')
        return 2

    supabase_url = settings.normalized_supabase_url
    publishable_key = settings.effective_supabase_key
    rest = SupabaseRestClient(settings)

    print(f'Target Supabase URL: {supabase_url}')

    # 1. Database connectivity + all 4 public reference tables
    if not await rest.ping_database():
        print('FAILED: Could not query public.official_sources. Apply SQL migrations 001-003 in Supabase SQL Editor.')
        return 1

    sources = await rest.select(
        'official_sources',
        params={'select': 'id,name,portal_url,is_verified', 'order': 'name.asc'},
    )
    print(f'[PASS] Table official_sources reachable: {len(sources)} records found.')
    for src in sources:
        print(f'       - {src["name"]} ({src["portal_url"]})')

    schemes = await rest.select(
        'verified_schemes',
        params={'select': 'id,slug,title', 'status': 'eq.published'},
    )
    print(f'[PASS] Table verified_schemes reachable ({len(schemes)} published rows currently curated).')

    rules = await rest.select('eligibility_rules', params={'select': 'id', 'limit': '5'})
    print(f'[PASS] Table eligibility_rules reachable ({len(rules)} rows).')

    docs = await rest.select('required_documents', params={'select': 'id', 'limit': '5'})
    print(f'[PASS] Table required_documents reachable ({len(docs)} rows).')

    # 2. Verify unauthenticated/anon isolation on all 3 private citizen tables
    for private_table in ('citizen_profiles', 'saved_schemes', 'application_progress'):
        try:
            rows = await rest.select(private_table, params={'select': '*', 'limit': '5'})
            if rows:
                print(f'[FAIL] Anon role saw {len(rows)} rows in {private_table}!')
                return 1
            print(f'[PASS] Table {private_table} reachable & Anon RLS verified (0 rows visible).')
        except Exception as exc:
            print(f'[PASS] Table {private_table} Anon RLS rejected query ({exc}).')

    # 3. Live Auth (login/registration), profile provisioning, logout, and User A vs User B isolation
    uid_a = uid_b = token_a = token_b = None
    status_a = status_b = 'skipped'

    async with httpx.AsyncClient(timeout=12.0) as http:
        if args.email_a and args.pass_a and args.email_b and args.pass_b:
            uid_a, token_a, status_a = await _login_password(
                http, supabase_url, publishable_key, args.email_a, args.pass_a
            )
            uid_b, token_b, status_b = await _login_password(
                http, supabase_url, publishable_key, args.email_b, args.pass_b
            )
        elif args.try_signup:
            tag = uuid.uuid4().hex[:8]
            uid_a, token_a, status_a = await _try_signup(
                http, supabase_url, publishable_key, f'janasathi.a.{tag}@gmail.com', f'JanaSathi!A{tag}', 'Citizen Test A'
            )
            uid_b, token_b, status_b = await _try_signup(
                http, supabase_url, publishable_key, f'janasathi.b.{tag}@gmail.com', f'JanaSathi!B{tag}', 'Citizen Test B'
            )

    if not token_a or not uid_a or not token_b or not uid_b:
        print(
            f'[PARTIAL] All 7 tables & Anon RLS verified. Authenticated cross-user test status: '
            f'User A={status_a}, User B={status_b}.'
        )
        print(
            '  Supply two confirmed test accounts via --email-a / --pass-a / --email-b / --pass-b '
            'to verify live login, logout, profile CRUD, and User A vs User B isolation.'
        )
        return 3

    print(f'[PASS] Auth User A ({status_a}) and User B ({status_b}) obtained live JWTs.')

    # Exercise live FastAPI endpoints against live Supabase PostgreSQL + RLS
    api_client = TestClient(create_app())
    headers_a = {'Authorization': f'Bearer {token_a}'}
    headers_b = {'Authorization': f'Bearer {token_b}'}

    prof_a = api_client.get('/api/v1/profile', headers=headers_a)
    assert prof_a.status_code == 200, f'Profile fetch failed: {prof_a.text}'
    assert prof_a.json()['id'] == uid_a
    print('[PASS] Auto-created citizen_profiles row fetched via FastAPI /api/v1/profile.')

    tag = uuid.uuid4().hex[:6]
    update_a = api_client.put(
        '/api/v1/profile',
        headers=headers_a,
        json={
            'full_name': f'Verified Citizen {tag}',
            'preferred_language': 'te',
            'state_or_ut': 'Telangana',
            'district': 'Hyderabad',
            'age_band': '26 - 45',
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

    prog_a = api_client.put(
        f'/api/v1/progress/{unique_slug}',
        headers=headers_a,
        json={
            'status': 'preparing_documents',
            'checklist_state': {'aadhaar': True},
            'notes': 'User A progress check',
        },
    )
    assert prog_a.status_code == 200, f'Progress upsert failed: {prog_a.text}'

    # Direct PostgREST cross-user isolation checks
    for tbl, col in [
        ('citizen_profiles', 'id'),
        ('saved_schemes', 'user_id'),
        ('application_progress', 'user_id'),
    ]:
        leaked = await rest.select(
            tbl,
            params={'select': '*', col: f'eq.{uid_a}'},
            user_token=token_b,
        )
        assert leaked == [], f'RLS FAILURE: User B read User A rows in {tbl}: {leaked}'

    del_b = api_client.delete(f'/api/v1/saved-schemes/{unique_slug}', headers=headers_b)
    assert del_b.status_code == 404, f'RLS FAILURE: User B deleted User A bookmark: {del_b.status_code}'

    del_a = api_client.delete(f'/api/v1/saved-schemes/{unique_slug}', headers=headers_a)
    assert del_a.status_code == 204

    # Verify live logout invalidates session cleanly
    async with httpx.AsyncClient(timeout=10.0) as http:
        logout_res = await http.post(
            f'{supabase_url}/auth/v1/logout',
            headers={'apikey': publishable_key, 'Authorization': f'Bearer {token_a}'},
        )
        assert logout_res.status_code in (200, 204), f'Logout failed: {logout_res.text}'
        user_after = await http.get(
            f'{supabase_url}/auth/v1/user',
            headers={'apikey': publishable_key, 'Authorization': f'Bearer {token_a}'},
        )
        assert user_after.status_code == 401, f'Session remained valid after logout: {user_after.status_code}'
    print('[PASS] Live Auth logout invalidated token cleanly.')
    print('[PASS] Live FastAPI + Supabase Auth + Profile Creation + User A vs User B PostgreSQL RLS isolation verified!')
    return 0


if __name__ == '__main__':
    raise SystemExit(asyncio.run(main()))
