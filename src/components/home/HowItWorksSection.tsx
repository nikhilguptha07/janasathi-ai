import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, FileCheck2, Map, Scale } from 'lucide-react'
import { useMotionPreference } from '../../context/contextStore'
import { registerSectionMaskReveal } from '../../utils/sectionReveal'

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
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const ctx = registerSectionMaskReveal(sectionRef.current, '.how-mask-reveal', prefersReducedMotion)
    return () => ctx?.revert()
  }, [prefersReducedMotion])

  return (
    <section
      ref={sectionRef}
      aria-label="How JANASATHI Works"
      className="border-t border-[#0B1528]/10 bg-[#F8FAFC] py-20 text-[#0B1528] sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Top Frameless Architectural Illustration & Editorial Heading */}
        <div className="how-mask-reveal grid items-center gap-10 border-b border-[#0B1528]/12 pb-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <img
              src="/assets/visuals/journey-pathway.webp"
              alt="Architectural illustration of four rising Porcelain steps with translucent Emerald glass archways"
              className="aspect-[16/10] w-full object-cover mix-blend-multiply brightness-[1.03]"
              style={{
                WebkitMaskImage:
                  'radial-gradient(ellipse 68% 66% at 50% 50%, black 42%, transparent 95%)',
                maskImage:
                  'radial-gradient(ellipse 68% 66% at 50% 50%, black 42%, transparent 95%)',
              }}
            />
          </div>

          <div className="space-y-4 lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#047857]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
              How JANASATHI Works
            </p>
            <h2 className="font-editorial text-4xl font-bold tracking-tight text-[#0B1528] sm:text-5xl lg:leading-[1.06]">
              From search to submission readiness in four clear stages.
            </h2>
            <p className="max-w-lg text-base leading-relaxed text-[#0B1528]/75">
              Select any stage below to open the live module directly—built cleanly for first-time applicants and signed-in citizens alike.
            </p>
          </div>
        </div>

        {/* Four Interactive Steps */}
        <div className="relative mt-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-8 right-8 top-8 hidden h-[2px] bg-[#0B1528]/12 lg:block"
          />

          <ol className="how-mask-reveal grid gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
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
