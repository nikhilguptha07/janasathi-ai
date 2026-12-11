import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown } from 'lucide-react'
import { useLanguage, useMotionPreference } from '../../context/contextStore'

gsap.registerPlugin(ScrollTrigger)

interface HeroSectionProps {
  introActive: boolean
}

function SplitAnimatedText({
  text,
  charClass,
  prefersReducedMotion,
}: {
  text: string
  charClass: string
  prefersReducedMotion: boolean
}) {
  if (prefersReducedMotion) {
    return <span>{text}</span>
  }

  const words = text.split(' ')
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

  // Staggered letter reveal on mount / intro completion
  useEffect(() => {
    const section = sectionRef.current
    if (!section || prefersReducedMotion || introActive) return

    const ctx = gsap.context(() => {
      gsap.from('.hero-char', {
        y: 38,
        opacity: 0,
        duration: 0.78,
        stagger: 0.022,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })

      gsap.from([supportRef.current, scrollCueRef.current], {
        y: 18,
        opacity: 0,
        duration: 0.8,
        delay: 0.35,
        stagger: 0.12,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      })
    }, section)

    return () => ctx.revert()
  }, [introActive, prefersReducedMotion, language])

  // Reversible horizontal opposing scroll animation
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
          scrub: 0.65,
        },
      })

      tl.to(
        l1,
        {
          x: '-32vw',
          opacity: 0.08,
          ease: 'none',
        },
        0,
      )
        .to(
          l2,
          {
            x: '32vw',
            opacity: 0.08,
            ease: 'none',
          },
          0,
        )
        .to(
          [supportRef.current, scrollCueRef.current],
          {
            y: -28,
            opacity: 0,
            ease: 'none',
          },
          0,
        )
    }, section)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  const useWordLevelFallback = language !== 'en'

  return (
    <section
      ref={sectionRef}
      aria-label="Hero"
      className="relative flex min-h-[calc(100vh-4.5rem)] w-full flex-col items-center justify-center overflow-x-clip bg-[#351016] px-4 py-20 text-center sm:px-8"
    >
      {/* Subtle architectural background geometry */}
      <div className="editorial-hairline-grid pointer-events-none absolute inset-0 opacity-45" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[#A52E36]/40" />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center">
        <p className="mb-6 rounded-full border border-[#A52E36]/60 bg-[#351016]/85 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FFB29D]">
          JANASATHI AI · {t.tagline}
        </p>

        <h1
          aria-label={`${t.hero.line1} ${t.hero.line2}`}
          className="font-display text-4xl font-extrabold tracking-tight text-[#FFE5DE] sm:text-6xl md:text-7xl lg:text-[5.5rem] lg:leading-[1.03]"
        >
          <div ref={line1Ref} className="will-change-transform">
            {useWordLevelFallback ? (
              <span className="hero-char inline-block">{t.hero.line1}</span>
            ) : (
              <SplitAnimatedText
                text={t.hero.line1}
                charClass="hero-char"
                prefersReducedMotion={prefersReducedMotion}
              />
            )}
          </div>
          <div ref={line2Ref} className="mt-2 text-[#FFB29D] will-change-transform sm:mt-3">
            {useWordLevelFallback ? (
              <span className="hero-char inline-block">{t.hero.line2}</span>
            ) : (
              <SplitAnimatedText
                text={t.hero.line2}
                charClass="hero-char"
                prefersReducedMotion={prefersReducedMotion}
              />
            )}
          </div>
        </h1>

        <p
          ref={supportRef}
          className="mt-8 max-w-xl text-base font-normal leading-relaxed text-[#FFB29D]/90 sm:text-xl"
        >
          {t.hero.supporting}
        </p>
      </div>

      {/* Minimal Scroll to Explore Indicator */}
      <div
        ref={scrollCueRef}
        className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-[#FFB29D]/80"
      >
        <span className="text-[11px] font-semibold uppercase tracking-[0.22em]">
          {t.hero.scrollIndicator}
        </span>
        <div className="flex h-8 w-5 items-start justify-center rounded-full border border-[#A52E36] p-1">
          <ArrowDown
            className={`h-3 w-3 text-[#FF806A] ${prefersReducedMotion ? '' : 'animate-bounce'}`}
            aria-hidden="true"
          />
        </div>
      </div>
    </section>
  )
}
