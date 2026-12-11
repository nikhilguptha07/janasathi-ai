-- ============================================================================
-- JANASATHI AI — Phase 2 Initial PostgreSQL Schema
-- Execute via Supabase SQL Editor or Supabase CLI migrations
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- 1. Official Government Sources
CREATE TABLE IF NOT EXISTS public.official_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  portal_url TEXT NOT NULL UNIQUE,
  ministry_or_authority TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_official_sources_updated_at ON public.official_sources;
CREATE TRIGGER trg_official_sources_updated_at
  BEFORE UPDATE ON public.official_sources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Verified Government Schemes
CREATE TABLE IF NOT EXISTS public.verified_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  category TEXT NOT NULL,
  government_level TEXT NOT NULL CHECK (government_level IN ('central', 'state', 'joint')),
  state_or_ut TEXT,
  ministry_name TEXT NOT NULL,
  source_id UUID NOT NULL REFERENCES public.official_sources(id) ON DELETE RESTRICT,
  official_page_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_verified_schemes_status_category
  ON public.verified_schemes (status, category);

DROP TRIGGER IF EXISTS trg_verified_schemes_updated_at ON public.verified_schemes;
CREATE TRIGGER trg_verified_schemes_updated_at
  BEFORE UPDATE ON public.verified_schemes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Eligibility Rules (per verified scheme)
CREATE TABLE IF NOT EXISTS public.eligibility_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id UUID NOT NULL REFERENCES public.verified_schemes(id) ON DELETE CASCADE,
  rule_key TEXT NOT NULL,
  rule_label TEXT NOT NULL,
  rule_operator TEXT NOT NULL CHECK (rule_operator IN ('eq', 'lte', 'gte', 'in', 'text')),
  rule_value TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_mandatory BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_eligibility_rules_scheme
  ON public.eligibility_rules (scheme_id, sort_order);

-- 4. Required Documents (per verified scheme)
CREATE TABLE IF NOT EXISTS public.required_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id UUID NOT NULL REFERENCES public.verified_schemes(id) ON DELETE CASCADE,
  document_name TEXT NOT NULL,
  document_code TEXT,
  issuing_authority TEXT,
  notes TEXT NOT NULL DEFAULT '',
  is_mandatory BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_required_documents_scheme
  ON public.required_documents (scheme_id, sort_order);

-- 5. Citizen Profiles (1-to-1 with auth.users)
CREATE TABLE IF NOT EXISTS public.citizen_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'te', 'hi')),
  state_or_ut TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  age_band TEXT NOT NULL DEFAULT '',
  occupation TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_citizen_profiles_updated_at ON public.citizen_profiles;
CREATE TRIGGER trg_citizen_profiles_updated_at
  BEFORE UPDATE ON public.citizen_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision a citizen_profiles row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_citizen_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.citizen_profiles (id, full_name, preferred_language, state_or_ut)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    CASE
      WHEN (NEW.raw_user_meta_data ->> 'preferred_language') IN ('en', 'te', 'hi')
        THEN (NEW.raw_user_meta_data ->> 'preferred_language')
      ELSE 'en'
    END,
    COALESCE(NEW.raw_user_meta_data ->> 'state_or_ut', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_citizen_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_citizen_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_citizen_user();

-- 6. Saved Schemes (user-isolated bookmarks)
CREATE TABLE IF NOT EXISTS public.saved_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheme_id UUID REFERENCES public.verified_schemes(id) ON DELETE CASCADE,
  scheme_slug TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, scheme_slug)
);

CREATE INDEX IF NOT EXISTS idx_saved_schemes_user
  ON public.saved_schemes (user_id, created_at DESC);

-- 7. Application Progress (user-isolated journey & readiness state)
CREATE TABLE IF NOT EXISTS public.application_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheme_id UUID REFERENCES public.verified_schemes(id) ON DELETE SET NULL,
  scheme_slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'preparing_documents', 'ready_to_apply', 'submitted_externally')),
  checklist_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, scheme_slug)
);

CREATE INDEX IF NOT EXISTS idx_application_progress_user
  ON public.application_progress (user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_application_progress_updated_at ON public.application_progress;
CREATE TRIGGER trg_application_progress_updated_at
  BEFORE UPDATE ON public.application_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
