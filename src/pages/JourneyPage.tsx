import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, CheckCircle2, Circle, Clock } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { PhaseNotice } from '../components/ui/PhaseNotice'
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
  const { isAuthenticated, journeyMilestones, updateMilestoneStatus } = useSession()

  const statusLabels: Record<JourneyMilestone['status'], string> = {
    not_started: t.journeyPage.notStarted,
    in_progress: t.journeyPage.inProgress,
    completed: t.journeyPage.completed,
  }

  const completedCount = journeyMilestones.filter((m) => m.status === 'completed').length
  const totalCount = journeyMilestones.length || 1
  const pct = Math.round((completedCount / totalCount) * 100)

  return (
    <PageShell
      surface="cream"
      eyebrow={t.journeyPage.eyebrow}
      title={t.journeyPage.title}
      subtitle={t.journeyPage.subtitle}
      badge={isAuthenticated ? 'Cloud Sync Active' : 'Guest Mode · Local Storage'}
    >
      <div className="space-y-8">
        <PhaseNotice
          surface="cream"
          title="Roadmap Sync"
          description={
            isAuthenticated
              ? 'Signed-in citizen progress updates are synced directly to Supabase application_progress via FastAPI with Row Level Security.'
              : 'Guest milestones persist in your browser storage without mandatory login. Sign in on /login to synchronize progress across devices.'
          }
        />

        {/* Top Summary Progress Strip */}
        <EditorialCard surface="dark" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF806A]">
                Citizen Preparation Progress
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#FFE5DE]">
                {completedCount} of {totalCount} Core Milestones Ready
              </h2>
            </div>
            <span className="font-display text-4xl font-extrabold text-[#FF806A] tabular-nums">
              {pct}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#FFE5DE]/15">
            <div
              style={{ width: `${pct}%` }}
              className="h-full rounded-full bg-[#FF806A] transition-all duration-500"
            />
          </div>
        </EditorialCard>

        {/* Connected Vertical Editorial Timeline */}
        <div className="relative space-y-5 pl-6 sm:pl-10">
          <div
            aria-hidden="true"
            className="absolute bottom-8 left-[15px] top-8 w-px bg-[#A52E36]/30 sm:left-[23px]"
          />

          {journeyMilestones.map((step, index) => {
            const Icon =
              step.status === 'completed'
                ? CheckCircle2
                : step.status === 'in_progress'
                  ? Clock
                  : Circle

            const isCompleted = step.status === 'completed'
            const isInProgress = step.status === 'in_progress'

            return (
              <motion.div
                key={step.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.28,
                  delay: prefersReducedMotion ? 0 : index * 0.06,
                }}
                className="relative"
              >
                {/* Timeline Spine Node */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-6 top-7 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-extrabold sm:-left-10 sm:h-10 sm:w-10 ${
                    isCompleted
                      ? 'border-[#351016] bg-[#351016] text-[#FF806A]'
                      : isInProgress
                        ? 'border-[#A52E36] bg-[#FF806A] text-[#351016]'
                        : 'border-[#A52E36]/40 bg-[#FFE5DE] text-[#A52E36]'
                  }`}
                >
                  0{step.stepOrder}
                </span>

                <EditorialCard
                  surface={isCompleted ? 'peach' : 'cream'}
                  className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <h3 className="font-display text-xl font-extrabold text-[#351016]">
                      {step.title}
                    </h3>
                    <p className="max-w-2xl text-sm leading-relaxed text-[#351016]/80">
                      {step.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => void updateMilestoneStatus(step.id, NEXT_STATUS[step.status])}
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        isCompleted
                          ? 'border-[#351016] bg-[#351016] text-[#FFE5DE]'
                          : isInProgress
                            ? 'border-[#A52E36] bg-[#A52E36] text-[#FFE5DE]'
                            : 'border-[#A52E36]/35 bg-[#FFE5DE] text-[#351016] hover:border-[#351016]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{statusLabels[step.status]}</span>
                    </button>

                    <Link
                      to={step.route}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#A52E36]/30 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#351016] transition-colors hover:bg-[#351016] hover:text-[#FFE5DE]"
                    >
                      <span>{t.journeyPage.openTool}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </EditorialCard>
              </motion.div>
            )
          })}
        </div>
      </div>
    </PageShell>
  )
}
