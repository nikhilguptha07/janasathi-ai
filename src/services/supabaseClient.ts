import { createClient, type EmailOtpType, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { appEnv } from '../config/env'
import type { SupportedLanguage } from '../types'

/**
 * Browser Supabase client initialized with the Supabase Publishable Key.
 * Never place service_role or secret keys in frontend code.
 * Returns null cleanly when VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY are missing.
 */
export const supabase: SupabaseClient | null = appEnv.isSupabaseConfigured
  ? createClient(appEnv.supabaseUrl, appEnv.supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export interface SignUpInput {
  email: string
  password: string
  fullName: string
  stateOrUt: string
  preferredLanguage: SupportedLanguage
}

export interface AuthActionResult {
  ok: boolean
  session: Session | null
  needsEmailConfirmation?: boolean
  possibleExistingAccount?: boolean
  error?: string
}

export interface AuthUrlInspection {
  hasAccessToken: boolean
  hasCode: boolean
  tokenHash: string | null
  otpType: EmailOtpType | null
  errorCode: string | null
  errorDescription: string | null
  isCallback: boolean
}

export interface AuthCallbackOutcome {
  wasCallback: boolean
  session: Session | null
  error: string | null
}

const VALID_OTP_TYPES: ReadonlySet<string> = new Set([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
])

/** Check whether a Supabase user record has completed standard email confirmation. */
export function isUserEmailVerified(
  user?: { email_confirmed_at?: string | null; confirmed_at?: string | null } | null,
): boolean {
  if (!user) return false
  return Boolean(user.email_confirmed_at || user.confirmed_at)
}

/**
 * Authoritatively confirm whether a session's user has verified their email address.
 * Honors `email_confirmed_at` / `confirmed_at` when present on `session.user`, and
 * double-checks `supabase.auth.getUser(token)` once if missing so stale client payloads
 * never reject a newly confirmed citizen.
 */
export async function verifySessionEmailConfirmed(session: Session | null): Promise<{
  verified: boolean
  session: Session | null
}> {
  if (!session?.user || !session.access_token) {
    return { verified: false, session }
  }
  if (isUserEmailVerified(session.user)) {
    return { verified: true, session }
  }
  if (!supabase) {
    return { verified: false, session }
  }
  try {
    const { data, error } = await supabase.auth.getUser(session.access_token)
    if (!error && data?.user) {
      const mergedSession: Session = { ...session, user: data.user }
      return {
        verified: isUserEmailVerified(data.user),
        session: mergedSession,
      }
    }
  } catch {
    // Preserve fail-closed result on transient auth lookup errors
  }
  return { verified: false, session }
}

function isLocalHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0'
}

/**
 * Resolve the full redirect URL sent to Supabase for email confirmations.
 * In production builds / deployed origins this always uses the non-localhost origin
 * (VITE_SITE_URL or window.location.origin + `/auth/callback`), never localhost.
 */
export function resolveAuthRedirectUrl(targetPath = '/auth/callback'): string | undefined {
  const normalizedPath = targetPath.startsWith('/') ? targetPath : `/${targetPath}`
  const configuredSite = appEnv.siteUrl

  if (typeof window === 'undefined') {
    return configuredSite ? `${configuredSite}${normalizedPath}` : undefined
  }

  const origin = window.location.origin
  const onLocalhost = isLocalHostname(window.location.hostname)

  if (!onLocalhost) {
    // Never fall back to a localhost URL when deployed on production domains.
    const base =
      configuredSite && !configuredSite.includes('localhost') && !configuredSite.includes('127.0.0.1')
        ? configuredSite
        : origin
    return `${base.replace(/\/+$/, '')}${normalizedPath}`
  }

  return `${origin.replace(/\/+$/, '')}${normalizedPath}`
}

/** Inspect both query string and hash fragment synchronously for Supabase auth callback parameters. */
export function inspectAuthUrl(): AuthUrlInspection {
  if (typeof window === 'undefined') {
    return {
      hasAccessToken: false,
      hasCode: false,
      tokenHash: null,
      otpType: null,
      errorCode: null,
      errorDescription: null,
      isCallback: false,
    }
  }

  const searchParams = new URLSearchParams(window.location.search)
  const rawHash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash
  const hashParams = new URLSearchParams(rawHash)

  const hasAccessToken = hashParams.has('access_token') && hashParams.has('refresh_token')
  const hasCode = searchParams.has('code')
  const tokenHash = searchParams.get('token_hash')
  const rawType = (searchParams.get('type') || hashParams.get('type') || '').trim().toLowerCase()
  const otpType = rawType && VALID_OTP_TYPES.has(rawType) ? (rawType as EmailOtpType) : null

  const errorCode =
    searchParams.get('error_code') ||
    hashParams.get('error_code') ||
    searchParams.get('error') ||
    hashParams.get('error')
  const errorDescription =
    searchParams.get('error_description') || hashParams.get('error_description')

  const isCallback = Boolean(
    hasAccessToken || hasCode || tokenHash || errorCode || errorDescription,
  )

  return {
    hasAccessToken,
    hasCode,
    tokenHash,
    otpType,
    errorCode,
    errorDescription,
    isCallback,
  }
}

export function formatAuthCallbackError(errorCode: string | null, rawDesc: string | null): string {
  const combined = `${errorCode ?? ''} ${rawDesc ?? ''}`.toLowerCase()
  if (combined.includes('otp_expired') || combined.includes('expired')) {
    return 'Your confirmation link has expired or was already used. Sign in below, or register/resend to receive a fresh confirmation email.'
  }
  if (combined.includes('access_denied')) {
    return 'Email confirmation could not be verified. Please sign in with your password or request a new confirmation email.'
  }
  if (combined.includes('code verifier') || combined.includes('pkce')) {
    return 'Confirmation link was opened from another browser context. Your email may already be confirmed — try signing in below.'
  }
  if (rawDesc?.trim()) {
    return rawDesc.replace(/\+/g, ' ').trim()
  }
  return 'Authentication confirmation failed. Please sign in or request a new verification link.'
}

function clearAuthUrlArtifacts(): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  let changed = false
  for (const key of ['code', 'token_hash', 'type', 'error', 'error_code', 'error_description']) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key)
      changed = true
    }
  }
  if (
    url.hash &&
    (url.hash.includes('access_token=') ||
      url.hash.includes('error=') ||
      url.hash.includes('error_description='))
  ) {
    url.hash = ''
    changed = true
  }
  if (changed) {
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }
}

