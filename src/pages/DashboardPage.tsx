import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  HelpCircle,
  RefreshCw,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { DashboardCopilotPanel } from '../components/dashboard/DashboardCopilotPanel'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import { evaluateEligibility, fetchVerifiedSchemeDetail } from '../services/apiClient'
import type {
  ApplicationProgressStatus,
  CitizenProfile,
  EligibilityEvaluateResponse,
  SupportedLanguage,
  VerifiedSchemeDetail,
} from '../types'

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none'

function getTimeGreeting(): string {
  const hr = new Date().getHours()
  if (hr < 12) return 'Good morning'
  if (hr < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatVerifiedDeadline(raw?: string | null): { text: string; isConfirmed: boolean } {
  if (!raw || /varies|unknown|tbd|not confirmed|see official/i.test(raw)) {
    return { text: 'Not confirmed', isConfirmed: false }
  }
  return { text: raw, isConfirmed: true }
}

function CitizenProfilePanel({
  initialProfile,
  fallbackName,
  fallbackLang,
  onSave,
}: {
  initialProfile: CitizenProfile | null
  fallbackName: string
  fallbackLang: SupportedLanguage
  onSave: (payload: {
    full_name: string
    preferred_language: SupportedLanguage
    state_or_ut: string
    district: string
    age_band: string
    occupation: string
  }) => Promise<{ ok: boolean; error?: string }>
}) {
  const { setLanguage } = useLanguage()
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? fallbackName ?? '')
  const [stateOrUt, setStateOrUt] = useState(initialProfile?.state_or_ut ?? '')
  const [district, setDistrict] = useState(initialProfile?.district ?? '')
  const [ageBand, setAgeBand] = useState(initialProfile?.age_band ?? '')
  const [occupation, setOccupation] = useState(initialProfile?.occupation ?? '')
  const [prefLang, setPrefLang] = useState<SupportedLanguage>(
    initialProfile?.preferred_language ?? fallbackLang,
  )
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    setFullName(initialProfile?.full_name || fallbackName || '')
    setStateOrUt(initialProfile?.state_or_ut || '')
    setDistrict(initialProfile?.district || '')
    setAgeBand(initialProfile?.age_band || '')
    setOccupation(initialProfile?.occupation || '')
    setPrefLang(initialProfile?.preferred_language || fallbackLang)
  }, [initialProfile, fallbackName, fallbackLang])

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveMessage('')
    setIsError(false)
    const result = await onSave({
      full_name: fullName.trim() || fallbackName || 'Citizen',
      preferred_language: prefLang,
      state_or_ut: stateOrUt.trim(),
      district: district.trim(),
      age_band: ageBand.trim(),
      occupation: occupation.trim(),
    })
    setSaving(false)
    if (result.ok) {
      setLanguage(prefLang)
      setSaveMessage('Profile changes saved.')
    } else {
      setIsError(true)
      setSaveMessage(result.error || 'Could not update profile.')
    }
  }

  return (
    <form
      onSubmit={handleSaveProfile}
      className="mt-4 grid gap-4 border-t border-[#0B1528]/10 pt-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <div>
        <label htmlFor="dash-full-name" className="block text-xs font-semibold text-[#0B1528]">
          Full Name
        </label>
        <input
          id="dash-full-name"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Citizen full name"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="dash-pref-lang" className="block text-xs font-semibold text-[#0B1528]">
          Preferred Language
        </label>
        <select
          id="dash-pref-lang"
          value={prefLang}
          onChange={(e) => setPrefLang(e.target.value as SupportedLanguage)}
          className={INPUT_CLASS}
        >
          <option value="en">English</option>
          <option value="te">Telugu (తెలుగు)</option>
          <option value="hi">Hindi (हिन्दी)</option>
        </select>
      </div>

      <div>
        <label htmlFor="dash-state" className="block text-xs font-semibold text-[#0B1528]">
          State / UT
        </label>
        <input
          id="dash-state"
          type="text"
          value={stateOrUt}
          onChange={(e) => setStateOrUt(e.target.value)}
          placeholder="e.g., Andhra Pradesh"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="dash-district" className="block text-xs font-semibold text-[#0B1528]">
          District
        </label>
        <input
          id="dash-district"
          type="text"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          placeholder="e.g., Guntur"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="dash-age" className="block text-xs font-semibold text-[#0B1528]">
          Age Band
        </label>
        <input
          id="dash-age"
          type="text"
          value={ageBand}
          onChange={(e) => setAgeBand(e.target.value)}
          placeholder="e.g., 18 - 25"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="dash-occupation" className="block text-xs font-semibold text-[#0B1528]">
          Occupation / Study Stage
        </label>
        <input
          id="dash-occupation"
          type="text"
          value={occupation}
          onChange={(e) => setOccupation(e.target.value)}
          placeholder="e.g., B.Tech Student"
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-3">
        <div>
          {saveMessage && (
            <p
              className={`text-xs font-semibold ${
                isError ? 'text-[#991B1B] underline' : 'text-[#047857]'
              }`}
            >
              {saveMessage}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Citizen Profile'}
        </button>
      </div>
    </form>
  )
}

export function DashboardPage() {
  const { language } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const {
    isAuthenticated,
    citizenName,
    citizenEmail,
    profile,
    savedSchemeSlugs,
    progressRemote,
    journeyMilestones,
    eligibilityInput,
    latestEvaluation,
    backendError,
    syncStatus,
    saveProfile,
    toggleSavedScheme,
    updateSchemeProgress,
    refreshCitizenWorkspace,
  } = useSession()

  const [profileMatchEval, setProfileMatchEval] = useState<EligibilityEvaluateResponse | null>(
    latestEvaluation,
  )
  const [savedSchemeDetails, setSavedSchemeDetails] = useState<Record<string, VerifiedSchemeDetail>>({})
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [profileExpanded, setProfileExpanded] = useState(false)
  const [syncRefreshing, setSyncRefreshing] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const payload = {
      ...eligibilityInput,
      state_or_ut: eligibilityInput.state_or_ut || profile?.state_or_ut || null,
    }
    void evaluateEligibility(payload, controller.signal).then((res) => {
      if (!controller.signal.aborted && res.ok && res.data) {
        setProfileMatchEval(res.data)
      }
    })
    return () => controller.abort()
  }, [eligibilityInput, latestEvaluation, profile?.state_or_ut])

  const savedSlugsKey = savedSchemeSlugs.join(',')
  useEffect(() => {
    if (savedSchemeSlugs.length === 0) {
      setSavedSchemeDetails({})
      setDetailsLoading(false)
      return
    }
    const controller = new AbortController()
    setDetailsLoading(true)
    void Promise.all(
      savedSchemeSlugs.map((slug) => fetchVerifiedSchemeDetail(slug, controller.signal)),
    ).then((responses) => {
      if (controller.signal.aborted) return
      const nextMap: Record<string, VerifiedSchemeDetail> = {}
      responses.forEach((res) => {
        if (res.ok && res.data) {
          nextMap[res.data.slug] = res.data
        }
      })
      setSavedSchemeDetails(nextMap)
      setDetailsLoading(false)
    })
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSlugsKey])

  const displayName =
    profile?.full_name || citizenName || citizenEmail.split('@')[0] || 'Citizen'

  const activeEvaluation = latestEvaluation ?? profileMatchEval
  const hasExplicitEvaluation = Boolean(latestEvaluation)
  const matchingSchemes = (activeEvaluation?.results ?? []).filter(
    (item) => item.verdict !== 'not_eligible',
  )

  const docStats = savedSchemeSlugs.reduce(
    (acc, slug) => {
      const detail = savedSchemeDetails[slug]
      const progress = progressRemote.find((p) => p.scheme_slug === slug)
      const docs = detail?.required_documents ?? []
      const checklistState = progress?.checklist_state ?? {}
      const completed = docs.filter((doc) => Boolean(checklistState[doc.document_code ?? doc.id])).length
      return {
        totalDocs: acc.totalDocs + docs.length,
        completedDocs: acc.completedDocs + completed,
      }
    },
    { totalDocs: 0, completedDocs: 0 },
  )

  const profileMissingFields = [
    !profile?.state_or_ut && 'State / UT',
    !profile?.district && 'District',
    !profile?.age_band && 'Age band',
    !profile?.occupation && 'Study stage',
  ].filter(Boolean) as string[]

  const profileComplete = profileMissingFields.length === 0
  const docsReady = docStats.totalDocs > 0 && docStats.completedDocs === docStats.totalDocs
  const proceedReady = journeyMilestones.some((m) => m.id === 'proceed' && m.status === 'completed')

  // Connected 4-stage Application Preparation Stepper aligned directly with Concept Board 02
  const prepSteps = [
    {
      id: 'profile',
      label: 'Profile',
      sublabel: profileComplete ? 'Complete' : `${profileMissingFields.length} missing`,
      done: profileComplete,
    },
    {
      id: 'eligibility',
      label: 'Eligibility',
      sublabel: hasExplicitEvaluation ? 'Evaluated' : 'Pending run',
      done: hasExplicitEvaluation,
    },
    {
      id: 'documents',
      label: 'Documents',
      sublabel:
        docStats.totalDocs > 0
          ? `${docStats.completedDocs}/${docStats.totalDocs} ready`
          : savedSchemeSlugs.length > 0
            ? 'In progress'
            : 'No saved scheme',
      done: docsReady,
    },
    {
      id: 'portal',
      label: 'Official Portal',
      sublabel: proceedReady ? 'Ready' : 'Next',
      done: proceedReady,
    },
  ]

  const firstIncompleteIdx = prepSteps.findIndex((s) => !s.done)
  const activeStepIdx = firstIncompleteIdx === -1 ? prepSteps.length - 1 : firstIncompleteIdx

  const nextStepBanner = !profileComplete
    ? {
        label: `Complete ${profileMissingFields[0]} in your profile to refine regional scheme matches.`,
        to: '#profile-editor',
        isProfileToggle: true,
      }
    : !hasExplicitEvaluation
      ? {
          label: 'Run the rule-by-rule eligibility wizard to evaluate all 9 verified schemes.',
          to: '/eligibility',
          isProfileToggle: false,
        }
      : docStats.totalDocs > 0 && !docsReady
        ? {
            label: `Prepare ${docStats.totalDocs - docStats.completedDocs} remaining certificate${
              docStats.totalDocs - docStats.completedDocs === 1 ? '' : 's'
            } in Document Intelligence.`,
            to: '/documents',
            isProfileToggle: false,
          }
        : savedSchemeSlugs.length === 0
          ? {
              label: 'Bookmark a verified scholarship to unlock personalized document checklists.',
              to: '/schemes',
              isProfileToggle: false,
            }
          : {
              label: 'Review your Interactive Journey roadmap and verified official portals.',
              to: '/journey',
              isProfileToggle: false,
            }

  const syncBadgeText =
    syncStatus === 'connected'
      ? 'Synced Live'
      : syncStatus === 'checking'
        ? 'Checking Sync'
        : 'Offline'

  const handleRefreshWorkspace = async () => {
    setSyncRefreshing(true)
    await refreshCitizenWorkspace()
    setSyncRefreshing(false)
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      {/* Header matching Concept Board 02 Top-Right Panel */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#0B1528]/10 pb-6 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#0B1528] sm:text-[36px]">
              {getTimeGreeting()}, {displayName}.
            </h1>
            <StatusBadge tone={syncStatus === 'connected' ? 'emerald-soft' : 'dashed'}>
              {syncBadgeText} · {isAuthenticated ? 'Synced Account' : 'Guest Mode'}
            </StatusBadge>
          </div>
          <p className="mt-1.5 text-sm text-[#0B1528]/70 sm:text-base">
            Here&apos;s your genuine scholarship preparation at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleRefreshWorkspace()}
            disabled={syncRefreshing}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>

          <MagneticButton to="/schemes" variant="primary" className="h-10 gap-2 px-4 py-2 text-xs font-semibold">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Find New Opportunities</span>
          </MagneticButton>
        </div>
      </header>

      {(syncStatus === 'offline' || backendError) && (
        <div className="mt-6">
          <PhaseNotice tone="warning" title="Backend Synchronization Notice">
            {backendError ||
              'FastAPI sync could not be reached. Changes remain stored locally until reconnection.'}
          </PhaseNotice>
        </div>
      )}

      {/* Concept Board 02 Asymmetric 2x2 Bento Grid */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.3, ease: 'easeOut' }}
        className="mt-7 grid gap-6 lg:grid-cols-12"
      >
        {/* TOP-LEFT: Application Preparation Stepper */}
        <section
          aria-label="Application Preparation"
          className="flex flex-col justify-between rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6 shadow-[0_1px_2px_rgba(11,21,40,0.04)] lg:col-span-7"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1528]">Application Preparation</h2>
              <span className="text-xs font-semibold text-[#047857]">
                {savedSchemeSlugs.length} saved · {prepSteps.filter((s) => s.done).length}/4 complete
              </span>
            </div>

            {/* Connected Horizontal Preparation Stepper */}
            <div className="mt-7 grid grid-cols-4 gap-2">
              {prepSteps.map((step, idx) => {
                const isActive = idx === activeStepIdx && !step.done
                return (
                  <div key={step.id} className="relative flex flex-col items-center text-center">
                    {/* Horizontal Connecting Rule */}
                    {idx < prepSteps.length - 1 && (
                      <div
                        aria-hidden="true"
                        className={`absolute left-1/2 top-4 h-0.5 w-full ${
                          step.done ? 'bg-[#047857]' : 'bg-[#0B1528]/12'
                        }`}
                      />
                    )}

                    <div
                      className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                        step.done
                          ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                          : isActive
                            ? 'border-[#047857] bg-[#F8FAFC] ring-4 ring-[#047857]/20 text-[#047857]'
                            : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528]/55'
                      }`}
                    >
                      {step.done ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <span>{idx + 1}</span>
                      )}
                    </div>

                    <p className="mt-2.5 text-xs font-bold text-[#0B1528]">{step.label}</p>
                    <p
                      className={`mt-0.5 text-[11px] font-medium ${
                        step.done ? 'text-[#047857]' : isActive ? 'text-[#0B1528]' : 'text-[#0B1528]/55'
                      }`}
                    >
                      {step.sublabel}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-6">
            {nextStepBanner.isProfileToggle ? (
              <button
                type="button"
                onClick={() => setProfileExpanded(true)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.07] px-4 py-3 text-left text-xs font-semibold text-[#0B1528] transition-colors hover:bg-[#047857]/[0.12] cursor-pointer"
              >
                <span>{nextStepBanner.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              </button>
            ) : (
              <Link
                to={nextStepBanner.to}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.07] px-4 py-3 text-xs font-semibold text-[#0B1528] transition-colors hover:bg-[#047857]/[0.12]"
              >
                <span>{nextStepBanner.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              </Link>
            )}
          </div>
        </section>

        {/* TOP-RIGHT: Your Opportunities (Live Evaluated or Curated Records) */}
        <section
          aria-label="Your Opportunities"
          className="flex flex-col justify-between rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6 shadow-[0_1px_2px_rgba(11,21,40,0.04)] lg:col-span-5"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1528]">Your Opportunities</h2>
              <StatusBadge tone="emerald-soft">
                {activeEvaluation
                  ? `${matchingSchemes.length} ${hasExplicitEvaluation ? 'matched' : 'available'}`
                  : 'Verified'}
              </StatusBadge>
            </div>

            <div className="mt-4 space-y-2.5">
              {matchingSchemes.length === 0 ? (
                <div className="rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] p-4 text-xs text-[#0B1528]/70">
                  Run deterministic eligibility rules or browse all verified schemes to identify matching opportunities.
                </div>
              ) : (
                matchingSchemes.slice(0, 3).map((item) => (
                  <Link
                    key={item.slug}
                    to={`/schemes/${item.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[#0B1528]/10 bg-[#F8FAFC] px-4 py-3 transition-colors hover:border-[#047857] hover:bg-[#047857]/[0.03]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-display text-sm font-bold text-[#0B1528] group-hover:text-[#047857]">
                          {item.title}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#0B1528]/65">
                        {item.benefits_summary}
                      </p>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#0B1528]/45 transition-transform group-hover:translate-x-0.5 group-hover:text-[#047857]"
                      aria-hidden="true"
                    />
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#0B1528]/10 pt-3 text-xs">
            <span className="text-[#0B1528]/60">
              {hasExplicitEvaluation ? 'Based on rule evaluation' : 'General curated matches'}
            </span>
            <Link to="/schemes" className="font-semibold text-[#047857] hover:underline">
              Explore all →
            </Link>
          </div>
        </section>

        {/* BOTTOM-LEFT: Next Actions Checklist Derived From Genuine State */}
        <section
          aria-label="Next Actions"
          className="rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6 shadow-[0_1px_2px_rgba(11,21,40,0.04)] lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0B1528]">Next Actions</h2>
            <Link to="/journey" className="text-xs font-semibold text-[#047857] hover:underline">
              Full timeline →
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#0B1528]/10 border-t border-[#0B1528]/10">
            <button
              type="button"
              onClick={() => setProfileExpanded(true)}
              className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-[#047857]/[0.025] cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    profileComplete
                      ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                      : 'border-[#0B1528]/25 bg-[#F8FAFC]'
                  }`}
                >
                  {profileComplete && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
                <span className={`truncate text-sm font-medium ${profileComplete ? 'text-[#0B1528]/60 line-through' : 'text-[#0B1528]'}`}>
                  {profileComplete ? 'Complete citizen domicile & study profile' : `Complete ${profileMissingFields.join(', ')} in profile`}
                </span>
              </div>
              <StatusBadge tone={profileComplete ? 'emerald-soft' : 'warning'}>
                {profileComplete ? 'Done' : 'Required'}
              </StatusBadge>
            </button>

            <Link
              to="/eligibility"
              className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-[#047857]/[0.025]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    hasExplicitEvaluation
                      ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                      : 'border-[#0B1528]/25 bg-[#F8FAFC]'
                  }`}
                >
                  {hasExplicitEvaluation && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
                <span className="truncate text-sm font-medium text-[#0B1528]">
                  {hasExplicitEvaluation
                    ? 'Review rule-by-rule eligibility results'
                    : 'Run deterministic eligibility evaluation'}
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0B1528]/45" aria-hidden="true" />
            </Link>

            <Link
              to="/documents"
              className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-[#047857]/[0.025]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    docsReady
                      ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                      : 'border-[#0B1528]/25 bg-[#F8FAFC]'
                  }`}
                >
                  {docsReady && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
                <span className="truncate text-sm font-medium text-[#0B1528]">
                  {docStats.totalDocs > 0
                    ? `Verify documents (${docStats.completedDocs}/${docStats.totalDocs} ready)`
                    : 'Inspect required certificate checklist in Document Studio'}
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0B1528]/45" aria-hidden="true" />
            </Link>

            <Link
              to="/journey"
              className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-[#047857]/[0.025]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#0B1528]/25 bg-[#F8FAFC]" />
                <span className="truncate text-sm font-medium text-[#0B1528]">
                  Confirm application portal steps ({savedSchemeSlugs.length} bookmarked schemes)
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0B1528]/45" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* BOTTOM-RIGHT: Embedded Ask JANASATHI AI Copilot */}
        <div className="lg:col-span-5">
          <DashboardCopilotPanel embedded />
        </div>
      </motion.div>

      {/* Collapsible Citizen Profile Editor */}
      <div id="profile-editor" className="mt-8">
        <EditorialCard surface="porcelain">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1528] text-[#F8FAFC]">
                <UserCheck className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B1528]">
                  Citizen Profile ({displayName})
                </h2>
                <p className="text-xs text-[#0B1528]/65">
                  State: {profile?.state_or_ut || 'Not set'} · Language: {language.toUpperCase()} · Stage:{' '}
                  {profile?.occupation || 'Not set'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setProfileExpanded((prev) => !prev)}
              aria-expanded={profileExpanded}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1528]/18 px-3.5 py-2 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
            >
              <span>{profileExpanded ? 'Close Editor' : 'Edit Profile'}</span>
              {profileExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {profileExpanded && (
            <CitizenProfilePanel
              initialProfile={profile}
              fallbackName={citizenName}
              fallbackLang={language}
              onSave={saveProfile}
            />
          )}
        </EditorialCard>
      </div>

      {/* Saved Opportunities & Document Checklists */}
      <section aria-label="Saved opportunities" className="mt-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[#0B1528]">
            Saved Opportunities &amp; Document Trackers
          </h2>
          <Link to="/schemes" className="text-xs font-semibold text-[#047857] hover:underline">
            Explore All 9 Schemes →
          </Link>
        </div>

        {savedSchemeSlugs.length === 0 ? (
          <EditorialCard surface="porcelain" className="py-10 text-center">
            <Bookmark className="mx-auto h-8 w-8 text-[#047857]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#0B1528]">
              No scholarships bookmarked yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#0B1528]/70">
              Save verified schemes to manage document readiness checklists and preparation stages here.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <MagneticButton to="/schemes" variant="primary" className="text-xs">
                Browse Schemes
              </MagneticButton>
              <MagneticButton to="/eligibility" variant="secondary" className="text-xs">
                Check Eligibility
              </MagneticButton>
            </div>
          </EditorialCard>
        ) : detailsLoading && Object.keys(savedSchemeDetails).length === 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-52 animate-pulse rounded-2xl border border-[#0B1528]/10 bg-[#0B1528]/[0.04]"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {savedSchemeSlugs.map((slug) => {
              const detail = savedSchemeDetails[slug]
              const progress = progressRemote.find((p) => p.scheme_slug === slug)
              const currentStatus: ApplicationProgressStatus = progress?.status ?? 'not_started'
              const checklistState = progress?.checklist_state ?? {}
              const docs = detail?.required_documents ?? []
              const evalMatch = activeEvaluation?.results.find((r) => r.slug === slug)
              const deadlineInfo = formatVerifiedDeadline(detail?.application_deadline)

              return (
                <EditorialCard
                  key={slug}
                  surface="porcelain"
                  className="flex h-full flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge tone="navy">{detail?.state_or_ut || 'Central'}</StatusBadge>
                        {hasExplicitEvaluation && evalMatch && (
                          <StatusBadge
                            tone={
                              evalMatch.verdict === 'potentially_eligible'
                                ? 'emerald-soft'
                                : evalMatch.verdict === 'needs_more_info'
                                  ? 'dashed'
                                  : 'error'
                            }
                          >
                            {evalMatch.verdict === 'potentially_eligible' && (
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            )}
                            {evalMatch.verdict === 'needs_more_info' && (
                              <HelpCircle className="h-3 w-3" aria-hidden="true" />
                            )}
                            {evalMatch.verdict === 'not_eligible' && (
                              <XCircle className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>
                              {evalMatch.verdict === 'potentially_eligible'
                                ? 'Potentially Eligible'
                                : evalMatch.verdict === 'needs_more_info'
                                  ? 'Info Needed'
                                  : 'Unmet'}
                            </span>
                          </StatusBadge>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => void toggleSavedScheme(slug, detail?.id)}
                        className="text-xs font-medium text-[#0B1528]/60 hover:text-[#991B1B] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>

                    <h3 className="mt-2.5 font-display text-lg font-bold text-[#0B1528]">
                      <Link to={`/schemes/${slug}`} className="hover:text-[#047857]">
                        {detail?.title ?? slug}
                      </Link>
                    </h3>

                    {detail?.benefits_summary && (
                      <p className="mt-2 text-xs leading-relaxed text-[#0B1528]/75">
                        <strong className="text-[#047857]">Benefit: </strong>
                        {detail.benefits_summary}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-[#0B1528]/10 pt-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label htmlFor={`stage-${slug}`} className="font-semibold text-[#0B1528]/75">
                        Preparation Stage:
                      </label>
                      <select
                        id={`stage-${slug}`}
                        value={currentStatus}
                        onChange={(e) =>
                          void updateSchemeProgress(slug, {
                            scheme_id: detail?.id ?? null,
                            status: e.target.value as ApplicationProgressStatus,
                            checklist_state: checklistState,
                          })
                        }
                        className="rounded-lg border border-[#0B1528]/18 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0B1528] cursor-pointer"
                      >
                        <option value="not_started">Not Started</option>
                        <option value="preparing_documents">Preparing Documents</option>
                        <option value="ready_to_apply">Ready for Official Portal</option>
                        <option value="submitted_externally">User Submitted Externally</option>
                      </select>
                    </div>

                    {docs.length > 0 && (
                      <details className="group rounded-xl bg-[#0B1528]/[0.025] px-3.5 py-2.5 text-xs">
                        <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[#0B1528]">
                          <span>
                            Document Checklist (
                            {
                              docs.filter((doc) =>
                                Boolean(checklistState[doc.document_code ?? doc.id]),
                              ).length
                            }
                            /{docs.length} ready)
                          </span>
                          <ChevronDown className="h-3.5 w-3.5 text-[#047857] transition-transform group-open:rotate-180" />
                        </summary>
                        <ul className="mt-2.5 space-y-1.5 border-t border-[#0B1528]/10 pt-2.5">
                          {docs.map((doc) => {
                            const docKey = doc.document_code ?? doc.id
                            const checked = Boolean(checklistState[docKey])
                            return (
                              <li key={doc.id}>
                                <label className="flex cursor-pointer items-center gap-2 text-[#0B1528]">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) =>
                                      void updateSchemeProgress(slug, {
                                        scheme_id: detail?.id ?? null,
                                        status: currentStatus,
                                        checklist_state: {
                                          ...checklistState,
                                          [docKey]: e.target.checked,
                                        },
                                      })
                                    }
                                    className="h-3.5 w-3.5 accent-[#047857]"
                                  />
                                  <span className={checked ? 'line-through text-[#0B1528]/50' : ''}>
                                    {doc.document_name}
                                  </span>
                                </label>
                              </li>
                            )
                          })}
                        </ul>
                      </details>
                    )}

                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-[#0B1528]/65">Deadline: {deadlineInfo.text}</span>
                      {detail?.official_page_url && (
                        <a
                          href={detail.official_page_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline"
                        >
                          <span>Official Portal</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </EditorialCard>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
