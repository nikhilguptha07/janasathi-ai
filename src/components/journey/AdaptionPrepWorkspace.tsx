import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  FileCheck2,
  HelpCircle,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { EditorialCard } from '../ui/EditorialCard'
import { MagneticButton } from '../ui/MagneticButton'
import { PhaseNotice } from '../ui/PhaseNotice'
import { StatusBadge } from '../ui/StatusBadge'
import { ReportPreviewModal, type ReportExportTarget } from '../reports/ReportPreviewModal'
import { useLanguage, useMotionPreference, useSession } from '../../context/contextStore'
import { fetchPreparationPlanApi } from '../../services/apiClient'
import type {
  ApplicationProgressStatus,
  EligibilityEvaluatePayload,
  PreparationActionPriority,
  PreparationPlanResponse,
  VerifiedSchemeSummary,
} from '../../types'

const GUEST_CHECKLIST_STORAGE_KEY = 'janasathi_guest_prep_checklist_v1'
const GUEST_STATUS_STORAGE_KEY = 'janasathi_guest_prep_status_v1'
const GUEST_PROFILE_STORAGE_KEY = 'janasathi_guest_matching_profile_v1'

interface AdaptionPrepWorkspaceProps {
  schemes: VerifiedSchemeSummary[]
  initialSchemeSlug?: string
  onSchemeSelected?: (slug: string) => void
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as T
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function priorityBadgeTone(priority: PreparationActionPriority): 'emerald' | 'navy' | 'outline' {
  if (priority === 'high') return 'emerald'
  if (priority === 'medium') return 'navy'
  return 'outline'
}

export function AdaptionPrepWorkspace({
  schemes,
  initialSchemeSlug,
  onSchemeSelected,
}: AdaptionPrepWorkspaceProps) {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const pw = t.prepWorkspace
  const {
    isAuthenticated,
    userId,
    accessToken,
    savedSchemeSlugs,
    progressRemote,
    updateSchemeProgress,
  } = useSession()

  const defaultSlug = useMemo(() => {
    if (initialSchemeSlug && schemes.some((s) => s.slug === initialSchemeSlug)) {
      return initialSchemeSlug
    }
    const savedMatch = schemes.find((s) => savedSchemeSlugs.includes(s.slug))
    if (savedMatch) return savedMatch.slug
    return schemes[0]?.slug ?? 'ap-post-matric-rtf'
  }, [initialSchemeSlug, schemes, savedSchemeSlugs])

  const [userPickedSlug, setUserPickedSlug] = useState<string | null>(null)
  const selectedSlug = useMemo(() => {
    if (userPickedSlug && schemes.some((s) => s.slug === userPickedSlug)) {
      return userPickedSlug
    }
    return defaultSlug
  }, [userPickedSlug, schemes, defaultSlug])

  const [guestChecklists, setGuestChecklists] = useState<Record<string, Record<string, boolean>>>(() =>
    readJsonStorage<Record<string, Record<string, boolean>>>(GUEST_CHECKLIST_STORAGE_KEY, {}),
  )
  const [guestStatuses, setGuestStatuses] = useState<Record<string, ApplicationProgressStatus>>(() =>
    readJsonStorage<Record<string, ApplicationProgressStatus>>(GUEST_STATUS_STORAGE_KEY, {}),
  )

  const [plan, setPlan] = useState<PreparationPlanResponse | null>(null)
  const [loadingMode, setLoadingMode] = useState<'generate' | 'refresh' | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [lastAiFingerprint, setLastAiFingerprint] = useState<string | null>(null)
  const [lastAiKey, setLastAiKey] = useState<string | null>(null)
  const [reportTarget, setReportTarget] = useState<ReportExportTarget | null>(null)

  const abortRef = useRef<AbortController | null>(null)

  const activeProgressRecord = useMemo(
    () => progressRemote.find((p) => p.scheme_slug === selectedSlug),
    [progressRemote, selectedSlug],
  )

  const activeChecklistMap: Record<string, boolean> = useMemo(() => {
    if (isAuthenticated) {
      return activeProgressRecord?.checklist_state ?? {}
    }
    return guestChecklists[selectedSlug] ?? {}
  }, [isAuthenticated, activeProgressRecord, guestChecklists, selectedSlug])

  const activeStatus: ApplicationProgressStatus = useMemo(() => {
    if (isAuthenticated) {
      return activeProgressRecord?.status ?? 'not_started'
    }
    return guestStatuses[selectedSlug] ?? 'not_started'
  }, [isAuthenticated, activeProgressRecord, guestStatuses, selectedSlug])

  const guestProfileOverride = useMemo(() => {
    if (isAuthenticated) return undefined
    return readJsonStorage<EligibilityEvaluatePayload | undefined>(GUEST_PROFILE_STORAGE_KEY, undefined)
  }, [isAuthenticated])

  const currentAiKey = `${selectedSlug}::${language}::${userId ?? 'guest'}`
  const hasAiPlanForCurrent =
    plan?.scheme_slug === selectedSlug &&
    plan?.provider_used === 'adaption' &&
    lastAiKey === currentAiKey

  const requestPlan = useCallback(
    async (
      mode: 'generate' | 'refresh_state',
      slugOverride?: string,
      checklistOverride?: Record<string, boolean>,
    ) => {
      const targetSlug = slugOverride ?? selectedSlug
      if (!targetSlug) return

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoadingMode(mode === 'generate' ? 'generate' : 'refresh')
      setErrorMessage(null)

      const sourceChecklist = checklistOverride ?? activeChecklistMap
      const manualConfirmations = Object.entries(sourceChecklist)
        .filter(([, checked]) => Boolean(checked))
        .map(([code]) => code)

      const response = await fetchPreparationPlanApi(
        {
          scheme_slug: targetSlug,
          language,
          mode,
          manual_confirmations: manualConfirmations,
          profile: guestProfileOverride,
          previous_fingerprint:
            mode === 'refresh_state' && lastAiKey === `${targetSlug}::${language}::${userId ?? 'guest'}`
              ? lastAiFingerprint
              : null,
        },
        accessToken,
        controller.signal,
      )

      if (controller.signal.aborted) return
      setLoadingMode(null)

      if (!response.ok || !response.data) {
        setErrorMessage(
          response.error || 'Unable to compute preparation plan right now. Please retry.',
        )
        return
      }

      const nextPlan = response.data
      setPlan((prev) => {
        // When user merely toggles checklist or refreshes state after a valid Adaption run,
        // update deterministic progress metrics & completion flags cleanly without erasing AI guidance!
        if (
          mode === 'refresh_state' &&
          prev &&
          prev.scheme_slug === nextPlan.scheme_slug &&
          prev.provider_used === 'adaption' &&
          prev.ai_status === 'active'
        ) {
          const updatedActions = prev.priority_actions.map((act) => {
            if (act.linked_document_code) {
              return {
                ...act,
                is_completed: Boolean(nextPlan.checklist_state[act.linked_document_code]),
              }
            }
            const matchingDet = nextPlan.priority_actions.find(
              (d) => d.destination_route === act.destination_route,
            )
            return matchingDet ? { ...act, is_completed: matchingDet.is_completed } : act
          })
          const priorityRank = { high: 0, medium: 1, advisory: 2 } as const
          const unfinished = updatedActions.filter((a) => !a.is_completed)
          const nextBest =
            unfinished.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority])[0] ??
            updatedActions[0] ??
            null

          return {
            ...nextPlan,
            preparation_summary: prev.preparation_summary,
            priority_actions: updatedActions,
            high_priority_next_action: nextBest,
            important_limitations: prev.important_limitations,
            provider_used: prev.provider_used,
            model_used: prev.model_used,
            ai_status: prev.ai_status,
            provider_notice: prev.provider_notice,
            attestation_token: prev.attestation_token,
            context_fingerprint: prev.context_fingerprint,
            material_change_detected: nextPlan.context_fingerprint !== prev.context_fingerprint,
          }
        }
        return nextPlan
      })

      if (mode === 'generate' && nextPlan.provider_used === 'adaption') {
        setLastAiFingerprint(nextPlan.context_fingerprint)
        setLastAiKey(`${targetSlug}::${language}::${userId ?? 'guest'}`)
      } else if (mode === 'generate' && nextPlan.provider_used !== 'adaption') {
        setLastAiFingerprint(null)
        setLastAiKey(null)
      }
    },
    [
      selectedSlug,
      activeChecklistMap,
      language,
      guestProfileOverride,
      lastAiKey,
      userId,
      lastAiFingerprint,
      accessToken,
    ],
  )

  // Load deterministic preparation baseline cleanly whenever target scheme or language switches
  useEffect(() => {
    void requestPlan('refresh_state', selectedSlug)
    return () => abortRef.current?.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSlug, language, userId])

  const handleSelectScheme = (newSlug: string) => {
    setUserPickedSlug(newSlug)
    setLastAiFingerprint(null)
    setLastAiKey(null)
    onSchemeSelected?.(newSlug)
  }

  const handleToggleDocument = async (documentCode: string, checked: boolean) => {
    const schemeRecord = schemes.find((s) => s.slug === selectedSlug)
    const previousPlan = plan
    const updatedMap: Record<string, boolean> = {
      ...activeChecklistMap,
      [documentCode]: checked,
    }
    const nextStatus: ApplicationProgressStatus =
      activeStatus === 'not_started' && checked ? 'preparing_documents' : activeStatus

    setErrorMessage(null)
    setPlan((prev) =>
      prev
        ? {
            ...prev,
            checklist_state: updatedMap,
          }
        : prev,
    )

    if (isAuthenticated) {
      const saveResult = await updateSchemeProgress(selectedSlug, {
        scheme_id: schemeRecord?.id ?? null,
        status: nextStatus,
        checklist_state: updatedMap,
      })
      if (!saveResult.ok) {
        setPlan(previousPlan)
        setErrorMessage(saveResult.error ?? 'Failed to save checklist update to your workspace.')
        return
      }
    } else {
      const nextGuestMap = { ...guestChecklists, [selectedSlug]: updatedMap }
      const nextGuestStatuses = { ...guestStatuses, [selectedSlug]: nextStatus }
      setGuestChecklists(nextGuestMap)
      setGuestStatuses(nextGuestStatuses)
      writeJsonStorage(GUEST_CHECKLIST_STORAGE_KEY, nextGuestMap)
      writeJsonStorage(GUEST_STATUS_STORAGE_KEY, nextGuestStatuses)
    }

    await requestPlan('refresh_state', selectedSlug, updatedMap)
  }

  const handleStatusChange = async (newStatus: ApplicationProgressStatus) => {
    const schemeRecord = schemes.find((s) => s.slug === selectedSlug)
    if (isAuthenticated) {
      await updateSchemeProgress(selectedSlug, {
        scheme_id: schemeRecord?.id ?? null,
        status: newStatus,
        checklist_state: activeChecklistMap,
      })
    } else {
      const nextGuestStatuses = { ...guestStatuses, [selectedSlug]: newStatus }
      setGuestStatuses(nextGuestStatuses)
      writeJsonStorage(GUEST_STATUS_STORAGE_KEY, nextGuestStatuses)
    }

    await requestPlan('refresh_state', selectedSlug, activeChecklistMap)
  }

  const isAdaptionActive = plan?.provider_used === 'adaption' && plan?.ai_status === 'active'
  const showRegenerateNotice = Boolean(plan?.material_change_detected && isAdaptionActive)

  return (
    <section
      aria-label={pw.title}
      className="space-y-6"
      data-testid="adaption-prep-workspace"
    >
      {/* Top Control & Attribution Card */}
      <EditorialCard surface="porcelain" className="min-w-0">
        <div className="space-y-5">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#047857]">
                {pw.eyebrow}
              </span>
              {plan && (
                <StatusBadge tone={isAdaptionActive ? 'emerald-soft' : 'outline'}>
                  {isAdaptionActive ? (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span data-testid="prep-provider-badge">
                    {isAdaptionActive ? pw.adaptionBadge : pw.deterministicBadge}
                  </span>
                </StatusBadge>
              )}
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1528] sm:text-3xl">
              {pw.title}
            </h2>
            <p className="max-w-3xl text-sm leading-relaxed text-[#0B1528]/72">
              {pw.subtitle}
            </p>
          </div>

          <div className="flex min-w-0 flex-col gap-3 border-t border-[#0B1528]/10 pt-4 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0 flex-1 md:max-w-md">
              <label
                htmlFor="prep-scheme-selector"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#0B1528]/65"
              >
                {pw.schemeSelectLabel}
              </label>
              <select
                id="prep-scheme-selector"
                value={selectedSlug}
                onChange={(e) => handleSelectScheme(e.target.value)}
                className="w-full rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#0B1528] focus:border-[#047857] focus:outline-none"
              >
                {schemes.map((scheme) => (
                  <option key={scheme.slug} value={scheme.slug}>
                    {savedSchemeSlugs.includes(scheme.slug) ? '★ ' : ''}
                    {scheme.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 md:shrink-0">
              <MagneticButton
                type="button"
                variant="primary"
                disabled={loadingMode !== null}
                onClick={() => void requestPlan('generate')}
                className="whitespace-nowrap px-4 py-2.5 text-xs sm:text-sm"
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {loadingMode === 'generate'
                    ? pw.generatingPlan
                    : hasAiPlanForCurrent
                      ? pw.regeneratePlanBtn
                      : pw.generatePlanBtn}
                </span>
              </MagneticButton>

              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => void requestPlan('refresh_state')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#047857] ${loadingMode === 'refresh' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{pw.refreshStateBtn}</span>
              </button>

              <button
                type="button"
                data-testid="prep-export-pdf-btn"
                disabled={!plan}
                onClick={() => {
                  const selectedMeta = schemes.find((s) => s.slug === selectedSlug)
                  const checks = Object.entries(activeChecklistMap)
                    .filter(([, checked]) => Boolean(checked))
                    .map(([code]) => code)
                  setReportTarget({
                    kind: 'scholarship',
                    schemeSlug: selectedSlug,
                    schemeTitle: plan?.scheme_title || selectedMeta?.title || selectedSlug,
                    adaptionPlan: plan,
                    profileOverride: guestProfileOverride,
                    manualConfirmations: checks,
                  })
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#047857] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#047857] hover:text-[#F8FAFC] disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.reportExport.triggerSingleBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Material Change Adaptive Banner */}
        {showRegenerateNotice && (
          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#047857]/35 bg-[#047857]/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              <p className="text-xs font-medium leading-relaxed text-[#0B1528] sm:text-sm">
                {pw.materialChangeBanner}
              </p>
            </div>
            <button
              type="button"
              disabled={loadingMode !== null}
              onClick={() => void requestPlan('generate')}
              className="shrink-0 rounded-lg bg-[#047857] px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46] cursor-pointer"
            >
              {pw.regeneratePlanBtn}
            </button>
          </div>
        )}

        {/* Honest AI Provider Notice or Request Error */}
        {errorMessage && (
          <div className="mt-4">
            <PhaseNotice tone="warning" title="Preparation Agent Unavailable">
              {errorMessage}
            </PhaseNotice>
          </div>
        )}
        {plan?.provider_notice && !errorMessage && (
          <div className="mt-4">
            <PhaseNotice tone="warning" title="Adaption AI Provider Status">
              {plan.provider_notice}
            </PhaseNotice>
          </div>
        )}
      </EditorialCard>

      {/* Main Content */}
      {plan && (
        <div className="space-y-6">
          {/* Signature Experience IV — Connected Adaption Action Architecture Canvas */}
          {(() => {
            const eligDone = plan.eligibility_verdict === 'potentially_eligible'
            const docsDone = plan.readiness_percentage === 100
            const portalDone =
              plan.application_status === 'ready_to_apply' ||
              plan.application_status === 'submitted_externally'
            const statusText =
              plan.application_status === 'submitted_externally'
                ? pw.stageCompleted
                : plan.application_status === 'ready_to_apply'
                  ? pw.stageApplied
                  : plan.application_status === 'preparing_documents'
                    ? pw.stagePreparing
                    : pw.stageNotStarted
            const completedStages = [eligDone, docsDone, portalDone].filter(Boolean).length
            const connectorPct = Math.round(
              (eligDone ? 35 : 15) + plan.readiness_percentage * 0.45 + (portalDone ? 20 : 0),
            )
            const ringRadius = 20
            const ringCirc = 2 * Math.PI * ringRadius
            const ringOffset = ringCirc * (1 - Math.min(100, Math.max(0, plan.readiness_percentage)) / 100)
            const blockersCount = plan.unmet_rules.length + plan.missing_rules.length

            return (
              <div
                data-testid="intelligence-pathway-strip"
                className="rounded-2xl border border-[#0B1528]/14 bg-[#F8FAFC] p-4 shadow-xs sm:p-5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
                      Adaption Action Architecture · {completedStages}/3 Milestones Clear
                    </span>
                    <StatusBadge tone={isAdaptionActive ? 'emerald' : 'outline'}>
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {isAdaptionActive
                          ? `Adaption AI · ${plan.model_used || 'qwen3.5-397b'}`
                          : 'Deterministic Checklist (Non-AI)'}
                      </span>
                    </StatusBadge>
                  </div>
                  <span className="text-xs font-semibold text-[#0B1528]/70 tabular-nums">
                    Readiness: {plan.readiness_percentage}% ({plan.mandatory_documents_completed}/
                    {plan.mandatory_documents_total} mandatory docs)
                  </span>
                </div>

                {/* Smooth Animated Track connecting architecture milestones */}
                <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-[#0B1528]/10">
                  <motion.div
                    className="h-full rounded-full bg-[#047857]"
                    initial={false}
                    animate={{ width: `${Math.min(100, Math.max(8, connectorPct))}%` }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: 'easeOut' }}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {/* Node 1: Eligibility & Missing Inputs */}
                  <div
                    className={`rounded-xl border p-3.5 ${
                      eligDone
                        ? 'border-[#047857]/35 bg-[#047857]/[0.05]'
                        : 'border-[#0B1528]/14 bg-[#F8FAFC]'
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                      01 · Rules &amp; Dependencies
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#0B1528]">
                      {plan.eligibility_verdict_label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#0B1528]/70 tabular-nums">
                      {plan.satisfied_count}✓ · {plan.not_satisfied_count}✕ ·{' '}
                      {plan.missing_info_count}?{' '}
                      {blockersCount > 0 ? `(${blockersCount} blocker${blockersCount === 1 ? '' : 's'})` : ''}
                    </p>
                  </div>

                  {/* Node 2: Highest Priority Action Dependency */}
                  <div className="rounded-xl border border-[#0B1528] bg-[#0B1528] p-3.5 text-[#F8FAFC]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                      02 · Priority Next Action
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs font-bold text-[#F8FAFC]">
                      {plan.high_priority_next_action?.title ?? 'Review document checklist'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#F8FAFC]/70">
                      {plan.priority_actions.length} ordered action step
                      {plan.priority_actions.length === 1 ? '' : 's'}
                    </p>
                  </div>

                  {/* Node 3: Selective Animated Document Readiness Gauge */}
                  <div
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      docsDone
                        ? 'border-[#047857]/40 bg-[#047857]/[0.07]'
                        : 'border-[#0B1528]/14 bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                        03 · Document Readiness
                      </p>
                      <p className="mt-1 text-xs font-bold text-[#0B1528] tabular-nums">
                        {plan.readiness_percentage}% Complete
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#0B1528]/70 tabular-nums">
                        {plan.mandatory_documents_completed}/{plan.mandatory_documents_total}{' '}
                        mandatory confirmed
                      </p>
                    </div>
                    <svg width="50" height="50" viewBox="0 0 50 50" className="shrink-0" aria-hidden="true">
                      <circle
                        cx="25"
                        cy="25"
                        r={ringRadius}
                        stroke="rgba(11,21,40,0.12)"
                        strokeWidth="4.5"
                        fill="none"
                      />
                      <motion.circle
                        cx="25"
                        cy="25"
                        r={ringRadius}
                        stroke="#047857"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        fill="none"
                        transform="rotate(-90 25 25)"
                        strokeDasharray={ringCirc}
                        initial={false}
                        animate={{ strokeDashoffset: ringOffset }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.4, ease: 'easeOut' }}
                      />
                    </svg>
                  </div>

                  {/* Node 4: Official Portal Destination */}
                  <div
                    className={`rounded-xl border p-3.5 ${
                      portalDone
                        ? 'border-[#047857]/35 bg-[#047857]/[0.05]'
                        : 'border-[#0B1528]/14 bg-[#F8FAFC]'
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                      04 · Portal Destination
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#0B1528]">
                      {statusText}
                    </p>
                    {plan.application_links[0] ? (
                      <a
                        href={plan.application_links[0]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857] hover:underline"
                      >
                        <span>Open Official Portal</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <p className="mt-0.5 text-[11px] text-[#0B1528]/70">
                        Submit directly on verified portal
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )
          })()}

          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left Column: Next Action, Eligibility Snapshot, Strategy & Actions */}
          <div className="min-w-0 space-y-6">
            {/* High-Priority Next Action Card (Midnight Navy) */}
            {plan.high_priority_next_action && (
              <EditorialCard surface="navy" className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6EE7B7]">
                    {pw.nextActionHeading}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {plan.eligibility_verdict === 'potentially_eligible' ? (
                      <StatusBadge tone="emerald">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{plan.eligibility_verdict_label}</span>
                      </StatusBadge>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border border-[#F8FAFC] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold tracking-wide ${
                          plan.eligibility_verdict === 'not_eligible'
                            ? 'text-[#991B1B]'
                            : 'text-[#92400E]'
                        }`}
                      >
                        {plan.eligibility_verdict === 'needs_more_info' ? (
                          <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{plan.eligibility_verdict_label}</span>
                      </span>
                    )}
                    <span className="text-xs font-medium text-[#F8FAFC]/75">
                      {plan.satisfied_count}✓ · {plan.not_satisfied_count}✕ · {plan.missing_info_count}?
                    </span>
                  </div>
                </div>

                <h3 className="mt-3 font-display text-xl font-bold text-[#F8FAFC] sm:text-2xl">
                  {plan.high_priority_next_action.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#F8FAFC]/82">
                  {plan.high_priority_next_action.explanation}
                </p>

                <div className="mt-4 flex flex-col gap-3 border-t border-[#F8FAFC]/15 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#F8FAFC]/72">
                    <strong className="font-semibold text-[#F8FAFC]">
                      {pw.completionPrefix}:
                    </strong>{' '}
                    {plan.high_priority_next_action.completion_criteria}
                  </p>
                  <Link
                    to={plan.high_priority_next_action.destination_route}
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#047857] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46]"
                  >
                    <span>{plan.high_priority_next_action.destination_label}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </EditorialCard>
            )}

            {/* Preparation Summary + Unmet/Missing Guardrails */}
            <EditorialCard surface="porcelain" className="min-w-0 space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
                    {pw.summaryHeading}
                  </span>
                  <span className="text-xs font-medium text-[#0B1528]/65">
                    {plan.scheme_title}
                  </span>
                </div>
                <p
                  data-testid="prep-summary-text"
                  className="mt-2.5 text-sm leading-relaxed text-[#0B1528]/88 sm:text-base"
                >
                  {plan.preparation_summary}
                </p>
                {plan.benefits_summary && (
                  <p className="mt-2.5 text-xs font-semibold text-[#047857]">
                    Verified Benefit: {plan.benefits_summary}
                  </p>
                )}
              </div>

              {(plan.unmet_rules.length > 0 || plan.missing_rules.length > 0) && (
                <div className="rounded-xl border border-[#B45309]/25 bg-[#B45309]/[0.05] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#92400E]">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{pw.missingRulesHeading}</span>
                    </h4>
                    <Link
                      to="/eligibility"
                      className="text-xs font-semibold text-[#047857] hover:underline"
                    >
                      Fix at Eligibility →
                    </Link>
                  </div>
                  <ul className="mt-2.5 space-y-1 text-xs text-[#0B1528]/85">
                    {plan.unmet_rules.map((r) => (
                      <li key={`unmet-${r}`} className="flex items-start gap-2">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#991B1B]" aria-hidden="true" />
                        <span>{r}</span>
                      </li>
                    ))}
                    {plan.missing_rules.map((r) => (
                      <li key={`missing-${r}`} className="flex items-start gap-2">
                        <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#92400E]" aria-hidden="true" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Dependency-Ordered Priority Actions */}
              <div className="space-y-3 border-t border-[#0B1528]/10 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[#0B1528]">
                    {pw.actionsHeading}
                  </h3>
                  <span className="text-xs font-semibold text-[#0B1528]/60">
                    {plan.priority_actions.filter((a) => a.is_completed).length}/
                    {plan.priority_actions.length} {pw.completedTag}
                  </span>
                </div>

                <div className="space-y-3">
                  {plan.priority_actions.map((action, index) => (
                    <details
                      key={action.action_id}
                      open={index === 0 || action.priority === 'high'}
                      className={`group rounded-xl border p-4 transition-colors ${
                        action.is_completed
                          ? 'border-[#047857]/30 bg-[#047857]/[0.04]'
                          : 'border-[#0B1528]/12 bg-[#F8FAFC]'
                      }`}
                    >
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          {action.is_completed ? (
                            <CheckCircle2
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]"
                              aria-hidden="true"
                            />
                          ) : (
                            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0B1528] text-[11px] font-bold text-[#F8FAFC]">
                              {index + 1}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-bold ${
                                  action.is_completed
                                    ? 'text-[#0B1528]/60 line-through'
                                    : 'text-[#0B1528]'
                                }`}
                              >
                                {action.title}
                              </span>
                              <StatusBadge tone={priorityBadgeTone(action.priority)}>
                                {action.priority === 'high'
                                  ? pw.priorityHigh
                                  : action.priority === 'medium'
                                    ? pw.priorityMedium
                                    : pw.priorityAdvisory}
                              </StatusBadge>
                              {action.linked_document_code && (
                                <span className="rounded bg-[#0B1528]/[0.06] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0B1528]/75">
                                  {action.linked_document_code}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-[#047857] transition-transform group-open:rotate-180" />
                      </summary>

                      <div className="mt-3 space-y-3 border-t border-[#0B1528]/10 pl-8 pt-3 text-xs">
                        <p className="leading-relaxed text-[#0B1528]/82">{action.explanation}</p>
                        <p className="text-[#0B1528]/72">
                          <strong className="font-semibold text-[#0B1528]">
                            {pw.completionPrefix}:
                          </strong>{' '}
                          {action.completion_criteria}
                        </p>
                        {action.dependencies.length > 0 && (
                          <p className="text-[#0B1528]/65">
                            <strong className="font-semibold text-[#0B1528]">
                              {pw.dependencyPrefix}:
                            </strong>{' '}
                            {action.dependencies.join(', ')}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <StatusBadge tone={action.is_completed ? 'emerald-soft' : 'outline'}>
                            {action.is_completed ? pw.completedTag : pw.pendingTag}
                          </StatusBadge>
                          <Link
                            to={action.destination_route}
                            className="inline-flex items-center gap-1.5 font-semibold text-[#047857] hover:underline"
                          >
                            <span>{action.destination_label}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            </EditorialCard>
          </div>

          {/* Right Column: Interactive Document Checklist & Official Sources */}
          <div className="min-w-0 space-y-6">
            {/* Interactive Checklist & Application Stage */}
            <EditorialCard surface="porcelain" className="min-w-0 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-[#0B1528]">
                    {pw.checklistHeading}
                  </h3>
                </div>
                <span
                  data-testid="prep-readiness-percent"
                  className="font-display text-xl font-bold text-[#047857] tabular-nums"
                >
                  {plan.readiness_percentage}%
                </span>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs text-[#0B1528]/70">
                  <span>
                    {plan.mandatory_documents_completed}/{plan.mandatory_documents_total}{' '}
                    {pw.readinessLabel}
                  </span>
                  <span>
                    {plan.documents_completed}/{plan.documents_total} Total
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B1528]/10">
                  <div
                    className="h-full rounded-full bg-[#047857] transition-all duration-300"
                    style={{ width: `${plan.readiness_percentage}%` }}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="prep-application-stage"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#0B1528]/65"
                >
                  {pw.applicationStageLabel}
                </label>
                <select
                  id="prep-application-stage"
                  value={activeStatus}
                  onChange={(e) =>
                    void handleStatusChange(e.target.value as ApplicationProgressStatus)
                  }
                  className="w-full rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1528] focus:border-[#047857] focus:outline-none"
                >
                  <option value="not_started">{pw.stageNotStarted}</option>
                  <option value="preparing_documents">{pw.stagePreparing}</option>
                  <option value="ready_to_apply">{pw.stageApplied}</option>
                  <option value="submitted_externally">{pw.stageCompleted}</option>
                </select>
              </div>

              <ul className="space-y-2.5 border-t border-[#0B1528]/10 pt-4">
                {plan.required_documents.map((doc) => {
                  const checked = Boolean(plan.checklist_state[doc.document_code])
                  return (
                    <li
                      key={doc.document_code}
                      className={`rounded-xl border p-3.5 transition-colors ${
                        checked
                          ? 'border-[#047857]/35 bg-[#047857]/[0.05]'
                          : 'border-[#0B1528]/12 bg-[#F8FAFC]'
                      }`}
                    >
                      <label className="flex cursor-pointer items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          data-testid={`prep-doc-${doc.document_code}`}
                          onChange={(e) =>
                            void handleToggleDocument(doc.document_code, e.target.checked)
                          }
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[#047857]"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span
                              className={`text-xs font-bold sm:text-sm ${
                                checked ? 'text-[#0B1528]/60 line-through' : 'text-[#0B1528]'
                              }`}
                            >
                              {doc.document_name}
                            </span>
                            <StatusBadge tone={doc.is_mandatory ? 'emerald-soft' : 'dashed'}>
                              {doc.is_mandatory ? pw.mandatoryTag : pw.conditionalTag}
                            </StatusBadge>
                          </div>
                          {doc.issuing_authority && (
                            <p className="text-[11px] text-[#0B1528]/65">
                              {doc.issuing_authority}
                            </p>
                          )}
                          {doc.notes && (
                            <p className="text-[11px] leading-relaxed text-[#0B1528]/72">
                              {doc.notes}
                            </p>
                          )}
                          {doc.requires_manual_confirmation_only && (
                            <p className="flex items-center gap-1 pt-0.5 text-[11px] font-medium text-[#047857]">
                              <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>{pw.manualOnlyTag}</span>
                            </p>
                          )}
                        </div>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </EditorialCard>

            {/* Official Sources & Honest Limitations */}
            <EditorialCard surface="muted" className="min-w-0 space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#0B1528]">
                  {pw.officialSourcesHeading}
                </h3>
                <p
                  className={`mt-1.5 text-xs font-medium ${
                    plan.deadline_verified ? 'text-[#047857]' : 'text-[#92400E]'
                  }`}
                >
                  Deadline Status: {plan.application_deadline}
                </p>

                <div className="mt-3 flex flex-col gap-2">
                  {plan.application_links.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between gap-2 rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857]"
                    >
                      <span className="truncate">{url}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#0B1528]/10 pt-3.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B1528]/70">
                  {pw.limitationsHeading}
                </h4>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#0B1528]/72">
                  {plan.important_limitations.map((lim) => (
                    <li key={lim} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B1528]/45" />
                      <span>{lim}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </EditorialCard>
          </div>
        </div>
        </div>
      )}

      <ReportPreviewModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </section>
  )
}
