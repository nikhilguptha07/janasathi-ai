/**
 * Environment configuration boundary.
 * Only public client-safe VITE_* variables are permitted here.
 * Secret keys (Gemini API, Adaption AI, Supabase service_role) must reside
 * strictly in the Phase 2 Python FastAPI backend.
 */
export const appEnv = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '',
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '',
  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '',
  isPhase2BackendConfigured: Boolean(import.meta.env.VITE_API_BASE_URL),
  isSupabaseConfigured: Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY,
  ),
} as const
