import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  Compass,
  FileCheck2,
  Scale,
  Sparkles,
} from 'lucide-react'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { fetchVerifiedSchemes } from '../../services/apiClient'
import { prefetchRouteChunk } from '../../utils/routePrefetch'
import type { VerifiedSchemeSummary } from '../../types'
import { MagneticButton } from '../ui/MagneticButton'

gsap.registerPlugin(ScrollTrigger)

const FALLBACK_PREVIEW_SCHEME: Pick<
  VerifiedSchemeSummary,
  'slug' | 'title' | 'ministry_name' | 'benefits_summary' | 'application_deadline' | 'state_or_ut'
> = {
  slug: 'central-pm-usp-csss',
  title: 'PM-USP Central Sector Scheme of Scholarship',
  ministry_name: 'Department of Higher Education, Govt. of India',
  benefits_summary: 'Verified direct financial assistance per National Scholarship Portal norms',
  application_deadline: 'See official portal schedule',
  state_or_ut: null,
}

export function HeroSection() {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const stackRef = useRef<HTMLDivElement | null>(null)
  const [featuredScheme, setFeaturedScheme] = useState(FALLBACK_PREVIEW_SCHEME)
  const [catalogTotal, setCatalogTotal] = useState<number | null>(null)

  const isIndic = language === 'te' || language === 'hi'

  useEffect(() => {
    const controller = new AbortController()
    void fetchVerifiedSchemes({}, controller.signal).then((res) => {
      if (controller.signal.aborted) return
      if (res.ok && res.data && res.data.items.length > 0) {
        setCatalogTotal(res.data.total ?? res.data.items.length)
        const first = res.data.items[0]
        setFeaturedScheme({
          slug: first.slug,
          title: first.title,
          ministry_name: first.ministry_name,
          benefits_summary: first.benefits_summary,
          application_deadline: first.application_deadline,
          state_or_ut: first.state_or_ut,
        })
      }
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    const stack = stackRef.current
    if (!section || !stack) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-stagger-in',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.56,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform',
        },
      )

      // Signature Scroll Transformation: separated skewed layers resolve into aligned clarity grid
      const layers = stack.querySelectorAll('.hero-intel-layer')
      if (layers.length >= 4) {
        gsap.to(layers[0], {
          x: 0,
          y: 0,
          rotate: 0,
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.65,
          },
        })
        gsap.fromTo(
          layers[1],
          { x: 18, y: 8 },
          {
            x: 0,
            y: -6,
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.65,
            },
          },
        )
        gsap.fromTo(
          layers[2],
          { x: -10, y: 12 },
          {
            x: 0,
            y: -10,
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.65,
            },
          },
        )
        gsap.fromTo(
          layers[3],
          { x: 14, y: 16 },
          {
            x: 0,
            y: -14,
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.65,
            },
          },
        )
      }
    }, sectionRef)

    return () => ctx.revert()
  }, [prefersReducedMotion, language])

  return (
    <section
      ref={sectionRef}
      aria-label="JANASATHI AI Intelligence Transformation Hero"
      className="relative overflow-hidden border-b border-[#0B1528]/10 bg-[#F8FAFC] text-[#0B1528]"
    >
      {/* Subtle architectural radial glow + diagonal Midnight Navy wedge under product stack */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 72% 45%, rgba(4, 120, 87, 0.085) 0%, rgba(248, 250, 252, 0) 62%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 right-[-10%] hidden h-[58%] w-[52%] -rotate-6 rounded-[48px] bg-[#0B1528] opacity-[0.97] lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-[6%] hidden h-[34%] w-[40%] -rotate-6 rounded-[40px] bg-[#047857]/30 blur-2xl lg:block"
      />

      <div className="relative z-10 mx-auto max-w-[1400px] px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-10 lg:pb-16 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Editorial Typography & Core Actions */}
          <div className="space-y-7 lg:col-span-6">
            <p className="hero-stagger-in inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
              <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
              <span>Citizen Intelligence for Scholarships</span>
            </p>

            <h1
              className={`hero-stagger-in font-bold tracking-tight text-[#0B1528] ${
                isIndic
                  ? 'font-display text-[clamp(2.3rem,4.5vw,3.9rem)] leading-[1.18]'
                  : 'font-editorial text-[clamp(3.15rem,5.9vw,5.65rem)] leading-[0.95]'
              }`}
            >
              <span className="block">{t.hero.line1}</span>
              <span className="mt-1 block">
                {language === 'en' ? (
                  <>
                    Possibilities <span className="italic text-[#047857]">begin.</span>
                  </>
                ) : (
                  <span className="text-[#047857]">{t.hero.line2}</span>
                )}
              </span>
            </h1>

            <p className="hero-stagger-in max-w-xl text-base leading-relaxed text-[#0B1528]/75 sm:text-lg">
              Find direct scholarships and education loan support. Understand your eligibility rule by rule. Prepare documents with clarity.
            </p>

            <div className="hero-stagger-in flex flex-wrap items-center gap-3.5 pt-1">
              <MagneticButton
                to="/schemes"
                variant="primary"
                onClick={() => prefetchRouteChunk('/schemes')}
                className="px-6 py-3.5 text-sm font-semibold"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </MagneticButton>

              <MagneticButton
                to="/eligibility"
                variant="secondary"
                onClick={() => prefetchRouteChunk('/eligibility')}
                className="px-6 py-3.5 text-sm font-semibold"
              >
                <span>{t.hero.secondaryCta}</span>
              </MagneticButton>
            </div>

            {/* Clean Architectural Anchor Strip (Matches Concept Boards 01 & 02 Bottom Hero) */}
            <div className="hero-stagger-in grid grid-cols-1 gap-4 border-t border-[#0B1528]/10 pt-6 sm:grid-cols-3">
              <Link
                to="/schemes"
                className="group flex items-start gap-3 rounded-xl p-1.5 transition-colors hover:bg-[#047857]/[0.04]"
              >
                <Compass className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-bold text-[#0B1528] group-hover:text-[#047857]">
                    Discover
                  </p>
                  <p className="text-xs text-[#0B1528]/65 tabular-nums">
                    {catalogTotal ? `${catalogTotal} verified official schemes` : 'Verified official schemes'}
                  </p>
                </div>
              </Link>

              <Link
                to="/eligibility"
                className="group flex items-start gap-3 rounded-xl p-1.5 transition-colors hover:bg-[#047857]/[0.04]"
              >
                <Scale className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-bold text-[#0B1528] group-hover:text-[#047857]">
                    Evaluate
                  </p>
                  <p className="text-xs text-[#0B1528]/65">Rule-by-rule reasoning</p>
                </div>
              </Link>

              <Link
                to="/documents"
                className="group flex items-start gap-3 rounded-xl p-1.5 transition-colors hover:bg-[#047857]/[0.04]"
              >
                <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-bold text-[#0B1528] group-hover:text-[#047857]">
                    Prepare
                  </p>
                  <p className="text-xs text-[#0B1528]/65">Documents &amp; readiness</p>
                </div>
              </Link>
            </div>
          </div>

          {/* Right Column: Layered Interactive Product Composition (Concept Board Layout) */}
          <div className="hero-stagger-in relative lg:col-span-6 lg:pl-4">
            <div ref={stackRef} className="relative mx-auto max-w-[540px] space-y-3.5">
              {/* Explicit Demo Banner & 5-Stage Product Intelligence Chain */}
              <div className="space-y-2 px-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0B1528]/15 bg-[#F8FAFC] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0B1528]/75 shadow-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                    <span>Example Flow · Illustrative Preview</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#047857]">
                    Complexity → Clarity
                  </span>
                </div>
                <p className="text-[11px] font-medium leading-relaxed text-[#0B1528]/65">
                  Fragmented information → Structured intelligence → Personalized opportunities → Preparation roadmap → Application readiness
                </p>
              </div>

              {/* Layer 1: Primary Scheme Record Card */}
              <div className="hero-intel-layer relative z-20 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 text-[#0B1528] shadow-[0_18px_40px_-14px_rgba(11,21,40,0.22)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center rounded-full bg-[#047857]/[0.1] px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]">
                      {featuredScheme.state_or_ut || 'Government of India'}
                    </span>
                    <h2 className="font-display text-lg font-bold leading-snug text-[#0B1528]">
                      {featuredScheme.title}
                    </h2>
                  </div>
                  <Link
                    to={`/schemes/${featuredScheme.slug}`}
                    aria-label="Inspect featured scholarship preview"
                    className="rounded-lg border border-[#0B1528]/12 p-2 text-[#0B1528]/65 hover:border-[#047857] hover:text-[#047857]"
                  >
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>

                <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#0B1528]/75">
                  {featuredScheme.benefits_summary}
                </p>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#0B1528]/10 pt-3 text-xs text-[#0B1528]/70">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                    <span>{featuredScheme.application_deadline}</span>
                  </span>
                  <Link
                    to={`/schemes/${featuredScheme.slug}`}
                    className="font-semibold text-[#047857] hover:underline"
                  >
                    View official details →
                  </Link>
                </div>
              </div>

              {/* Layer 2 & Layer 3: Asymmetric Overlapping Rule + Readiness Panels */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Link
                  to="/eligibility"
                  className="hero-intel-layer group relative z-10 block rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-4 shadow-[0_14px_32px_-12px_rgba(11,21,40,0.2)] transition-colors hover:border-[#047857]"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-display text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                      Eligibility Check
                    </p>
                    <span className="rounded-full bg-[#047857] px-2 py-0.5 text-[10px] font-semibold text-[#F8FAFC]">
                      Rule Engine
                    </span>
                  </div>
                  <ul className="mt-3 space-y-2 text-xs text-[#0B1528]/85">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                      <span>Domicile &amp; Category Matched</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                      <span>Academic Threshold Verified</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                      <span>Income Boundary Evaluated</span>
                    </li>
                  </ul>
                </Link>

                <Link
                  to="/documents"
                  className="hero-intel-layer group relative z-10 block rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-4 shadow-[0_14px_32px_-12px_rgba(11,21,40,0.2)] transition-colors hover:border-[#047857]"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-display text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                      Document Readiness
                    </p>
                    <span className="font-display text-xs font-bold text-[#047857] tabular-nums">
                      Demo Checklist
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#0B1528]/10">
                    <div className="h-full w-3/4 rounded-full bg-[#047857]" />
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#0B1528]/75">
                    Income, Bonafide &amp; Marksheet checks map directly to mandatory portal requirements.
                  </p>
                </Link>
              </div>

              {/* Layer 4: Grounded AI Guidance Next Step Pill */}
              <Link
                to="/assistant"
                className="hero-intel-layer flex items-center justify-between gap-3 rounded-xl border border-[#047857]/30 bg-[#F8FAFC] px-4 py-3 shadow-[0_12px_28px_-10px_rgba(11,21,40,0.2)] transition-colors hover:border-[#047857]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#047857] text-[#F8FAFC]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0B1528]">Multilingual AI Guidance</p>
                    <p className="truncate text-xs text-[#0B1528]/70">
                      Next action &amp; official citations in EN · తెలుగు · हिन्दी
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
