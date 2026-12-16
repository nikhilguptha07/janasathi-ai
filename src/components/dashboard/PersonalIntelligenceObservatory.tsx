import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  CheckCircle2,
  Columns3,
  Download,
  ExternalLink,
  HelpCircle,
  LayoutList,
  Network,
  Scale,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { useMotionPreference } from '../../context/contextStore'
import type { PersonalizedMatchResponse, PersonalizedSchemeMatch } from '../../types'
import { StatusBadge } from '../ui/StatusBadge'

function getAidKindBadge(slug: string, benefits: string): { label: string; isLoan: boolean } {
  const combined = `${slug} ${benefits}`.toLowerCase()
  if (combined.includes('vidyalaxmi') || combined.includes('loan') || combined.includes('subvention')) {
    return { label: 'Education Loan & Subvention', isLoan: true }
  }
  if (slug.includes('-rtf') || combined.includes('tuition fee reimbursement')) {
    return { label: 'Fee Reimbursement', isLoan: false }
  }
  return { label: 'Direct Grant / Stipend', isLoan: false }
}

interface ObservatoryProps {
  matches: PersonalizedMatchResponse
  translateText: (raw: string) => string
  comparedSlugs: string[]
  inspectedSlug: string | null
  onToggleCompare: (slug: string) => void
  onInspectGraph: (slug: string) => void
  onExportReport: (scheme: PersonalizedSchemeMatch) => void
}

/**
 * Signature Experience II — Personal Intelligence Observatory
 * Connects the citizen's synced profile attributes to live deterministic match groups
 * (Potentially Eligible, Info Needed, Criteria Unmet) with a full keyboard-accessible List Mode.
 */
