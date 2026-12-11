import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight } from 'lucide-react'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { MagneticButton } from '../ui/MagneticButton'

gsap.registerPlugin(ScrollTrigger)

const DIAGONAL_RIBBONS = [
  {
    id: 'ribbon-discover',
    word: 'DISCOVER',
    direction: 1,
    angleClass: '-rotate-10 sm:-rotate-12',
    positionClass: 'top-20 -left-16 sm:top-24 sm:-left-12',
    surfaceClass: 'bg-[#A52E36] text-[#FFE5DE] border-[#FFB29D]/30',
  },
  {
    id: 'ribbon-understand',
    word: 'UNDERSTAND',
    direction: -1,
    angleClass: 'rotate-10 sm:rotate-12',
    positionClass: 'top-20 -right-16 sm:top-24 sm:-right-12',
    surfaceClass: 'bg-[#FFE5DE] text-[#351016] border-[#A52E36]/40',
  },
  {
    id: 'ribbon-empower',
    word: 'EMPOWER',
    direction: -1,
    angleClass: 'rotate-10 sm:rotate-12',
    positionClass: 'bottom-10 -left-16 sm:bottom-12 sm:-left-12',
    surfaceClass: 'bg-[#E25454] text-[#FFE5DE] border-[#FFE5DE]/25',
  },
  {
    id: 'ribbon-transform',
    word: 'TRANSFORM',
    direction: 1,
    angleClass: '-rotate-10 sm:-rotate-12',
    positionClass: 'bottom-10 -right-16 sm:bottom-12 sm:-right-12',
    surfaceClass: 'bg-[#FF806A] text-[#351016] border-[#351016]/25',
  },
] as const

export function NextStepSection() {
  const { t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || prefersReducedMotion) return

    const ctx = gsap.context(() => {
      DIAGONAL_RIBBONS.forEach((ribbon) => {
        const el = section.querySelector<HTMLElement>(`#${ribbon.id} .ribbon-track`)
        if (!el) return

        gsap.fromTo(
          el,
          { xPercent: ribbon.direction > 0 ? -12 : 12 },
          {
            xPercent: ribbon.direction > 0 ? 12 : -12,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
            },
          },
        )
      })
    }, section)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  return (
    <section
      ref={sectionRef}
      aria-label="Your Next Step"
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#351016] px-4 py-36 sm:px-6 sm:py-40 lg:px-8"
    >
      {/* Continuous right-to-left editorial marquee strip at section boundary */}
      <div className="absolute inset-x-0 top-0 overflow-hidden border-y border-[#A52E36]/45 bg-[#A52E36]/20 py-2.5">
        <div className="animate-marquee-rtl whitespace-nowrap text-xs font-semibold uppercase tracking-[0.26em] text-[#FFB29D]">
          {Array.from({ length: 8 }).map((_, idx) => (
            <span key={idx} className="mx-6">
              FROM COMPLEXITY TO CLARITY · JANASATHI AI · ENGLISH · తెలుగు · हिन्दी
            </span>
          ))}
        </div>
      </div>

      {/* Four Diagonal Animated Typography Ribbons Framing the Central Focal Stage */}
      {DIAGONAL_RIBBONS.map((ribbon) => (
        <div
          key={ribbon.id}
          id={ribbon.id}
          aria-hidden="true"
          className={`pointer-events-none absolute z-10 w-[78vw] max-w-[680px] overflow-hidden border py-2.5 shadow-lg sm:w-[56vw] sm:py-3.5 ${ribbon.angleClass} ${ribbon.positionClass} ${ribbon.surfaceClass}`}
        >
          <div className="ribbon-track flex w-max items-center gap-6 whitespace-nowrap px-4 font-display text-sm font-extrabold tracking-[0.28em] sm:text-lg lg:text-xl">
            {Array.from({ length: 6 }).map((_, idx) => (
              <span key={idx} className="inline-flex items-center gap-6">
                <span>{ribbon.word}</span>
                <span className="text-xs opacity-60">◆</span>
              </span>
            ))}
          </div>
        </div>
      ))}

      {/* Central Protected Focal Content */}
      <div className="relative z-20 mx-auto my-24 w-full max-w-2xl rounded-[2rem] border border-[#A52E36]/60 bg-[#351016]/95 px-6 py-12 text-center shadow-2xl backdrop-blur-sm sm:my-24 sm:px-12 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#FF806A]">
          04 / Citizen Action
        </p>
        <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight text-[#FFE5DE] sm:text-5xl lg:text-6xl">
          {t.nextStep.heading}
        </h2>
        <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-[#FFB29D]/90 sm:text-base">
          {t.nextStep.subtext}
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <MagneticButton to="/schemes" variant="primary" className="px-8 py-3.5 text-sm">
            <span>{t.nextStep.cta}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </MagneticButton>
          <MagneticButton to="/eligibility" variant="ghost" className="px-7 py-3.5 text-sm">
            <span>{t.nextStep.secondaryCta}</span>
          </MagneticButton>
        </div>
      </div>
    </section>
  )
}
