import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileText,
  Scale,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { useMotionPreference } from '../../context/contextStore'
import { IrisLogo } from '../brand/IrisLogo'
import { MagneticButton } from '../ui/MagneticButton'

gsap.registerPlugin(ScrollTrigger)

interface MotionStageMeta {
  num: string
  short: string
  title: string
  description: string
}

const MOTION_STAGES: readonly MotionStageMeta[] = [
  {
    num: '01',
    short: 'Fragmented Info',
    title: 'Scattered ministry circulars arrive unstructured.',
    description:
      'Government PDFs, portal notices, and renewal circulars list rules, asset restrictions, and income caps across disconnected documents.',
  },
  {
    num: '02',
    short: 'Structured Rules',
    title: 'Circulars normalize into deterministic criteria.',
    description:
      'Each statutory rule becomes a verifiable test condition—state domicile, study stage, family income ceiling, and category declarations.',
  },
  {
    num: '03',
    short: 'Student Profile',
    title: 'Conditions bind directly to a student context.',
    description:
      'Representative attributes connect without guesswork—highlighting satisfied boundaries and flagging any unprovided declarations.',
  },
  {
    num: '04',
    short: 'Opportunities',
    title: 'Eligible grants separate cleanly from loans & unmet schemes.',
    description:
      'Fee reimbursements, direct stipends, and education loan subventions are classified strictly by evaluated rule outcomes.',
  },
  {
    num: '05',
    short: 'Prep Roadmap',
    title: 'Matched schemes turn into an action pathway.',
    description:
      'Unconfirmed certificates map deterministically to issuing authorities and dependency-ordered preparation milestones.',
  },
  {
    num: '06',
    short: 'Readiness Dossier',
    title: 'Verified state assembles into a multilingual report.',
    description:
      'Eligibility reasoning, document readiness, and verified portal links compile into a clean PDF report in English, Telugu, or Hindi.',
  },
]

/**
 * Signature Experience I — Intelligence in Motion
 * Desktop: continuous GSAP ScrollTrigger transformation keeping navigation and CTA accessible.
 * Mobile / Reduced Motion: clean, non-pinned interactive stage progression with zero scroll traps.
 */
