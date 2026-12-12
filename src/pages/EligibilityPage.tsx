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
  HelpCircle,
  RotateCcw,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import { evaluateEligibility } from '../services/apiClient'
import { translateWithCache } from '../services/translationCache'
import type {
  EligibilityEvaluatePayload,
  EligibilityEvaluateResponse,
  RuleEvaluationStatus,
  SchemeVerdict,
} from '../types'

const STATES_OPTIONS = [
  'Andhra Pradesh',
  'Telangana',
  'Tamil Nadu',
  'Karnataka',
  'Kerala',
  'Maharashtra',
  'Odisha',
  'Uttar Pradesh',
  'Bihar',
  'West Bengal',
  'Rajasthan',
  'Gujarat',
  'Delhi',
  'Other Indian State / UT',
] as const

const EDUCATION_OPTIONS = [
  { value: 'class_9', label: 'Class IX (Regular School)' },
  { value: 'school_9_12', label: 'Classes X–XII (Regular School)' },
  { value: 'class_11_12', label: 'Class XI / XII (Intermediate)' },
  { value: 'iti', label: 'ITI Course' },
  { value: 'diploma_year1', label: 'Polytechnic / Technical Diploma (1st Year)' },
  { value: 'diploma_lateral', label: 'Technical Diploma (2nd Year Lateral)' },
  { value: 'ug_technical_year1', label: 'Technical / Engineering Degree (1st Year)' },
  { value: 'ug_technical_lateral', label: 'Technical Degree (2nd Year Lateral)' },
  { value: 'ug_year1', label: 'General UG Degree (1st Year)' },
  { value: 'ug_final', label: 'UG Degree (Final Year)' },
  { value: 'ug', label: 'UG Degree (Continuing Year)' },
  { value: 'graduate', label: 'Graduate (Bachelor Completed)' },
  { value: 'pg', label: 'Postgraduate Degree' },
  { value: 'phd', label: 'Ph.D. / Doctoral Program' },
] as const

const CATEGORY_OPTIONS = [
  'General',
  'SC',
  'ST',
  'BC',
  'OBC',
  'EBC',
  'Kapu',
  'Minority',
  'DNT',
  'Brahmin',
  'PwD',
] as const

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
    badgeClass: 'bg-[#351016] text-[#FFE5DE] border-[#351016]',
    Icon: CheckCircle2,
  },
  not_satisfied: {
    badgeClass: 'bg-[#E25454] text-[#FFE5DE] border-[#E25454]',
    Icon: XCircle,
  },
  additional_information_required: {
    badgeClass: 'bg-[#FFB29D]/50 text-[#351016] border-[#A52E36]/35',
    Icon: HelpCircle,
  },
}

const VERDICT_TONE: Record<SchemeVerdict, 'crimson' | 'peach' | 'rose'> = {
  potentially_eligible: 'crimson',
  needs_more_info: 'peach',
  not_eligible: 'rose',
}

