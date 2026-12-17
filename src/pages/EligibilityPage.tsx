import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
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
  ChevronDown,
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
  GENDER_OPTIONS,
  STATES_OPTIONS,
} from '../data/eligibilityOptions'
import { evaluateEligibility, fetchVerifiedSchemeDetail } from '../services/apiClient'
import { getCachedPublicSchemeDetail, setCachedPublicSchemeDetail } from '../services/publicSchemeCache'
import { translateWithCache } from '../services/translationCache'
import type {
  CriterionGroup,
  EligibilityEvaluatePayload,
  EligibilityEvaluateResponse,
  EligibilityRuleRecord,
  RuleEvaluationStatus,
  SchemeVerdict,
  VerifiedSchemeDetail,
} from '../types'

const WIZARD_STEPS = [
  { id: 0, code: '01', label: 'Identity & Region' },
  { id: 1, code: '02', label: 'Academics & Entry' },
  { id: 2, code: '03', label: 'Income & Study' },
  { id: 3, code: '04', label: 'Regional Declarations' },
] as const

const GROUP_TO_WIZARD_STEP: Record<CriterionGroup, number> = {
  age: 0,
  state: 0,
  education: 1,
  family_income: 2,
  other: 3,
}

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

const GROUP_DISPLAY_LABELS: Record<CriterionGroup, string> = {
  age: 'Age',
  state: 'Region / Domicile',
  education: 'Course & Academics',
  family_income: 'Family Income',
  other: 'Additional Condition',
}

function formatCriterionGroupLabel(group: CriterionGroup | string): string {
  if (group in GROUP_DISPLAY_LABELS) {
    return GROUP_DISPLAY_LABELS[group as CriterionGroup]
  }
  return group.replace(/_/g, ' ')
}

type PriorityFieldKey =
  | 'age'
  | 'state_or_ut'
  | 'social_category'
  | 'gender'
  | 'disability_percent'
  | 'education_level'
  | 'application_type'
  | 'class12_percentile'
  | 'previous_exam_percent'
  | 'attendance_percent'
  | 'annual_family_income_inr'
  | 'no_other_scholarship'
  | 'aicte_approved_institution'
  | 'govt_or_aided_school'
  | 'not_full_time_employed'
  | 'ap_convener_quota'
  | 'ap_land_within_limit'
  | 'ap_no_four_wheeler'
  | 'ap_urban_property_within_limit'
  | 'ap_no_govt_employee_or_pensioner'
  | 'ap_no_income_tax_payee'
  | 'first_time_coaching_applicant'
  | 'gate_gpat_ceed_qualified'
  | 'single_girl_child'
  | 'swanath_eligible_category'

function mapRuleTextToPriorityFields(text: string): PriorityFieldKey[] {
  const k = text.toLowerCase()
  const matched: PriorityFieldKey[] = []
  if (/\bincome\b|annual_family_income/.test(k)) matched.push('annual_family_income_inr')
  if (/single_girl|\bsingle girl\b/.test(k)) matched.push('single_girl_child', 'gender')
  else if (/\b(gender|female|girl|girls|woman|women)\b/.test(k)) matched.push('gender')
  if (/\baicte\b/.test(k)) matched.push('aicte_approved_institution')
  if (/percentile|class_12|\bclass\s*12\b|\b12th\b/.test(k)) matched.push('class12_percentile')
  if (/previous_exam|\bmarks\b|minimum\s*%|\bclass\s*(?:7|vii)\b/.test(k)) matched.push('previous_exam_percent')
  if (/\battendance\b/.test(k)) matched.push('attendance_percent')
  if (/\bdisability\b|\bpwd\b|\bdivyang/.test(k)) matched.push('disability_percent')
  if (/application_type|\bfresh\b|\brenewal\b/.test(k)) matched.push('application_type')
  if (
    /education_level|post_matric|\b(education|course|diploma|degree|study|ug|pg|matric|degree\s*\/\s*diploma)\b/.test(
      k,
    )
  ) {
    matched.push('education_level')
  }
  if (/state_or_ut|\b(state|domicile|andhra|resident)\b/.test(k)) matched.push('state_or_ut')
  if (
    /social_category|\b(category|caste|minority|sc|st|obc|bc|ebc|kapu)\b/.test(k)
  ) {
    matched.push('social_category')
  }
  if (/\b(age|max_age|min_age)\b/.test(k)) matched.push('age')
  if (/no_other_scholarship|\bno\s+other\s+scholarship\b/.test(k)) matched.push('no_other_scholarship')
  if (/govt_school|govt_or_aided|\bgovernment\s+school\b|\baided\s+school\b/.test(k)) {
    matched.push('govt_or_aided_school')
  }
  if (/not_full_time_employed|\bemployed\b|\bemployment\b/.test(k)) matched.push('not_full_time_employed')
  if (/\bconvener\b/.test(k)) matched.push('ap_convener_quota')
  if (/\bland\b|ap_land/.test(k)) matched.push('ap_land_within_limit')
  if (/four_wheeler|\bfour\s+wheeler\b/.test(k)) matched.push('ap_no_four_wheeler')
  if (/urban_property|\burban\s+property\b/.test(k)) matched.push('ap_urban_property_within_limit')
  if (/govt_employee|\bpensioner\b/.test(k)) matched.push('ap_no_govt_employee_or_pensioner')
  if (/income_tax|\btax_payee\b|\btax\s+payee\b/.test(k)) matched.push('ap_no_income_tax_payee')
  if (/\bcoaching\b/.test(k)) matched.push('first_time_coaching_applicant')
  if (/\b(gate|gpat|ceed)\b/.test(k)) matched.push('gate_gpat_ceed_qualified')
  if (/\b(swanath|orphan)\b/.test(k)) matched.push('swanath_eligible_category')
  return matched
}

