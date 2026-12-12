import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { WORD_CLOUD_TERMS } from '../../data/officialSources'
import { useLanguage, useMotionPreference } from '../../context/contextStore'

const IntelligenceSphere = lazy(() =>
  import('./IntelligenceSphere').then((mod) => ({ default: mod.IntelligenceSphere })),
)

gsap.registerPlugin(ScrollTrigger)

const EMPHASIS_STYLES = {
  primary: 'text-lg sm:text-xl md:text-2xl font-display font-bold text-[#FFE5DE]',
  accent: 'text-base sm:text-lg font-display font-semibold text-[#FFB29D]',
  secondary: 'text-sm sm:text-base font-medium text-[#FFE5DE]/80',
  coral: 'text-base sm:text-lg font-display font-semibold text-[#FF806A]',
} as const

export function GovernmentIntelligenceSection() {
  const { t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement>(null)
  const cloudRef = useRef<HTMLDivElement>(null)
  const bridgeLineRef = useRef<SVGPathElement>(null)
  const [activeTerm, setActiveTerm] = useState<string>('Eligibility')

  useEffect(() => {
    const section = sectionRef.current
    const cloud = cloudRef.current
    if (!section || !cloud || prefersReducedMotion) return

    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray<HTMLElement>('.word-cloud-item')

      gsap.from(words, {
        x: (i) => ((i % 2 === 0 ? -1 : 1) * (40 + (i % 4) * 18)),
        y: (i) => ((i % 3 === 0 ? -1 : 1) * (24 + (i % 3) * 14)),
        opacity: 0,
        scale: 0.85,
        duration: 0.9,
        stagger: 0.04,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 72%',
          end: 'center center',
          scrub: 0.65,
        },
      })

      if (bridgeLineRef.current) {
        const length = bridgeLineRef.current.getTotalLength()
        gsap.set(bridgeLineRef.current, {
          strokeDasharray: length,
          strokeDashoffset: length,
        })
        gsap.to(bridgeLineRef.current, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 70%',
            end: 'bottom 55%',
            scrub: 0.7,
          },
        })
      }
    }, section)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  const handleCloudPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return
    const container = cloudRef.current
    if (!container) return
    const rect = container.getBoundingClientRect()
    const normX = (e.clientX - rect.left) / rect.width - 0.5
    const normY = (e.clientY - rect.top) / rect.height - 0.5

    const nodes = container.querySelectorAll<HTMLElement>('.word-cloud-inner')
    nodes.forEach((node) => {
      const depth = Number(node.dataset.depth ?? '1')
      gsap.to(node, {
        x: normX * 18 * depth,
        y: normY * 14 * depth,
        duration: 0.45,
        ease: 'power2.out',
        overwrite: 'auto',
      })
    })
  }

  const handleCloudPointerLeave = () => {
    if (prefersReducedMotion) return
    const container = cloudRef.current
    if (!container) return
    const nodes = container.querySelectorAll<HTMLElement>('.word-cloud-inner')
    gsap.to(nodes, {
      x: 0,
      y: 0,
      duration: 0.6,
      ease: 'power3.out',
      overwrite: 'auto',
    })
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Government Intelligence"
      className="relative flex min-h-screen w-full items-center overflow-hidden bg-[#351016] px-4 py-24 sm:px-6 lg:px-8"
    >
      {/* Subtle scroll-connected editorial SVG thread linking Word Cloud & 3D AI Core */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 400"
        fill="none"
        className="pointer-events-none absolute left-1/2 top-1/2 hidden w-full max-w-7xl -translate-x-1/2 -translate-y-1/2 lg:block"
      >
        <path
          ref={bridgeLineRef}
          d="M 160 220 C 420 120, 680 300, 960 195"
          stroke="#A52E36"
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />
      </svg>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Left Column: Editorial Intro + Animated Government-Services Word Cloud */}
        <div className="space-y-8 lg:col-span-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FF806A]">
              {t.intelligence.eyebrow}
            </p>
            <h2 className="font-display text-3xl font-bold leading-tight text-[#FFE5DE] sm:text-4xl lg:text-5xl">
              {t.intelligence.heading}
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-[#FFB29D]/85">
              {t.intelligence.description}
            </p>
          </div>

          {/* Interactive Word Cloud Container */}
          <div
            ref={cloudRef}
            onPointerMove={handleCloudPointerMove}
            onPointerLeave={handleCloudPointerLeave}
            className="relative min-h-[290px] w-full rounded-3xl border border-[#A52E36]/45 bg-[#351016]/90 p-5 sm:min-h-[340px] sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#A52E36]/30 pb-3 text-[11px] uppercase tracking-widest text-[#FFB29D]/75">
              <span>Civic Ontology Constellation</span>
              <span className="text-[#FF806A]">Focus: {activeTerm}</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-3.5 py-2 sm:gap-x-5 sm:gap-y-4">
              {WORD_CLOUD_TERMS.map((term) => {
                const isSelected = activeTerm === term.label
                return (
                  <div key={term.label} className="word-cloud-item inline-block">
                    <button
                      type="button"
                      data-depth={term.depth}
                      onMouseEnter={() => setActiveTerm(term.label)}
                      onFocus={() => setActiveTerm(term.label)}
                      onClick={() => setActiveTerm(term.label)}
                      className={`word-cloud-inner rounded-full px-3 py-1 transition-colors duration-200 cursor-pointer ${
                        EMPHASIS_STYLES[term.emphasis]
                      } ${
                        isSelected
                          ? 'bg-[#A52E36]/55 ring-1 ring-[#FF806A]'
                          : 'hover:bg-[#A52E36]/30'
                      }`}
                    >
                      {term.label}
                    </button>
                  </div>
                )
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#A52E36]/25 pt-3 text-xs text-[#FFB29D]/80">
              <span>Inspect verified pathways for {activeTerm}</span>
              <Link
                to="/schemes"
                className="font-semibold text-[#FF806A] transition-colors hover:text-[#FFE5DE]"
              >
                Explore Schemes →
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive 3D AI Intelligence Sphere (Product Identity) */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div className="relative h-[340px] w-full max-w-[500px] rounded-3xl border border-[#A52E36]/40 bg-[#351016] sm:h-[430px] lg:h-[470px]">
            <div className="pointer-events-none absolute left-5 top-4 z-10 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFB29D]/80">
              <span className="h-2 w-2 rounded-full bg-[#FF806A]" />
              <span>AI Product Core</span>
            </div>

            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center">
                  <div className="h-44 w-44 rounded-full border border-[#A52E36]/60 bg-[#351016]" />
                </div>
              }
            >
              <IntelligenceSphere />
            </Suspense>

            <p className="pointer-events-none absolute bottom-4 inset-x-4 text-center text-xs tracking-wide text-[#FFB29D]/75">
              {t.intelligence.sphereCaption}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
