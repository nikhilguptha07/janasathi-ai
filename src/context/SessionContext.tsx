import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { DEFAULT_JOURNEY_MILESTONES } from '../data/officialSources'
import {
  fetchApplicationProgress,
  fetchCitizenProfile,
  fetchSavedSchemes,
  removeSchemeBookmark,
  saveSchemeBookmark,
  updateCitizenProfile,
  upsertApplicationProgress,
} from '../services/apiClient'
import {
  inspectAuthUrl,
  resolveInitialAuthSession,
  signOutCitizen,
  supabase,
  supabaseBoundary,
} from '../services/supabaseClient'
import type {
  AuthCallbackStatus,
  SessionContextValue,
} from './contextStore'
import type {
  ApplicationProgressRecord,
  ApplicationProgressStatus,
  BackendSyncStatus,
  CitizenProfile,
  CitizenProfileUpdatePayload,
  EligibilityEvaluatePayload,
  EligibilityEvaluateResponse,
  EligibilityProfileDraft,
  JourneyMilestone,
  SavedSchemeRecord,
} from '../types'
import { SessionContext } from './contextStore'

const SESSION_STORAGE_KEY = 'janasathi_phase1_session_v1'

interface GuestLocalDraft {
  citizenName: string
  savedSchemeSlugs: string[]
  journeyMilestones: JourneyMilestone[]
  eligibilityDraft: EligibilityProfileDraft
  eligibilityInput: EligibilityEvaluatePayload
}

const defaultGuestDraft: GuestLocalDraft = {
  citizenName: 'Citizen Guest',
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
  eligibilityInput: {},
}

const MILESTONE_TO_PROGRESS_STATUS: Record<
  JourneyMilestone['status'],
  ApplicationProgressStatus
> = {
  not_started: 'not_started',
  in_progress: 'preparing_documents',
  completed: 'ready_to_apply',
}

