import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight } from 'lucide-react'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { MagneticButton } from '../ui/MagneticButton'

gsap.registerPlugin(ScrollTrigger)

function segmentUnits(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    return Array.from(segmenter.segment(text), (s) => s.segment)
  }
  return Array.from(text)
}

function splitEditorialTokens(text: string, isIndicScript: boolean): string[] {
  if (isIndicScript) {
    // Animate Indic scripts strictly at whole-word granularity to protect conjuncts and matras
    return text.split(/(\s+)/)
  }
  return text.split(' ').flatMap((word, idx, arr) => {
    const chars = segmentUnits(word)
    return idx < arr.length - 1 ? [...chars, ' '] : chars
  })
}

export function HeroSection() {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const line1Ref = useRef<HTMLDivElement | null>(null)
  const line2Ref = useRef<HTMLDivElement | null>(null)

  const isIndic = language === 'te' || language === 'hi'
  const line1Tokens = splitEditorialTokens(t.hero.line1, isIndic)
  const line2Tokens = splitEditorialTokens(t.hero.line2, isIndic)

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    const line1El = line1Ref.current
    const line2El = line2Ref.current
    if (!section || !line1El || !line2El) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        line1El.querySelectorAll('.hero-token'),
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: isIndic ? 0.08 : 0.025,
          ease: 'power3.out',
        },
      )

      gsap.fromTo(
        line2El.querySelectorAll('.hero-token'),
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          delay: 0.22,
          stagger: isIndic ? 0.08 : 0.025,
          ease: 'power3.out',
        },
      )

      // Smooth reversible scroll-driven opposing split without empty dead zone
      gsap.to(line1El, {
        x: '-18vw',
        opacity: 0.2,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      })

      gsap.to(line2El, {
        x: '18vw',
        opacity: 0.2,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [prefersReducedMotion, isIndic, language])

  return (
    <section
      ref={sectionRef}
      aria-label="JANASATHI AI Hero"
      className="hairline-grid-dark relative flex min-h-[84vh] w-full flex-col justify-center overflow-hidden bg-[#0B1528] text-[#F8FAFC] sm:min-h-[88vh]"
    >
      {/* Subtle architectural radial depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(4, 120, 87, 0.14) 0%, rgba(11, 21, 40, 0) 72%)',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <h1
            className={`font-display font-bold tracking-tight ${
              isIndic
                ? 'text-[clamp(2.35rem,6.4vw,5.4rem)] leading-[1.24]'
                : 'text-[clamp(3.25rem,7.8vw,6.875rem)] leading-[1.03]'
            }`}
          >
            <span className="sr-only">
              {t.hero.line1} {t.hero.line2}
            </span>

            <div
              ref={line1Ref}
              aria-hidden="true"
              className="will-change-transform select-none text-[#F8FAFC]"
            >
              {line1Tokens.map((token, idx) => (
                <span
                  key={`l1-${idx}-${token}`}
                  className="hero-token inline-block whitespace-pre"
                >
                  {token}
                </span>
              ))}
            </div>

            <div
              ref={line2Ref}
              aria-hidden="true"
              className="mt-2 will-change-transform select-none text-[#F8FAFC] sm:mt-3"
            >
              <span className="inline-block border-b-[4px] border-[#047857] pb-2">
                {line2Tokens.map((token, idx) => (
                  <span
                    key={`l2-${idx}-${token}`}
                    className="hero-token inline-block whitespace-pre"
                  >
                    {token}
                  </span>
                ))}
              </span>
            </div>
          </h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.35 }}
            className="mx-auto mt-8 max-w-2xl text-base leading-relaxed text-[#F8FAFC]/80 sm:text-lg"
          >
            {t.hero.supporting}
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.45 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <MagneticButton to="/schemes" variant="primary" className="gap-2 px-6 py-3.5 text-sm">
              <span>{t.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MagneticButton>
            <MagneticButton to="/eligibility" variant="outline-dark" className="px-6 py-3.5 text-sm">
              {t.hero.secondaryCta}
            </MagneticButton>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
