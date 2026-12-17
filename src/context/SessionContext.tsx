import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { DEFAULT_JOURNEY_MILESTONES } from '../data/officialSources'
import {
  fetchApplicationProgress,
  fetchCitizenProfile,
  fetchPersonalizedMatches,
  fetchSavedSchemes,
  removeSchemeBookmark,
  saveSchemeBookmark,
  updateCitizenProfile,
  upsertApplicationProgress,
} from '../services/apiClient'
import {
  AUTH_HANDOFF_STORAGE_KEY,
  createHandoffChannel,
  type AuthHandoffMessage,
} from '../services/authHandoff'
import {
  inspectAuthUrl,
  isUserEmailVerified,
  resolveInitialAuthSession,
  signOutCitizen,
  supabase,
  supabaseBoundary,
  verifySessionEmailConfirmed,
} from '../services/supabaseClient'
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
  PersonalizedMatchResponse,
  SavedSchemeRecord,
} from '../types'
import {
  SessionContext,
  type AuthCallbackStatus,
  type SessionContextValue,
} from './contextStore'

const SESSION_STORAGE_KEY = 'janasathi_phase1_session_v1'

interface GuestLocalDraft {
  citizenName: string
  savedSchemeSlugs: string[]
  comparedSchemeSlugs: string[]
  journeyMilestones: JourneyMilestone[]
  eligibilityDraft: EligibilityProfileDraft
  eligibilityInput: EligibilityEvaluatePayload
}

