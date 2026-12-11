-- ============================================================================
-- JANASATHI AI — Phase 2 Row Level Security (RLS) Policies
-- Ensures strict user-data isolation and read-only public reference tables.
-- ============================================================================

-- Enable RLS across every table
ALTER TABLE public.official_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligibility_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.required_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_progress ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Public Read-Only Reference Tables (Guests + Authenticated Citizens)
-- Write operations are intentionally omitted for anon/authenticated roles.
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Public read verified official sources" ON public.official_sources;
CREATE POLICY "Public read verified official sources"
  ON public.official_sources
  FOR SELECT
  TO anon, authenticated
  USING (is_verified = true);

DROP POLICY IF EXISTS "Public read published schemes" ON public.verified_schemes;
CREATE POLICY "Public read published schemes"
  ON public.verified_schemes
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

DROP POLICY IF EXISTS "Public read rules for published schemes" ON public.eligibility_rules;
CREATE POLICY "Public read rules for published schemes"
  ON public.eligibility_rules
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.verified_schemes s
      WHERE s.id = eligibility_rules.scheme_id
        AND s.status = 'published'
    )
  );

DROP POLICY IF EXISTS "Public read documents for published schemes" ON public.required_documents;
CREATE POLICY "Public read documents for published schemes"
  ON public.required_documents
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.verified_schemes s
      WHERE s.id = required_documents.scheme_id
        AND s.status = 'published'
    )
  );

-- ----------------------------------------------------------------------------
-- Private Citizen-Isolated Tables (auth.uid() strict ownership)
-- ----------------------------------------------------------------------------

-- citizen_profiles
DROP POLICY IF EXISTS "Citizen selects own profile" ON public.citizen_profiles;
CREATE POLICY "Citizen selects own profile"
  ON public.citizen_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Citizen inserts own profile" ON public.citizen_profiles;
CREATE POLICY "Citizen inserts own profile"
  ON public.citizen_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Citizen updates own profile" ON public.citizen_profiles;
CREATE POLICY "Citizen updates own profile"
  ON public.citizen_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Citizen deletes own profile" ON public.citizen_profiles;
CREATE POLICY "Citizen deletes own profile"
  ON public.citizen_profiles
  FOR DELETE
  TO authenticated
  USING (auth.uid() = id);

-- saved_schemes
DROP POLICY IF EXISTS "Citizen selects own saved schemes" ON public.saved_schemes;
CREATE POLICY "Citizen selects own saved schemes"
  ON public.saved_schemes
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Citizen inserts own saved schemes" ON public.saved_schemes;
CREATE POLICY "Citizen inserts own saved schemes"
  ON public.saved_schemes
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Citizen updates own saved schemes" ON public.saved_schemes;
CREATE POLICY "Citizen updates own saved schemes"
  ON public.saved_schemes
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Citizen deletes own saved schemes" ON public.saved_schemes;
CREATE POLICY "Citizen deletes own saved schemes"
  ON public.saved_schemes
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- application_progress
DROP POLICY IF EXISTS "Citizen selects own application progress" ON public.application_progress;
CREATE POLICY "Citizen selects own application progress"
  ON public.application_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Citizen inserts own application progress" ON public.application_progress;
CREATE POLICY "Citizen inserts own application progress"
  ON public.application_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Citizen updates own application progress" ON public.application_progress;
CREATE POLICY "Citizen updates own application progress"
  ON public.application_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Citizen deletes own application progress" ON public.application_progress;
CREATE POLICY "Citizen deletes own application progress"
  ON public.application_progress
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
