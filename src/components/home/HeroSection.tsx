import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCheck2,
  Scale,
  ShieldCheck,
} from 'lucide-react'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { fetchVerifiedSchemes } from '../../services/apiClient'
import { prefetchRouteChunk } from '../../utils/routePrefetch'
import type { VerifiedSchemeSummary } from '../../types'
import { EngravedIrisSpecimen } from '../brand/EngravedIrisArtwork'
import { MagneticButton } from '../ui/MagneticButton'

gsap.registerPlugin(ScrollTrigger)

const FALLBACK_PREVIEW_SCHEME: Pick<
  VerifiedSchemeSummary,
  'slug' | 'title' | 'ministry_name' | 'benefits_summary' | 'official_page_url' | 'state_or_ut'
> = {
  slug: 'central-pm-usp-csss',
  title: 'PM-USP Central Sector Scheme of Scholarship',
  ministry_name: 'Department of Higher Education, Govt. of India',
  benefits_summary: 'Verified annual scholarship support under National Scholarship Portal norms.',
  official_page_url: 'https://scholarships.gov.in/',
  state_or_ut: null,
}

export function HeroSection() {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const compositionRef = useRef<HTMLDivElement | null>(null)
  const [featuredScheme, setFeaturedScheme] = useState(FALLBACK_PREVIEW_SCHEME)
  const [catalogTotal, setCatalogTotal] = useState<number | null>(null)

  const isIndic = language === 'te' || language === 'hi'

  useEffect(() => {
    const controller = new AbortController()
    void fetchVerifiedSchemes({}, controller.signal).then((res) => {
      if (controller.signal.aborted) return
      if (res.ok && res.data && res.data.items.length > 0) {
        setCatalogTotal(res.data.total ?? res.data.items.length)
        const preferred =
          res.data.items.find((i) => i.slug === 'central-pm-usp-csss') ?? res.data.items[0]
        setFeaturedScheme({
          slug: preferred.slug,
          title: preferred.title,
          ministry_name: preferred.ministry_name,
          benefits_summary: preferred.benefits_summary,
          official_page_url: preferred.official_page_url,
          state_or_ut: preferred.state_or_ut,
        })
      }
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    const composition = compositionRef.current
    if (!section || !composition) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-entry',
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.05,
          ease: 'power3.out',
          clearProps: 'transform',
        },
      )

      const irisBackdrop = composition.querySelector('.hero-iris-botanical')
      if (irisBackdrop) {
        gsap.to(irisBackdrop, {
          y: -14,
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5,
          },
        })
      }
    }, sectionRef)

    return () => ctx.revert()
  }, [prefersReducedMotion, language])

  return (
    <section
      ref={sectionRef}
      aria-label="JANASATHI AI Institutional Scholarship Guide"
      className="relative overflow-hidden border-b border-[#0B1528]/10 bg-[#F8FAFC] text-[#0B1528]"
    >
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        {/* Asymmetric Editorial Composition (~48% Left / ~52% Right) */}
        <div className="grid items-center gap-8 lg:grid-cols-[48fr_52fr] lg:gap-10">
          {/* LEFT (~48%): Strong Editorial Typography & Direct Actions */}
          <div className="space-y-5">
            <p className="hero-entry inline-flex items-center gap-2 rounded-full border border-[#047857]/25 bg-[#047857]/[0.06] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#047857]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
              <span>INDIA&apos;S SCHOLARSHIP GUIDE</span>
            </p>

            <h1
              className={`hero-entry font-bold tracking-tight text-[#0B1528] ${
                isIndic
                  ? 'font-display text-[clamp(2.25rem,4.1vw,3.75rem)] leading-[1.16]'
                  : 'type-hero-display font-editorial'
              }`}
            >
              <span className="block">{t.hero.line1}</span>
              <span className="mt-0.5 block">
                {language === 'en' ? (
                  <>
                    Possibilities <span className="italic text-[#047857]">begin.</span>
                  </>
                ) : (
                  <span className="text-[#047857]">{t.hero.line2}</span>
                )}
              </span>
            </h1>

            <p className="hero-entry max-w-lg text-[15px] leading-relaxed text-[#0B1528]/76 sm:text-[17px]">
              Discover official Central Government and Andhra Pradesh scholarships, check every eligibility rule clearly, and prepare verified document checklists in English, Telugu, and Hindi.
            </p>

            <div className="hero-entry flex flex-wrap items-center gap-3 pt-1">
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

            {/* Clean Anchor Indicators Fitting Comfortably Inside Laptop Fold */}
            <div className="hero-entry grid grid-cols-1 gap-3 border-t border-[#0B1528]/10 pt-5 sm:grid-cols-3">
              <Link
                to="/schemes"
                className="group flex items-start gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-[#047857]/[0.05]"
              >
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-bold text-[#0B1528] group-hover:text-[#047857]">
                    Discover
                  </p>
                  <p className="text-xs text-[#0B1528]/65 tabular-nums">
                    {catalogTotal ? `${catalogTotal} verified schemes` : 'Official scheme index'}
                  </p>
                </div>
              </Link>

              <Link
                to="/eligibility"
                className="group flex items-start gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-[#047857]/[0.05]"
              >
                <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-bold text-[#0B1528] group-hover:text-[#047857]">
                    Evaluate
                  </p>
                  <p className="text-xs text-[#0B1528]/65">Rule-by-rule criteria</p>
                </div>
              </Link>

              <Link
                to="/documents"
                className="group flex items-start gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-[#047857]/[0.05]"
              >
                <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                <div>
                  <p className="font-display text-sm font-bold text-[#0B1528] group-hover:text-[#047857]">
                    Prepare
                  </p>
                  <p className="text-xs text-[#0B1528]/65">Readiness &amp; documents</p>
                </div>
              </Link>
            </div>
          </div>

          {/* RIGHT (~52%): Organic Midnight Navy Architectural Vault + Emerging Engraved Iris + Structured Data Layers */}
          <div ref={compositionRef} className="hero-entry relative">
            <div className="relative overflow-hidden rounded-[24px] bg-[#0B1528] p-5 text-[#F8FAFC] shadow-[0_24px_56px_-22px_rgba(11,21,40,0.42)] sm:p-7">
              {/* Organic curved botanical contour backdrop inside Navy chamber */}
              <svg
                aria-hidden="true"
                viewBox="0 0 600 440"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
                preserveAspectRatio="none"
              >
                <path
                  d="M0 320 C160 250 310 115 600 72 L600 440 L0 440 Z"
                  fill="#047857"
                  fillOpacity="0.14"
                />
                <path
                  d="M0 368 C210 295 395 190 600 170"
                  stroke="#34D399"
                  strokeOpacity="0.3"
                  strokeWidth="1.2"
                  fill="none"
                />
              </svg>

              {/* Signature Engraved Botanical Iris Emerging from Navy Surface */}
              <EngravedIrisSpecimen
                surface="navy"
                accentOpacity={0.34}
                className="hero-iris-botanical absolute -right-14 -top-12 h-80 w-80 sm:h-96 sm:w-96"
              />

              {/* Structured Product Preview Layers inside the Botanical Field */}
              <div className="relative z-10 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F8FAFC]/20 bg-[#F8FAFC]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F8FAFC]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" aria-hidden="true" />
                    <span>Live Record + Illustrative Flow</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#34D399]">
                    Official Grounded Intelligence
                  </span>
                </div>

                {/* Porcelain Document Layer 1: Live Scholarship Record */}
                <div className="rounded-2xl border border-[#F8FAFC]/15 bg-[#F8FAFC] p-4 text-[#0B1528] shadow-md sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <span className="inline-flex items-center rounded-full bg-[#047857]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]">
                        {featuredScheme.state_or_ut || 'Central Government · NSP'}
                      </span>
                      <h2 className="font-display text-base font-bold leading-snug text-[#0B1528] sm:text-lg">
                        {featuredScheme.title}
                      </h2>
                    </div>
                    <Link
                      to={`/schemes/${featuredScheme.slug}`}
                      aria-label="Inspect featured scholarship details"
                      className="rounded-lg border border-[#0B1528]/14 p-2 text-[#0B1528]/65 hover:border-[#047857] hover:text-[#047857]"
                    >
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#0B1528]/75">
                    {featuredScheme.benefits_summary}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#0B1528]/10 pt-2.5 text-xs">
                    <a
                      href={featuredScheme.official_page_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0B1528]/75 hover:text-[#047857]"
                    >
                      <span>Verified Official Source</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <Link
                      to={`/schemes/${featuredScheme.slug}`}
                      className="font-semibold text-[#047857] hover:underline"
                    >
                      View scheme →
                    </Link>
                  </div>
                </div>

                {/* Layered Requirements & Checklist Guidance */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#F8FAFC]/16 bg-[#11203A]/90 p-3.5 text-[#F8FAFC]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#34D399]">
                        Illustrative Rules
                      </span>
                      <ShieldCheck className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                    </div>
                    <ul className="mt-2.5 space-y-1.5 text-xs text-[#F8FAFC]/88">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
                        <span>Academic cutoff verified</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
                        <span>Household income checked</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
                        <span>Never guesses missing info</span>
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#F8FAFC]/16 bg-[#F8FAFC] p-3.5 text-[#0B1528]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B1528]/70">
                        Illustrative Checklist
                      </span>
                      <span className="text-xs font-bold text-[#047857] tabular-nums">
                        4/5 Ready
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#0B1528]/10">
                      <div className="h-full w-4/5 rounded-full bg-[#047857]" />
                    </div>
                    <p className="mt-2.5 text-[11px] leading-relaxed text-[#0B1528]/75">
                      Next action: confirm latest financial year Income Certificate before portal login.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
