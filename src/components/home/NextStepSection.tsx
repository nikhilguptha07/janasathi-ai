import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight } from 'lucide-react'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { MagneticButton } from '../ui/MagneticButton'

gsap.registerPlugin(ScrollTrigger)

const RIBBONS = [
  { word: 'DISCOVER', direction: -1, position: 'top-3 sm:top-4 -rotate-2', variant: 'navy' as const },
  { word: 'UNDERSTAND', direction: 1, position: 'top-18 sm:top-[5.25rem] -rotate-2', variant: 'emerald' as const },
  { word: 'EMPOWER', direction: -1, position: 'bottom-18 sm:bottom-[5.25rem] rotate-2', variant: 'emerald' as const },
  { word: 'TRANSFORM', direction: 1, position: 'bottom-3 sm:bottom-4 rotate-2', variant: 'navy' as const },
]

export function NextStepSection() {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const isIndic = language === 'te' || language === 'hi'

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      RIBBONS.forEach((ribbon, idx) => {
        const el = section.querySelector(`.diagonal-ribbon-${idx}`)
        if (!el) return
        gsap.fromTo(
          el,
          { xPercent: ribbon.direction * -6 },
          {
            xPercent: ribbon.direction * 6,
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
    }, sectionRef)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  return (
    <section
      ref={sectionRef}
      aria-label="Your Next Step"
      className="relative flex min-h-[72vh] w-full flex-col justify-center overflow-hidden border-t border-[#F8FAFC]/10 bg-[#0B1528] py-28 text-[#F8FAFC] sm:min-h-[78vh] sm:py-36"
    >
      {/* Parallel Non-Crossing Diagonal Ribbons */}
      {RIBBONS.map((ribbon, idx) => {
        const repeatedText = Array.from({ length: 12 }, () => ribbon.word).join('   •   ')
        return (
          <div
            key={ribbon.word}
            aria-hidden="true"
            className={`diagonal-ribbon-${idx} pointer-events-none absolute -left-[12%] -right-[12%] select-none overflow-hidden py-3 sm:py-3.5 ${ribbon.position} ${
              ribbon.variant === 'emerald'
                ? 'border-y border-[#047857]/70 bg-[#047857]/25 text-[#F8FAFC]/90'
                : 'border-y border-[#F8FAFC]/20 bg-[#F8FAFC]/[0.07] text-[#F8FAFC]/70'
            }`}
          >
            <p className="whitespace-nowrap font-display text-base font-extrabold uppercase tracking-[0.22em] sm:text-xl lg:text-2xl">
              {repeatedText}
            </p>
          </div>
        )
      })}

      {/* Unobstructed Central CTA Frame */}
      <div className="relative z-20 mx-auto max-w-3xl px-4 text-center sm:px-6">
        <div className="rounded-3xl border border-[#F8FAFC]/15 bg-[#0B1528]/95 px-6 py-10 shadow-2xl backdrop-blur-md sm:px-14 sm:py-14">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#047857]/60 bg-[#047857]/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
            Begin With Confidence
          </p>

          <h2
            className={`mt-5 font-bold tracking-tight text-[#F8FAFC] ${
              isIndic
                ? 'font-display text-3xl sm:text-5xl'
                : 'font-editorial text-4xl sm:text-6xl'
            }`}
          >
            {t.nextStep.heading}
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#F8FAFC]/80 sm:text-lg">
            {t.nextStep.subtext}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton to="/schemes" variant="primary" className="gap-2 px-7 py-3.5 text-sm">
              <span>{t.nextStep.cta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MagneticButton>
            <MagneticButton to="/eligibility" variant="outline-dark" className="px-7 py-3.5 text-sm">
              {t.nextStep.secondaryCta}
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  )
}
