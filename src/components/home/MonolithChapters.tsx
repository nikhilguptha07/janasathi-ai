import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCheck2,
  HelpCircle,
  Scale,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { useMotionPreference } from '../../context/contextStore'
import { fetchVerifiedSchemes } from '../../services/apiClient'
import type { SupportedLanguage, VerifiedSchemeSummary } from '../../types'
import { MagneticButton } from '../ui/MagneticButton'

gsap.registerPlugin(ScrollTrigger)

const FALLBACK_CATALOG_PREVIEW: readonly {
  slug: string
  title: string
  region: 'ap' | 'central'
  badge: string
  benefit: string
  portal: string
}[] = [
  {
    slug: 'central-pm-usp-csss',
    title: 'PM-USP Central Sector Scheme (CSSS)',
    region: 'central',
    badge: 'Central · Higher Education',
    benefit: 'Official NSP annual direct benefit assistance',
    portal: 'scholarships.gov.in',
  },
  {
    slug: 'ap-post-matric-rtf',
    title: 'Jnanabhumi Post-Matric / Vidya Deevena (RTF)',
    region: 'ap',
    badge: 'Andhra Pradesh · State',
    benefit: 'Full eligible fee reimbursement per AP G.O. norms',
    portal: 'jnanabhumi.ap.gov.in',
  },
  {
    slug: 'central-aicte-pragati',
    title: 'AICTE Pragati Scholarship for Girl Students',
    region: 'central',
    badge: 'Central · Technical Degree/Diploma',
    benefit: 'Official AICTE scholarship support on NSP',
    portal: 'scholarships.gov.in',
  },
]

const SAMPLE_RULE_SCENARIOS = [
  {
    id: 'csss',
    schemeTitle: 'PM-USP Central Sector Scheme (Fresh)',
    summary: '4 mandatory conditions evaluated deterministically',
    verdictLabel: 'Needs Additional Information',
    nodes: [
      {
        group: 'Academic Percentile',
        status: 'satisfied' as const,
        reason: 'Class XII board score meets top 20th percentile criterion.',
      },
      {
        group: 'Family Income',
        status: 'satisfied' as const,
        reason: 'Annual family income reported within official statutory ceiling.',
      },
      {
        group: 'Enrolment Status',
        status: 'missing' as const,
        reason: 'Regular full-time institution declaration requires user confirmation.',
      },
      {
        group: 'Other Scholarship Check',
        status: 'satisfied' as const,
        reason: 'Confirmed no overlapping central fee scholarship active.',
      },
    ],
  },
  {
    id: 'ap-jvd',
    schemeTitle: 'AP Jnanabhumi Post-Matric / RTF',
    summary: '5 regional & household boundary conditions',
    verdictLabel: 'Unmet Mandatory Condition',
    nodes: [
      {
        group: 'State Domicile',
        status: 'satisfied' as const,
        reason: 'Andhra Pradesh permanent residence verified against input.',
      },
      {
        group: 'Household Income Limit',
        status: 'satisfied' as const,
        reason: 'Reported annual income satisfies state welfare cap.',
      },
      {
        group: 'Four-Wheeler & Tax Rule',
        status: 'not_satisfied' as const,
        reason: 'Mandatory AP statutory asset declaration flagged unmet boundary.',
      },
      {
        group: 'Convener Quota Admission',
        status: 'satisfied' as const,
        reason: 'Admitted via state convener allotment category.',
      },
    ],
  },
] as const

const MULTILINGUAL_SHOWCASE: Record<
  SupportedLanguage,
  {
    langName: string
    question: string
    answer: string
    sourceTitle: string
    sourceUrl: string
  }
