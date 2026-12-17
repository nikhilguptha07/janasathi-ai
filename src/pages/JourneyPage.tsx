import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  FileCheck2,
  Map as MapIcon,
  Scale,
  ShieldCheck,
} from 'lucide-react'
import { EngravedCornerFlourish } from '../components/brand/EngravedIrisArtwork'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { AdaptionPrepWorkspace } from '../components/journey/AdaptionPrepWorkspace'
import { useLanguage, useSession } from '../context/contextStore'
import { fetchVerifiedSchemes } from '../services/apiClient'
import { getCachedPublicSchemeList, setCachedPublicSchemeList } from '../services/publicSchemeCache'
import type { JourneyMilestone, VerifiedSchemeSummary } from '../types'

const NEXT_STATUS: Record<JourneyMilestone['status'], JourneyMilestone['status']> = {
  not_started: 'in_progress',
  in_progress: 'completed',
  completed: 'not_started',
}

const STAGE_ICONS = [Compass, Scale, FileCheck2, MapIcon] as const

export function JourneyPage() {
  const { t } = useLanguage()
  const {
    isAuthenticated,
    journeyMilestones,
    savedSchemeSlugs,
    latestEvaluation,
    progressRemote,
    updateMilestoneStatus,
  } = useSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialSchemeParam = searchParams.get('scheme') ?? undefined

  const [verifiedSchemes, setVerifiedSchemes] = useState<VerifiedSchemeSummary[]>(
    () => getCachedPublicSchemeList('all')?.items ?? [],
  )

  useEffect(() => {
    const controller = new AbortController()
    void fetchVerifiedSchemes({}, controller.signal).then((res) => {
      if (controller.signal.aborted) return
      if (res.ok && res.data?.items && res.data.items.length > 0) {
        setCachedPublicSchemeList('all', res.data)
        setVerifiedSchemes(res.data.items)
      }
    })
    return () => controller.abort()
  }, [])

  const [selectedStageId, setSelectedStageId] = useState<string>(
    () =>
      journeyMilestones.find((m) => m.status === 'in_progress')?.id ??
      journeyMilestones.find((m) => m.status === 'not_started')?.id ??
      journeyMilestones[0]?.id ??
      'discover',
  )

  const statusLabels: Record<JourneyMilestone['status'], string> = {
    not_started: t.journeyPage.notStarted,
    in_progress: t.journeyPage.inProgress,
    completed: t.journeyPage.completed,
  }

  const completedCount = journeyMilestones.filter((m) => m.status === 'completed').length
  const totalCount = journeyMilestones.length || 1
  const pct = Math.round((completedCount / totalCount) * 100)

  const externallySubmittedCount = progressRemote.filter(
    (p) => p.status === 'submitted_externally',
  ).length

  const selectedStage =
    journeyMilestones.find((m) => m.id === selectedStageId) ?? journeyMilestones[0]
  const selectedIndex = journeyMilestones.findIndex((m) => m.id === selectedStage?.id)

  // Compute real requirements completed vs remaining per stage from actual session state
  const getStageChecklistDetails = (stageId: string) => {
    switch (stageId) {
      case 'discover':
        return {
          completedItems: [
            savedSchemeSlugs.length > 0
              ? `${savedSchemeSlugs.length} verified scholarship(s) bookmarked`
              : null,
          ].filter(Boolean) as string[],
          remainingItems: [
            savedSchemeSlugs.length === 0
              ? 'Search verified schemes and bookmark target opportunities'
              : 'Optional: Compare additional State vs. Central schemes',
          ],
          actionLabel: 'Open Scheme Explorer',
        }
      case 'evaluate':
        return {
          completedItems: [
            latestEvaluation
              ? `${latestEvaluation.potentially_eligible_count} potential match(es) evaluated across ${latestEvaluation.total_evaluated} schemes`
              : null,
          ].filter(Boolean) as string[],
          remainingItems: [
            latestEvaluation
              ? `${latestEvaluation.needs_more_info_count} scheme(s) flagged with additional information fields`
              : 'Complete the 4-step eligibility check',
          ],
          actionLabel: 'Open Eligibility Checker',
        }
      case 'prepare':
        return {
          completedItems: progressRemote
            .filter((p) => Object.values(p.checklist_state ?? {}).some(Boolean))
            .map((p) => `Checklist started for ${p.scheme_slug}`),
          remainingItems: [
            progressRemote.length === 0
              ? 'Inspect mandatory documents in Document Intelligence Studio'
              : 'Confirm validity dates on income, caste, or bonafide certificates',
          ],
          actionLabel: 'Open Document Studio',
        }
      default:
        return {
          completedItems:
            externallySubmittedCount > 0
              ? [`${externallySubmittedCount} portal submission(s) recorded by citizen`]
              : [],
          remainingItems: [
            'Verify official Government portal URL & window directly',
            'Submit documents only on official NSP / AP Jnanabhumi portals',
          ],
          actionLabel: 'Inspect Official Scheme Links',
        }
    }
  }

  const stageDetail = selectedStage ? getStageChecklistDetails(selectedStage.id) : null

  return (
    <PageShell
      surface="porcelain"
      breadcrumbSection="Workspace"
      eyebrow={t.journeyPage.eyebrow.replace(/^\d+\s*\/\s*/, '')}
      title={t.journeyPage.title}
      subtitle={t.journeyPage.subtitle}
      badge={`${completedCount}/${totalCount} Prepared`}
    >
      <div className="space-y-8">
        <PhaseNotice
          tone="info"
          title={
            isAuthenticated
              ? 'User-Confirmed Preparation Tracking'
              : 'Guest Preparation Roadmap'
          }
        >
          {isAuthenticated
            ? 'Stages below reflect your confirmed preparation checkpoints saved to your account. External portal submission and official sanction happen strictly on Government of India portals.'
            : 'Guest milestones save in your browser without mandatory sign-in. Sign in anytime to synchronize preparation progress across devices.'}
        </PhaseNotice>

        {/* Personalized Adaption AI Preparation Workspace */}
        {verifiedSchemes.length > 0 ? (
          <AdaptionPrepWorkspace
            schemes={verifiedSchemes}
            initialSchemeSlug={initialSchemeParam}
            onSchemeSelected={(slug) => setSearchParams({ scheme: slug }, { replace: true })}
          />
        ) : (
          <div className="rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6 text-sm text-[#0B1528]/70">
            Loading verified scholarships for personalized preparation…
          </div>
        )}

        {/* Signature Interaction V — Architectural Connected Citizen Pathway */}
        <section
          aria-label="Interactive Preparation Pathway"
          className="rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6 shadow-[0_1px_2px_rgba(11,21,40,0.04)] sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0B1528]/10 pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
                Preparation Pathway · {completedCount} of {totalCount} Confirmed ({pct}%)
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#0B1528] sm:text-2xl">
                Discover → Evaluate → Prepare → Review → Official Portal
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-lg border border-[#0B1528]/12 px-3 py-1.5 font-semibold text-[#0B1528]">
                Saved: {savedSchemeSlugs.length}
              </span>
              <span className="rounded-lg border border-[#0B1528]/12 px-3 py-1.5 font-semibold text-[#0B1528]">
                Evaluated: {latestEvaluation ? `${latestEvaluation.potentially_eligible_count} matched` : 'Pending'}
              </span>
              <span className="rounded-lg border border-[#0B1528]/12 px-3 py-1.5 font-semibold text-[#0B1528]">
                External Submissions Marked: {externallySubmittedCount}
              </span>
            </div>
          </div>

          {/* Desktop Horizontal Connected Nodes */}
          <div className="relative mt-8 hidden grid-cols-4 gap-4 md:grid">
            {journeyMilestones.map((step, index) => {
              const Icon = STAGE_ICONS[index % STAGE_ICONS.length]
              const isCompleted = step.status === 'completed'
              const isInProgress = step.status === 'in_progress'
              const isSelected = selectedStage?.id === step.id
              const StatusIcon = isCompleted ? CheckCircle2 : isInProgress ? Clock : Circle

              return (
                <div key={step.id} className="relative flex flex-col items-center text-center">
                  {index < journeyMilestones.length - 1 && (
                    <div
                      aria-hidden="true"
                      className={`absolute left-1/2 top-7 h-0.5 w-full transition-colors duration-300 ${
                        isCompleted ? 'bg-[#047857]' : 'bg-[#0B1528]/14'
                      }`}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedStageId(step.id)}
                    aria-pressed={isSelected}
                    className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border-2 transition-all duration-150 cursor-pointer ${
                      isCompleted
                        ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                        : isSelected
                          ? 'border-[#047857] bg-[#F8FAFC] text-[#047857] ring-4 ring-[#047857]/20'
                          : isInProgress
                            ? 'border-[#047857]/70 bg-[#F8FAFC] text-[#047857]'
                            : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528]/55 hover:border-[#047857]'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedStageId(step.id)}
                    className="mt-3.5 space-y-1 text-center cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                      <StatusIcon className="h-3 w-3" aria-hidden="true" />
                      <span>0{index + 1} · {statusLabels[step.status]}</span>
                    </span>
                    <p
                      className={`font-display text-sm font-bold ${
                        isSelected ? 'text-[#047857]' : 'text-[#0B1528]'
                      }`}
                    >
                      {step.title}
                    </p>
                  </button>
                </div>
              )
            })}
          </div>

          {/* Mobile Vertical Connected Pathway */}
          <div className="mt-6 space-y-3 border-l-2 border-[#0B1528]/15 pl-5 md:hidden">
            {journeyMilestones.map((step, index) => {
              const isCompleted = step.status === 'completed'
              const isSelected = selectedStage?.id === step.id
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setSelectedStageId(step.id)}
                  className={`relative flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#047857] bg-[#047857]/[0.05]'
                      : 'border-[#0B1528]/12 bg-[#F8FAFC]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[27px] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 ${
                      isCompleted
                        ? 'border-[#047857] bg-[#047857]'
                        : 'border-[#047857] bg-[#F8FAFC]'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-bold text-[#047857]">
                      Stage 0{index + 1} · {statusLabels[step.status]}
                    </p>
                    <p className="font-display text-sm font-bold text-[#0B1528]">{step.title}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#0B1528]/45" aria-hidden="true" />
                </button>
              )
            })}
          </div>
        </section>

        {/* Interactive Stage Inspector Card */}
        {selectedStage && stageDetail && (
          <EditorialCard surface="porcelain" className="relative overflow-hidden space-y-6">
            <EngravedCornerFlourish
              surface="porcelain"
              className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 opacity-20"
            />
            <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-[#0B1528]/10 pb-5 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                    Stage 0{Math.max(selectedIndex, 0) + 1} Inspector
                  </span>
                  <StatusBadge
                    tone={
                      selectedStage.status === 'completed'
                        ? 'emerald'
                        : selectedStage.status === 'in_progress'
                          ? 'emerald-soft'
                          : 'outline'
                    }
                  >
                    {statusLabels[selectedStage.status]}
                  </StatusBadge>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#0B1528]">
                  {selectedStage.title}
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-[#0B1528]/75">
                  {selectedStage.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    void updateMilestoneStatus(selectedStage.id, NEXT_STATUS[selectedStage.status])
                  }
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  <span>
                    {selectedStage.status === 'completed'
                      ? 'Reset Confirmation Status'
                      : 'Advance Stage Confirmation'}
                  </span>
                </button>

                <Link
                  to={selectedStage.route === '/journey' ? '/schemes' : selectedStage.route}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#047857] px-5 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46]"
                >
                  <span>{stageDetail.actionLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-[#047857]/25 bg-[#047857]/[0.04] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                  Completed From Your Workspace
                </p>
                {stageDetail.completedItems.length === 0 ? (
                  <p className="mt-2.5 text-xs text-[#0B1528]/65">
                    No workspace actions confirmed for this stage yet—still safe to inspect anytime.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2 text-xs text-[#0B1528]">
                    {stageDetail.completedItems.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.02] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0B1528]/70">
                  Remaining Preparation Steps
                </p>
                <ul className="mt-2.5 space-y-2 text-xs text-[#0B1528]/85">
                  {stageDetail.remainingItems.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Circle className="mt-1 h-2.5 w-2.5 shrink-0 text-[#047857]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </EditorialCard>
        )}

        {/* Honest Portal Boundary Notice */}
        <div className="flex items-start gap-3 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 text-xs leading-relaxed text-[#0B1528]/75">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
          <span>
            JANASATHI AI organizes your eligibility checks and documents before you apply. Official application submission, verification by institutions/officers, and final sanction take place solely on verified Government portals.
          </span>
        </div>
      </div>
    </PageShell>
  )
}