/**
 * Complete initialization & callback restoration cleanly across all Supabase email confirmation links:
 * - Implicit grant hash (`#access_token=...&refresh_token=...&type=signup`)
 * - Link token hash (`?token_hash=...&type=signup` verified via `verifyOtp` email link endpoint)
 * - PKCE exchange (`?code=...`) or callback error fragments
 */
export async function resolveInitialAuthSession(): Promise<AuthCallbackOutcome> {
  const urlInfo = inspectAuthUrl()
  if (!supabase) {
    return {
      wasCallback: urlInfo.isCallback,
      session: null,
      error: urlInfo.isCallback ? 'Authentication is not configured in this environment.' : null,
    }
  }

  if (urlInfo.errorCode || urlInfo.errorDescription) {
    const message = formatAuthCallbackError(urlInfo.errorCode, urlInfo.errorDescription)
    clearAuthUrlArtifacts()
    const { data } = await supabase.auth.getSession()
    return {
      wasCallback: true,
      session: data.session,
      error: data.session ? null : message,
    }
  }

  if (urlInfo.tokenHash) {
    const candidateTypes: EmailOtpType[] = urlInfo.otpType
      ? [urlInfo.otpType]
      : ['signup', 'email']
    let verifiedSession: Session | null = null
    let lastError: { code?: string | null; message: string } | null = null

    for (const candidateType of candidateTypes) {
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: urlInfo.tokenHash,
        type: candidateType,
      })
      if (!error && (data.session || data.user)) {
        verifiedSession = data.session ?? null
        lastError = null
        break
      }
      if (error) {
        lastError = { code: error.code ?? null, message: error.message }
      }
    }

    clearAuthUrlArtifacts()
    if (lastError && !verifiedSession) {
      return {
        wasCallback: true,
        session: null,
        error: formatAuthCallbackError(lastError.code ?? null, lastError.message),
      }
    }

    const confirmationCheck = await verifySessionEmailConfirmed(verifiedSession)
    return {
      wasCallback: true,
      session: confirmationCheck.session,
      error: confirmationCheck.session
        ? confirmationCheck.verified
          ? null
          : 'Your account still requires email confirmation. Click the verification link sent to your inbox.'
        : 'Email confirmed! Sign in below with your email and password to open your dashboard.',
    }
  }

  // `getSession()` awaits Supabase `_initialize()`, which parses `#access_token` or `?code=` URL callbacks.
  const { data, error } = await supabase.auth.getSession()

  if (urlInfo.hasCode && !data.session) {
    // Handle `?code=` when Supabase server uses PKCE or code exchange across flows
    const codeParam = new URLSearchParams(window.location.search).get('code')
    if (codeParam) {
      const exchanged = await supabase.auth.exchangeCodeForSession(codeParam)
      clearAuthUrlArtifacts()
      if (exchanged.error) {
        return {
          wasCallback: true,
          session: null,
          error: formatAuthCallbackError(exchanged.error.code ?? null, exchanged.error.message),
        }
      }
      const confirmationCheck = await verifySessionEmailConfirmed(exchanged.data.session)
      return {
        wasCallback: true,
        session: confirmationCheck.session,
        error: confirmationCheck.verified
          ? null
          : 'Your account still requires email confirmation. Click the verification link sent to your inbox.',
      }
    }
  }

  if (urlInfo.isCallback) {
    clearAuthUrlArtifacts()
  }

  if (error) {
    return {
      wasCallback: urlInfo.isCallback,
      session: null,
      error: urlInfo.isCallback ? formatAuthCallbackError(error.code ?? null, error.message) : null,
    }
  }

  const confirmationCheck = await verifySessionEmailConfirmed(data.session)
  return {
    wasCallback: urlInfo.isCallback,
    session: confirmationCheck.session,
    error: urlInfo.isCallback
      ? !confirmationCheck.session
        ? 'Your email confirmation could not establish an automatic session. Sign in below to continue.'
        : !confirmationCheck.verified
          ? 'Your email address is not yet confirmed. Click the verification link in your inbox before signing in.'
          : null
      : null,
  }
}

