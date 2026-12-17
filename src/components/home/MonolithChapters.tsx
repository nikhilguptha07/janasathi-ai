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
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { fetchVerifiedSchemes } from '../../services/apiClient'
import type { SupportedLanguage, VerifiedSchemeSummary } from '../../types'
import { BotanicalDivider, EngravedIrisSpecimen } from '../brand/EngravedIrisArtwork'
import { MagneticButton } from '../ui/MagneticButton'
import { ReadinessRing } from '../ui/ReadinessRing'
import { IntelligenceInMotionStage } from './IntelligenceInMotionStage'

gsap.registerPlugin(ScrollTrigger)

type DiscoveryFilterId = 'all' | 'central' | 'ap' | 'grant' | 'reimbursement' | 'loan'

const DISCOVERY_FILTERS: readonly { id: DiscoveryFilterId; label: string; toHref: string }[] = [
  { id: 'all', label: 'All Schemes', toHref: '/schemes' },
  { id: 'central', label: 'Central Government', toHref: '/schemes?region=central' },
  { id: 'ap', label: 'Andhra Pradesh', toHref: '/schemes?region=ap' },
  { id: 'grant', label: 'Direct Grants', toHref: '/schemes?support=grant' },
  { id: 'reimbursement', label: 'Fee Reimbursements', toHref: '/schemes?support=reimbursement' },
  { id: 'loan', label: 'Education Loan Support', toHref: '/schemes?support=loan' },
]

function classifySupportType(item: VerifiedSchemeSummary): 'grant' | 'reimbursement' | 'loan' {
  const combined = `${item.slug} ${item.scholarship_type || ''} ${item.benefits_summary}`.toLowerCase()
  if (combined.includes('vidyalaxmi') || combined.includes('loan') || combined.includes('subvention')) {
    return 'loan'
  }
  if (item.slug.includes('-rtf') || combined.includes('reimbursement')) {
    return 'reimbursement'
  }
  return 'grant'
}

const EXPLAINABLE_SCENARIOS = [
  {
    id: 'csss',
    tabLabel: 'PM-USP CSSS (Fresh)',
    schemeTitle: 'PM-USP Central Sector Scheme (Fresh)',
    verdictLabel: 'Needs Additional Information',
    branches: [
      {
        group: 'Income',
        status: 'satisfied' as const,
        reason: 'Annual family income reported within official statutory ceiling.',
      },
      {
        group: 'Education',
        status: 'satisfied' as const,
        reason: 'Class XII Board stream score clears the top 20th percentile requirement.',
      },
      {
        group: 'Region',
        status: 'satisfied' as const,
        reason: 'All-India eligible central sector scheme across recognized institutions.',
      },
      {
        group: 'Additional Requirements',
        status: 'missing' as const,
        reason: 'Full-time regular enrolment declaration needs student confirmation.',
      },
    ],
  },
  {
    id: 'ap-rtf',
    tabLabel: 'AP Vidya Deevena (RTF)',
    schemeTitle: 'AP Jnanabhumi Post-Matric / Vidya Deevena',
    verdictLabel: 'Mandatory Condition Unmet',
    branches: [
      {
        group: 'Region',
        status: 'satisfied' as const,
        reason: 'Andhra Pradesh domicile requirement verified against profile.',
      },
      {
        group: 'Income',
        status: 'satisfied' as const,
        reason: 'Household annual income satisfies state welfare cap.',
      },
      {
        group: 'Category & Quota',
        status: 'satisfied' as const,
        reason: 'Admitted via state convener allotment category.',
      },
      {
        group: 'Additional Requirements',
        status: 'not_satisfied' as const,
        reason: 'Statutory AP four-wheeler asset rule is unmet for submitted inputs.',
      },
    ],
  },
  {
    id: 'pragati',
    tabLabel: 'AICTE Pragati',
    schemeTitle: 'AICTE Pragati Scholarship for Girl Students',
    verdictLabel: 'Potentially Eligible',
    branches: [
      {
        group: 'Category & Girl Child',
        status: 'satisfied' as const,
        reason: 'Female applicant within two-girl-children per family limit.',
      },
      {
        group: 'Education',
        status: 'satisfied' as const,
        reason: '1st-year technical degree/diploma in an AICTE-approved college.',
      },
      {
        group: 'Income',
        status: 'satisfied' as const,
        reason: 'Annual family income reported within Rs. 8,00,000 limit.',
      },
      {
        group: 'Additional Requirements',
        status: 'satisfied' as const,
        reason: 'Confirmed no overlapping central technical fellowship.',
      },
    ],
  },
] as const

