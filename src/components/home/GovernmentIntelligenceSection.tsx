import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight } from 'lucide-react'
import { WORD_CLOUD_TERMS } from '../../data/officialSources'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { GravitationalDustCanvas } from './GravitationalDustCanvas'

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
  const coreWrapRef = useRef<HTMLDivElement | null>(null)
  const [hoveredTerm, setHoveredTerm] = useState<string>('Scholarships')
  const [cursorTilt, setCursorTilt] = useState({ x: 0, y: 0 })

  const isIndic = language === 'te' || language === 'hi'

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        section.querySelector('.intelligence-reveal-mask'),
        { clipPath: 'inset(6% 0% 0% 0%)', opacity: 0.45, y: 20 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            once: true,
          },
        },
      )

      gsap.fromTo(
        '.civic-term-node',
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.36,
          stagger: 0.035,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 92%',
            once: true,
          },
        },
      )

      if (coreWrapRef.current) {
        gsap.fromTo(
          coreWrapRef.current,
          { scale: 0.92, opacity: 0.85 },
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
    if (prefersReducedMotion || !coreWrapRef.current) return
    const rect = coreWrapRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    setCursorTilt({ x, y })
  }

  const activeInfo = CONCEPT_DESTINATIONS[hoveredTerm] ?? CONCEPT_DESTINATIONS.Scholarships

  return (
    <section
      ref={sectionRef}
      aria-label="Civic Intelligence Architecture"
      className="relative overflow-hidden border-t border-[#0B1528]/10 bg-[#F8FAFC] py-16 text-[#0B1528] sm:py-22"
    >
      <div className="intelligence-reveal-mask mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Porcelain Editorial Typographic Constellation */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#047857]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                {t.intelligence.eyebrow.replace(/^\d+\s*\/\s*/, '')}
              </p>
              <h2
                className={`mt-3 font-bold tracking-tight text-[#0B1528] ${
                  isIndic
                    ? 'font-display text-3xl sm:text-4xl'
                    : 'font-editorial text-4xl sm:text-5xl lg:text-[56px] lg:leading-[1.04]'
                }`}
              >
                {t.intelligence.heading}
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#0B1528]/75 sm:text-lg">
                {t.intelligence.description}
              </p>
            </div>

            <div className="space-y-4 border-t border-[#0B1528]/10 pt-5">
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
                      className={`civic-term-node inline-flex items-center rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                        isActive
                          ? 'border-[#047857] bg-[#047857] text-[#F8FAFC] shadow-sm'
                          : 'border-[#0B1528]/15 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </div>

              <div className="flex flex-col items-start justify-between gap-2 pt-2 sm:flex-row sm:items-center">
                <p className="text-sm text-[#0B1528]/80">
                  <strong className="font-semibold text-[#047857]">{hoveredTerm}: </strong>
                  {activeInfo.note}
                </p>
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

          {/* Right: Frameless Porcelain Crystalline Intelligence Core on Seamless Canvas */}
          <div className="lg:col-span-6">
            <div
              ref={coreWrapRef}
              onPointerMove={handleCorePointer}
              onPointerLeave={() => setCursorTilt({ x: 0, y: 0 })}
              className="relative mx-auto aspect-square w-full max-w-[560px]"
              style={{
                transform: prefersReducedMotion
                  ? undefined
                  : `perspective(1000px) rotateY(${cursorTilt.x * 4.5}deg) rotateX(${-cursorTilt.y * 4.5}deg)`,
                transition: 'transform 180ms ease-out',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-10 rounded-full opacity-55"
                style={{
                  background:
                    'radial-gradient(circle, rgba(4, 120, 87, 0.14) 0%, rgba(248, 250, 252, 0) 68%)',
                }}
              />
              {/* Converging Emerald & Navy Intelligence Particles Feeding Core */}
              <div className="pointer-events-none absolute -inset-6 opacity-80">
                <GravitationalDustCanvas
                  variant="light"
                  centerXRatio={0.5}
                  centerYRatio={0.5}
                  reducedMotion={prefersReducedMotion}
                />
              </div>
              <img
                src="/assets/visuals/ai-intelligence-core.webp"
                alt="Faceted crystalline AI intelligence core with emerald internal pathways and navy gimbal rings"
                className="relative z-10 h-full w-full object-contain brightness-[1.03] contrast-[1.02] mix-blend-multiply"
                style={{
                  WebkitMaskImage:
                    'radial-gradient(circle, black 50%, rgba(0,0,0,0.68) 64%, transparent 78%)',
                  maskImage:
                    'radial-gradient(circle, black 50%, rgba(0,0,0,0.68) 64%, transparent 78%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
