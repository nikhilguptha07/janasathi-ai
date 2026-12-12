import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Compass,
  FileCheck2,
  LogOut,
  Save,
  Sparkles,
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
  CitizenProfileUpdatePayload,
  EligibilityEvaluateResponse,
  SupportedLanguage,
  VerifiedSchemeDetail,
} from '../types'

const PROGRESS_STATUS_OPTIONS: readonly { value: ApplicationProgressStatus; label: string }[] = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'preparing_documents', label: 'Preparing Documents' },
  { value: 'ready_to_apply', label: 'Ready to Apply' },
  { value: 'submitted_externally', label: 'Submitted on Official Portal' },
] as const

function CitizenProfileForm({
  initialProfile,
  defaultLanguage,
  onSave,
}: {
  initialProfile: CitizenProfile | null
  defaultLanguage: SupportedLanguage
  onSave: (payload: CitizenProfileUpdatePayload) => Promise<{ ok: boolean; error?: string }>
}) {
  const { setLanguage } = useLanguage()
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? '')
  const [stateOrUt, setStateOrUt] = useState(initialProfile?.state_or_ut ?? '')
  const [district, setDistrict] = useState(initialProfile?.district ?? '')
  const [ageBand, setAgeBand] = useState(initialProfile?.age_band ?? '')
  const [occupation, setOccupation] = useState(initialProfile?.occupation ?? '')
  const [prefLang, setPrefLang] = useState<SupportedLanguage>(
    initialProfile?.preferred_language ?? defaultLanguage,
  )
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveMessage('')
    const res = await onSave({
      full_name: fullName,
      preferred_language: prefLang,
      state_or_ut: stateOrUt,
      district,
      age_band: ageBand,
      occupation,
    })
    setSaving(false)
    if (res.ok) {
      setLanguage(prefLang)
      setSaveMessage('Citizen profile saved to Supabase PostgreSQL.')
    } else {
      setSaveMessage(res.error ?? 'Failed to update profile.')
    }
  }

  return (
    <form onSubmit={handleSaveProfile} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="dash-name"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            Full Name
          </label>
          <input
            id="dash-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="dash-lang"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            Preferred Language
          </label>
          <select
            id="dash-lang"
            value={prefLang}
            onChange={(e) => setPrefLang(e.target.value as SupportedLanguage)}
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          >
            <option value="en">English</option>
            <option value="te">Telugu (తెలుగు)</option>
            <option value="hi">Hindi (हिन्दी)</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="dash-state"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            State / UT
          </label>
          <input
            id="dash-state"
            type="text"
            value={stateOrUt}
            onChange={(e) => setStateOrUt(e.target.value)}
            placeholder="e.g., Andhra Pradesh"
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="dash-district"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            District
          </label>
          <input
            id="dash-district"
            type="text"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="dash-age"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            Age Band
          </label>
          <input
            id="dash-age"
            type="text"
            value={ageBand}
            onChange={(e) => setAgeBand(e.target.value)}
            placeholder="e.g., 18 - 25"
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="dash-occ"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            Occupation / Study Stage
          </label>
          <input
            id="dash-occ"
            type="text"
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            placeholder="e.g., B.Tech Student"
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
      </div>

      {saveMessage && (
        <p
          role="status"
          className="rounded-xl border border-[#FF806A]/45 bg-[#A52E36]/25 px-3.5 py-2.5 text-xs text-[#FFE5DE]"
        >
          {saveMessage}
        </p>
      )}

      <MagneticButton type="submit" variant="primary" disabled={saving}>
        <Save className="h-4 w-4" />
        <span>{saving ? 'Saving Profile...' : 'Save Citizen Profile'}</span>
      </MagneticButton>
    </form>
  )
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const {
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
    updateSchemeProgress,
    signOut,
  } = useSession()

  const [profileMatchEval, setProfileMatchEval] = useState<EligibilityEvaluateResponse | null>(
    latestEvaluation,
  )
  const [savedSchemeDetails, setSavedSchemeDetails] = useState<Record<string, VerifiedSchemeDetail>>({})

  // Evaluate schemes using latest explicit inputs or persisted citizen state_or_ut
  useEffect(() => {
    if (latestEvaluation) return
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

  // Load real required_documents for each saved scheme to generate personalized checklists
  const savedSlugsKey = savedSchemeSlugs.join(',')
  useEffect(() => {
    if (savedSchemeSlugs.length === 0) return
    const controller = new AbortController()
    void Promise.all(
      savedSchemeSlugs.map((slug) => fetchVerifiedSchemeDetail(slug, controller.signal)),
    ).then((responses) => {
      if (controller.signal.aborted) return
      const next: Record<string, VerifiedSchemeDetail> = {}
      for (const r of responses) {
        if (r.ok && r.data) {
          next[r.data.slug] = r.data
        }
      }
      setSavedSchemeDetails(next)
    })
    return () => controller.abort()
  }, [savedSlugsKey, savedSchemeSlugs])

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const activeEvaluation = latestEvaluation ?? profileMatchEval
  const matchingSchemes = (activeEvaluation?.results ?? []).filter(
    (item) => item.verdict !== 'not_eligible',
  )
  const potentiallyEligibleCount = activeEvaluation?.potentially_eligible_count ?? 0

  const profileFormKey = `${profile?.id ?? 'loading'}:${profile?.updated_at ?? ''}`

  return (
    <PageShell
      eyebrow="Protected Citizen Workspace"
      title={`Welcome, ${citizenName}.`}
      subtitle={`Authenticated as ${citizenEmail}. Manage your persistent profile, matching schemes, preparation status, and personalized document checklists.`}
      badge={
        syncStatus === 'connected'
          ? 'SYNC: ONLINE'
          : syncStatus === 'checking'
            ? 'SYNC: CHECKING'
            : 'SYNC: OFFLINE'
      }
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <StatusBadge tone="coral">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Authenticated Session</span>
          </StatusBadge>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 rounded-full border border-[#A52E36]/60 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FFE5DE] hover:border-[#FF806A] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {backendError && <PhaseNotice title="Backend Sync Notice" description={backendError} />}

        {/* Real Workspace Counts (Zero Fabricated Statistics) */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <EditorialCard surface="light" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[#A52E36]">
                Saved Schemes
              </span>
              <Bookmark className="h-4 w-4 text-[#A52E36]" aria-hidden="true" />
            </div>
            <p className="font-display text-4xl font-extrabold text-[#351016]">
              {savedSchemeSlugs.length}
            </p>
            <p className="text-xs leading-relaxed text-[#351016]/75">
              Bookmarked schemes synced in Supabase PostgreSQL.
            </p>
            <Link
              to="/schemes"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
            >
              <span>Explore Schemes</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </EditorialCard>

          <EditorialCard surface="dark" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[#FF806A]">
                Matching Pathways
              </span>
              <Sparkles className="h-4 w-4 text-[#FF806A]" aria-hidden="true" />
            </div>
            <p className="font-display text-4xl font-extrabold text-[#FFE5DE]">
              {potentiallyEligibleCount} / {activeEvaluation?.total_evaluated ?? 0}
            </p>
            <p className="text-xs leading-relaxed text-[#FFB29D]/80">
              Verified schemes meeting all evaluated inputs so far.
            </p>
            <Link
              to="/eligibility"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF806A] hover:text-[#FFE5DE]"
            >
              <span>Run Full Eligibility Check</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </EditorialCard>

          <EditorialCard surface="crimson" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[#FFB29D]">
                Tracked Applications
              </span>
              <Compass className="h-4 w-4 text-[#FFE5DE]" aria-hidden="true" />
            </div>
            <p className="font-display text-4xl font-extrabold text-[#FFE5DE]">
              {progressRemote.length}
            </p>
            <p className="text-xs leading-relaxed text-[#FFE5DE]/80">
              Application readiness records persisted with RLS.
            </p>
            <Link
              to="/journey"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE5DE] hover:text-[#FF806A]"
            >
              <span>View Journey</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </EditorialCard>
        </div>

        {/* Profile Form & Matching Schemes */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <EditorialCard surface="dark" className="space-y-5 lg:col-span-6">
            <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
              Citizen Profile (Persisted in Supabase)
            </h2>
            <CitizenProfileForm
              key={profileFormKey}
              initialProfile={profile}
              defaultLanguage={language}
              onSave={saveProfile}
            />
          </EditorialCard>

          <EditorialCard surface="dark" className="space-y-5 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
                Matching &amp; Candidate Schemes
              </h2>
              <Link
                to="/eligibility"
                className="text-xs font-semibold uppercase tracking-wider text-[#FF806A] hover:underline"
              >
                Refine Criteria
              </Link>
            </div>

            {!activeEvaluation ? (
              <div className="space-y-3" aria-busy="true" aria-label="Loading matching schemes">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-16 animate-pulse rounded-2xl border border-[#A52E36]/30 bg-[#FFE5DE]/[0.05]"
                  />
                ))}
              </div>
            ) : matchingSchemes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#A52E36]/55 p-6 text-sm text-[#FFB29D]/80">
                Run an eligibility evaluation on the Eligibility page to inspect matching schemes
                based on your state, education, income, and category.
              </div>
            ) : (
              <ul className="space-y-3">
                {matchingSchemes.slice(0, 5).map((scheme) => (
                  <li
                    key={scheme.slug}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-[#A52E36]/45 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-display text-sm font-bold text-[#FFE5DE]">
                        {scheme.title}
                      </p>
                      <p className="text-xs text-[#FFB29D]/80">
                        {scheme.verdict === 'potentially_eligible'
                          ? `All ${scheme.satisfied_count} criteria satisfied`
                          : `${scheme.satisfied_count} satisfied · ${scheme.missing_info_count} info needed`}
                      </p>
                    </div>
                    <Link
                      to={`/schemes/${scheme.slug}`}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#FF806A] hover:text-[#FFE5DE]"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </EditorialCard>
        </div>

        {/* Saved Schemes, Preparation Tracking & Personalized Document Checklists */}
        <EditorialCard surface="light" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FileCheck2 className="h-5 w-5 text-[#A52E36]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#351016]">
                Saved Schemes &amp; Personalized Document Checklists
              </h2>
            </div>
            <Link
              to="/schemes"
              className="text-xs font-bold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
            >
              Add Schemes →
            </Link>
          </div>

          {savedSchemeSlugs.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#A52E36]/35 p-6 text-sm text-[#351016]/75">
              Bookmark schemes in Scheme Explorer or the Eligibility Checker to generate
              personalized document checklists and track application readiness here.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {savedSchemeSlugs.map((slug) => {
                const detail = savedSchemeDetails[slug]
                const progress = progressRemote.find((p) => p.scheme_slug === slug)
                const currentStatus = progress?.status ?? 'not_started'
                const checklistState = progress?.checklist_state ?? {}

                return (
                  <div
                    key={slug}
                    className="space-y-4 rounded-2xl border border-[#A52E36]/30 bg-[#351016]/[0.03] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/schemes/${slug}`}
                          className="font-display text-base font-bold text-[#351016] hover:text-[#A52E36]"
                        >
                          {detail?.title ?? slug}
                        </Link>
                        {detail && (
                          <p className="text-xs text-[#A52E36]">{detail.ministry_name}</p>
                        )}
                      </div>

                      <select
                        aria-label={`Preparation status for ${detail?.title ?? slug}`}
                        value={currentStatus}
                        onChange={(e) =>
                          void updateSchemeProgress(slug, {
                            scheme_id: detail?.id ?? null,
                            status: e.target.value as ApplicationProgressStatus,
                            checklist_state: checklistState,
                          })
                        }
                        className="rounded-full border border-[#A52E36]/45 bg-[#351016] px-3 py-1 text-xs font-semibold text-[#FFE5DE]"
                      >
                        {PROGRESS_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {!detail ? (
                      <div className="space-y-2" aria-busy="true">
                        <div className="h-3 w-1/2 animate-pulse rounded bg-[#351016]/10" />
                        <div className="h-3 w-3/4 animate-pulse rounded bg-[#351016]/10" />
                      </div>
                    ) : detail.required_documents && detail.required_documents.length > 0 ? (
                      <div className="space-y-2.5">
                        {(() => {
                          const totalDocs = detail.required_documents.length
                          const checkedDocs = detail.required_documents.filter((doc) =>
                            Boolean(checklistState[doc.document_code ?? doc.id]),
                          ).length
                          const pct = Math.round((checkedDocs / totalDocs) * 100)
                          return (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#A52E36]">
                                <span>Personalized Document Checklist</span>
                                <span>
                                  {checkedDocs}/{totalDocs} Ready ({pct}%)
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#351016]/15">
                                <div
                                  style={{ width: `${pct}%` }}
                                  className="h-full rounded-full bg-[#A52E36] transition-all duration-300"
                                />
                              </div>
                            </div>
                          )
                        })()}
                        <ul className="space-y-1.5">
                          {detail.required_documents.map((doc) => {
                            const docKey = doc.document_code ?? doc.id
                            const checked = Boolean(checklistState[docKey])
                            return (
                              <li key={doc.id}>
                                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#351016]">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      void updateSchemeProgress(slug, {
                                        scheme_id: detail.id,
                                        status:
                                          currentStatus === 'not_started'
                                            ? 'preparing_documents'
                                            : currentStatus,
                                        checklist_state: {
                                          ...checklistState,
                                          [docKey]: !checked,
                                        },
                                      })
                                    }
                                    className="mt-0.5 h-3.5 w-3.5 accent-[#A52E36]"
                                  />
                                  <span className={checked ? 'line-through opacity-65' : ''}>
                                    {doc.document_name}
                                  </span>
                                </label>
                              </li>
                            )
                          })}
                        </ul>
                        <Link
                          to={`/documents?scheme=${slug}`}
                          className="inline-flex items-center gap-1 pt-1 text-[11px] font-bold text-[#A52E36] hover:text-[#351016]"
                        >
                          <span>Analyze Files in Document Intelligence</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    ) : (
                      <p className="text-xs text-[#351016]/70">
                        Open scheme details to verify portal checklist requirements.
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </EditorialCard>
      </div>
    </PageShell>
  )
}