export function PersonalIntelligenceObservatory({
  matches,
  translateText,
  comparedSlugs,
  inspectedSlug,
  onToggleCompare,
  onInspectGraph,
  onExportReport,
}: ObservatoryProps) {
  const { prefersReducedMotion } = useMotionPreference()
  const [viewMode, setViewMode] = useState<'observatory' | 'list'>('observatory')

  // Curate up to 3 representative nodes per group (max 9 clear focal nodes on the map)
  const lanes = useMemo(
    () => [
      {
        id: 'potentially_eligible' as const,
        label: 'Potentially Eligible',
        totalCount: matches.potentially_eligible.length,
        items: matches.potentially_eligible.slice(0, 3),
        accentStroke: '#047857',
      },
      {
        id: 'needs_more_info' as const,
        label: 'Additional Info Required',
        totalCount: matches.needs_more_info.length,
        items: matches.needs_more_info.slice(0, 3),
        accentStroke: '#B45309',
      },
      {
        id: 'not_eligible' as const,
        label: 'Conditions Not Met',
        totalCount: matches.not_eligible.length,
        items: matches.not_eligible.slice(0, 3),
        accentStroke: '#475569',
      },
    ],
    [matches],
  )

  const defaultSelected =
    matches.potentially_eligible[0]?.slug ??
    matches.needs_more_info[0]?.slug ??
    matches.results[0]?.slug ??
    ''
  const [pickedSlug, setPickedSlug] = useState<string>('')
  const selectedScheme =
    matches.results.find((r) => r.slug === (pickedSlug || defaultSelected)) ??
    matches.results[0] ??
    null

  const curatedNodesCount = lanes.reduce((sum, l) => sum + l.items.length, 0)
  const p = matches.effective_profile
  const profileTags = [
    p.state_or_ut || 'State not set',
    p.education_level ? p.education_level.replace(/_/g, ' ') : 'Study stage not set',
    typeof p.annual_family_income_inr === 'number'
      ? `Rs. ${(p.annual_family_income_inr / 100000).toFixed(2).replace(/\.00$/, '')}L income`
      : 'Income not set',
    p.social_category || 'Category not set',
  ]

  const aidInfo = selectedScheme
    ? getAidKindBadge(selectedScheme.slug, selectedScheme.benefits_summary)
    : null

  return (
    <div
      data-testid="intelligence-observatory"
      className="rounded-2xl border border-[#0B1528]/14 bg-[#F8FAFC] p-4 shadow-xs sm:p-6"
    >
      {/* Top Observatory Control Bar */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#0B1528]/10 pb-4 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
            <Network className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Personal Intelligence Observatory</span>
          </p>
          <p className="mt-0.5 text-xs text-[#0B1528]/70">
            Showing top {curatedNodesCount} representative opportunities across all{' '}
            {matches.total_evaluated} evaluated schemes. Select any node to inspect real rule
            reasoning.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Opportunity visualization mode"
          className="inline-flex shrink-0 rounded-xl border border-[#0B1528]/14 bg-[#0B1528]/[0.03] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'observatory'}
            data-testid="observatory-mode-map"
            onClick={() => setViewMode('observatory')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'observatory'
                ? 'bg-[#047857] text-[#F8FAFC]'
                : 'text-[#0B1528]/75 hover:text-[#0B1528]'
            }`}
          >
            <Network className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Observatory</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            data-testid="observatory-mode-list"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#047857] text-[#F8FAFC]'
                : 'text-[#0B1528]/75 hover:text-[#0B1528]'
            }`}
          >
            <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Accessible List</span>
          </button>
        </div>
      </div>

      {viewMode === 'observatory' ? (
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          {/* Left Canvas: Citizen Profile Hub -> Connected Classification Lanes */}
          <div className="space-y-4 lg:col-span-7">
            {/* Citizen Profile Origin Node */}
            <div className="rounded-xl border border-[#0B1528] bg-[#0B1528] p-4 text-[#F8FAFC]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#047857] text-[#F8FAFC]">
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6EE7B7]">
                    Citizen Profile Input Anchor
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#F8FAFC]/70 tabular-nums">
                  {matches.potentially_eligible_count} eligible · {matches.needs_more_info_count}{' '}
                  info needed · {matches.not_eligible_count} unmet
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {profileTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-[#F8FAFC]/16 bg-[#F8FAFC]/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#F8FAFC]/90 capitalize"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Responsive Dynamic SVG Branch Conduits (desktop & wide tablet) */}
            <div className="hidden h-7 w-full sm:block" aria-hidden="true">
              <svg viewBox="0 0 600 28" className="h-full w-full" preserveAspectRatio="none" fill="none">
                {lanes.map((lane, idx) => {
                  const targetX = idx === 0 ? 100 : idx === 1 ? 300 : 500
                  const activeInLane = lane.items.some((it) => it.slug === selectedScheme?.slug)
                  return (
                    <motion.path
                      key={lane.id}
                      d={`M300 0 C300 14, ${targetX} 14, ${targetX} 28`}
                      stroke={lane.accentStroke}
                      strokeOpacity={activeInLane ? 0.95 : 0.35}
                      strokeWidth={activeInLane ? 2.4 : 1.5}
                      strokeDasharray={lane.id === 'needs_more_info' ? '4 4' : undefined}
                      initial={prefersReducedMotion ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: 'easeOut' }}
                    />
                  )
                })}
              </svg>
            </div>

            {/* 3 Connected Classification Columns */}
            <div className="grid gap-3.5 sm:grid-cols-3">
              {lanes.map((lane) => (
                <div
                  key={lane.id}
                  className="flex flex-col rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.02] p-3"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-2">
                    <span className="text-[11px] font-bold text-[#0B1528]">{lane.label}</span>
                    <span className="rounded-full bg-[#0B1528]/10 px-2 py-0.5 text-[10px] font-bold text-[#0B1528] tabular-nums">
                      {lane.totalCount}
                    </span>
                  </div>

                  {lane.items.length === 0 ? (
                    <p className="py-4 text-center text-[11px] text-[#0B1528]/55">
                      None in this category
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {lane.items.map((item) => {
                        const isSelected = selectedScheme?.slug === item.slug
                        const aid = getAidKindBadge(item.slug, item.benefits_summary)
                        return (
                          <button
                            key={item.slug}
                            type="button"
                            aria-pressed={isSelected}
                            data-testid={`observatory-node-${item.slug}`}
                            onClick={() => setPickedSlug(item.slug)}
                            className={`relative w-full rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#047857] bg-[#F8FAFC] ring-2 ring-[#047857]/25 shadow-xs'
                                : lane.id === 'needs_more_info'
                                  ? 'border-dashed border-[#0B1528]/25 bg-[#F8FAFC] hover:border-[#047857]'
                                  : 'border-[#0B1528]/14 bg-[#F8FAFC] hover:border-[#047857]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="line-clamp-2 text-xs font-bold leading-snug text-[#0B1528]">
                                {translateText(item.title)}
                              </span>
                              {lane.id === 'potentially_eligible' ? (
                                <CheckCircle2
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]"
                                  aria-hidden="true"
                                />
                              ) : lane.id === 'needs_more_info' ? (
                                <HelpCircle
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#92400E]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <XCircle
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#991B1B]"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px]">
                              <span className="font-semibold text-[#0B1528]/65">
                                {aid.isLoan ? 'Loan Option' : item.region_label}
                              </span>
                              <span className="font-mono font-bold text-[#047857] tabular-nums">
                                {item.satisfied_count}✓/{item.total_rules_count}
                              </span>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right Panel: Selected Opportunity Live Inspector */}
          {selectedScheme && aidInfo && (
            <div
              aria-live="polite"
              data-testid="observatory-inspector"
              className="flex flex-col justify-between rounded-xl border border-[#047857]/28 bg-[#0B1528]/[0.025] p-4 sm:p-5 lg:col-span-5"
            >
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge
                    tone={
                      selectedScheme.verdict === 'potentially_eligible'
                        ? 'emerald-soft'
                        : selectedScheme.verdict === 'needs_more_info'
                          ? 'dashed'
                          : 'error'
                    }
                  >
                    {selectedScheme.verdict === 'potentially_eligible'
                      ? 'Potentially Eligible'
                      : selectedScheme.verdict === 'needs_more_info'
                        ? 'Additional Info Required'
                        : 'Conditions Not Met'}
                  </StatusBadge>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      aidInfo.isLoan
                        ? 'border-[#0B1528]/25 bg-[#F8FAFC] text-[#0B1528]'
                        : 'border-[#047857]/30 bg-[#047857]/10 text-[#047857]'
                    }`}
                  >
                    {aidInfo.label}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-[#0B1528]/60">
                    {selectedScheme.ministry_name}
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold leading-snug text-[#0B1528] sm:text-lg">
                    {translateText(selectedScheme.title)}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#047857]">
                    {translateText(selectedScheme.benefits_summary)}
                  </p>
                </div>

                {/* Rule Evidence Summary */}
                <div className="space-y-1.5 rounded-xl border border-[#0B1528]/10 bg-[#F8FAFC] p-3 text-xs">
                  <div className="flex items-center justify-between font-semibold tabular-nums">
                    <span className="text-[#047857]">{selectedScheme.satisfied_count} met</span>
                    <span className="text-[#991B1B]">{selectedScheme.not_satisfied_count} unmet</span>
                    <span className="text-[#92400E]">
                      {selectedScheme.missing_info_count} info needed
                    </span>
                  </div>
                  <div className="space-y-1 border-t border-[#0B1528]/10 pt-2">
                    {selectedScheme.criteria.slice(0, 3).map((crit) => (
                      <div key={crit.rule_key} className="flex items-start gap-1.5 text-[11px]">
                        {crit.status === 'satisfied' ? (
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]"
                            aria-hidden="true"
                          />
                        ) : crit.status === 'not_satisfied' ? (
                          <XCircle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#991B1B]"
                            aria-hidden="true"
                          />
                        ) : (
                          <HelpCircle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#92400E]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-[#0B1528]/85">{translateText(crit.explanation)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#0B1528]/10 bg-[#F8FAFC] p-3 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                    Recommended Next Action
                  </span>
                  <p className="mt-0.5 font-semibold text-[#0B1528]">
                    {translateText(selectedScheme.next_action.title)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#0B1528]/10 pt-3.5 text-xs">
                <Link
                  to={`/journey?scheme=${encodeURIComponent(selectedScheme.slug)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-3.5 py-2 font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46]"
                >
                  <span>Open Prep Canvas</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={() => onInspectGraph(selectedScheme.slug)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-3 py-2 font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
                >
                  <Scale className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                  <span>{inspectedSlug === selectedScheme.slug ? 'Hide Graph' : 'Rule Graph'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleCompare(selectedScheme.slug)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 font-semibold cursor-pointer ${
                    comparedSlugs.includes(selectedScheme.slug)
                      ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                      : 'border-[#0B1528]/18 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                  }`}
                >
                  <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{comparedSlugs.includes(selectedScheme.slug) ? 'Compared' : 'Compare'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onExportReport(selectedScheme)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#047857]/30 bg-[#047857]/[0.06] px-3 py-2 font-semibold text-[#047857] hover:bg-[#047857]/[0.12] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Report PDF</span>
                </button>

                <a
                  href={selectedScheme.official_page_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B1528]/75 hover:text-[#047857]"
                >
                  <span>Portal</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Full Accessible Table Alternative across all 25 Evaluated Schemes */
        <div
          data-testid="observatory-accessible-list"
          className="mt-4 overflow-x-auto rounded-xl border border-[#0B1528]/12"
        >
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#0B1528]/12 bg-[#0B1528] text-[#F8FAFC]">
                <th className="p-3 font-bold">Scholarship</th>
                <th className="p-3 font-bold">Aid Type</th>
                <th className="p-3 font-bold">Deterministic Verdict</th>
                <th className="p-3 font-bold">Rule Breakdown</th>
                <th className="p-3 font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B1528]/10">
              {matches.results.map((item) => {
                const aid = getAidKindBadge(item.slug, item.benefits_summary)
                return (
                  <tr key={item.slug} className="hover:bg-[#0B1528]/[0.02]">
                    <td className="p-3 font-semibold text-[#0B1528]">{translateText(item.title)}</td>
                    <td className="p-3 text-[#0B1528]/75">{aid.label}</td>
                    <td className="p-3">
                      <StatusBadge
                        tone={
                          item.verdict === 'potentially_eligible'
                            ? 'emerald-soft'
                            : item.verdict === 'needs_more_info'
                              ? 'dashed'
                              : 'error'
                        }
                      >
                        {item.verdict === 'potentially_eligible'
                          ? 'Eligible'
                          : item.verdict === 'needs_more_info'
                            ? 'Info Needed'
                            : 'Unmet'}
                      </StatusBadge>
                    </td>
                    <td className="p-3 font-mono tabular-nums text-[#0B1528]/75">
                      {item.satisfied_count}✓ · {item.not_satisfied_count}✕ ·{' '}
                      {item.missing_info_count}?
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/journey?scheme=${encodeURIComponent(item.slug)}`}
                          className="font-semibold text-[#047857] hover:underline"
                        >
                          Prepare →
                        </Link>
                        <button
                          type="button"
                          onClick={() => onInspectGraph(item.slug)}
                          className="font-semibold text-[#0B1528] hover:text-[#047857] cursor-pointer"
                        >
                          Graph
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