export const supabaseBoundary = {
  isConfigured(): boolean {
    return appEnv.isSupabaseConfigured && supabase !== null
  },
  getStatusLabel(): string {
    return appEnv.isSupabaseConfigured
      ? 'Supabase Authentication & PostgreSQL configured (publishable key)'
      : 'Supabase publishable key not yet configured in .env (Guest Mode remains active)'
  },
}

export async function signInCitizen(email: string, password: string): Promise<AuthActionResult> {
  if (!supabase) {
    return {
      ok: false,
      session: null,
      error:
        'Supabase is not configured. Supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.',
    }
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) {
    return { ok: false, session: null, error: error.message }
  }
  return { ok: true, session: data.session }
}

export async function signUpCitizen(input: SignUpInput): Promise<AuthActionResult> {
  if (!supabase) {
    return {
      ok: false,
      session: null,
      error:
        'Supabase is not configured. Supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.',
    }
  }
  const emailRedirectTo = resolveAuthRedirectUrl('/auth/callback')
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo,
      data: {
        full_name: input.fullName.trim(),
        state_or_ut: input.stateOrUt.trim(),
        preferred_language: input.preferredLanguage,
      },
    },
  })
  if (error) {
    return { ok: false, session: null, error: error.message }
  }
  const needsEmailConfirmation = Boolean(data.user && !data.session)
  const possibleExistingAccount = Boolean(
    data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0,
  )
  return {
    ok: true,
    session: data.session,
    needsEmailConfirmation,
    possibleExistingAccount,
  }
}

export async function resendConfirmationEmail(
  email: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Authentication is not configured.' }
  }
  const emailRedirectTo = resolveAuthRedirectUrl('/auth/callback')
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: emailRedirectTo ? { emailRedirectTo } : undefined,
  })
  if (error) {
    return { ok: false, error: error.message }
  }
  return { ok: true }
}

export async function signOutCitizen(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: true }
  }
  const { error } = await supabase.auth.signOut()
  if (error) {
    return { ok: false, error: error.message }
  }
  return { ok: true }
}
