import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  Scale,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMotionPreference } from '../../context/contextStore'
import type {
  CriterionGroup,
  EvaluatedRuleResult,
  RuleEvaluationStatus,
  SchemeEvaluationResult,
} from '../../types'
import { EngravedCornerFlourish } from '../brand/EngravedIrisArtwork'
import { StatusBadge } from '../ui/StatusBadge'

interface GroupMeta {
  key: CriterionGroup
  title: string
  shortLabel: string
}

const GROUP_ORDER: readonly GroupMeta[] = [
  { key: 'state', title: 'Region & Domicile', shortLabel: 'Domicile' },
  { key: 'education', title: 'Academic Requirements', shortLabel: 'Academics' },
  { key: 'family_income', title: 'Financial Requirements', shortLabel: 'Income' },
  { key: 'other', title: 'Category & Declarations', shortLabel: 'Declarations' },
  { key: 'age', title: 'Age Boundaries', shortLabel: 'Age Limit' },
]

function resolveGroupStatus(rules: EvaluatedRuleResult[]): RuleEvaluationStatus {
  if (rules.some((r) => r.status === 'not_satisfied')) return 'not_satisfied'
  if (rules.some((r) => r.status === 'additional_information_required')) {
    return 'additional_information_required'
  }
  return 'satisfied'
}

function StatusIconFor({
  status,
  className = 'h-4 w-4',
}: {
  status: RuleEvaluationStatus
  className?: string
}) {
  if (status === 'satisfied') {
    return <CheckCircle2 className={`${className} text-[#047857]`} aria-hidden="true" />
  }
  if (status === 'not_satisfied') {
    return <XCircle className={`${className} text-[#991B1B]`} aria-hidden="true" />
  }
  return <HelpCircle className={`${className} text-[#92400E]`} aria-hidden="true" />
}

function statusText(status: RuleEvaluationStatus): string {
  if (status === 'satisfied') return 'Satisfied'
  if (status === 'not_satisfied') return 'Not Satisfied'
  return 'Additional Info Required'
}

function statusBadgeTone(
  status: RuleEvaluationStatus,
): 'emerald-soft' | 'error' | 'warning' {
  if (status === 'satisfied') return 'emerald-soft'
  if (status === 'not_satisfied') return 'error'
  return 'warning'
}

/**
 * Signature Interaction II — Explainable Intelligence Graph.
 * Visualizes the deterministic rule engine's returned condition groups around the selected
 * scholarship without altering rule outcomes or inventing missing certainty.
 */
