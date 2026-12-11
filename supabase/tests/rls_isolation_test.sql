-- ============================================================================
-- JANASATHI AI — PostgreSQL RLS User-Data Isolation Verification Script
-- Run in Supabase SQL Editor to verify RLS policies directly inside a rolled-back
-- transaction (leaves zero test rows behind).
-- ============================================================================

BEGIN;

-- Create two isolated synthetic auth.users rows for RLS testing inside this transaction
INSERT INTO auth.users (id, aud, role, email)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated', 'rls-test-a@example.invalid'),
  ('22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'rls-test-b@example.invalid')
ON CONFLICT (id) DO NOTHING;

-- 1. Switch to User A
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

UPDATE public.citizen_profiles
SET full_name = 'Citizen A Isolated'
WHERE id = '11111111-1111-1111-1111-111111111111';

INSERT INTO public.saved_schemes (user_id, scheme_slug, notes)
VALUES ('11111111-1111-1111-1111-111111111111', 'education-scholarships', 'User A private bookmark');

INSERT INTO public.application_progress (user_id, scheme_slug, status, notes)
VALUES ('11111111-1111-1111-1111-111111111111', 'education-scholarships', 'preparing_documents', 'User A checklist');

-- 2. Switch to User B and verify ZERO access to User A rows
SELECT set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

DO $$
DECLARE
  leaked_profiles INT;
  leaked_saved INT;
  leaked_progress INT;
BEGIN
  SELECT count(*) INTO leaked_profiles FROM public.citizen_profiles WHERE id = '11111111-1111-1111-1111-111111111111';
  SELECT count(*) INTO leaked_saved FROM public.saved_schemes WHERE user_id = '11111111-1111-1111-1111-111111111111';
  SELECT count(*) INTO leaked_progress FROM public.application_progress WHERE user_id = '11111111-1111-1111-1111-111111111111';

  IF leaked_profiles > 0 OR leaked_saved > 0 OR leaked_progress > 0 THEN
    RAISE EXCEPTION 'RLS ISOLATION FAILURE: User B observed User A rows (% / % / %)',
      leaked_profiles, leaked_saved, leaked_progress;
  END IF;
END $$;

-- 3. Switch to anon and verify private user data is completely hidden
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{}', true);

DO $$
DECLARE
  anon_profiles INT;
  anon_saved INT;
  anon_progress INT;
BEGIN
  SELECT count(*) INTO anon_profiles FROM public.citizen_profiles;
  SELECT count(*) INTO anon_saved FROM public.saved_schemes;
  SELECT count(*) INTO anon_progress FROM public.application_progress;

  IF anon_profiles > 0 OR anon_saved > 0 OR anon_progress > 0 THEN
    RAISE EXCEPTION 'RLS ANON ISOLATION FAILURE: anon observed private rows (% / % / %)',
      anon_profiles, anon_saved, anon_progress;
  END IF;

  RAISE NOTICE 'ALL RLS ISOLATION CHECKS PASSED';
END $$;

ROLLBACK;
