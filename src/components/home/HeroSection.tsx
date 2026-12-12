import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, CheckCircle2, FileWarning } from 'lucide-react'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { MagneticButton } from '../ui/MagneticButton'
import { GravitationalDustCanvas } from './GravitationalDustCanvas'

gsap.registerPlugin(ScrollTrigger)

const INCOMING_DOCS = [
  {
    id: 'in-1',
    title: 'Fee Reimbursement Circular',
    subtitle: 'AP Jnanabhumi · AY Rule Clause 4',
    status: 'PENDING',
    pos: 'left-[2%] top-[9%]',
    tilt: '-rotate-6',
  },
  {
    id: 'in-2',
    title: 'Income & Caste Verification',
    subtitle: 'MeeSeva Annex · Boundary Check',
    status: 'INCOMPLETE',
    pos: 'left-[3%] bottom-[13%]',
    tilt: 'rotate-6',
  },
] as const

const EMERGING_GUIDANCE = [
  { label: 'ELIGIBILITY CHECKED', detail: 'Rule-by-rule verification', pos: 'right-[1%] top-[7%]' },
  { label: 'CHECKLIST READY', detail: 'Mandatory paperwork mapped', pos: 'right-[0%] top-[33%]' },
  { label: 'NEXT STEP CLEAR', detail: 'Verified official portals', pos: 'right-[2%] bottom-[22%]' },
  { label: 'APPLICATION GUIDANCE', detail: 'English, తెలుగు & हिन्दी', pos: 'right-[6%] bottom-[4%]' },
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
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power3.out',
        },
      )

      // Incoming papers visibly bend, rotate, and curve inward toward the gravitational horizon
      gsap.fromTo(
        '.hero-doc-float',
        { transformPerspective: 900, rotateY: 8, rotateX: 0, x: 0, y: 0 },
        {
          y: -14,
          x: 34,
          rotateY: 24,
          rotateX: 7,
          rotate: 4,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          stagger: 0.55,
          ease: 'sine.inOut',
        },
      )

      gsap.to('.hero-guidance-float', {
        y: -9,
        x: -7,
        duration: 4.1,
        repeat: -1,
        yoyo: true,
        stagger: 0.35,
        ease: 'sine.inOut',
      })

      // Smooth reversible horizontal typography separation on scroll
      gsap.to(line1El, {
        x: '-13vw',
        opacity: 0.22,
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
        x: '13vw',
        opacity: 0.22,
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
        scale: 1.09,
        y: -34,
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
      {/* Multi-depth particle field spiraling toward the black-hole focal horizon */}
      <div className="pointer-events-none absolute inset-0 opacity-75">
        <GravitationalDustCanvas
          centerXRatio={0.72}
          centerYRatio={0.47}
          reducedMotion={prefersReducedMotion}
        />
      </div>

      {/* Seamless ambient gravitational halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 73% 47%, rgba(4, 120, 87, 0.22) 0%, rgba(11, 21, 40, 0.72) 48%, rgba(11, 21, 40, 0.98) 100%)',
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 items-center px-4 py-10 sm:px-6 lg:px-10 lg:py-12">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-4">
          {/* Left 45% (5 cols): Editorial Two-Line Display Headline + Elevated CTAs */}
          <div className="relative z-20 space-y-7 lg:col-span-5">
            <h1
              className={`hero-reveal-item font-bold tracking-tight ${
                isIndic
                  ? 'font-display text-[clamp(2.35rem,4.4vw,3.8rem)] leading-[1.2]'
                  : 'font-editorial text-[clamp(3.25rem,5.4vw,5.35rem)] leading-[0.96]'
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

            <div className="hero-reveal-item flex flex-wrap items-center gap-4 pt-2">
              <MagneticButton
                to="/schemes"
                variant="primary"
                className="gap-2.5 px-8 py-4 text-base font-bold shadow-[0_12px_34px_rgba(4,120,87,0.34)] hover:shadow-[0_14px_38px_rgba(4,120,87,0.48)]"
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

          {/* Right 55% (7 cols): Expanded Frameless Volumetric Black-Hole Horizon */}
          <div className="hero-reveal-item relative lg:col-span-7">
            <div
              ref={visualRef}
              className="relative mx-auto aspect-[16/10] w-full max-w-[820px]"
              style={{
                transform: prefersReducedMotion
                  ? undefined
                  : `perspective(1200px) rotateY(${parallax.x * 2.4}deg) rotateX(${-parallax.y * 2}deg)`,
                transition: 'transform 180ms ease-out',
              }}
            >
              {/* Upgraded 16:9 volumetric singularity overflowing dynamically right without clipping overlay cards */}
              <img
                src="/assets/visuals/emerald-black-hole.webp"
                alt="Volumetric emerald gravitational black hole transforming citizen circulars into clear guidance"
                className="h-full w-full scale-[1.14] object-cover object-center opacity-100 lg:translate-x-8"
                style={{
                  WebkitMaskImage:
                    'radial-gradient(ellipse 68% 66% at 54% 50%, black 42%, transparent 90%)',
                  maskImage:
                    'radial-gradient(ellipse 68% 66% at 54% 50%, black 42%, transparent 90%)',
                  transform: prefersReducedMotion
                    ? undefined
                    : `scale(1.16) translate(${32 + parallax.x * -14}px, ${parallax.y * -10}px)`,
                  transition: 'transform 220ms ease-out',
                }}
              />

              {/* Perspective Folded Circular Papers Moving Into Horizon */}
              {INCOMING_DOCS.map((doc) => (
                <div
                  key={doc.id}
                  aria-hidden="true"
                  className={`hero-doc-float hidden sm:block absolute w-52 overflow-hidden rounded-xl border border-[#F8FAFC]/30 bg-[#F8FAFC] p-3.5 text-[#0B1528] shadow-[0_20px_50px_rgba(11,21,40,0.65)] ${doc.pos} ${doc.tilt}`}
                  style={{
                    transform: prefersReducedMotion
                      ? undefined
                      : `perspective(820px) rotateY(14deg) translate(${parallax.x * 16}px, ${parallax.y * 12}px)`,
                  }}
                >
                  {/* Folded corner ear accent strictly using navy-tinted Porcelain */}
                  <span
                    className="pointer-events-none absolute right-0 top-0 h-4 w-4 bg-[#0B1528]/10"
                    style={{ clipPath: 'polygon(0 0, 100% 100%, 0 100%)' }}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-bold text-[#0B1528]">
                        {doc.title}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-[#0B1528]/60">
                        {doc.subtitle}
                      </span>
                    </div>
                    <FileWarning className="h-4 w-4 shrink-0 text-[#0B1528]/70" />
                  </div>
                  <div className="mt-2.5 space-y-1 opacity-25">
                    <div className="h-1.5 w-full rounded bg-[#0B1528]" />
                    <div className="h-1.5 w-2/3 rounded bg-[#0B1528]" />
                  </div>
                  <span className="mt-2.5 inline-block rounded border border-dashed border-[#0B1528]/75 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                    {doc.status}
                  </span>
                </div>
              ))}

              {/* Organized Emerald-Rimmed Guidance Panels Emerging Opposite Side */}
              {EMERGING_GUIDANCE.map((card, i) => (
                <div
                  key={card.label}
                  className={`hero-guidance-float hidden sm:flex absolute items-center gap-3 rounded-xl border border-[#047857]/85 bg-[#0B1528]/90 px-4 py-3 text-[#F8FAFC] shadow-[0_18px_40px_rgba(11,21,40,0.65)] backdrop-blur-md ${card.pos}`}
                  style={{
                    transform: prefersReducedMotion
                      ? undefined
                      : `translate(${parallax.x * (-13 - i * 2)}px, ${parallax.y * (-9 - i)}px)`,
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

              {/* Mobile Guidance Chips */}
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:hidden">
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