export function IntelligenceInMotionStage({ catalogTotal }: { catalogTotal: number | null }) {
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const canvasRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<ScrollTrigger | null>(null)
  const [activeStage, setActiveStage] = useState(0)

  useEffect(() => {
    const sectionEl = sectionRef.current
    if (!sectionEl || prefersReducedMotion) return

    const mm = gsap.matchMedia()

    mm.add('(min-width: 1024px)', () => {
      const trigger = ScrollTrigger.create({
        trigger: sectionEl,
        start: 'top 10%',
        end: 'bottom 88%',
        scrub: 0.2,
        onUpdate: (self) => {
          const p = self.progress
          const idx = Math.min(MOTION_STAGES.length - 1, Math.floor(p * MOTION_STAGES.length))
          setActiveStage((prev) => (prev === idx ? prev : idx))

          const canvas = canvasRef.current
          if (!canvas) return

          // Fragment tiles scatter -> snap into aligned rule axis
          const scatter = Math.max(0, 1 - p * 4.5)
          canvas.querySelectorAll<HTMLElement>('[data-frag-index]').forEach((el) => {
            const i = Number(el.dataset.fragIndex || '0')
            const rot = (i % 2 === 0 ? -1 : 1) * (4.5 - i * 0.6) * scatter
            const tx = (i - 1.5) * 14 * scatter
            const ty = (i % 2 === 0 ? -10 : 12) * scatter
            el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`
          })

          // SVG circuit lines draw cleanly across stages 02 -> 05
          canvas.querySelectorAll<SVGPathElement>('[data-circuit-path]').forEach((path) => {
            const len = path.getTotalLength()
            path.style.strokeDasharray = `${len}`
            const drawProgress = Math.min(1, Math.max(0, (p - 0.16) / 0.45))
            path.style.strokeDashoffset = `${len * (1 - drawProgress)}`
          })
        },
      })
      triggerRef.current = trigger

      return () => {
        triggerRef.current = null
        trigger.kill()
      }
    })

    return () => mm.revert()
  }, [prefersReducedMotion])

  const jumpToStage = (index: number) => {
    setActiveStage(index)
    const st = triggerRef.current
    if (st && typeof window !== 'undefined' && window.innerWidth >= 1024 && !prefersReducedMotion) {
      const frac =
        index === 0
          ? 0.02
          : index === MOTION_STAGES.length - 1
            ? 0.98
            : (index + 0.5) / MOTION_STAGES.length
      const targetY = st.start + frac * (st.end - st.start)
      window.scrollTo({ top: Math.max(0, targetY), behavior: 'auto' })
    }
  }

  const stage = MOTION_STAGES[activeStage]
  const rulesAligned = activeStage >= 1
  const profileBound = activeStage >= 2
  const matchesRevealed = activeStage >= 3
  const roadmapActive = activeStage >= 4
  const dossierReady = activeStage >= 5

  return (
    <section
      ref={sectionRef}
      data-testid="intelligence-motion-stage"
      aria-label="Intelligence in Motion: From Circulars to Verified Dossier"
      className="relative bg-[#0B1528] text-[#F8FAFC] lg:min-h-[250vh]"
    >
      <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:sticky lg:top-16 lg:flex lg:min-h-[calc(100vh-4rem)] lg:items-center lg:px-10 lg:py-10">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Progression Column + Persistent CTAs */}
          <div className="space-y-6 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#34D399]/35 bg-[#047857]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6EE7B7]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" aria-hidden="true" />
                <span>Stage {stage.num} / 06 · Illustrative Workflow</span>
              </span>
              {catalogTotal && (
                <span className="text-xs font-semibold text-[#F8FAFC]/65 tabular-nums">
                  Powered by {catalogTotal} verified schemes
                </span>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="font-editorial text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
                {stage.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#F8FAFC]/78 sm:text-base">
                {stage.description}
              </p>
            </div>

            {/* Interactive 6-Stage Index (Keyboard / Click / Scroll synced) */}
            <div
              role="tablist"
              aria-label="Transformation stages"
              className="grid grid-cols-2 gap-2 sm:grid-cols-3"
            >
              {MOTION_STAGES.map((s, idx) => {
                const isCurrent = idx === activeStage
                const isPast = idx < activeStage
                return (
                  <button
                    key={s.num}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    data-testid={`motion-stage-tab-${s.num}`}
                    onClick={() => jumpToStage(idx)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      isCurrent
                        ? 'border-[#34D399] bg-[#047857] text-[#F8FAFC] shadow-xs'
                        : isPast
                          ? 'border-[#34D399]/35 bg-[#047857]/15 text-[#F8FAFC]/90 hover:border-[#34D399]'
                          : 'border-[#F8FAFC]/14 bg-[#F8FAFC]/[0.04] text-[#F8FAFC]/70 hover:border-[#F8FAFC]/35 hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-80">{s.num}</span>
                    <span className="truncate">{s.short}</span>
                  </button>
                )
              })}
            </div>

            {/* Always-accessible Real Citizen CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <MagneticButton to="/eligibility" variant="primary" className="text-xs sm:text-sm">
                <span>Run Real Eligibility Check</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </MagneticButton>
              <Link
                to="/schemes"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F8FAFC]/22 px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#34D399] hover:text-[#6EE7B7]"
              >
                <span>Explore Schemes</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Continuous Architectural Living Canvas */}
          <div ref={canvasRef} className="lg:col-span-7">
            <div className="relative rounded-2xl border border-[#F8FAFC]/15 bg-[#0B1528] p-4 shadow-2xl sm:p-6">
              {/* Top Canvas Legend */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#F8FAFC]/12 pb-3 text-[11px]">
                <span className="font-semibold uppercase tracking-[0.14em] text-[#6EE7B7]">
                  Architectural Transformation Canvas
                </span>
                <span className="rounded-md border border-[#F8FAFC]/15 bg-[#F8FAFC]/[0.05] px-2 py-0.5 text-[10px] font-medium text-[#F8FAFC]/75">
                  Sample Student Data Only · Not Personal Assessment
                </span>
              </div>

              {/* Layer 1 -> 2: Fragmented Inputs snapping into Deterministic Rule Nodes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#F8FAFC]/65">
                  <span className="inline-flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    <span>
                      {rulesAligned ? 'Normalized Eligibility Criteria' : 'Raw Unstructured Circulars'}
                    </span>
                  </span>
                  <span className="font-mono text-[10px] text-[#34D399]">
                    {rulesAligned ? 'ALIGNED RULE AXES' : 'UNALIGNED INPUTS'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { code: 'Domicile Rule', val: rulesAligned ? 'AP Resident ✓' : 'GO Ms. No. 115?' },
                    { code: 'Study Stage', val: rulesAligned ? 'B.Tech Year 1 ✓' : 'Post-Matric?' },
                    { code: 'Income Limit', val: rulesAligned ? '<= Rs. 2.5L ✓' : 'Income Cap?' },
                    { code: 'Asset Check', val: rulesAligned ? 'Eligible Asset ✓' : '4-Wheeler?' },
                  ].map((item, i) => (
                    <div
                      key={item.code}
                      data-frag-index={i}
                      className={`rounded-xl border p-2.5 transition-all duration-300 ${
                        profileBound
                          ? 'border-[#34D399]/60 bg-[#047857]/25'
                          : rulesAligned
                            ? 'border-[#F8FAFC]/25 bg-[#F8FAFC]/[0.07]'
                            : 'border-dashed border-[#F8FAFC]/25 bg-[#F8FAFC]/[0.03]'
                      }`}
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#F8FAFC]/60">
                        {item.code}
                      </p>
                      <p className="mt-1 text-xs font-bold text-[#F8FAFC]">{item.val}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Connected SVG Conduit Overlay */}
              <div className="relative h-7 w-full overflow-hidden" aria-hidden="true">
                <svg viewBox="0 0 600 28" className="h-full w-full" preserveAspectRatio="none" fill="none">
                  {[75, 225, 375, 525].map((x) => (
                    <path
                      key={x}
                      data-circuit-path
                      d={`M${x} 0 C${x} 14, 300 14, 300 28`}
                      stroke={profileBound ? '#34D399' : 'rgba(248,250,252,0.28)'}
                      strokeWidth={profileBound ? '1.8' : '1.2'}
                    />
                  ))}
                </svg>
              </div>

              {/* Layer 3: Representative Student Profile Core */}
              <div
                className={`rounded-xl border px-4 py-3 transition-all duration-300 ${
                  profileBound
                    ? 'border-[#34D399] bg-[#F8FAFC] text-[#0B1528] shadow-md'
                    : 'border-[#F8FAFC]/15 bg-[#F8FAFC]/[0.04] text-[#F8FAFC]/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                        profileBound
                          ? 'bg-[#047857] text-[#F8FAFC]'
                          : 'bg-[#F8FAFC]/10 text-[#F8FAFC]/70'
                      }`}
                    >
                      <UserCheck className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                        Illustrative Student Context
                      </p>
                      <p className="font-display text-xs font-bold sm:text-sm">
                        Andhra Pradesh · 1st-Year B.Tech · Income Rs. 1.8L · Class XII 86%
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      profileBound
                        ? 'bg-[#047857]/12 text-[#047857]'
                        : 'bg-[#F8FAFC]/10 text-[#F8FAFC]/65'
                    }`}
                  >
                    {profileBound ? 'Profile Bound' : 'Waiting Step 03'}
                  </span>
                </div>
              </div>

              {/* Second Connector SVG */}
              <div className="relative h-6 w-full overflow-hidden" aria-hidden="true">
                <svg viewBox="0 0 600 24" className="h-full w-full" preserveAspectRatio="none" fill="none">
                  <path
                    data-circuit-path
                    d="M300 0 C300 12, 160 12, 160 24"
                    stroke={matchesRevealed ? '#34D399' : 'rgba(248,250,252,0.2)'}
                    strokeWidth="1.6"
                  />
                  <path
                    data-circuit-path
                    d="M300 0 C300 12, 440 12, 440 24"
                    stroke={roadmapActive ? '#34D399' : 'rgba(248,250,252,0.2)'}
                    strokeWidth="1.6"
                  />
                </svg>
              </div>

              {/* Layer 4 -> 6: Personalized Opportunities + Roadmap -> Verified Report Assembly */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                {/* Left Bottom: Personalized Opportunities */}
                <div
                  className={`rounded-xl border p-3.5 transition-all duration-300 ${
                    matchesRevealed
                      ? 'border-[#34D399]/65 bg-[#047857]/18 opacity-100'
                      : 'border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.02] opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>04 · Classified Matches</span>
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#34D399]/35 bg-[#0B1528]/70 px-2.5 py-1.5">
                      <span className="truncate font-semibold text-[#F8FAFC]">AP Post-Matric RTF</span>
                      <span className="shrink-0 rounded bg-[#047857] px-1.5 py-0.5 text-[10px] font-bold text-[#F8FAFC]">
                        Fee Reimb.
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#F8FAFC]/12 bg-[#0B1528]/50 px-2.5 py-1.5">
                      <span className="truncate text-[#F8FAFC]/80">PM-USP CSSS Fresh</span>
                      <span className="shrink-0 rounded bg-[#F8FAFC]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#F8FAFC]/80">
                        Direct Award
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#F8FAFC]/10 bg-[#0B1528]/40 px-2.5 py-1.5">
                      <span className="truncate text-[#F8FAFC]/65">PM-Vidyalaxmi QHEI</span>
                      <span className="shrink-0 rounded border border-[#F8FAFC]/20 px-1.5 py-0.5 text-[10px] text-[#F8FAFC]/70">
                        Loan Option
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Bottom: Roadmap -> Final Multilingual Dossier Morph */}
                <div
                  className={`relative overflow-hidden rounded-xl border p-3.5 transition-all duration-300 ${
                    dossierReady
                      ? 'border-[#34D399] bg-[#F8FAFC] text-[#0B1528] shadow-lg'
                      : roadmapActive
                        ? 'border-[#34D399]/65 bg-[#047857]/18 text-[#F8FAFC]'
                        : 'border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.02] text-[#F8FAFC]/60 opacity-55'
                  }`}
                >
                  {dossierReady ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-2">
                        <div className="flex items-center gap-2">
                          <IrisLogo size={20} surface="light" />
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                              06 · Readiness Dossier Ready
                            </p>
                            <p className="font-display text-xs font-bold text-[#0B1528]">
                              6-Section Verified Report
                            </p>
                          </div>
                        </div>
                        <FileText className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
                        <span className="rounded bg-[#047857]/10 py-1 text-[#047857]">Rules</span>
                        <span className="rounded bg-[#047857]/10 py-1 text-[#047857]">Checklist</span>
                        <span className="rounded bg-[#0B1528] py-1 text-[#F8FAFC]">EN · తె · हि</span>
                      </div>
                      <p className="text-[11px] leading-snug text-[#0B1528]/72">
                        Deterministic verdict, Adaption plan provenance &amp; clickable portal links.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                          <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>05 · Adaption Prep Pathway</span>
                        </span>
                        <Sparkles className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between rounded-lg border border-[#34D399]/30 bg-[#0B1528]/60 px-2.5 py-1.5">
                          <span className="text-[#F8FAFC]">MeeSeva Income Cert</span>
                          <span className="font-mono text-[10px] text-[#6EE7B7]">Verified</span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-dashed border-[#F8FAFC]/25 bg-[#0B1528]/45 px-2.5 py-1.5">
                          <span className="text-[#F8FAFC]/85">White Ration / Rice Card</span>
                          <span className="font-mono text-[10px] text-[#F8FAFC]/70">Action 01</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
