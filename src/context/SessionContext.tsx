import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { DEFAULT_JOURNEY_MILESTONES } from '../data/officialSources'
import {
  fetchApplicationProgress,
  fetchCitizenProfile,
  fetchEmailOtpStatus,
  fetchSavedSchemes,
  removeSchemeBookmark,
  revokeVerifiedOtpSession,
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
  SavedSchemeRecord,
} from '../types'
import {
  SessionContext,
  type AuthCallbackStatus,
  type SessionContextValue,
} from './contextStore'

const SESSION_STORAGE_KEY = 'janasathi_phase1_session_v1'
const OTP_SYNC_CHANNEL_NAME = 'janasathi_otp_sync_v1'
const OTP_SYNC_STORAGE_KEY = 'janasathi_otp_sync_ping'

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
  const [otpStatus, setOtpStatus] = useState<EmailOtpStatusResponse | null>(null)
  const [otpCheckFailedClosed, setOtpCheckFailedClosed] = useState(false)
  const [profile, setProfile] = useState<CitizenProfile | null>(null)
  const [savedSchemesRemote, setSavedSchemesRemote] = useState<SavedSchemeRecord[]>([])
  const [progressRemote, setProgressRemote] = useState<ApplicationProgressRecord[]>([])
  const [latestEvaluation, setLatestEvaluation] = useState<EligibilityEvaluateResponse | null>(null)
  const [syncStatus, setSyncStatus] = useState<BackendSyncStatus>(() =>
    supabaseBoundary.isConfigured() ? 'checking' : 'unconfigured',
  )
  const [backendError, setBackendError] = useState<string | null>(null)

  const authSessionRef = useRef<Session | null>(null)
  const mountedRef = useRef(true)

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
    setBackendError(null)
    setSyncStatus(supabaseBoundary.isConfigured() ? 'phase1-preview' : 'unconfigured')
  }, [])

  const notifyOtpTabsChanged = useCallback(() => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(OTP_SYNC_CHANNEL_NAME)
        ch.postMessage({ type: 'OTP_STATE_CHANGED', ts: Date.now() })
        ch.close()
      }
      window.localStorage.setItem(OTP_SYNC_STORAGE_KEY, String(Date.now()))
    } catch {
      // Ignore cross-tab notification storage restriction
    }
  }, [])

  const evaluateSessionAndWorkspace = useCallback(
    async (
      session: Session | null,
      options: { waitForLoading?: boolean } = {},
    ): Promise<{ authenticated: boolean; otpRequired: boolean; sessionVerified: boolean }> => {
      const token = session?.access_token
      if (!session?.user || !token) {
        if (mountedRef.current) {
          setAuthSession(null)
          setOtpStatus(null)
          setOtpCheckFailedClosed(false)
          clearPrivateWorkspaceState()
          if (options.waitForLoading) setAuthLoading(false)
        }
        return { authenticated: false, otpRequired: false, sessionVerified: false }
      }

      if (mountedRef.current) {
        setAuthSession(session)
        if (options.waitForLoading) {
          setAuthLoading(true)
        }
      }

      const otpRes = await fetchEmailOtpStatus(token)
      if (!mountedRef.current) {
        return { authenticated: false, otpRequired: false, sessionVerified: false }
      }

      if (otpRes.status === 401) {
        setAuthSession(null)
        setOtpStatus(null)
        setOtpCheckFailedClosed(false)
        clearPrivateWorkspaceState()
        setAuthLoading(false)
        return { authenticated: false, otpRequired: false, sessionVerified: false }
      }

      if (otpRes.status === 503) {
        // Production security ledger or HMAC config missing while active: fail closed safely
        setOtpStatus(null)
        setOtpCheckFailedClosed(true)
        setAuthError(otpRes.error ?? 'Security verification service is unavailable.')
        clearPrivateWorkspaceState()
        setAuthLoading(false)
        return { authenticated: false, otpRequired: true, sessionVerified: false }
      }

      if (otpRes.ok && otpRes.data) {
        setOtpCheckFailedClosed(false)
        setOtpStatus(otpRes.data)
        if (otpRes.data.email_otp_required && !otpRes.data.session_verified) {
          clearPrivateWorkspaceState()
          setAuthLoading(false)
          return { authenticated: false, otpRequired: true, sessionVerified: false }
        }
      } else {
        // Offline/degraded fallback (only when server itself could not respond): keep workspace sync check honest
        setOtpCheckFailedClosed(false)
        setOtpStatus(null)
      }

      setAuthLoading(false)
      setSyncStatus('checking')

      const [profileRes, savedRes, progressRes] = await Promise.all([
        fetchCitizenProfile(token),
        fetchSavedSchemes(token),
        fetchApplicationProgress(token),
      ])
      if (!mountedRef.current) {
        return { authenticated: true, otpRequired: false, sessionVerified: true }
      }

      const blockedByOtp = [profileRes, savedRes, progressRes].some(
        (r) => r.status === 403 && (r.error || '').includes('EMAIL_OTP_REQUIRED'),
      )
      if (blockedByOtp) {
        const retryStatus = await fetchEmailOtpStatus(token)
        if (!mountedRef.current) {
          return { authenticated: false, otpRequired: true, sessionVerified: false }
        }
        if (retryStatus.ok && retryStatus.data) {
          setOtpStatus(retryStatus.data)
        } else {
          setOtpCheckFailedClosed(true)
        }
        clearPrivateWorkspaceState()
        return { authenticated: false, otpRequired: true, sessionVerified: false }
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

      return {
        authenticated: true,
        otpRequired: Boolean(otpRes.data?.email_otp_required),
        sessionVerified: Boolean(otpRes.data?.session_verified ?? true),
      }
    },
    [clearPrivateWorkspaceState],
  )

  useEffect(() => {
    if (!supabase) {
      return
    }

    let active = true
    void resolveInitialAuthSession().then(async (outcome) => {
      if (!active) return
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
      await evaluateSessionAndWorkspace(outcome.session, { waitForLoading: true })
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      if (nextSession && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        setAuthError(null)
      }
      void evaluateSessionAndWorkspace(nextSession, { waitForLoading: true })
    })

    // Multi-tab OTP state sync listener: re-verifies authoritatively with backend on tab broadcast
    const handleSyncPing = () => {
      if (!supabase || !active) return
      void supabase.auth.getSession().then(({ data }) => {
        if (!active) return
        void evaluateSessionAndWorkspace(data.session, { waitForLoading: false })
      })
    }

    let channel: BroadcastChannel | null = null
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(OTP_SYNC_CHANNEL_NAME)
      channel.onmessage = () => handleSyncPing()
    }
    const handleStorage = (e: StorageEvent) => {
      if (e.key === OTP_SYNC_STORAGE_KEY) {
        handleSyncPing()
      }
    }
    window.addEventListener('storage', handleStorage)

    return () => {
      active = false
      listener.subscription.unsubscribe()
      channel?.close()
      window.removeEventListener('storage', handleStorage)
    }
  }, [evaluateSessionAndWorkspace])

  const hasPendingOtp = Boolean(
    authSession?.user &&
      authSession?.access_token &&
      (otpCheckFailedClosed || (otpStatus?.email_otp_required && !otpStatus.session_verified)),
  )
  const isAuthenticated = Boolean(
    authSession?.user && authSession?.access_token && !authLoading && !hasPendingOtp,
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
    if (!isAuthenticated || !authSession?.access_token) {
      return { ok: false, error: 'Verified sign in is required to save cloud profile.' }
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
    await evaluateSessionAndWorkspace(authSessionRef.current, { waitForLoading: false })
  }

  const refreshCitizenOtpState = useCallback(
    async (sessionOverride?: Session | null) => {
      const target = sessionOverride !== undefined ? sessionOverride : authSessionRef.current
      return evaluateSessionAndWorkspace(target, { waitForLoading: false })
    },
    [evaluateSessionAndWorkspace],
  )

  const syncAuthSession = useCallback(
    async (session: Session | null) => {
      if (session) {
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
    const token = authSessionRef.current?.access_token
    if (token) {
      await revokeVerifiedOtpSession(token)
    }
    await signOutCitizen()
    setAuthSession(null)
    setOtpStatus(null)
    setOtpCheckFailedClosed(false)
    setAuthError(null)
    setAuthCallbackStatus('idle')
    clearPrivateWorkspaceState()
    notifyOtpTabsChanged()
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
          hasPendingOtp,
          authLoading,
          authCallbackStatus,
          authError,
          otpStatus,
          otpPendingEmail: authSession?.user?.email ?? '',
          pendingOtpAccessToken: hasPendingOtp ? authSession?.access_token ?? null : null,
          userId: isAuthenticated ? authSession?.user?.id ?? null : null,
          accessToken: exposedAccessToken,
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
          refreshCitizenOtpState,
          syncAuthSession,
          notifyOtpTabsChanged,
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
