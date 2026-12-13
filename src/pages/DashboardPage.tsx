import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  FileCheck2,
  HelpCircle,
  PanelRightOpen,
  RefreshCw,
  Scale,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { DashboardCopilotPanel } from '../components/dashboard/DashboardCopilotPanel'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { ReadinessRing } from '../components/ui/ReadinessRing'
import { StatusBadge } from '../components/ui/StatusBadge'
import { SubtleTiltSurface } from '../components/ui/SubtleTiltSurface'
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
    <form onSubmit={handleSaveProfile} className="grid gap-4 border-t border-[#0B1528]/10 pt-4 sm:grid-cols-2 lg:grid-cols-3">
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
            <p className={`text-xs font-semibold ${isError ? 'text-[#0B1528] underline' : 'text-[#047857]'}`}>
              {saveMessage}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#047857]/90 disabled:opacity-50 cursor-pointer"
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
  const [copilotOpen, setCopilotOpen] = useState(true)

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

  const completedMilestones = journeyMilestones.filter((m) => m.status === 'completed').length
  const totalMilestones = journeyMilestones.length || 4

  const upcomingDeadlinesCount = savedSchemeSlugs.filter((slug) => {
    const d = savedSchemeDetails[slug]
    return d ? formatVerifiedDeadline(d.application_deadline).isConfirmed : false
  }).length

  const profileMissingFields = [
    !profile?.state_or_ut && 'State/UT',
    !profile?.district && 'District',
    !profile?.age_band && 'Age band',
    !profile?.occupation && 'Study/occupation stage',
  ].filter(Boolean) as string[]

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

  const nextActionLabel =
    savedSchemeSlugs.length === 0
      ? 'Explore & Save a Scholarship'
      : !hasExplicitEvaluation
        ? 'Run Rule-by-Rule Eligibility Check'
        : docReadinessPct < 100
          ? 'Verify Saved Document Checklist'
          : 'Open Official Portal Checklist'

  const nextActionRoute =
    savedSchemeSlugs.length === 0
      ? '/schemes'
      : !hasExplicitEvaluation
        ? '/eligibility'
        : docReadinessPct < 100
          ? '/documents'
          : '/journey'

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      {/* Compact Workspace Header Bar */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#0B1528]/10 pb-6 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857]">
              <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
              Citizen workspace
            </span>
            <StatusBadge tone={syncStatus === 'connected' ? 'emerald' : 'dashed'}>
              {syncBadgeText}
            </StatusBadge>
          </div>
          <h1 className="mt-2 font-editorial text-3xl font-bold tracking-tight text-[#0B1528] sm:text-4xl lg:text-[46px]">
            Welcome back, {displayName}.
          </h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-[#0B1528]/75">
            Track verified scholarship matches, certificate readiness, and preparation stages directly from live Supabase records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <MagneticButton to="/schemes" variant="primary" className="gap-2 px-5 py-2.5 text-xs">
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Discover Scholarships</span>
          </MagneticButton>

          <button
            type="button"
            onClick={() => void handleRefreshWorkspace()}
            disabled={syncRefreshing}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#0B1528]/20 bg-[#F8FAFC] px-4 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>

          {!copilotOpen && (
            <button
              type="button"
              onClick={() => setCopilotOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0B1528] px-4 text-xs font-semibold text-[#F8FAFC] hover:bg-[#047857] cursor-pointer"
            >
              <PanelRightOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Copilot</span>
            </button>
          )}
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

      {/* Center Main Workspace + Right Smoothly Collapsible AI Copilot */}
      <div className="mt-7 grid gap-8 xl:grid-cols-12 xl:items-start">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.42, ease: 'easeOut' }}
          className={`space-y-8 ${copilotOpen ? 'xl:col-span-8' : 'xl:col-span-12'}`}
        >
          {/* Large Navy Application Readiness Anchor Panel with Subtle Desktop Tilt */}
          <SubtleTiltSurface intensity={1.8}>
          <EditorialCard surface="navy" className="relative overflow-hidden p-7 sm:p-8">
            <img
              src="/assets/visuals/sculptural-iris.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none -bottom-12 -right-8 absolute h-64 w-64 opacity-20 mix-blend-lighten"
              style={{
                WebkitMaskImage: 'radial-gradient(circle, black 45%, transparent 78%)',
                maskImage: 'radial-gradient(circle, black 45%, transparent 78%)',
              }}
            />

            <div className="relative z-10 flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]/80">
                    <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
                    Application Readiness
                  </span>
                  <span className="text-xs text-[#F8FAFC]/55">
                    · {isAuthenticated ? 'Synced Account' : 'Guest Mode'}
                  </span>
                </div>

                <h2 className="font-editorial text-3xl font-bold leading-tight text-[#F8FAFC] sm:text-4xl">
                  {savedSchemeSlugs.length > 0
                    ? `${savedSchemeSlugs.length} Active Scholarship Track${savedSchemeSlugs.length === 1 ? '' : 's'}`
                    : 'Bookmark a verified scholarship to begin'}
                </h2>

                <p className="max-w-xl text-sm leading-relaxed text-[#F8FAFC]/75 sm:text-base">
                  {docStats.totalDocs > 0
                    ? `${docStats.completedDocs} of ${docStats.totalDocs} checklist certificates verified across saved opportunities. Review missing items before visiting official portals.`
                    : 'Evaluate deterministic rule eligibility or stage redacted certificates to compute real application readiness.'}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <MagneticButton to={nextActionRoute} variant="primary" className="gap-2 px-6 py-3 text-sm font-semibold">
                    <span>{nextActionLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </MagneticButton>
                  <Link
                    to="/journey"
                    className="text-sm font-semibold text-[#F8FAFC]/80 underline decoration-[#047857] underline-offset-4 hover:text-[#F8FAFC]"
                  >
                    Open Journey Timeline
                  </Link>
                </div>
              </div>

              <div className="flex shrink-0 justify-center sm:pr-2">
                <ReadinessRing percentage={docReadinessPct} surface="navy" size="lg" label="Readiness" />
              </div>
            </div>
          </EditorialCard>
          </SubtleTiltSurface>

          {/* Genuine 4-Metric Hairline Strip */}
          <div className="grid divide-y divide-[#0B1528]/10 rounded-2xl bg-[#0B1528]/[0.025] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            <Link
              to="/eligibility"
              className="flex flex-col justify-between p-5 transition-colors hover:bg-[#047857]/[0.04]"
            >
              <div className="flex items-center justify-between text-sm font-semibold text-[#0B1528]/75">
                <span>Matching Schemes</span>
                <Scale className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-[#0B1528] tabular-nums">
                {activeEvaluation ? matchingSchemes.length : '—'}
              </p>
              <span className="mt-1.5 text-sm font-medium text-[#047857]">
                {hasExplicitEvaluation ? 'From rule evaluation →' : 'Evaluate profile →'}
              </span>
            </Link>

            <Link
              to="/schemes"
              className="flex flex-col justify-between p-5 transition-colors hover:bg-[#047857]/[0.04]"
            >
              <div className="flex items-center justify-between text-sm font-semibold text-[#0B1528]/75">
                <span>Saved Schemes</span>
                <Bookmark className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-[#0B1528] tabular-nums">
                {savedSchemeSlugs.length}
              </p>
              <span className="mt-1.5 text-sm font-medium text-[#047857]">
                Confirmed deadlines: {upcomingDeadlinesCount}
              </span>
            </Link>

            <Link
              to="/documents"
              className="flex flex-col justify-between p-5 transition-colors hover:bg-[#047857]/[0.04]"
            >
              <div className="flex items-center justify-between text-sm font-semibold text-[#0B1528]/75">
                <span>Documents Ready</span>
                <FileCheck2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-[#0B1528] tabular-nums">
                {docStats.totalDocs > 0 ? `${docStats.completedDocs}/${docStats.totalDocs}` : '0'}
              </p>
              <span className="mt-1.5 text-sm font-medium text-[#047857]">Verify files →</span>
            </Link>

            <Link
              to="/journey"
              className="flex flex-col justify-between p-5 transition-colors hover:bg-[#047857]/[0.04]"
            >
              <div className="flex items-center justify-between text-sm font-semibold text-[#0B1528]/75">
                <span>Journey Progress</span>
                <Calendar className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-[#0B1528] tabular-nums">
                {completedMilestones}/{totalMilestones}
              </p>
              <span className="mt-1.5 text-sm font-medium text-[#047857]">View timeline →</span>
            </Link>
          </div>

          {/* Mobile/Tablet Quick Copilot Launcher when collapsed */}
          {!copilotOpen && (
            <div className="flex items-center justify-between rounded-2xl border border-[#047857]/35 bg-[#047857]/[0.05] p-4">
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-[#0B1528]">Need quick scheme clarification?</p>
                  <p className="text-xs text-[#0B1528]/70">
                    Open the grounded AI Copilot right beside your workspace.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCopilotOpen(true)}
                className="rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] cursor-pointer"
              >
                Open Copilot
              </button>
            </div>
          )}

          {/* Real Next Actions */}
          <section aria-label="Next actions" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B1528]">Next Actions</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setProfileExpanded(true)}
                className="flex flex-col justify-between rounded-2xl bg-[#0B1528]/[0.03] p-5 text-left transition-colors hover:bg-[#047857]/[0.06] cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#047857]">Profile</span>
                  {profileMissingFields.length === 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-[#0B1528]/65" aria-hidden="true" />
                  )}
                </div>
                <p className="mt-2.5 text-base font-semibold text-[#0B1528]">
                  {profileMissingFields.length > 0
                    ? `Complete ${profileMissingFields[0]}`
                    : 'Profile complete'}
                </p>
              </button>

              <Link
                to="/eligibility"
                className="flex flex-col justify-between rounded-2xl bg-[#0B1528]/[0.03] p-5 transition-colors hover:bg-[#047857]/[0.06]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#047857]">Eligibility rules</span>
                  <Scale className="h-4 w-4 text-[#0B1528]/65" aria-hidden="true" />
                </div>
                <p className="mt-2.5 text-base font-semibold text-[#0B1528]">
                  {hasExplicitEvaluation ? 'Review rule breakdown →' : 'Run Eligibility Wizard →'}
                </p>
              </Link>

              <Link
                to="/documents"
                className="flex flex-col justify-between rounded-2xl bg-[#0B1528]/[0.03] p-5 transition-colors hover:bg-[#047857]/[0.06]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#047857]">Documents</span>
                  <FileCheck2 className="h-4 w-4 text-[#0B1528]/65" aria-hidden="true" />
                </div>
                <p className="mt-2.5 text-base font-semibold text-[#0B1528]">
                  Inspect required certificates →
                </p>
              </Link>
            </div>
          </section>

          {/* Visual Preparation Pathway Showcase Anchor */}
          <EditorialCard
            surface="porcelain"
            className="grid items-center gap-5 overflow-hidden p-5 sm:grid-cols-12 sm:p-6"
          >
            <div className="overflow-hidden rounded-xl border border-[#0B1528]/10 bg-[#F8FAFC] sm:col-span-5">
              <img
                src="/assets/visuals/journey-pathway.webp"
                alt="Four-stage citizen preparation progression toward official government portals"
                className="aspect-[16/9] w-full object-cover mix-blend-multiply"
              />
            </div>
            <div className="space-y-2.5 sm:col-span-7">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#047857]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                Preparation Pathway · {completedMilestones}/{totalMilestones} Complete
              </span>
              <h3 className="font-display text-lg font-bold text-[#0B1528]">
                Track every step from evaluation to portal submission
              </h3>
              <p className="text-xs leading-relaxed text-[#0B1528]/75">
                Update confirmed checkpoints, review required documents, and launch verified official scholarship portals cleanly without losing progress.
              </p>
              <Link
                to="/journey"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] hover:underline"
              >
                <span>Open Interactive Journey Roadmap</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </EditorialCard>

          {/* Collapsible Citizen Profile Strip */}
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
                  <p className="text-xs text-[#0B1528]/70">
                    State: {profile?.state_or_ut || 'Not set'} · Language: {language.toUpperCase()} · Stage:{' '}
                    {profile?.occupation || 'Not set'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setProfileExpanded((prev) => !prev)}
                aria-expanded={profileExpanded}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1528]/20 px-3.5 py-2 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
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

          {/* Saved Opportunities & Preparation Tracking */}
          <section aria-label="Saved opportunities" className="space-y-4">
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
                    <SubtleTiltSurface key={slug} intensity={2.2} className="h-full">
                    <EditorialCard surface="porcelain" className="flex h-full flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge tone="navy">
                              {detail?.state_or_ut || 'Central'}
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
                                    ? 'Eligible'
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
                            className="text-xs font-medium text-[#0B1528]/65 hover:text-[#0B1528] cursor-pointer"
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
                          <p className="mt-2 text-xs leading-relaxed text-[#0B1528]/80">
                            <strong className="text-[#047857]">Benefit: </strong>
                            {detail.benefits_summary}
                          </p>
                        )}
                      </div>

                      <div className="space-y-3 border-t border-[#0B1528]/10 pt-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <label htmlFor={`stage-${slug}`} className="font-semibold text-[#0B1528]/75">
                            Stage:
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
                            className="rounded-lg border border-[#0B1528]/20 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0B1528] cursor-pointer"
                          >
                            <option value="not_started">Not Started</option>
                            <option value="preparing_documents">Preparing Documents</option>
                            <option value="ready_to_apply">Ready for Official Portal</option>
                            <option value="submitted_externally">User Submitted Externally</option>
                          </select>
                        </div>

                        {docs.length > 0 && (
                          <details className="group rounded-xl bg-[#0B1528]/[0.03] px-3.5 py-2.5 text-xs">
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
                    </SubtleTiltSurface>
                  )
                })}
              </div>
            )}
          </section>
        </motion.div>

        {/* Right Region: Smoothly Expanding & Collapsing AI Copilot */}
        <AnimatePresence mode="wait">
          {copilotOpen && (
            <motion.div
              key="dashboard-copilot-drawer"
              initial={prefersReducedMotion ? false : { opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, x: 18 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: 'easeOut' }}
              className="xl:col-span-4"
            >
              <DashboardCopilotPanel onCollapse={() => setCopilotOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
