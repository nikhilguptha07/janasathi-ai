import { Link } from 'react-router-dom'
import { ArrowRight, Compass, FileCheck2, Map, Scale } from 'lucide-react'

const WORKFLOW_STEPS = [
  {
    step: '01',
    label: 'Discover',
    title: 'Find matching opportunities',
    description: 'Browse verified Central and Andhra Pradesh scholarships filtered by region and educational level.',
    to: '/schemes',
    icon: Compass,
  },
  {
    step: '02',
    label: 'Evaluate',
    title: 'Verify transparent criteria',
    description: 'Check every official rule individually so missing data stays honest rather than assumed.',
    to: '/eligibility',
    icon: Scale,
  },
  {
    step: '03',
    label: 'Prepare',
    title: 'Organize certificates',
    description: 'Confirm income, caste, bonafide, and marksheet readiness before official submission.',
    to: '/documents',
    icon: FileCheck2,
  },
  {
    step: '04',
    label: 'Proceed',
    title: 'Track to official portal',
    description: 'Save shortlists, follow actionable preparation steps, and visit verified government portals.',
    to: '/journey',
    icon: Map,
  },
] as const

export function HowItWorksSection() {
  return (
    <section
      aria-label="How JANASATHI Works"
      className="border-t border-[#0B1528]/10 bg-[#F8FAFC] py-20 text-[#0B1528] sm:py-28"
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#0B1528]/12 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#047857]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
              How JANASATHI Works
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#0B1528] sm:text-4xl lg:text-[40px]">
              From search to submission readiness in four clear stages.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#0B1528]/70">
            Select any stage to jump directly into the live tool—available to guests and signed-in citizens alike.
          </p>
        </div>

        <div className="relative mt-12">
          {/* Desktop horizontal sequence line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-8 right-8 top-8 hidden h-[2px] bg-[#0B1528]/12 lg:block"
          />

          <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {WORKFLOW_STEPS.map((item) => {
              const StepIcon = item.icon
              return (
                <li key={item.step} className="relative flex flex-col">
                  <Link
                    to={item.to}
                    className="group flex flex-1 flex-col rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6 transition-all duration-200 hover:border-[#047857] hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#047857] bg-[#047857] text-[#F8FAFC] shadow-sm transition-transform duration-200 group-hover:scale-105">
                        <StepIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1528]/55">
                        Step {item.step}
                      </span>
                    </div>

                    <p className="mt-5 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
                      {item.label}
                    </p>
                    <h3 className="mt-1.5 font-display text-lg font-bold text-[#0B1528] group-hover:text-[#047857]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#0B1528]/75">
                      {item.description}
                    </p>

                    <div className="mt-5 inline-flex items-center gap-1.5 border-t border-[#0B1528]/10 pt-3.5 text-xs font-semibold text-[#0B1528] group-hover:text-[#047857]">
                      <span>Go to {item.label}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