function loadGuestDraft(): GuestLocalDraft {
  if (typeof window === 'undefined') return defaultGuestDraft
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return defaultGuestDraft
    const parsed = JSON.parse(raw) as Partial<GuestLocalDraft>
    return {
      ...defaultGuestDraft,
      ...parsed,
      eligibilityInput: parsed.eligibilityInput ?? {},
      journeyMilestones:
        Array.isArray(parsed.journeyMilestones) && parsed.journeyMilestones.length > 0
          ? parsed.journeyMilestones
          : [...DEFAULT_JOURNEY_MILESTONES],
    }
  } catch {
    return defaultGuestDraft
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [guestDraft, setGuestDraft] = useState<GuestLocalDraft>(loadGuestDraft)
  const [authSession, setAuthSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState<boolean>(() => supabase !== null)
  const [authCallbackStatus, setAuthCallbackStatus] = useState<AuthCallbackStatus>(() =>
    supabase !== null && inspectAuthUrl().isCallback ? 'processing' : 'idle',
  )
  const [authError, setAuthError] = useState<string | null>(null)
  const [profile, setProfile] = useState<CitizenProfile | null>(null)
  const [savedSchemesRemote, setSavedSchemesRemote] = useState<SavedSchemeRecord[]>([])
  const [progressRemote, setProgressRemote] = useState<ApplicationProgressRecord[]>([])
  const [latestEvaluation, setLatestEvaluation] = useState<EligibilityEvaluateResponse | null>(null)
  const [syncStatus, setSyncStatus] = useState<BackendSyncStatus>(() =>
    supabaseBoundary.isConfigured() ? 'checking' : 'unconfigured',
  )
  const [backendError, setBackendError] = useState<string | null>(null)

  useEffect(() => {
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(guestDraft))
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [guestDraft])

  const loadWorkspaceForSession = useCallback(async (session: Session | null) => {
    if (!session?.access_token) {
      setProfile(null)
      setSavedSchemesRemote([])
      setProgressRemote([])
      setBackendError(null)
      setSyncStatus(supabaseBoundary.isConfigured() ? 'phase1-preview' : 'unconfigured')
      return
    }

    setSyncStatus('checking')
    const token = session.access_token
    const [profileRes, savedRes, progressRes] = await Promise.all([
      fetchCitizenProfile(token),
      fetchSavedSchemes(token),
      fetchApplicationProgress(token),
    ])

    if (profileRes.ok && profileRes.data) {
      setProfile(profileRes.data)
    }
    if (savedRes.ok && savedRes.data) {
      setSavedSchemesRemote(savedRes.data)
    }
    if (progressRes.ok && progressRes.data) {
      setProgressRemote(progressRes.data)
    }

    const firstFailure = [profileRes, savedRes, progressRes].find((r) => !r.ok)
    if (!firstFailure && profileRes.data) {
      setSyncStatus('connected')
      setBackendError(null)
    } else {
      setSyncStatus('offline')
      setBackendError(firstFailure?.error ?? 'Unable to sync citizen workspace from FastAPI.')
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      return
    }

    let mounted = true
    void resolveInitialAuthSession().then((outcome) => {
      if (!mounted) return
      setAuthSession(outcome.session)
      setAuthLoading(false)
      if (outcome.wasCallback) {
        if (outcome.session) {
          setAuthError(null)
          setAuthCallbackStatus('authenticated')
        } else {
          setAuthError(
            outcome.error ??
              'Email confirmation could not establish a session. Sign in below to continue.',
          )
          setAuthCallbackStatus('error')
        }
      }
      void loadWorkspaceForSession(outcome.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return
      setAuthSession(nextSession)
      setAuthLoading(false)
      if (nextSession && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        setAuthError(null)
      }
      void loadWorkspaceForSession(nextSession)
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [loadWorkspaceForSession])

  const isAuthenticated = Boolean(authSession?.user && authSession?.access_token)
  const isGuest = !isAuthenticated

  const savedSchemeSlugs = isAuthenticated
    ? savedSchemesRemote.map((item) => item.scheme_slug)
    : guestDraft.savedSchemeSlugs

  const toggleSavedScheme = async (slug: string, schemeId: string | null = null) => {
    if (!isAuthenticated || !authSession?.access_token) {
      setGuestDraft((prev) => ({
        ...prev,
        savedSchemeSlugs: prev.savedSchemeSlugs.includes(slug)
          ? prev.savedSchemeSlugs.filter((item) => item !== slug)
          : [...prev.savedSchemeSlugs, slug],
      }))
      return
    }

    const token = authSession.access_token
    const exists = savedSchemesRemote.some((item) => item.scheme_slug === slug)
    if (exists) {
      const res = await removeSchemeBookmark(token, slug)
      if (res.ok) {
        setSavedSchemesRemote((prev) => prev.filter((item) => item.scheme_slug !== slug))
      } else if (res.error) {
        setBackendError(res.error)
      }
    } else {
      const res = await saveSchemeBookmark(token, { scheme_slug: slug, scheme_id: schemeId })
      if (res.ok && res.data) {
        const created = res.data
        setSavedSchemesRemote((prev) => [
          created,
          ...prev.filter((item) => item.scheme_slug !== slug),
        ])
      } else if (res.error) {
        setBackendError(res.error)
      }
    }
  }

  const updateMilestoneStatus = async (id: string, status: JourneyMilestone['status']) => {
    setGuestDraft((prev) => ({
      ...prev,
      journeyMilestones: prev.journeyMilestones.map((item) =>
        item.id === id ? { ...item, status } : item,
      ),
    }))

    if (isAuthenticated && authSession?.access_token) {
      const res = await upsertApplicationProgress(authSession.access_token, id, {
        status: MILESTONE_TO_PROGRESS_STATUS[status],
      })
      if (res.ok && res.data) {
        const updated = res.data
        setProgressRemote((prev) => [
          updated,
          ...prev.filter((item) => item.scheme_slug !== id),
        ])
      }
    }
  }

  const updateSchemeProgress = async (
    slug: string,
    payload: {
      scheme_id?: string | null
      status: ApplicationProgressStatus
      checklist_state?: Record<string, boolean>
      notes?: string
    },
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authSession?.access_token) {
      return { ok: false, error: 'Sign in required to save cloud application progress.' }
    }
    const res = await upsertApplicationProgress(authSession.access_token, slug, payload)
    if (res.ok && res.data) {
      const updated = res.data
      setProgressRemote((prev) => [
        updated,
        ...prev.filter((item) => item.scheme_slug !== slug),
      ])
      return { ok: true }
    }
    return { ok: false, error: res.error ?? 'Failed to save progress.' }
  }

  const saveEligibilityDraft = (draft: EligibilityProfileDraft) => {
    setGuestDraft((prev) => ({ ...prev, eligibilityDraft: draft }))
  }

  const setEligibilityEvaluation = (
    input: EligibilityEvaluatePayload,
    result: EligibilityEvaluateResponse | null,
  ) => {
    setGuestDraft((prev) => ({ ...prev, eligibilityInput: input }))
    setLatestEvaluation(result)
  }

  const saveProfile = async (
    payload: CitizenProfileUpdatePayload,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authSession?.access_token) {
      return { ok: false, error: 'Sign in required to save cloud profile.' }
    }
    const res = await updateCitizenProfile(authSession.access_token, payload)
    if (res.ok && res.data) {
      setProfile(res.data)
      setBackendError(null)
      return { ok: true }
    }
    const msg = res.error ?? 'Failed to save profile.'
    setBackendError(msg)
    return { ok: false, error: msg }
  }

  const refreshCitizenWorkspace = async () => {
    await loadWorkspaceForSession(authSession)
  }

  const syncAuthSession = useCallback(
    (session: Session | null) => {
      setAuthSession(session)
      setAuthLoading(false)
      if (session) {
        setAuthError(null)
      }
      void loadWorkspaceForSession(session)
    },
    [loadWorkspaceForSession],
  )

  const clearAuthError = useCallback(() => {
    setAuthError(null)
  }, [])

  const consumeAuthCallbackRedirect = useCallback(() => {
    setAuthCallbackStatus('idle')
  }, [])

  const signOut = async () => {
    await signOutCitizen()
    setAuthSession(null)
    setAuthError(null)
    setAuthCallbackStatus('idle')
    setProfile(null)
    setSavedSchemesRemote([])
    setProgressRemote([])
    setBackendError(null)
  }

  const startLocalGuestSession = (displayName?: string) => {
    setGuestDraft((prev) => ({
      ...prev,
      citizenName: displayName?.trim() || 'Citizen Guest',
    }))
  }

  const resetLocalSession = () => {
    window.localStorage.removeItem(SESSION_STORAGE_KEY)
    setGuestDraft(defaultGuestDraft)
  }

  const resolvedCitizenName = isAuthenticated
    ? profile?.full_name ||
      (authSession?.user?.user_metadata?.full_name as string | undefined) ||
      authSession?.user?.email?.split('@')[0] ||
      'Citizen'
    : guestDraft.citizenName

  return (
    <SessionContext.Provider
      value={
        {
          isGuest,
          isAuthenticated,
          authLoading,
          authCallbackStatus,
          authError,
          userId: authSession?.user?.id ?? null,
          accessToken: authSession?.access_token ?? null,
          citizenName: resolvedCitizenName,
          citizenEmail: authSession?.user?.email ?? '',
          profile,
          savedSchemesRemote,
          progressRemote,
          savedSchemeSlugs,
          journeyMilestones: guestDraft.journeyMilestones,
          eligibilityDraft: guestDraft.eligibilityDraft,
          eligibilityInput: guestDraft.eligibilityInput,
          latestEvaluation,
          syncStatus,
          supabaseStatusText: supabaseBoundary.getStatusLabel(),
          backendError,
          toggleSavedScheme,
          updateMilestoneStatus,
          updateSchemeProgress,
          saveEligibilityDraft,
          setEligibilityEvaluation,
          saveProfile,
          refreshCitizenWorkspace,
          syncAuthSession,
          clearAuthError,
          consumeAuthCallbackRedirect,
          signOut,
          startLocalGuestSession,
          resetLocalSession,
        } satisfies SessionContextValue
      }
    >
      {children}
    </SessionContext.Provider>
  )
}
