import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight } from 'lucide-react'
import { WORD_CLOUD_TERMS } from '../../data/officialSources'
import { useLanguage, useMotionPreference } from '../../context/contextStore'

gsap.registerPlugin(ScrollTrigger)

const CONCEPT_DESTINATIONS: Record<string, { route: string; note: string }> = {
  Scholarships: { route: '/schemes', note: 'Explore central & Andhra Pradesh verified scholarships' },
  Eligibility: { route: '/eligibility', note: 'Rule-by-rule deterministic condition breakdown' },
  Education: { route: '/schemes', note: 'Post-matric, higher education & hostel support' },
  Documents: { route: '/documents', note: 'Certificate verification & readiness checklists' },
  Opportunities: { route: '/schemes', note: 'Central NSP and state welfare pathways' },
  'Financial Assistance': { route: '/schemes', note: 'Verified direct benefit transfer & tuition rules' },
  'Government Schemes': { route: '/schemes', note: 'Curated official portal summaries & deadlines' },
  'Verified Sources': { route: '/assistant', note: 'Grounded guidance with official URL citations' },
}

export function GovernmentIntelligenceSection() {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const coreCardRef = useRef<HTMLDivElement | null>(null)
  const [hoveredTerm, setHoveredTerm] = useState<string>('Scholarships')
  const [cursorTilt, setCursorTilt] = useState({ x: 0, y: 0 })

  const isIndic = language === 'te' || language === 'hi'

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.civic-term-node',
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.055,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            once: true,
          },
        },
      )

      if (coreCardRef.current) {
        gsap.fromTo(
          coreCardRef.current,
          { scale: 0.94, opacity: 0.85 },
          {
            scale: 1,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              end: 'center center',
              scrub: 0.5,
            },
          },
        )
      }
    }, sectionRef)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  const handleCorePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !coreCardRef.current) return
    const rect = coreCardRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    setCursorTilt({ x, y })
  }

  const activeInfo = CONCEPT_DESTINATIONS[hoveredTerm] ?? CONCEPT_DESTINATIONS.Scholarships

  return (
    <section
      ref={sectionRef}
      aria-label="Civic Intelligence Architecture"
      className="relative overflow-hidden border-t border-[#0B1528]/10 bg-[#F8FAFC] py-20 text-[#0B1528] sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left: Porcelain Editorial Serif + Interactive Constellation */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#047857]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                {t.intelligence.eyebrow}
              </p>
              <h2
                className={`mt-3 font-bold tracking-tight text-[#0B1528] ${
                  isIndic
                    ? 'font-display text-3xl sm:text-4xl'
                    : 'font-editorial text-4xl sm:text-5xl lg:text-[54px] lg:leading-[1.04]'
                }`}
              >
                {t.intelligence.heading}
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#0B1528]/75 sm:text-[17px]">
                {t.intelligence.description}
              </p>
            </div>

            <div className="rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-xs sm:p-6">
              <div className="flex flex-wrap gap-2.5 sm:gap-3">
                {WORD_CLOUD_TERMS.map((item) => {
                  const isActive = hoveredTerm === item.label
                  const dest = CONCEPT_DESTINATIONS[item.label]
                  return (
                    <Link
                      key={item.label}
                      to={dest?.route ?? '/schemes'}
                      onMouseEnter={() => setHoveredTerm(item.label)}
                      onFocus={() => setHoveredTerm(item.label)}
                      className={`civic-term-node inline-flex items-center rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                        isActive
                          ? 'border-[#047857] bg-[#047857] text-[#F8FAFC] shadow-sm'
                          : item.emphasis === 'emerald'
                            ? 'border-[#047857]/35 bg-[#047857]/[0.06] text-[#0B1528] hover:border-[#047857]'
                            : 'border-[#0B1528]/15 bg-[#F8FAFC] text-[#0B1528] hover:border-[#0B1528]/40'
                      }`}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </div>

              <div className="mt-5 flex flex-col items-start justify-between gap-3 border-t border-[#0B1528]/10 pt-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#047857]">
                    {hoveredTerm}
                  </p>
                  <p className="mt-0.5 text-sm text-[#0B1528]/80">{activeInfo.note}</p>
                </div>
                <Link
                  to={activeInfo.route}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#0B1528] hover:text-[#047857]"
                >
                  <span>Open module</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right: Architectural 3D AI Intelligence Core Visual + Interactive Ring */}
          <div className="lg:col-span-6">
            <div
              ref={coreCardRef}
              onPointerMove={handleCorePointer}
              onPointerLeave={() => setCursorTilt({ x: 0, y: 0 })}
              className="relative aspect-square max-h-[500px] w-full overflow-hidden rounded-3xl border border-[#0B1528] bg-[#0B1528] shadow-2xl mx-auto"
              style={{
                transform: prefersReducedMotion
                  ? undefined
                  : `perspective(1000px) rotateY(${cursorTilt.x * 3.5}deg) rotateX(${-cursorTilt.y * 3.5}deg)`,
                transition: 'transform 180ms ease-out',
              }}
            >
              <img
                src="/assets/visuals/ai-intelligence-core.webp"
                alt="3D translucent crystalline geodesic AI core with emerald light filaments"
                className="h-full w-full object-cover object-center"
                style={{
                  transform: prefersReducedMotion
                    ? undefined
                    : `scale(1.04) translate(${cursorTilt.x * -10}px, ${cursorTilt.y * -10}px)`,
                  transition: 'transform 220ms ease-out',
                }}
              />

              {/* Subtle Interactive Ring Overlay */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-10 rounded-full border border-[#047857]/35 ${
                  prefersReducedMotion ? '' : 'animate-[spin_40s_linear_infinite]'
                }`}
              />

              <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-[#F8FAFC]/80">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
                  <span>Verified Civic Knowledge Core</span>
                </span>
                <span className="font-mono text-xs text-[#F8FAFC]/65">{hoveredTerm}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
