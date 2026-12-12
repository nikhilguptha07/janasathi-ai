import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ChevronDown,
  Database,
  Search,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { SCHEME_CATEGORY_BLUEPRINTS } from '../data/officialSources'
import { useLanguage, useSession } from '../context/contextStore'
import { fetchVerifiedSchemes } from '../services/apiClient'
import { translateWithCache } from '../services/translationCache'
import type { SchemeListApiResponse } from '../types'

type RegionFilter = 'all' | 'ap' | 'central'

const CATEGORY_FILTERS = [
  'All',
  'Education & Scholarships',
  'Women & Child Support',
  'Accessibility & Social Security',
] as const

export function SchemesPage() {
  const { language, t } = useLanguage()
  const { savedSchemeSlugs, toggleSavedScheme } = useSession()
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all')
  const [apiLoading, setApiLoading] = useState(true)
  const [apiMode, setApiMode] = useState<'connected' | 'offline'>('offline')
  const [apiResult, setApiResult] = useState<SchemeListApiResponse | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({})
  const [translationNotice, setTranslationNotice] = useState<string | null>(null)
  const [showDirectories, setShowDirectories] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setApiLoading(true)
      const params: { q?: string; category?: string; level?: string; state?: string } = {
        q: query,
        category: selectedCategory,
      }
      if (regionFilter === 'ap') {
        params.level = 'state'
        params.state = 'Andhra Pradesh'
      } else if (regionFilter === 'central') {
        params.level = 'central'
      }

      const res = await fetchVerifiedSchemes(params, controller.signal)
      if (controller.signal.aborted) return
      if (res.ok && res.data) {
        setApiResult(res.data)
        setApiMode('connected')
        setApiError(null)
      } else {
        setApiResult(null)
        setApiMode(res.mode === 'connected' ? 'connected' : 'offline')
        setApiError(res.error ?? 'FastAPI server unreachable.')
      }
      setApiLoading(false)
    }, 180)

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query, selectedCategory, regionFilter])

  const filteredBlueprints = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SCHEME_CATEGORY_BLUEPRINTS.filter((cat) => {
      const matchesQuery =
        !q ||
        cat.title.toLowerCase().includes(q) ||
        cat.summary.toLowerCase().includes(q) ||
        cat.ministryScope.toLowerCase().includes(q)

      const matchesCategory =
        selectedCategory === 'All' ||
        cat.title.toLowerCase().includes(selectedCategory.split(' ')[0].toLowerCase())

      return matchesQuery && matchesCategory
    })
  }, [query, selectedCategory])

  const verifiedDbSchemes = apiResult?.items ?? []

  useEffect(() => {
    if (language === 'en' || !apiResult?.items?.length) return
    const controller = new AbortController()
    const texts = apiResult.items.flatMap((s) => [
      s.title,
      s.summary,
      s.benefits_summary,
      s.application_deadline,
    ])
    void translateWithCache(language, texts, 'scheme-explorer', controller.signal).then((res) => {
      if (!controller.signal.aborted) {
        setTranslatedMap((prev) => ({ ...prev, ...res.map }))
        setTranslationNotice(res.notice)
      }
    })
    return () => controller.abort()
  }, [apiResult, language])

  const tr = (text: string): string => (language === 'en' ? text : (translatedMap[text] ?? text))

  const badgeText = apiLoading
    ? 'Querying Registry...'
    : apiMode === 'connected' && apiResult?.supabase_configured
      ? `Live Supabase (${verifiedDbSchemes.length} verified)`
      : apiMode === 'connected'
        ? 'FastAPI Online (Supabase Env Pending)'
        : 'Offline · Official Directory Reference'

  return (
    <PageShell
      surface="cream"
      eyebrow={t.schemesPage.eyebrow}
      title={t.schemesPage.title}
      subtitle={t.schemesPage.subtitle}
      badge={badgeText}
    >
      <div className="space-y-8">
        <PhaseNotice
          surface="cream"
          title="Official Registry Transparency"
          description={
            apiError
              ? `${apiError} Showing verified Government of India portal domain references below.`
              : language !== 'en' && translationNotice
                ? `${apiResult?.message ?? ''} (${translationNotice})`
                : apiResult?.message ?? 'Querying verified scheme records...'
          }
        />

        {/* Editorial Search & Segmented Filter Bar */}
        <div className="space-y-5 rounded-2xl border border-[#A52E36]/25 bg-[#FFB29D]/14 p-5 sm:p-6">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A52E36]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.schemesPage.searchPlaceholder}
              aria-label="Search verified schemes"
              className="w-full rounded-xl border border-[#A52E36]/30 bg-[#FFE5DE] py-3 pl-11 pr-4 text-sm text-[#351016] placeholder:text-[#351016]/45 focus:border-[#351016] focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-[#A52E36]/15 pt-4 lg:flex-row lg:items-center">
            {/* Regional Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#A52E36]">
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
                  className={`rounded-full border px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    regionFilter === reg.id
                      ? 'border-[#351016] bg-[#351016] text-[#FFE5DE]'
                      : 'border-[#A52E36]/30 bg-[#FFE5DE] text-[#351016] hover:border-[#351016]'
                  }`}
                >
                  {reg.label}
                </button>
              ))}
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#A52E36]">
                {t.schemesPage.categoryLabel}
              </span>
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'border-[#A52E36] bg-[#A52E36] text-[#FFE5DE]'
                      : 'border-[#A52E36]/30 bg-[#FFE5DE] text-[#351016]/85 hover:border-[#351016]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Supabase Verified Scheme Catalogue */}
        {apiLoading && verifiedDbSchemes.length === 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-2xl border border-[#A52E36]/20 bg-[#FFB29D]/15"
              />
            ))}
          </div>
        ) : verifiedDbSchemes.length > 0 ? (
          <section aria-label="Verified Database Schemes" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A52E36]/20 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#A52E36]">
                <Database className="h-4 w-4" aria-hidden="true" />
                <span>
                  {t.schemesPage.verifiedHeading} ({verifiedDbSchemes.length})
                </span>
              </div>
              <Link
                to="/eligibility"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#351016] hover:text-[#A52E36]"
              >
                <span>{t.schemesPage.checkEligibilityCta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {verifiedDbSchemes.map((scheme) => {
                const isSaved = savedSchemeSlugs.includes(scheme.slug)
                return (
                  <EditorialCard
                    key={scheme.id}
                    surface="cream"
                    className="group flex flex-col justify-between space-y-5 hover:border-[#351016]"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <StatusBadge
                          tone={scheme.government_level === 'state' ? 'crimson' : 'coral'}
                        >
                          {scheme.government_level === 'state' && scheme.state_or_ut
                            ? scheme.state_or_ut
                            : 'Central Government'}
                        </StatusBadge>
                        <button
                          type="button"
                          onClick={() => void toggleSavedScheme(scheme.slug, scheme.id)}
                          aria-label={
                            isSaved
                              ? `Remove ${scheme.title} bookmark`
                              : `Bookmark ${scheme.title}`
                          }
                          className="rounded-full border border-[#A52E36]/30 p-2 text-[#A52E36] transition-colors hover:border-[#351016] hover:text-[#351016] cursor-pointer"
                        >
                          {isSaved ? (
                            <BookmarkCheck className="h-4 w-4 text-[#E25454]" />
                          ) : (
                            <Bookmark className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      <div>
                        <h2 className="font-display text-xl font-extrabold leading-snug text-[#351016]">
                          {tr(scheme.title)}
                        </h2>
                        <p className="mt-1 text-xs font-semibold text-[#A52E36]">
                          {scheme.ministry_name}
                        </p>
                      </div>

                      {/* Strong Benefit Typography Highlight */}
                      <div className="border-l-2 border-[#A52E36] bg-[#FFB29D]/22 px-3.5 py-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#A52E36]">
                          {t.schemesPage.benefitsLabel}
                        </p>
                        <p className="mt-0.5 font-display text-sm font-bold leading-snug text-[#351016]">
                          {tr(scheme.benefits_summary)}
                        </p>
                      </div>

                      <p className="text-sm leading-relaxed text-[#351016]/80">
                        {tr(scheme.summary)}
                      </p>

                      <p className="flex items-start gap-1.5 text-xs text-[#351016]/75">
                        <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A52E36]" />
                        <span>
                          <strong className="text-[#351016]">{t.schemesPage.deadlineLabel} </strong>
                          {tr(scheme.application_deadline)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#A52E36]/20 pt-4">
                      <Link
                        to={`/schemes/${scheme.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#351016] hover:text-[#A52E36]"
                      >
                        <span>{t.schemesPage.viewDetails}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                      <a
                        href={scheme.official_page_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#A52E36] hover:text-[#351016]"
                      >
                        <span>{t.schemesPage.officialPortal}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </EditorialCard>
                )
              })}
            </div>
          </section>
        ) : (
          !apiLoading &&
          apiMode === 'connected' &&
          apiResult?.supabase_configured && (
            <EditorialCard surface="cream" className="text-center">
              <p className="font-display text-lg font-bold text-[#351016]">
                No verified database schemes match your active filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setSelectedCategory('All')
                  setRegionFilter('all')
                }}
                className="mt-4 rounded-full bg-[#351016] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FFE5DE] hover:bg-[#A52E36] cursor-pointer"
              >
                {t.schemesPage.resetFilters}
              </button>
            </EditorialCard>
          )
        )}

        {/* Portal Reference Directories (Auto-expanded if offline, discreet toggle when live DB active) */}
        <section aria-label="Official Government Domain References" className="space-y-4 border-t border-[#A52E36]/20 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#A52E36]">
              Official Government Portal Directories
            </h2>
            {verifiedDbSchemes.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDirectories((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#351016] hover:text-[#A52E36] cursor-pointer"
              >
                <span>{showDirectories ? 'Hide Portal Domains' : 'Show General Portal Directories'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${showDirectories ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </div>

          {(verifiedDbSchemes.length === 0 || showDirectories) && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredBlueprints.map((category) => {
                const isSaved = savedSchemeSlugs.includes(category.slug)
                return (
                  <EditorialCard
                    key={category.slug}
                    surface="peach"
                    className="flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <StatusBadge tone="crimson">{category.officialPortalName}</StatusBadge>
                        <button
                          type="button"
                          onClick={() => void toggleSavedScheme(category.slug)}
                          aria-label={
                            isSaved
                              ? `Remove ${category.title} bookmark`
                              : `Bookmark ${category.title}`
                          }
                          className="rounded-full border border-[#A52E36]/35 p-2 text-[#A52E36] hover:border-[#351016] hover:text-[#351016] cursor-pointer"
                        >
                          {isSaved ? (
                            <BookmarkCheck className="h-4 w-4 text-[#E25454]" />
                          ) : (
                            <Bookmark className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      <div>
                        <h3 className="font-display text-lg font-bold text-[#351016]">
                          {category.title}
                        </h3>
                        <p className="text-xs font-semibold text-[#A52E36]">{category.ministryScope}</p>
                      </div>

                      <p className="text-xs leading-relaxed text-[#351016]/85">{category.summary}</p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#A52E36]/20 pt-3 text-xs">
                      <Link
                        to={`/schemes/${category.slug}`}
                        className="font-bold text-[#351016] hover:text-[#A52E36]"
                      >
                        Overview →
                      </Link>
                      <a
                        href={category.officialPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#A52E36] hover:text-[#351016]"
                      >
                        <span>Visit Portal</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </EditorialCard>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </PageShell>
  )
}
