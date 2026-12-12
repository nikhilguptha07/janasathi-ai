import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, CheckCircle2, FileWarning } from 'lucide-react'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { MagneticButton } from '../ui/MagneticButton'

gsap.registerPlugin(ScrollTrigger)

const INCOMING_DOCS = [
  { id: 'in-1', title: 'Fee Reimbursement Circular', status: 'PENDING', pos: 'left-[2%] top-[10%] -rotate-6' },
  { id: 'in-2', title: 'Income & Caste Rules', status: 'INCOMPLETE', pos: 'left-[4%] bottom-[14%] rotate-5' },
] as const

const EMERGING_GUIDANCE = [
  { label: 'ELIGIBILITY CHECKED', detail: 'Rule-by-rule evaluation', pos: 'right-[2%] top-[8%]' },
  { label: 'CHECKLIST READY', detail: 'Verified mandatory paperwork', pos: 'right-[0%] top-[34%]' },
  { label: 'NEXT STEP CLEAR', detail: 'Priority portal actions', pos: 'right-[2%] bottom-[22%]' },
  { label: 'APPLICATION GUIDANCE', detail: 'English, తెలుగు & हिन्दी', pos: 'right-[7%] bottom-[4%]' },
] as const

const HERO_CAPABILITY_STRIP = [
  { code: '01', label: 'Verified Schemes', detail: '9 Central & AP records', to: '/schemes' },
  { code: '02', label: 'Deterministic Eligibility', detail: 'Transparent rule evaluation', to: '/eligibility' },
  { code: '03', label: 'Document Readiness', detail: 'In-memory certificate check', to: '/documents' },
  { code: '04', label: 'Multilingual Copilot', detail: 'Grounded official portals', to: '/assistant' },
] as const