export function ExplainableEligibilityGraph({
  scheme,
  translateText = (raw) => raw,
  onInspectConditionEdit,
}: {
  scheme: SchemeEvaluationResult
  translateText?: (raw: string) => string
  onInspectConditionEdit?: (groupKey: CriterionGroup) => void
}) {
  const { prefersReducedMotion } = useMotionPreference()
  const activeGroups = GROUP_ORDER.map((meta) => {
    const rules = scheme.criteria.filter((c) => c.criterion_group === meta.key)
    return {
      ...meta,
      rules,
      status: rules.length > 0 ? resolveGroupStatus(rules) : null,
    }
  }).filter((g): g is GroupMeta & { rules: EvaluatedRuleResult[]; status: RuleEvaluationStatus } =>
    Boolean(g.status && g.rules.length > 0),
  )

  const [selectedGroupKey, setSelectedGroupKey] = useState<CriterionGroup>(
    () =>
      activeGroups.find((g) => g.status !== 'satisfied')?.key ??
      activeGroups[0]?.key ??
      'other',
  )

  const selectedGroup =
    activeGroups.find((g) => g.key === selectedGroupKey) ?? activeGroups[0] ?? null

  const verdictLabel =
    scheme.verdict === 'potentially_eligible'
      ? 'Potentially Eligible'
      : scheme.verdict === 'needs_more_info'
        ? 'Additional Information Required'
        : 'Not Eligible Under Mandatory Rules'

  const verdictBannerClass =
    scheme.verdict === 'potentially_eligible'
      ? 'border-[#047857]/30 bg-[#047857]/[0.08]'
      : scheme.verdict === 'needs_more_info'
        ? 'border-[#B45309]/30 bg-[#B45309]/[0.07]'
        : 'border-[#991B1B]/25 bg-[#B91C1C]/[0.06]'

  return (
    <section
      aria-label="Explainable Eligibility Decision Graph"
      className="space-y-5 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-[0_1px_2px_rgba(11,21,40,0.04)] sm:p-6"
    >
      {/* Top Concept Board Verdict Banner */}
      <div
        className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${verdictBannerClass}`}
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F8FAFC] border border-[#0B1528]/10">
            {scheme.verdict === 'potentially_eligible' ? (
              <CheckCircle2 className="h-5 w-5 text-[#047857]" aria-hidden="true" />
            ) : scheme.verdict === 'needs_more_info' ? (
              <HelpCircle className="h-5 w-5 text-[#92400E]" aria-hidden="true" />
            ) : (
              <XCircle className="h-5 w-5 text-[#991B1B]" aria-hidden="true" />
            )}
          </div>
          <div>
            <p className="font-display text-lg font-bold text-[#0B1528]">{verdictLabel}</p>
            <p className="text-xs leading-relaxed text-[#0B1528]/75">
              You meet {scheme.satisfied_count} of {scheme.criteria.length} evaluated rules for this
              scheme ({scheme.missing_info_count} info needed · {scheme.not_satisfied_count} unmet).
              Potential eligibility is not government approval.
            </p>
          </div>
        </div>

        <div className="border-t border-[#0B1528]/10 pt-3 text-left sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0 sm:text-right">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0B1528]/55">
            Selected Scheme
          </span>
          <p className="font-display text-sm font-bold text-[#0B1528]">{translateText(scheme.title)}</p>
        </div>
      </div>

      {/* Coherent 5-Checkpoint Living Reasoning Flow (Immediate Access — Zero Delay) */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.025] px-3 py-2 text-[11px] font-semibold text-[#0B1528]/75">
        <span className="rounded bg-[#0B1528] px-2 py-0.5 text-[10px] font-bold text-[#F8FAFC]">
          01 Subject
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
        <span className="text-[#0B1528]">02 {activeGroups.length} Branches</span>
        <ChevronRight className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
        <span className="text-[#0B1528]">03 {scheme.criteria.length} Rules Checked</span>
        <ChevronRight className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
        <span className={scheme.missing_info_count > 0 ? 'text-[#92400E] font-bold' : 'text-[#047857]'}>
          04 Unresolved ({scheme.missing_info_count})
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
        <span className="rounded bg-[#047857]/12 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
          05 Rule-Based Outcome (Non-AI)
        </span>
      </div>

      {/* Connected Decision Graph: Central Scheme Subject -> Condition Group Nodes */}
      <div className="rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#047857]">
            <Scale className="h-4 w-4" aria-hidden="true" />
            <span>Decision Architecture · Select Any Node to Inspect Rule Reasoning</span>
          </div>
          <a
            href={scheme.official_source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
          >
            <span>Source: {scheme.official_source_name}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>

        {/* Desktop Hub-and-Spoke Visual Node Graph; Mobile Responsive Pathway */}
        <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
          {/* Central Subject Node */}
          <div className="relative overflow-hidden rounded-xl border-2 border-[#0B1528] bg-[#0B1528] p-4 text-[#F8FAFC] shadow-xs lg:col-span-4">
            <EngravedCornerFlourish
              surface="navy"
              className="pointer-events-none absolute -right-4 -top-4 h-20 w-20 opacity-20"
            />
            <span className="relative z-10 text-[10px] font-bold uppercase tracking-[0.14em] text-[#34D399]">
              Evaluated Subject
            </span>
            <p className="mt-1 font-display text-base font-bold leading-snug text-[#F8FAFC]">
              {translateText(scheme.title)}
            </p>
            <p className="mt-2 text-xs text-[#F8FAFC]/70">
              {scheme.ministry_name}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#F8FAFC]/12 pt-2.5 text-[10px] font-bold">
              <span className="rounded bg-[#047857] px-2 py-0.5 text-[#F8FAFC]">
                {scheme.satisfied_count} Met
              </span>
              {scheme.missing_info_count > 0 && (
                <span className="rounded border border-dashed border-[#F8FAFC]/40 px-2 py-0.5 text-[#F8FAFC]/90">
                  {scheme.missing_info_count} Info Needed
                </span>
              )}
              {scheme.not_satisfied_count > 0 && (
                <span className="rounded bg-[#991B1B] px-2 py-0.5 text-[#F8FAFC]">
                  {scheme.not_satisfied_count} Unmet
                </span>
              )}
            </div>
          </div>

          {/* Mobile Connector Indicator */}
          <div className="flex items-center gap-2 px-1 text-[11px] font-semibold text-[#047857] lg:hidden" aria-hidden="true">
            <span className="h-4 w-0.5 rounded-full bg-[#047857]" />
            <span>{activeGroups.length} evaluated criterion branch{activeGroups.length === 1 ? '' : 'es'}</span>
          </div>

          {/* Dynamic 1:1 Connector Lines SVG matching exact activeGroups.length */}
          <div className="hidden lg:col-span-1 lg:flex lg:items-center lg:justify-center" aria-hidden="true">
            <svg viewBox="0 0 48 160" className="h-40 w-10" fill="none">
              {activeGroups.map((grp, idx) => {
                const count = Math.max(1, activeGroups.length)
                const yPos = count === 1 ? 80 : 18 + (idx / (count - 1)) * 124
                const isSelected = selectedGroup?.key === grp.key
                const strokeColor =
                  grp.status === 'satisfied'
                    ? '#047857'
                    : grp.status === 'not_satisfied'
                      ? '#991B1B'
                      : '#92400E'
                const strokeDash = grp.status === 'additional_information_required' ? '3 3' : undefined
                return (
                  <motion.path
                    key={grp.key}
                    d={`M0 80 C20 80, 26 ${yPos}, 48 ${yPos}`}
                    stroke={strokeColor}
                    strokeOpacity={isSelected ? 0.98 : 0.4}
                    strokeWidth={isSelected ? 2.6 : 1.75}
                    strokeDasharray={strokeDash}
                    initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0.45 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.4,
                      delay: prefersReducedMotion ? 0 : idx * 0.05,
                      ease: 'easeOut',
                    }}
                  />
                )
              })}
            </svg>
          </div>

          {/* Condition Group Decision Nodes */}
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            {activeGroups.map((group) => {
              const isSelected = selectedGroup?.key === group.key
              return (
                <button
                  key={group.key}
                  type="button"
                  onClick={() => setSelectedGroupKey(group.key)}
                  aria-pressed={isSelected}
                  className={`relative flex flex-col items-start justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'border-[#047857] bg-[#F8FAFC] ring-2 ring-[#047857]/25 shadow-xs'
                      : 'border-[#0B1528]/14 bg-[#F8FAFC] hover:border-[#047857]'
                  }`}
                >
                  {isSelected && !prefersReducedMotion && (
                    <motion.span
                      layoutId="eligibility-branch-indicator"
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#047857]"
                    />
                  )}
                  <div className="flex w-full items-start gap-2.5 pl-1">
                    <StatusIconFor status={group.status} className="mt-0.5 h-4 w-4 shrink-0" />
                    <p className="font-display text-sm font-bold leading-snug text-[#0B1528]">
                      {group.title}
                    </p>
                  </div>
                  <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-[#0B1528]/8 pl-1 pt-2">
                    <span className="text-[11px] font-medium text-[#0B1528]/65">
                      {group.rules.length} condition{group.rules.length === 1 ? '' : 's'}
                    </span>
                    <StatusBadge tone={statusBadgeTone(group.status)}>
                      {statusText(group.status)}
                    </StatusBadge>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Highlight Unresolved Requirements Immediately If Any Exist */}
        {scheme.missing_info_count > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-[#B45309]/35 bg-[#B45309]/[0.05] px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#92400E]">
              <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Unresolved ({scheme.missing_info_count}):</span>
            </span>
            {scheme.criteria
              .filter((c) => c.status === 'additional_information_required')
              .slice(0, 4)
              .map((c) => (
                <span
                  key={c.rule_key}
                  className="rounded-md border border-[#B45309]/25 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#0B1528]"
                >
                  {translateText(c.rule_label)}
                </span>
              ))}
          </div>
        )}
      </div>

      {/* Selected Node Interactive Explanation Panel */}
      {selectedGroup && (
        <div
          aria-live="polite"
          className="rounded-xl border border-[#047857]/25 bg-[#F8FAFC] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-3">
            <div className="flex items-center gap-2">
              <StatusIconFor status={selectedGroup.status} />
              <h3 className="font-display text-sm font-bold text-[#0B1528]">
                {selectedGroup.title} — Rule Inspection
              </h3>
            </div>
            <StatusBadge tone={statusBadgeTone(selectedGroup.status)}>
              {statusText(selectedGroup.status)}
            </StatusBadge>
          </div>

          <div className="mt-3.5 space-y-3">
            {selectedGroup.rules.map((rule) => (
              <div
                key={rule.rule_key}
                className="rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#0B1528]">{translateText(rule.rule_label)}</span>
                  <StatusBadge tone={statusBadgeTone(rule.status)}>
                    <StatusIconFor status={rule.status} className="h-3 w-3" />
                    <span>{statusText(rule.status)}</span>
                  </StatusBadge>
                </div>

                <dl className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold text-[#0B1528]/60">Official Requirement</dt>
                    <dd className="mt-0.5 text-[#0B1528]">{rule.expected || 'See rule summary'}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#0B1528]/60">User-Provided Info</dt>
                    <dd className="mt-0.5 font-medium text-[#0B1528]">
                      {rule.provided || 'Not provided / skipped'}
                    </dd>
                  </div>
                </dl>

                <p className="mt-2.5 border-t border-[#0B1528]/10 pt-2 leading-relaxed text-[#0B1528]/85">
                  <strong className="text-[#0B1528]">Reason: </strong>
                  {translateText(rule.explanation)}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <a
                    href={rule.official_source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline"
                  >
                    <span>Official Source: {rule.official_source_name}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  {rule.status !== 'satisfied' && onInspectConditionEdit ? (
                    <button
                      type="button"
                      onClick={() => onInspectConditionEdit(rule.criterion_group)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#047857]/35 bg-[#047857]/[0.08] px-2.5 py-1 text-[11px] font-semibold text-[#047857] transition-colors hover:bg-[#047857] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      <span>Edit answers for this condition</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : (
                    rule.status !== 'satisfied' && (
                      <span className="font-medium text-[#92400E]">
                        {rule.status === 'additional_information_required'
                          ? 'Action: Supply this detail above and re-evaluate'
                          : 'Boundary unmet based on current inputs'}
                      </span>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accessible Full Condition Rules & Explanation List (Concept Board 01 Rows) */}
      <div>
        <div className="flex items-center justify-between pb-2.5">
          <h3 className="font-display text-sm font-bold text-[#0B1528]">
            Eligibility Rules &amp; Explanations ({scheme.criteria.length})
          </h3>
          <Link
            to={`/schemes/${scheme.slug}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
          >
            <span>Open Document Checklist</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="divide-y divide-[#0B1528]/10 rounded-xl border border-[#0B1528]/12 bg-[#F8FAFC]">
          {scheme.criteria.map((rule) => (
            <button
              key={rule.rule_key}
              type="button"
              onClick={() => setSelectedGroupKey(rule.criterion_group)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#047857]/[0.03] cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <StatusIconFor status={rule.status} className="h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#0B1528]">
                    {translateText(rule.rule_label)}
                  </p>
                  <p className="truncate text-xs text-[#0B1528]/65">
                    {translateText(rule.explanation)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <StatusBadge tone={statusBadgeTone(rule.status)}>
                  {statusText(rule.status)}
                </StatusBadge>
                <ChevronRight className="h-4 w-4 text-[#0B1528]/40" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
