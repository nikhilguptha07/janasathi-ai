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

      {/* Seamless Dark Scrim Keeping Central Headline Crisp Above Ribbons Without Harsh Box Border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse 46% 42% at 50% 50%, rgba(11, 21, 40, 0.94) 48%, rgba(11, 21, 40, 0.25) 85%, rgba(11, 21, 40, 0) 100%)',
        }}
      />

      {/* Unobstructed Central CTA Content */}
      <div className="relative z-20 mx-auto max-w-3xl px-4 text-center sm:px-6">
        <div className="px-4 py-8 sm:px-10 sm:py-12">
          <p
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'color-mix(in srgb, #047857 52%, #F8FAFC 48%)' }}
          >
            <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
            Begin With Confidence
          </p>

          <h2
            className={`mt-4 font-bold tracking-tight text-[#F8FAFC] ${
              isIndic
                ? 'font-display text-3xl sm:text-5xl'
                : 'font-editorial text-4xl sm:text-6xl'
            }`}
          >
            {t.nextStep.heading}
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#F8FAFC]/85 sm:text-lg">
            {t.nextStep.subtext}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton
              to="/schemes"
              variant="primary"
              className="gap-2.5 px-8 py-4 text-base font-bold shadow-[0_12px_34px_rgba(4,120,87,0.34)]"
            >
              <span>{t.nextStep.cta}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </MagneticButton>
            <MagneticButton to="/eligibility" variant="outline-dark" className="px-7 py-4 text-base font-semibold">
              {t.nextStep.secondaryCta}
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  )
}