> = {
  en: {
    langName: 'English',
    question: 'What is required for PM-USP Central Sector renewal vs fresh?',
    answer:
      'Fresh applicants need Class XII board percentile qualification and regular enrolment verification. Renewals require 50% academic marks and 75% attendance in the preceding year.',
    sourceTitle: 'National Scholarship Portal (NSP)',
    sourceUrl: 'https://scholarships.gov.in',
  },
  te: {
    langName: 'తెలుగు',
    question: 'ఆంధ్రప్రదేశ్ జ్ఞానభూమి స్కాలర్‌షిప్‌కు ప్రధాన ఆదాయ పత్రం ఏమిటి?',
    answer:
      'దరఖాస్తుదారుడి కుటుంబ వార్షిక ఆదాయ ధృవీకరణ పత్రం మరియు కన్వీనర్ కోటా ప్రవేశ వివరాలు అధికారిక జ్ఞానభూమి పోర్టల్ నిబంధనల ప్రకారం తప్పనిసరి.',
    sourceTitle: 'AP Jnanabhumi Portal',
    sourceUrl: 'https://jnanabhumi.ap.gov.in',
  },
  hi: {
    langName: 'हिन्दी',
    question: 'पीएम-यूएसपी केंद्रीय क्षेत्र छात्रवृत्ति के लिए मुख्य दस्तावेज़ क्या हैं?',
    answer:
      'नए आवेदन के लिए कक्षा 12 बोर्ड प्रतिशत पात्रता, आय प्रमाण पत्र, संस्थान बोनफाइड और बैंक खाता मैपिंग राष्ट्रीय छात्रवृत्ति पोर्टल के अनुसार आवश्यक हैं।',
    sourceTitle: 'National Scholarship Portal (NSP)',
    sourceUrl: 'https://scholarships.gov.in',
  },
}

const JOURNEY_STEPS = [
  { code: '01', title: 'Fragmented Info', desc: 'Unstructured circulars & portal notices', icon: Compass },
  { code: '02', title: 'Structured Rules', desc: 'Verified income, caste & academic criteria', icon: Scale },
  { code: '03', title: 'Personalized Matches', desc: 'Deterministic classification by profile', icon: CheckCircle2 },
  { code: '04', title: 'Prep Roadmap', desc: 'Dependency-ordered Adaption guidance', icon: Sparkles },
  { code: '05', title: 'App Readiness', desc: 'Confirmed documents & portal action', icon: FileCheck2 },
] as const

