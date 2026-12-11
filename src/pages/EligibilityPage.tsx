import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  HelpCircle,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useSession } from '../context/contextStore'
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

const CATEGORY_OPTIONS = ['General', 'SC', 'ST', 'BC', 'OBC', 'EBC', 'Kapu', 'Minority', 'DNT', 'Brahmin', 'PwD'] as const

const RULE_STATUS_META: Record<
  RuleEvaluationStatus,
  { label: string; badgeClass: string; Icon: typeof CheckCircle2 }
> = {
  satisfied: {
    label: 'Satisfied',
    badgeClass: 'bg-[#351016] text-[#FFE5DE] border-[#351016]',
    Icon: CheckCircle2,
  },
  not_satisfied: {
    label: 'Not satisfied',
    badgeClass: 'bg-[#E25454]/15 text-[#A52E36] border-[#E25454]/50',
    Icon: XCircle,
  },
  additional_information_required: {
    label: 'Additional information required',
    badgeClass: 'bg-[#FFB29D]/35 text-[#351016] border-[#A52E36]/40',
    Icon: HelpCircle,
  },
}

const VERDICT_LABEL: Record<SchemeVerdict, { title: string; tone: 'coral' | 'peach' | 'rose' }> = {
  potentially_eligible: { title: 'Potentially Eligible (All Checked Rules Met)', tone: 'coral' },
  needs_more_info: { title: 'Additional Information Required', tone: 'peach' },
  not_eligible: { title: 'Not Eligible (Mandatory Rule Unmet)', tone: 'rose' },
}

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

