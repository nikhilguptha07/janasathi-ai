import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Columns3,
  Download,
  HelpCircle,
  RotateCcw,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react'
import { ExplainableEligibilityGraph } from '../components/eligibility/ExplainableEligibilityGraph'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { ReportPreviewModal, type ReportExportTarget } from '../components/reports/ReportPreviewModal'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import {
  CATEGORY_OPTIONS,
  EDUCATION_OPTIONS,
  STATES_OPTIONS,
} from '../data/eligibilityOptions'
import { evaluateEligibility } from '../services/apiClient'
import { translateWithCache } from '../services/translationCache'
import type {
  EligibilityEvaluatePayload,
  EligibilityEvaluateResponse,
  RuleEvaluationStatus,
  SchemeVerdict,
} from '../types'

const WIZARD_STEPS = [
  { id: 0, code: '01', label: 'Identity & Region' },
  { id: 1, code: '02', label: 'Academics & Entry' },
  { id: 2, code: '03', label: 'Income & Study' },
  { id: 3, code: '04', label: 'Regional Declarations' },
] as const

const RULE_STATUS_META: Record<
  RuleEvaluationStatus,
  { badgeClass: string; Icon: typeof CheckCircle2 }
> = {
  satisfied: {
    badgeClass: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
    Icon: CheckCircle2,
  },
  not_satisfied: {
    badgeClass: 'bg-[#0B1528] text-[#F8FAFC] border-[#0B1528]',
    Icon: XCircle,
  },
  additional_information_required: {
    badgeClass: 'bg-[#F8FAFC] text-[#0B1528] border-dashed border-[#0B1528]/55',
    Icon: HelpCircle,
  },
}

const VERDICT_TONE: Record<SchemeVerdict, 'emerald' | 'dashed' | 'navy'> = {
  potentially_eligible: 'emerald',
  needs_more_info: 'dashed',
  not_eligible: 'navy',
}

const CREAM_INPUT_CLASS =
  'mt-2 w-full min-h-[48px] rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-3 text-base text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none'

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function parseOptionalBool(raw: string): boolean | null {
  if (raw === 'yes') return true
  if (raw === 'no') return false
  return null
}

