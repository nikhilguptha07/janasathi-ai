-- ============================================================================
-- JANASATHI AI — PostgreSQL RLS User-Data Isolation Verification Query
-- Safely verifies all RLS isolation rules inside a rolled-back transaction
-- (leaves zero test rows behind) and outputs explicit PASS / FAIL per check.
-- ============================================================================

BEGIN;

CREATE TEMP TABLE rls_verification_report (
  check_no INT NOT NULL,
  check_name TEXT NOT NULL,
  observed TEXT NOT NULL,
  status TEXT NOT NULL
) ON COMMIT DROP;

-- Create two isolated synthetic auth.users rows for RLS testing inside this transaction
INSERT INTO auth.users (id, aud, role, email)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated', 'rls-test-a@example.invalid'),
  ('22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'rls-test-b@example.invalid')
ON CONFLICT (id) DO NOTHING;

-- 1. Switch to User A (authenticated)
SET LOCAL ROLE authenticated;
DO $$
DECLARE
  a_profiles INT;
  a_saved INT;
  a_progress INT;
BEGIN
  PERFORM set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

  UPDATE public.citizen_profiles
  SET full_name = 'Citizen A Isolated'
  WHERE id = '11111111-1111-1111-1111-111111111111';

  INSERT INTO public.saved_schemes (user_id, scheme_slug, notes)
  VALUES ('11111111-1111-1111-1111-111111111111', 'education-scholarships', 'User A private bookmark');

  INSERT INTO public.application_progress (user_id, scheme_slug, status, notes)
  VALUES ('11111111-1111-1111-1111-111111111111', 'education-scholarships', 'preparing_documents', 'User A checklist');

  SELECT count(*) INTO a_profiles FROM public.citizen_profiles WHERE id = '11111111-1111-1111-1111-111111111111';
  SELECT count(*) INTO a_saved FROM public.saved_schemes WHERE user_id = '11111111-1111-1111-1111-111111111111';
  SELECT count(*) INTO a_progress FROM public.application_progress WHERE user_id = '11111111-1111-1111-1111-111111111111';

  PERFORM set_config('janasathi.a_profiles', a_profiles::text, true);
  PERFORM set_config('janasathi.a_saved', a_saved::text, true);
  PERFORM set_config('janasathi.a_progress', a_progress::text, true);
END $$;

-- 2. Switch to User B (authenticated) and verify cross-user read & write isolation
DO $$
DECLARE
  b_read_a_profiles INT;
  b_read_a_saved INT;
  b_read_a_progress INT;
  b_update_a_rows INT;
  b_delete_a_rows INT;
  b_insert_for_a_blocked BOOLEAN := false;
  b_insert_source_blocked BOOLEAN := false;
BEGIN
  PERFORM set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

  SELECT count(*) INTO b_read_a_profiles FROM public.citizen_profiles WHERE id = '11111111-1111-1111-1111-111111111111';
  SELECT count(*) INTO b_read_a_saved FROM public.saved_schemes WHERE user_id = '11111111-1111-1111-1111-111111111111';
  SELECT count(*) INTO b_read_a_progress FROM public.application_progress WHERE user_id = '11111111-1111-1111-1111-111111111111';

  UPDATE public.citizen_profiles
  SET full_name = 'Tampered By B'
  WHERE id = '11111111-1111-1111-1111-111111111111';
  GET DIAGNOSTICS b_update_a_rows = ROW_COUNT;

  DELETE FROM public.saved_schemes
  WHERE user_id = '11111111-1111-1111-1111-111111111111';
  GET DIAGNOSTICS b_delete_a_rows = ROW_COUNT;

  BEGIN
    INSERT INTO public.saved_schemes (user_id, scheme_slug, notes)
    VALUES ('11111111-1111-1111-1111-111111111111', 'spoof-by-b', 'Should fail RLS');
  EXCEPTION WHEN insufficient_privilege THEN
    b_insert_for_a_blocked := true;
  END;

  BEGIN
    INSERT INTO public.official_sources (name, portal_url, ministry_or_authority)
    VALUES ('Tampered Source', 'https://tamper-test.invalid/', 'None');
  EXCEPTION WHEN insufficient_privilege THEN
    b_insert_source_blocked := true;
  END;

  PERFORM set_config('janasathi.b_read_a_profiles', b_read_a_profiles::text, true);
  PERFORM set_config('janasathi.b_read_a_saved', b_read_a_saved::text, true);
  PERFORM set_config('janasathi.b_read_a_progress', b_read_a_progress::text, true);
  PERFORM set_config('janasathi.b_update_a_rows', b_update_a_rows::text, true);
  PERFORM set_config('janasathi.b_delete_a_rows', b_delete_a_rows::text, true);
  PERFORM set_config('janasathi.b_insert_for_a_blocked', b_insert_for_a_blocked::text, true);
  PERFORM set_config('janasathi.b_insert_source_blocked', b_insert_source_blocked::text, true);
END $$;

-- 3. Switch to anon and verify private user data is hidden while public sources remain readable
SET LOCAL ROLE anon;
DO $$
DECLARE
  anon_profiles INT;
  anon_saved INT;
  anon_progress INT;
  anon_sources INT;
  anon_write_blocked BOOLEAN := false;
BEGIN
  PERFORM set_config('request.jwt.claims', '{}', true);

  SELECT count(*) INTO anon_profiles FROM public.citizen_profiles;
  SELECT count(*) INTO anon_saved FROM public.saved_schemes;
  SELECT count(*) INTO anon_progress FROM public.application_progress;
  SELECT count(*) INTO anon_sources FROM public.official_sources;

  BEGIN
    INSERT INTO public.official_sources (name, portal_url, ministry_or_authority)
    VALUES ('Anon Tamper Source', 'https://anon-tamper.invalid/', 'None');
  EXCEPTION WHEN insufficient_privilege THEN
    anon_write_blocked := true;
  END;

  PERFORM set_config('janasathi.anon_profiles', anon_profiles::text, true);
  PERFORM set_config('janasathi.anon_saved', anon_saved::text, true);
  PERFORM set_config('janasathi.anon_progress', anon_progress::text, true);
  PERFORM set_config('janasathi.anon_sources', anon_sources::text, true);
  PERFORM set_config('janasathi.anon_write_blocked', anon_write_blocked::text, true);
END $$;

-- 4. Restore transaction owner role and materialize explicit PASS / FAIL summary
RESET ROLE;

INSERT INTO rls_verification_report (check_no, check_name, observed, status)
VALUES
  (
    1,
    'User A auto-profile & private rows visible to User A',
    format(
      'profiles=%s, saved=%s, progress=%s',
      current_setting('janasathi.a_profiles'),
      current_setting('janasathi.a_saved'),
      current_setting('janasathi.a_progress')
    ),
    CASE
      WHEN current_setting('janasathi.a_profiles') = '1'
       AND current_setting('janasathi.a_saved') = '1'
       AND current_setting('janasathi.a_progress') = '1'
      THEN 'PASS' ELSE 'FAIL'
    END
  ),
  (
    2,
    'User B cannot SELECT User A citizen_profiles',
    format('rows=%s', current_setting('janasathi.b_read_a_profiles')),
    CASE WHEN current_setting('janasathi.b_read_a_profiles') = '0' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    3,
    'User B cannot SELECT User A saved_schemes',
    format('rows=%s', current_setting('janasathi.b_read_a_saved')),
    CASE WHEN current_setting('janasathi.b_read_a_saved') = '0' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    4,
    'User B cannot SELECT User A application_progress',
    format('rows=%s', current_setting('janasathi.b_read_a_progress')),
    CASE WHEN current_setting('janasathi.b_read_a_progress') = '0' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    5,
    'User B cannot UPDATE User A citizen_profiles',
    format('updated_rows=%s', current_setting('janasathi.b_update_a_rows')),
    CASE WHEN current_setting('janasathi.b_update_a_rows') = '0' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    6,
    'User B cannot DELETE User A saved_schemes',
    format('deleted_rows=%s', current_setting('janasathi.b_delete_a_rows')),
    CASE WHEN current_setting('janasathi.b_delete_a_rows') = '0' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    7,
    'User B cannot INSERT saved_schemes with User A user_id',
    format('blocked=%s', current_setting('janasathi.b_insert_for_a_blocked')),
    CASE WHEN current_setting('janasathi.b_insert_for_a_blocked') = 'true' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    8,
    'Authenticated citizen cannot modify public official_sources',
    format('blocked=%s', current_setting('janasathi.b_insert_source_blocked')),
    CASE WHEN current_setting('janasathi.b_insert_source_blocked') = 'true' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    9,
    'Anon role cannot read private citizen_profiles',
    format('rows=%s', current_setting('janasathi.anon_profiles')),
    CASE WHEN current_setting('janasathi.anon_profiles') = '0' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    10,
    'Anon role cannot read private saved_schemes',
    format('rows=%s', current_setting('janasathi.anon_saved')),
    CASE WHEN current_setting('janasathi.anon_saved') = '0' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    11,
    'Anon role cannot read private application_progress',
    format('rows=%s', current_setting('janasathi.anon_progress')),
    CASE WHEN current_setting('janasathi.anon_progress') = '0' THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    12,
    'Anon role can read verified official_sources (guest access)',
    format('rows=%s', current_setting('janasathi.anon_sources')),
    CASE WHEN current_setting('janasathi.anon_sources')::int >= 4 THEN 'PASS' ELSE 'FAIL' END
  ),
  (
    13,
    'Anon role cannot modify public official_sources',
    format('blocked=%s', current_setting('janasathi.anon_write_blocked')),
    CASE WHEN current_setting('janasathi.anon_write_blocked') = 'true' THEN 'PASS' ELSE 'FAIL' END
  );

SELECT check_no, check_name, observed, status
FROM rls_verification_report
ORDER BY check_no;

ROLLBACK;
