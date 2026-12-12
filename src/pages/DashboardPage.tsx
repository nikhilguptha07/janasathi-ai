import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileCheck2,
  HelpCircle,
  LogOut,
  RefreshCw,
  Scale,
  Settings,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useSession } from '../context/contextStore'
import { evaluateEligibility, fetchVerifiedSchemeDetail } from '../services/apiClient'
import type {
  ApplicationProgressStatus,
  CitizenProfile,
  EligibilityEvaluateResponse,
  SupportedLanguage,
  VerifiedSchemeDetail,
} from '../types'

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none'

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
      full_name: fullName.trim(),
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
    <form onSubmit={handleSaveProfile} className="grid gap-4 pt-4 border-t border-[#0B1528]/10 sm:grid-cols-2 lg:grid-cols-3">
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
            <p className={`text-xs font-semibold ${isError ? 'text-[#0B1528] underline decoration-2' : 'text-[#047857]'}`}>
              {saveMessage}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#047857]/90 disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Citizen Profile'}
        </button>
      </div>
    </form>
  )
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const {
    isAuthenticated,
    citizenName,
    citizenEmail,
    profile,
    savedSchemeSlugs,
    progressRemote,
    eligibilityInput,
    latestEvaluation,
    backendError,
    syncStatus,
    saveProfile,
    toggleSavedScheme,
    updateSchemeProgress,
    refreshCitizenWorkspace,
    signOut,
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

  const docReadinessPct =
    docStats.totalDocs > 0 ? Math.round((docStats.completedDocs / docStats.totalDocs) * 100) : 0

  const upcomingConfirmedDeadlines = savedSchemeSlugs.filter((slug) => {
    const detail = savedSchemeDetails[slug]
    return detail ? formatVerifiedDeadline(detail.application_deadline).isConfirmed : false
  }).length

  const profileMissingFields = [
    !profile?.state_or_ut && 'State/UT',
    !profile?.district && 'District',
    !profile?.age_band && 'Age band',
    !profile?.occupation && 'Study/occupation stage',
  ].filter(Boolean) as string[]

  const syncBadgeText =
    syncStatus === 'connected'
      ? 'Synced'
      : syncStatus === 'checking'
        ? 'Checking sync'
        : 'Offline'

  const handleRefreshWorkspace = async () => {
    setSyncRefreshing(true)
    await refreshCitizenWorkspace()
    setSyncRefreshing(false)
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const nextActionLabel =
    savedSchemeSlugs.length === 0
      ? 'Explore & Save a Scheme'
      : !hasExplicitEvaluation
        ? 'Run Eligibility Check'
        : docReadinessPct < 100
          ? 'Complete Document Readiness'
          : 'Review Official Portal Submission'

  const nextActionRoute =
    savedSchemeSlugs.length === 0
      ? '/schemes'
      : !hasExplicitEvaluation
        ? '/eligibility'
        : docReadinessPct < 100
          ? '/documents'
          : '/journey'

  return (
    <PageShell
      eyebrow="Citizen Workspace"
      title={`Welcome, ${displayName}`}
      subtitle="Monitor saved scholarships, verified document readiness, and rule-by-rule eligibility in one workspace."
      badge={syncBadgeText}
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <MagneticButton to="/eligibility" variant="primary" className="gap-2 text-xs">
            <Scale className="h-4 w-4" aria-hidden="true" />
            <span>Check Eligibility</span>
          </MagneticButton>
          <button
            type="button"
            onClick={() => void handleRefreshWorkspace()}
            disabled={syncRefreshing}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      }
    >
      <div className="space-y-8">
        {/* Backend connection / error state */}
        {(syncStatus === 'offline' || backendError) && (
          <PhaseNotice tone="warning" title="Synchronization Notice">
            {backendError ||
              'FastAPI workspace sync is currently unreachable. Saved items remain viewable locally until reconnection.'}
          </PhaseNotice>
        )}

        {/* Asymmetric 12-column Bento Overview */}
        <section aria-label="Workspace summary metrics" className="grid gap-6 lg:grid-cols-12">
          {/* Main Navy Anchor Card */}
          <EditorialCard surface="navy" className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#047857]/60 bg-[#047857]/25 px-3 py-1 text-xs font-semibold text-[#F8FAFC]">
                  Application Preparation Overview
                </span>
                <span className="text-xs text-[#F8FAFC]/70">
                  {isAuthenticated ? 'Authenticated Session' : 'Guest Session'}
                </span>
              </div>

              <h2 className="mt-5 font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                {savedSchemeSlugs.length > 0
                  ? `${savedSchemeSlugs.length} saved scholarship${savedSchemeSlugs.length === 1 ? '' : 's'} tracked`
                  : 'No scholarships saved yet'}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#F8FAFC]/75">
                {savedSchemeSlugs.length > 0
                  ? `Checklist completion stands at ${docStats.completedDocs} of ${docStats.totalDocs} documented items (${docReadinessPct}%). Track progress carefully before submitting on official government portals.`
                  : 'Browse verified Central and Andhra Pradesh scholarship programmes, run deterministic rule checks, and save pathways to build your checklist.'}
              </p>

              {/* Progress bar */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs text-[#F8FAFC]/80">
                  <span>Tracked document checklist completion</span>
                  <span className="font-mono font-semibold tabular-nums">{docReadinessPct}%</span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#F8FAFC]/15">
                  <div
                    className="h-full rounded-full bg-[#047857] transition-all duration-300"
                    style={{ width: `${Math.max(docReadinessPct, savedSchemeSlugs.length > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#F8FAFC]/12 pt-5">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#F8FAFC]/60">Suggested Next Step</p>
                <p className="mt-0.5 text-sm font-semibold text-[#F8FAFC]">{nextActionLabel}</p>
              </div>
              <MagneticButton to={nextActionRoute} variant="primary" className="gap-2 text-xs">
                <span>Continue</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </MagneticButton>
            </div>
          </EditorialCard>

          {/* Right 4 Bento Metric Panels */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5">
            <EditorialCard surface="porcelain" className="flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1528]/65">
                  Matching Schemes
                </p>
                <Scale className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <div className="mt-3">
                <p className="font-display text-3xl font-bold text-[#0B1528] tabular-nums">
                  {activeEvaluation ? matchingSchemes.length : '—'}
                </p>
                <p className="mt-1 text-xs text-[#0B1528]/70">
                  {hasExplicitEvaluation
                    ? 'From your completed evaluation'
                    : activeEvaluation
                      ? 'Baseline check from profile state'
                      : 'Run eligibility wizard to match'}
                </p>
              </div>
              <Link
                to="/eligibility"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
              >
                <span>Open Eligibility</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </EditorialCard>

            <EditorialCard surface="porcelain" className="flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1528]/65">
                  Saved Opportunities
                </p>
                <Bookmark className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <div className="mt-3">
                <p className="font-display text-3xl font-bold text-[#0B1528] tabular-nums">
                  {savedSchemeSlugs.length}
                </p>
                <p className="mt-1 text-xs text-[#0B1528]/70">
                  Bookmarked for tracking
                </p>
              </div>
              <Link
                to="/schemes"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
              >
                <span>Explore Schemes</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </EditorialCard>

            <EditorialCard surface="porcelain" className="flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1528]/65">
                  Document Readiness
                </p>
                <FileCheck2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <div className="mt-3">
                <p className="font-display text-3xl font-bold text-[#0B1528] tabular-nums">
                  {docStats.totalDocs > 0 ? `${docStats.completedDocs}/${docStats.totalDocs}` : '0'}
                </p>
                <p className="mt-1 text-xs text-[#0B1528]/70">
                  {docStats.totalDocs > 0 ? 'Checklist items confirmed' : 'Stage certificates in Documents'}
                </p>
              </div>
              <Link
                to="/documents"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
              >
                <span>Analyze Documents</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </EditorialCard>

            <EditorialCard surface="porcelain" className="flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1528]/65">
                  Verified Deadlines
                </p>
                <Calendar className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <div className="mt-3">
                <p className="font-display text-3xl font-bold text-[#0B1528] tabular-nums">
                  {upcomingConfirmedDeadlines}
                </p>
                <p className="mt-1 text-xs text-[#0B1528]/70">
                  {savedSchemeSlugs.length === 0
                    ? 'Save a scheme to monitor dates'
                    : 'Confirmed dates among saved items'}
                </p>
              </div>
              <Link
                to="/journey"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
              >
                <span>View Journey</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </EditorialCard>
          </div>
        </section>

        {/* Prioritized Next Actions Strip */}
        <section aria-label="Prioritized next actions">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <h2 className="font-display text-xl font-bold text-[#0B1528]">Recommended Next Actions</h2>
            <span className="text-xs text-[#0B1528]/65">Priority preparation checklist</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setProfileExpanded(true)}
              className="flex flex-col justify-between rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 text-left transition-colors hover:border-[#047857] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">Priority 01</span>
                  {profileMissingFields.length === 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-[#0B1528]" aria-hidden="true" />
                  )}
                </div>
                <p className="mt-2 font-display text-sm font-bold text-[#0B1528]">
                  Complete citizen profile details
                </p>
                <p className="mt-1 text-xs text-[#0B1528]/70">
                  {profileMissingFields.length > 0
                    ? `Missing: ${profileMissingFields.join(', ')}`
                    : 'Profile state and occupation recorded'}
                </p>
              </div>
              <span className="mt-3 text-xs font-semibold text-[#047857]">Edit Profile</span>
            </button>

            <Link
              to="/eligibility"
              className="flex flex-col justify-between rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 transition-colors hover:border-[#047857]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">Priority 02</span>
                  {hasExplicitEvaluation ? (
                    <CheckCircle2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  ) : (
                    <HelpCircle className="h-4 w-4 text-[#0B1528]/70" aria-hidden="true" />
                  )}
                </div>
                <p className="mt-2 font-display text-sm font-bold text-[#0B1528]">
                  Evaluate rule-by-rule eligibility
                </p>
                <p className="mt-1 text-xs text-[#0B1528]/70">
                  {hasExplicitEvaluation
                    ? `${activeEvaluation?.potentially_eligible_count ?? 0} potential match(es) reviewed`
                    : 'Verify income, age, percentile, and domicile criteria'}
                </p>
              </div>
              <span className="mt-3 text-xs font-semibold text-[#047857]">Launch Checker →</span>
            </Link>

            <Link
              to="/documents"
              className="flex flex-col justify-between rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 transition-colors hover:border-[#047857]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">Priority 03</span>
                  <FileCheck2 className="h-4 w-4 text-[#0B1528]/70" aria-hidden="true" />
                </div>
                <p className="mt-2 font-display text-sm font-bold text-[#0B1528]">
                  Prepare required documents
                </p>
                <p className="mt-1 text-xs text-[#0B1528]/70">
                  Check income, bonafide, marksheet & certificate validity
                </p>
              </div>
              <span className="mt-3 text-xs font-semibold text-[#047857]">Open Document Check →</span>
            </Link>

            <Link
              to="/schemes"
              className="flex flex-col justify-between rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 transition-colors hover:border-[#047857]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">Priority 04</span>
                  <ExternalLink className="h-4 w-4 text-[#0B1528]/70" aria-hidden="true" />
                </div>
                <p className="mt-2 font-display text-sm font-bold text-[#0B1528]">
                  Visit official government portal
                </p>
                <p className="mt-1 text-xs text-[#0B1528]/70">
                  Submit final applications strictly on NSP, Jnanabhumi, or Ministry portals
                </p>
              </div>
              <span className="mt-3 text-xs font-semibold text-[#047857]">View Verified Links →</span>
            </Link>
          </div>
        </section>

        {/* Compact Collapsible Citizen Profile Editor */}
        <EditorialCard surface="porcelain">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1528] text-[#F8FAFC]">
                <UserCheck className="h-5 w-5 text-[#047857]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[#0B1528]">
                  Citizen Profile ({displayName})
                </h2>
                <p className="text-xs text-[#0B1528]/70">
                  State: {profile?.state_or_ut || 'Not set'} · Language: {language.toUpperCase()} · Stage:{' '}
                  {profile?.occupation || 'Not set'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setProfileExpanded((prev) => !prev)}
                aria-expanded={profileExpanded}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-1.5 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
              >
                <span>{profileExpanded ? 'Hide Profile Editor' : 'Edit Profile'}</span>
                {profileExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <Link
                to="/settings"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0B1528]/20 px-3.5 py-1.5 text-xs font-semibold text-[#0B1528] hover:border-[#047857]"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Settings</span>
              </Link>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0B1528]/20 px-3.5 py-1.5 text-xs font-semibold text-[#0B1528] hover:border-[#0B1528] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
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

        {/* Saved Schemes & Checklist Progress */}
        <section aria-label="Saved schemes and checklists" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B1528]">
                Saved Scholarships & Preparation Tracker
              </h2>
              <p className="text-sm text-[#0B1528]/70">
                Manage official document readiness and user-tracked stage for every bookmarked scheme.
              </p>
            </div>
            <MagneticButton to="/schemes" variant="secondary" className="text-xs">
              Browse Full Catalogue
            </MagneticButton>
          </div>

          {savedSchemeSlugs.length === 0 ? (
            <EditorialCard surface="porcelain" className="py-12 text-center">
              <Bookmark className="mx-auto h-9 w-9 text-[#047857]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-xl font-bold text-[#0B1528]">
                Your saved shortlist is empty
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#0B1528]/75">
                Explore curated Andhra Pradesh and Central Government scholarships, save matching opportunities, and manage document checklists here.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <MagneticButton to="/schemes" variant="primary" className="text-xs">
                  Explore Verified Schemes
                </MagneticButton>
                <MagneticButton to="/eligibility" variant="secondary" className="text-xs">
                  Check Eligibility First
                </MagneticButton>
              </div>
            </EditorialCard>
          ) : detailsLoading && Object.keys(savedSchemeDetails).length === 0 ? (
            <div className="grid gap-5 md:grid-cols-2">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="h-56 animate-pulse rounded-2xl border border-[#0B1528]/10 bg-[#0B1528]/[0.04] p-6"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {savedSchemeSlugs.map((slug) => {
                const detail = savedSchemeDetails[slug]
                const progress = progressRemote.find((p) => p.scheme_slug === slug)
                const currentStatus: ApplicationProgressStatus = progress?.status ?? 'not_started'
                const checklistState = progress?.checklist_state ?? {}
                const docs = detail?.required_documents ?? []
                const evalMatch = activeEvaluation?.results.find((r) => r.slug === slug)
                const deadlineInfo = formatVerifiedDeadline(detail?.application_deadline)

                return (
                  <EditorialCard key={slug} surface="porcelain" className="flex flex-col justify-between space-y-5">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge tone="navy">
                            {detail?.state_or_ut || 'Central Government'}
                          </StatusBadge>
                          {hasExplicitEvaluation && evalMatch && (
                            <StatusBadge
                              tone={
                                evalMatch.verdict === 'potentially_eligible'
                                  ? 'emerald'
                                  : evalMatch.verdict === 'needs_more_info'
                                    ? 'dashed'
                                    : 'outline'
                              }
                            >
                              {evalMatch.verdict === 'potentially_eligible' && (
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {evalMatch.verdict === 'needs_more_info' && (
                                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {evalMatch.verdict === 'not_eligible' && (
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>
                                {evalMatch.verdict === 'potentially_eligible'
                                  ? 'Potentially Eligible'
                                  : evalMatch.verdict === 'needs_more_info'
                                    ? 'More Info Needed'
                                    : 'Criteria Unmet'}
                              </span>
                            </StatusBadge>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => void toggleSavedScheme(slug, detail?.id)}
                          aria-label={`Remove ${detail?.title ?? slug} from saved schemes`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#0B1528]/15 px-2.5 text-xs font-medium text-[#0B1528]/75 hover:border-[#0B1528] hover:text-[#0B1528] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>

                      <h3 className="mt-3 font-display text-xl font-bold text-[#0B1528]">
                        <Link to={`/schemes/${slug}`} className="hover:text-[#047857]">
                          {detail?.title ?? slug}
                        </Link>
                      </h3>

                      {detail?.benefits_summary && (
                        <p className="mt-2 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.05] px-3.5 py-2.5 text-xs font-medium text-[#0B1528]">
                          <strong className="font-semibold text-[#047857]">Verified Benefit: </strong>
                          {detail.benefits_summary}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#0B1528]/70">
                        <span>
                          Deadline:{' '}
                          <strong className={deadlineInfo.isConfirmed ? 'text-[#0B1528]' : 'text-[#0B1528]/70'}>
                            {deadlineInfo.text}
                          </strong>
                        </span>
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

                    {/* Preparation Stage Control */}
                    <div className="space-y-3 border-t border-[#0B1528]/10 pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`stage-${slug}`}
                          className="text-xs font-semibold text-[#0B1528]"
                        >
                          User Preparation Stage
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
                          className="rounded-lg border border-[#0B1528]/20 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
                        >
                          <option value="not_started">Not Started</option>
                          <option value="preparing_documents">Preparing Documents</option>
                          <option value="ready_to_apply">Ready for Official Portal</option>
                          <option value="submitted_externally">User Confirmed External Submission</option>
                        </select>
                      </div>

                      {docs.length > 0 && (
                        <div className="space-y-2 rounded-xl border border-[#0B1528]/10 bg-[#F8FAFC] p-3.5">
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1528]/65">
                            Document Checklist ({docs.filter((d) => checklistState[d.document_code ?? d.id]).length}/{docs.length})
                          </p>
                          <ul className="space-y-1.5">
                            {docs.map((doc) => {
                              const docKey = doc.document_code ?? doc.id
                              const checked = Boolean(checklistState[docKey])
                              return (
                                <li key={doc.id}>
                                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#0B1528]">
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
                                      className="h-4 w-4 rounded border-[#0B1528]/30 accent-[#047857]"
                                    />
                                    <span className={checked ? 'line-through text-[#0B1528]/55' : 'font-medium'}>
                                      {doc.document_name}
                                    </span>
                                  </label>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0B1528]/10 pt-3">
                      <Link
                        to={`/schemes/${slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1528] hover:text-[#047857]"
                      >
                        <span>View Details</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        to={`/documents?scheme=${encodeURIComponent(slug)}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] hover:underline"
                      >
                        <span>Verify Documents</span>
                      </Link>
                    </div>
                  </EditorialCard>
                )
              })}
            </div>
          )}
        </section>

        {/* Evaluated Opportunities Preview (when evaluated and distinct from saved list) */}
        {hasExplicitEvaluation && matchingSchemes.length > 0 && (
          <section aria-label="Evaluated opportunities" className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B1528]">
                Evaluated Recommendations
              </h2>
              <p className="text-sm text-[#0B1528]/70">
                Direct results from your latest deterministic rule evaluation. Potential eligibility does not guarantee official sanction.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {matchingSchemes.slice(0, 6).map((item) => {
                const saved = savedSchemeSlugs.includes(item.slug)
                return (
                  <EditorialCard key={item.slug} surface="porcelain" className="flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge tone={item.verdict === 'potentially_eligible' ? 'emerald' : 'dashed'}>
                          {item.verdict === 'potentially_eligible' ? 'Potentially Eligible' : 'More Info Required'}
                        </StatusBadge>
                        <button
                          type="button"
                          onClick={() => void toggleSavedScheme(item.slug, item.scheme_id)}
                          aria-label={saved ? `Unsave ${item.title}` : `Save ${item.title}`}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                            saved
                              ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                              : 'border-[#0B1528]/20 text-[#0B1528] hover:border-[#047857]'
                          }`}
                        >
                          {saved ? 'Saved' : 'Save'}
                        </button>
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-[#0B1528]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#0B1528]/75 line-clamp-2">
                        {item.benefits_summary}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#0B1528]/10 pt-3 text-xs">
                      <span className="font-medium text-[#0B1528]/70">
                        {item.satisfied_count} rules met · {item.missing_info_count} needed
                      </span>
                      <Link to={`/schemes/${item.slug}`} className="font-semibold text-[#047857] hover:underline">
                        Details →
                      </Link>
                    </div>
                  </EditorialCard>
                )
              })}
            </div>
          </section>
        )}
      </div>
    </PageShell>
  )
}
