import { createContext, useContext } from 'react'
import type { TranslationBundle } from '../data/translations'
import type {
  ApplicationProgressRecord,
  BackendSyncStatus,
  CitizenProfile,
  CitizenProfileUpdatePayload,
  DocumentInspectionDraft,
  EligibilityProfileDraft,
  JourneyMilestone,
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

export interface SessionState {
  isGuest: boolean
  isAuthenticated: boolean
  authLoading: boolean
  userId: string | null
  accessToken: string | null
  citizenName: string
  citizenEmail: string
  profile: CitizenProfile | null
  savedSchemesRemote: SavedSchemeRecord[]
  progressRemote: ApplicationProgressRecord[]
  savedSchemeSlugs: string[]
  journeyMilestones: JourneyMilestone[]
  eligibilityDraft: EligibilityProfileDraft
  documentsDraft: DocumentInspectionDraft[]
}

export interface SessionContextValue extends SessionState {
  syncStatus: BackendSyncStatus
  supabaseStatusText: string
  backendError: string | null
  toggleSavedScheme: (slug: string, schemeId?: string | null) => Promise<void>
  updateMilestoneStatus: (id: string, status: JourneyMilestone['status']) => Promise<void>
  saveEligibilityDraft: (draft: EligibilityProfileDraft) => void
  addDocumentDraft: (doc: DocumentInspectionDraft) => void
  removeDocumentDraft: (id: string) => void
  saveProfile: (payload: CitizenProfileUpdatePayload) => Promise<{ ok: boolean; error?: string }>
  refreshCitizenWorkspace: () => Promise<void>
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
