import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Circle, Clock } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useSession } from '../context/contextStore'
import type { JourneyMilestone } from '../types'

const NEXT_STATUS: Record<JourneyMilestone['status'], JourneyMilestone['status']> = {
  not_started: 'in_progress',
  in_progress: 'completed',
  completed: 'not_started',
}

const STATUS_LABELS: Record<JourneyMilestone['status'], string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed: 'Ready',
}

export function JourneyPage() {
  const { isAuthenticated, journeyMilestones, updateMilestoneStatus } = useSession()

  return (
    <PageShell
      eyebrow="04 / My Journey"
      title="Your step-by-step civic roadmap."
      subtitle="Track preparation from initial scheme discovery to official portal submission. Click any milestone state to update your readiness."
      badge={isAuthenticated ? 'Cloud Sync Active' : 'Guest Mode · Local Progress'}
    >
      <div className="space-y-8">
        <PhaseNotice
          description={
            isAuthenticated
              ? 'Signed-in citizen progress updates are synced directly to Supabase application_progress via FastAPI with Row Level Security.'
              : 'Guest milestones persist in your browser storage without mandatory login. Sign in on /login to synchronize progress across devices.'
          }
        />

        <div className="grid grid-cols-1 gap-5">
          {journeyMilestones.map((step) => {
            const Icon =
              step.status === 'completed'
                ? CheckCircle2
                : step.status === 'in_progress'
                  ? Clock
                  : Circle

            return (
              <EditorialCard
                key={step.id}
                surface={step.status === 'completed' ? 'light' : 'dark'}
                className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border font-display text-sm font-extrabold ${
                      step.status === 'completed'
                        ? 'border-[#351016] bg-[#351016] text-[#FFE5DE]'
                        : 'border-[#A52E36]/60 bg-[#A52E36]/25 text-[#FF806A]'
                    }`}
                  >
                    0{step.stepOrder}
                  </div>
                  <div className="space-y-1">
                    <h2
                      className={`font-display text-xl font-bold ${
                        step.status === 'completed' ? 'text-[#351016]' : 'text-[#FFE5DE]'
                      }`}
                    >
                      {step.title}
                    </h2>
                    <p
                      className={`max-w-2xl text-sm leading-relaxed ${
                        step.status === 'completed' ? 'text-[#351016]/80' : 'text-[#FFB29D]/85'
                      }`}
                    >
                      {step.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void updateMilestoneStatus(step.id, NEXT_STATUS[step.status])}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      step.status === 'completed'
                        ? 'border-[#351016] bg-[#351016] text-[#FFE5DE]'
                        : step.status === 'in_progress'
                          ? 'border-[#FF806A] bg-[#FF806A]/15 text-[#FF806A]'
                          : 'border-[#A52E36]/60 text-[#FFB29D] hover:border-[#FF806A]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{STATUS_LABELS[step.status]}</span>
                  </button>

                  <Link
                    to={step.route}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider ${
                      step.status === 'completed'
                        ? 'text-[#A52E36] hover:text-[#351016]'
                        : 'text-[#FF806A] hover:text-[#FFE5DE]'
                    }`}
                  >
                    <span>Open Tool</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </EditorialCard>
            )
          })}
        </div>
      </div>
    </PageShell>
  )
}