export function EligibilityPage() {
  const [searchParams] = useSearchParams()
  const preselectedSlug = searchParams.get('scheme')
  const { language, t } = useLanguage()
  const {
    profile,
    eligibilityInput,
    latestEvaluation,
    savedSchemeSlugs,
    toggleSavedScheme,
    setEligibilityEvaluation,
  } = useSession()
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({})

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

  return (
    <PageShell
      eyebrow={t.eligibilityPage.eyebrow}
      title={t.eligibilityPage.title}
      subtitle={t.eligibilityPage.subtitle}
      badge={preselectedSlug ? `Focused: ${preselectedSlug}` : 'Deterministic Rules Engine'}
    >
      <div className="space-y-8">
        <PhaseNotice
          title={t.eligibilityPage.disclaimerTitle}
          description={t.eligibilityPage.disclaimerBody}
        />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Citizen Criteria Inputs */}
          <EditorialCard surface="dark" className="h-fit space-y-5 lg:col-span-5">
            <div className="flex items-center gap-3">
              <SlidersHorizontal className="h-5 w-5 text-[#FF806A]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#FFE5DE]">
                {t.eligibilityPage.inputsHeading}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="elig-age"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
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
                    className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="elig-state"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                  >
                    State / UT Domicile
                  </label>
                  <select
                    id="elig-state"
                    value={stateOrUt}
                    onChange={(e) => setStateOrUt(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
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
                    htmlFor="elig-edu"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                  >
                    Academic / Education Level
                  </label>
                  <select
                    id="elig-edu"
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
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
                    className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                  >
                    Application Type (CSSS)
                  </label>
                  <select
                    id="elig-app-type"
                    value={applicationType}
                    onChange={(e) =>
                      setApplicationType(e.target.value as 'fresh' | 'renewal' | '')
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
                  >
                    <option value="">Not selected</option>
                    <option value="fresh">Fresh Application (1st Year)</option>
                    <option value="renewal">Renewal Application (Continuing)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="elig-income"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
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
                    className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="elig-category"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                  >
                    Social Category
                  </label>
                  <select
                    id="elig-category"
                    value={socialCategory}
                    onChange={(e) => setSocialCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
                  >
                    <option value="">Not provided</option>
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="elig-gender"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                  >
                    Gender
                  </label>
                  <select
                    id="elig-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
                  >
                    <option value="">Not provided</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="elig-disability"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                  >
                    Disability % (if applicable)
                  </label>
                  <input
                    id="elig-disability"
                    type="number"
                    min={0}
                    max={100}
                    value={disabilityStr}
                    onChange={(e) => setDisabilityStr(e.target.value)}
                    placeholder="e.g., 40"
                    className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                  />
                </div>
              </div>

              {/* Scheme-Specific Optional Inputs */}
              <div className="space-y-3 border-t border-[#A52E36]/35 pt-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#FF806A]">
                  Scheme-Specific Academic &amp; Household Conditions (Optional)
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="elig-c12" className="block text-[11px] text-[#FFB29D]">
                      Class 12 Board %ile
                    </label>
                    <input
                      id="elig-c12"
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      value={class12PctStr}
                      onChange={(e) => setClass12PctStr(e.target.value)}
                      placeholder="Percentile (>=80)"
                      className="mt-1 w-full rounded-xl border border-[#A52E36]/50 bg-[#351016] px-3 py-2 text-xs text-[#FFE5DE]"
                    />
                  </div>
                  <div>
                    <label htmlFor="elig-prev" className="block text-[11px] text-[#FFB29D]">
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
                      className="mt-1 w-full rounded-xl border border-[#A52E36]/50 bg-[#351016] px-3 py-2 text-xs text-[#FFE5DE]"
                    />
                  </div>
                  <div>
                    <label htmlFor="elig-att" className="block text-[11px] text-[#FFB29D]">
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
                      className="mt-1 w-full rounded-xl border border-[#A52E36]/50 bg-[#351016] px-3 py-2 text-xs text-[#FFE5DE]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      id: 'no-other-sch',
                      label: 'No other scholarship?',
                      val: noOtherScholarship,
                      set: setNoOtherScholarship,
                    },
                    {
                      id: 'aicte-inst',
                      label: 'AICTE-approved college?',
                      val: aicteApproved,
                      set: setAicteApproved,
                    },
                    {
                      id: 'govt-school',
                      label: 'Govt / Aided school?',
                      val: govtSchool,
                      set: setGovtSchool,
                    },
                    {
                      id: 'not-employed',
                      label: 'Not full-time employed?',
                      val: notFullTimeEmployed,
                      set: setNotFullTimeEmployed,
                    },
                    {
                      id: 'first-coach',
                      label: 'First-time coaching?',
                      val: firstTimeCoaching,
                      set: setFirstTimeCoaching,
                    },
                    {
                      id: 'ap-convener',
                      label: 'AP Convener Quota (Cat-A)?',
                      val: apConvenerQuota,
                      set: setApConvenerQuota,
                    },
                    {
                      id: 'ap-land',
                      label: 'AP Land <10ac wet / <25ac dry?',
                      val: apLandLimit,
                      set: setApLandLimit,
                    },
                    {
                      id: 'ap-vehicle',
                      label: 'AP No personal 4-wheeler?',
                      val: apNoFourWheeler,
                      set: setApNoFourWheeler,
                    },
                    {
                      id: 'ap-urban',
                      label: 'AP Urban property <1,500 sq.ft?',
                      val: apUrbanPropLimit,
                      set: setApUrbanPropLimit,
                    },
                    {
                      id: 'ap-govt',
                      label: 'AP No govt employee/pensioner?',
                      val: apNoGovtEmp,
                      set: setApNoGovtEmp,
                    },
                    {
                      id: 'ap-tax',
                      label: 'AP No income-tax payee in family?',
                      val: apNoTaxPayee,
                      set: setApNoTaxPayee,
                    },
                  ].map((item) => (
                    <div key={item.id}>
                      <label htmlFor={item.id} className="block text-[11px] text-[#FFB29D]">
                        {item.label}
                      </label>
                      <select
                        id={item.id}
                        value={item.val}
                        onChange={(e) => item.set(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#A52E36]/50 bg-[#351016] px-3 py-2 text-xs text-[#FFE5DE]"
                      >
                        <option value="">Not answered</option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#E25454]/60 bg-[#E25454]/15 px-3.5 py-2.5 text-xs text-[#FFE5DE]"
                >
                  {errorMsg}
                </p>
              )}

              <div className="pt-2">
                <MagneticButton type="submit" variant="primary" disabled={evaluating} className="w-full">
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
              <EditorialCard surface="light" className="space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#351016]">
                  Transparent Rule Evaluation
                </h2>
                <p className="text-sm leading-relaxed text-[#351016]/80">
                  Fill in the criteria you know on the left and click{' '}
                  <strong>Evaluate Eligibility</strong>. Every scheme condition (Age, State,
                  Education, Family Income, and Scheme-Specific rules) will be evaluated
                  individually against verified records in Supabase PostgreSQL.
                </p>
                <p className="text-xs text-[#A52E36]">
                  Leaving a field blank will explicitly flag that rule as{' '}
                  <strong>Additional information required</strong> rather than making assumptions.
                </p>
              </EditorialCard>
            ) : !response.supabase_configured || response.total_evaluated === 0 ? (
              <EditorialCard surface="light" className="space-y-3">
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
                {/* Evaluation Summary Strip */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-[#A52E36]/45 bg-[#351016] p-4 text-center">
                    <p className="font-display text-2xl font-extrabold text-[#FF806A]">
                      {response.potentially_eligible_count}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#FFE5DE]">
                      {t.eligibilityPage.summaryEligible}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#A52E36]/45 bg-[#351016] p-4 text-center">
                    <p className="font-display text-2xl font-extrabold text-[#FFB29D]">
                      {response.needs_more_info_count}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#FFE5DE]">
                      {t.eligibilityPage.summaryNeedsInfo}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#A52E36]/45 bg-[#351016] p-4 text-center">
                    <p className="font-display text-2xl font-extrabold text-[#E25454]">
                      {response.not_eligible_count}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#FFE5DE]">
                      {t.eligibilityPage.summaryNotEligible}
                    </p>
                  </div>
                </div>

                {/* Scheme Breakdown Cards */}
                <div className="space-y-5">
                  {response.results.map((scheme) => {
                    const isSaved = savedSchemeSlugs.includes(scheme.slug)
                    const verdictMeta = VERDICT_LABEL[scheme.verdict]
                    const localizedVerdict =
                      scheme.verdict === 'potentially_eligible'
                        ? t.eligibilityPage.verdictPotentiallyEligible
                        : scheme.verdict === 'needs_more_info'
                          ? t.eligibilityPage.verdictNeedsMoreInfo
                          : t.eligibilityPage.verdictNotEligible
                    return (
                      <EditorialCard key={scheme.slug} surface="light" className="space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-2">
                            <StatusBadge tone={verdictMeta.tone}>{localizedVerdict}</StatusBadge>
                            <h3 className="font-display text-xl font-bold text-[#351016]">
                              {tr(scheme.title)}
                            </h3>
                            <p className="text-xs font-medium text-[#A52E36]">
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
                            className="rounded-full border border-[#A52E36]/40 p-2 text-[#A52E36] hover:border-[#351016] cursor-pointer"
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
                                className="rounded-2xl border border-[#A52E36]/20 bg-[#351016]/[0.04] p-3.5 text-xs"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-bold text-[#351016]">
                                    {tr(criterion.rule_label)}{' '}
                                    <span className="font-normal uppercase text-[#A52E36]">
                                      ({criterion.criterion_group.replace('_', ' ')})
                                    </span>
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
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
                            className="inline-flex items-center gap-1 font-semibold text-[#351016] hover:text-[#A52E36]"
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
