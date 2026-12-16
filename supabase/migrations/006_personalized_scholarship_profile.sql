-- ============================================================================
-- JANASATHI AI — Project Monolith 2.0 Phase 2 Migration
-- 006_personalized_scholarship_profile.sql
-- Adds structured non-sensitive scholarship matching preferences JSONB on
-- public.citizen_profiles while strictly preserving existing RLS policies.
-- ============================================================================

ALTER TABLE public.citizen_profiles
  ADD COLUMN IF NOT EXISTS matching_profile JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'citizen_profiles_matching_profile_is_object'
      AND conrelid = 'public.citizen_profiles'::regclass
  ) THEN
    ALTER TABLE public.citizen_profiles
      ADD CONSTRAINT citizen_profiles_matching_profile_is_object
      CHECK (jsonb_typeof(matching_profile) = 'object');
  END IF;
END
$$;

COMMENT ON COLUMN public.citizen_profiles.matching_profile IS
  'Non-sensitive citizen scholarship evaluation inputs (state, study stage, annual income ceiling, category, percentages, and scheme declarations). Isolated per auth.uid() via existing RLS policies.';
