import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { DEFAULT_JOURNEY_MILESTONES } from '../data/officialSources'
import { supabaseBoundary } from '../services/supabaseClient'
import type {
  BackendSyncStatus,
  DocumentInspectionDraft,
  EligibilityProfileDraft,
  JourneyMilestone,
} from '../types'

interface SessionState {
  isGuest: boolean
  citizenName: string
  citizenEmail: string
  savedSchemeSlugs: string[]
  journeyMilestones: JourneyMilestone[]
  eligibilityDraft: EligibilityProfileDraft
  documentsDraft: DocumentInspectionDraft[]
}

interface SessionContextValue extends SessionState {
  syncStatus: BackendSyncStatus
  supabaseStatusText: string
  toggleSavedScheme: (slug: string) => void
  updateMilestoneStatus: (id: string, status: JourneyMilestone['status']) => void
  saveEligibilityDraft: (draft: EligibilityProfileDraft) => void
  addDocumentDraft: (doc: DocumentInspectionDraft) => void
  removeDocumentDraft: (id: string) => void
  startLocalGuestSession: (displayName?: string) => void
  resetLocalSession: () => void
}

const SESSION_STORAGE_KEY = 'janasathi_phase1_session_v1'

const defaultSessionState: SessionState = {
  isGuest: true,
  citizenName: 'Citizen Guest',
  citizenEmail: '',
  savedSchemeSlugs: [],
  journeyMilestones: [...DEFAULT_JOURNEY_MILESTONES],
  eligibilityDraft: {
    ageGroup: '',
    stateOrUt: '',
    occupation: '',
    educationLevel: '',
    householdFocus: '',
    preferredLanguage: 'en',
  },
  documentsDraft: [],
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>(() => {
    if (typeof window === 'undefined') return defaultSessionState
    try {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
      if (!raw) return defaultSessionState
      const parsed = JSON.parse(raw) as Partial<SessionState>
      return {
        ...defaultSessionState,
        ...parsed,
        journeyMilestones:
          Array.isArray(parsed.journeyMilestones) && parsed.journeyMilestones.length > 0
            ? parsed.journeyMilestones
            : [...DEFAULT_JOURNEY_MILESTONES],
      }
    } catch {
      return defaultSessionState
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota issues gracefully in Phase 1
    }
  }, [state])

  const toggleSavedScheme = (slug: string) => {
    setState((prev) => ({
      ...prev,
      savedSchemeSlugs: prev.savedSchemeSlugs.includes(slug)
        ? prev.savedSchemeSlugs.filter((item) => item !== slug)
        : [...prev.savedSchemeSlugs, slug],
    }))
  }

  const updateMilestoneStatus = (id: string, status: JourneyMilestone['status']) => {
    setState((prev) => ({
      ...prev,
      journeyMilestones: prev.journeyMilestones.map((item) =>
        item.id === id ? { ...item, status } : item,
      ),
    }))
  }

  const saveEligibilityDraft = (draft: EligibilityProfileDraft) => {
    setState((prev) => ({
      ...prev,
      eligibilityDraft: draft,
    }))
  }

  const addDocumentDraft = (doc: DocumentInspectionDraft) => {
    setState((prev) => ({
      ...prev,
      documentsDraft: [doc, ...prev.documentsDraft],
    }))
  }

  const removeDocumentDraft = (id: string) => {
    setState((prev) => ({
      ...prev,
      documentsDraft: prev.documentsDraft.filter((doc) => doc.id !== id),
    }))
  }

  const startLocalGuestSession = (displayName?: string) => {
    setState((prev) => ({
      ...prev,
      isGuest: true,
      citizenName: displayName?.trim() || 'Citizen Guest',
    }))
  }

  const resetLocalSession = () => {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
    setState(defaultSessionState)
  }

  return (
    <SessionContext.Provider
      value={{
        ...state,
        syncStatus: 'phase1-preview',
        supabaseStatusText: supabaseBoundary.getStatusLabel(),
        toggleSavedScheme,
        updateMilestoneStatus,
        saveEligibilityDraft,
        addDocumentDraft,
        removeDocumentDraft,
        startLocalGuestSession,
        resetLocalSession,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext)
  if (!ctx) {
    throw new Error('useSession must be used within a SessionProvider')
  }
  return ctx
}
