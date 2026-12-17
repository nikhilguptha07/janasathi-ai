import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Columns3,
  Download,
  ExternalLink,
  FileCheck2,
  HelpCircle,
  Loader2,
  Plus,
  Scale,
  X,
  XCircle,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { EmptyStatePanel } from '../components/ui/EmptyStatePanel'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { ReportPreviewModal, type ReportExportTarget } from '../components/reports/ReportPreviewModal'
import { useLanguage, useSession } from '../context/contextStore'
import {
  compareScholarshipsApi,
  fetchVerifiedSchemes,
} from '../services/apiClient'
import { translateWithCache } from '../services/translationCache'
import type {
  ComparedSchemeItem,
  ScholarshipCompareResponse,
  SchemeVerdict,
  VerifiedSchemeSummary,
} from '../types'

function formatCompareDeadline(raw: string): { text: string; isVerified: boolean } {
  const trimmed = raw.trim()
  if (
    !trimmed ||
    /unknown|not confirmed|not published|varies|check official|check jnanabhumi/i.test(trimmed)
  ) {
    return { text: 'Not confirmed — verify on portal', isVerified: false }
  }
  return { text: trimmed, isVerified: true }
}

function verdictPill(
  verdict: SchemeVerdict,
  labels: { eligible: string; needsInfo: string; notEligible: string },
) {
  if (verdict === 'potentially_eligible') {
    return { tone: 'emerald-soft' as const, label: labels.eligible, Icon: CheckCircle2 }
  }
  if (verdict === 'needs_more_info') {
    return { tone: 'dashed' as const, label: labels.needsInfo, Icon: HelpCircle }
  }
  return { tone: 'error' as const, label: labels.notEligible, Icon: XCircle }
}

