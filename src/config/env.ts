/**
 * Environment configuration boundary.
 * Only public client-safe VITE_* variables are permitted here.
 * Secret or service_role keys must never be placed in frontend code.
 */
const rawPublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  ''

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''

export const appEnv = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '',
  supabaseUrl: rawSupabaseUrl.trim(),
  supabasePublishableKey: rawPublishableKey.trim(),
  isPhase2BackendConfigured: Boolean(import.meta.env.VITE_API_BASE_URL),
  isSupabaseConfigured: Boolean(rawSupabaseUrl.trim() && rawPublishableKey.trim()),
} as const
