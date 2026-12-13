import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, FileCheck2, Languages, Scale } from 'lucide-react'
import { useMotionPreference } from '../../context/contextStore'
import { registerSectionMaskReveal } from '../../utils/sectionReveal'
import { MagneticButton } from '../ui/MagneticButton'

const CAPABILITIES = [
  {
    num: '01',
    title: 'Discover verified schemes',
    summary:
      'Search curated Central Government and Andhra Pradesh scholarship programmes backed by documented Ministry URLs and last-verified records.',
    detail:
      'Structured summaries surface verified benefit caps, region scope, and honest deadline confirmation without clutter.',
    route: '/schemes',
    cta: 'Open Scheme Explorer',
    icon: Compass,
    highlights: ['Official portal references', 'Category and state filters', 'Verified deadlines or unconfirmed notice'],
  },
  {
    num: '02',
    title: 'Understand eligibility',
    summary:
      'Run a transparent rule-by-rule assessment across academic stage, family income, percentile, category, and domicile rules.',
    detail:
      'Every requirement reports Satisfied, Not Satisfied, or Additional Information Required—never guessed or inflated.',
    route: '/eligibility',
    cta: 'Launch Eligibility Wizard',
    icon: Scale,
    highlights: ['Fresh vs renewal rule accuracy', 'Missing inputs explicitly surfaced', 'Clear no-guarantee disclosure'],
  },
  {
    num: '03',
    title: 'Prepare your documents',
    summary:
      'Stage PDFs and certificate scans in-memory to detect required paperwork, validity issues, and manual confirmation needs.',
    detail:
      'Deterministic application readiness pairs with structured next-step checklists before visiting an official portal.',
    route: '/documents',
    cta: 'Analyze Documents',
    icon: FileCheck2,
    highlights: ['Consent-first non-retention upload', 'Deterministic readiness meter', 'Step-by-step action guidance'],
  },
  {
    num: '04',
    title: 'Get multilingual AI guidance',
    summary:
      'Ask scheme questions in English, Telugu, or Hindi grounded strictly in live Supabase scheme data and official sources.',
    detail:
      'Responses preserve statutory thresholds verbatim and cite clickable government portal URLs.',
    route: '/assistant',
    cta: 'Ask AI Assistant',
    icon: Languages,
    highlights: ['English, తెలుగు & हिन्दी support', 'Official citation links', 'PII redaction protection'],
  },
] as const

export function CapabilitiesSection() {
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const [selectedIdx, setSelectedIdx] = useState(0)
  const active = CAPABILITIES[selectedIdx] ?? CAPABILITIES[0]
  const ActiveIcon = active.icon

  useEffect(() => {
    const ctx = registerSectionMaskReveal(sectionRef.current, '.cap-mask-reveal', prefersReducedMotion)
    return () => ctx?.revert()
  }, [prefersReducedMotion])

  return (
    <section
      ref={sectionRef}
      aria-label="Product Capabilities"
      className="border-t border-[#0B1528]/10 bg-[#F8FAFC] py-14 text-[#0B1528] sm:py-20"
    >
      <div className="cap-mask-reveal mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Editorial Anchor + Flowing Intelligence Waves Visual */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857]">
                <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
                Product capabilities
              </p>
              <h2 className="mt-3 font-editorial text-4xl font-bold tracking-tight text-[#0B1528] sm:text-5xl lg:leading-[1.06]">
                Four tools turning policy text into action.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#0B1528]/75 sm:text-lg">
                Every workflow keeps official government requirements verifiable while removing reading friction across languages.
              </p>

              {/* Active Module Preview Surface blended seamlessly over Intelligence Waves Artwork */}
              <div className="relative mt-8 overflow-hidden rounded-3xl bg-[#0B1528] p-7 text-[#F8FAFC] sm:p-8">
                <img
                  src="/assets/visuals/intelligence-waves.webp"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 80% 25%, rgba(11,21,40,0.55) 0%, rgba(11,21,40,0.92) 85%)',
                  }}
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-semibold text-[#F8FAFC]">
                      {active.num} · Selected capability
                    </span>
                    <ActiveIcon className="h-5 w-5 text-[#F8FAFC]/85" aria-hidden="true" />
                  </div>

                  <h3 className="mt-5 font-display text-2xl font-bold text-[#F8FAFC]">
                    {active.title}
                  </h3>
                  <p className="mt-2.5 text-base leading-relaxed text-[#F8FAFC]/85">
                    {active.detail}
                  </p>

                  <ul className="mt-5 space-y-2.5 border-t border-[#F8FAFC]/15 pt-4">
                    {active.highlights.map((pt) => (
                      <li key={pt} className="flex items-center gap-2.5 text-sm text-[#F8FAFC]/90">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7">
                    <MagneticButton to={active.route} variant="primary" className="gap-2 px-6 py-3 text-sm">
                      <span>{active.cta}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </MagneticButton>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Editorial Asymmetric Rows */}
          <div className="divide-y divide-[#0B1528]/12 border-y border-[#0B1528]/12 lg:col-span-7">
            {CAPABILITIES.map((item, idx) => {
              const isSelected = idx === selectedIdx
              const RowIcon = item.icon
              return (
                <div
                  key={item.num}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onFocus={() => setSelectedIdx(idx)}
                  className={`group relative py-8 transition-colors duration-200 sm:py-9 ${
                    isSelected ? 'bg-[#047857]/[0.035]' : ''
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-5">
                      <span
                        className={`font-editorial text-3xl font-bold tabular-nums sm:text-4xl ${
                          isSelected ? 'text-[#047857]' : 'text-[#0B1528]/30'
                        }`}
                      >
                        {item.num}
                      </span>
                      <div className="max-w-xl">
                        <h3 className="font-display text-xl font-bold text-[#0B1528] sm:text-2xl">
                          {item.title}
                        </h3>
                        <p className="mt-2.5 text-base leading-relaxed text-[#0B1528]/75">
                          {item.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 self-start pl-12 sm:pl-0">
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                          isSelected
                            ? 'bg-[#047857] text-[#F8FAFC]'
                            : 'bg-[#0B1528]/[0.06] text-[#0B1528]'
                        }`}
                      >
                        <RowIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <Link
                        to={item.route}
                        onClick={() => setSelectedIdx(idx)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1528]/[0.05] px-4 py-2.5 text-sm font-semibold text-[#0B1528] transition-colors hover:bg-[#047857] hover:text-[#F8FAFC]"
                      >
                        <span>Explore</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
