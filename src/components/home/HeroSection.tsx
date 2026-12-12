import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLanguage, useMotionPreference } from '../../context/contextStore'

gsap.registerPlugin(ScrollTrigger)

interface HeroSectionProps {
  introActive: boolean
}

function SplitAnimatedText({
  text,
  charClass,
  prefersReducedMotion,
  wordLevelOnly,
}: {
  text: string
  charClass: string
  prefersReducedMotion: boolean
  wordLevelOnly: boolean
}) {
  if (prefersReducedMotion) {
    return <span>{text}</span>
  }

  const words = text.split(' ')
  if (wordLevelOnly) {
    // Preserve intact Unicode conjuncts and vowel marks for Telugu & Hindi
    return (
      <span aria-hidden="true">
        {words.map((word, idx) => (
          <span key={`${word}-${idx}`} className={`${charClass} inline-block will-change-transform`}>
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </span>
        ))}
      </span>
    )
  }

  return (
    <span aria-hidden="true">
      {words.map((word, wordIdx) => (
        <span key={`${word}-${wordIdx}`} className="inline-block whitespace-nowrap">
          {Array.from(word).map((char, charIdx) => (
            <span
              key={`${wordIdx}-${charIdx}`}
              className={`${charClass} inline-block will-change-transform`}
            >
              {char}
            </span>
          ))}
          {wordIdx < words.length - 1 ? <span>&nbsp;</span> : null}
        </span>
      ))}
    </span>
  )
}

export function HeroSection({ introActive }: HeroSectionProps) {
  const { t, language } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement>(null)
  const line1Ref = useRef<HTMLDivElement>(null)
  const line2Ref = useRef<HTMLDivElement>(null)
  const supportRef = useRef<HTMLParagraphElement>(null)
  const scrollCueRef = useRef<HTMLDivElement>(null)

  // Staggered editorial character / word entrance on hero reveal
  useEffect(() => {
    const section = sectionRef.current
    if (!section || prefersReducedMotion || introActive) return

    const ctx = gsap.context(() => {
      gsap.from('.hero-char', {
        y: 44,
        opacity: 0,
        duration: 0.85,
        stagger: language === 'en' ? 0.022 : 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })

      gsap.from([supportRef.current, scrollCueRef.current], {
        y: 20,
        opacity: 0,
        duration: 0.85,
        delay: 0.35,
        stagger: 0.14,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      })
    }, section)

    return () => ctx.revert()
  }, [introActive, prefersReducedMotion, language])

  // Reversible scroll-driven opposing horizontal glide + letter dispersion
  useEffect(() => {
    const section = sectionRef.current
    const l1 = line1Ref.current
    const l2 = line2Ref.current
    if (!section || !l1 || !l2 || prefersReducedMotion) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 72px',
          end: 'bottom top',
          scrub: 0.75,
        },
      })

      tl.to(
        l1,
        {
          x: '-30vw',
          opacity: 0.08,
          letterSpacing: language === 'en' ? '0.06em' : '0',
          ease: 'none',
        },
        0,
      )
        .to(
          l2,
          {
            x: '30vw',
            opacity: 0.08,
            letterSpacing: language === 'en' ? '0.06em' : '0',
            ease: 'none',
          },
          0,
        )
        .to(
          [supportRef.current, scrollCueRef.current],
          {
            y: -32,
            opacity: 0,
            ease: 'none',
          },
          0,
        )
    }, section)

    return () => ctx.revert()
  }, [prefersReducedMotion, language])

  const useWordLevelFallback = language !== 'en'

  return (
    <section
      ref={sectionRef}
      aria-label="Hero"
      className="relative flex min-h-[calc(100vh-4.5rem)] w-full flex-col justify-between overflow-x-clip bg-[#351016] px-4 py-10 sm:px-8 sm:py-12"
    >
      {/* Subtle architectural hairline backdrop */}
      <div className="editorial-hairline-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[#A52E36]/40" />

      {/* Top Architectural Index Row */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between border-b border-[#A52E36]/30 pb-4 text-[11px] font-bold uppercase tracking-[0.22em] text-[#FFB29D]/80">
        <span>01 / {t.brandName}</span>
        <span className="hidden text-[#FF806A] sm:inline">{t.tagline}</span>
        <span>RACK IT UP 2026</span>
      </div>

      {/* Center Monumental Typography */}
      <div className="relative z-10 mx-auto my-auto flex max-w-6xl flex-col items-center py-12 text-center">
        <h1
          aria-label={`${t.hero.line1} ${t.hero.line2}`}
          className="font-display text-[2.65rem] font-extrabold leading-[1.03] tracking-tight text-[#FFE5DE] sm:text-6xl md:text-7xl lg:text-[6rem] lg:leading-[0.98]"
        >
          <div ref={line1Ref} className="will-change-transform">
            <SplitAnimatedText
              text={t.hero.line1}
              charClass="hero-char"
              prefersReducedMotion={prefersReducedMotion}
              wordLevelOnly={useWordLevelFallback}
            />
          </div>
          <div ref={line2Ref} className="mt-2 text-[#FFB29D] will-change-transform sm:mt-4">
            <SplitAnimatedText
              text={t.hero.line2}
              charClass="hero-char"
              prefersReducedMotion={prefersReducedMotion}
              wordLevelOnly={useWordLevelFallback}
            />
          </div>
        </h1>

        <p
          ref={supportRef}
          className="mt-8 max-w-xl text-base font-normal leading-relaxed text-[#FFB29D]/90 sm:text-xl"
        >
          {t.hero.supporting}
        </p>
      </div>

      {/* Bottom Minimal Vertical Hairline Scroll Indicator */}
      <div
        ref={scrollCueRef}
        className="relative z-10 mx-auto flex flex-col items-center gap-3 pb-2 text-[#FFB29D]/80"
      >
        <span className="text-[10px] font-bold uppercase tracking-[0.26em]">
          {t.hero.scrollIndicator}
        </span>
        <div className="relative h-10 w-px overflow-hidden bg-[#A52E36]/45">
          <div
            className={`absolute inset-x-0 top-0 h-4 bg-[#FF806A] ${
              prefersReducedMotion ? '' : 'animate-[bounce_2s_infinite]'
            }`}
          />
        </div>
      </div>
    </section>
  )
}
