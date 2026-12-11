import { appEnv } from '../config/env'
import type { BackendSyncStatus } from '../types'

export interface SupabaseSessionSnapshot {
  isAuthenticated: boolean
  isGuest: boolean
  citizenLabel: string
  syncStatus: BackendSyncStatus
}

/**
 * Phase 1 adapter contract for future Supabase Authentication and PostgreSQL sync.
 * Phase 2 will hydrate this adapter with `@supabase/supabase-js` using public anon keys
 * and strict Row-Level Security policies.
 */
export const supabaseBoundary = {
  isConfigured(): boolean {
    return appEnv.isSupabaseConfigured
  },
  getPlannedTables(): readonly string[] {
    return [
      'citizen_profiles',
      'verified_schemes',
      'eligibility_rules',
      'citizen_journeys',
      'document_checklists',
    ] as const
  },
  getStatusLabel(): string {
    return appEnv.isSupabaseConfigured
      ? 'Supabase endpoint configured (client sync enabled in Phase 2)'
      : 'Phase 1 Local Guest Mode — Supabase Auth & PostgreSQL pending Phase 2'
  },
}
