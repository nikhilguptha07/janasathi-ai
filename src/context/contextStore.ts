import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { TranslationBundle } from '../data/translations'
import type {
  ApplicationProgressRecord,
  ApplicationProgressStatus,
  BackendSyncStatus,
  CitizenProfile,
  CitizenProfileUpdatePayload,
  EligibilityEvaluatePayload,
  EligibilityEvaluateResponse,
  EligibilityProfileDraft,
  EmailOtpStatusResponse,
  JourneyMilestone,
  PersonalizedMatchResponse,
  SavedSchemeRecord,
  SupportedLanguage,
} from '../types'

export interface LanguageContextValue {
  language: SupportedLanguage
  setLanguage: (lang: SupportedLanguage) => void
  t: TranslationBundle
}

export interface MotionContextValue {
  prefersReducedMotion: boolean
  userMotionOverride: 'system' | 'reduced' | 'full'
  setUserMotionOverride: (mode: 'system' | 'reduced' | 'full') => void
  shouldShowIntro: boolean
  introDismissed: boolean
  dismissIntro: () => void
  replayIntro: () => void
}

export type AuthCallbackStatus = 'idle' | 'processing' | 'authenticated' | 'error'

export interface SessionState {
  isGuest: boolean
  isAuthenticated: boolean
  hasPendingOtp: boolean
  authLoading: boolean
  authCallbackStatus: AuthCallbackStatus
  authError: string | null
  otpStatus: EmailOtpStatusResponse | null
  otpPendingEmail: string
  pendingOtpAccessToken: string | null
  userId: string | null
  accessToken: string | null
  citizenName: string
  citizenEmail: string
  profile: CitizenProfile | null
  savedSchemesRemote: SavedSchemeRecord[]
  progressRemote: ApplicationProgressRecord[]
  savedSchemeSlugs: string[]
  comparedSchemeSlugs: string[]
  journeyMilestones: JourneyMilestone[]
  eligibilityDraft: EligibilityProfileDraft
  eligibilityInput: EligibilityEvaluatePayload
  latestEvaluation: EligibilityEvaluateResponse | null
  personalizedMatches: PersonalizedMatchResponse | null
}

export interface SessionContextValue extends SessionState {
  syncStatus: BackendSyncStatus
  supabaseStatusText: string
  backendError: string | null
  toggleSavedScheme: (slug: string, schemeId?: string | null) => Promise<void>
  toggleCompareScheme: (slug: string) => { added: boolean; limitReached: boolean }
  clearComparedSchemes: () => void
  updateMilestoneStatus: (id: string, status: JourneyMilestone['status']) => Promise<void>
  updateSchemeProgress: (
    slug: string,
    payload: {
      scheme_id?: string | null
      status: ApplicationProgressStatus
      checklist_state?: Record<string, boolean>
      notes?: string
    },
  ) => Promise<{ ok: boolean; error?: string }>
  saveEligibilityDraft: (draft: EligibilityProfileDraft) => void
  setEligibilityEvaluation: (
    input: EligibilityEvaluatePayload,
    result: EligibilityEvaluateResponse | null,
  ) => void
  runPersonalizedMatching: (
    overrideProfile?: EligibilityEvaluatePayload,
  ) => Promise<{ ok: boolean; data: PersonalizedMatchResponse | null; error?: string }>
  saveProfile: (payload: CitizenProfileUpdatePayload) => Promise<{ ok: boolean; error?: string }>
  refreshCitizenWorkspace: () => Promise<void>
  syncAuthSession: (
    session: Session | null,
  ) => Promise<{ authenticated: boolean; otpRequired: boolean; sessionVerified: boolean }>
  refreshCitizenOtpState: (
    sessionOverride?: Session | null,
  ) => Promise<{ authenticated: boolean; otpRequired: boolean; sessionVerified: boolean }>
  notifyOtpTabsChanged: () => void
  clearAuthError: () => void
  consumeAuthCallbackRedirect: () => void
  signOut: () => Promise<void>
  startLocalGuestSession: (displayName?: string) => void
  resetLocalSession: () => void
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)
export const MotionContext = createContext<MotionContextValue | null>(null)
export const SessionContext = createContext<SessionContextValue | null>(null)

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return ctx
}

export function useMotionPreference(): MotionContextValue {
  const ctx = useContext(MotionContext)
  if (!ctx) {
    throw new Error('useMotionPreference must be used within a MotionProvider')
  }
  return ctx
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext)
  if (!ctx) {
    throw new Error('useSession must be used within a SessionProvider')
  }
  return ctx
}
