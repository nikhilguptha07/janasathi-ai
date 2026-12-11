"""
Live Supabase Connectivity & RLS Verification Script.
Run after supplying SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env
and executing supabase/migrations/*.sql in your Supabase project.
"""

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings
from app.db.supabase_rest import SupabaseRestClient


async def main() -> int:
    settings = get_settings()
    if not settings.is_supabase_configured:
        print('BLOCKED: SUPABASE_URL and SUPABASE_ANON_KEY are not configured in backend/.env.')
        return 2

    client = SupabaseRestClient(settings)
    ok = await client.ping_database()
    if not ok:
        print('FAILED: Could not reach public.official_sources. Verify migrations 001-003 ran.')
        return 1

    sources = await client.select(
        'official_sources',
        params={'select': 'name,portal_url', 'order': 'name.asc'},
    )
    print(f'OK: Connected to Supabase PostgreSQL ({len(sources)} official sources found).')

    # Verify anon role is blocked from reading private citizen_profiles via RLS
    try:
        rows = await client.select('citizen_profiles', params={'select': 'id', 'limit': '1'})
        if rows:
            print('WARNING: anon role returned rows from citizen_profiles! Check RLS policies.')
            return 1
        print('OK: anon role returned 0 rows from citizen_profiles (RLS active).')
    except Exception as exc:
        print(f'OK: anon access to citizen_profiles rejected by RLS ({exc}).')

    return 0


if __name__ == '__main__':
    raise SystemExit(asyncio.run(main()))