function getCompareAidKind(slug: string, benefits: string): { label: string; isLoan: boolean } {
  const combined = `${slug} ${benefits}`.toLowerCase()
  if (combined.includes('vidyalaxmi') || combined.includes('loan') || combined.includes('subvention')) {
    return { label: 'Education Loan & Interest Subvention', isLoan: true }
  }
  if (slug.includes('-rtf') || combined.includes('tuition fee reimbursement')) {
    return { label: 'Fee Reimbursement', isLoan: false }
  }
  return { label: 'Direct Grant / Stipend', isLoan: false }
}

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { language, t } = useLanguage()
  const {
    isAuthenticated,
    accessToken,
    comparedSchemeSlugs,
    eligibilityInput,
    savedSchemeSlugs,
    toggleCompareScheme,
    clearComparedSchemes,
    toggleSavedScheme,
  } = useSession()

  const [catalogSchemes, setCatalogSchemes] = useState<VerifiedSchemeSummary[]>([])
  const [compareData, setCompareData] = useState<ScholarshipCompareResponse | null>(null)
  const [fetchedKey, setFetchedKey] = useState<string>('')
  const [errorMsg, setErrorMsg] = useState('')
  const [pickerSlug, setPickerSlug] = useState('')
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({})
  const [reportTarget, setReportTarget] = useState<ReportExportTarget | null>(null)

  const ih = t.intelligenceHub

  // Merge URL ?schemes=... override on direct navigation cleanly
  const urlSlugsParam = searchParams.get('schemes') || ''
  const activeSlugs = useMemo(() => {
    const parsedUrl = urlSlugsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3)
    return parsedUrl.length > 0 ? parsedUrl : comparedSchemeSlugs
  }, [urlSlugsParam, comparedSchemeSlugs])

  useEffect(() => {
    const controller = new AbortController()
    void fetchVerifiedSchemes({}, controller.signal).then((res) => {
      if (!controller.signal.aborted && res.ok && res.data?.items) {
        setCatalogSchemes(res.data.items)
      }
    })
    return () => controller.abort()
  }, [])

  const slugsKey = activeSlugs.join(',')
  const eligibilityKey = JSON.stringify(eligibilityInput)
  const loading = activeSlugs.length > 0 && fetchedKey !== slugsKey

  useEffect(() => {
    if (!slugsKey) {
      return
    }
    const controller = new AbortController()
    const parsedSlugs = slugsKey.split(',').filter(Boolean)
    const parsedProfile = JSON.parse(eligibilityKey) as typeof eligibilityInput
    void compareScholarshipsApi(
      {
        scheme_slugs: parsedSlugs,
        profile: parsedProfile,
        use_saved_profile: isAuthenticated,
      },
      isAuthenticated && accessToken ? accessToken : null,
      controller.signal,
    ).then((res) => {
      if (controller.signal.aborted) return
      if (!res.ok || !res.data) {
        setErrorMsg(res.error ?? 'Unable to load scholarship comparison.')
        setFetchedKey(slugsKey)
        return
      }
      setErrorMsg('')
      setCompareData(res.data)
      setFetchedKey(slugsKey)
    })
    return () => controller.abort()
  }, [slugsKey, eligibilityKey, isAuthenticated, accessToken])

  useEffect(() => {
    if (language === 'en' || !compareData?.schemes?.length) return
    const controller = new AbortController()
    const texts = [
      ...compareData.schemes.flatMap((s) => [
        s.title,
        s.benefits_summary,
        s.academic_requirement_summary,
        s.income_limit_summary,
        ...s.criteria.map((c) => c.rule_label),
      ]),
      ...compareData.differences.flatMap((d) => [d.title, d.detail]),
    ].filter(Boolean)
    void translateWithCache(language, texts, 'scholarship-compare', controller.signal).then(
      (res) => {
        if (!controller.signal.aborted) {
          setTranslatedMap((prev) => ({ ...prev, ...res.map }))
        }
      },
    )
    return () => controller.abort()
  }, [language, compareData])

  const tr = (raw: string): string => (language === 'en' ? raw : (translatedMap[raw] ?? raw))

  const handleAddSlug = () => {
    if (!pickerSlug) return
    if (activeSlugs.includes(pickerSlug) || activeSlugs.length >= 3) return
    const next = [...activeSlugs, pickerSlug]
    if (!comparedSchemeSlugs.includes(pickerSlug)) {
      toggleCompareScheme(pickerSlug)
    }
    setSearchParams({ schemes: next.join(',') }, { replace: true })
    setPickerSlug('')
  }

  const handleRemoveSlug = (slug: string) => {
    const next = activeSlugs.filter((s) => s !== slug)
    if (comparedSchemeSlugs.includes(slug)) {
      toggleCompareScheme(slug)
    }
    if (next.length > 0) {
      setSearchParams({ schemes: next.join(',') }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  const handleClearAll = () => {
    clearComparedSchemes()
    setSearchParams({}, { replace: true })
  }

  const handleReplaceSlug = (oldSlug: string, newSlug: string) => {
    if (!newSlug || oldSlug === newSlug || activeSlugs.includes(newSlug)) return
    const next = activeSlugs.map((s) => (s === oldSlug ? newSlug : s))
    if (comparedSchemeSlugs.includes(oldSlug)) {
      toggleCompareScheme(oldSlug)
    }
    if (!comparedSchemeSlugs.includes(newSlug)) {
      toggleCompareScheme(newSlug)
    }
    setSearchParams({ schemes: next.join(',') }, { replace: true })
  }

  const availableToAdd = catalogSchemes.filter((s) => !activeSlugs.includes(s.slug))
  const comparedSchemes: ComparedSchemeItem[] = compareData?.schemes ?? []

  const sharedMandatoryDocNames = useMemo(() => {
    if (comparedSchemes.length < 2) return [] as string[]
    const docSets = comparedSchemes.map(
      (sch) =>
        new Set(
          sch.mandatory_documents_list.map((d) => d.document_name.trim().toLowerCase()),
        ),
    )
    const first = comparedSchemes[0].mandatory_documents_list
    return first
      .filter((doc) => docSets.every((set) => set.has(doc.document_name.trim().toLowerCase())))
      .map((doc) => doc.document_name)
  }, [comparedSchemes])

  return (
    <PageShell
      eyebrow={ih.compareEyebrow}
      title={ih.compareTitle}
      subtitle={ih.compareSubtitle}
      badge={`${activeSlugs.length}/3 Selected`}
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          {activeSlugs.length > 0 && (
            <>
              <button
                type="button"
                data-testid="compare-export-pdf-btn"
                onClick={() =>
                  setReportTarget({
                    kind: 'comparison',
                    schemeSlugs: activeSlugs,
                    schemeTitles: comparedSchemes.map((s) => s.title),
                    profileOverride: isAuthenticated ? undefined : eligibilityInput,
                  })
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.reportExport.triggerCompareBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-4 text-xs font-semibold text-[#0B1528] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
              >
                {ih.clearCompareBtn}
              </button>
            </>
          )}
          <MagneticButton to="/schemes" variant="secondary" className="h-10 text-xs">
            Explore Schemes
          </MagneticButton>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Scholarship Picker Controls (up to 3 slots) */}
        <EditorialCard surface="porcelain" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Columns3 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              <span className="text-xs font-bold text-[#0B1528]">
                Selected Schemes ({activeSlugs.length}/3)
              </span>
              {activeSlugs.map((slug) => {
                const matchTitle =
                  comparedSchemes.find((s) => s.slug === slug)?.title ||
                  catalogSchemes.find((s) => s.slug === slug)?.title ||
                  slug
                return (
                  <span
                    key={slug}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#047857]/35 bg-[#047857]/[0.07] px-3 py-1 text-xs font-semibold text-[#0B1528]"
                  >
                    <span className="max-w-[220px] truncate">{tr(matchTitle)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlug(slug)}
                      aria-label={`Remove ${matchTitle}`}
                      className="rounded-full p-0.5 text-[#0B1528]/70 hover:bg-[#0B1528]/10 hover:text-[#991B1B] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </span>
                )
              })}
            </div>

            {activeSlugs.length < 3 && (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="compare-scheme-picker" className="sr-only">
                  Add scholarship to comparison
                </label>
                <select
                  id="compare-scheme-picker"
                  value={pickerSlug}
                  onChange={(e) => setPickerSlug(e.target.value)}
                  className="h-10 max-w-xs rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3 text-xs font-medium text-[#0B1528] focus:border-[#047857] focus:outline-none"
                >
                  <option value="">Add scholarship ({3 - activeSlugs.length} slot left)...</option>
                  {availableToAdd.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!pickerSlug}
                  onClick={handleAddSlug}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            )}
          </div>
        </EditorialCard>

        {errorMsg && (
          <PhaseNotice tone="warning" title="Comparison Notice">
            {errorMsg}
          </PhaseNotice>
        )}

        {activeSlugs.length === 0 ? (
          <EmptyStatePanel
            title={ih.compareEmptyTitle}
            description={ih.compareEmptyBody}
            icon={<Columns3 className="h-5 w-5" aria-hidden="true" />}
            action={
              <>
                <MagneticButton to="/schemes" variant="primary" className="text-xs">
                  Browse Schemes
                </MagneticButton>
                <MagneticButton to="/dashboard" variant="secondary" className="text-xs">
                  Back to Dashboard
                </MagneticButton>
              </>
            }
          />
        ) : loading ? (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] py-16 text-sm font-medium text-[#0B1528]/75">
            <Loader2 className="h-5 w-5 animate-spin text-[#047857]" aria-hidden="true" />
            <span>Building side-by-side rule comparison...</span>
          </div>
        ) : compareData && !compareData.supabase_configured ? (
          <PhaseNotice tone="warning" title="Service Connection Required">
            Connect the scholarship API service to compare verified scholarships.
          </PhaseNotice>
        ) : comparedSchemes.length > 0 ? (
          <>
            {/* Meaningful Differences & Suitability Warnings */}
            {compareData && compareData.differences.length > 0 && (
              <section
                aria-label={ih.compareDifferencesTitle}
                className="space-y-3 rounded-2xl border border-[#0B1528]/14 bg-[#0B1528] p-5 text-[#F8FAFC]"
              >
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#34D399]">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                  <span>{ih.compareDifferencesTitle}</span>
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  {compareData.differences.map((diff, idx) => (
                    <div
                      key={`${diff.dimension}-${idx}`}
                      className={`rounded-xl border p-3.5 text-xs ${
                        diff.tone === 'warning'
                          ? 'border-[#F59E0B]/45 bg-[#F59E0B]/10'
                          : diff.tone === 'emerald'
                            ? 'border-[#34D399]/35 bg-[#047857]/25'
                            : 'border-[#F8FAFC]/15 bg-[#F8FAFC]/[0.05]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        {diff.tone === 'warning' && (
                          <AlertTriangle className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
                        )}
                        <span className="text-[11px] uppercase tracking-wider text-[#34D399]">
                          {diff.dimension}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold text-[#F8FAFC]">{tr(diff.title)}</p>
                      <p className="mt-1 leading-relaxed text-[#F8FAFC]/80">{tr(diff.detail)}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Desktop Side-by-Side Comparison Matrix */}
            <div className="hidden overflow-x-clip rounded-2xl border border-[#0B1528]/14 bg-[#F8FAFC] shadow-xs md:block">
              <table className="w-full table-fixed border-collapse text-left text-xs">
                <thead className="sticky top-0 z-20 shadow-xs">
                  <tr className="border-b border-[#0B1528]/12 bg-[#0B1528] text-[#F8FAFC]">
                    <th scope="col" className="w-48 bg-[#0B1528] p-4 text-[11px] font-bold uppercase tracking-wider text-[#34D399]">
                      Comparison Dimension
                    </th>
                    {comparedSchemes.map((sch) => {
                      const saved = savedSchemeSlugs.includes(sch.slug)
                      return (
                        <th key={sch.slug} scope="col" className="border-l border-[#F8FAFC]/12 bg-[#0B1528] p-4 align-top">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#34D399]">
                                {sch.region_label}
                              </span>
                              <Link
                                to={`/schemes/${sch.slug}`}
                                className="mt-1 block font-display text-sm font-bold text-[#F8FAFC] hover:text-[#34D399]"
                              >
                                {tr(sch.title)}
                              </Link>
                            </div>
                            <button
                              type="button"
                              onClick={() => void toggleSavedScheme(sch.slug, sch.scheme_id)}
                              aria-label={saved ? `Remove ${sch.title} bookmark` : `Bookmark ${sch.title}`}
                              className={`shrink-0 rounded-lg border p-1.5 cursor-pointer ${
                                saved
                                  ? 'border-[#34D399] bg-[#047857] text-[#F8FAFC]'
                                  : 'border-[#F8FAFC]/25 text-[#F8FAFC]/75 hover:border-[#34D399]'
                              }`}
                            >
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          {availableToAdd.length > 0 && (
                            <div className="mt-3">
                              <label htmlFor={`replace-${sch.slug}`} className="sr-only">
                                Replace {sch.title}
                              </label>
                              <select
                                id={`replace-${sch.slug}`}
                                value=""
                                onChange={(e) => handleReplaceSlug(sch.slug, e.target.value)}
                                className="w-full rounded-lg border border-[#F8FAFC]/20 bg-[#F8FAFC]/[0.08] px-2 py-1 text-[11px] font-medium text-[#F8FAFC] focus:border-[#34D399] focus:outline-none cursor-pointer"
                              >
                                <option value="" className="bg-[#0B1528] text-[#F8FAFC]">
                                  Swap scheme...
                                </option>
                                {availableToAdd.map((alt) => (
                                  <option
                                    key={alt.slug}
                                    value={alt.slug}
                                    className="bg-[#0B1528] text-[#F8FAFC]"
                                  >
                                    {alt.title}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0B1528]/10">
                  {/* 1. Personal Eligibility Result */}
                  <tr>
                    <th scope="row" className="bg-[#0B1528]/[0.025] p-4 font-bold text-[#0B1528] align-top">
                      {ih.dimEligibility}
                    </th>
                    {comparedSchemes.map((sch) => {
                      const pill = verdictPill(sch.verdict, {
                        eligible: ih.tabEligible,
                        needsInfo: ih.tabNeedsInfo,
                        notEligible: ih.tabNotEligible,
                      })
                      const PillIcon = pill.Icon
                      return (
                        <td key={sch.slug} className="border-l border-[#0B1528]/10 p-4 align-top space-y-2">
                          <StatusBadge tone={pill.tone}>
                            <PillIcon className="h-3 w-3" aria-hidden="true" />
                            <span>{pill.label}</span>
                          </StatusBadge>
                          <p className="text-[11px] font-semibold text-[#0B1528]/75 tabular-nums">
                            {sch.satisfied_count} {ih.rulesMetPrefix} · {sch.not_satisfied_count}{' '}
                            {ih.rulesUnmetPrefix} · {sch.missing_info_count} {ih.rulesMissingPrefix}
                          </p>
                          <p className="text-[11px] text-[#0B1528]/60 tabular-nums">
                            {ih.coverageLabel}: {sch.profile_coverage_percent}%
                          </p>
                        </td>
                      )
                    })}
                  </tr>

                  {/* 2. Verified Financial Benefits */}
                  <tr>
                    <th scope="row" className="bg-[#0B1528]/[0.025] p-4 font-bold text-[#0B1528] align-top">
                      {ih.dimBenefits}
                    </th>
                    {comparedSchemes.map((sch) => {
                      const aid = getCompareAidKind(sch.slug, sch.benefits_summary)
                      return (
                        <td key={sch.slug} className="border-l border-[#0B1528]/10 p-4 align-top space-y-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              aid.isLoan
                                ? 'border-[#0B1528]/25 bg-[#0B1528]/[0.06] text-[#0B1528]'
                                : 'border-[#047857]/30 bg-[#047857]/[0.08] text-[#047857]'
                            }`}
                          >
                            {aid.label}
                          </span>
                          <p className={`font-semibold ${aid.isLoan ? 'text-[#0B1528]' : 'text-[#047857]'}`}>
                            {tr(sch.benefits_summary)}
                          </p>
                        </td>
                      )
                    })}
                  </tr>

                  {/* 3. Applicable Region & Ministry */}
                  <tr>
                    <th scope="row" className="bg-[#0B1528]/[0.025] p-4 font-bold text-[#0B1528] align-top">
                      {ih.dimRegion}
                    </th>
                    {comparedSchemes.map((sch) => (
                      <td key={sch.slug} className="border-l border-[#0B1528]/10 p-4 align-top text-[#0B1528]/80">
                        <p className="font-semibold text-[#0B1528]">{sch.region_label}</p>
                        <p className="mt-1 text-[11px]">{sch.ministry_name}</p>
                      </td>
                    ))}
                  </tr>

                  {/* 4. Academic Requirements */}
                  <tr>
                    <th scope="row" className="bg-[#0B1528]/[0.025] p-4 font-bold text-[#0B1528] align-top">
                      {ih.dimAcademics}
                    </th>
                    {comparedSchemes.map((sch) => (
                      <td key={sch.slug} className="border-l border-[#0B1528]/10 p-4 align-top space-y-1.5 text-[#0B1528]/80">
                        {sch.academic_rules.length === 0 ? (
                          <span>{tr(sch.academic_requirement_summary)}</span>
                        ) : (
                          sch.academic_rules.map((r) => (
                            <p key={r.rule_key} className="text-[11px] leading-relaxed">
                              <strong className="text-[#0B1528]">{tr(r.rule_label)}:</strong> {r.expected}
                            </p>
                          ))
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 5. Income & Asset Conditions */}
                  <tr>
                    <th scope="row" className="bg-[#0B1528]/[0.025] p-4 font-bold text-[#0B1528] align-top">
                      {ih.dimIncome}
                    </th>
                    {comparedSchemes.map((sch) => (
                      <td key={sch.slug} className="border-l border-[#0B1528]/10 p-4 align-top space-y-1.5 text-[#0B1528]/80">
                        {sch.income_rules.length === 0 ? (
                          <span>{tr(sch.income_limit_summary)}</span>
                        ) : (
                          sch.income_rules.map((r) => (
                            <p key={r.rule_key} className="text-[11px] leading-relaxed">
                              <strong className="text-[#0B1528]">{tr(r.rule_label)}:</strong> {r.expected}
                            </p>
                          ))
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 6. Shared vs Unique Mandatory Documents */}
                  <tr>
                    <th scope="row" className="bg-[#0B1528]/[0.025] p-4 font-bold text-[#0B1528] align-top">
                      <span>{ih.dimDocuments}</span>
                      {sharedMandatoryDocNames.length > 0 && (
                        <p className="mt-1 text-[10px] font-semibold text-[#047857]">
                          {sharedMandatoryDocNames.length} shared across all selected
                        </p>
                      )}
                    </th>
                    {comparedSchemes.map((sch) => (
                      <td key={sch.slug} className="border-l border-[#0B1528]/10 p-4 align-top">
                        {sch.mandatory_documents_list.length === 0 ? (
                          <span className="text-[#0B1528]/65">See official guidelines</span>
                        ) : (
                          <ul className="space-y-1.5 text-[11px] text-[#0B1528]/80">
                            {sch.mandatory_documents_list.map((doc) => {
                              const isShared = sharedMandatoryDocNames.some(
                                (n) => n.toLowerCase() === doc.document_name.trim().toLowerCase(),
                              )
                              return (
                                <li key={doc.id} className="flex items-start justify-between gap-2">
                                  <span className="flex items-start gap-1.5">
                                    <span
                                      className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                                        isShared ? 'bg-[#047857]' : 'bg-[#0B1528]/45'
                                      }`}
                                    />
                                    <span>{doc.document_name}</span>
                                  </span>
                                  {comparedSchemes.length >= 2 && (
                                    <span
                                      className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                        isShared
                                          ? 'bg-[#047857]/12 text-[#047857]'
                                          : 'bg-[#0B1528]/8 text-[#0B1528]/70'
                                      }`}
                                    >
                                      {isShared ? 'Shared' : 'Unique'}
                                    </span>
                                  )}
                                </li>
                              )
                            })}
                          </ul>
                        )}
                      </td>
                    ))}
                  </tr>

                  {/* 7. Preparation Readiness */}
                  <tr>
                    <th scope="row" className="bg-[#0B1528]/[0.025] p-4 font-bold text-[#0B1528] align-top">
                      {ih.dimReadiness}
                    </th>
                    {comparedSchemes.map((sch) => (
                      <td key={sch.slug} className="border-l border-[#0B1528]/10 p-4 align-top space-y-1.5">
                        <p className="font-semibold text-[#0B1528] tabular-nums">
                          {sch.preparation.completed_documents}/{sch.preparation.total_documents} docs tracked ({sch.preparation.readiness_percent}%)
                        </p>
                        <Link
                          to={`/documents?scheme=${sch.slug}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857] hover:underline"
                        >
                          <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Check readiness</span>
                        </Link>
                      </td>
                    ))}
                  </tr>

                  {/* 8. Application Deadline */}
                  <tr>
                    <th scope="row" className="bg-[#0B1528]/[0.025] p-4 font-bold text-[#0B1528] align-top">
                      {ih.dimDeadline}
                    </th>
                    {comparedSchemes.map((sch) => {
                      const dl = formatCompareDeadline(sch.application_deadline)
                      return (
                        <td
                          key={sch.slug}
                          className={`border-l border-[#0B1528]/10 p-4 align-top font-medium ${
                            dl.isVerified ? 'text-[#0B1528]' : 'text-[#92400E]'
                          }`}
                        >
                          {dl.text}
                        </td>
                      )
                    })}
                  </tr>

                  {/* 9. Official Application Portal */}
                  <tr>
                    <th scope="row" className="bg-[#0B1528]/[0.025] p-4 font-bold text-[#0B1528] align-top">
                      {ih.dimOfficialLink}
                    </th>
                    {comparedSchemes.map((sch) => (
                      <td key={sch.slug} className="border-l border-[#0B1528]/10 p-4 align-top space-y-2">
                        <a
                          href={sch.official_page_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46]"
                        >
                          <span>{sch.official_source_name}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                        <div>
                          <Link
                            to={`/eligibility?scheme=${sch.slug}`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B1528]/75 hover:text-[#047857]"
                          >
                            <span>Evaluate rules individually</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Comparison Cards */}
            <div className="space-y-4 md:hidden">
              {comparedSchemes.map((sch) => {
                const pill = verdictPill(sch.verdict, {
                  eligible: ih.tabEligible,
                  needsInfo: ih.tabNeedsInfo,
                  notEligible: ih.tabNotEligible,
                })
                const PillIcon = pill.Icon
                const dl = formatCompareDeadline(sch.application_deadline)
                return (
                  <EditorialCard key={sch.slug} surface="porcelain" className="space-y-4">
                    <div className="space-y-2 border-b border-[#0B1528]/10 pb-3">
                      <StatusBadge tone={pill.tone}>
                        <PillIcon className="h-3 w-3" aria-hidden="true" />
                        <span>{pill.label}</span>
                      </StatusBadge>
                      <h2 className="font-display text-lg font-bold text-[#0B1528]">
                        {tr(sch.title)}
                      </h2>
                      <p className="text-xs font-semibold text-[#047857]">{tr(sch.benefits_summary)}</p>
                    </div>

                    <dl className="space-y-2.5 text-xs">
                      <div>
                        <dt className="font-bold text-[#0B1528]">{ih.dimEligibility}</dt>
                        <dd className="text-[#0B1528]/75 tabular-nums">
                          {sch.satisfied_count} {ih.rulesMetPrefix} · {sch.not_satisfied_count} {ih.rulesUnmetPrefix} · {sch.missing_info_count} {ih.rulesMissingPrefix} ({ih.coverageLabel}: {sch.profile_coverage_percent}%)
                        </dd>
                      </div>
                      <div>
                        <dt className="font-bold text-[#0B1528]">{ih.dimRegion}</dt>
                        <dd className="text-[#0B1528]/75">{sch.region_label} · {sch.ministry_name}</dd>
                      </div>
                      <div>
                        <dt className="font-bold text-[#0B1528]">{ih.dimIncome}</dt>
                        <dd className="text-[#0B1528]/75">{tr(sch.income_limit_summary)}</dd>
                      </div>
                      <div>
                        <dt className="font-bold text-[#0B1528]">{ih.dimAcademics}</dt>
                        <dd className="text-[#0B1528]/75">{tr(sch.academic_requirement_summary)}</dd>
                      </div>
                      <div>
                        <dt className="font-bold text-[#0B1528]">{ih.dimReadiness}</dt>
                        <dd className="text-[#0B1528]/75">
                          {sch.preparation.completed_documents}/{sch.preparation.total_documents} docs ({sch.preparation.readiness_percent}%)
                        </dd>
                      </div>
                      <div>
                        <dt className="font-bold text-[#0B1528]">{ih.dimDeadline}</dt>
                        <dd className={dl.isVerified ? 'text-[#0B1528]' : 'text-[#92400E]'}>{dl.text}</dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0B1528]/10 pt-3">
                      <Link
                        to={`/documents?scheme=${sch.slug}`}
                        className="text-xs font-semibold text-[#047857] hover:underline"
                      >
                        Prepare documents →
                      </Link>
                      <a
                        href={sch.official_page_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC]"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </EditorialCard>
                )
              })}
            </div>

            <p className="text-[11px] leading-relaxed text-[#0B1528]/65">
              {compareData?.disclaimer}
            </p>
          </>
        ) : null}
      </div>

      <ReportPreviewModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </PageShell>
  )
}