const CREAM_INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[#A52E36]/30 bg-[#FFE5DE] px-3.5 py-2.5 text-sm text-[#351016] placeholder:text-[#351016]/40 focus:border-[#351016] focus:outline-none'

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
    <div className="flex flex-col justify-between gap-2 rounded-xl border border-[#A52E36]/20 bg-[#FFE5DE] p-3">
      <span className="text-xs font-semibold leading-snug text-[#351016]">{label}</span>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={label}>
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
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                active
                  ? opt.id === 'yes'
                    ? 'border-[#351016] bg-[#351016] text-[#FFE5DE]'
                    : opt.id === 'no'
                      ? 'border-[#A52E36] bg-[#A52E36] text-[#FFE5DE]'
                      : 'border-[#A52E36]/50 bg-[#FFB29D]/45 text-[#351016]'
                  : 'border-[#A52E36]/20 bg-transparent text-[#351016]/70 hover:border-[#A52E36]/45'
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
    profile,
    eligibilityInput,
    latestEvaluation,
    savedSchemeSlugs,
    toggleSavedScheme,
    setEligibilityEvaluation,
  } = useSession()
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({})
  const [currentStep, setCurrentStep] = useState(0)
  const [verdictFilter, setVerdictFilter] = useState<'all' | SchemeVerdict>('all')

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

  const [evaluating, setEvaluating] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [response, setResponse] = useState<EligibilityEvaluateResponse | null>(latestEvaluation)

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
      scheme_slugs: preselectedSlug ? [preselectedSlug] : null,
    }

    const res = await evaluateEligibility(payload)
    setEvaluating(false)

    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? 'Unable to reach FastAPI eligibility evaluator.')
      return
    }

    setResponse(res.data)
    setEligibilityEvaluation(payload, res.data)
  }

  const filteredResults =
    response?.results.filter((item) => verdictFilter === 'all' || item.verdict === verdictFilter) ??
    []

  const stepProgressPct = ((currentStep + 1) / WIZARD_STEPS.length) * 100

  return (
    <PageShell
      surface="cream"
      eyebrow={t.eligibilityPage.eyebrow}
      title={t.eligibilityPage.title}
      subtitle={t.eligibilityPage.subtitle}
      badge={preselectedSlug ? `Focused: ${preselectedSlug}` : 'Deterministic Rules Engine'}
    >
      <div className="space-y-8">
        <PhaseNotice
          surface="cream"
          title={t.eligibilityPage.disclaimerTitle}
          description={t.eligibilityPage.disclaimerBody}
        />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Guided 4-Step Wizard */}
          <EditorialCard surface="peach" className="h-fit space-y-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="h-5 w-5 text-[#A52E36]" aria-hidden="true" />
                <h2 className="font-display text-xl font-extrabold text-[#351016]">
                  {t.eligibilityPage.inputsHeading}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#A52E36] hover:text-[#351016] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Step Progress Track */}
            <div className="space-y-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#351016]/12">
                <div
                  style={{ width: `${stepProgressPct}%` }}
                  className="h-full rounded-full bg-[#351016] transition-all duration-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                {WIZARD_STEPS.map((st) => {
                  const active = currentStep === st.id
                  const done = st.id < currentStep
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setCurrentStep(st.id)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#351016] bg-[#351016] text-[#FFE5DE]'
                          : done
                            ? 'border-[#A52E36]/40 bg-[#FFE5DE] text-[#351016]'
                            : 'border-[#A52E36]/20 bg-[#FFE5DE]/65 text-[#351016]/75 hover:border-[#351016]/45'
                      }`}
                    >
                      <span className={active ? 'text-[#FF806A]' : 'text-[#A52E36]'}>
                        {st.code}
                      </span>
                      <span className="truncate">{st.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <AnimatePresence mode="wait">
                {currentStep === 0 && (
                  <motion.div
                    key="step-0"
                    initial={prefersReducedMotion ? false : { opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: -10 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="elig-age"
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                        className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                    initial={prefersReducedMotion ? false : { opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: -10 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                    className="space-y-4"
                  >
                    <div>
                      <label
                        htmlFor="elig-edu"
                        className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                        className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="elig-c12"
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                          className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                    initial={prefersReducedMotion ? false : { opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: -10 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                    className="space-y-4"
                  >
                    <div>
                      <label
                        htmlFor="elig-income"
                        className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                    </div>
                  </motion.div>
                )}

                {currentStep === 3 && (
                  <motion.div
                    key="step-3"
                    initial={prefersReducedMotion ? false : { opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, x: -10 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                    className="space-y-3"
                  >
                    <p className="text-xs font-medium text-[#351016]/80">
                      Andhra Pradesh statutory asset &amp; quota checks (skip if checking Central
                      scholarships only).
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
                  className="rounded-xl border border-[#E25454] bg-[#E25454]/15 px-3.5 py-2.5 text-xs font-semibold text-[#A52E36]"
                >
                  {errorMsg}
                </p>
              )}

              {/* Step Controls + Primary Submit */}
              <div className="space-y-3 border-t border-[#A52E36]/20 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={currentStep === 0}
                    onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#A52E36]/40 px-4 py-2 text-xs font-bold text-[#351016] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>

                  {currentStep < WIZARD_STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentStep((prev) => Math.min(WIZARD_STEPS.length - 1, prev + 1))
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#A52E36] px-5 py-2 text-xs font-bold text-[#FFE5DE] hover:bg-[#351016] cursor-pointer"
                    >
                      <span>Next Step</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-[#A52E36]">Ready to Evaluate</span>
                  )}
                </div>

                <MagneticButton type="submit" variant="dark" disabled={evaluating} className="w-full">
                  <span>
                    {evaluating ? t.eligibilityPage.evaluatingBtn : t.eligibilityPage.evaluateBtn}
                  </span>
                </MagneticButton>
              </div>
            </form>
          </EditorialCard>

          {/* Right Column: Criterion-by-Criterion Evaluation Output */}
          <div className="space-y-6 lg:col-span-7">
            {!response ? (
              <EditorialCard surface="cream" className="space-y-5">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#A52E36]">
                  Deterministic Output Preview
                </p>
                <h2 className="font-display text-2xl font-extrabold text-[#351016]">
                  Transparent Rule-by-Rule Evaluation
                </h2>
                <p className="text-sm leading-relaxed text-[#351016]/80">
                  Complete the guided steps on the left (leaving unknown fields blank or Skipped) and
                  run <strong>Evaluate Eligibility</strong>. Every statutory condition across all nine
                  verified scholarships is inspected independently against Supabase PostgreSQL records.
                </p>
                <div className="grid grid-cols-1 gap-3 border-t border-[#A52E36]/20 pt-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#351016]/20 p-3.5 text-xs">
                    <StatusBadge tone="coral">Satisfied</StatusBadge>
                    <p className="mt-2 text-[#351016]/80">Input meets official criterion cutoff.</p>
                  </div>
                  <div className="rounded-xl border border-[#A52E36]/25 p-3.5 text-xs">
                    <StatusBadge tone="peach">Info Needed</StatusBadge>
                    <p className="mt-2 text-[#351016]/80">Skipped / omitted fields are never guessed.</p>
                  </div>
                  <div className="rounded-xl border border-[#E25454]/30 p-3.5 text-xs">
                    <StatusBadge tone="rose">Not Satisfied</StatusBadge>
                    <p className="mt-2 text-[#351016]/80">Outside mandatory scheme boundaries.</p>
                  </div>
                </div>
              </EditorialCard>
            ) : !response.supabase_configured || response.total_evaluated === 0 ? (
              <EditorialCard surface="cream" className="space-y-3">
                <div className="flex items-center gap-2 text-[#A52E36]">
                  <AlertCircle className="h-5 w-5" />
                  <h2 className="font-display text-xl font-bold text-[#351016]">
                    No Published Scheme Rules Found
                  </h2>
                </div>
                <p className="text-sm text-[#351016]/80">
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
                        ? 'border-[#FF806A] bg-[#351016] text-[#FFE5DE]'
                        : 'border-[#351016] bg-[#351016] text-[#FFE5DE] hover:border-[#FF806A]'
                    }`}
                  >
                    <p className="font-display text-3xl font-extrabold text-[#FF806A] tabular-nums">
                      {response.potentially_eligible_count}
                    </p>
                    <p className="mt-1 text-[11px] font-bold uppercase tracking-wider">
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
                    className={`rounded-2xl border p-4 text-center transition-colors cursor-pointer ${
                      verdictFilter === 'needs_more_info'
                        ? 'border-[#351016] bg-[#FFB29D]/50 text-[#351016]'
                        : 'border-[#A52E36]/30 bg-[#FFB29D]/25 text-[#351016] hover:border-[#351016]'
                    }`}
                  >
                    <p className="font-display text-3xl font-extrabold text-[#A52E36] tabular-nums">
                      {response.needs_more_info_count}
                    </p>
                    <p className="mt-1 text-[11px] font-bold uppercase tracking-wider">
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
                        ? 'border-[#A52E36] bg-[#E25454] text-[#FFE5DE]'
                        : 'border-[#E25454]/45 bg-[#E25454]/14 text-[#351016] hover:border-[#A52E36]'
                    }`}
                  >
                    <p className="font-display text-3xl font-extrabold tabular-nums">
                      {response.not_eligible_count}
                    </p>
                    <p className="mt-1 text-[11px] font-bold uppercase tracking-wider">
                      {t.eligibilityPage.summaryNotEligible}
                    </p>
                  </button>
                </div>

                {verdictFilter !== 'all' && (
                  <div className="flex items-center justify-between text-xs text-[#A52E36]">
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

                {/* Scheme Breakdown Cards */}
                <div className="space-y-5">
                  {filteredResults.map((scheme) => {
                    const isSaved = savedSchemeSlugs.includes(scheme.slug)
                    const localizedVerdict =
                      scheme.verdict === 'potentially_eligible'
                        ? t.eligibilityPage.verdictPotentiallyEligible
                        : scheme.verdict === 'needs_more_info'
                          ? t.eligibilityPage.verdictNeedsMoreInfo
                          : t.eligibilityPage.verdictNotEligible
                    return (
                      <EditorialCard key={scheme.slug} surface="cream" className="space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-2">
                            <StatusBadge tone={VERDICT_TONE[scheme.verdict]}>
                              {localizedVerdict}
                            </StatusBadge>
                            <h3 className="font-display text-xl font-extrabold text-[#351016]">
                              {tr(scheme.title)}
                            </h3>
                            <p className="text-xs font-semibold text-[#A52E36]">
                              {scheme.ministry_name} · Source:{' '}
                              <a
                                href={scheme.official_source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline hover:text-[#351016]"
                              >
                                {scheme.official_source_name}
                              </a>
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => void toggleSavedScheme(scheme.slug, scheme.scheme_id)}
                            aria-label={isSaved ? 'Remove bookmark' : 'Bookmark scheme'}
                            className="rounded-full border border-[#A52E36]/35 p-2 text-[#A52E36] hover:border-[#351016] cursor-pointer"
                          >
                            {isSaved ? (
                              <BookmarkCheck className="h-4 w-4 text-[#E25454]" />
                            ) : (
                              <Bookmark className="h-4 w-4" />
                            )}
                          </button>
                        </div>

                        {/* Individual Criteria Evaluation */}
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
                                className="rounded-xl border border-[#A52E36]/20 bg-[#FFB29D]/15 p-3.5 text-xs"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-bold text-[#351016]">
                                    {tr(criterion.rule_label)}{' '}
                                    <span className="font-semibold uppercase text-[#A52E36]">
                                      ({criterion.criterion_group.replace('_', ' ')})
                                    </span>
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                                  >
                                    <StatusIcon className="h-3 w-3" />
                                    <span>{localizedRuleStatus}</span>
                                  </span>
                                </div>
                                <p className="mt-1.5 leading-relaxed text-[#351016]/85">
                                  {tr(criterion.explanation)}
                                </p>
                              </div>
                            )
                          })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#A52E36]/20 pt-4 text-xs">
                          <div className="flex flex-wrap items-center gap-4">
                            <Link
                              to={`/schemes/${scheme.slug}`}
                              className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
                            >
                              <span>{t.eligibilityPage.viewSchemeChecklist}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                            <Link
                              to={`/assistant?scheme=${scheme.slug}`}
                              className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#351016] hover:text-[#A52E36]"
                            >
                              <span>{t.eligibilityPage.explainInAssistant}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>

                          <a
                            href={scheme.official_page_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#351016] hover:text-[#A52E36]"
                          >
                            <span>{t.eligibilityPage.officialAppLink}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </EditorialCard>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  )
}
