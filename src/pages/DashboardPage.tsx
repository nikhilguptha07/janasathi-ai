import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Calendar,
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

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[#A52E36]/30 bg-[#FFE5DE] px-3.5 py-2.5 text-sm text-[#351016] placeholder:text-[#351016]/40 focus:border-[#351016] focus:outline-none'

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
            className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
          >
            Full Name
          </label>
          <input
            id="dash-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="dash-lang"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
          >
            Preferred Language
          </label>
          <select
            id="dash-lang"
            value={prefLang}
            onChange={(e) => setPrefLang(e.target.value as SupportedLanguage)}
            className={INPUT_CLASS}
          >
            <option value="en">English</option>
            <option value="te">తెలుగు (Telugu)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="dash-state"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
          >
            State / Union Territory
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
          <label
            htmlFor="dash-district"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
          >
            District
          </label>
          <input
            id="dash-district"
            type="text"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="dash-age"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
          >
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
          <label
            htmlFor="dash-occ"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
          >
            Occupation / Study Stage
          </label>
          <input
            id="dash-occ"
            type="text"
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            placeholder="e.g., B.Tech Student"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {saveMessage && (
        <p
          role="status"
          className="rounded-xl border border-[#A52E36]/30 bg-[#FFB29D]/30 px-3.5 py-2.5 text-xs font-medium text-[#351016]"
        >
          {saveMessage}
        </p>
      )}

      <MagneticButton type="submit" variant="dark" disabled={saving}>
        <Save className="h-4 w-4 text-[#FF806A]" />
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

  // Real aggregated document checklist counts strictly from tracked saved schemes (0 fabricated values)
  const trackedChecklistTotals = savedSchemeSlugs.reduce(
    (acc, slug) => {
      const detail = savedSchemeDetails[slug]
      const progress = progressRemote.find((p) => p.scheme_slug === slug)
      const docs = detail?.required_documents ?? []
      const checklistState = progress?.checklist_state ?? {}
      const completed = docs.filter((doc) => Boolean(checklistState[doc.document_code ?? doc.id])).length
      return {
        checked: acc.checked + completed,
        total: acc.total + docs.length,
      }
    },
    { checked: 0, total: 0 },
  )
  const overallChecklistPct =
    trackedChecklistTotals.total > 0
      ? Math.round((trackedChecklistTotals.checked / trackedChecklistTotals.total) * 100)
      : 0

  const profileFormKey = `${profile?.id ?? 'loading'}:${profile?.updated_at ?? ''}`

  return (
    <PageShell
      surface="cream"
      eyebrow="Protected Citizen Workspace"
      title={`Welcome, ${citizenName}.`}
      subtitle={`Signed in as ${citizenEmail}. Track verified matching schemes, upcoming portal deadlines, persistent profile details, and real document checklists.`}
      badge={
        syncStatus === 'connected'
          ? 'SYNC: ONLINE'
          : syncStatus === 'checking'
            ? 'SYNC: CHECKING'
            : 'SYNC: OFFLINE'
      }
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#A52E36]/20 pb-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge tone="coral">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Supabase RLS Active</span>
            </StatusBadge>
            {profile?.state_or_ut && (
              <StatusBadge tone="peach">{profile.state_or_ut}</StatusBadge>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 rounded-full border border-[#A52E36]/40 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#351016] transition-colors hover:bg-[#351016] hover:text-[#FFE5DE] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {backendError && <PhaseNotice title="Backend Sync Notice" description={backendError} />}

        {/* Asymmetric Top Bento Band: 7 cols Overview Anchor + 5 cols Deadlines & Next Actions */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <EditorialCard surface="dark" className="flex flex-col justify-between space-y-8 lg:col-span-7">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF806A]">
                  Workspace Overview
                </p>
                <Compass className="h-4 w-4 text-[#FF806A]" aria-hidden="true" />
              </div>

              <div className="grid grid-cols-1 gap-6 border-y border-[#A52E36]/40 py-6 sm:grid-cols-3">
                <div>
                  <p className="font-display text-4xl font-extrabold text-[#FFE5DE] tabular-nums">
                    {activeEvaluation ? potentiallyEligibleCount : '--'}
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#FFB29D]/85">
                    Potentially Eligible Schemes
                  </p>
                </div>
                <div>
                  <p className="font-display text-4xl font-extrabold text-[#FF806A] tabular-nums">
                    {savedSchemeSlugs.length}
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#FFB29D]/85">
                    Saved Scholarships
                  </p>
                </div>
                <div>
                  <p className="font-display text-4xl font-extrabold text-[#FFE5DE] tabular-nums">
                    {trackedChecklistTotals.total > 0 ? `${overallChecklistPct}%` : '0%'}
                  </p>
                  <p className="mt-1.5 text-xs font-medium text-[#FFB29D]/85">
                    Checklist Items ({trackedChecklistTotals.checked}/{trackedChecklistTotals.total})
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <MagneticButton to="/eligibility" variant="primary">
                <span>Run Eligibility Check</span>
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
              <MagneticButton to="/documents" variant="ghost">
                <FileCheck2 className="h-4 w-4" />
                <span>Document Intelligence</span>
              </MagneticButton>
              <Link
                to="/assistant"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#FFB29D] hover:text-[#FF806A]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Ask Assistant</span>
              </Link>
            </div>
          </EditorialCard>

          <EditorialCard surface="peach" className="flex flex-col justify-between space-y-5 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A52E36]">
                  Verified Deadlines &amp; Next Actions
                </p>
                <Calendar className="h-4 w-4 text-[#A52E36]" aria-hidden="true" />
              </div>

              {savedSchemeSlugs.length === 0 ? (
                <div className="space-y-2 rounded-xl border border-dashed border-[#A52E36]/35 p-4 text-xs leading-relaxed text-[#351016]/85">
                  <p className="font-semibold text-[#351016]">No bookmarked deadlines tracked yet.</p>
                  <p>
                    Bookmark any verified Andhra Pradesh or Central scholarship in Scheme Explorer to
                    monitor official submission deadlines and missing documents here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {savedSchemeSlugs.slice(0, 3).map((slug) => {
                    const detail = savedSchemeDetails[slug]
                    return (
                      <li
                        key={slug}
                        className="rounded-xl border border-[#A52E36]/20 bg-[#FFE5DE] p-3.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/schemes/${slug}`}
                            className="font-display text-sm font-bold text-[#351016] hover:text-[#A52E36]"
                          >
                            {detail?.title ?? slug}
                          </Link>
                          {detail?.official_page_url && (
                            <a
                              href={detail.official_page_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open official portal for ${detail.title}`}
                              className="shrink-0 text-[#A52E36] hover:text-[#351016]"
                            >
                              <ArrowUpRight className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                        <p className="mt-1 text-[#A52E36]">
                          Deadline: {detail?.application_deadline ?? 'Loading verified record...'}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <Link
              to="/schemes"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#351016] hover:text-[#A52E36]"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Manage Bookmarks in Scheme Explorer</span>
            </Link>
          </EditorialCard>
        </div>

        {/* Middle Asymmetric Bento Band: 5 cols Profile + 7 cols Matching Schemes */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <EditorialCard surface="cream" className="space-y-5 lg:col-span-5">
            <div className="border-b border-[#A52E36]/20 pb-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A52E36]">
                Citizen Record
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#351016]">
                Profile &amp; Preferences
              </h2>
            </div>
            <CitizenProfileForm
              key={profileFormKey}
              initialProfile={profile}
              defaultLanguage={language}
              onSave={saveProfile}
            />
          </EditorialCard>

          <EditorialCard surface="cream" className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#A52E36]/20 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A52E36]">
                  Eligibility Engine Matches
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#351016]">
                  Matching &amp; Candidate Schemes
                </h2>
              </div>
              <Link
                to="/eligibility"
                className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
              >
                <span>Refine Criteria</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!activeEvaluation ? (
              <div className="space-y-3" aria-busy="true" aria-label="Loading matching schemes">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-16 animate-pulse rounded-xl border border-[#A52E36]/20 bg-[#FFB29D]/15"
                  />
                ))}
              </div>
            ) : matchingSchemes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#A52E36]/35 p-6 text-sm text-[#351016]/80">
                Run an eligibility evaluation on the Eligibility page to inspect matching schemes
                based on your state, education, income, and category.
              </div>
            ) : (
              <ul className="divide-y divide-[#A52E36]/15">
                {matchingSchemes.slice(0, 6).map((scheme) => (
                  <li
                    key={scheme.slug}
                    className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <p className="font-display text-sm font-bold text-[#351016]">
                        {scheme.title}
                      </p>
                      <p className="text-xs text-[#351016]/75">
                        {scheme.verdict === 'potentially_eligible'
                          ? `All ${scheme.satisfied_count} checked criteria satisfied`
                          : `${scheme.satisfied_count} satisfied · ${scheme.missing_info_count} additional info needed`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <StatusBadge
                        tone={scheme.verdict === 'potentially_eligible' ? 'crimson' : 'peach'}
                      >
                        {scheme.verdict === 'potentially_eligible' ? 'Candidate' : 'More Info'}
                      </StatusBadge>
                      <Link
                        to={`/schemes/${scheme.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
                      >
                        <span>Inspect</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </EditorialCard>
        </div>

        {/* Full-Width Saved Schemes & Interactive Document Readiness Bento Band */}
        <EditorialCard surface="cream" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A52E36]/20 pb-4">
            <div className="flex items-center gap-2.5">
              <FileCheck2 className="h-5 w-5 text-[#A52E36]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#351016]">
                Saved Scholarships &amp; Personalized Checklists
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
            <p className="rounded-xl border border-dashed border-[#A52E36]/30 p-6 text-sm text-[#351016]/75">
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
                    className="flex flex-col justify-between space-y-5 rounded-2xl border border-[#A52E36]/25 bg-[#FFB29D]/14 p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <Link
                          to={`/schemes/${slug}`}
                          className="font-display text-base font-bold text-[#351016] hover:text-[#A52E36]"
                        >
                          {detail?.title ?? slug}
                        </Link>
                        {detail && (
                          <p className="text-xs font-medium text-[#A52E36]">{detail.ministry_name}</p>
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
                        className="rounded-full border border-[#351016] bg-[#351016] px-3 py-1 text-xs font-semibold text-[#FFE5DE]"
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
                      <div className="space-y-3">
                        {(() => {
                          const totalDocs = detail.required_documents.length
                          const checkedDocs = detail.required_documents.filter((doc) =>
                            Boolean(checklistState[doc.document_code ?? doc.id]),
                          ).length
                          const pct = Math.round((checkedDocs / totalDocs) * 100)
                          return (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#A52E36]">
                                <span>Document Readiness</span>
                                <span className="tabular-nums">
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

                        <ul className="space-y-2">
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
                                  <span className={checked ? 'line-through opacity-60' : ''}>
                                    {doc.document_name}
                                  </span>
                                </label>
                              </li>
                            )
                          })}
                        </ul>

                        <div className="border-t border-[#A52E36]/15 pt-3">
                          <Link
                            to={`/documents?scheme=${slug}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#A52E36] hover:text-[#351016]"
                          >
                            <span>Scan / Verify Files in Document Intelligence</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#351016]/75">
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
