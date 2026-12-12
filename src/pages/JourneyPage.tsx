import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, CheckCircle2, Circle, Clock, ShieldCheck } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import type { JourneyMilestone } from '../types'

const NEXT_STATUS: Record<JourneyMilestone['status'], JourneyMilestone['status']> = {
  not_started: 'in_progress',
  in_progress: 'completed',
  completed: 'not_started',
}

export function JourneyPage() {
  const { t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const {
    isAuthenticated,
    journeyMilestones,
    savedSchemeSlugs,
    latestEvaluation,
    progressRemote,
    updateMilestoneStatus,
  } = useSession()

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

  return (
    <PageShell
      surface="porcelain"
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
            ? 'Stages below reflect your own confirmed preparation checkpoints synced via Supabase. External portal submission status is recorded separately on official government websites.'
            : 'Guest milestones save in your browser without mandatory sign-in. Sign in anytime to synchronize checklist states across sessions.'}
        </PhaseNotice>

        {/* Top Summary Navy Anchor Card + Architectural Pathway Art */}
        <div className="grid gap-6 lg:grid-cols-12">
          <EditorialCard surface="navy" className="space-y-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]/70">
                User-Confirmed Preparation Progress
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                {completedCount} of {totalCount} Preparation Stages Ready
              </h2>
            </div>
            <span className="font-display text-4xl font-bold text-[#F8FAFC] tabular-nums">
              {pct}%
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F8FAFC]/15">
            <div
              className="h-full rounded-full bg-[#047857] transition-all duration-500"
              style={{ width: `${Math.max(pct, completedCount > 0 ? 6 : 0)}%` }}
            />
          </div>

          {/* Honest Live Snapshot Strip */}
          <div className="grid gap-3 border-t border-[#F8FAFC]/15 pt-4 text-xs sm:grid-cols-3">
            <div className="rounded-xl border border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.05] px-4 py-3">
              <span className="block text-[#F8FAFC]/65">Saved Schemes</span>
              <strong className="mt-0.5 block text-sm font-bold text-[#F8FAFC] tabular-nums">
                {savedSchemeSlugs.length} bookmarked
              </strong>
            </div>
            <div className="rounded-xl border border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.05] px-4 py-3">
              <span className="block text-[#F8FAFC]/65">Eligibility Evaluation</span>
              <strong className="mt-0.5 block text-sm font-bold text-[#F8FAFC]">
                {latestEvaluation
                  ? `${latestEvaluation.potentially_eligible_count} potential match(es)`
                  : 'Not run yet'}
              </strong>
            </div>
            <div className="rounded-xl border border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.05] px-4 py-3">
              <span className="block text-[#F8FAFC]/65">User-Marked Portal Submissions</span>
              <strong className="mt-0.5 block text-sm font-bold text-[#F8FAFC] tabular-nums">
                {externallySubmittedCount} marked by citizen
              </strong>
            </div>
          </div>
        </EditorialCard>

        <div className="overflow-hidden rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] lg:col-span-4">
          <img
            src="/assets/visuals/journey-pathway.webp"
            alt="Four-stage application progression pathway"
            className="h-full min-h-[200px] w-full object-cover"
          />
        </div>
        </div>

        {/* Visual Vertical Connected Timeline */}
        <section aria-label="Application preparation stages" className="relative space-y-5">
          <div
            aria-hidden="true"
            className="absolute bottom-8 left-[19px] top-8 hidden w-[2px] bg-[#0B1528]/15 sm:block"
          />

          {journeyMilestones.map((step, index) => {
            const isCompleted = step.status === 'completed'
            const isInProgress = step.status === 'in_progress'
            const Icon = isCompleted ? CheckCircle2 : isInProgress ? Clock : Circle

            return (
              <motion.div
                key={step.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: index * 0.05 }}
                className="relative flex flex-col gap-4 sm:flex-row sm:items-stretch"
              >
                {/* Emerald / Navy Node Marker */}
                <div className="relative z-10 hidden shrink-0 pt-5 sm:block">
                  <button
                    type="button"
                    onClick={() => void updateMilestoneStatus(step.id, NEXT_STATUS[step.status])}
                    aria-label={`Toggle stage status for ${step.title}`}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors cursor-pointer ${
                      isCompleted
                        ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                        : isInProgress
                          ? 'border-[#047857] bg-[#F8FAFC] text-[#047857]'
                          : 'border-[#0B1528]/25 bg-[#F8FAFC] text-[#0B1528]/55 hover:border-[#047857]'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <EditorialCard
                  surface="porcelain"
                  className={`flex-1 transition-colors ${
                    isCompleted ? 'border-[#047857]/45 bg-[#047857]/[0.03]' : ''
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                          Stage 0{index + 1}
                        </span>
                        <StatusBadge
                          tone={
                            isCompleted ? 'emerald' : isInProgress ? 'dashed' : 'outline'
                          }
                        >
                          {statusLabels[step.status]}
                        </StatusBadge>
                        {step.route === '/journey' && (
                          <span className="text-xs text-[#0B1528]/65">
                            (External Portal Submission — Tracked by You)
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#0B1528] sm:text-xl">
                        {step.title}
                      </h3>
                      <p className="max-w-2xl text-sm leading-relaxed text-[#0B1528]/75">
                        {step.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void updateMilestoneStatus(step.id, NEXT_STATUS[step.status])}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          isCompleted
                            ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                            : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isCompleted ? 'Marked Ready' : 'Update Status'}</span>
                      </button>

                      <Link
                        to={step.route}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0B1528] px-4 py-1.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#047857]"
                      >
                        <span>{t.journeyPage.openTool}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </EditorialCard>
              </motion.div>
            )
          })}
        </section>

        {/* Honest Boundary Note */}
        <div className="flex items-start gap-3 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 text-xs leading-relaxed text-[#0B1528]/75">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
          <span>
            JANASATHI AI helps organize your eligibility checks and certificates prior to submission. Final scholarship scrutiny, verification by institutions/district officers, and sanction occur strictly on official Central or State portals.
          </span>
        </div>
      </div>
    </PageShell>
  )
}