const defaultGuestDraft: GuestLocalDraft = {
  citizenName: 'Citizen Guest',
  savedSchemeSlugs: [],
  comparedSchemeSlugs: [],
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
  const [backendEmailBlocked, setBackendEmailBlocked] = useState(false)
  const [profile, setProfile] = useState<CitizenProfile | null>(null)
  const [savedSchemesRemote, setSavedSchemesRemote] = useState<SavedSchemeRecord[]>([])
  const [progressRemote, setProgressRemote] = useState<ApplicationProgressRecord[]>([])
  const [authMatchingOverride, setAuthMatchingOverride] = useState<EligibilityEvaluatePayload | null>(null)
  const [latestEvaluation, setLatestEvaluation] = useState<EligibilityEvaluateResponse | null>(null)
  const [personalizedMatches, setPersonalizedMatches] = useState<PersonalizedMatchResponse | null>(null)
  const [syncStatus, setSyncStatus] = useState<BackendSyncStatus>(() =>
    supabaseBoundary.isConfigured() ? 'checking' : 'unconfigured',
  )
  const [backendError, setBackendError] = useState<string | null>(null)

  const authSessionRef = useRef<Session | null>(null)
  const mountedRef = useRef(true)
  const tabIdRef = useRef<string>(
    `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  )

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    authSessionRef.current = authSession
  }, [authSession])

  useEffect(() => {
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(guestDraft))
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [guestDraft])

  const clearPrivateWorkspaceState = useCallback(() => {
    setProfile(null)
    setSavedSchemesRemote([])
    setProgressRemote([])
    setAuthMatchingOverride(null)
    setLatestEvaluation(null)
    setPersonalizedMatches(null)
    setBackendError(null)
    setSyncStatus(supabaseBoundary.isConfigured() ? 'phase1-preview' : 'unconfigured')
  }, [])

  const syncWorkspaceFromBackend = useCallback(
    async (token: string) => {
      const [profileRes, savedRes, progressRes] = await Promise.all([
        fetchCitizenProfile(token),
        fetchSavedSchemes(token),
        fetchApplicationProgress(token),
      ])
      if (!mountedRef.current || authSessionRef.current?.access_token !== token) {
        return
      }

      const blockedUnverified = [profileRes, savedRes, progressRes].some(
        (r) => r.status === 403 && (r.error || '').includes('EMAIL_NOT_CONFIRMED'),
      )
      if (blockedUnverified) {
        setBackendEmailBlocked(true)
        setAuthError(
          'Your email address has not been confirmed yet. Open the verification link sent to your inbox before accessing protected features.',
        )
        clearPrivateWorkspaceState()
        return
      }

      const unauthorized = [profileRes, savedRes, progressRes].some((r) => r.status === 401)
      if (unauthorized) {
        // Only invalidate session if Supabase Auth itself rejects this token; otherwise keep
        // the verified citizen session active and report backend sync offline.
        if (supabase) {
          const check = await supabase.auth.getUser(token)
          if (check.error || !check.data?.user) {
            if (!mountedRef.current) return
            setAuthSession(null)
            setBackendEmailBlocked(false)
            clearPrivateWorkspaceState()
            return
          }
        }
        setSyncStatus('offline')
        setBackendError(
          [profileRes, savedRes, progressRes].find((r) => r.status === 401)?.error ??
            'Backend rejected session token.',
        )
        return
      }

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
    },
    [clearPrivateWorkspaceState],
  )

  const evaluateSessionAndWorkspace = useCallback(
    async (
      session: Session | null,
      options: { waitForLoading?: boolean } = {},
    ): Promise<{ authenticated: boolean; emailConfirmed: boolean }> => {
      const token = session?.access_token
      if (!session?.user || !token) {
        if (mountedRef.current) {
          setAuthSession(null)
          setBackendEmailBlocked(false)
          clearPrivateWorkspaceState()
          if (options.waitForLoading) setAuthLoading(false)
        }
        return { authenticated: false, emailConfirmed: false }
      }

      const confirmation = await verifySessionEmailConfirmed(session)
      if (!mountedRef.current) {
        return { authenticated: confirmation.verified, emailConfirmed: confirmation.verified }
      }

      const resolvedSession = confirmation.session ?? session
      setAuthSession(resolvedSession)
      authSessionRef.current = resolvedSession
      setBackendEmailBlocked(false)

      if (!confirmation.verified) {
        clearPrivateWorkspaceState()
        setAuthLoading(false)
        return { authenticated: false, emailConfirmed: false }
      }

      setAuthLoading(false)
      setSyncStatus('checking')
      void syncWorkspaceFromBackend(token)
      return { authenticated: true, emailConfirmed: true }
    },
    [clearPrivateWorkspaceState, syncWorkspaceFromBackend],
  )

  useEffect(() => {
    if (!supabase) {
      return
    }

    let active = true
    void resolveInitialAuthSession().then(async (outcome) => {
      if (!active) return
      if (outcome.wasCallback) {
        if (outcome.session && isUserEmailVerified(outcome.session.user)) {
          setAuthError(null)
          setAuthCallbackStatus('authenticated')
        } else {
          setAuthError(
            outcome.error ??
              'Email confirmation could not establish a verified session. Sign in below to continue.',
          )
          setAuthCallbackStatus('error')
        }
      }
      await evaluateSessionAndWorkspace(outcome.session, { waitForLoading: true })
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      if (nextSession && isUserEmailVerified(nextSession.user) && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        setAuthError(null)
      }
      void evaluateSessionAndWorkspace(nextSession, { waitForLoading: true })
    })

    const channel = createHandoffChannel()
    if (channel) {
      channel.onmessage = async (event: MessageEvent<AuthHandoffMessage>) => {
        if (!active) return
        const msg = event.data
        if (
          msg?.type !== 'EMAIL_CONFIRMED_PING' ||
          msg.senderTabId === tabIdRef.current ||
          window.location.pathname === '/auth/callback'
        ) {
          return
        }

        const candidateSession =
          msg.session ?? (await supabase?.auth.getSession())?.data.session ?? null
        if (!candidateSession) return

        const outcome = await evaluateSessionAndWorkspace(candidateSession, {
          waitForLoading: true,
        })
        if (outcome.emailConfirmed && active) {
          setAuthError(null)
          try {
            channel.postMessage({
              type: 'ORIGINAL_TAB_ACK',
              requestId: msg.requestId,
              responderTabId: tabIdRef.current,
            } satisfies AuthHandoffMessage)
          } catch {
            // Ignore channel post errors
          }
          try {
            window.focus()
          } catch {
            // Browser focus is best-effort
          }
        }
      }
    }

    const syncFromStorageOrFocus = () => {
      if (!active || window.location.pathname === '/auth/callback') return
      if (document.visibilityState === 'hidden') return
      if (authSessionRef.current?.access_token) return
      void supabase?.auth.getSession().then(({ data }) => {
        if (!active || !data.session) return
        void evaluateSessionAndWorkspace(data.session, { waitForLoading: true })
      })
    }

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === AUTH_HANDOFF_STORAGE_KEY ||
        (event.key && event.key.includes('auth-token'))
      ) {
        syncFromStorageOrFocus()
      }
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener('focus', syncFromStorageOrFocus)
    document.addEventListener('visibilitychange', syncFromStorageOrFocus)

    return () => {
      active = false
      listener.subscription.unsubscribe()
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('focus', syncFromStorageOrFocus)
      document.removeEventListener('visibilitychange', syncFromStorageOrFocus)
      try {
        channel?.close()
      } catch {
        // Ignore close errors
      }
    }
  }, [evaluateSessionAndWorkspace])

  const isEmailConfirmed = Boolean(
    authSession?.user && isUserEmailVerified(authSession.user) && !backendEmailBlocked,
  )
  const hasUnverifiedEmail = Boolean(
    authSession?.user && authSession?.access_token && !isEmailConfirmed,
  )
  const isAuthenticated = Boolean(
    authSession?.user && authSession?.access_token && !authLoading && isEmailConfirmed,
  )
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

  const toggleCompareScheme = (slug: string): { added: boolean; limitReached: boolean } => {
    const cleaned = slug.trim()
    if (!cleaned) return { added: false, limitReached: false }
    const existing = guestDraft.comparedSchemeSlugs
    if (existing.includes(cleaned)) {
      setGuestDraft((prev) => ({
        ...prev,
        comparedSchemeSlugs: prev.comparedSchemeSlugs.filter((item) => item !== cleaned),
      }))
      return { added: false, limitReached: false }
    }
    if (existing.length >= 3) {
      return { added: false, limitReached: true }
    }
    setGuestDraft((prev) => ({
      ...prev,
      comparedSchemeSlugs: [...prev.comparedSchemeSlugs, cleaned],
    }))
    return { added: true, limitReached: false }
  }

  const clearComparedSchemes = () => {
    setGuestDraft((prev) => ({ ...prev, comparedSchemeSlugs: [] }))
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
    if (!isAuthenticated || !authSession?.access_token) {
      return { ok: false, error: 'Verified sign in is required to save cloud application progress.' }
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

  const resolvedEligibilityInput: EligibilityEvaluatePayload = useMemo(() => {
    if (!isAuthenticated) {
      return guestDraft.eligibilityInput
    }
    const base: EligibilityEvaluatePayload = {
      ...(profile?.matching_profile ?? {}),
    }
    if (!base.state_or_ut && profile?.state_or_ut) {
      base.state_or_ut = profile.state_or_ut
    }
    if (base.age == null && profile?.age_band && /^\d{1,3}$/.test(profile.age_band.trim())) {
      base.age = Number(profile.age_band.trim())
    }
    return {
      ...base,
      ...(authMatchingOverride ?? {}),
    }
  }, [isAuthenticated, guestDraft.eligibilityInput, profile, authMatchingOverride])

  const setEligibilityEvaluation = (
    input: EligibilityEvaluatePayload,
    result: EligibilityEvaluateResponse | null,
  ) => {
    if (isAuthenticated) {
      setAuthMatchingOverride(input)
    } else {
      setGuestDraft((prev) => ({ ...prev, eligibilityInput: input }))
    }
    setLatestEvaluation(result)
  }

  const runPersonalizedMatching = useCallback(
    async (
      overrideProfile?: EligibilityEvaluatePayload,
    ): Promise<{ ok: boolean; data: PersonalizedMatchResponse | null; error?: string }> => {
      const targetToken = isAuthenticated ? authSessionRef.current?.access_token ?? null : null
      const res = await fetchPersonalizedMatches(
        {
          profile: overrideProfile ?? resolvedEligibilityInput,
          use_saved_profile: isAuthenticated,
        },
        targetToken,
      )
      if (!mountedRef.current) {
        return { ok: false, data: null }
      }
      if (res.ok && res.data) {
        setPersonalizedMatches(res.data)
        return { ok: true, data: res.data }
      }
      return { ok: false, data: null, error: res.error }
    },
    [isAuthenticated, resolvedEligibilityInput],
  )

  const saveProfile = async (
    payload: CitizenProfileUpdatePayload,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isAuthenticated || !authSession?.access_token) {
      return { ok: false, error: 'Verified sign in is required to save cloud profile.' }
    }
    const res = await updateCitizenProfile(authSession.access_token, payload)
    if (res.ok && res.data) {
      setProfile(res.data)
      if (payload.matching_profile) {
        setAuthMatchingOverride(payload.matching_profile)
      }
      setBackendError(null)
      return { ok: true }
    }
    const msg = res.error ?? 'Failed to save profile.'
    setBackendError(msg)
    return { ok: false, error: msg }
  }

  const refreshCitizenWorkspace = async () => {
    await evaluateSessionAndWorkspace(authSessionRef.current, { waitForLoading: false })
  }

  const syncAuthSession = useCallback(
    async (session: Session | null) => {
      if (session && isUserEmailVerified(session.user)) {
        setAuthError(null)
      }
      return evaluateSessionAndWorkspace(session, { waitForLoading: true })
    },
    [evaluateSessionAndWorkspace],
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
    setBackendEmailBlocked(false)
    setAuthError(null)
    setAuthCallbackStatus('idle')
    clearPrivateWorkspaceState()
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

  const exposedAccessToken = isAuthenticated ? authSession?.access_token ?? null : null

  return (
    <SessionContext.Provider
      value={
        {
          isGuest,
          isAuthenticated,
          isEmailConfirmed,
          hasUnverifiedEmail,
          unverifiedEmail: hasUnverifiedEmail ? authSession?.user?.email ?? '' : '',
          authLoading,
          authCallbackStatus,
          authError,
          userId: isAuthenticated ? authSession?.user?.id ?? null : null,
          accessToken: exposedAccessToken,
          citizenName: resolvedCitizenName,
          citizenEmail: authSession?.user?.email ?? '',
          profile,
          savedSchemesRemote,
          progressRemote,
          savedSchemeSlugs,
          comparedSchemeSlugs: guestDraft.comparedSchemeSlugs,
          journeyMilestones: guestDraft.journeyMilestones,
          eligibilityDraft: guestDraft.eligibilityDraft,
          eligibilityInput: resolvedEligibilityInput,
          latestEvaluation,
          personalizedMatches,
          syncStatus,
          supabaseStatusText: supabaseBoundary.getStatusLabel(),
          backendError,
          toggleSavedScheme,
          toggleCompareScheme,
          clearComparedSchemes,
          updateMilestoneStatus,
          updateSchemeProgress,
          saveEligibilityDraft,
          setEligibilityEvaluation,
          runPersonalizedMatching,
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