const JOURNEY_PATHWAY = [
  { code: '01', title: 'Discover', desc: 'Filter state & central schemes', to: '/schemes', icon: Compass },
  { code: '02', title: 'Evaluate', desc: 'Check each rule cleanly', to: '/eligibility', icon: Scale },
  { code: '03', title: 'Prepare', desc: 'Organize certificates', to: '/documents', icon: FileCheck2 },
  { code: '04', title: 'Review', desc: 'Confirm readiness & plan', to: '/journey', icon: Sparkles },
  { code: '05', title: 'Official Portal', desc: 'Apply directly on .gov.in', to: '/schemes', icon: ShieldCheck },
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
      'Fresh applicants need Class XII Board percentile qualification and regular enrolment verification. Renewals require 50% academic marks and 75% attendance in the preceding year.',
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

export function MonolithChapters() {
  const { language, setLanguage } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [discoveryTab, setDiscoveryTab] = useState<DiscoveryFilterId>('all')
  const [schemes, setSchemes] = useState<VerifiedSchemeSummary[]>([])
  const [catalogTotal, setCatalogTotal] = useState<number | null>(null)
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0)
  const [docIncomeChecked, setDocIncomeChecked] = useState(true)
  const [docBonafideChecked, setDocBonafideChecked] = useState(false)
  const [demoLang, setDemoLang] = useState<SupportedLanguage>(language)

  useEffect(() => {
    setDemoLang(language)
  }, [language])

  useEffect(() => {
    const controller = new AbortController()
    void fetchVerifiedSchemes({}, controller.signal).then((res) => {
      if (!controller.signal.aborted && res.ok && res.data) {
        setSchemes(res.data.items)
        setCatalogTotal(res.data.total ?? res.data.items.length)
      }
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (prefersReducedMotion || !rootRef.current) return
    const ctx = gsap.context(() => {
      const blocks = gsap.utils.toArray<HTMLElement>('.v2-section-reveal')
      for (const el of blocks) {
        gsap.fromTo(
          el,
          { opacity: 0.9, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.35,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 92%', once: true },
          },
        )
      }
    }, rootRef)
    return () => ctx.revert()
  }, [prefersReducedMotion])

  const filteredCatalog = schemes
    .filter((item) => {
      if (discoveryTab === 'ap') return item.government_level === 'state'
      if (discoveryTab === 'central') return item.government_level === 'central'
      if (discoveryTab === 'grant') return classifySupportType(item) === 'grant'
      if (discoveryTab === 'reimbursement') return classifySupportType(item) === 'reimbursement'
      if (discoveryTab === 'loan') return classifySupportType(item) === 'loan'
      return true
    })
    .slice(0, 4)

  const activeDiscoveryFilter =
    DISCOVERY_FILTERS.find((f) => f.id === discoveryTab) ?? DISCOVERY_FILTERS[0]
  const activeScenario = EXPLAINABLE_SCENARIOS[activeScenarioIdx]
  const activeLangDemo = MULTILINGUAL_SHOWCASE[demoLang]
  const sampleReadinessPct =
    Math.round(((Number(docIncomeChecked) + Number(docBonafideChecked)) / 2) * 100)

  return (
    <div ref={rootRef}>
      {/* SECTION 2 — SCHOLARSHIP DISCOVERY (Live Catalog Data) */}
      <section
        aria-label="Scholarship Discovery Preview"
        className="border-b border-[#0B1528]/10 bg-[#F8FAFC] py-14 text-[#0B1528] sm:py-20"
      >
        <div className="v2-section-reveal mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
                01 · Discovery Index
              </p>
              <h2 className="type-section-heading font-editorial font-bold text-[#0B1528] sm:text-4xl">
                Official circulars organized by support type and region.
              </h2>
              <p className="text-[15px] leading-relaxed text-[#0B1528]/76">
                Browse verified schemes directly by Central Government or Andhra Pradesh coverage—clearly distinguishing direct scholarship grants, tuition fee reimbursements, and education loan interest subventions.
              </p>
              <div className="pt-1">
                <Link
                  to={activeDiscoveryFilter.toHref}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857] hover:underline"
                >
                  <span>
                    {catalogTotal
                      ? `Explore all ${catalogTotal} verified schemes`
                      : 'Explore verified scheme directory'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {DISCOVERY_FILTERS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDiscoveryTab(tab.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        discoveryTab === tab.id
                          ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                          : 'border-[#0B1528]/14 bg-[#F8FAFC] text-[#0B1528]/78 hover:border-[#047857]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#0B1528]/10 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] shadow-[0_1px_2px_rgba(11,21,40,0.04)]">
                {filteredCatalog.length === 0 ? (
                  <div className="p-6 text-sm text-[#0B1528]/70">
                    Loading live verified scholarship records...
                  </div>
                ) : (
                  filteredCatalog.map((item) => {
                    const support = classifySupportType(item)
                    return (
                      <div
                        key={item.slug}
                        className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-[#047857]/[0.03] sm:flex-row sm:items-center sm:px-5"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                            <span className="text-[#047857]">
                              {item.state_or_ut || 'Central Government'}
                            </span>
                            <span className="rounded-md border border-[#0B1528]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#0B1528]/75">
                              {support === 'loan'
                                ? 'Education Loan'
                                : support === 'reimbursement'
                                  ? 'Fee Reimbursement'
                                  : 'Direct Grant'}
                            </span>
                          </div>
                          <h3 className="font-display text-sm font-bold text-[#0B1528] sm:text-base">
                            {item.title}
                          </h3>
                          <p className="line-clamp-1 text-xs text-[#0B1528]/70">
                            {item.benefits_summary}
                          </p>
                        </div>

                        <Link
                          to={`/schemes/${item.slug}`}
                          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-[#0B1528]/18 px-3 py-1.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] sm:self-center"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — EXPLAINABLE INTELLIGENCE (Connected Decision Branch Demo) */}
      <section
        aria-label="Explainable Eligibility Demonstration"
        className="border-b border-[#0B1528]/10 bg-[#F8FAFC] py-14 text-[#0B1528] sm:py-20"
      >
        <div className="v2-section-reveal mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="rounded-2xl border border-[#0B1528]/12 bg-[#0B1528] p-6 text-[#F8FAFC] sm:p-8">
            <div className="flex flex-col justify-between gap-4 border-b border-[#F8FAFC]/12 pb-5 lg:flex-row lg:items-center">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#34D399]">
                  02 · Explainable Intelligence (Illustrative Preview)
                </span>
                <h2 className="font-editorial text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                  {activeScenario.schemeTitle}
                </h2>
                <p className="text-xs text-[#F8FAFC]/70">
                  Outcome: <strong className="text-[#F8FAFC]">{activeScenario.verdictLabel}</strong> · Select any condition scenario to inspect how rules connect.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#F8FAFC]/16 bg-[#F8FAFC]/[0.04] p-1">
                {EXPLAINABLE_SCENARIOS.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveScenarioIdx(idx)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activeScenarioIdx === idx
                        ? 'bg-[#047857] text-[#F8FAFC]'
                        : 'text-[#F8FAFC]/75 hover:text-[#F8FAFC]'
                    }`}
                  >
                    {sc.tabLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid items-center gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-[#F8FAFC]/18 bg-[#11203A] p-5 lg:col-span-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#34D399]">
                  Selected Rule Tree
                </p>
                <p className="mt-1.5 font-display text-base font-bold text-[#F8FAFC]">
                  {activeScenario.schemeTitle}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#F8FAFC]/75">
                  Every criterion is checked independently against published statutory bounds. Missing inputs stay open rather than passing silently.
                </p>
                <Link
                  to="/eligibility"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399] hover:underline"
                >
                  <span>Check your own eligibility</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {/* Botanical & Circuit Connector Axis */}
              <div className="hidden lg:col-span-1 lg:flex lg:items-center lg:justify-center" aria-hidden="true">
                <svg viewBox="0 0 48 160" className="h-36 w-10" fill="none">
                  {[22, 60, 98, 136].map((y, idx) => (
                    <path
                      key={y}
                      d={`M0 80 C20 80, 26 ${y}, 48 ${y}`}
                      stroke={activeScenario.branches[idx]?.status === 'not_satisfied' ? '#F87171' : '#34D399'}
                      strokeOpacity="0.6"
                      strokeWidth="1.75"
                      strokeDasharray={activeScenario.branches[idx]?.status === 'missing' ? '3 3' : undefined}
                    />
                  ))}
                </svg>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
                {activeScenario.branches.map((branch) => (
                  <div
                    key={branch.group}
                    className="rounded-xl border border-[#F8FAFC]/14 bg-[#F8FAFC]/[0.05] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-[#F8FAFC]">
                        {branch.group}
                      </span>
                      {branch.status === 'satisfied' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#047857] px-2.5 py-0.5 text-[10px] font-semibold text-[#F8FAFC]">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>Satisfied</span>
                        </span>
                      )}
                      {branch.status === 'missing' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#F8FAFC]/45 px-2.5 py-0.5 text-[10px] font-semibold text-[#F8FAFC]/90">
                          <HelpCircle className="h-3 w-3" aria-hidden="true" />
                          <span>Info Needed</span>
                        </span>
                      )}
                      {branch.status === 'not_satisfied' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#F8FAFC]/30 bg-[#B91C1C]/40 px-2.5 py-0.5 text-[10px] font-semibold text-[#F8FAFC]">
                          <XCircle className="h-3 w-3" aria-hidden="true" />
                          <span>Unmet</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#F8FAFC]/75">
                      {branch.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 & 6 — DOCUMENT INTELLIGENCE + MULTILINGUAL ACCESSIBILITY */}
      <section
        aria-label="Document Readiness and Multilingual Access"
        className="border-b border-[#0B1528]/10 bg-[#F8FAFC] py-14 text-[#0B1528] sm:py-20"
      >
        <div className="v2-section-reveal mx-auto max-w-[1400px] space-y-12 px-4 sm:px-6 lg:px-10">
          {/* Document Readiness Preview */}
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
                03 · Document Intelligence
              </p>
              <h2 className="type-section-heading font-editorial font-bold text-[#0B1528] sm:text-4xl">
                Verify required certificates in memory—without server storage.
              </h2>
              <p className="text-[15px] leading-relaxed text-[#0B1528]/76">
                Extract non-sensitive authorities and academic years cleanly from redacted PDFs or scans, compare against mandatory portal lists, or confirm sensitive IDs privately via manual checkboxes.
              </p>
              <Link
                to="/documents"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857] hover:underline"
              >
                <span>Open Document Intelligence Studio</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-2xl border border-[#0B1528]/12 bg-[#0B1528]/[0.025] p-5 sm:p-6 lg:col-span-7">
              <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[#0B1528] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F8FAFC]">
                      Synthetic Sample Preview
                    </span>
                    <span className="text-xs font-semibold text-[#047857]">
                      Zero Disk Retention
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#0B1528]/12 bg-[#F8FAFC] p-4 text-xs space-y-2">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#0B1528]/60">Document Type:</span>
                      <strong className="text-[#0B1528]">Income Certificate (Sample)</strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#0B1528]/60">Issuing Authority:</span>
                      <strong className="text-[#0B1528]">Tahsildar Revenue Office</strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#0B1528]/60">Validity Cycle:</span>
                      <strong className="text-[#047857]">Academic Year 2026–27</strong>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] px-3.5 py-2 text-xs">
                      <span className="font-semibold text-[#0B1528]">Annual Family Income Certificate</span>
                      <input
                        type="checkbox"
                        checked={docIncomeChecked}
                        onChange={(e) => setDocIncomeChecked(e.target.checked)}
                        className="h-4 w-4 accent-[#047857]"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] px-3.5 py-2 text-xs">
                      <span className="font-semibold text-[#0B1528]">Institution Bonafide Letter</span>
                      <input
                        type="checkbox"
                        checked={docBonafideChecked}
                        onChange={(e) => setDocBonafideChecked(e.target.checked)}
                        className="h-4 w-4 accent-[#047857]"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center rounded-xl border border-[#0B1528]/10 bg-[#F8FAFC] p-5">
                  <ReadinessRing percentage={sampleReadinessPct} surface="porcelain" size="md" label="Sample" />
                  <p className="mt-2 text-[11px] font-medium text-[#0B1528]/65">Interactive Preview</p>
                </div>
              </div>
            </div>
          </div>

          <BotanicalDivider />

          {/* Section 6: Multilingual Functional Accessibility Showcase */}
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="order-2 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-[0_1px_2px_rgba(11,21,40,0.04)] sm:p-6 lg:order-1 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B1528]/10 pb-3.5">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0B1528]">
                  <Sparkles className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  <span>Grounded Multilingual Assistant</span>
                </span>
                <div className="inline-flex rounded-xl border border-[#0B1528]/14 p-1">
                  {(['en', 'te', 'hi'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setDemoLang(code)
                        setLanguage(code)
                      }}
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

              <div className="mt-4 space-y-3">
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm border border-[#047857]/25 bg-[#047857]/[0.1] px-4 py-2.5 text-sm font-medium text-[#0B1528]">
                  {activeLangDemo.question}
                </div>
                <div className="rounded-2xl border border-[#0B1528]/12 bg-[#0B1528]/[0.025] p-4 text-sm leading-relaxed text-[#0B1528]">
                  <p>{activeLangDemo.answer}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#0B1528]/10 pt-2.5 text-xs">
                    <span className="font-semibold text-[#0B1528]/65">Official Reference:</span>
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
                04 · Multilingual Clarity
              </p>
              <h2 className="type-section-heading font-editorial font-bold text-[#0B1528] sm:text-4xl">
                English, Telugu &amp; Hindi—preserving every statutory cutoff.
              </h2>
              <p className="text-[15px] leading-relaxed text-[#0B1528]/76">
                Switch languages across every page, scheme summary, eligibility rule explanation, AI assistant thread, and downloadable PDF dossier without altering official income caps or portal URLs.
              </p>
              <Link
                to="/assistant"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#047857] hover:underline"
              >
                <span>Open Multilingual Assistant</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 — CONNECTED PERSONALIZED JOURNEY PATHWAY */}
      <section
        aria-label="Citizen Preparation Pathway"
        className="border-b border-[#0B1528]/10 bg-[#F8FAFC] py-14 text-[#0B1528] sm:py-20"
      >
        <div className="v2-section-reveal mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
                05 · Personalized Pathway
              </p>
              <h2 className="type-section-heading mt-1 font-editorial font-bold text-[#0B1528] sm:text-4xl">
                Five clear stages from discovery to official submission.
              </h2>
            </div>
            <Link
              to="/journey"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:underline"
            >
              <span>Open My Journey Workspace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="relative mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {JOURNEY_PATHWAY.map((step) => {
              const Icon = step.icon
              return (
                <Link
                  key={step.code}
                  to={step.to}
                  className="group rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-[0_1px_2px_rgba(11,21,40,0.04)] transition-colors hover:border-[#047857]"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#0B1528]/55">
                    <span>STAGE {step.code}</span>
                    <Icon className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-[#0B1528] group-hover:text-[#047857]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#0B1528]/70">{step.desc}</p>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Interactive Product-Layer Transformation Workbench */}
      <IntelligenceInMotionStage catalogTotal={catalogTotal} />

      {/* SECTION 7 — FINAL MIDNIGHT NAVY CTA WITH ENGRAVED IRIS */}
      <section
        aria-label="Begin Your Scholarship Preparation"
        className="relative overflow-hidden bg-[#0B1528] py-16 text-[#F8FAFC] sm:py-24"
      >
        <EngravedIrisSpecimen
          surface="navy"
          accentOpacity={0.28}
          className="absolute -left-16 -top-12 h-80 w-80 sm:left-6 sm:h-96 sm:w-96"
        />

        <div className="v2-section-reveal relative z-10 mx-auto max-w-[1400px] px-4 text-center sm:px-6 lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#34D399]">
            Begin With Clarity
          </p>
          <h2 className="mx-auto mt-3 max-w-3xl font-editorial text-4xl font-bold tracking-tight text-[#F8FAFC] sm:text-5xl lg:text-[58px] lg:leading-[1.06]">
            Your opportunity starts here.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#F8FAFC]/76">
            Explore verified Andhra Pradesh and Central Government scholarships as a guest immediately—or sign in anytime to save checklists, profile matches, and downloadable preparation reports.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <MagneticButton to="/schemes" variant="primary" className="px-7 py-3.5 text-sm">
              <span>Explore Scholarships</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MagneticButton>
            <MagneticButton to="/eligibility" variant="ghost" className="px-7 py-3.5 text-sm">
              <span>Check My Eligibility</span>
            </MagneticButton>
          </div>
        </div>
      </section>
    </div>
  )
}
