import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Columns3,
  Download,
  ExternalLink,
  HelpCircle,
  Loader2,
  Scale,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { ExplainableEligibilityGraph } from '../eligibility/ExplainableEligibilityGraph'
import { PersonalIntelligenceObservatory } from './PersonalIntelligenceObservatory'
import { EditorialCard } from '../ui/EditorialCard'
import { PhaseNotice } from '../ui/PhaseNotice'
import { StatusBadge } from '../ui/StatusBadge'
import { ReportPreviewModal, type ReportExportTarget } from '../reports/ReportPreviewModal'
import { useLanguage, useMotionPreference, useSession } from '../../context/contextStore'
import { translateWithCache } from '../../services/translationCache'
import type { PersonalizedSchemeMatch, SchemeVerdict } from '../../types'

type IntelligenceTab = 'all' | SchemeVerdict

function formatDeadlineLabel(raw: string): { text: string; isVerified: boolean } {
  const trimmed = raw.trim()
  if (
    !trimmed ||
    /unknown|not confirmed|not published|varies|check official|check jnanabhumi/i.test(trimmed)
  ) {
    return { text: 'Not confirmed — check portal', isVerified: false }
  }
  return { text: trimmed, isVerified: true }
}

function getVerdictBadge(verdict: SchemeVerdict): {
  tone: 'emerald-soft' | 'dashed' | 'error'
  Icon: typeof CheckCircle2
} {
  if (verdict === 'potentially_eligible') {
    return { tone: 'emerald-soft', Icon: CheckCircle2 }
  }
  if (verdict === 'needs_more_info') {
    return { tone: 'dashed', Icon: HelpCircle }
  }
  return { tone: 'error', Icon: XCircle }
}