function extractPriorityFieldKeys(rules: EligibilityRuleRecord[]): PriorityFieldKey[] {
  const seen = new Set<PriorityFieldKey>()
  for (const r of rules) {
    const combined = `${r.rule_key} ${r.rule_label}`
    for (const f of mapRuleTextToPriorityFields(combined)) {
      seen.add(f)
    }
  }
  return Array.from(seen)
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
  const [searchParams, setSearchParams] = useSearchParams()
  const preselectedSlug = (searchParams.get('scheme') || '').trim() || null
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
  const [showAllSteps, setShowAllSteps] = useState(false)
  const [focusedSchemeDetail, setFocusedSchemeDetail] = useState<VerifiedSchemeDetail | null>(null)
  const [invalidPreselectedSlug, setInvalidPreselectedSlug] = useState<string | null>(null)
  const [focusedSchemeLoading, setFocusedSchemeLoading] = useState(false)
  const [evaluatedFocusSlug, setEvaluatedFocusSlug] = useState<string | null>(null)
  const resultHeadingRef = useRef<HTMLHeadingElement>(null)
  const wizardCardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setWizardCollapsed(false)
    setShowAllSteps(false)
    setErrorMsg('')
    setVerdictFilter('all')
    if (!preselectedSlug) {
      setFocusedSchemeDetail(null)
      setInvalidPreselectedSlug(null)
      setFocusedSchemeLoading(false)
      return
    }
    const cached = getCachedPublicSchemeDetail(preselectedSlug)
    if (cached) {
      setFocusedSchemeDetail(cached)
      setInvalidPreselectedSlug(null)
      setFocusedSchemeLoading(false)
      return
    }
    const controller = new AbortController()
    setFocusedSchemeLoading(true)
    setInvalidPreselectedSlug(null)
    void fetchVerifiedSchemeDetail(preselectedSlug, controller.signal).then((res) => {
      if (controller.signal.aborted) return
      setFocusedSchemeLoading(false)
      if (res.ok && res.data) {
        setCachedPublicSchemeDetail(preselectedSlug, res.data)
        setFocusedSchemeDetail(res.data)
        setInvalidPreselectedSlug(null)
      } else {
        setFocusedSchemeDetail(null)
        if (res.status === 404 || res.status === 400 || res.status === 422) {
          setInvalidPreselectedSlug(preselectedSlug)
        }
      }
    })
    return () => controller.abort()
  }, [preselectedSlug])

  const handleCheckAllSchemes = () => {
    setSearchParams({}, { replace: true })
    setFocusedSchemeDetail(null)
    setInvalidPreselectedSlug(null)
    setShowAllSteps(false)
    setWizardCollapsed(false)
    setSelectedGraphSlug('')
    setVerdictFilter('all')
  }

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
      scheme_slugs: null,
    }

    const res = await evaluateEligibility(payload)
    setEvaluating(false)

    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? 'Unable to connect to the eligibility service.')
      return
    }

    const focusedSlugToPin = focusedSchemeDetail?.slug ?? null
    const rawResults = res.data.results ?? []
    const pinnedResults = focusedSlugToPin
      ? [
          ...rawResults.filter((item) => item.slug === focusedSlugToPin),
          ...rawResults.filter((item) => item.slug !== focusedSlugToPin),
        ]
      : rawResults
    const normalizedResponse: EligibilityEvaluateResponse = {
      ...res.data,
      results: pinnedResults,
    }

    setResponse(normalizedResponse)
    setEvaluatedPayload(payload)
    setEligibilityEvaluation(payload, normalizedResponse)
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
    setVerdictFilter('all')
    setEvaluatedFocusSlug(preselectedSlug)
    setSelectedGraphSlug(pinnedResults[0]?.slug ?? '')
    setWizardCollapsed(true)
  }

  useEffect(() => {
    if (!wizardCollapsed || !response || response.total_evaluated === 0) return
    const frame = requestAnimationFrame(() => {
      resultHeadingRef.current?.focus({ preventScroll: false })
    })
    return () => cancelAnimationFrame(frame)
  }, [wizardCollapsed, response])

  const handleOpenMissingAnswer = (schemeResult: EligibilityEvaluateResponse['results'][number]) => {
    const firstMissing = schemeResult.criteria.find(
      (c) => c.status === 'additional_information_required',
    )
    const missingField = firstMissing
      ? mapRuleTextToPriorityFields(`${firstMissing.rule_key} ${firstMissing.rule_label}`)[0]
      : undefined
    setWizardCollapsed(false)
    if (!focusedSchemeDetail) {
      setShowAllSteps(true)
    } else if (missingField && !priorityFieldKeys.includes(missingField)) {
      setShowAllSteps(true)
    }
    requestAnimationFrame(() => {
      wizardCardRef.current?.focus()
    })
  }

  const orderedResults = useMemo(() => {
    const raw = response?.results ?? []
    if (!focusedSchemeDetail) return raw
    const match = raw.find((item) => item.slug === focusedSchemeDetail.slug)
    if (!match) return raw
    return [match, ...raw.filter((item) => item.slug !== focusedSchemeDetail.slug)]
  }, [response?.results, focusedSchemeDetail])

  const filteredResults = orderedResults.filter(
    (item) => verdictFilter === 'all' || item.verdict === verdictFilter,
  )

  const priorityFieldKeys = focusedSchemeDetail
    ? extractPriorityFieldKeys(focusedSchemeDetail.eligibility_rules)
    : []

  const filledAnswersSummary = useMemo(() => {
    const chips: { label: string; value: string }[] = []
    if (gender) chips.push({ label: 'Gender', value: gender.charAt(0).toUpperCase() + gender.slice(1) })
    if (stateOrUt) chips.push({ label: 'State', value: stateOrUt })
    if (educationLevel) {
      const eduLabel = EDUCATION_OPTIONS.find((o) => o.value === educationLevel)?.label ?? educationLevel
      chips.push({ label: 'Study Level', value: eduLabel })
    }
    if (incomeStr.trim()) chips.push({ label: 'Annual Income', value: `Rs. ${Number(incomeStr).toLocaleString()}` })
    if (socialCategory) chips.push({ label: 'Category', value: socialCategory })
    if (ageStr.trim()) chips.push({ label: 'Age', value: `${ageStr} yrs` })
    if (applicationType) chips.push({ label: 'Application', value: applicationType === 'fresh' ? 'Fresh' : 'Renewal' })
    if (aicteApproved) chips.push({ label: 'AICTE Approved', value: aicteApproved === 'yes' ? 'Yes' : 'No' })
    if (noOtherScholarship) chips.push({ label: 'No Other Scholarship', value: noOtherScholarship === 'yes' ? 'Yes' : 'No' })
    return chips
  }, [gender, stateOrUt, educationLevel, incomeStr, socialCategory, ageStr, applicationType, aicteApproved, noOtherScholarship])

  const renderPriorityField = (fieldKey: PriorityFieldKey) => {
    switch (fieldKey) {
      case 'age':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-age" className="block text-sm font-semibold text-[#0B1528]">
              Age (years)
            </label>
            <input
              id="elig-age"
              type="number"
              min={5}
              max={100}
              value={ageStr}
              onChange={(e) => setAgeStr(e.target.value)}
              placeholder="e.g. 19"
              className={CREAM_INPUT_CLASS}
            />
          </div>
        )
      case 'state_or_ut':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-state" className="block text-sm font-semibold text-[#0B1528]">
              State / UT of Domicile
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
        )
      case 'social_category':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-category" className="block text-sm font-semibold text-[#0B1528]">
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
        )
      case 'gender':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-gender" className="block text-sm font-semibold text-[#0B1528]">
              Gender
            </label>
            <select
              id="elig-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className={CREAM_INPUT_CLASS}
            >
              <option value="">Not provided</option>
              {GENDER_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        )
      case 'disability_percent':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-disability" className="block text-sm font-semibold text-[#0B1528]">
              Disability Percentage (if applicable)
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
        )
      case 'education_level':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-education" className="block text-sm font-semibold text-[#0B1528]">
              Current Education / Course Level
            </label>
            <select
              id="elig-education"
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
        )
      case 'application_type':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-app-type" className="block text-sm font-semibold text-[#0B1528]">
              Application Type (Fresh or Renewal)
            </label>
            <select
              id="elig-app-type"
              value={applicationType}
              onChange={(e) => setApplicationType(e.target.value as 'fresh' | 'renewal' | '')}
              className={CREAM_INPUT_CLASS}
            >
              <option value="">Not provided</option>
              <option value="fresh">Fresh Application</option>
              <option value="renewal">Renewal Application</option>
            </select>
          </div>
        )
      case 'class12_percentile':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-class12" className="block text-sm font-semibold text-[#0B1528]">
              Class XII Board Percentile
            </label>
            <input
              id="elig-class12"
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={class12PctStr}
              onChange={(e) => setClass12PctStr(e.target.value)}
              placeholder="e.g. 85"
              className={CREAM_INPUT_CLASS}
            />
          </div>
        )
      case 'previous_exam_percent':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-prev-marks" className="block text-sm font-semibold text-[#0B1528]">
              Previous Qualifying Exam (%)
            </label>
            <input
              id="elig-prev-marks"
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={prevExamPctStr}
              onChange={(e) => setPrevExamPctStr(e.target.value)}
              placeholder="e.g. 72"
              className={CREAM_INPUT_CLASS}
            />
          </div>
        )
      case 'attendance_percent':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-attendance" className="block text-sm font-semibold text-[#0B1528]">
              Attendance Percentage (%)
            </label>
            <input
              id="elig-attendance"
              type="number"
              min={0}
              max={100}
              value={attendanceStr}
              onChange={(e) => setAttendanceStr(e.target.value)}
              placeholder="e.g. 82"
              className={CREAM_INPUT_CLASS}
            />
          </div>
        )
      case 'annual_family_income_inr':
        return (
          <div key={fieldKey}>
            <label htmlFor="elig-income" className="block text-sm font-semibold text-[#0B1528]">
              Annual Family Income (INR)
            </label>
            <input
              id="elig-income"
              type="number"
              min={0}
              value={incomeStr}
              onChange={(e) => setIncomeStr(e.target.value)}
              placeholder="e.g. 250000"
              className={CREAM_INPUT_CLASS}
            />
          </div>
        )
      case 'no_other_scholarship':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Not receiving another scholarship for the same course?"
            value={noOtherScholarship}
            onChange={setNoOtherScholarship}
          />
        )
      case 'aicte_approved_institution':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Enrolled in an AICTE-approved institution/course?"
            value={aicteApproved}
            onChange={setAicteApproved}
          />
        )
      case 'govt_or_aided_school':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Studying in a Government / Local Body / Aided school?"
            value={govtSchool}
            onChange={setGovtSchool}
          />
        )
      case 'not_full_time_employed':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Not employed full-time during the scholarship course?"
            value={notFullTimeEmployed}
            onChange={setNotFullTimeEmployed}
          />
        )
      case 'ap_convener_quota':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Admitted under AP Convener Quota?"
            value={apConvenerQuota}
            onChange={setApConvenerQuota}
          />
        )
      case 'ap_land_within_limit':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Family agricultural land within AP limit (< 10 acres wet / 25 acres dry)?"
            value={apLandLimit}
            onChange={setApLandLimit}
          />
        )
      case 'ap_no_four_wheeler':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Family owns no non-commercial four-wheeler?"
            value={apNoFourWheeler}
            onChange={setApNoFourWheeler}
          />
        )
      case 'ap_urban_property_within_limit':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Family urban built-up property within AP limit (< 1500 sq ft)?"
            value={apUrbanPropLimit}
            onChange={setApUrbanPropLimit}
          />
        )
      case 'ap_no_govt_employee_or_pensioner':
        return (
          <TriStateToggle
            key={fieldKey}
            label="No family member is a Govt employee / pensioner (except sanitation worker)?"
            value={apNoGovtEmp}
            onChange={setApNoGovtEmp}
          />
        )
      case 'ap_no_income_tax_payee':
        return (
          <TriStateToggle
            key={fieldKey}
            label="No family member is an income-tax payee?"
            value={apNoTaxPayee}
            onChange={setApNoTaxPayee}
          />
        )
      case 'first_time_coaching_applicant':
        return (
          <TriStateToggle
            key={fieldKey}
            label="First-time civil services coaching scheme applicant?"
            value={firstTimeCoaching}
            onChange={setFirstTimeCoaching}
          />
        )
      case 'gate_gpat_ceed_qualified':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Qualified GATE / GPAT / CEED examination?"
            value={gateQualified}
            onChange={setGateQualified}
          />
        )
      case 'single_girl_child':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Only girl child in family (no brothers)?"
            value={singleGirlChild}
            onChange={setSingleGirlChild}
          />
        )
      case 'swanath_eligible_category':
        return (
          <TriStateToggle
            key={fieldKey}
            label="Orphan / parent lost due to Covid-19 / armed forces martyrdom category?"
            value={swanathEligible}
            onChange={setSwanathEligible}
          />
        )
      default:
        return null
    }
  }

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
      badge={
        focusedSchemeDetail
          ? `Focused: ${focusedSchemeDetail.title}`
          : invalidPreselectedSlug
            ? 'Scholarship Not Found'
            : preselectedSlug
              ? `Focused: ${preselectedSlug}`
              : 'Rule-by-Rule Check'
      }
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

        {invalidPreselectedSlug && (
          <EditorialCard
            surface="porcelain"
            className="border-2 border-[#991B1B]/30 bg-[#B91C1C]/[0.04]"
          >
            <div
              data-testid="invalid-scheme-notice"
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-[#991B1B]">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.eligibilityPage.invalidSchemeTitle}</span>
                </div>
                <p className="text-xs leading-relaxed text-[#0B1528]/80">
                  {t.eligibilityPage.invalidSchemeBody} (<code>{invalidPreselectedSlug}</code>)
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="check-all-schemes-btn"
                  onClick={handleCheckAllSchemes}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] cursor-pointer"
                >
                  <span>{t.eligibilityPage.checkAllSchemesBtn}</span>
                </button>
                <Link
                  to="/schemes"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0B1528] hover:border-[#047857]"
                >
                  <span>Browse Scholarships</span>
                </Link>
              </div>
            </div>
          </EditorialCard>
        )}

        {focusedSchemeLoading && preselectedSlug && !focusedSchemeDetail && (
          <div className="rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] px-5 py-4 text-xs font-medium text-[#0B1528]/70">
            Loading selected scholarship criteria...
          </div>
        )}

        {focusedSchemeDetail && (
          <EditorialCard
            surface="porcelain"
            className="border border-[#047857]/35 bg-[#047857]/[0.04]"
          >
            <div
              data-testid="focused-scheme-banner"
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <span className="inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[#047857]">
                  {t.eligibilityPage.focusedCheckLabel}
                </span>
                <h2 className="font-display text-xl font-extrabold text-[#0B1528] sm:text-2xl">
                  {tr(focusedSchemeDetail.title)}
                </h2>
                <p className="text-xs leading-relaxed text-[#0B1528]/75">
                  {focusedSchemeDetail.ministry_name} · {tr(focusedSchemeDetail.benefits_summary)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="check-all-schemes-btn"
                  onClick={handleCheckAllSchemes}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] cursor-pointer"
                >
                  <span>{t.eligibilityPage.checkAllSchemesBtn}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </EditorialCard>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Guided Priority Questions or 4-Step Wizard */}
          {!wizardCollapsed && (
          <EditorialCard surface="porcelain" className="h-fit space-y-6 lg:col-span-5">
            <div ref={wizardCardRef} tabIndex={-1} className="focus:outline-none" />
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

            {/* Connected Four-Step Progress Track (hidden in focused priority-question view) */}
            {(!focusedSchemeDetail || showAllSteps || priorityFieldKeys.length === 0) && (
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
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {focusedSchemeDetail && !showAllSteps && priorityFieldKeys.length > 0 ? (
                <div data-testid="priority-questions-panel" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#047857]/[0.06] px-4 py-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                        {t.eligibilityPage.priorityInputsTitle}
                      </p>
                      <p className="text-xs text-[#0B1528]/75">
                        Key questions checked for <strong>{tr(focusedSchemeDetail.title)}</strong> (leave unknown blank).
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="toggle-all-steps-btn"
                      onClick={() => setShowAllSteps(true)}
                      className="text-xs font-bold text-[#047857] underline hover:text-[#0B1528] cursor-pointer"
                    >
                      {t.eligibilityPage.showAllStepsBtn}
                    </button>
                  </div>
                  <div className="space-y-4">
                    {priorityFieldKeys.map((fk) => renderPriorityField(fk))}
                  </div>
                </div>
              ) : (
              <>
              {focusedSchemeDetail && priorityFieldKeys.length > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.025] px-4 py-2.5 text-xs">
                  <span className="font-medium text-[#0B1528]/75">Showing all 4 profile steps</span>
                  <button
                    type="button"
                    data-testid="toggle-all-steps-btn"
                    onClick={() => setShowAllSteps(false)}
                    className="font-bold text-[#047857] underline hover:text-[#0B1528] cursor-pointer"
                  >
                    {t.eligibilityPage.hideAllStepsBtn}
                  </button>
                </div>
              )}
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
              </>
              )}

              {focusedSchemeDetail && !showAllSteps && priorityFieldKeys.length > 0 && (
                <>
                  {errorMsg && (
                    <p
                      role="alert"
                      className="rounded-xl border border-[#0B1528] bg-[#0B1528]/15 px-3.5 py-2.5 text-xs font-semibold text-[#047857]"
                    >
                      {errorMsg}
                    </p>
                  )}
                  <MagneticButton type="submit" variant="primary" disabled={evaluating} className="w-full">
                    <span>
                      {evaluating ? t.eligibilityPage.evaluatingBtn : t.eligibilityPage.evaluateBtn}
                    </span>
                  </MagneticButton>
                </>
              )}
            </form>
          </EditorialCard>
          )}

          {/* Right Column: Explainable Graph + Criterion-by-Criterion Output */}
          <div className={`space-y-6 ${wizardCollapsed ? 'lg:col-span-12' : 'lg:col-span-7'}`}>
            {!response || (preselectedSlug && focusedSchemeDetail && evaluatedFocusSlug !== preselectedSlug && !wizardCollapsed) ? (
              <EditorialCard surface="porcelain" className="space-y-5">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#047857]">
                  {focusedSchemeDetail ? 'Focused Rule Preview' : 'Rule-by-Rule Check Preview'}
                </p>
                <h2 className="font-display text-2xl font-extrabold text-[#0B1528]">
                  {focusedSchemeDetail
                    ? `Check Your Fit for ${tr(focusedSchemeDetail.title)}`
                    : 'Transparent Rule-by-Rule Evaluation'}
                </h2>
                <p className="text-sm leading-relaxed text-[#0B1528]/80">
                  {focusedSchemeDetail
                    ? 'Fill in the key criteria on the left (leave unknown fields blank or Skipped) and run Evaluate Eligibility. Your selected scholarship will appear first with an exact breakdown of satisfied, missing, or unmet conditions.'
                    : 'Complete the guided steps on the left (leaving unknown fields blank or Skipped) and run Evaluate Eligibility. Every condition across every verified scholarship is checked transparently against official guidelines.'}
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
                  Published scholarship guidelines could not be loaded right now. Check that the local
                  API service is connected.
                </p>
              </EditorialCard>
            ) : (
              <>
                {/* Compact Accessible Edit Answers Summary Bar (When Collapsed Full-Width) */}
                {wizardCollapsed && (
                  <div
                    data-testid="edit-answers-summary"
                    className="flex flex-col gap-3 rounded-2xl border border-[#0B1528]/14 bg-[#F8FAFC] p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                        Your Entered Profile Summary
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {filledAnswersSummary.length > 0 ? (
                          filledAnswersSummary.map((chip) => (
                            <span
                              key={chip.label}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#0B1528]/12 bg-[#0B1528]/[0.03] px-2.5 py-1 text-xs text-[#0B1528]"
                            >
                              <strong className="font-semibold">{chip.label}:</strong>
                              <span>{chip.value}</span>
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[#0B1528]/65">
                            No inputs supplied yet — missing conditions are highlighted explicitly below.
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid="edit-answers-btn"
                        onClick={() => {
                          setWizardCollapsed(false)
                          requestAnimationFrame(() => wizardCardRef.current?.focus())
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#047857] bg-[#047857]/[0.08] px-4 py-2 text-xs font-bold text-[#047857] transition-colors hover:bg-[#047857] hover:text-[#F8FAFC] cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.eligibilityPage.editAnswersBtn}</span>
                      </button>
                      {focusedSchemeDetail && (
                        <button
                          type="button"
                          onClick={handleCheckAllSchemes}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
                        >
                          <span>{t.eligibilityPage.checkAllSchemesBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Accessible Keyboard-Focused Result Heading */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    ref={resultHeadingRef}
                    tabIndex={-1}
                    data-testid="eligibility-results-heading"
                    className="font-display text-2xl font-extrabold text-[#0B1528] focus:outline-none sm:text-3xl"
                  >
                    {focusedSchemeDetail && orderedResults[0]?.slug === focusedSchemeDetail.slug
                      ? `${tr(orderedResults[0].title)} — Eligibility Verdict`
                      : 'Eligibility Results Across Verified Scholarships'}
                  </h2>
                  <span className="text-xs font-semibold text-[#0B1528]/65">
                    Showing {filteredResults.length} of {response.total_evaluated} evaluated
                  </span>
                </div>

                {/* Lead Scheme Result Spotlight Card (Selected Scheme ALWAYS First, Even When Not Eligible) */}
                {(() => {
                  const leadScheme = filteredResults[0]
                  if (!leadScheme) {
                    return (
                      <EditorialCard surface="porcelain" className="space-y-3 text-center">
                        <p className="text-sm text-[#0B1528]/75">
                          No scholarships matched the active verdict filter.
                        </p>
                        <button
                          type="button"
                          onClick={() => setVerdictFilter('all')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                        >
                          <span>Show All Evaluated Scholarships</span>
                        </button>
                      </EditorialCard>
                    )
                  }
                  const isSaved = savedSchemeSlugs.includes(leadScheme.slug)
                  const unmetCriteria = leadScheme.criteria.filter((c) => c.status === 'not_satisfied')
                  const missingCriteria = leadScheme.criteria.filter(
                    (c) => c.status === 'additional_information_required',
                  )
                  const localizedVerdict =
                    leadScheme.verdict === 'potentially_eligible'
                      ? t.eligibilityPage.verdictPotentiallyEligible
                      : leadScheme.verdict === 'needs_more_info'
                        ? t.eligibilityPage.verdictNeedsMoreInfo
                        : t.eligibilityPage.verdictNotEligible
                  const leadExpanded = expandedSchemes[leadScheme.slug] ?? true

                  return (
                    <EditorialCard
                      surface="porcelain"
                      className={`space-y-5 ${
                        leadScheme.verdict === 'potentially_eligible'
                          ? 'border-l-4 border-l-[#047857]'
                          : leadScheme.verdict === 'not_eligible'
                            ? 'border-l-4 border-l-[#991B1B]'
                            : 'border-l-4 border-l-[#92400E]'
                      }`}
                    >
                      <div
                        data-testid="lead-scheme-verdict-card"
                        className="flex flex-wrap items-start justify-between gap-4"
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge tone={VERDICT_TONE[leadScheme.verdict]}>
                              {leadScheme.verdict === 'potentially_eligible' && (
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {leadScheme.verdict === 'needs_more_info' && (
                                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {leadScheme.verdict === 'not_eligible' && (
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>{localizedVerdict}</span>
                            </StatusBadge>
                            {focusedSchemeDetail?.slug === leadScheme.slug && (
                              <span className="rounded-full bg-[#047857]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#047857]">
                                Selected Scholarship
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-xl font-extrabold text-[#0B1528] sm:text-2xl">
                            {tr(leadScheme.title)}
                          </h3>
                          <p className="text-sm font-medium text-[#0B1528]/80">
                            {tr(leadScheme.benefits_summary)}
                          </p>
                          <p className="text-xs font-semibold text-[#047857]">
                            {leadScheme.ministry_name} · Source:{' '}
                            <a
                              href={leadScheme.official_source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline hover:text-[#0B1528]"
                            >
                              {leadScheme.official_source_name}
                            </a>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-pressed={comparedSchemeSlugs.includes(leadScheme.slug)}
                            onClick={() => toggleCompareScheme(leadScheme.slug)}
                            className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                              comparedSchemeSlugs.includes(leadScheme.slug)
                                ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                                : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                            }`}
                          >
                            <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {comparedSchemeSlugs.includes(leadScheme.slug)
                                ? t.intelligenceHub.inCompareBtn
                                : t.intelligenceHub.addToCompareBtn}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void toggleSavedScheme(leadScheme.slug, leadScheme.scheme_id)}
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

                      {/* Exact Reason & Recommended Next Action */}
                      <div className="grid gap-3 rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.025] p-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B1528]/65">
                            {unmetCriteria.length > 0
                              ? 'Primary Unmet Requirement'
                              : missingCriteria.length > 0
                                ? 'Information Needed to Confirm'
                                : 'Why This Matches Your Inputs'}
                          </p>
                          {unmetCriteria.length > 0 ? (
                            <p className="text-xs leading-relaxed text-[#991B1B] font-medium">
                              <strong>{tr(unmetCriteria[0].rule_label)}:</strong>{' '}
                              {tr(unmetCriteria[0].explanation)}
                            </p>
                          ) : missingCriteria.length > 0 ? (
                            <p className="text-xs leading-relaxed text-[#92400E] font-medium">
                              <strong>{tr(missingCriteria[0].rule_label)}:</strong>{' '}
                              {tr(missingCriteria[0].explanation)}
                            </p>
                          ) : (
                            <p className="text-xs leading-relaxed text-[#047857] font-medium">
                              All {leadScheme.satisfied_count} checked official criteria are satisfied
                              based on the answers you provided.
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                            Recommended Next Action
                          </p>
                          {missingCriteria.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                data-testid="provide-missing-answer-btn"
                                onClick={() => handleOpenMissingAnswer(leadScheme)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-bold text-[#F8FAFC] hover:bg-[#065F46] cursor-pointer"
                              >
                                <span>Provide Missing Answer</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="text-xs text-[#0B1528]/70">
                                ({missingCriteria.length} detail{missingCriteria.length > 1 ? 's' : ''} remaining)
                              </span>
                            </div>
                          ) : unmetCriteria.length > 0 ? (
                            <p className="text-xs leading-relaxed text-[#0B1528]/80">
                              Explore other evaluated scholarships below or double-check your entered values using <strong>Edit answers</strong>.
                            </p>
                          ) : (
                            <p className="text-xs leading-relaxed text-[#0B1528]/80">
                              Verify your required certificates in Document Studio and confirm deadlines on the official portal.
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Rule Breakdown Toggle */}
                      <div className="space-y-3 border-t border-[#0B1528]/10 pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#0B1528]">
                            Rule Summary: {leadScheme.satisfied_count} met · {leadScheme.missing_info_count} info needed · {leadScheme.not_satisfied_count} unmet
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSchemes((prev) => ({
                                ...prev,
                                [leadScheme.slug]: !(prev[leadScheme.slug] ?? true),
                              }))
                            }
                            className="font-semibold text-[#047857] hover:underline cursor-pointer"
                          >
                            {leadExpanded
                              ? 'Hide rule breakdown'
                              : `Show all ${leadScheme.criteria.length} rules`}
                          </button>
                        </div>

                        {leadExpanded && (
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            {leadScheme.criteria.map((criterion) => {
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
                                      <span className="font-medium text-[#0B1528]/60">
                                        ({formatCriterionGroupLabel(criterion.criterion_group)})
                                      </span>
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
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

                      {/* Carried Scheme Links: Checklist, Journey Plan, Assistant, PDF Report & Portal */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0B1528]/15 pt-4 text-xs">
                        <div className="flex flex-wrap items-center gap-4">
                          <Link
                            to={`/documents?scheme=${encodeURIComponent(leadScheme.slug)}`}
                            className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#047857] hover:text-[#0B1528]"
                          >
                            <span>Check Required Documents</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            to={`/journey?scheme=${encodeURIComponent(leadScheme.slug)}`}
                            className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#0B1528] hover:text-[#047857]"
                          >
                            <span>Preparation Plan</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            to={`/assistant?scheme=${encodeURIComponent(leadScheme.slug)}`}
                            className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#0B1528] hover:text-[#047857]"
                          >
                            <span>{t.eligibilityPage.explainInAssistant}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            data-testid={`elig-export-${leadScheme.slug}`}
                            onClick={() =>
                              setReportTarget({
                                kind: 'scholarship',
                                schemeSlug: leadScheme.slug,
                                schemeTitle: leadScheme.title,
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
                          href={leadScheme.official_page_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#0B1528] hover:text-[#047857]"
                        >
                          <span>{t.eligibilityPage.officialAppLink}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </EditorialCard>
                  )
                })()}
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
                      onInspectConditionEdit={(groupKey) => {
                        setWizardCollapsed(false)
                        goToStep(GROUP_TO_WIZARD_STEP[groupKey] ?? 0)
                        requestAnimationFrame(() => wizardCardRef.current?.focus())
                      }}
                    />
                  </div>
                )}

                {/* Other Evaluated Scholarships (Compact Expandable Rows) */}
                {filteredResults.length > 1 && (
                  <section
                    aria-label={t.eligibilityPage.otherSchemesTitle}
                    data-testid="other-schemes-section"
                    className="space-y-3 pt-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-extrabold text-[#0B1528]">
                        {t.eligibilityPage.otherSchemesTitle} ({filteredResults.length - 1})
                      </h3>
                      <span className="text-xs text-[#0B1528]/65">
                        Expand any row to inspect rule breakdown or switch the graph focus
                      </span>
                    </div>

                    <div className="divide-y divide-[#0B1528]/12 overflow-hidden rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC]">
                      {filteredResults.slice(1).map((scheme) => {
                        const isSaved = savedSchemeSlugs.includes(scheme.slug)
                        const localizedVerdict =
                          scheme.verdict === 'potentially_eligible'
                            ? t.eligibilityPage.verdictPotentiallyEligible
                            : scheme.verdict === 'needs_more_info'
                              ? t.eligibilityPage.verdictNeedsMoreInfo
                              : t.eligibilityPage.verdictNotEligible
                        return (
                          <details
                            key={scheme.slug}
                            data-testid={`other-scheme-row-${scheme.slug}`}
                            className="group"
                          >
                            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[#0B1528]/[0.02] [&::-webkit-details-marker]:hidden">
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-display text-sm font-bold text-[#0B1528]">
                                    {tr(scheme.title)}
                                  </span>
                                  <StatusBadge tone={VERDICT_TONE[scheme.verdict]}>
                                    <span>{localizedVerdict}</span>
                                  </StatusBadge>
                                </div>
                                <p className="truncate text-xs text-[#0B1528]/65">
                                  {scheme.satisfied_count} met · {scheme.missing_info_count} info needed ·{' '}
                                  {scheme.not_satisfied_count} unmet · {tr(scheme.benefits_summary)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-[#047857]">Inspect</span>
                                <ChevronDown
                                  className="h-4 w-4 text-[#0B1528]/55 transition-transform group-open:rotate-180"
                                  aria-hidden="true"
                                />
                              </div>
                            </summary>

                            <div className="space-y-4 border-t border-[#0B1528]/10 bg-[#0B1528]/[0.015] px-4 py-4">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-[#047857]">
                                  {scheme.ministry_name} · Source:{' '}
                                  <a
                                    href={scheme.official_source_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline hover:text-[#0B1528]"
                                  >
                                    {scheme.official_source_name}
                                  </a>
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedGraphSlug(scheme.slug)}
                                    className="rounded-lg border border-[#047857]/35 bg-[#047857]/[0.08] px-2.5 py-1 text-xs font-bold text-[#047857] hover:bg-[#047857] hover:text-[#F8FAFC] cursor-pointer"
                                  >
                                    Show in Decision Graph
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleCompareScheme(scheme.slug)}
                                    className="rounded-lg border border-[#0B1528]/20 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
                                  >
                                    {comparedSchemeSlugs.includes(scheme.slug)
                                      ? t.intelligenceHub.inCompareBtn
                                      : t.intelligenceHub.addToCompareBtn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void toggleSavedScheme(scheme.slug, scheme.scheme_id)}
                                    aria-label={isSaved ? 'Remove bookmark' : 'Bookmark scheme'}
                                    className="rounded-full border border-[#0B1528]/25 p-1.5 text-[#047857] hover:border-[#0B1528] cursor-pointer"
                                  >
                                    {isSaved ? (
                                      <BookmarkCheck className="h-3.5 w-3.5 text-[#047857]" />
                                    ) : (
                                      <Bookmark className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              </div>

                              <div className="grid gap-2 sm:grid-cols-2">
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
                                      className="rounded-xl border border-[#0B1528]/10 bg-[#F8FAFC] p-3 text-xs"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-bold text-[#0B1528]">
                                          {tr(criterion.rule_label)}{' '}
                                          <span className="font-medium text-[#0B1528]/60">
                                            ({formatCriterionGroupLabel(criterion.criterion_group)})
                                          </span>
                                        </span>
                                        <span
                                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                                        >
                                          <StatusIcon className="h-3 w-3" />
                                          <span>{localizedRuleStatus}</span>
                                        </span>
                                      </div>
                                      <p className="mt-1 leading-relaxed text-[#0B1528]/80">
                                        {tr(criterion.explanation)}
                                      </p>
                                    </div>
                                  )
                                })}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0B1528]/10 pt-3 text-xs">
                                <div className="flex flex-wrap items-center gap-3">
                                  <Link
                                    to={`/documents?scheme=${encodeURIComponent(scheme.slug)}`}
                                    className="inline-flex items-center gap-1 font-bold text-[#047857] hover:underline"
                                  >
                                    <span>Check Documents</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </Link>
                                  <Link
                                    to={`/journey?scheme=${encodeURIComponent(scheme.slug)}`}
                                    className="inline-flex items-center gap-1 font-bold text-[#0B1528] hover:text-[#047857]"
                                  >
                                    <span>Preparation Plan</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </Link>
                                  <Link
                                    to={`/assistant?scheme=${encodeURIComponent(scheme.slug)}`}
                                    className="inline-flex items-center gap-1 font-bold text-[#0B1528] hover:text-[#047857]"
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
                                    className="inline-flex items-center gap-1 font-bold text-[#047857] hover:underline cursor-pointer"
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
                            </div>
                          </details>
                        )
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <ReportPreviewModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </PageShell>
  )
}
