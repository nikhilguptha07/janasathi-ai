import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight } from 'lucide-react'
import { WORD_CLOUD_TERMS } from '../../data/officialSources'
import { useLanguage, useMotionPreference } from '../../context/contextStore'

const IntelligenceSphere = lazy(() =>
  import('./IntelligenceSphere').then((mod) => ({ default: mod.IntelligenceSphere })),
)

gsap.registerPlugin(ScrollTrigger)

const EMPHASIS_STYLES = {
  primary: 'text-xl sm:text-2xl md:text-[1.7rem] font-display font-bold text-[#FFE5DE]',
  accent: 'text-base sm:text-lg md:text-xl font-display font-semibold text-[#FFB29D]',
  secondary: 'text-sm sm:text-base font-medium text-[#FFE5DE]/80',
  coral: 'text-base sm:text-lg font-display font-bold text-[#FF806A]',
} as const

export function GovernmentIntelligenceSection() {
  const { t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement>(null)
  const cloudRef = useRef<HTMLDivElement>(null)
  const bridgeLineRef = useRef<SVGPathElement>(null)
  const quickSettersRef = useRef<
    { x: gsap.QuickToFunc; y: gsap.QuickToFunc; depth: number }[]
  >([])
  const [activeTerm, setActiveTerm] = useState<string>('Eligibility')

  useEffect(() => {
    const section = sectionRef.current
    const cloud = cloudRef.current
    if (!section || !cloud || prefersReducedMotion) return

    const ctx = gsap.context(() => {
      const items = cloud.querySelectorAll<HTMLElement>('.word-cloud-item')
      const innerNodes = cloud.querySelectorAll<HTMLElement>('.word-cloud-inner')

      quickSettersRef.current = Array.from(innerNodes).map((node) => ({
        x: gsap.quickTo(node, 'x', { duration: 0.45, ease: 'power3.out' }),
        y: gsap.quickTo(node, 'y', { duration: 0.45, ease: 'power3.out' }),
        depth: Number(node.dataset.depth ?? '1'),
      }))

      gsap.fromTo(
        items,
        {
          opacity: 0,
          y: (i) => (i % 2 === 0 ? -36 : 36),
          x: (i) => ((i % 3) - 1) * 42,
        },
        {
          opacity: 1,
          x: 0,
          y: 0,
          duration: 0.9,
          stagger: 0.045,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            end: 'top 30%',
            scrub: 0.6,
          },
        },
      )

      const path = bridgeLineRef.current
      if (path) {
        const length = path.getTotalLength()
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length })
        gsap.to(path, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 72%',
            end: 'center center',
            scrub: 0.7,
          },
        })
      }
    }, section)

    return () => {
      quickSettersRef.current = []
      ctx.revert()
    }
  }, [prefersReducedMotion])

  const handleCloudPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || quickSettersRef.current.length === 0) return
    const container = cloudRef.current
    if (!container) return
    const rect = container.getBoundingClientRect()
    const normX = (e.clientX - rect.left) / rect.width - 0.5
    const normY = (e.clientY - rect.top) / rect.height - 0.5

    for (const item of quickSettersRef.current) {
      item.x(normX * 18 * item.depth)
      item.y(normY * 14 * item.depth)
    }
  }

  const handleCloudPointerLeave = () => {
    if (prefersReducedMotion || quickSettersRef.current.length === 0) return
    for (const item of quickSettersRef.current) {
      item.x(0)
      item.y(0)
    }
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Government Intelligence"
      className="relative flex min-h-screen w-full items-center overflow-hidden bg-[#351016] px-4 py-24 sm:px-6 lg:px-8"
    >
      {/* Subtle scroll-drawn connecting thread linking Ontology Cloud & 3D AI Sphere */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 400"
        fill="none"
        className="pointer-events-none absolute left-1/2 top-1/2 hidden w-full max-w-7xl -translate-x-1/2 -translate-y-1/2 lg:block"
      >
        <path
          ref={bridgeLineRef}
          d="M 120 230 C 440 120, 690 295, 1000 185"
          stroke="#A52E36"
          strokeWidth="1.25"
          strokeOpacity="0.6"
        />
      </svg>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Unboxed Sculptural Civic Ontology Cloud */}
        <div className="space-y-9 lg:col-span-6">
          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF806A]">
              {t.intelligence.eyebrow}
            </p>
            <h2 className="font-display text-3xl font-extrabold leading-[1.08] text-[#FFE5DE] sm:text-4xl lg:text-5xl">
              {t.intelligence.heading}
            </h2>
            <p className="max-w-xl text-base leading-relaxed text-[#FFB29D]/85">
              {t.intelligence.description}
            </p>
          </div>

          <div
            ref={cloudRef}
            onPointerMove={handleCloudPointerMove}
            onPointerLeave={handleCloudPointerLeave}
            className="border-t border-[#A52E36]/40 pt-6"
          >
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-4 py-2 sm:gap-x-6">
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
                      className={`word-cloud-inner border-b-2 pb-0.5 transition-colors duration-200 cursor-pointer ${
                        EMPHASIS_STYLES[term.emphasis]
                      } ${
                        isSelected
                          ? 'border-[#FF806A] text-[#FF806A]'
                          : 'border-transparent hover:border-[#A52E36]'
                      }`}
                    >
                      {term.label}
                    </button>
                  </div>
                )
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#A52E36]/30 pt-4 text-xs text-[#FFB29D]/85">
              <span>
                Active concept: <strong className="text-[#FFE5DE]">{activeTerm}</strong>
              </span>
              <Link
                to="/schemes"
                className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#FF806A] transition-colors hover:text-[#FFE5DE]"
              >
                <span>Explore Public Schemes</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive 3D AI Intelligence Core */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div className="relative h-[360px] w-full max-w-[540px] sm:h-[440px] lg:h-[500px]">
            <div className="pointer-events-none absolute left-2 top-2 z-10 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFB29D]/80">
              <span className="h-2 w-2 rounded-full bg-[#FF806A]" />
              <span>AI Core · 3D Sphere</span>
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

            <p className="pointer-events-none absolute bottom-2 inset-x-4 text-center text-xs tracking-wide text-[#FFB29D]/75">
              {t.intelligence.sphereCaption}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
