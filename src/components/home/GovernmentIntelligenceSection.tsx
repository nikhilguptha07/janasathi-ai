import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight } from 'lucide-react'
import { WORD_CLOUD_TERMS } from '../../data/officialSources'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { IntelligenceSphere } from './IntelligenceSphere'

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
  const { t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const [scrollTilt, setScrollTilt] = useState(0)
  const [hoveredTerm, setHoveredTerm] = useState<string>('Scholarships')

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.civic-term-node',
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            once: true,
          },
        },
      )

      ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          setScrollTilt((self.progress - 0.5) * 0.4)
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  const activeInfo = CONCEPT_DESTINATIONS[hoveredTerm] ?? CONCEPT_DESTINATIONS.Scholarships

  return (
    <section
      ref={sectionRef}
      aria-label="Civic Intelligence Architecture"
      className="relative overflow-hidden border-t border-[#0B1528]/10 bg-[#F8FAFC] py-20 text-[#0B1528] sm:py-28"
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left: Porcelain Editorial Typographic Constellation */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#047857]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                {t.intelligence.eyebrow}
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#0B1528] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                {t.intelligence.heading}
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#0B1528]/75 sm:text-[17px]">
                {t.intelligence.description}
              </p>
            </div>

            {/* Interactive Civic Constellation */}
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
                            ? 'border-[#047857]/35 bg-[#047857]/8 text-[#0B1528] hover:border-[#047857]'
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

          {/* Right: 3D Intelligence Sphere inside Royal Midnight Navy visual frame */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-[#0B1528] bg-[#0B1528] p-2.5 shadow-xl sm:p-3">
              <IntelligenceSphere scrollTilt={scrollTilt} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
