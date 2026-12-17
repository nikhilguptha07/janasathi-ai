import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpDown,
  Bookmark,
  Calendar,
  CheckCircle2,
  Columns3,
  Compass,
  ExternalLink,
  HelpCircle,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import {
  extractDirectoryBenefitSource,
  formatConciseDirectoryBenefit,
  formatDirectorySummary,
  formatStudentDeadline,
} from '../components/schemes/schemeDisplay'
import { EditorialCard } from '../components/ui/EditorialCard'
import { EmptyStatePanel } from '../components/ui/EmptyStatePanel'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { OFFICIAL_GOVERNMENT_PORTALS } from '../data/officialSources'
import { useLanguage, useSession } from '../context/contextStore'
import { fetchVerifiedSchemes } from '../services/apiClient'
import {
  getCachedPublicSchemeList,
  setCachedPublicSchemeList,
} from '../services/publicSchemeCache'
import { translateWithCache } from '../services/translationCache'
import type { SchemeListApiResponse } from '../types'

type RegionFilter = 'all' | 'ap' | 'central'
type SupportFilter = 'all' | 'grant' | 'reimbursement' | 'loan'
type SortOption = 'default' | 'title_asc' | 'title_desc' | 'ap_first' | 'central_first'
type ApplicationStatusFilter = 'all' | 'open' | 'closed' | 'unconfirmed'

function parseRegionParam(raw: string | null): RegionFilter {
  if (raw === 'ap' || raw === 'central') return raw
  return 'all'
}

function parseSupportParam(raw: string | null): SupportFilter {
  if (raw === 'grant' || raw === 'reimbursement' || raw === 'loan') return raw
  return 'all'
}

function getAidTypeTag(slug: string, scholarshipType?: string | null, benefits?: string | null): string {
  const combined = `${slug} ${scholarshipType || ''} ${benefits || ''}`.toLowerCase()
  if (combined.includes('vidyalaxmi') || combined.includes('loan') || combined.includes('subvention')) {
    return 'Education Loan & Interest Subvention'
  }
  if (slug.includes('-rtf') || combined.includes('tuition fee reimbursement')) {
    return 'Fee Reimbursement'
  }
  return 'Direct Grant / Stipend'
}

const CATEGORY_FILTERS = [
  'All',
  'Education & Scholarships',
  'Women & Child Support',
  'Accessibility & Social Security',
] as const

const EDUCATION_STAGE_FILTERS = [
  { value: 'all', label: 'All Education Levels' },
  { value: 'school', label: 'School (Classes IX–XII)' },
  { value: 'iti_diploma', label: 'ITI / Polytechnic / Diploma' },
  { value: 'ug', label: 'Undergraduate / Engineering / Med' },
  { value: 'pg', label: 'Postgraduate (Master Degrees)' },
  { value: 'phd', label: 'Ph.D. / Doctoral Research' },
  { value: 'coaching', label: 'Competitive Exam Coaching' },
] as const

const SCHOLARSHIP_TYPE_FILTERS = [
  'All',
  'Fee & Maintenance Support',
  'Technical & Engineering',
  'Merit & Research Fellowship',
  'Inclusive & Disability Support',
  'Girl Child Support',
  'Competitive Coaching & Overseas',
  'Education Loan & Interest Subsidy',
] as const

const STUDENT_CATEGORY_FILTERS = [
  { value: 'all', label: 'All Student Categories' },
  { value: 'open_all', label: 'Open / All Categories (Merit-Means)' },
  { value: 'sc', label: 'SC (Scheduled Caste)' },
  { value: 'st', label: 'ST (Scheduled Tribe)' },
  { value: 'obc_bc_ebc_dnt', label: 'OBC / BC / EBC / Kapu / DNT' },
  { value: 'minority', label: 'Minority' },
  { value: 'girl_students', label: 'Girl Students' },
  { value: 'pwd', label: 'PwD (>=40% Disability)' },
  { value: 'orphan_ward', label: 'Orphan / COVID / Martyr Ward' },
] as const