function TriStateToggle({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (next: string) => void
}) {
  return (
    <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] p-4">
      <span className="text-sm font-semibold leading-snug text-[#0B1528]">{label}</span>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label={label}>
        {(
          [
            { id: 'yes', text: 'Yes' },
            { id: 'no', text: 'No' },
            { id: '', text: 'Skip' },
          ] as const
        ).map((opt) => {
          const active = value === opt.id
          return (
            <button
              key={opt.text}
              type="button"
              onClick={() => onChange(opt.id)}
              aria-pressed={active}
              className={`min-h-[40px] rounded-lg border px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? opt.id === 'yes'
                    ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                    : opt.id === 'no'
                      ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                      : 'border-[#0B1528]/40 bg-[#0B1528]/10 text-[#0B1528]'
                  : 'border-[#0B1528]/15 bg-[#F8FAFC] text-[#0B1528]/75 hover:border-[#047857]'
              }`}
            >
              {opt.text}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function EligibilityPage() {
  const [searchParams] = useSearchParams()
  const preselectedSlug = searchParams.get('scheme')
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const {
    isAuthenticated,
    profile,
    eligibilityInput,
    latestEvaluation,
    savedSchemeSlugs,
    comparedSchemeSlugs,
    toggleSavedScheme,
    toggleCompareScheme,
    saveProfile,
    runPersonalizedMatching,
    setEligibilityEvaluation,
  } = useSession()
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({})
  const [currentStep, setCurrentStep] = useState(0)
  const [stepDirection, setStepDirection] = useState<1 | -1>(1)
  const [verdictFilter, setVerdictFilter] = useState<'all' | SchemeVerdict>('all')
  const [reportTarget, setReportTarget] = useState<ReportExportTarget | null>(null)
  const [evaluatedPayload, setEvaluatedPayload] = useState<EligibilityEvaluatePayload | null>(null)

  const goToStep = (nextStep: number) => {
    const bounded = Math.max(0, Math.min(WIZARD_STEPS.length - 1, nextStep))
    setStepDirection(bounded >= currentStep ? 1 : -1)
    setCurrentStep(bounded)
  }

  const [ageStr, setAgeStr] = useState(
    eligibilityInput.age !== undefined && eligibilityInput.age !== null
      ? String(eligibilityInput.age)
      : '',
  )
  const [stateOrUt, setStateOrUt] = useState(
    eligibilityInput.state_or_ut ?? profile?.state_or_ut ?? '',
  )
  const [educationLevel, setEducationLevel] = useState(eligibilityInput.education_level ?? '')
  const [applicationType, setApplicationType] = useState<'fresh' | 'renewal' | ''>(
    eligibilityInput.application_type ?? '',
  )
  const [incomeStr, setIncomeStr] = useState(
    eligibilityInput.annual_family_income_inr !== undefined &&
      eligibilityInput.annual_family_income_inr !== null
      ? String(eligibilityInput.annual_family_income_inr)
      : '',
  )
  const [gender, setGender] = useState(eligibilityInput.gender ?? '')
  const [socialCategory, setSocialCategory] = useState(eligibilityInput.social_category ?? '')
  const [disabilityStr, setDisabilityStr] = useState(
    eligibilityInput.disability_percent !== undefined &&
      eligibilityInput.disability_percent !== null
      ? String(eligibilityInput.disability_percent)
      : '',
  )
  const [class12PctStr, setClass12PctStr] = useState(
    eligibilityInput.class12_percentile !== undefined &&
      eligibilityInput.class12_percentile !== null
      ? String(eligibilityInput.class12_percentile)
      : '',
  )
  const [prevExamPctStr, setPrevExamPctStr] = useState(
    eligibilityInput.previous_exam_percent !== undefined &&
      eligibilityInput.previous_exam_percent !== null
      ? String(eligibilityInput.previous_exam_percent)
      : '',
  )
  const [attendanceStr, setAttendanceStr] = useState(
    eligibilityInput.attendance_percent !== undefined &&
      eligibilityInput.attendance_percent !== null
      ? String(eligibilityInput.attendance_percent)
      : '',
  )
  const [noOtherScholarship, setNoOtherScholarship] = useState(
    eligibilityInput.no_other_scholarship === true
      ? 'yes'
      : eligibilityInput.no_other_scholarship === false
        ? 'no'
        : '',
  )
  const [aicteApproved, setAicteApproved] = useState(
    eligibilityInput.aicte_approved_institution === true
      ? 'yes'
      : eligibilityInput.aicte_approved_institution === false
        ? 'no'
        : '',
  )
  const [govtSchool, setGovtSchool] = useState(
    eligibilityInput.govt_or_aided_school === true
      ? 'yes'
      : eligibilityInput.govt_or_aided_school === false
        ? 'no'
        : '',
  )
  const [notFullTimeEmployed, setNotFullTimeEmployed] = useState(
    eligibilityInput.not_full_time_employed === true
      ? 'yes'
      : eligibilityInput.not_full_time_employed === false
        ? 'no'
        : '',
  )
  const [apConvenerQuota, setApConvenerQuota] = useState(
    eligibilityInput.ap_convener_quota === true
      ? 'yes'
      : eligibilityInput.ap_convener_quota === false
        ? 'no'
        : '',
  )
  const [apLandLimit, setApLandLimit] = useState(
    eligibilityInput.ap_land_within_limit === true
      ? 'yes'
      : eligibilityInput.ap_land_within_limit === false
        ? 'no'
        : '',
  )
  const [apNoFourWheeler, setApNoFourWheeler] = useState(
    eligibilityInput.ap_no_four_wheeler === true
      ? 'yes'
      : eligibilityInput.ap_no_four_wheeler === false
        ? 'no'
        : '',
  )
  const [apUrbanPropLimit, setApUrbanPropLimit] = useState(
    eligibilityInput.ap_urban_property_within_limit === true
      ? 'yes'
      : eligibilityInput.ap_urban_property_within_limit === false
        ? 'no'
        : '',
  )
  const [apNoGovtEmp, setApNoGovtEmp] = useState(
    eligibilityInput.ap_no_govt_employee_or_pensioner === true
      ? 'yes'
      : eligibilityInput.ap_no_govt_employee_or_pensioner === false
        ? 'no'
        : '',
  )
  const [apNoTaxPayee, setApNoTaxPayee] = useState(
    eligibilityInput.ap_no_income_tax_payee === true
      ? 'yes'
      : eligibilityInput.ap_no_income_tax_payee === false
        ? 'no'
        : '',
  )
  const [firstTimeCoaching, setFirstTimeCoaching] = useState(
    eligibilityInput.first_time_coaching_applicant === true
      ? 'yes'
      : eligibilityInput.first_time_coaching_applicant === false
        ? 'no'
        : '',
  )
  const [gateQualified, setGateQualified] = useState(
    eligibilityInput.gate_gpat_ceed_qualified === true
      ? 'yes'
      : eligibilityInput.gate_gpat_ceed_qualified === false
        ? 'no'
        : '',
  )
  const [singleGirlChild, setSingleGirlChild] = useState(
    eligibilityInput.single_girl_child === true
      ? 'yes'
      : eligibilityInput.single_girl_child === false
        ? 'no'
        : '',
  )
  const [swanathEligible, setSwanathEligible] = useState(
    eligibilityInput.swanath_eligible_category === true
      ? 'yes'
      : eligibilityInput.swanath_eligible_category === false
        ? 'no'
        : '',
  )

  const [evaluating, setEvaluating] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [response, setResponse] = useState<EligibilityEvaluateResponse | null>(latestEvaluation)
  const [expandedSchemes, setExpandedSchemes] = useState<Record<string, boolean>>({})
  const [selectedGraphSlug, setSelectedGraphSlug] = useState('')
  const [wizardCollapsed, setWizardCollapsed] = useState(false)

  useEffect(() => {
    if (language === 'en' || !response?.results?.length) return
    const controller = new AbortController()
    const texts = response.results.flatMap((sch) => [
      sch.title,
      ...sch.criteria.flatMap((c) => [c.rule_label, c.explanation]),
    ])
    void translateWithCache(language, texts, 'eligibility-explanations', controller.signal).then(
      (res) => {
        if (!controller.signal.aborted) {
          setTranslatedMap((prev) => ({ ...prev, ...res.map }))
        }
      },
    )
    return () => controller.abort()
  }, [language, response])

  const tr = (text: string): string => (language === 'en' ? text : (translatedMap[text] ?? text))

  const handleReset = () => {
    setAgeStr('')
    setStateOrUt('')
    setEducationLevel('')
    setApplicationType('')
    setIncomeStr('')
    setGender('')
    setSocialCategory('')
    setDisabilityStr('')
    setClass12PctStr('')
    setPrevExamPctStr('')
    setAttendanceStr('')
    setNoOtherScholarship('')
    setAicteApproved('')
    setGovtSchool('')
    setNotFullTimeEmployed('')
    setApConvenerQuota('')
    setApLandLimit('')
    setApNoFourWheeler('')
    setApUrbanPropLimit('')
    setApNoGovtEmp('')
    setApNoTaxPayee('')
    setFirstTimeCoaching('')
    setGateQualified('')
    setSingleGirlChild('')
    setSwanathEligible('')
    setCurrentStep(0)
    setErrorMsg('')
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setEvaluating(true)
    setErrorMsg('')

    const payload: EligibilityEvaluatePayload = {
      age: parseOptionalNumber(ageStr),
      state_or_ut: stateOrUt.trim() || null,
      education_level: educationLevel.trim() || null,
      application_type: applicationType || null,
      annual_family_income_inr: parseOptionalNumber(incomeStr),
      gender: gender.trim() || null,
      social_category: socialCategory.trim() || null,
      disability_percent: parseOptionalNumber(disabilityStr),
      class12_percentile: parseOptionalNumber(class12PctStr),
      previous_exam_percent: parseOptionalNumber(prevExamPctStr),
      attendance_percent: parseOptionalNumber(attendanceStr),
      no_other_scholarship: parseOptionalBool(noOtherScholarship),
      aicte_approved_institution: parseOptionalBool(aicteApproved),
      govt_or_aided_school: parseOptionalBool(govtSchool),
      not_full_time_employed: parseOptionalBool(notFullTimeEmployed),
      ap_convener_quota: parseOptionalBool(apConvenerQuota),
      ap_land_within_limit: parseOptionalBool(apLandLimit),
      ap_no_four_wheeler: parseOptionalBool(apNoFourWheeler),
      ap_urban_property_within_limit: parseOptionalBool(apUrbanPropLimit),
      ap_no_govt_employee_or_pensioner: parseOptionalBool(apNoGovtEmp),
      ap_no_income_tax_payee: parseOptionalBool(apNoTaxPayee),
      first_time_coaching_applicant: parseOptionalBool(firstTimeCoaching),
      gate_gpat_ceed_qualified: parseOptionalBool(gateQualified),
      single_girl_child: parseOptionalBool(singleGirlChild),
      swanath_eligible_category: parseOptionalBool(swanathEligible),
      scheme_slugs: preselectedSlug ? [preselectedSlug] : null,
    }

    const res = await evaluateEligibility(payload)
    setEvaluating(false)

    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? 'Unable to reach FastAPI eligibility evaluator.')
      return
    }

    setResponse(res.data)
    setEvaluatedPayload(payload)
    setEligibilityEvaluation(payload, res.data)
    if (isAuthenticated && profile) {
      const { scheme_slugs: _omitSlugs, ...matchingSlice } = payload
      void saveProfile({
        full_name: profile.full_name || 'Citizen',
        preferred_language: profile.preferred_language || language,
        state_or_ut: payload.state_or_ut ?? profile.state_or_ut ?? '',
        district: profile.district ?? '',
        age_band: payload.age != null ? String(payload.age) : profile.age_band ?? '',
        occupation:
          EDUCATION_OPTIONS.find((opt) => opt.value === payload.education_level)?.label ||
          profile.occupation ||
          '',
        matching_profile: matchingSlice,
      })
    }
    void runPersonalizedMatching(payload)
    setSelectedGraphSlug('')
    setWizardCollapsed(false)
  }

  const filteredResults =
    response?.results.filter((item) => verdictFilter === 'all' || item.verdict === verdictFilter) ??
    []

  const focusedGraphScheme =
    filteredResults.find((item) => item.slug === selectedGraphSlug) ?? filteredResults[0] ?? null

  const stepProgressPct = ((currentStep + 1) / WIZARD_STEPS.length) * 100

  return (
    <PageShell
      surface="porcelain"
      breadcrumbSection="Eligibility"
      eyebrow="Assessment"
      title={t.eligibilityPage.title}
      subtitle={t.eligibilityPage.subtitle}
      badge={preselectedSlug ? `Focused: ${preselectedSlug}` : 'Deterministic Rules Engine'}
      actions={
        response ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setWizardCollapsed((prev) => !prev)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-4 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
              <span>{wizardCollapsed ? 'Edit Answers' : 'Focus Results'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWizardCollapsed(false)
                setCurrentStep(0)
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] cursor-pointer"
            >
              <span>Evaluate Again</span>
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-8">
        <PhaseNotice
          surface="porcelain"
          title={t.eligibilityPage.disclaimerTitle}
          description={t.eligibilityPage.disclaimerBody}
        />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Guided 4-Step Wizard */}
          {!wizardCollapsed && (
          <EditorialCard surface="porcelain" className="h-fit space-y-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                <h2 className="font-display text-xl font-extrabold text-[#0B1528]">
                  {t.eligibilityPage.inputsHeading}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#047857] hover:text-[#0B1528] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Connected Four-Step Progress Track with Animated Connector */}
            <div className="space-y-4">
              <div className="relative flex items-center justify-between px-2">
                <div
                  aria-hidden="true"
                  className="absolute left-6 right-6 top-5 h-1 rounded-full bg-[#0B1528]/12"
                />
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{ scaleX: currentStep / (WIZARD_STEPS.length - 1) }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 320, damping: 32 }
                  }
                  style={{ transformOrigin: 'left center' }}
                  className="absolute left-6 right-6 top-5 h-1 rounded-full bg-[#047857]"
                />
                {WIZARD_STEPS.map((st) => {
                  const active = currentStep === st.id
                  const done = st.id < currentStep
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => goToStep(st.id)}
                      aria-label={`Step ${st.id + 1}: ${st.label}`}
                      aria-current={active ? 'step' : undefined}
                      className="relative z-10 flex flex-col items-center gap-1.5 cursor-pointer"
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-200 ${
                          active
                            ? 'scale-105 border-[#047857] bg-[#047857] text-[#F8FAFC] shadow-sm'
                            : done
                              ? 'border-[#047857] bg-[#F8FAFC] text-[#047857]'
                              : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528]/60 hover:border-[#047857]'
                        }`}
                      >
                        {st.code}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#047857]/[0.06] px-4 py-3">
                <span className="font-display text-base font-bold text-[#0B1528]">
                  Step {WIZARD_STEPS[currentStep]?.code}: {WIZARD_STEPS[currentStep]?.label}
                </span>
                <span className="font-mono text-sm font-bold text-[#047857]">
                  {Math.round(stepProgressPct)}%
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <AnimatePresence mode="wait" custom={stepDirection}>
                {currentStep === 0 && (
                  <motion.div
                    key="step-0"
                    initial={prefersReducedMotion ? false : { opacity: 0, x: stepDirection * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: stepDirection * -24 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                    className="space-y-5"
                  >
                    <p className="text-base font-medium leading-relaxed text-[#0B1528]/80">
                      Where do you reside, and which demographic details apply to your application?
                    </p>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="elig-age"
                          className="block text-sm font-semibold text-[#0B1528]"
                        >
                          Age (Years)
                        </label>
                        <input
                          id="elig-age"
                          type="number"
                          min={1}
                          max={100}
                          value={ageStr}
                          onChange={(e) => setAgeStr(e.target.value)}
                          placeholder="e.g., 19"
                          className={CREAM_INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="elig-state"
                          className="block text-sm font-semibold text-[#0B1528]"
                        >
                          State / UT Domicile
                        </label>
                        <select
                          id="elig-state"
                          value={stateOrUt}
                          onChange={(e) => setStateOrUt(e.target.value)}
                          className={CREAM_INPUT_CLASS}
                        >
                          <option value="">Not provided</option>
                          {STATES_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="elig-category"
                          className="block text-sm font-semibold text-[#0B1528]"
                        >
                          Social Category
                        </label>
                        <select
                          id="elig-category"
                          value={socialCategory}
                          onChange={(e) => setSocialCategory(e.target.value)}
                          className={CREAM_INPUT_CLASS}
                        >
                          <option value="">Not provided</option>
                          {CATEGORY_OPTIONS.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="elig-gender"
                          className="block text-sm font-semibold text-[#0B1528]"
                        >
                          Gender
                        </label>
                        <select
                          id="elig-gender"
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className={CREAM_INPUT_CLASS}
                        >
                          <option value="">Not provided</option>
                          <option value="female">Female</option>
                          <option value="male">Male</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="elig-disability"
                        className="block text-sm font-semibold text-[#0B1528]"
                      >
                        Disability % (if applicable, Saksham &gt;=40%)
                      </label>
                      <input
                        id="elig-disability"
                        type="number"
                        min={0}
                        max={100}
                        value={disabilityStr}
                        onChange={(e) => setDisabilityStr(e.target.value)}
                        placeholder="Leave blank if not applicable"
                        className={CREAM_INPUT_CLASS}
                      />
                    </div>
                  </motion.div>
                )}

                {currentStep === 1 && (
                  <motion.div
                    key="step-1"
                    initial={prefersReducedMotion ? false : { opacity: 0, x: stepDirection * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: stepDirection * -24 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                    className="space-y-5"
                  >
                    <p className="text-base font-medium leading-relaxed text-[#0B1528]/80">
                      What course level, entry track, and verified marks or attendance apply to you?
                    </p>
                    <div>
                      <label
                        htmlFor="elig-edu"
                        className="block text-sm font-semibold text-[#0B1528]"
                      >
                        Academic / Education Level
                      </label>
                      <select
                        id="elig-edu"
                        value={educationLevel}
                        onChange={(e) => setEducationLevel(e.target.value)}
                        className={CREAM_INPUT_CLASS}
                      >
                        <option value="">Not provided</option>
                        {EDUCATION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="elig-app-type"
                        className="block text-sm font-semibold text-[#0B1528]"
                      >
                        Application Type (PM-USP CSSS)
                      </label>
                      <select
                        id="elig-app-type"
                        value={applicationType}
                        onChange={(e) =>
                          setApplicationType(e.target.value as 'fresh' | 'renewal' | '')
                        }
                        className={CREAM_INPUT_CLASS}
                      >
                        <option value="">Not selected</option>
                        <option value="fresh">Fresh Application (1st Year)</option>
                        <option value="renewal">Renewal Application (Continuing)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="elig-c12"
                          className="block text-sm font-semibold text-[#0B1528]"
                        >
                          Class 12 %ile
                        </label>
                        <input
                          id="elig-c12"
                          type="number"
                          min={0}
                          max={100}
                          step="0.1"
                          value={class12PctStr}
                          onChange={(e) => setClass12PctStr(e.target.value)}
                          placeholder=">= 80"
                          className={CREAM_INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="elig-prev"
                          className="block text-sm font-semibold text-[#0B1528]"
                        >
                          Prev Exam %
                        </label>
                        <input
                          id="elig-prev"
                          type="number"
                          min={0}
                          max={100}
                          step="0.1"
                          value={prevExamPctStr}
                          onChange={(e) => setPrevExamPctStr(e.target.value)}
                          placeholder="e.g., 65"
                          className={CREAM_INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="elig-att"
                          className="block text-sm font-semibold text-[#0B1528]"
                        >
                          Attendance %
                        </label>
                        <input
                          id="elig-att"
                          type="number"
                          min={0}
                          max={100}
                          step="0.1"
                          value={attendanceStr}
                          onChange={(e) => setAttendanceStr(e.target.value)}
                          placeholder="e.g., 82"
                          className={CREAM_INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {currentStep === 2 && (
                  <motion.div
                    key="step-2"
                    initial={prefersReducedMotion ? false : { opacity: 0, x: stepDirection * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: stepDirection * -24 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                    className="space-y-5"
                  >
                    <p className="text-base font-medium leading-relaxed text-[#0B1528]/80">
                      What is your verified annual family income and institutional declaration status?
                    </p>
                    <div>
                      <label
                        htmlFor="elig-income"
                        className="block text-sm font-semibold text-[#0B1528]"
                      >
                        Annual Family Income (INR)
                      </label>
                      <input
                        id="elig-income"
                        type="number"
                        min={0}
                        step={5000}
                        value={incomeStr}
                        onChange={(e) => setIncomeStr(e.target.value)}
                        placeholder="e.g., 220000"
                        className={CREAM_INPUT_CLASS}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <TriStateToggle
                        label="No other scholarship held?"
                        value={noOtherScholarship}
                        onChange={setNoOtherScholarship}
                      />
                      <TriStateToggle
                        label="AICTE-approved institution?"
                        value={aicteApproved}
                        onChange={setAicteApproved}
                      />
                      <TriStateToggle
                        label="Govt / Aided school?"
                        value={govtSchool}
                        onChange={setGovtSchool}
                      />
                      <TriStateToggle
                        label="Not full-time employed?"
                        value={notFullTimeEmployed}
                        onChange={setNotFullTimeEmployed}
                      />
                      <TriStateToggle
                        label="First-time coaching applicant?"
                        value={firstTimeCoaching}
                        onChange={setFirstTimeCoaching}
                      />
                      <TriStateToggle
                        label="Valid GATE / GPAT / CEED score?"
                        value={gateQualified}
                        onChange={setGateQualified}
                      />
                      <TriStateToggle
                        label="Single girl child (no brothers)?"
                        value={singleGirlChild}
                        onChange={setSingleGirlChild}
                      />
                      <TriStateToggle
                        label="Swanath orphan / COVID / martyr ward?"
                        value={swanathEligible}
                        onChange={setSwanathEligible}
                      />
                    </div>
                  </motion.div>
                )}

                {currentStep === 3 && (
                  <motion.div
                    key="step-3"
                    initial={prefersReducedMotion ? false : { opacity: 0, x: stepDirection * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: stepDirection * -24 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                    className="space-y-3"
                  >
                    <p className="text-xs font-medium leading-relaxed text-[#0B1528]/80">
                      {stateOrUt && stateOrUt !== 'Andhra Pradesh'
                        ? `Selected domicile is "${stateOrUt}". These Andhra Pradesh asset & quota checks are optional unless checking AP schemes.`
                        : 'Andhra Pradesh statutory asset & quota checks (skip if checking Central scholarships only).'}
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <TriStateToggle
                        label="AP Convener Quota (Cat-A)?"
                        value={apConvenerQuota}
                        onChange={setApConvenerQuota}
                      />
                      <TriStateToggle
                        label="AP Land <10ac wet / <25ac dry?"
                        value={apLandLimit}
                        onChange={setApLandLimit}
                      />
                      <TriStateToggle
                        label="AP No personal 4-wheeler?"
                        value={apNoFourWheeler}
                        onChange={setApNoFourWheeler}
                      />
                      <TriStateToggle
                        label="AP Urban property <1,500 sq.ft?"
                        value={apUrbanPropLimit}
                        onChange={setApUrbanPropLimit}
                      />
                      <TriStateToggle
                        label="AP No govt employee/pensioner?"
                        value={apNoGovtEmp}
                        onChange={setApNoGovtEmp}
                      />
                      <TriStateToggle
                        label="AP No income-tax payee in family?"
                        value={apNoTaxPayee}
                        onChange={setApNoTaxPayee}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#0B1528] bg-[#0B1528]/15 px-3.5 py-2.5 text-xs font-semibold text-[#047857]"
                >
                  {errorMsg}
                </p>
              )}

              {/* Step Controls + Primary Submit */}
              <div className="space-y-3 border-t border-[#0B1528]/20 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={currentStep === 0}
                    onClick={() => goToStep(currentStep - 1)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#0B1528]/35 px-5 py-2.5 text-sm font-semibold text-[#0B1528] transition-colors hover:border-[#047857] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>

                  {currentStep < WIZARD_STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToStep(currentStep + 1)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#047857] px-6 py-2.5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:bg-[#0B1528] cursor-pointer"
                    >
                      <span>Next Step</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <span className="text-sm font-semibold text-[#047857]">Ready to Evaluate</span>
                  )}
                </div>

                <MagneticButton type="submit" variant="primary" disabled={evaluating} className="w-full">
                  <span>
                    {evaluating ? t.eligibilityPage.evaluatingBtn : t.eligibilityPage.evaluateBtn}
                  </span>
                </MagneticButton>
              </div>
            </form>
          </EditorialCard>
          )}

          {/* Right Column: Explainable Graph + Criterion-by-Criterion Output */}
          <div className={`space-y-6 ${wizardCollapsed ? 'lg:col-span-12' : 'lg:col-span-7'}`}>
            {!response ? (
              <EditorialCard surface="porcelain" className="space-y-5">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#047857]">
                  Deterministic Output Preview
                </p>
                <h2 className="font-display text-2xl font-extrabold text-[#0B1528]">
                  Transparent Rule-by-Rule Evaluation
                </h2>
                <p className="text-sm leading-relaxed text-[#0B1528]/80">
                  Complete the guided steps on the left (leaving unknown fields blank or Skipped) and
                  run <strong>Evaluate Eligibility</strong>. Every statutory condition across every
                  verified scholarship is inspected independently against Supabase PostgreSQL records.
                </p>
                <div className="grid grid-cols-1 gap-3 border-t border-[#0B1528]/15 pt-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#047857]/35 bg-[#047857]/[0.04] p-3.5 text-xs">
                    <StatusBadge tone="emerald">{t.eligibilityPage.statusSatisfied}</StatusBadge>
                    <p className="mt-2 text-[#0B1528]/80">Input meets official criterion cutoff.</p>
                  </div>
                  <div className="rounded-xl border border-dashed border-[#0B1528]/40 bg-[#F8FAFC] p-3.5 text-xs">
                    <StatusBadge tone="dashed">{t.eligibilityPage.statusMissingInfo}</StatusBadge>
                    <p className="mt-2 text-[#0B1528]/80">Skipped / omitted fields are never guessed.</p>
                  </div>
                  <div className="rounded-xl border border-[#0B1528]/25 bg-[#F8FAFC] p-3.5 text-xs">
                    <StatusBadge tone="navy">{t.eligibilityPage.statusNotSatisfied}</StatusBadge>
                    <p className="mt-2 text-[#0B1528]/80">Outside mandatory scheme boundaries.</p>
                  </div>
                </div>
                <div className="rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.03] p-4">
                  <p className="text-xs font-bold text-[#0B1528]">
                    {t.eligibilityPage.missingWhyTitle}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#0B1528]/75">
                    {t.eligibilityPage.missingWhyBody}
                  </p>
                </div>
              </EditorialCard>
            ) : !response.supabase_configured || response.total_evaluated === 0 ? (
              <EditorialCard surface="porcelain" className="space-y-3">
                <div className="flex items-center gap-2 text-[#047857]">
                  <AlertCircle className="h-5 w-5" />
                  <h2 className="font-display text-xl font-bold text-[#0B1528]">
                    No Published Scheme Rules Found
                  </h2>
                </div>
                <p className="text-sm text-[#0B1528]/80">
                  Ensure <code>supabase/migrations/004_phase3_scheme_fields_and_seed.sql</code> has
                  been applied in Supabase SQL Editor and FastAPI is connected.
                </p>
              </EditorialCard>
            ) : (
              <>
                {/* Evaluation Summary Bento Strip + Interactive Verdict Filters */}
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setVerdictFilter((prev) =>
                        prev === 'potentially_eligible' ? 'all' : 'potentially_eligible',
                      )
                    }
                    className={`rounded-2xl border p-4 text-center transition-colors cursor-pointer ${
                      verdictFilter === 'potentially_eligible'
                        ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                        : 'border-[#047857]/35 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                    }`}
                  >
                    <p
                      className={`font-display text-3xl font-extrabold tabular-nums ${
                        verdictFilter === 'potentially_eligible' ? 'text-[#F8FAFC]' : 'text-[#047857]'
                      }`}
                    >
                      {response.potentially_eligible_count}
                    </p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-wider">
                      {t.eligibilityPage.summaryEligible}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setVerdictFilter((prev) =>
                        prev === 'needs_more_info' ? 'all' : 'needs_more_info',
                      )
                    }
                    className={`rounded-2xl border border-dashed p-4 text-center transition-colors cursor-pointer ${
                      verdictFilter === 'needs_more_info'
                        ? 'border-[#0B1528] bg-[#0B1528]/10 text-[#0B1528]'
                        : 'border-[#0B1528]/35 bg-[#F8FAFC] text-[#0B1528] hover:border-[#0B1528]'
                    }`}
                  >
                    <p className="font-display text-3xl font-extrabold text-[#0B1528] tabular-nums">
                      {response.needs_more_info_count}
                    </p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-wider">
                      {t.eligibilityPage.summaryNeedsInfo}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setVerdictFilter((prev) =>
                        prev === 'not_eligible' ? 'all' : 'not_eligible',
                      )
                    }
                    className={`rounded-2xl border p-4 text-center transition-colors cursor-pointer ${
                      verdictFilter === 'not_eligible'
                        ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                        : 'border-[#0B1528]/25 bg-[#F8FAFC] text-[#0B1528] hover:border-[#0B1528]'
                    }`}
                  >
                    <p
                      className={`font-display text-3xl font-extrabold tabular-nums ${
                        verdictFilter === 'not_eligible' ? 'text-[#F8FAFC]' : 'text-[#0B1528]'
                      }`}
                    >
                      {response.not_eligible_count}
                    </p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-wider">
                      {t.eligibilityPage.summaryNotEligible}
                    </p>
                  </button>
                </div>

                {verdictFilter !== 'all' && (
                  <div className="flex items-center justify-between text-xs text-[#047857]">
                    <span>Showing {filteredResults.length} filtered schemes</span>
                    <button
                      type="button"
                      onClick={() => setVerdictFilter('all')}
                      className="font-bold underline cursor-pointer"
                    >
                      Show All ({response.results.length})
                    </button>
                  </div>
                )}

                {/* Signature Interaction II — Explainable Eligibility Graph */}
                {focusedGraphScheme && (
                  <div className="space-y-3">
                    {filteredResults.length > 1 && (() => {
                      const curIdx = Math.max(
                        0,
                        filteredResults.findIndex((s) => s.slug === focusedGraphScheme.slug),
                      )
                      return (
                        <div className="flex flex-col gap-2 rounded-xl border border-[#0B1528]/12 bg-[#F8FAFC] p-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <label
                              htmlFor="graph-scheme-selector"
                              className="shrink-0 text-xs font-semibold text-[#0B1528]/75"
                            >
                              Inspect decision graph:
                            </label>
                            <select
                              id="graph-scheme-selector"
                              value={focusedGraphScheme.slug}
                              onChange={(e) => setSelectedGraphSlug(e.target.value)}
                              className="h-9 min-w-0 flex-1 rounded-lg border border-[#0B1528]/18 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
                            >
                              {filteredResults.map((sch) => {
                                const tag =
                                  sch.verdict === 'potentially_eligible'
                                    ? 'Eligible'
                                    : sch.verdict === 'needs_more_info'
                                      ? 'Needs Info'
                                      : 'Unmet'
                                return (
                                  <option key={sch.slug} value={sch.slug}>
                                    [{tag}] {tr(sch.title)}
                                  </option>
                                )
                              })}
                            </select>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="px-1.5 text-[11px] font-semibold text-[#0B1528]/60 tabular-nums">
                              {curIdx + 1} / {filteredResults.length}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedGraphSlug(
                                  filteredResults[(curIdx - 1 + filteredResults.length) % filteredResults.length].slug,
                                )
                              }
                              className="rounded-lg border border-[#0B1528]/15 px-2.5 py-1 text-xs font-semibold text-[#0B1528] hover:border-[#047857] hover:text-[#047857] cursor-pointer"
                            >
                              Prev
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedGraphSlug(
                                  filteredResults[(curIdx + 1) % filteredResults.length].slug,
                                )
                              }
                              className="rounded-lg border border-[#0B1528]/15 px-2.5 py-1 text-xs font-semibold text-[#0B1528] hover:border-[#047857] hover:text-[#047857] cursor-pointer"
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      )
                    })()}
                    <ExplainableEligibilityGraph
                      key={focusedGraphScheme.slug}
                      scheme={focusedGraphScheme}
                      translateText={tr}
                    />
                  </div>
                )}

                {/* Full Scheme Breakdown Cards with Staggered Mask Reveal */}
                <div className="space-y-5">
                  {filteredResults.map((scheme, idx) => {
                    const isSaved = savedSchemeSlugs.includes(scheme.slug)
                    const localizedVerdict =
                      scheme.verdict === 'potentially_eligible'
                        ? t.eligibilityPage.verdictPotentiallyEligible
                        : scheme.verdict === 'needs_more_info'
                          ? t.eligibilityPage.verdictNeedsMoreInfo
                          : t.eligibilityPage.verdictNotEligible
                    return (
                      <motion.div
                        key={scheme.slug}
                        initial={
                          prefersReducedMotion
                            ? false
                            : { clipPath: 'inset(8% 0% 0% 0%)', opacity: 0, y: 14 }
                        }
                        animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, y: 0 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.34,
                          delay: prefersReducedMotion ? 0 : Math.min(idx * 0.05, 0.35),
                          ease: 'easeOut',
                        }}
                      >
                      <EditorialCard
                        surface="porcelain"
                        className={`space-y-5 transition-shadow hover:shadow-md ${
                          scheme.verdict === 'potentially_eligible'
                            ? 'border-l-4 border-l-[#047857]'
                            : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-2">
                            <StatusBadge tone={VERDICT_TONE[scheme.verdict]}>
                              {scheme.verdict === 'potentially_eligible' && (
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {scheme.verdict === 'needs_more_info' && (
                                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {scheme.verdict === 'not_eligible' && (
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>{localizedVerdict}</span>
                            </StatusBadge>
                            <h3 className="font-display text-xl font-extrabold text-[#0B1528] sm:text-2xl">
                              {tr(scheme.title)}
                            </h3>
                            <p className="text-xs font-semibold text-[#047857]">
                              {scheme.ministry_name} · Source:{' '}
                              <a
                                href={scheme.official_source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline hover:text-[#0B1528]"
                              >
                                {scheme.official_source_name}
                              </a>
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-pressed={comparedSchemeSlugs.includes(scheme.slug)}
                              onClick={() => toggleCompareScheme(scheme.slug)}
                              className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                                comparedSchemeSlugs.includes(scheme.slug)
                                  ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                                  : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                              }`}
                            >
                              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {comparedSchemeSlugs.includes(scheme.slug)
                                  ? t.intelligenceHub.inCompareBtn
                                  : t.intelligenceHub.addToCompareBtn}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => void toggleSavedScheme(scheme.slug, scheme.scheme_id)}
                              aria-label={isSaved ? 'Remove bookmark' : 'Bookmark scheme'}
                              className="rounded-full border border-[#0B1528]/35 p-2 text-[#047857] hover:border-[#0B1528] cursor-pointer"
                            >
                              {isSaved ? (
                                <BookmarkCheck className="h-4 w-4 text-[#047857]" />
                              ) : (
                                <Bookmark className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Individual Criteria Evaluation (Expandable Breakdown) */}
                        <div className="space-y-3 border-t border-[#0B1528]/10 pt-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#0B1528]">
                              Criteria Summary: {scheme.satisfied_count} met · {scheme.missing_info_count} info needed · {scheme.not_satisfied_count} unmet
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSchemes((prev) => ({
                                  ...prev,
                                  [scheme.slug]: !(prev[scheme.slug] ?? scheme.verdict !== 'not_eligible'),
                                }))
                              }
                              className="font-semibold text-[#047857] hover:underline cursor-pointer"
                            >
                              {(expandedSchemes[scheme.slug] ?? scheme.verdict !== 'not_eligible')
                                ? 'Hide rule breakdown'
                                : `Show all ${scheme.criteria.length} rules`}
                            </button>
                          </div>

                          {(expandedSchemes[scheme.slug] ?? scheme.verdict !== 'not_eligible') && (
                            <div className="space-y-2.5">
                              {scheme.criteria.map((criterion) => {
                                const meta = RULE_STATUS_META[criterion.status]
                                const StatusIcon = meta.Icon
                                const localizedRuleStatus =
                                  criterion.status === 'satisfied'
                                    ? t.eligibilityPage.statusSatisfied
                                    : criterion.status === 'not_satisfied'
                                      ? t.eligibilityPage.statusNotSatisfied
                                      : t.eligibilityPage.statusMissingInfo
                                return (
                                  <div
                                    key={criterion.rule_key}
                                    className="rounded-xl border border-[#0B1528]/12 bg-[#F8FAFC] p-3.5 text-xs"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="font-bold text-[#0B1528]">
                                        {tr(criterion.rule_label)}{' '}
                                        <span className="font-semibold uppercase text-[#0B1528]/60">
                                          ({criterion.criterion_group.replace('_', ' ')})
                                        </span>
                                      </span>
                                      <span
                                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}
                                      >
                                        <StatusIcon className="h-3 w-3" />
                                        <span>{localizedRuleStatus}</span>
                                      </span>
                                    </div>
                                    <p className="mt-1.5 leading-relaxed text-[#0B1528]/80">
                                      {tr(criterion.explanation)}
                                    </p>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0B1528]/20 pt-4 text-xs">
                          <div className="flex flex-wrap items-center gap-4">
                            <Link
                              to={`/schemes/${scheme.slug}`}
                              className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#047857] hover:text-[#0B1528]"
                            >
                              <span>{t.eligibilityPage.viewSchemeChecklist}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                            <Link
                              to={`/assistant?scheme=${scheme.slug}`}
                              className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#0B1528] hover:text-[#047857]"
                            >
                              <span>{t.eligibilityPage.explainInAssistant}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              data-testid={`elig-export-${scheme.slug}`}
                              onClick={() =>
                                setReportTarget({
                                  kind: 'scholarship',
                                  schemeSlug: scheme.slug,
                                  schemeTitle: scheme.title,
                                  profileOverride:
                                    evaluatedPayload ?? (isAuthenticated ? undefined : eligibilityInput),
                                })
                              }
                              className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#047857] hover:underline cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t.reportExport.triggerSingleBtn}</span>
                            </button>
                          </div>

                          <a
                            href={scheme.official_page_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#0B1528] hover:text-[#047857]"
                          >
                            <span>{t.eligibilityPage.officialAppLink}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </EditorialCard>
                      </motion.div>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <ReportPreviewModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </PageShell>
  )
}
