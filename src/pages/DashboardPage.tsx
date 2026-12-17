import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  HelpCircle,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { EngravedIrisSpecimen } from '../components/brand/EngravedIrisArtwork'
import { DashboardCopilotPanel } from '../components/dashboard/DashboardCopilotPanel'
import { ScholarshipIntelligencePanel } from '../components/dashboard/ScholarshipIntelligencePanel'
import {
  CATEGORY_OPTIONS,
  EDUCATION_OPTIONS,
  GENDER_OPTIONS,
  STATES_OPTIONS,
} from '../data/eligibilityOptions'
import { EditorialCard } from '../components/ui/EditorialCard'
import { EmptyStatePanel } from '../components/ui/EmptyStatePanel'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { ReadinessRing } from '../components/ui/ReadinessRing'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import { fetchVerifiedSchemeDetail } from '../services/apiClient'
import type {
  ApplicationProgressStatus,
  CitizenProfile,
  CitizenProfileUpdatePayload,
  EligibilityEvaluatePayload,
  SupportedLanguage,
  VerifiedSchemeDetail,
} from '../types'

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none'

function getTimeGreeting(): string {
  const hr = new Date().getHours()
  if (hr < 12) return 'Good morning'
  if (hr < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatVerifiedDeadline(raw?: string | null): { text: string; isConfirmed: boolean } {
  if (!raw || /varies|unknown|tbd|not confirmed|see official/i.test(raw)) {
    return { text: 'Not confirmed', isConfirmed: false }
  }
  return { text: raw, isConfirmed: true }
}

function parseOptNum(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const val = Number(trimmed)
  return Number.isFinite(val) ? val : null
}

function parseBoolSelect(raw: string): boolean | null {
  if (raw === 'yes') return true
  if (raw === 'no') return false
  return null
}

function boolToSelect(val?: boolean | null): string {
  if (val === true) return 'yes'
  if (val === false) return 'no'
  return ''
}

function CitizenProfilePanel({
  initialProfile,
  initialMatching,
  fallbackName,
  fallbackLang,
  onSave,
}: {
  initialProfile: CitizenProfile | null
  initialMatching: EligibilityEvaluatePayload
  fallbackName: string
  fallbackLang: SupportedLanguage
  onSave: (payload: CitizenProfileUpdatePayload) => Promise<{ ok: boolean; error?: string }>
}) {
  const { setLanguage } = useLanguage()
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? fallbackName ?? '')
  const [stateOrUt, setStateOrUt] = useState(
    initialMatching.state_or_ut ?? initialProfile?.state_or_ut ?? '',
  )
  const [district, setDistrict] = useState(initialProfile?.district ?? '')
  const [ageStr, setAgeStr] = useState(
    initialMatching.age != null
      ? String(initialMatching.age)
      : initialProfile?.age_band && /^\d{1,3}$/.test(initialProfile.age_band.trim())
        ? initialProfile.age_band.trim()
        : '',
  )
  const [educationLevel, setEducationLevel] = useState(initialMatching.education_level ?? '')
  const [applicationType, setApplicationType] = useState<'fresh' | 'renewal' | ''>(
    initialMatching.application_type ?? '',
  )
  const [incomeStr, setIncomeStr] = useState(
    initialMatching.annual_family_income_inr != null
      ? String(initialMatching.annual_family_income_inr)
      : '',
  )
  const [socialCategory, setSocialCategory] = useState(initialMatching.social_category ?? '')
  const [gender, setGender] = useState(initialMatching.gender ?? '')
  const [disabilityStr, setDisabilityStr] = useState(
    initialMatching.disability_percent != null ? String(initialMatching.disability_percent) : '',
  )
  const [class12PctStr, setClass12PctStr] = useState(
    initialMatching.class12_percentile != null ? String(initialMatching.class12_percentile) : '',
  )
  const [prevExamPctStr, setPrevExamPctStr] = useState(
    initialMatching.previous_exam_percent != null
      ? String(initialMatching.previous_exam_percent)
      : '',
  )
  const [attendanceStr, setAttendanceStr] = useState(
    initialMatching.attendance_percent != null ? String(initialMatching.attendance_percent) : '',
  )
  const [noOtherScholarship, setNoOtherScholarship] = useState(
    boolToSelect(initialMatching.no_other_scholarship),
  )
  const [aicteApproved, setAicteApproved] = useState(
    boolToSelect(initialMatching.aicte_approved_institution),
  )
  const [govtSchool, setGovtSchool] = useState(boolToSelect(initialMatching.govt_or_aided_school))
  const [apConvenerQuota, setApConvenerQuota] = useState(
    boolToSelect(initialMatching.ap_convener_quota),
  )
  const [apLandLimit, setApLandLimit] = useState(boolToSelect(initialMatching.ap_land_within_limit))
  const [apNoFourWheeler, setApNoFourWheeler] = useState(
    boolToSelect(initialMatching.ap_no_four_wheeler),
  )
  const [apUrbanProp, setApUrbanProp] = useState(
    boolToSelect(initialMatching.ap_urban_property_within_limit),
  )
  const [apNoGovtEmp, setApNoGovtEmp] = useState(
    boolToSelect(initialMatching.ap_no_govt_employee_or_pensioner),
  )
  const [apNoTaxPayee, setApNoTaxPayee] = useState(
    boolToSelect(initialMatching.ap_no_income_tax_payee),
  )
  const [gateQualified, setGateQualified] = useState(
    boolToSelect(initialMatching.gate_gpat_ceed_qualified),
  )
  const [singleGirlChild, setSingleGirlChild] = useState(
    boolToSelect(initialMatching.single_girl_child),
  )
  const [swanathEligible, setSwanathEligible] = useState(
    boolToSelect(initialMatching.swanath_eligible_category),
  )
  const [prefLang, setPrefLang] = useState<SupportedLanguage>(
    initialProfile?.preferred_language ?? fallbackLang,
  )
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    setFullName(initialProfile?.full_name || fallbackName || '')
    setStateOrUt(initialMatching.state_or_ut || initialProfile?.state_or_ut || '')
    setDistrict(initialProfile?.district || '')
    setAgeStr(
      initialMatching.age != null
        ? String(initialMatching.age)
        : initialProfile?.age_band && /^\d{1,3}$/.test(initialProfile.age_band.trim())
          ? initialProfile.age_band.trim()
          : '',
    )
    setEducationLevel(initialMatching.education_level || '')
    setApplicationType(initialMatching.application_type || '')
    setIncomeStr(
      initialMatching.annual_family_income_inr != null
        ? String(initialMatching.annual_family_income_inr)
        : '',
    )
    setSocialCategory(initialMatching.social_category || '')
    setGender(initialMatching.gender || '')
    setDisabilityStr(
      initialMatching.disability_percent != null ? String(initialMatching.disability_percent) : '',
    )
    setClass12PctStr(
      initialMatching.class12_percentile != null ? String(initialMatching.class12_percentile) : '',
    )
    setPrevExamPctStr(
      initialMatching.previous_exam_percent != null
        ? String(initialMatching.previous_exam_percent)
        : '',
    )
    setAttendanceStr(
      initialMatching.attendance_percent != null ? String(initialMatching.attendance_percent) : '',
    )
    setNoOtherScholarship(boolToSelect(initialMatching.no_other_scholarship))
    setAicteApproved(boolToSelect(initialMatching.aicte_approved_institution))
    setGovtSchool(boolToSelect(initialMatching.govt_or_aided_school))
    setApConvenerQuota(boolToSelect(initialMatching.ap_convener_quota))
    setApLandLimit(boolToSelect(initialMatching.ap_land_within_limit))
    setApNoFourWheeler(boolToSelect(initialMatching.ap_no_four_wheeler))
    setApUrbanProp(boolToSelect(initialMatching.ap_urban_property_within_limit))
    setApNoGovtEmp(boolToSelect(initialMatching.ap_no_govt_employee_or_pensioner))
    setApNoTaxPayee(boolToSelect(initialMatching.ap_no_income_tax_payee))
    setGateQualified(boolToSelect(initialMatching.gate_gpat_ceed_qualified))
    setSingleGirlChild(boolToSelect(initialMatching.single_girl_child))
    setSwanathEligible(boolToSelect(initialMatching.swanath_eligible_category))
    setPrefLang(initialProfile?.preferred_language || fallbackLang)
  }, [initialProfile, initialMatching, fallbackName, fallbackLang])

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveMessage('')
    setIsError(false)

    const educationLabel =
      EDUCATION_OPTIONS.find((opt) => opt.value === educationLevel)?.label ||
      initialProfile?.occupation ||
      ''
    const matchingPayload: EligibilityEvaluatePayload = {
      age: parseOptNum(ageStr),
      state_or_ut: stateOrUt.trim() || null,
      education_level: educationLevel || null,
      application_type: applicationType || null,
      annual_family_income_inr: parseOptNum(incomeStr),
      social_category: socialCategory || null,
      gender: gender || null,
      disability_percent: parseOptNum(disabilityStr),
      class12_percentile: parseOptNum(class12PctStr),
      previous_exam_percent: parseOptNum(prevExamPctStr),
      attendance_percent: parseOptNum(attendanceStr),
      no_other_scholarship: parseBoolSelect(noOtherScholarship),
      aicte_approved_institution: parseBoolSelect(aicteApproved),
      govt_or_aided_school: parseBoolSelect(govtSchool),
      ap_convener_quota: parseBoolSelect(apConvenerQuota),
      ap_land_within_limit: parseBoolSelect(apLandLimit),
      ap_no_four_wheeler: parseBoolSelect(apNoFourWheeler),
      ap_urban_property_within_limit: parseBoolSelect(apUrbanProp),
      ap_no_govt_employee_or_pensioner: parseBoolSelect(apNoGovtEmp),
      ap_no_income_tax_payee: parseBoolSelect(apNoTaxPayee),
      gate_gpat_ceed_qualified: parseBoolSelect(gateQualified),
      single_girl_child: parseBoolSelect(singleGirlChild),
      swanath_eligible_category: parseBoolSelect(swanathEligible),
    }

    const result = await onSave({
      full_name: fullName.trim() || fallbackName || 'Citizen',
      preferred_language: prefLang,
      state_or_ut: stateOrUt.trim(),
      district: district.trim(),
      age_band: ageStr.trim() || initialProfile?.age_band || '',
      occupation: educationLabel,
      matching_profile: matchingPayload,
    })
    setSaving(false)
    if (result.ok) {
      setLanguage(prefLang)
      setSaveMessage('Profile saved and scholarship matches refreshed.')
    } else {
      setIsError(true)
      setSaveMessage(result.error || 'Could not update profile.')
    }
  }

  return (
    <form
      onSubmit={handleSaveProfile}
      className="mt-4 space-y-5 border-t border-[#0B1528]/10 pt-4"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="dash-full-name" className="block text-xs font-semibold text-[#0B1528]">
            Full Name
          </label>
          <input
            id="dash-full-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Citizen full name"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="dash-pref-lang" className="block text-xs font-semibold text-[#0B1528]">
            Preferred Language
          </label>
          <select
            id="dash-pref-lang"
            value={prefLang}
            onChange={(e) => setPrefLang(e.target.value as SupportedLanguage)}
            className={INPUT_CLASS}
          >
            <option value="en">English</option>
            <option value="te">Telugu (తెలుగు)</option>
            <option value="hi">Hindi (हिन्दी)</option>
          </select>
        </div>

        <div>
          <label htmlFor="dash-state" className="block text-xs font-semibold text-[#0B1528]">
            State / UT Domicile
          </label>
          <select
            id="dash-state"
            value={stateOrUt}
            onChange={(e) => setStateOrUt(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Select State / UT</option>
            {STATES_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dash-district" className="block text-xs font-semibold text-[#0B1528]">
            District
          </label>
          <input
            id="dash-district"
            type="text"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            placeholder="e.g., Guntur"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="dash-age" className="block text-xs font-semibold text-[#0B1528]">
            Applicant Age (Years)
          </label>
          <input
            id="dash-age"
            type="number"
            min={1}
            max={100}
            value={ageStr}
            onChange={(e) => setAgeStr(e.target.value)}
            placeholder="e.g., 19"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="dash-education" className="block text-xs font-semibold text-[#0B1528]">
            Current Study Stage
          </label>
          <select
            id="dash-education"
            value={educationLevel}
            onChange={(e) => setEducationLevel(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Not specified</option>
            {EDUCATION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dash-app-type" className="block text-xs font-semibold text-[#0B1528]">
            Application Type
          </label>
          <select
            id="dash-app-type"
            value={applicationType}
            onChange={(e) => setApplicationType(e.target.value as 'fresh' | 'renewal' | '')}
            className={INPUT_CLASS}
          >
            <option value="">Not specified</option>
            <option value="fresh">Fresh (New 1st-Year Entry)</option>
            <option value="renewal">Renewal (Continuing Year)</option>
          </select>
        </div>

        <div>
          <label htmlFor="dash-income" className="block text-xs font-semibold text-[#0B1528]">
            Annual Family Income (INR)
          </label>
          <input
            id="dash-income"
            type="number"
            min={0}
            value={incomeStr}
            onChange={(e) => setIncomeStr(e.target.value)}
            placeholder="e.g., 180000"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="dash-category" className="block text-xs font-semibold text-[#0B1528]">
            Social Category
          </label>
          <select
            id="dash-category"
            value={socialCategory}
            onChange={(e) => setSocialCategory(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Not specified</option>
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dash-gender" className="block text-xs font-semibold text-[#0B1528]">
            Gender
          </label>
          <select
            id="dash-gender"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Prefer not to set</option>
            {GENDER_OPTIONS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dash-disability" className="block text-xs font-semibold text-[#0B1528]">
            Disability % (if applicable)
          </label>
          <input
            id="dash-disability"
            type="number"
            min={0}
            max={100}
            value={disabilityStr}
            onChange={(e) => setDisabilityStr(e.target.value)}
            placeholder="0 if none"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="dash-percentile" className="block text-xs font-semibold text-[#0B1528]">
            Class 12 Board Percentile
          </label>
          <input
            id="dash-percentile"
            type="number"
            min={0}
            max={100}
            step="0.1"
            value={class12PctStr}
            onChange={(e) => setClass12PctStr(e.target.value)}
            placeholder="e.g., 85.5 (not raw marks %)"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="dash-prev-marks" className="block text-xs font-semibold text-[#0B1528]">
            Previous Exam Marks (%)
          </label>
          <input
            id="dash-prev-marks"
            type="number"
            min={0}
            max={100}
            step="0.1"
            value={prevExamPctStr}
            onChange={(e) => setPrevExamPctStr(e.target.value)}
            placeholder="e.g., 72"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="dash-attendance" className="block text-xs font-semibold text-[#0B1528]">
            Attendance (%)
          </label>
          <input
            id="dash-attendance"
            type="number"
            min={0}
            max={100}
            step="0.1"
            value={attendanceStr}
            onChange={(e) => setAttendanceStr(e.target.value)}
            placeholder="e.g., 82"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <details className="rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.02] p-3.5 text-xs">
        <summary className="cursor-pointer font-semibold text-[#0B1528]">
          Scheme-Specific &amp; AP Asset Declarations (Optional)
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              { id: 'decl-convener', label: 'AP Convener Quota (Category-A)', val: apConvenerQuota, set: setApConvenerQuota },
              { id: 'decl-land', label: 'AP Ag Land Within Cap', val: apLandLimit, set: setApLandLimit },
              { id: 'decl-car', label: 'No Family 4-Wheeler', val: apNoFourWheeler, set: setApNoFourWheeler },
              { id: 'decl-urban', label: 'AP Urban Property <1500 sq.ft', val: apUrbanProp, set: setApUrbanProp },
              { id: 'decl-govt', label: 'No Regular Govt Employee/Pensioner', val: apNoGovtEmp, set: setApNoGovtEmp },
              { id: 'decl-tax', label: 'No Income Tax Payee in Family', val: apNoTaxPayee, set: setApNoTaxPayee },
              { id: 'decl-other', label: 'No Other Concurrent Scholarship', val: noOtherScholarship, set: setNoOtherScholarship },
              { id: 'decl-aicte', label: 'AICTE-Approved Technical Inst.', val: aicteApproved, set: setAicteApproved },
              { id: 'decl-school', label: 'Govt / Local / Aided School', val: govtSchool, set: setGovtSchool },
              { id: 'decl-gate', label: 'Valid GATE / GPAT / CEED Score', val: gateQualified, set: setGateQualified },
              { id: 'decl-sgc', label: 'Single Girl Child (No Brothers)', val: singleGirlChild, set: setSingleGirlChild },
              { id: 'decl-swanath', label: 'Swanath Orphan / COVID / Martyr Ward', val: swanathEligible, set: setSwanathEligible },
            ] as const
          ).map((item) => (
            <div key={item.id}>
              <label htmlFor={item.id} className="block text-[11px] font-semibold text-[#0B1528]/80">
                {item.label}
              </label>
              <select
                id={item.id}
                value={item.val}
                onChange={(e) => item.set(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0B1528]/18 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B1528]"
              >
                <option value="">Not specified</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
          ))}
        </div>
      </details>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {saveMessage && (
            <p
              className={`text-xs font-semibold ${
                isError ? 'text-[#991B1B] underline' : 'text-[#047857]'
              }`}
            >
              {saveMessage}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving & Refreshing Matches...' : 'Save Profile & Refresh Matches'}
        </button>
      </div>
    </form>
  )
}

export function DashboardPage() {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const {
    isAuthenticated,
    citizenName,
    citizenEmail,
    profile,
    savedSchemeSlugs,
    progressRemote,
    journeyMilestones,
    eligibilityInput,
    latestEvaluation,
    personalizedMatches,
    backendError,
    syncStatus,
    saveProfile,
    toggleSavedScheme,
    updateSchemeProgress,
    runPersonalizedMatching,
    refreshCitizenWorkspace,
  } = useSession()

  const [savedSchemeDetails, setSavedSchemeDetails] = useState<Record<string, VerifiedSchemeDetail>>({})
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [profileExpanded, setProfileExpanded] = useState(false)
  const [copilotExpanded, setCopilotExpanded] = useState(true)
  const [syncRefreshing, setSyncRefreshing] = useState(false)
  const [matchingBusy, setMatchingBusy] = useState(false)
  const [matchingError, setMatchingError] = useState('')
  const initialAutoMatchRef = useRef(false)

  const handleFindMyScholarships = useCallback(
    async (override?: EligibilityEvaluatePayload, shouldScroll = false) => {
      setMatchingBusy(true)
      setMatchingError('')
      const res = await runPersonalizedMatching(override)
      setMatchingBusy(false)
      if (!res.ok) {
        setMatchingError(res.error ?? 'Unable to evaluate personalized scholarship matches.')
      }
      if (shouldScroll) {
        document.getElementById('personalized-intelligence')?.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        })
      }
    },
    [prefersReducedMotion, runPersonalizedMatching],
  )

  useEffect(() => {
    if (!isAuthenticated || syncStatus !== 'connected') return
    if (initialAutoMatchRef.current || personalizedMatches !== null) return
    initialAutoMatchRef.current = true
    void handleFindMyScholarships(undefined, false)
  }, [isAuthenticated, syncStatus, personalizedMatches, handleFindMyScholarships])

  const savedSlugsKey = savedSchemeSlugs.join(',')
  useEffect(() => {
    if (savedSchemeSlugs.length === 0) {
      setSavedSchemeDetails({})
      setDetailsLoading(false)
      return
    }
    const controller = new AbortController()
    setDetailsLoading(true)
    void Promise.all(
      savedSchemeSlugs.map((slug) => fetchVerifiedSchemeDetail(slug, controller.signal)),
    ).then((responses) => {
      if (controller.signal.aborted) return
      const nextMap: Record<string, VerifiedSchemeDetail> = {}
      responses.forEach((res) => {
        if (res.ok && res.data) {
          nextMap[res.data.slug] = res.data
        }
      })
      setSavedSchemeDetails(nextMap)
      setDetailsLoading(false)
    })
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSlugsKey])

  const displayName =
    profile?.full_name || citizenName || citizenEmail.split('@')[0] || 'Citizen'

  const activeEvaluation = personalizedMatches ?? latestEvaluation
  const hasExplicitEvaluation = Boolean(personalizedMatches || latestEvaluation)
  const matchingSchemes = personalizedMatches
    ? [
        ...personalizedMatches.potentially_eligible,
        ...personalizedMatches.needs_more_info,
      ]
    : (activeEvaluation?.results ?? []).filter((item) => item.verdict !== 'not_eligible')

  const docStats = savedSchemeSlugs.reduce(
    (acc, slug) => {
      const detail = savedSchemeDetails[slug]
      const progress = progressRemote.find((p) => p.scheme_slug === slug)
      const docs = detail?.required_documents ?? []
      const checklistState = progress?.checklist_state ?? {}
      const completed = docs.filter((doc) => Boolean(checklistState[doc.document_code ?? doc.id])).length
      return {
        totalDocs: acc.totalDocs + docs.length,
        completedDocs: acc.completedDocs + completed,
      }
    },
    { totalDocs: 0, completedDocs: 0 },
  )

  const profileMissingFields = [
    !(eligibilityInput.state_or_ut || profile?.state_or_ut) && 'State / UT',
    !(eligibilityInput.education_level || profile?.occupation) && 'Study stage',
    eligibilityInput.annual_family_income_inr == null && 'Annual family income',
    !eligibilityInput.social_category && 'Social category',
  ].filter(Boolean) as string[]

  const profileComplete = profileMissingFields.length === 0
  const docsReady = docStats.totalDocs > 0 && docStats.completedDocs === docStats.totalDocs
  const proceedReady = journeyMilestones.some((m) => m.id === 'proceed' && m.status === 'completed')

  // Connected 4-stage Application Preparation Stepper aligned directly with Concept Board 02
  const prepSteps = [
    {
      id: 'profile',
      label: 'Profile',
      sublabel: profileComplete ? 'Complete' : `${profileMissingFields.length} missing`,
      done: profileComplete,
    },
    {
      id: 'eligibility',
      label: 'Eligibility',
      sublabel: hasExplicitEvaluation ? 'Evaluated' : 'Pending run',
      done: hasExplicitEvaluation,
    },
    {
      id: 'documents',
      label: 'Documents',
      sublabel:
        docStats.totalDocs > 0
          ? `${docStats.completedDocs}/${docStats.totalDocs} ready`
          : savedSchemeSlugs.length > 0
            ? 'In progress'
            : 'No saved scheme',
      done: docsReady,
    },
    {
      id: 'portal',
      label: 'Official Portal',
      sublabel: proceedReady ? 'Ready' : 'Next',
      done: proceedReady,
    },
  ]

  const firstIncompleteIdx = prepSteps.findIndex((s) => !s.done)
  const activeStepIdx = firstIncompleteIdx === -1 ? prepSteps.length - 1 : firstIncompleteIdx

  const nextStepBanner = !profileComplete
    ? {
        label: `Complete ${profileMissingFields[0]} in your profile to refine regional scheme matches.`,
        to: '#profile-editor',
        isProfileToggle: true,
      }
    : !hasExplicitEvaluation
      ? {
          label: 'Run the rule-by-rule eligibility wizard to evaluate every verified scheme.',
          to: '/eligibility',
          isProfileToggle: false,
        }
      : docStats.totalDocs > 0 && !docsReady
        ? {
            label: `Prepare ${docStats.totalDocs - docStats.completedDocs} remaining certificate${
              docStats.totalDocs - docStats.completedDocs === 1 ? '' : 's'
            } in Document Intelligence.`,
            to: '/documents',
            isProfileToggle: false,
          }
        : savedSchemeSlugs.length === 0
          ? {
              label: 'Bookmark a verified scholarship to unlock personalized document checklists.',
              to: '/schemes',
              isProfileToggle: false,
            }
          : {
              label: 'Review your Interactive Journey roadmap and verified official portals.',
              to: '/journey',
              isProfileToggle: false,
            }

  const readinessPct =
    docStats.totalDocs > 0 ? Math.round((docStats.completedDocs / docStats.totalDocs) * 100) : 0
  const prioritySchemeTitle =
    (savedSchemeSlugs.length > 0 ? savedSchemeDetails[savedSchemeSlugs[0]]?.title : undefined) ||
    matchingSchemes[0]?.title ||
    'Verified Government Scholarships'
  const prioritySchemeSlug =
    (savedSchemeSlugs.length > 0 ? savedSchemeSlugs[0] : undefined) || matchingSchemes[0]?.slug

  const totalEvaluatedCount = activeEvaluation?.total_evaluated ?? 0
  const eligPct =
    totalEvaluatedCount > 0
      ? Math.round(((activeEvaluation?.potentially_eligible_count ?? 0) / totalEvaluatedCount) * 100)
      : 0
  const infoPct =
    totalEvaluatedCount > 0
      ? Math.round(((activeEvaluation?.needs_more_info_count ?? 0) / totalEvaluatedCount) * 100)
      : 0
  const unmetPct = Math.max(0, 100 - eligPct - infoPct)

  const syncBadgeText =
    syncStatus === 'connected'
      ? 'Synced Live'
      : syncStatus === 'checking'
        ? 'Checking Sync'
        : 'Offline'

  const handleRefreshWorkspace = async () => {
    setSyncRefreshing(true)
    await refreshCitizenWorkspace()
    setSyncRefreshing(false)
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      {/* Header matching Concept Board 02 Top-Right Panel */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#0B1528]/10 pb-6 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#0B1528] sm:text-[36px]">
              {getTimeGreeting()}, {displayName}.
            </h1>
            <StatusBadge tone={syncStatus === 'connected' ? 'emerald-soft' : 'dashed'}>
              {syncBadgeText} · {isAuthenticated ? 'Synced Account' : 'Guest Mode'}
            </StatusBadge>
          </div>
          <p className="mt-1.5 text-sm text-[#0B1528]/70 sm:text-base">
            Here&apos;s your genuine scholarship preparation at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleRefreshWorkspace()}
            disabled={syncRefreshing}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => void handleFindMyScholarships(undefined, true)}
            disabled={matchingBusy}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46] cursor-pointer disabled:opacity-55"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {matchingBusy
                ? t.intelligenceHub.matchingInProgress
                : t.intelligenceHub.findMyScholarshipsBtn}
            </span>
          </button>

          <MagneticButton to="/schemes" variant="secondary" className="h-10 gap-2 px-4 py-2 text-xs font-semibold">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browse Schemes</span>
          </MagneticButton>
        </div>
      </header>

      {(syncStatus === 'offline' || backendError) && (
        <div className="mt-6">
          <PhaseNotice tone="warning" title="Backend Synchronization Notice">
            {backendError ||
              'FastAPI sync could not be reached. Changes remain stored locally until reconnection.'}
          </PhaseNotice>
        </div>
      )}

      {/* V2 Monolith Workspace Grid */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.3, ease: 'easeOut' }}
        className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* TOP PRIORITY COMMAND BANNER: Asymmetric Midnight Navy Focus + Engraved Iris */}
        <section
          aria-label="Priority Preparation Summary"
          className="relative overflow-hidden rounded-2xl border border-[#0B1528] bg-[#0B1528] p-6 text-[#F8FAFC] shadow-[0_14px_38px_rgba(11,21,40,0.14)] sm:p-7 lg:col-span-12"
        >
          <EngravedIrisSpecimen
            surface="navy"
            accentOpacity={0.14}
            className="absolute -bottom-24 right-[-20px] h-72 w-72 sm:right-6"
          />

          <div className="relative z-10 grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/30 bg-[#047857]/25 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6EE7B7]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>Priority Workspace Focus</span>
                </span>
                {prioritySchemeSlug && (
                  <Link
                    to={`/schemes/${prioritySchemeSlug}`}
                    className="text-xs font-medium text-[#F8FAFC]/75 underline-offset-4 hover:text-[#6EE7B7] hover:underline"
                  >
                    Active Focus: {prioritySchemeTitle}
                  </Link>
                )}
              </div>

              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-[28px]">
                  {nextStepBanner.label}
                </h2>
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#F8FAFC]/75 sm:text-sm">
                  {activeEvaluation
                    ? `Across ${activeEvaluation.total_evaluated} verified rulesets: ${activeEvaluation.potentially_eligible_count} potentially eligible, ${activeEvaluation.needs_more_info_count} awaiting profile details, and ${activeEvaluation.not_eligible_count} unmet.`
                    : 'Run deterministic eligibility checks or bookmark a scholarship to generate personalized readiness percentages.'}
                </p>
              </div>

              {/* Proportional Eligibility Distribution Bar (Strictly Derived From Real Counts) */}
              {activeEvaluation && activeEvaluation.total_evaluated > 0 && (
                <div className="max-w-xl space-y-2 pt-1">
                  <div
                    className="flex h-2 w-full overflow-hidden rounded-full bg-[#F8FAFC]/12"
                    role="img"
                    aria-label={`Eligibility distribution: ${activeEvaluation.potentially_eligible_count} potentially eligible, ${activeEvaluation.needs_more_info_count} need info, ${activeEvaluation.not_eligible_count} unmet`}
                  >
                    {eligPct > 0 && (
                      <div
                        style={{ width: `${eligPct}%` }}
                        className="h-full bg-[#34D399] transition-all duration-300"
                      />
                    )}
                    {infoPct > 0 && (
                      <div
                        style={{ width: `${infoPct}%` }}
                        className="h-full bg-[#F8FAFC]/65 transition-all duration-300"
                      />
                    )}
                    {unmetPct > 0 && (
                      <div
                        style={{ width: `${unmetPct}%` }}
                        className="h-full bg-[#F8FAFC]/20 transition-all duration-300"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#F8FAFC]/80">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#34D399]" aria-hidden="true" />
                      Potentially Eligible: {activeEvaluation.potentially_eligible_count}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#F8FAFC]/65" aria-hidden="true" />
                      Info Needed: {activeEvaluation.needs_more_info_count}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#F8FAFC]/25" aria-hidden="true" />
                      Not Eligible: {activeEvaluation.not_eligible_count}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {nextStepBanner.isProfileToggle ? (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileExpanded(true)
                      document.getElementById('matching-profile')?.scrollIntoView({
                        behavior: prefersReducedMotion ? 'auto' : 'smooth',
                        block: 'start',
                      })
                    }}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#059669] cursor-pointer"
                  >
                    <span>Complete Profile Fields</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    to={nextStepBanner.to}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#059669]"
                  >
                    <span>Continue Next Step</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}

                <Link
                  to={prioritySchemeSlug ? `/journey?scheme=${encodeURIComponent(prioritySchemeSlug)}` : '/journey'}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#F8FAFC]/25 bg-[#F8FAFC]/[0.06] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#34D399]/60 hover:bg-[#F8FAFC]/10"
                >
                  <span>Open Preparation Journey</span>
                </Link>
              </div>
            </div>

            <div className="flex flex-row items-center justify-between gap-4 rounded-xl border border-[#F8FAFC]/14 bg-[#F8FAFC]/[0.05] p-4 backdrop-blur-sm lg:col-span-4 lg:justify-end">
              <div className="space-y-1.5 text-left lg:text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6EE7B7]">
                  Checklist Readiness
                </p>
                <p className="text-sm font-bold text-[#F8FAFC]">
                  {docStats.completedDocs}/{docStats.totalDocs} Verified Docs
                </p>
                <p className="text-xs text-[#F8FAFC]/65">
                  {savedSchemeSlugs.length} saved · {prepSteps.filter((s) => s.done).length}/4 stages
                </p>
              </div>
              <ReadinessRing
                percentage={readinessPct}
                surface="navy"
                size="md"
                label="Docs"
              />
            </div>
          </div>
        </section>

        {/* TOP-LEFT: Application Preparation Stepper */}
        <section
          aria-label="Application Preparation"
          className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-[0_1px_2px_rgba(11,21,40,0.04)] sm:p-6 lg:col-span-7"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1528]">Application Preparation</h2>
              <span className="text-xs font-semibold text-[#047857]">
                {savedSchemeSlugs.length} saved · {prepSteps.filter((s) => s.done).length}/4 complete
              </span>
            </div>

            {/* Connected Horizontal Preparation Stepper (2x2 clean grid on mobile) */}
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-5 sm:mt-7 sm:grid-cols-4 sm:gap-2">
              {prepSteps.map((step, idx) => {
                const isActive = idx === activeStepIdx && !step.done
                return (
                  <div key={step.id} className="relative flex min-w-0 flex-col items-center text-center">
                    {/* Horizontal Connecting Rule */}
                    {idx < prepSteps.length - 1 && (
                      <div
                        aria-hidden="true"
                        className={`hidden sm:block absolute left-1/2 top-4 h-0.5 w-full ${
                          step.done ? 'bg-[#047857]' : 'bg-[#0B1528]/12'
                        }`}
                      />
                    )}

                    <div
                      className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                        step.done
                          ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                          : isActive
                            ? 'border-[#047857] bg-[#F8FAFC] ring-4 ring-[#047857]/20 text-[#047857]'
                            : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528]/55'
                      }`}
                    >
                      {step.done ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <span>{idx + 1}</span>
                      )}
                    </div>

                    <p className="mt-2.5 text-xs font-bold text-[#0B1528]">{step.label}</p>
                    <p
                      className={`mt-0.5 text-[11px] font-medium ${
                        step.done ? 'text-[#047857]' : isActive ? 'text-[#0B1528]' : 'text-[#0B1528]/55'
                      }`}
                    >
                      {step.sublabel}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-6">
            {nextStepBanner.isProfileToggle ? (
              <button
                type="button"
                onClick={() => setProfileExpanded(true)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.07] px-4 py-3 text-left text-xs font-semibold text-[#0B1528] transition-colors hover:bg-[#047857]/[0.12] cursor-pointer"
              >
                <span>{nextStepBanner.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              </button>
            ) : (
              <Link
                to={nextStepBanner.to}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.07] px-4 py-3 text-xs font-semibold text-[#0B1528] transition-colors hover:bg-[#047857]/[0.12]"
              >
                <span>{nextStepBanner.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              </Link>
            )}
          </div>
        </section>

        {/* TOP-RIGHT: Your Opportunities (Live Evaluated or Curated Records) */}
        <section
          aria-label="Your Opportunities"
          className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-[0_1px_2px_rgba(11,21,40,0.04)] sm:p-6 lg:col-span-5"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1528]">Your Opportunities</h2>
              <StatusBadge tone="emerald-soft">
                {activeEvaluation
                  ? `${matchingSchemes.length} ${hasExplicitEvaluation ? 'matched' : 'available'}`
                  : 'Verified'}
              </StatusBadge>
            </div>

            <div className="mt-4 space-y-2.5">
              {matchingSchemes.length === 0 ? (
                <div className="rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] p-4 text-xs text-[#0B1528]/70">
                  Check your eligibility across verified rules or browse schemes to identify matching opportunities.
                </div>
              ) : (
                matchingSchemes.slice(0, 3).map((item) => (
                  <Link
                    key={item.slug}
                    to={`/schemes/${item.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[#0B1528]/10 bg-[#F8FAFC] px-4 py-3 transition-colors hover:border-[#047857] hover:bg-[#047857]/[0.03]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-display text-sm font-bold text-[#0B1528] group-hover:text-[#047857]">
                          {item.title}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#0B1528]/65">
                        {item.benefits_summary}
                      </p>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#0B1528]/45 transition-transform group-hover:translate-x-0.5 group-hover:text-[#047857]"
                      aria-hidden="true"
                    />
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#0B1528]/10 pt-3 text-xs">
            <span className="text-[#0B1528]/60">
              {hasExplicitEvaluation ? 'Based on rule evaluation' : 'General curated matches'}
            </span>
            <Link to="/schemes" className="font-semibold text-[#047857] hover:underline">
              Explore all →
            </Link>
          </div>
        </section>

        {/* BOTTOM-LEFT: Next Actions Checklist Derived From Genuine State */}
        <section
          aria-label="Next Actions"
          className="min-w-0 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-[0_1px_2px_rgba(11,21,40,0.04)] sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0B1528]">Next Actions</h2>
            <Link to="/journey" className="text-xs font-semibold text-[#047857] hover:underline">
              Full timeline →
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#0B1528]/10 border-t border-[#0B1528]/10">
            <button
              type="button"
              onClick={() => setProfileExpanded(true)}
              className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-[#047857]/[0.025] cursor-pointer"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    profileComplete
                      ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                      : 'border-[#0B1528]/25 bg-[#F8FAFC]'
                  }`}
                >
                  {profileComplete && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
                <span className={`truncate text-sm font-medium ${profileComplete ? 'text-[#0B1528]/60 line-through' : 'text-[#0B1528]'}`}>
                  {profileComplete ? 'Complete citizen domicile & study profile' : `Complete ${profileMissingFields.join(', ')} in profile`}
                </span>
              </div>
              <StatusBadge tone={profileComplete ? 'emerald-soft' : 'warning'} className="shrink-0">
                {profileComplete ? 'Done' : 'Required'}
              </StatusBadge>
            </button>

            <Link
              to="/eligibility"
              className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-[#047857]/[0.025]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    hasExplicitEvaluation
                      ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                      : 'border-[#0B1528]/25 bg-[#F8FAFC]'
                  }`}
                >
                  {hasExplicitEvaluation && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
                <span className="truncate text-sm font-medium text-[#0B1528]">
                  {hasExplicitEvaluation
                    ? 'Review rule-by-rule eligibility results'
                    : 'Check official eligibility rules'}
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0B1528]/45" aria-hidden="true" />
            </Link>

            <Link
              to="/documents"
              className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-[#047857]/[0.025]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    docsReady
                      ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                      : 'border-[#0B1528]/25 bg-[#F8FAFC]'
                  }`}
                >
                  {docsReady && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </span>
                <span className="truncate text-sm font-medium text-[#0B1528]">
                  {docStats.totalDocs > 0
                    ? `Verify documents (${docStats.completedDocs}/${docStats.totalDocs} ready)`
                    : 'Inspect required certificate checklist in Document Studio'}
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0B1528]/45" aria-hidden="true" />
            </Link>

            <Link
              to="/journey"
              className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-[#047857]/[0.025]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#0B1528]/25 bg-[#F8FAFC]" />
                <span className="truncate text-sm font-medium text-[#0B1528]">
                  Confirm application portal steps ({savedSchemeSlugs.length} bookmarked schemes)
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0B1528]/45" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* BOTTOM-RIGHT: Collapsible Ask JANASATHI AI Copilot */}
        <div className="min-w-0 lg:col-span-5">
          <div className="rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] shadow-[0_1px_2px_rgba(11,21,40,0.04)] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#0B1528]/10 bg-[#0B1528]/[0.02] px-5 py-3">
              <span className="text-xs font-bold uppercase tracking-[0.1em] text-[#0B1528]">
                Contextual AI Assistant
              </span>
              <button
                type="button"
                onClick={() => setCopilotExpanded((prev) => !prev)}
                aria-expanded={copilotExpanded}
                className="inline-flex items-center gap-1 rounded-lg border border-[#0B1528]/15 bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] cursor-pointer"
              >
                <span>{copilotExpanded ? 'Collapse' : 'Expand'}</span>
                {copilotExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
            {copilotExpanded ? (
              <DashboardCopilotPanel embedded />
            ) : (
              <div className="flex items-center justify-between gap-3 px-5 py-4 text-xs text-[#0B1528]/70">
                <span>Ask grounded scheme or certificate questions anytime.</span>
                <Link to="/assistant" className="shrink-0 font-semibold text-[#047857] hover:underline">
                  Full Assistant →
                </Link>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Personalized Scholarship Intelligence Engine */}
      <div id="personalized-intelligence" className="mt-8">
        <ScholarshipIntelligencePanel
          loading={matchingBusy}
          error={matchingError}
          onFindScholarships={() => void handleFindMyScholarships(undefined, false)}
          onRequestProfileEdit={() => {
            setProfileExpanded(true)
            document.getElementById('matching-profile')?.scrollIntoView({
              behavior: prefersReducedMotion ? 'auto' : 'smooth',
              block: 'start',
            })
          }}
        />
      </div>

      {/* Collapsible Citizen & Scholarship Matching Profile Editor */}
      <div id="matching-profile" className="mt-8">
        <EditorialCard surface="porcelain">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1528] text-[#F8FAFC]">
                <UserCheck className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B1528]">
                  Citizen Scholarship Profile ({displayName})
                </h2>
                <p className="text-xs text-[#0B1528]/65">
                  State: {eligibilityInput.state_or_ut || profile?.state_or_ut || 'Not set'} · Stage:{' '}
                  {EDUCATION_OPTIONS.find((opt) => opt.value === eligibilityInput.education_level)?.label ||
                    profile?.occupation ||
                    'Not set'}{' '}
                  · Income:{' '}
                  {eligibilityInput.annual_family_income_inr != null
                    ? `Rs. ${eligibilityInput.annual_family_income_inr.toLocaleString()}`
                    : 'Not set'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setProfileExpanded((prev) => !prev)}
              aria-expanded={profileExpanded}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1528]/18 px-3.5 py-2 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
            >
              <span>{profileExpanded ? 'Close Editor' : 'Edit Profile & Criteria'}</span>
              {profileExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {profileExpanded && (
            <CitizenProfilePanel
              initialProfile={profile}
              initialMatching={eligibilityInput}
              fallbackName={citizenName}
              fallbackLang={language}
              onSave={async (payload) => {
                const saved = await saveProfile(payload)
                if (saved.ok) {
                  await handleFindMyScholarships(payload.matching_profile, false)
                }
                return saved
              }}
            />
          )}
        </EditorialCard>
      </div>

      {/* Saved Opportunities & Document Checklists */}
      <section aria-label="Saved opportunities" className="mt-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[#0B1528]">
            Saved Opportunities &amp; Document Trackers
          </h2>
          <Link to="/schemes" className="text-xs font-semibold text-[#047857] hover:underline">
            {personalizedMatches?.total_evaluated
              ? `Explore All ${personalizedMatches.total_evaluated} Verified Schemes →`
              : 'Explore All Verified Schemes →'}
          </Link>
        </div>

        {savedSchemeSlugs.length === 0 ? (
          <EmptyStatePanel
            title="No scholarships bookmarked yet"
            description="Save verified schemes from Explorer or Eligibility results to manage personalized document checklists and portal tracking here."
            icon={<Bookmark className="h-5 w-5" aria-hidden="true" />}
            action={
              <>
                <MagneticButton to="/schemes" variant="primary" className="text-xs">
                  Browse Schemes
                </MagneticButton>
                <MagneticButton to="/eligibility" variant="secondary" className="text-xs">
                  Check Eligibility
                </MagneticButton>
              </>
            }
          />
        ) : detailsLoading && Object.keys(savedSchemeDetails).length === 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-52 animate-pulse rounded-2xl border border-[#0B1528]/10 bg-[#0B1528]/[0.04]"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {savedSchemeSlugs.map((slug) => {
              const detail = savedSchemeDetails[slug]
              const progress = progressRemote.find((p) => p.scheme_slug === slug)
              const currentStatus: ApplicationProgressStatus = progress?.status ?? 'not_started'
              const checklistState = progress?.checklist_state ?? {}
              const docs = detail?.required_documents ?? []
              const evalMatch = activeEvaluation?.results.find((r) => r.slug === slug)
              const deadlineInfo = formatVerifiedDeadline(detail?.application_deadline)

              return (
                <EditorialCard
                  key={slug}
                  surface="porcelain"
                  className="flex h-full flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge tone="navy">{detail?.state_or_ut || 'Central'}</StatusBadge>
                        {hasExplicitEvaluation && evalMatch && (
                          <StatusBadge
                            tone={
                              evalMatch.verdict === 'potentially_eligible'
                                ? 'emerald-soft'
                                : evalMatch.verdict === 'needs_more_info'
                                  ? 'dashed'
                                  : 'error'
                            }
                          >
                            {evalMatch.verdict === 'potentially_eligible' && (
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            )}
                            {evalMatch.verdict === 'needs_more_info' && (
                              <HelpCircle className="h-3 w-3" aria-hidden="true" />
                            )}
                            {evalMatch.verdict === 'not_eligible' && (
                              <XCircle className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>
                              {evalMatch.verdict === 'potentially_eligible'
                                ? 'Potentially Eligible'
                                : evalMatch.verdict === 'needs_more_info'
                                  ? 'Info Needed'
                                  : 'Unmet'}
                            </span>
                          </StatusBadge>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => void toggleSavedScheme(slug, detail?.id)}
                        className="text-xs font-medium text-[#0B1528]/60 hover:text-[#991B1B] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>

                    <h3 className="mt-2.5 font-display text-lg font-bold text-[#0B1528]">
                      <Link to={`/schemes/${slug}`} className="hover:text-[#047857]">
                        {detail?.title ?? slug}
                      </Link>
                    </h3>

                    {detail?.benefits_summary && (
                      <p className="mt-2 text-xs leading-relaxed text-[#0B1528]/75">
                        <strong className="text-[#047857]">Benefit: </strong>
                        {detail.benefits_summary}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-[#0B1528]/10 pt-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label htmlFor={`stage-${slug}`} className="font-semibold text-[#0B1528]/75">
                        Preparation Stage:
                      </label>
                      <select
                        id={`stage-${slug}`}
                        value={currentStatus}
                        onChange={(e) =>
                          void updateSchemeProgress(slug, {
                            scheme_id: detail?.id ?? null,
                            status: e.target.value as ApplicationProgressStatus,
                            checklist_state: checklistState,
                          })
                        }
                        className="rounded-lg border border-[#0B1528]/18 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0B1528] cursor-pointer"
                      >
                        <option value="not_started">Not Started</option>
                        <option value="preparing_documents">Preparing Documents</option>
                        <option value="ready_to_apply">Ready for Official Portal</option>
                        <option value="submitted_externally">User Submitted Externally</option>
                      </select>
                    </div>

                    {docs.length > 0 && (
                      <details className="group rounded-xl bg-[#0B1528]/[0.025] px-3.5 py-2.5 text-xs">
                        <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[#0B1528]">
                          <span>
                            Document Checklist (
                            {
                              docs.filter((doc) =>
                                Boolean(checklistState[doc.document_code ?? doc.id]),
                              ).length
                            }
                            /{docs.length} ready)
                          </span>
                          <ChevronDown className="h-3.5 w-3.5 text-[#047857] transition-transform group-open:rotate-180" />
                        </summary>
                        <ul className="mt-2.5 space-y-1.5 border-t border-[#0B1528]/10 pt-2.5">
                          {docs.map((doc) => {
                            const docKey = doc.document_code ?? doc.id
                            const checked = Boolean(checklistState[docKey])
                            return (
                              <li key={doc.id}>
                                <label className="flex cursor-pointer items-center gap-2 text-[#0B1528]">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) =>
                                      void updateSchemeProgress(slug, {
                                        scheme_id: detail?.id ?? null,
                                        status: currentStatus,
                                        checklist_state: {
                                          ...checklistState,
                                          [docKey]: e.target.checked,
                                        },
                                      })
                                    }
                                    className="h-3.5 w-3.5 accent-[#047857]"
                                  />
                                  <span className={checked ? 'line-through text-[#0B1528]/50' : ''}>
                                    {doc.document_name}
                                  </span>
                                </label>
                              </li>
                            )
                          })}
                        </ul>
                      </details>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <span className="text-[#0B1528]/65">Deadline: {deadlineInfo.text}</span>
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          to={`/journey?scheme=${encodeURIComponent(slug)}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#0B1528] hover:text-[#047857] hover:underline"
                        >
                          <span>{t.prepWorkspace.openPrepBtn}</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                        {detail?.official_page_url && (
                          <a
                            href={detail.official_page_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline"
                          >
                            <span>Official Portal</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </EditorialCard>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
