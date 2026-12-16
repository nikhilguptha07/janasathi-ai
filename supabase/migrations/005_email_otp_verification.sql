-- ============================================================================
-- JANASATHI AI — Project Monolith 2.0 Phase 1
-- Migration 005: Durable Email Two-Step Verification & Restrictive RLS Enforcement
--
-- IMPORTANT ROLLOUT SAFETY:
-- - `email_otp_runtime_policy.rollout_mode` defaults to 'off' so existing
--   production sign-ins are never locked out before Resend + backend rollouts
--   are verified and explicitly enabled by the project owner.
-- - Do NOT represent Email OTP verification as native Supabase AAL2 MFA.
-- - Private OTP challenge/session ledger tables have RLS enabled with ZERO
--   direct policies for `anon` or `authenticated` roles, preventing direct
--   Supabase PostgREST API tampering or verification bypass.
-- ============================================================================

-- 1. Singleton rollout policy aligned with backend EMAIL_OTP_MODE
CREATE TABLE IF NOT EXISTS public.email_otp_runtime_policy (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  rollout_mode TEXT NOT NULL DEFAULT 'off'
    CHECK (rollout_mode IN ('off', 'optional', 'required')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

INSERT INTO public.email_otp_runtime_policy (id, rollout_mode)
VALUES (1, 'off')
ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS trg_email_otp_runtime_policy_updated_at ON public.email_otp_runtime_policy;
CREATE TRIGGER trg_email_otp_runtime_policy_updated_at
  BEFORE UPDATE ON public.email_otp_runtime_policy
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.email_otp_runtime_policy ENABLE ROW LEVEL SECURITY;
-- Zero write policies for anon/authenticated.

-- 2. Citizen Two-Step Preference (optional per-user enrollment when rollout_mode='optional')
CREATE TABLE IF NOT EXISTS public.citizen_security_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email_otp_enabled BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_citizen_security_settings_updated_at ON public.citizen_security_settings;
CREATE TRIGGER trg_citizen_security_settings_updated_at
  BEFORE UPDATE ON public.citizen_security_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.citizen_security_settings ENABLE ROW LEVEL SECURITY;

-- 3. Durable Email OTP Challenge Ledger (Server-Side Only — Zero Direct Client Access)
CREATE TABLE IF NOT EXISTS public.email_otp_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  email_masked TEXT NOT NULL,
  otp_hmac TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  resend_available_at TIMESTAMPTZ NOT NULL,
  attempts_used INTEGER NOT NULL DEFAULT 0 CHECK (attempts_used >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 5 CHECK (max_attempts BETWEEN 1 AND 10),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'verified', 'invalidated', 'exhausted', 'expired')),
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  verified_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_email_otp_challenges_user_session
  ON public.email_otp_challenges (user_id, session_id, created_at DESC);

ALTER TABLE public.email_otp_challenges ENABLE ROW LEVEL SECURITY;
-- Intentionally NO policies for anon/authenticated: direct PostgREST access is denied.

-- 4. Durable Verified Session Binding Table (Server-Side Only — Zero Direct Client Access)
CREATE TABLE IF NOT EXISTS public.citizen_verified_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, session_id)
);

CREATE INDEX IF NOT EXISTS idx_citizen_verified_sessions_lookup
  ON public.citizen_verified_sessions (user_id, session_id, expires_at);

ALTER TABLE public.citizen_verified_sessions ENABLE ROW LEVEL SECURITY;
-- Intentionally NO policies for anon/authenticated: direct PostgREST access is denied.