export function HeroSection() {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const line1Ref = useRef<HTMLDivElement | null>(null)
  const line2Ref = useRef<HTMLDivElement | null>(null)
  const visualRef = useRef<HTMLDivElement | null>(null)
  const [parallax, setParallax] = useState({ x: 0, y: 0 })

  const isIndic = language === 'te' || language === 'hi'

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    const line1El = line1Ref.current
    const line2El = line2Ref.current
    if (!section || !line1El || !line2El) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-reveal-item',
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
        },
      )

      // Continuous subtle gravitational drift of incoming documents toward event horizon
      gsap.to('.hero-doc-float', {
        y: -10,
        x: 8,
        duration: 3.4,
        repeat: -1,
        yoyo: true,
        stagger: 0.6,
        ease: 'sine.inOut',
      })

      gsap.to('.hero-guidance-float', {
        y: 8,
        duration: 3.8,
        repeat: -1,
        yoyo: true,
        stagger: 0.4,
        ease: 'sine.inOut',
      })

      // Reversible scroll choreography
      gsap.to(line1El, {
        x: '-12vw',
        opacity: 0.25,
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
        x: '12vw',
        opacity: 0.25,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.65,
          invalidateOnRefresh: true,
        },
      })

      gsap.to(visualRef.current, {
        scale: 1.07,
        y: -28,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.7,
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [prefersReducedMotion, language])

  const handleMouseMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion || !sectionRef.current) return
    const rect = sectionRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    setParallax({ x, y })
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={handleMouseMove}
      onPointerLeave={() => setParallax({ x: 0, y: 0 })}
      aria-label="JANASATHI AI Hero"
      className="relative flex min-h-[calc(100vh-4.25rem)] w-full flex-col justify-between overflow-hidden bg-[#0B1528] text-[#F8FAFC]"
    >
      {/* Seamless Full-Screen Atmospheric Radial Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 73% 46%, rgba(4, 120, 87, 0.24) 0%, rgba(11, 21, 40, 0.9) 46%, rgba(11, 21, 40, 1) 100%)',
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 items-center px-4 py-10 sm:px-6 lg:px-10 lg:py-12">
        <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-4">
          {/* Left 45% (5 cols): Editorial Serif Headline (2-line desktop target) + Prominent CTAs */}
          <div className="relative z-20 space-y-6 lg:col-span-5">
            <h1
              className={`hero-reveal-item font-bold tracking-tight ${
                isIndic
                  ? 'font-display text-[clamp(2.3rem,4.4vw,3.75rem)] leading-[1.2]'
                  : 'font-editorial text-[clamp(3.15rem,5.2vw,5.1rem)] leading-[0.98]'
              }`}
            >
              <div ref={line1Ref} className="will-change-transform text-[#F8FAFC] lg:whitespace-nowrap">
                {t.hero.line1}
              </div>

              <div
                ref={line2Ref}
                className={`mt-1.5 will-change-transform lg:whitespace-nowrap ${
                  isIndic ? '' : 'italic font-semibold'
                }`}
                style={{
                  color: 'color-mix(in srgb, #047857 52%, #F8FAFC 48%)',
                }}
              >
                {t.hero.line2}
              </div>
            </h1>

            <p className="hero-reveal-item max-w-lg text-base leading-relaxed text-[#F8FAFC]/85 sm:text-lg">
              {t.hero.supporting}
            </p>

            <div className="hero-reveal-item flex flex-wrap items-center gap-4 pt-3">
              <MagneticButton
                to="/schemes"
                variant="primary"
                className="gap-2.5 px-8 py-4 text-base font-bold shadow-lg"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </MagneticButton>

              <MagneticButton
                to="/eligibility"
                variant="outline-dark"
                className="px-7 py-4 text-base font-semibold"
              >
                {t.hero.secondaryCta}
              </MagneticButton>
            </div>
          </div>

          {/* Right 55% (7 cols): Seamless Borderless Enlarged Cinematic Black Hole Stage */}
          <div className="hero-reveal-item relative lg:col-span-7">
            <div
              ref={visualRef}
              className="relative mx-auto aspect-[16/11] w-full max-w-[920px] lg:-mr-10 lg:scale-[1.08]"
              style={{
                transform: prefersReducedMotion
                  ? undefined
                  : `perspective(1200px) rotateY(${parallax.x * 2.5}deg) rotateX(${-parallax.y * 2}deg)`,
                transition: 'transform 180ms ease-out',
              }}
            >
              {/* Borderless Feathered Black Hole directly integrated into Navy canvas */}
              <img
                src="/assets/visuals/emerald-black-hole.webp"
                alt="Cinematic emerald gravitational black hole transforming citizen paperwork into clear guidance"
                className="h-full w-full object-cover object-center opacity-100"
                style={{
                  WebkitMaskImage:
                    'radial-gradient(ellipse 68% 66% at 58% 50%, black 42%, transparent 88%)',
                  maskImage:
                    'radial-gradient(ellipse 68% 66% at 58% 50%, black 42%, transparent 88%)',
                  transform: prefersReducedMotion
                    ? undefined
                    : `scale(1.1) translate(${parallax.x * -12}px, ${parallax.y * -8}px)`,
                  transition: 'transform 220ms ease-out',
                }}
              />

              {/* Larger Perspective Floating Documents Moving Toward Horizon */}
              {INCOMING_DOCS.map((doc) => (
                <div
                  key={doc.id}
                  aria-hidden="true"
                  className={`hero-doc-float hidden sm:block absolute w-48 rounded-xl border border-[#F8FAFC]/25 bg-[#F8FAFC] p-3.5 text-[#0B1528] shadow-2xl md:w-52 ${doc.pos}`}
                  style={{
                    transform: prefersReducedMotion
                      ? undefined
                      : `perspective(800px) rotateY(10deg) translate(${parallax.x * 16}px, ${parallax.y * 12}px)`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-[#0B1528]">{doc.title}</span>
                    <FileWarning className="h-4 w-4 shrink-0 text-[#0B1528]/70" />
                  </div>
                  <div className="mt-2 space-y-1 opacity-30">
                    <div className="h-1.5 w-full rounded bg-[#0B1528]" />
                    <div className="h-1.5 w-3/5 rounded bg-[#0B1528]" />
                  </div>
                  <span className="mt-2.5 inline-block rounded border border-dashed border-[#0B1528]/70 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                    {doc.status}
                  </span>
                </div>
              ))}

              {/* Organized Guidance Panels Emerging Opposite Side */}
              {EMERGING_GUIDANCE.map((card, i) => (
                <div
                  key={card.label}
                  className={`hero-guidance-float hidden sm:flex absolute items-center gap-3 rounded-xl border border-[#047857]/80 bg-[#0B1528]/92 px-4 py-3 text-[#F8FAFC] shadow-2xl backdrop-blur-md ${card.pos}`}
                  style={{
                    transform: prefersReducedMotion
                      ? undefined
                      : `translate(${parallax.x * (-12 - i * 2)}px, ${parallax.y * (-8 - i)}px)`,
                  }}
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#047857] text-[#F8FAFC]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="whitespace-nowrap text-xs font-bold tracking-wider text-[#F8FAFC]">
                      {card.label}
                    </p>
                    <p className="whitespace-nowrap text-xs text-[#F8FAFC]/75">
                      {card.detail}
                    </p>
                  </div>
                </div>
              ))}

              {/* Compact Mobile Guidance Chips inside Stage */}
              <div className="mt-2 flex flex-wrap justify-center gap-2 sm:hidden">
                {EMERGING_GUIDANCE.slice(0, 2).map((card) => (
                  <span
                    key={card.label}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#047857]/75 bg-[#0B1528]/90 px-3 py-1.5 text-xs font-semibold text-[#F8FAFC]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                    <span>{card.label}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Compact Capability Strip */}
      <div className="relative z-10 border-t border-[#F8FAFC]/12 bg-[#0B1528]/95">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 divide-y divide-[#F8FAFC]/10 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          {HERO_CAPABILITY_STRIP.map((cap) => (
            <Link
              key={cap.code}
              to={cap.to}
              className="group flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#F8FAFC]/[0.05] lg:px-8"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#047857]">{cap.code}</span>
                  <p className="truncate font-display text-sm font-semibold text-[#F8FAFC] group-hover:underline group-hover:decoration-[#047857] group-hover:underline-offset-4">
                    {cap.label}
                  </p>
                </div>
                <p className="mt-0.5 truncate text-xs text-[#F8FAFC]/65">{cap.detail}</p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[#F8FAFC]/50 transition-transform group-hover:translate-x-1 group-hover:text-[#047857]"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