export function MonolithChapters() {
  const { prefersReducedMotion } = useMotionPreference()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [regionTab, setRegionTab] = useState<'all' | 'ap' | 'central'>('all')
  const [schemes, setSchemes] = useState<VerifiedSchemeSummary[]>([])
  const [catalogTotal, setCatalogTotal] = useState<number | null>(null)
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0)
  const [sampleDocChecked, setSampleDocChecked] = useState(true)
  const [demoLang, setDemoLang] = useState<SupportedLanguage>('en')

  useEffect(() => {
    const controller = new AbortController()
    void fetchVerifiedSchemes({}, controller.signal).then((res) => {
      if (!controller.signal.aborted && res.ok && res.data) {
        setSchemes(res.data.items.slice(0, 6))
        setCatalogTotal(res.data.total ?? res.data.items.length)
      }
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (prefersReducedMotion || !rootRef.current) return

    const ctx = gsap.context(() => {
      const blocks = gsap.utils.toArray<HTMLElement>('.monolith-chapter-reveal')
      for (const el of blocks) {
        gsap.fromTo(
          el,
          { opacity: 0.85, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 95%',
              once: true,
            },
          },
        )
      }
    }, rootRef)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  const filteredCatalog =
    schemes.length > 0
      ? schemes
          .filter((item) => {
            if (regionTab === 'ap') return item.government_level === 'state'
            if (regionTab === 'central') return item.government_level === 'central'
            return true
          })
          .slice(0, 3)
          .map((item) => ({
            slug: item.slug,
            title: item.title,
            badge: item.state_or_ut || 'Central Government',
            benefit: item.benefits_summary,
            portal: item.official_page_url.replace(/^https?:\/\//, '').split('/')[0] || 'Official Portal',
          }))
      : FALLBACK_CATALOG_PREVIEW.filter((item) => regionTab === 'all' || item.region === regionTab)

  const activeScenario = SAMPLE_RULE_SCENARIOS[activeScenarioIdx]
  const activeLangDemo = MULTILINGUAL_SHOWCASE[demoLang]

  return (
    <div ref={rootRef}>
      {/* CHAPTER I — DISCOVER (Porcelain Canvas) */}
      <section
        aria-label="Chapter I: Discover Verified Scholarships"
        className="border-b border-[#0B1528]/10 bg-[#F8FAFC] py-16 text-[#0B1528] sm:py-24"
      >
        <div className="monolith-chapter-reveal mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-4 lg:col-span-5">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
                <span>Chapter I · Discover</span>
              </p>
              <h2 className="font-editorial text-4xl font-bold tracking-tight text-[#0B1528] sm:text-5xl lg:leading-[1.06]">
                Complicated circulars organized into one verified index.
              </h2>
              <p className="text-base leading-relaxed text-[#0B1528]/75">
                Every record links directly to its Ministry source—distinguishing direct grants, stipends, fee reimbursements, and education-loan interest subvention with clear state vs. central filters.
              </p>
              <div className="pt-2">
                <Link
                  to="/schemes"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857] hover:underline"
                >
                  <span>
                    {catalogTotal
                      ? `Browse all ${catalogTotal} verified schemes`
                      : 'Browse all curated schemes'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] p-1">
                  {(
                    [
                      { id: 'all', label: 'All Schemes' },
                      { id: 'ap', label: 'Andhra Pradesh' },
                      { id: 'central', label: 'Central India' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRegionTab(tab.id)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        regionTab === tab.id
                          ? 'bg-[#047857] text-[#F8FAFC]'
                          : 'text-[#0B1528]/75 hover:text-[#0B1528]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-medium text-[#0B1528]/60">
                  Live scheme preview ({filteredCatalog.length} shown)
                </span>
              </div>

              <div className="divide-y divide-[#0B1528]/10 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] shadow-[0_1px_2px_rgba(11,21,40,0.04)]">
                {filteredCatalog.map((item) => (
                  <div
                    key={item.slug}
                    className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-[#047857]/[0.03] sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#047857]">
                        {item.badge}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#0B1528] sm:text-lg">
                        {item.title}
                      </h3>
                      <p className="line-clamp-1 text-xs text-[#0B1528]/70">{item.benefit}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                      <span className="hidden text-xs font-medium text-[#0B1528]/55 md:inline">
                        {item.portal}
                      </span>
                      <Link
                        to={`/schemes/${item.slug}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#0B1528]/18 px-3.5 py-2 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857]"
                      >
                        <span>Inspect</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER II — UNDERSTAND (Midnight Navy Authority Band) */}
      <section
        aria-label="Chapter II: Deterministic Rule Reasoning"
        className="bg-[#0B1528] py-16 text-[#F8FAFC] sm:py-24"
      >
        <div className="monolith-chapter-reveal mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Interactive Illustrative Deterministic Rule Preview */}
            <div className="order-2 space-y-4 lg:order-1 lg:col-span-7">
              <div className="rounded-2xl border border-[#F8FAFC]/14 bg-[#F8FAFC]/[0.04] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F8FAFC]/12 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F8FAFC]/65">
                      Illustrative Decision Node Preview
                    </span>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#F8FAFC]">
                      {activeScenario.schemeTitle}
                    </h3>
                  </div>

                  <div className="inline-flex rounded-xl border border-[#F8FAFC]/18 p-1">
                    {SAMPLE_RULE_SCENARIOS.map((sc, idx) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setActiveScenarioIdx(idx)}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                          activeScenarioIdx === idx
                            ? 'bg-[#047857] text-[#F8FAFC]'
                            : 'text-[#F8FAFC]/70 hover:text-[#F8FAFC]'
                        }`}
                      >
                        {idx === 0 ? 'CSSS Fresh' : 'AP Jnanabhumi'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {activeScenario.nodes.map((node) => (
                    <div
                      key={node.group}
                      className="rounded-xl border border-[#F8FAFC]/14 bg-[#0B1528]/60 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#F8FAFC]">{node.group}</span>
                        {node.status === 'satisfied' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#047857] px-2 py-0.5 text-[11px] font-semibold text-[#F8FAFC]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            <span>Satisfied</span>
                          </span>
                        )}
                        {node.status === 'missing' && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#F8FAFC]/45 px-2 py-0.5 text-[11px] font-semibold text-[#F8FAFC]/90">
                            <HelpCircle className="h-3 w-3" aria-hidden="true" />
                            <span>Info Needed</span>
                          </span>
                        )}
                        {node.status === 'not_satisfied' && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#F8FAFC]/30 bg-[#F8FAFC]/12 px-2 py-0.5 text-[11px] font-semibold text-[#F8FAFC]">
                            <XCircle className="h-3 w-3" aria-hidden="true" />
                            <span>Unmet</span>
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#F8FAFC]/72">{node.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="order-1 space-y-4 lg:order-2 lg:col-span-5">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
                <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
                <span>Chapter II · Understand</span>
              </p>
              <h2 className="font-editorial text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl lg:leading-[1.06]">
                Deterministic rules—never an opaque guess.
              </h2>
              <p className="text-base leading-relaxed text-[#F8FAFC]/78">
                Our rules engine inspects domicile, income limits, academic percentiles, and category declarations individually—highlighting unmet rules and missing details transparently.
              </p>
              <div className="pt-2">
                <MagneticButton to="/eligibility" variant="primary" className="text-sm">
                  <span>Open Explainable Eligibility Check</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </MagneticButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER III & IV — PREPARE & COMMUNICATE (Structured Porcelain Canvas) */}
      <section
        aria-label="Chapters III and IV: Document Studio and Multilingual Assistant"
        className="border-b border-[#0B1528]/10 bg-[#F8FAFC] py-16 text-[#0B1528] sm:py-24"
      >
        <div className="monolith-chapter-reveal mx-auto max-w-[1400px] space-y-16 px-4 sm:px-6 lg:px-10">
          {/* Chapter III — Prepare */}
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
                Chapter III · Prepare
              </p>
              <h2 className="font-editorial text-4xl font-bold tracking-tight text-[#0B1528] sm:text-5xl lg:leading-[1.06]">
                Synthetic document inspection &amp; readiness checklists.
              </h2>
              <p className="text-base leading-relaxed text-[#0B1528]/75">
                Inspect certificates in-memory without retention, extract non-sensitive dates and authorities, confirm missing items manually, and build a scheme-specific checklist.
              </p>
              <div className="pt-1">
                <Link
                  to="/documents"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857] hover:underline"
                >
                  <span>Launch Document Intelligence Studio</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="grid gap-4 rounded-2xl border border-[#0B1528]/12 bg-[#0B1528]/[0.025] p-5 sm:grid-cols-12 sm:p-6">
                {/* Explicit Labeled Synthetic Sample Document */}
                <div className="rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] p-4 sm:col-span-5">
                  <span className="inline-block rounded bg-[#0B1528] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F8FAFC]">
                    Synthetic Sample Only
                  </span>
                  <p className="mt-2.5 font-display text-sm font-bold text-[#0B1528]">
                    Redacted Income Certificate
                  </p>
                  <div className="mt-3 space-y-2 border-t border-[#0B1528]/10 pt-3 text-xs text-[#0B1528]/75">
                    <div className="flex justify-between">
                      <span>Issuing Office:</span>
                      <strong className="text-[#0B1528]">Tahsildar (AP)</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Academic Year:</span>
                      <strong className="text-[#0B1528]">2025–2026</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Retention:</span>
                      <strong className="text-[#047857]">Zero (In-Memory)</strong>
                    </div>
                  </div>
                </div>

                {/* Resolved Checklist Mapping */}
                <div className="flex flex-col justify-between rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] p-4 sm:col-span-7">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                        Mapped Checklist Result (Demo)
                      </span>
                      <span className="font-display text-xs font-bold text-[#0B1528] tabular-nums">
                        {sampleDocChecked ? '1 / 1 Sample Ready' : '0 / 1 Sample Pending'}
                      </span>
                    </div>
                    <label className="mt-3 flex cursor-pointer items-center justify-between rounded-xl border border-[#047857]/30 bg-[#047857]/[0.05] px-3.5 py-3 text-xs">
                      <span className="font-semibold text-[#0B1528]">
                        Annual Family Income Certificate
                      </span>
                      <input
                        type="checkbox"
                        checked={sampleDocChecked}
                        onChange={(e) => setSampleDocChecked(e.target.checked)}
                        className="h-4 w-4 accent-[#047857]"
                      />
                    </label>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#0B1528]/65">
                    Try toggling above—real readiness percentages update deterministically from matched certificates and user confirmations.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Chapter IV — Communicate */}
          <div className="grid items-center gap-10 border-t border-[#0B1528]/10 pt-14 lg:grid-cols-12 lg:gap-12">
            <div className="order-2 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-xs sm:p-6 lg:order-1 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B1528]/10 pb-3.5">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0B1528]">
                  <Sparkles className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  <span>Grounded AI Assistant Preview</span>
                </span>
                <div className="inline-flex rounded-xl border border-[#0B1528]/14 p-1">
                  {(['en', 'te', 'hi'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setDemoLang(code)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        demoLang === code
                          ? 'bg-[#047857] text-[#F8FAFC]'
                          : 'text-[#0B1528]/70 hover:text-[#0B1528]'
                      }`}
                    >
                      {MULTILINGUAL_SHOWCASE[code].langName}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-3.5">
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm border border-[#047857]/25 bg-[#047857]/[0.1] px-4 py-2.5 text-sm font-medium text-[#0B1528]">
                  {activeLangDemo.question}
                </div>
                <div className="rounded-2xl border border-[#0B1528]/12 bg-[#0B1528]/[0.025] p-4 text-sm leading-relaxed text-[#0B1528]">
                  <p>{activeLangDemo.answer}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#0B1528]/10 pt-2.5 text-xs">
                    <span className="font-semibold text-[#0B1528]/65">Official Source:</span>
                    <a
                      href={activeLangDemo.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline"
                    >
                      <span>{activeLangDemo.sourceTitle}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="order-1 space-y-4 lg:order-2 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
                Chapter IV · Communicate
              </p>
              <h2 className="font-editorial text-4xl font-bold tracking-tight text-[#0B1528] sm:text-5xl lg:leading-[1.06]">
                Grounded answers in English, Telugu &amp; Hindi.
              </h2>
              <p className="text-base leading-relaxed text-[#0B1528]/75">
                Questions retrieve verified scheme records first—preserving numeric cutoffs, linking official sources, and explaining eligibility clearly in your chosen script.
              </p>
              <div className="pt-1">
                <Link
                  to="/assistant"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857] hover:underline"
                >
                  <span>Ask JANASATHI AI</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER V — PROCEED (Midnight Navy Editorial Closing Architecture) */}
      <section
        aria-label="Chapter V: Opportunity Should Never Be Lost in Complexity"
        className="bg-[#0B1528] py-16 text-[#F8FAFC] sm:py-24"
      >
        <div className="monolith-chapter-reveal mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="grid gap-3.5 border-b border-[#F8FAFC]/12 pb-12 sm:grid-cols-2 lg:grid-cols-5">
            {JOURNEY_STEPS.map((step) => {
              const Icon = step.icon
              return (
                <div
                  key={step.code}
                  className="rounded-2xl border border-[#F8FAFC]/14 bg-[#F8FAFC]/[0.04] p-4"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#F8FAFC]/65">
                    <span>STAGE {step.code}</span>
                    <Icon className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-[#F8FAFC]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#F8FAFC]/72">{step.desc}</p>
                </div>
              )
            })}
          </div>

          <div className="pt-12 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#047857]">
              Chapter V · Proceed
            </p>
            <h2 className="mx-auto mt-3 max-w-3xl font-editorial text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-[58px] lg:leading-[1.06]">
              Opportunity should never be lost in complexity.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#F8FAFC]/75">
              Start exploring verified Andhra Pradesh and Central scholarships without mandatory account registration—or sign in anytime to save checklists securely.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <MagneticButton to="/eligibility" variant="primary" className="px-7 py-3.5 text-sm">
                <span>Check My Eligibility</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </MagneticButton>
              <MagneticButton to="/schemes" variant="ghost" className="px-7 py-3.5 text-sm">
                <span>Explore Schemes</span>
              </MagneticButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