-- 5. Constant-time UTF-8 comparison helper for keyed hex digests inside PostgreSQL RPCs
CREATE OR REPLACE FUNCTION public.constant_time_hex_equals(a TEXT, b TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  len_a INT;
  len_b INT;
  diff INT := 0;
  i INT;
BEGIN
  IF a IS NULL OR b IS NULL THEN
    RETURN false;
  END IF;
  len_a := char_length(a);
  len_b := char_length(b);
  IF len_a <> len_b OR len_a = 0 THEN
    RETURN false;
  END IF;
  FOR i IN 1..len_a LOOP
    diff := diff | (ascii(substr(a, i, 1)) # ascii(substr(b, i, 1)));
  END LOOP;
  RETURN diff = 0;
END;
$$;

-- 6. Server-authoritative RLS Gate: checks whether Email Two-Step Verification
--    is satisfied for the caller's exact authenticated Supabase session_id.
CREATE OR REPLACE FUNCTION public.citizen_email_otp_access_allowed(target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_mode TEXT := 'off';
  v_user_opt_in BOOLEAN := false;
  v_session_id TEXT;
  v_verified BOOLEAN := false;
BEGIN
  IF target_user_id IS NULL THEN
    RETURN false;
  END IF;

  SELECT COALESCE(p.rollout_mode, 'off')
    INTO v_mode
  FROM public.email_otp_runtime_policy p
  WHERE p.id = 1;

  IF v_mode = 'off' THEN
    RETURN true;
  END IF;

  IF v_mode = 'optional' THEN
    SELECT COALESCE(s.email_otp_enabled, false)
      INTO v_user_opt_in
    FROM public.citizen_security_settings s
    WHERE s.user_id = target_user_id;

    IF NOT COALESCE(v_user_opt_in, false) THEN
      RETURN true;
    END IF;
  END IF;

  -- Must hold an authenticated Supabase session_id that completed Email OTP verification
  v_session_id := NULLIF(auth.jwt() ->> 'session_id', '');
  IF v_session_id IS NULL THEN
    RETURN false;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.citizen_verified_sessions vs
    WHERE vs.user_id = target_user_id
      AND vs.session_id = v_session_id
      AND vs.verified_at IS NOT NULL
      AND vs.revoked_at IS NULL
      AND vs.expires_at > timezone('utc', now())
  ) INTO v_verified;

  RETURN COALESCE(v_verified, false);
END;
$$;

REVOKE ALL ON FUNCTION public.citizen_email_otp_access_allowed(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.citizen_email_otp_access_allowed(UUID) TO authenticated;

-- 7. Permissive ownership policies on security settings + RESTRICTIVE Session Verification Gate
--    across all private citizen tables to block direct PostgREST access prior to OTP verification.
DROP POLICY IF EXISTS "Citizen reads own security settings" ON public.citizen_security_settings;
CREATE POLICY "Citizen reads own security settings"
  ON public.citizen_security_settings
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Require email OTP verification for citizen_profiles" ON public.citizen_profiles;
CREATE POLICY "Require email OTP verification for citizen_profiles"
  ON public.citizen_profiles
  AS RESTRICTIVE
  FOR ALL
  TO authenticated
  USING (public.citizen_email_otp_access_allowed(auth.uid()))
  WITH CHECK (public.citizen_email_otp_access_allowed(auth.uid()));

DROP POLICY IF EXISTS "Require email OTP verification for saved_schemes" ON public.saved_schemes;
CREATE POLICY "Require email OTP verification for saved_schemes"
  ON public.saved_schemes
  AS RESTRICTIVE
  FOR ALL
  TO authenticated
  USING (public.citizen_email_otp_access_allowed(auth.uid()))
  WITH CHECK (public.citizen_email_otp_access_allowed(auth.uid()));

DROP POLICY IF EXISTS "Require email OTP verification for application_progress" ON public.application_progress;
CREATE POLICY "Require email OTP verification for application_progress"
  ON public.application_progress
  AS RESTRICTIVE
  FOR ALL
  TO authenticated
  USING (public.citizen_email_otp_access_allowed(auth.uid()))
  WITH CHECK (public.citizen_email_otp_access_allowed(auth.uid()));

DROP POLICY IF EXISTS "Require email OTP verification for citizen_security_settings" ON public.citizen_security_settings;
CREATE POLICY "Require email OTP verification for citizen_security_settings"
  ON public.citizen_security_settings
  AS RESTRICTIVE
  FOR ALL
  TO authenticated
  USING (public.citizen_email_otp_access_allowed(auth.uid()))
  WITH CHECK (public.citizen_email_otp_access_allowed(auth.uid()));

-- 8. Atomic PostgreSQL Challenge Verification RPC (Prevents Concurrent Reuse / Race Conditions)
CREATE OR REPLACE FUNCTION public.verify_email_otp_challenge_atomic(
  p_challenge_id UUID,
  p_user_id UUID,
  p_session_id TEXT,
  p_otp_hmac TEXT,
  p_session_ttl_seconds INTEGER DEFAULT 43200
)
RETURNS TABLE (
  outcome TEXT,
  attempts_remaining INTEGER,
  session_expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_row public.email_otp_challenges%ROWTYPE;
  v_now TIMESTAMPTZ := timezone('utc', now());
  v_next_attempts INTEGER;
  v_session_exp TIMESTAMPTZ;
BEGIN
  SELECT *
    INTO v_row
  FROM public.email_otp_challenges c
  WHERE c.id = p_challenge_id
    AND c.user_id = p_user_id
    AND c.session_id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'not_found'::TEXT, 0, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF v_row.status = 'verified' THEN
    RETURN QUERY SELECT 'already_used'::TEXT, 0, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF v_row.status = 'invalidated' THEN
    RETURN QUERY SELECT 'invalidated'::TEXT, 0, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF v_row.status = 'exhausted' OR v_row.attempts_used >= v_row.max_attempts THEN
    IF v_row.status <> 'exhausted' THEN
      UPDATE public.email_otp_challenges SET status = 'exhausted' WHERE id = v_row.id;
    END IF;
    RETURN QUERY SELECT 'exhausted'::TEXT, 0, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF v_row.status = 'expired' OR v_row.expires_at <= v_now THEN
    IF v_row.status <> 'expired' THEN
      UPDATE public.email_otp_challenges SET status = 'expired' WHERE id = v_row.id;
    END IF;
    RETURN QUERY SELECT 'expired'::TEXT, 0, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF NOT public.constant_time_hex_equals(v_row.otp_hmac, p_otp_hmac) THEN
    v_next_attempts := v_row.attempts_used + 1;
    UPDATE public.email_otp_challenges
       SET attempts_used = v_next_attempts,
           status = CASE WHEN v_next_attempts >= v_row.max_attempts THEN 'exhausted' ELSE 'pending' END
     WHERE id = v_row.id;

    RETURN QUERY SELECT
      CASE WHEN v_next_attempts >= v_row.max_attempts THEN 'exhausted'::TEXT ELSE 'invalid'::TEXT END,
      GREATEST(0, v_row.max_attempts - v_next_attempts),
      NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  UPDATE public.email_otp_challenges
     SET status = 'verified',
         verified_at = v_now
   WHERE id = v_row.id
     AND status = 'pending';

  v_session_exp := v_now + make_interval(secs => GREATEST(300, p_session_ttl_seconds));

  INSERT INTO public.citizen_verified_sessions (user_id, session_id, verified_at, expires_at, revoked_at)
  VALUES (p_user_id, p_session_id, v_now, v_session_exp, NULL)
  ON CONFLICT (user_id, session_id)
  DO UPDATE SET
    verified_at = EXCLUDED.verified_at,
    expires_at = EXCLUDED.expires_at,
    revoked_at = NULL;

  RETURN QUERY SELECT 'verified'::TEXT, GREATEST(0, v_row.max_attempts - v_row.attempts_used), v_session_exp;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_email_otp_challenge_atomic(UUID, UUID, TEXT, TEXT, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_email_otp_challenge_atomic(UUID, UUID, TEXT, TEXT, INTEGER)
  TO service_role;