export function ScholarshipIntelligencePanel({
  loading,
  error,
  onFindScholarships,
  onRequestProfileEdit,
}: {
  loading: boolean
  error: string
  onFindScholarships: () => void
  onRequestProfileEdit: () => void
}) {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const {
    isAuthenticated,
    eligibilityInput,
    personalizedMatches,
    savedSchemeSlugs,
    comparedSchemeSlugs,
    toggleSavedScheme,
    toggleCompareScheme,
  } = useSession()

  const [selectedTab, setSelectedTab] = useState<IntelligenceTab>('all')
  const [inspectSlug, setInspectSlug] = useState<string | null>(null)
  const [compareLimitWarning, setCompareLimitWarning] = useState('')
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({})
  const [reportTarget, setReportTarget] = useState<ReportExportTarget | null>(null)

  const ih = t.intelligenceHub

  useEffect(() => {
    if (language === 'en' || !personalizedMatches?.results?.length) {
      return
    }
    const controller = new AbortController()
    const texts = personalizedMatches.results.flatMap((m) => [
      m.title,
      m.benefits_summary,
      m.next_action.title,
      m.next_action.description,
      ...m.criteria.flatMap((c) => [c.rule_label, c.explanation]),
    ])
    void translateWithCache(language, texts, 'intelligence-matches', controller.signal).then((res) => {
      if (!controller.signal.aborted) {
        setTranslatedMap((prev) => ({ ...prev, ...res.map }))
      }
    })
    return () => controller.abort()
  }, [language, personalizedMatches])

  const tr = (raw: string): string => (language === 'en' ? raw : (translatedMap[raw] ?? raw))

  const visibleSchemes: PersonalizedSchemeMatch[] = useMemo(() => {
    if (!personalizedMatches) return []
    if (selectedTab === 'potentially_eligible') return personalizedMatches.potentially_eligible
    if (selectedTab === 'needs_more_info') return personalizedMatches.needs_more_info
    if (selectedTab === 'not_eligible') return personalizedMatches.not_eligible
    return personalizedMatches.results
  }, [personalizedMatches, selectedTab])

  const inspectedScheme = useMemo(
    () =>
      inspectSlug
        ? personalizedMatches?.results.find((item) => item.slug === inspectSlug) ?? null
        : null,
    [inspectSlug, personalizedMatches],
  )

  const handleToggleCompare = (slug: string) => {
    const outcome = toggleCompareScheme(slug)
    if (outcome.limitReached) {
      setCompareLimitWarning(ih.compareLimitHint)
    } else {
      setCompareLimitWarning('')
    }
  }

  return (
    <section aria-label={ih.title} className="space-y-5">
      {/* Header & Primary Action */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6 shadow-[0_1px_2px_rgba(11,21,40,0.04)] lg:flex-row lg:items-center">
        <div className="max-w-2xl space-y-1.5">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#047857]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ih.eyebrow}</span>
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1528]">
            {ih.title}
          </h2>
          <p className="text-xs leading-relaxed text-[#0B1528]/70 sm:text-sm">{ih.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {comparedSchemeSlugs.length > 0 && (
            <Link
              to="/compare"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857]"
            >
              <Columns3 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
              <span>
                {ih.compareSelectedBtn} ({comparedSchemeSlugs.length}/3)
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={onFindScholarships}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {loading
                ? ih.matchingInProgress
                : personalizedMatches
                  ? ih.refreshMatchesBtn
                  : ih.findMyScholarshipsBtn}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <PhaseNotice tone="warning" title="Matching Service Notice">
          {error}
        </PhaseNotice>
      )}

      {compareLimitWarning && (
        <PhaseNotice tone="info" title={ih.compareSelectedBtn}>
          {compareLimitWarning}
        </PhaseNotice>
      )}

      {loading && !personalizedMatches ? (
        <div className="grid gap-4 md:grid-cols-2" aria-label="Loading personalized matches">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl border border-[#0B1528]/10 bg-[#0B1528]/[0.04]"
            />
          ))}
        </div>
      ) : !personalizedMatches || !personalizedMatches.supabase_configured || personalizedMatches.total_evaluated === 0 ? (
        <EditorialCard surface="porcelain" className="space-y-3 p-6">
          <div className="flex items-center gap-2 text-[#047857]">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#0B1528]">
              {personalizedMatches ? 'No published scheme rules available' : 'Run Personalized Matching'}
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-[#0B1528]/70">
            Click <strong>{ih.findMyScholarshipsBtn}</strong> above to evaluate all verified central and state scholarships against your profile rules transparently.
          </p>
        </EditorialCard>
      ) : (
        <>
          {/* Missing Profile Details Prompt (Strictly Non-Disqualified Schemes Only) */}
          {personalizedMatches.missing_profile_fields.length > 0 && (
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-dashed border-[#0B1528]/35 bg-[#F8FAFC] p-5 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
                  <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{ih.missingProfileTitle}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {personalizedMatches.missing_profile_fields.slice(0, 5).map((field) => (
                    <span
                      key={field.field_key}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B1528]/15 bg-[#0B1528]/[0.03] px-2.5 py-1 text-xs font-medium text-[#0B1528]"
                    >
                      <span>{field.label}</span>
                      <span className="text-[11px] font-bold text-[#047857]">
                        · {field.potentially_unlockable_count}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onRequestProfileEdit}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[#047857] bg-[#047857]/[0.08] px-4 py-2 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#047857] hover:text-[#F8FAFC] cursor-pointer"
              >
                <span>{ih.missingProfileAction}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Priority Deterministic Next Actions — Asymmetric Command Centre Spotlight */}
          {personalizedMatches.priority_next_actions.length > 0 && (() => {
            const leadAction = personalizedMatches.priority_next_actions[0]
            const secondaryActions = personalizedMatches.priority_next_actions.slice(1, 3)
            const renderActionCta = (act: (typeof personalizedMatches.priority_next_actions)[number]) => {
              if (act.external_url) {
                return (
                  <a
                    href={act.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399] hover:underline"
                  >
                    <span>{t.schemesPage.officialPortal}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )
              }
              if (act.target_route?.includes('#matching-profile')) {
                return (
                  <button
                    type="button"
                    onClick={onRequestProfileEdit}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399] hover:underline cursor-pointer"
                  >
                    <span>{ih.missingProfileAction}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )
              }
              if (act.target_route) {
                return (
                  <Link
                    to={act.target_route}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399] hover:underline"
                  >
                    <span>Open tool</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )
              }
              return null
            }

            return (
              <div className="rounded-2xl border border-[#0B1528]/14 bg-[#0B1528] p-5 text-[#F8FAFC] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#34D399]">
                    {ih.priorityActionsTitle}
                  </p>
                  <span className="text-[11px] font-medium text-[#F8FAFC]/65 tabular-nums">
                    Top {personalizedMatches.priority_next_actions.slice(0, 3).length} deterministic steps
                  </span>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-12">
                  {/* Lead Spotlight Action */}
                  <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#047857]/60 bg-[#047857]/15 p-5 lg:col-span-7">
                    <div>
                      <span className="inline-flex items-center rounded-full bg-[#047857] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F8FAFC]">
                        01 · Priority Next Action
                      </span>
                      <h3 className="mt-3 font-display text-base font-bold leading-snug text-[#F8FAFC] sm:text-lg">
                        {tr(leadAction.title)}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#F8FAFC]/82">
                        {tr(leadAction.description)}
                      </p>
                    </div>
                    <div className="border-t border-[#F8FAFC]/12 pt-3">{renderActionCta(leadAction)}</div>
                  </div>

                  {/* Secondary Queue */}
                  {secondaryActions.length > 0 && (
                    <div className="flex flex-col gap-3 lg:col-span-5">
                      {secondaryActions.map((act, qIdx) => (
                        <div
                          key={act.action_id}
                          className="flex flex-1 flex-col justify-between gap-2 rounded-xl border border-[#F8FAFC]/15 bg-[#F8FAFC]/[0.05] p-3.5"
                        >
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#F8FAFC]/55">
                              0{qIdx + 2} · Queued
                            </p>
                            <p className="mt-1 text-xs font-bold leading-snug text-[#F8FAFC]">
                              {tr(act.title)}
                            </p>
                            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#F8FAFC]/72">
                              {tr(act.description)}
                            </p>
                          </div>
                          <div>{renderActionCta(act)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })()}

          {/* Proportional Eligibility Distribution Bar (Real Counts) */}
          {personalizedMatches.total_evaluated > 0 && (() => {
            const total = personalizedMatches.total_evaluated
            const elPct = (personalizedMatches.potentially_eligible_count / total) * 100
            const infoPct = (personalizedMatches.needs_more_info_count / total) * 100
            const unmetPct = (personalizedMatches.not_eligible_count / total) * 100
            return (
              <div
                role="region"
                aria-label="Evaluated eligibility distribution"
                className="rounded-xl border border-[#0B1528]/12 bg-[#F8FAFC] px-4 py-3"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#0B1528]/80">
                  <span>Eligibility Distribution across {total} Evaluated Schemes</span>
                  <span className="tabular-nums text-[#0B1528]">
                    {personalizedMatches.potentially_eligible_count} eligible ·{' '}
                    {personalizedMatches.needs_more_info_count} info needed ·{' '}
                    {personalizedMatches.not_eligible_count} criteria unmet
                  </span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#0B1528]/10">
                  {elPct > 0 && (
                    <div
                      className="h-full bg-[#047857] transition-all duration-300"
                      style={{ width: `${elPct}%` }}
                      title={`${personalizedMatches.potentially_eligible_count} Potentially Eligible`}
                    />
                  )}
                  {infoPct > 0 && (
                    <div
                      className="h-full bg-[#0B1528]/35 transition-all duration-300"
                      style={{ width: `${infoPct}%` }}
                      title={`${personalizedMatches.needs_more_info_count} Additional Info Required`}
                    />
                  )}
                  {unmetPct > 0 && (
                    <div
                      className="h-full bg-[#0B1528] transition-all duration-300"
                      style={{ width: `${unmetPct}%` }}
                      title={`${personalizedMatches.not_eligible_count} Mandatory Conditions Not Met`}
                    />
                  )}
                </div>
              </div>
            )
          })()}

          {/* Signature Experience II — Personal Intelligence Observatory */}
          <PersonalIntelligenceObservatory
            matches={personalizedMatches}
            translateText={tr}
            comparedSlugs={comparedSchemeSlugs}
            inspectedSlug={inspectSlug}
            onToggleCompare={handleToggleCompare}
            onInspectGraph={(slug) => setInspectSlug((prev) => (prev === slug ? null : slug))}
            onExportReport={(scheme) =>
              setReportTarget({
                kind: 'scholarship',
                schemeSlug: scheme.slug,
                schemeTitle: scheme.title,
                profileOverride: isAuthenticated ? undefined : eligibilityInput,
              })
            }
          />

          {/* 3-Group Classification Tabs + All Evaluated */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Scholarship match classifications">
              {(
                [
                  { id: 'all', label: ih.tabAll, count: personalizedMatches.total_evaluated },
                  {
                    id: 'potentially_eligible',
                    label: ih.tabEligible,
                    count: personalizedMatches.potentially_eligible_count,
                  },
                  {
                    id: 'needs_more_info',
                    label: ih.tabNeedsInfo,
                    count: personalizedMatches.needs_more_info_count,
                  },
                  {
                    id: 'not_eligible',
                    label: ih.tabNotEligible,
                    count: personalizedMatches.not_eligible_count,
                  },
                ] as const
              ).map((tab) => {
                const active = selectedTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedTab(tab.id)}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                        : 'border-[#0B1528]/18 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                        active ? 'bg-[#F8FAFC]/20 text-[#F8FAFC]' : 'bg-[#0B1528]/10 text-[#0B1528]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                )
              })}
            </div>

            <Link
              to="/eligibility"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] hover:underline"
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Full Rule Wizard</span>
            </Link>
          </div>

          {/* Transparent Coverage vs Eligibility Distinction Note */}
          <p className="text-[11px] leading-relaxed text-[#0B1528]/65">
            {ih.coverageHint} {personalizedMatches.disclaimer}
          </p>

          {/* Inline Explainable Decision Graph Drawer for Selected Scheme */}
          {inspectedScheme && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                  Decision Architecture · {tr(inspectedScheme.title)}
                </p>
                <button
                  type="button"
                  onClick={() => setInspectSlug(null)}
                  className="text-xs font-semibold text-[#0B1528]/70 hover:text-[#0B1528] underline cursor-pointer"
                >
                  {ih.hideGraphBtn}
                </button>
              </div>
              <ExplainableEligibilityGraph scheme={inspectedScheme} translateText={tr} />
            </div>
          )}

          {/* Evaluated Scholarship Cards */}
          {visibleSchemes.length === 0 ? (
            <EditorialCard surface="porcelain" className="py-10 text-center text-sm text-[#0B1528]/70">
              {ih.emptyGroupNotice}
            </EditorialCard>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {visibleSchemes.map((item, idx) => {
                const badge = getVerdictBadge(item.verdict)
                const VerdictIcon = badge.Icon
                const isSaved = savedSchemeSlugs.includes(item.slug)
                const isCompared = comparedSchemeSlugs.includes(item.slug)
                const deadline = formatDeadlineLabel(item.application_deadline)
                const verdictText =
                  item.verdict === 'potentially_eligible'
                    ? ih.tabEligible
                    : item.verdict === 'needs_more_info'
                      ? ih.tabNeedsInfo
                      : ih.tabNotEligible

                return (
                  <motion.div
                    key={item.slug}
                    className="min-w-0"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.28,
                      delay: prefersReducedMotion ? 0 : Math.min(idx * 0.04, 0.24),
                      ease: 'easeOut',
                    }}
                  >
                    <EditorialCard
                      surface="porcelain"
                      className={`flex h-full min-w-0 flex-col justify-between space-y-4 ${
                        item.verdict === 'potentially_eligible' ? 'border-l-4 border-l-[#047857]' : ''
                      }`}
                    >
                      <div className="min-w-0 space-y-3.5">
                        {/* Top Status & Compare / Bookmark Bar */}
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <StatusBadge tone={badge.tone} className="whitespace-nowrap">
                              <VerdictIcon className="h-3 w-3" aria-hidden="true" />
                              <span>{verdictText}</span>
                            </StatusBadge>
                            <StatusBadge tone="navy" className="whitespace-nowrap">
                              {item.region_label}
                            </StatusBadge>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              aria-pressed={isCompared}
                              onClick={() => handleToggleCompare(item.slug)}
                              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                                isCompared
                                  ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                                  : 'border-[#0B1528]/18 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                              }`}
                            >
                              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{isCompared ? ih.inCompareBtn : ih.addToCompareBtn}</span>
                            </button>

                            <button
                              type="button"
                              aria-pressed={isSaved}
                              onClick={() => void toggleSavedScheme(item.slug, item.scheme_id)}
                              aria-label={isSaved ? `Remove ${item.title} bookmark` : `Bookmark ${item.title}`}
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                                isSaved
                                  ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                                  : 'border-[#0B1528]/18 bg-[#F8FAFC] text-[#0B1528]/70 hover:border-[#047857]'
                              }`}
                            >
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {/* Title + Source */}
                        <div>
                          <p className="text-[11px] font-semibold text-[#0B1528]/60">{item.ministry_name}</p>
                          <h3 className="mt-1 font-display text-lg font-bold leading-snug text-[#0B1528]">
                            <Link to={`/schemes/${item.slug}`} className="hover:text-[#047857]">
                              {tr(item.title)}
                            </Link>
                          </h3>
                        </div>

                        {/* Verified Financial Benefits */}
                        <div className="rounded-xl border border-[#047857]/18 bg-[#047857]/[0.05] px-3.5 py-2.5">
                          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                            {t.schemesPage.benefitsLabel}
                          </span>
                          <p className="mt-0.5 text-xs font-semibold leading-relaxed text-[#0B1528]">
                            {tr(item.benefits_summary)}
                          </p>
                        </div>

                        {/* Explainable Counts + Profile Coverage Meter (Explicitly Not Eligibility Score) */}
                        <div className="space-y-1.5 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-2 font-semibold tabular-nums">
                              <span className="text-[#047857]">
                                {item.satisfied_count} {ih.rulesMetPrefix}
                              </span>
                              <span className="text-[#0B1528]/35">·</span>
                              <span className={item.not_satisfied_count > 0 ? 'text-[#991B1B]' : 'text-[#0B1528]/60'}>
                                {item.not_satisfied_count} {ih.rulesUnmetPrefix}
                              </span>
                              <span className="text-[#0B1528]/35">·</span>
                              <span className={item.missing_info_count > 0 ? 'text-[#92400E]' : 'text-[#0B1528]/60'}>
                                {item.missing_info_count} {ih.rulesMissingPrefix}
                              </span>
                            </div>
                            <span
                              title={ih.coverageHint}
                              className="text-[11px] font-bold text-[#0B1528]/75 tabular-nums"
                            >
                              {ih.coverageLabel}: {item.profile_coverage_percent}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1528]/12">
                            <div
                              className="h-full rounded-full bg-[#047857] transition-all duration-300"
                              style={{ width: `${item.profile_coverage_percent}%` }}
                            />
                          </div>
                        </div>

                        {/* Expandable Satisfied / Unmet / Missing Criteria Details */}
                        <details className="group rounded-xl border border-[#0B1528]/12 bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
                          <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[#0B1528]">
                            <span>
                              {ih.ruleBreakdownSummary} ({item.total_rules_count})
                            </span>
                            <ChevronDown className="h-4 w-4 text-[#047857] transition-transform group-open:rotate-180" />
                          </summary>
                          <div className="mt-3 space-y-2 border-t border-[#0B1528]/10 pt-2.5">
                            {item.criteria.map((rule) => (
                              <div
                                key={rule.rule_key}
                                className="flex items-start gap-2 rounded-lg bg-[#0B1528]/[0.02] px-2.5 py-2"
                              >
                                {rule.status === 'satisfied' ? (
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                                ) : rule.status === 'not_satisfied' ? (
                                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#991B1B]" aria-hidden="true" />
                                ) : (
                                  <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#92400E]" aria-hidden="true" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="font-semibold text-[#0B1528]">{tr(rule.rule_label)}</p>
                                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#0B1528]/75">
                                    {tr(rule.explanation)}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </details>
                      </div>

                      {/* Deterministic Next Action + Graph & Source Links */}
                      <div className="space-y-3 border-t border-[#0B1528]/10 pt-3.5">
                        <div className="rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.025] px-3.5 py-2.5 text-xs">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                            {ih.nextActionHeading}
                          </span>
                          <p className="mt-0.5 font-semibold text-[#0B1528]">
                            {tr(item.next_action.title)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setInspectSlug((prev) => (prev === item.slug ? null : item.slug))
                              }
                              className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline cursor-pointer"
                            >
                              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{inspectSlug === item.slug ? ih.hideGraphBtn : ih.inspectGraphBtn}</span>
                            </button>

                            <Link
                              to={`/journey?scheme=${encodeURIComponent(item.slug)}`}
                              className="inline-flex items-center gap-1 font-semibold text-[#0B1528] hover:text-[#047857] hover:underline"
                            >
                              <span>{t.prepWorkspace.openPrepBtn}</span>
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </Link>

                            <button
                              type="button"
                              onClick={() =>
                                setReportTarget({
                                  kind: 'scholarship',
                                  schemeSlug: item.slug,
                                  schemeTitle: item.title,
                                  profileOverride: isAuthenticated ? undefined : eligibilityInput,
                                })
                              }
                              className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline cursor-pointer"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              <span>{t.reportExport.triggerSingleBtn}</span>
                            </button>

                            <a
                              href={item.official_page_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#0B1528] hover:text-[#047857]"
                            >
                              <span>{item.official_source_name}</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>

                          <span
                            className={`text-[11px] font-medium ${
                              deadline.isVerified ? 'text-[#0B1528]/75' : 'text-[#92400E]'
                            }`}
                          >
                            {deadline.text}
                          </span>
                        </div>
                      </div>
                    </EditorialCard>
                  </motion.div>
                )
              })}
            </div>
          )}
        </>
      )}

      <ReportPreviewModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </section>
  )
}