export function SchemesPage() {
  const { language, t } = useLanguage()
  const {
    savedSchemeSlugs,
    comparedSchemeSlugs,
    toggleSavedScheme,
    toggleCompareScheme,
    latestEvaluation,
    personalizedMatches,
  } = useSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const [compareNotice, setCompareNotice] = useState('')
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [regionFilter, setRegionFilter] = useState<RegionFilter>(() =>
    parseRegionParam(searchParams.get('region')),
  )
  const [supportFilter, setSupportFilter] = useState<SupportFilter>(() =>
    parseSupportParam(searchParams.get('support')),
  )
  const [educationStage, setEducationStage] = useState<string>('all')
  const [scholarshipType, setScholarshipType] = useState<string>('All')
  const [studentCategory, setStudentCategory] = useState<string>('all')
  const [applicationStatus, setApplicationStatus] = useState<ApplicationStatusFilter>('all')
  const [sortOption, setSortOption] = useState<SortOption>('default')

  useEffect(() => {
    const urlRegion = searchParams.get('region')
    const urlSupport = searchParams.get('support')
    if (urlRegion !== null) {
      setRegionFilter(parseRegionParam(urlRegion))
    }
    if (urlSupport !== null) {
      setSupportFilter(parseSupportParam(urlSupport))
    }
  }, [searchParams])
  const [apiLoading, setApiLoading] = useState(true)
  const [apiMode, setApiMode] = useState<'connected' | 'offline'>('offline')
  const [apiResult, setApiResult] = useState<SchemeListApiResponse | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({})
  const [translationNotice, setTranslationNotice] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setApiLoading(true)
    setApiError(null)

    const params: {
      q?: string
      category?: string
      state?: string
      level?: string
      education_stage?: string
      scholarship_type?: string
      student_category?: string
      application_status?: 'open' | 'closed' | 'unconfirmed'
    } = {}
    if (query.trim()) params.q = query.trim()
    if (selectedCategory !== 'All') params.category = selectedCategory
    if (regionFilter === 'ap') {
      params.level = 'state'
      params.state = 'Andhra Pradesh'
    } else if (regionFilter === 'central') {
      params.level = 'central'
    }
    if (educationStage !== 'all') params.education_stage = educationStage
    if (scholarshipType !== 'All') params.scholarship_type = scholarshipType
    if (studentCategory !== 'all') params.student_category = studentCategory
    if (applicationStatus !== 'all') params.application_status = applicationStatus

    const cacheKey = JSON.stringify(params)
    const cached = getCachedPublicSchemeList(cacheKey)
    if (cached) {
      setApiResult(cached)
      setApiMode('connected')
      setApiLoading(false)
    } else {
      setApiLoading(true)
    }
    setApiError(null)

    void fetchVerifiedSchemes(params, controller.signal).then((res) => {
      if (controller.signal.aborted) return
      if (res.ok && res.data) {
        setCachedPublicSchemeList(cacheKey, res.data)
        setApiResult(res.data)
        setApiMode('connected')
      } else if (!cached) {
        setApiMode('offline')
        setApiError(res.error || 'Could not reach scheme API.')
      }
      setApiLoading(false)
    })

    return () => controller.abort()
  }, [query, selectedCategory, regionFilter, educationStage, scholarshipType, studentCategory, applicationStatus])

  const sortedSchemes = useMemo(() => {
    let items = [...(apiResult?.items ?? [])]
    if (supportFilter !== 'all') {
      items = items.filter((item) => {
        const tag = getAidTypeTag(item.slug, item.scholarship_type, item.benefits_summary)
        if (supportFilter === 'loan') return tag === 'Education Loan & Interest Subvention'
        if (supportFilter === 'reimbursement') return tag === 'Fee Reimbursement'
        return tag === 'Direct Grant / Stipend'
      })
    }
    switch (sortOption) {
      case 'title_asc':
        return items.sort((a, b) => a.title.localeCompare(b.title))
      case 'title_desc':
        return items.sort((a, b) => b.title.localeCompare(a.title))
      case 'ap_first':
        return items.sort((a, b) => Number(b.government_level === 'state') - Number(a.government_level === 'state'))
      case 'central_first':
        return items.sort((a, b) => Number(b.government_level === 'central') - Number(a.government_level === 'central'))
      default:
        return items
    }
  }, [apiResult, sortOption, supportFilter])

  useEffect(() => {
    if (language === 'en' || sortedSchemes.length === 0) {
      setTranslatedMap({})
      setTranslationNotice(null)
      return
    }
    const controller = new AbortController()
    const texts = sortedSchemes.flatMap((item) => [
      item.summary,
      extractDirectoryBenefitSource(item.benefits_summary),
    ])
    void translateWithCache(language, texts, 'scheme-explorer', controller.signal).then((res) => {
      if (controller.signal.aborted) return
      setTranslatedMap(res.map)
      setTranslationNotice(res.notice)
    })
    return () => controller.abort()
  }, [language, sortedSchemes])

  const tx = (raw: string) => translatedMap[raw] ?? raw

  const hasActiveFilters =
    Boolean(query.trim()) ||
    selectedCategory !== 'All' ||
    regionFilter !== 'all' ||
    supportFilter !== 'all' ||
    educationStage !== 'all' ||
    scholarshipType !== 'All' ||
    studentCategory !== 'all' ||
    applicationStatus !== 'all' ||
    sortOption !== 'default'

  const resetAllFilters = () => {
    setQuery('')
    setSelectedCategory('All')
    setRegionFilter('all')
    setSupportFilter('all')
    setEducationStage('all')
    setScholarshipType('All')
    setStudentCategory('all')
    setApplicationStatus('all')
    setSortOption('default')
    if (searchParams.toString()) {
      setSearchParams({})
    }
  }

  return (
    <PageShell
      eyebrow="Verified Scheme Explorer"
      title={t.schemesPage.title}
      subtitle={t.schemesPage.subtitle}
      badge={apiLoading ? 'Loading Registry...' : `${sortedSchemes.length} Verified Schemes`}
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          {comparedSchemeSlugs.length > 0 && (
            <MagneticButton to="/compare" variant="secondary" className="gap-2 text-xs">
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {t.intelligenceHub.compareSelectedBtn} ({comparedSchemeSlugs.length}/3)
              </span>
            </MagneticButton>
          )}
          <MagneticButton to="/eligibility" variant="primary" className="gap-2 text-xs">
            <span>{t.schemesPage.checkEligibilityCta}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </MagneticButton>
        </div>
      }
    >
      <div className="space-y-8">
        {apiError && apiMode === 'offline' && (
          <PhaseNotice tone="warning" title="Catalogue Connection Notice">
            {apiError} Ensure the local scholarship service is running to load verified records.
          </PhaseNotice>
        )}

        {translationNotice && (
          <PhaseNotice tone="info" title="Translation Notice">
            {translationNotice}
          </PhaseNotice>
        )}

        {compareNotice && (
          <PhaseNotice tone="info" title={t.intelligenceHub.compareSelectedBtn}>
            {compareNotice}
          </PhaseNotice>
        )}

        {/* Search, Region, Category & Sort Bar */}
        <section
          aria-label="Filter and sort scholarships"
          className="space-y-5 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0B1528]/50"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.schemesPage.searchPlaceholder}
                aria-label="Search schemes"
                className="h-12 w-full rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] pl-11 pr-11 text-sm text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-3 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#0B1528]/60 hover:bg-[#0B1528]/10 hover:text-[#0B1528] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <ArrowUpDown className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                <label htmlFor="scheme-sort" className="text-xs font-semibold text-[#0B1528]">
                  Sort:
                </label>
                <select
                  id="scheme-sort"
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value as SortOption)}
                  className="h-10 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
                >
                  <option value="default">Default Order</option>
                  <option value="title_asc">Title A–Z</option>
                  <option value="title_desc">Title Z–A</option>
                  <option value="ap_first">Andhra Pradesh First</option>
                  <option value="central_first">Central Government First</option>
                </select>
              </div>

              <span className="rounded-lg border border-[#0B1528]/12 bg-[#0B1528]/[0.04] px-3 py-2 text-xs font-semibold text-[#0B1528] tabular-nums">
                {apiLoading ? 'Loading...' : `${sortedSchemes.length} result${sortedSchemes.length === 1 ? '' : 's'}`}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-[#0B1528]/10 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1528]/70">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                {t.schemesPage.regionLabel}
              </span>
              {(
                [
                  { id: 'all', label: t.schemesPage.allRegions },
                  { id: 'ap', label: t.schemesPage.andhraPradesh },
                  { id: 'central', label: t.schemesPage.centralIndia },
                ] as const
              ).map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setRegionFilter(reg.id)}
                  className={`min-h-[34px] rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    regionFilter === reg.id
                      ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                      : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                  }`}
                >
                  {reg.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#0B1528]/70">
                {t.schemesPage.categoryLabel}
              </span>
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[34px] rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                      : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#0B1528]/10 pt-4">
            <span className="text-xs font-semibold text-[#0B1528]/70">Support Type:</span>
            {(
              [
                { id: 'all', label: 'All Aid Types' },
                { id: 'grant', label: 'Direct Grants' },
                { id: 'reimbursement', label: 'Fee Reimbursements' },
                { id: 'loan', label: 'Education Loan Support' },
              ] as const
            ).map((sup) => (
              <button
                key={sup.id}
                type="button"
                onClick={() => setSupportFilter(sup.id)}
                className={`min-h-[32px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  supportFilter === sup.id
                    ? sup.id === 'loan'
                      ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                      : 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                    : 'border-[#0B1528]/18 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                }`}
              >
                {sup.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 border-t border-[#0B1528]/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-education-stage" className="block text-[11px] font-semibold text-[#0B1528]/75">
                {t.schemesPage.educationLevelLabel}
              </label>
              <select
                id="filter-education-stage"
                data-testid="filter-education-stage"
                value={educationStage}
                onChange={(e) => setEducationStage(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3 text-xs font-medium text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
              >
                {EDUCATION_STAGE_FILTERS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value === 'all' ? t.schemesPage.allFilterOption : opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-scholarship-type" className="block text-[11px] font-semibold text-[#0B1528]/75">
                {t.schemesPage.scholarshipTypeLabel}
              </label>
              <select
                id="filter-scholarship-type"
                data-testid="filter-scholarship-type"
                value={scholarshipType}
                onChange={(e) => setScholarshipType(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3 text-xs font-medium text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
              >
                {SCHOLARSHIP_TYPE_FILTERS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'All' ? t.schemesPage.allFilterOption : opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-student-category" className="block text-[11px] font-semibold text-[#0B1528]/75">
                {t.schemesPage.studentCategoryLabel}
              </label>
              <select
                id="filter-student-category"
                data-testid="filter-student-category"
                value={studentCategory}
                onChange={(e) => setStudentCategory(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3 text-xs font-medium text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
              >
                {STUDENT_CATEGORY_FILTERS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value === 'all' ? t.schemesPage.allFilterOption : opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="filter-application-status" className="block text-[11px] font-semibold text-[#0B1528]/75">
                  {t.schemesPage.applicationStatusLabel}
                </label>
                {hasActiveFilters && (
                  <button
                    type="button"
                    data-testid="schemes-reset-filters-btn"
                    onClick={resetAllFilters}
                    className="text-[11px] font-semibold text-[#047857] hover:underline cursor-pointer"
                  >
                    {t.schemesPage.resetFilters}
                  </button>
                )}
              </div>
              <select
                id="filter-application-status"
                data-testid="filter-application-status"
                value={applicationStatus}
                onChange={(e) => setApplicationStatus(e.target.value as ApplicationStatusFilter)}
                className="mt-1 h-10 w-full rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3 text-xs font-medium text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
              >
                <option value="all">{t.schemesPage.allFilterOption}</option>
                <option value="open">{t.schemesPage.statusOpen}</option>
                <option value="closed">{t.schemesPage.statusClosed}</option>
                <option value="unconfirmed">{t.schemesPage.statusUnconfirmed}</option>
              </select>
            </div>
          </div>
        </section>

        {/* Responsive 3/2/1 Column Grid */}
        {apiLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading schemes">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-[#0B1528]/10 bg-[#0B1528]/[0.04] p-6"
              />
            ))}
          </div>
        ) : sortedSchemes.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sortedSchemes.map((scheme) => {
              const isSaved = savedSchemeSlugs.includes(scheme.slug)
              const cleanBenefitSource = extractDirectoryBenefitSource(scheme.benefits_summary)
              const benefitInfo = formatConciseDirectoryBenefit(
                tx(cleanBenefitSource),
                t.schemesPage.seeBenefitDetails,
              )
              const deadlineInfo = formatStudentDeadline(
                scheme.application_deadline,
                {
                  notConfirmed: t.schemesPage.deadlineNotConfirmed,
                  closed: t.schemesPage.deadlineClosed,
                },
                language,
              )
              // Show personal eligibility badge when matched or evaluated in current session
              const evalResult = (personalizedMatches ?? latestEvaluation)?.results.find(
                (r) => r.slug === scheme.slug,
              )
              const isCompared = comparedSchemeSlugs.includes(scheme.slug)

              return (
                <EditorialCard
                  key={scheme.id}
                  surface="porcelain"
                  className="group flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#047857] hover:shadow-md"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <StatusBadge tone="navy" className="whitespace-nowrap">
                          {scheme.state_or_ut || t.schemesPage.centralIssuerFallback}
                        </StatusBadge>
                        <StatusBadge tone="outline" className="whitespace-nowrap">
                          {scheme.scholarship_type || scheme.category}
                        </StatusBadge>
                        {evalResult && (
                          <StatusBadge
                            className="whitespace-nowrap"
                            tone={
                              evalResult.verdict === 'potentially_eligible'
                                ? 'emerald'
                                : evalResult.verdict === 'needs_more_info'
                                  ? 'dashed'
                                  : 'outline'
                            }
                          >
                            {evalResult.verdict === 'potentially_eligible' && (
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            )}
                            {evalResult.verdict === 'needs_more_info' && (
                              <HelpCircle className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>
                              {evalResult.verdict === 'potentially_eligible'
                                ? 'Potentially Eligible'
                                : evalResult.verdict === 'needs_more_info'
                                  ? 'More Info Needed'
                                  : 'Criteria Unmet'}
                            </span>
                          </StatusBadge>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-pressed={isCompared}
                          onClick={() => {
                            const out = toggleCompareScheme(scheme.slug)
                            setCompareNotice(out.limitReached ? t.intelligenceHub.compareLimitHint : '')
                          }}
                          aria-label={isCompared ? `Remove ${scheme.title} from comparison` : `Compare ${scheme.title}`}
                          className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-all duration-150 cursor-pointer ${
                            isCompared
                              ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                              : 'border-[#0B1528]/15 text-[#0B1528]/75 hover:border-[#047857] hover:text-[#047857]'
                          }`}
                        >
                          <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">
                            {isCompared ? t.intelligenceHub.inCompareBtn : t.intelligenceHub.addToCompareBtn}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={isSaved}
                          onClick={() => void toggleSavedScheme(scheme.slug, scheme.id)}
                          aria-label={isSaved ? `Remove ${scheme.title} from saved schemes` : `Save ${scheme.title}`}
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-150 active:scale-95 cursor-pointer ${
                            isSaved
                              ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                              : 'border-[#0B1528]/15 text-[#0B1528]/70 hover:border-[#047857] hover:text-[#047857]'
                          }`}
                        >
                          <Bookmark className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-[#0B1528]/65 break-words">
                        {scheme.ministry_name}
                      </p>
                      <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-[#0B1528] break-words sm:text-xl">
                        <Link to={`/schemes/${scheme.slug}`} className="hover:text-[#047857]">
                          {scheme.title}
                        </Link>
                      </h2>
                    </div>

                    <p className="text-sm leading-relaxed text-[#0B1528]/75">
                      {tx(formatDirectorySummary(scheme.summary))}
                    </p>

                    <div
                      className={`rounded-xl border p-4 ${
                        getAidTypeTag(scheme.slug, scheme.scholarship_type, scheme.benefits_summary) ===
                        'Education Loan & Interest Subvention'
                          ? 'border-[#0B1528]/20 bg-[#0B1528]/[0.04]'
                          : 'border-[#047857]/18 bg-[#047857]/[0.055]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#047857]">
                          {t.schemesPage.benefitsLabel}
                        </p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            getAidTypeTag(scheme.slug, scheme.scholarship_type, scheme.benefits_summary) ===
                            'Education Loan & Interest Subvention'
                              ? 'bg-[#0B1528] text-[#F8FAFC]'
                              : 'border border-[#0B1528]/15 bg-[#F8FAFC] text-[#0B1528]'
                          }`}
                        >
                          {getAidTypeTag(scheme.slug, scheme.scholarship_type, scheme.benefits_summary)}
                        </span>
                      </div>
                      <p className="mt-2 font-display text-base font-bold leading-snug text-[#0B1528] break-words">
                        {benefitInfo.text}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 space-y-3.5 border-t border-[#0B1528]/10 pt-4">
                    <div className="flex items-start justify-between gap-3 text-xs text-[#0B1528]/75">
                      <span className="inline-flex shrink-0 items-center gap-1.5 font-medium">
                        <Calendar className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                        <span>{t.schemesPage.studentDeadlineLabel}</span>
                      </span>
                      <span
                        title={scheme.application_deadline ?? deadlineInfo.text}
                        className={`text-right break-words ${
                          deadlineInfo.status === 'open'
                            ? 'font-semibold text-[#0B1528]'
                            : deadlineInfo.status === 'closed'
                              ? 'font-semibold text-[#991B1B]'
                              : 'font-medium text-[#92400E]'
                        }`}
                      >
                        {deadlineInfo.text}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <Link
                        to={`/schemes/${scheme.slug}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:bg-[#0B1528]"
                      >
                        <span>{t.schemesPage.viewDetails}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <a
                        href={scheme.official_page_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1528] hover:text-[#047857]"
                      >
                        <span>{t.schemesPage.officialPortal}</span>
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </EditorialCard>
              )
            })}
          </div>
        ) : (
          <EmptyStatePanel
            title="No matching verified schemes found"
            description="Try clearing your search terms or adjusting the region, aid type, and category filters."
            icon={<Compass className="h-5 w-5" aria-hidden="true" />}
            action={
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#059669] cursor-pointer"
              >
                {t.schemesPage.resetFilters}
              </button>
            }
          />
        )}

        {/* Compact Official Portals Reference */}
        <section aria-label="Verified government source directories" className="border-t border-[#0B1528]/10 pt-6">
          <p className="text-sm font-semibold text-[#0B1528]/70">
            Official Government Portals Referenced
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            {OFFICIAL_GOVERNMENT_PORTALS.map((portal) => (
              <a
                key={portal.id}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857]"
              >
                <span>{portal.name}</span>
                <ExternalLink className="h-3 w-3 text-[#047857]" aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  )
}
