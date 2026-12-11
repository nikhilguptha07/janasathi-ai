import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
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
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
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
