import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  Cpu,
  ExternalLink,
  FileCheck2,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { EngravedCornerFlourish, EngravedIrisSpecimen } from '../components/brand/EngravedIrisArtwork'
import { IrisLogo } from '../components/brand/IrisLogo'
import { FormattedProse } from '../components/ui/FormattedProse'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import {
  fetchAssistantStatus,
  fetchVerifiedSchemeDetail,
  fetchVerifiedSchemes,
  sendAssistantMessage,
} from '../services/apiClient'
import { getCachedPublicSchemeDetail, setCachedPublicSchemeDetail } from '../services/publicSchemeCache'
import type {
  AssistantChatResponse,
  AssistantCitation,
  AssistantHistoryTurn,
  AssistantStatusResponse,
  EligibilitySummarySchemeContext,
  SupportedLanguage,
  VerifiedSchemeDetail,
  VerifiedSchemeSummary,
} from '../types'

interface ConversationEntry {
  id: string
  role: 'citizen' | 'assistant'
  content: string
  language: SupportedLanguage
  timestamp: string
  engine?: AssistantChatResponse['engine']
  modelUsed?: string | null
  adaptionBrief?: string | null
  adaptionStatus?: AssistantChatResponse['adaption_status']
  providerNotice?: string | null
  groundedInVerifiedData?: boolean
  citations?: AssistantCitation[]
  actionSteps?: string[]
  disclaimer?: string
  disambiguationPicker?: boolean
  originalDocPrompt?: string
  verifiedSchemeDetail?: VerifiedSchemeDetail
}

const DOC_QUERY_PATTERN =
  /(\bdocument[s]?\b|\bdoc[s]?\b|\bcertificate[s]?\b|\bchecklist\b|\bpapers\b|పత్రాలు|సర్టిఫికెట్|డాక్యుమెంట్|दस्तावेज़|दस्तावेज|कागजात|प्रमाणपत्र)/i

const COMPARE_OR_ELIG_PATTERN =
  /(\bcompare\b|\bdifference\b|\bversus\b|\bvs\.?\b|\ball schemes\b|\bacross schemes\b|\beligib|\bwhy did i\b|\bexplain\b)/i

const GENERIC_SCHEME_TOKENS = new Set([
  'the', 'for', 'and', 'with', 'from', 'scheme', 'schemes', 'scholarship', 'scholarships',
  'central', 'andhra', 'pradesh', 'india', 'national', 'student', 'students', 'post',
  'matric', 'pre', 'class', 'degree', 'technical', 'higher', 'education', 'merit', 'means',
  'state', 'government', 'yojana', 'under', 'this', 'that', 'need', 'needed', 'required',
  'what', 'which', 'docs', 'doc', 'documents', 'document', 'certificate', 'certificates',
  'checklist', 'papers', 'girl', 'girls',
])

function isDocumentChecklistQuestion(text: string): boolean {
  return DOC_QUERY_PATTERN.test(text) && !COMPARE_OR_ELIG_PATTERN.test(text)
}

function matchNamedSchemeInPrompt(
  prompt: string,
  schemes: VerifiedSchemeSummary[],
): VerifiedSchemeSummary | null {
  if (!schemes.length) return null
  const lower = prompt.toLowerCase()
  const bySlug = schemes.find((s) => lower.includes(s.slug.toLowerCase()))
  if (bySlug) return bySlug
  const byTitle = schemes.find((s) => lower.includes(s.title.toLowerCase()))
  if (byTitle) return byTitle

  const promptTokens = new Set(
    (lower.match(/[a-z0-9]{3,}/g) ?? []).filter((tok) => !GENERIC_SCHEME_TOKENS.has(tok)),
  )
  if (promptTokens.size === 0) return null

  const matches = schemes.filter((s) => {
    const titleTokens = (`${s.slug.replace(/-/g, ' ')} ${s.title}`.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])
      .filter((tok) => !GENERIC_SCHEME_TOKENS.has(tok))
    return titleTokens.some((tok) => promptTokens.has(tok))
  })
  return matches.length === 1 ? matches[0] : null
}

const LANGUAGE_TABS: readonly { code: SupportedLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'hi', label: 'हिन्दी' },
]

function RestrainedIrisPulse({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <span
      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center ${
        reducedMotion ? '' : 'animate-pulse'
      }`}
      aria-hidden="true"
    >
      <IrisLogo size={24} variant="porcelain" />
    </span>
  )
}

export function AssistantPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const focusedSlug = searchParams.get('scheme')
  const { language, setLanguage, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const {
    isAuthenticated,
    accessToken,
    latestEvaluation,
    journeyMilestones,
    savedSchemeSlugs,
  } = useSession()

  const [conversation, setConversation] = useState<ConversationEntry[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [lastFailedPrompt, setLastFailedPrompt] = useState('')
  const [statusInfo, setStatusInfo] = useState<AssistantStatusResponse | null>(null)
  const [verifiedSchemes, setVerifiedSchemes] = useState<VerifiedSchemeSummary[]>([])
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [includeEligibilitySummary, setIncludeEligibilitySummary] = useState(
    Boolean(latestEvaluation && latestEvaluation.results.length > 0),
  )
  const [includeAdaptionBrief, setIncludeAdaptionBrief] = useState(true)
  const [pickerSearch, setPickerSearch] = useState('')
  const streamRef = useRef<HTMLDivElement | null>(null)
  const latestAssistantRef = useRef<HTMLDivElement | null>(null)
  const loaderRef = useRef<HTMLDivElement | null>(null)
  const userScrolledUpRef = useRef(false)
  const activeRequestRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      fetchAssistantStatus(controller.signal),
      fetchVerifiedSchemes({}, controller.signal),
    ]).then(([statusRes, schemesRes]) => {
      if (controller.signal.aborted) return
      if (statusRes.ok && statusRes.data) setStatusInfo(statusRes.data)
      if (schemesRes.ok && schemesRes.data) setVerifiedSchemes(schemesRes.data.items)
    })
    return () => {
      controller.abort()
      activeRequestRef.current?.abort()
    }
  }, [])

  const verifiedFocusedScheme = useMemo(
    () => (focusedSlug ? verifiedSchemes.find((s) => s.slug === focusedSlug) ?? null : null),
    [focusedSlug, verifiedSchemes],
  )

  const focusedEvalSummary = useMemo(() => {
    if (!latestEvaluation?.results.length) return null
    if (focusedSlug) {
      return latestEvaluation.results.find((r) => r.slug === focusedSlug) ?? null
    }
    return latestEvaluation.results[0] ?? null
  }, [focusedSlug, latestEvaluation])

  const anonymizedEligibilitySummary: EligibilitySummarySchemeContext[] | undefined = useMemo(() => {
    if (!includeEligibilitySummary || !latestEvaluation?.results.length) {
      return undefined
    }
    return latestEvaluation.results.slice(0, 9).map((sch) => ({
      slug: sch.slug,
      title: sch.title,
      verdict: sch.verdict,
      satisfied_count: sch.satisfied_count,
      not_satisfied_count: sch.not_satisfied_count,
      missing_info_count: sch.missing_info_count,
      unmet_rules: sch.criteria
        .filter((c) => c.status === 'not_satisfied')
        .map((c) => `${c.rule_label}: ${c.explanation.slice(0, 120)}`)
        .slice(0, 8),
      missing_rules: sch.criteria
        .filter((c) => c.status === 'additional_information_required')
        .map((c) => c.rule_label)
        .slice(0, 8),
    }))
  }, [includeEligibilitySummary, latestEvaluation])

  const loadVerifiedDocsEntry = async (
    schemeSlug: string,
    userPromptText?: string,
  ): Promise<boolean> => {
    setApiError('')
    const cached = getCachedPublicSchemeDetail(schemeSlug)
    let detail = cached
    if (!detail) {
      setIsLoading(true)
      const detailRes = await fetchVerifiedSchemeDetail(schemeSlug)
      if (!detailRes.ok || !detailRes.data) {
        setIsLoading(false)
        setApiError(
          detailRes.error ?? 'Unable to load verified document checklist for this scholarship.',
        )
        return false
      }
      detail = detailRes.data
      setCachedPublicSchemeDetail(schemeSlug, detail)
    }
    setConversation((prev) => [
      ...prev,
      {
        id: `a-docs-${Date.now()}`,
        role: 'assistant',
        content: `Official document checklist for **${detail.title}** (${detail.ministry_name}). Review mandatory certificates first before optional/conditional items.`,
        language,
        timestamp: new Date().toLocaleTimeString(),
        groundedInVerifiedData: true,
        verifiedSchemeDetail: detail,
        originalDocPrompt: userPromptText,
        citations: [
          {
            slug: detail.slug,
            title: detail.title,
            official_source_name: detail.official_source?.name ?? 'Official Scheme Portal',
            official_page_url: detail.official_page_url,
            application_deadline: detail.application_deadline || 'Check official portal',
          },
        ],
      },
    ])
    setIsLoading(false)
    return true
  }

  const submitPrompt = async (
    promptText: string,
    options?: { forceAi?: boolean; overrideSchemeSlug?: string },
  ) => {
    const trimmed = promptText.trim()
    if (!trimmed || isLoading) return

    userScrolledUpRef.current = false
    const userMsg: ConversationEntry = {
      id: `u-${Date.now()}`,
      role: 'citizen',
      content: trimmed,
      language,
      timestamp: new Date().toLocaleTimeString(),
    }

    // Intercept vague or verified document checklist questions BEFORE calling any LLM provider.
    if (!options?.forceAi && isDocumentChecklistQuestion(trimmed)) {
      const namedScheme = matchNamedSchemeInPrompt(trimmed, verifiedSchemes)
      const resolvedSlug =
        options?.overrideSchemeSlug || namedScheme?.slug || verifiedFocusedScheme?.slug || null

      setConversation((prev) => [...prev, userMsg])
      setInput('')
      setApiError('')
      setLastFailedPrompt('')

      if (!resolvedSlug) {
        setPickerSearch('')
        setConversation((prev) => [
          ...prev,
          {
            id: `a-pick-${Date.now()}`,
            role: 'assistant',
            content: `${t.assistantPage.whichScholarshipTitle} ${t.assistantPage.whichScholarshipHint}`,
            language,
            timestamp: new Date().toLocaleTimeString(),
            groundedInVerifiedData: true,
            disambiguationPicker: true,
            originalDocPrompt: trimmed,
          },
        ])
        return
      }

      const loaded = await loadVerifiedDocsEntry(resolvedSlug, trimmed)
      if (loaded) return
      // Fall through to standard assistant only if scheme detail lookup failed
      setConversation((prev) => prev.filter((item) => item.id !== userMsg.id))
    }

    const targetSlugs = options?.overrideSchemeSlug
      ? [options.overrideSchemeSlug]
      : verifiedFocusedScheme
        ? [verifiedFocusedScheme.slug]
        : []

    const recentHistory: AssistantHistoryTurn[] = conversation.slice(-6).map((item) => ({
      role: item.role,
      content: item.content.slice(0, 1000),
    }))

    setConversation((prev) => [...prev, userMsg])
    setInput('')
    setApiError('')
    setLastFailedPrompt('')
    setIsLoading(true)

    activeRequestRef.current?.abort()
    const requestController = new AbortController()
    activeRequestRef.current = requestController

    const envelope = await sendAssistantMessage(
      {
        message: trimmed,
        language,
        history: recentHistory,
        scheme_slugs: targetSlugs,
        include_adaption_brief: includeAdaptionBrief,
        eligibility_summary: anonymizedEligibilitySummary,
      },
      isAuthenticated && accessToken ? accessToken : undefined,
      requestController.signal,
    )

    if (requestController.signal.aborted) return

    if (!envelope.ok || !envelope.data) {
      setApiError(
        envelope.error ??
          'Unable to reach FastAPI Assistant endpoint. Verify backend server connectivity.',
      )
      setLastFailedPrompt(trimmed)
      setIsLoading(false)
      return
    }

    const payload = envelope.data
    setConversation((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: payload.reply,
        language: payload.language,
        timestamp: new Date().toLocaleTimeString(),
        engine: payload.engine,
        modelUsed: payload.model_used,
        adaptionBrief: payload.adaption_brief,
        adaptionStatus: payload.adaption_status,
        providerNotice: payload.provider_notice,
        groundedInVerifiedData: payload.grounded_in_verified_data,
        citations: payload.citations,
        actionSteps: payload.action_steps,
        disclaimer: payload.disclaimer,
      },
    ])
    setIsLoading(false)
  }

  const handleSelectPickerScheme = (scheme: VerifiedSchemeSummary, originalPrompt?: string) => {
    setSearchParams({ scheme: scheme.slug }, { replace: true })
    setConversation((prev) => [
      ...prev,
      {
        id: `u-pick-${Date.now()}`,
        role: 'citizen',
        content: scheme.title,
        language,
        timestamp: new Date().toLocaleTimeString(),
      },
    ])
    userScrolledUpRef.current = false
    void loadVerifiedDocsEntry(scheme.slug, originalPrompt)
  }

  const handleSend = (e: FormEvent) => {
    e.preventDefault()
    void submitPrompt(input)
  }

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void submitPrompt(input)
    }
  }

  const handleStreamScroll = () => {
    const el = streamRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    userScrolledUpRef.current = distanceFromBottom > 120
  }

  useEffect(() => {
    if (conversation.length === 0 || userScrolledUpRef.current) return
    const lastMsg = conversation[conversation.length - 1]
    const behavior = prefersReducedMotion ? 'auto' : 'smooth'
    requestAnimationFrame(() => {
      if (isLoading) {
        loaderRef.current?.scrollIntoView({ behavior, block: 'nearest' })
      } else if (lastMsg?.role === 'assistant') {
        latestAssistantRef.current?.scrollIntoView({ behavior, block: 'start' })
      }
    })
  }, [conversation, isLoading, prefersReducedMotion])

  const renderedThread: ConversationEntry[] = [
    {
      id: 'welcome-entry',
      role: 'assistant',
      content: t.assistantPage.welcomeMessage,
      language,
      timestamp: 'Verified Registry RAG',
      groundedInVerifiedData: true,
    },
    ...conversation,
  ]

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full flex-col overflow-hidden bg-[#F8FAFC] text-[#0B1528] lg:h-screen">
      {/* Compact Workspace Top Bar matching Concept Board 01 Bottom-Right */}
      <header className="shrink-0 border-b border-[#0B1528]/10 bg-[#F8FAFC] px-4 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-bold text-[#0B1528] sm:text-2xl">
                {t.assistantPage.eyebrow}
              </h1>
              {verifiedFocusedScheme && (
                <StatusBadge tone="navy">{verifiedFocusedScheme.title}</StatusBadge>
              )}
            </div>
            <p className="truncate text-xs text-[#0B1528]/65">{t.assistantPage.subtitle}</p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5 shrink-0">
            {verifiedSchemes.length > 0 && (
              <select
                aria-label="Focused scholarship"
                data-testid="assistant-scheme-select"
                value={focusedSlug ?? ''}
                onChange={(e) => {
                  const next = e.target.value
                  if (next) {
                    setSearchParams({ scheme: next }, { replace: true })
                  } else {
                    setSearchParams({}, { replace: true })
                  }
                }}
                className="h-8 w-full truncate rounded-xl border border-[#0B1528]/16 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0B1528] focus:border-[#047857] focus:outline-none sm:w-auto sm:max-w-[230px]"
              >
                <option value="">All verified scholarships</option>
                {verifiedSchemes.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.title}
                  </option>
                ))}
              </select>
            )}
            {/* Inline Language Switcher matching Concept Board 01 */}
            <div
              role="group"
              aria-label="Assistant response language"
              className="inline-flex rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] p-0.5"
            >
              {LANGUAGE_TABS.map((tab) => (
                <button
                  key={tab.code}
                  type="button"
                  onClick={() => setLanguage(tab.code)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    language === tab.code
                      ? 'bg-[#047857] text-[#F8FAFC]'
                      : 'text-[#0B1528]/70 hover:text-[#0B1528]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDetailsOpen((prev) => !prev)}
              aria-expanded={detailsOpen}
              className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                detailsOpen
                  ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                  : 'border-[#0B1528]/16 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Options</span>
            </button>

            <button
              type="button"
              onClick={() => {
                activeRequestRef.current?.abort()
                setConversation([])
                setApiError('')
                setLastFailedPrompt('')
                setIsLoading(false)
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#0B1528]/16 px-3 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.assistantPage.clearChat}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Technical Provider & Privacy Controls (Kept Out of Main Thread) */}
        {detailsOpen && (
          <div className="mx-auto mt-3 max-w-[1380px] rounded-2xl border border-[#0B1528]/12 bg-[#0B1528] p-4 text-xs text-[#F8FAFC] shadow-lg">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2 border-b border-[#F8FAFC]/12 pb-3 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
                <p className="font-semibold text-[#F8FAFC]/70">Live AI Configuration</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#F8FAFC]/80">
                    <Cpu className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                    Primary LLM
                  </span>
                  <span className="font-semibold">
                    {statusInfo?.gemini_configured ? statusInfo.gemini_model : 'Offline'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#F8FAFC]/80">
                    <Sparkles className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                    Adaption AI
                  </span>
                  <span className="font-semibold">
                    {statusInfo?.adaption_configured ? statusInfo.adaption_model : 'Unavailable'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#F8FAFC]/80">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                    Privacy
                  </span>
                  <span className="font-semibold">
                    {isAuthenticated ? 'RLS + Redacted' : 'Guest + PII Redacted'}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 sm:col-span-1 lg:col-span-2">
                <p className="font-semibold text-[#F8FAFC]/70">Session Grounding Controls</p>
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={includeEligibilitySummary}
                    disabled={!latestEvaluation || latestEvaluation.results.length === 0}
                    onChange={(e) => setIncludeEligibilitySummary(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#047857]"
                  />
                  <span>
                    <span className="font-medium text-[#F8FAFC]">
                      {t.assistantPage.eligibilityToggleLabel}
                    </span>
                    {(!latestEvaluation || latestEvaluation.results.length === 0) && (
                      <span className="ml-1 text-[#F8FAFC]/60">
                        (Run Eligibility Checker first to enable)
                      </span>
                    )}
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={includeAdaptionBrief}
                    onChange={(e) => setIncludeAdaptionBrief(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#047857]"
                  />
                  <span className="font-medium text-[#F8FAFC]">
                    {t.assistantPage.adaptionToggleLabel}
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Split Workspace: Left Conversation Stream + Right My Journey Companion Rail */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Independently Scrollable Conversation Stream */}
          <div
            ref={streamRef}
            onScroll={handleStreamScroll}
            className="flex-1 overflow-y-auto px-4 py-6 sm:px-8"
          >
            <div className="mx-auto max-w-3xl space-y-5">
              {(() => {
                let latestAssistantEntryId: string | null = null
                for (let i = renderedThread.length - 1; i >= 0; i--) {
                  if (renderedThread[i].role === 'assistant' && renderedThread[i].id !== 'welcome-entry') {
                    latestAssistantEntryId = renderedThread[i].id
                    break
                  }
                }
                return renderedThread.map((msg) => {
                const isCitizen = msg.role === 'citizen'
                const isWelcome = msg.id === 'welcome-entry'
                const isLatestAssistant = !isCitizen && msg.id === latestAssistantEntryId
                return (
                  <motion.div
                    key={msg.id}
                    ref={isLatestAssistant ? latestAssistantRef : undefined}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
                    className={`flex flex-col scroll-mt-4 ${isCitizen ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`rounded-2xl p-5 ${
                        isCitizen
                          ? 'max-w-[88%] rounded-br-sm border border-[#047857]/25 bg-[#047857]/[0.1] text-[#0B1528] sm:max-w-[78%]'
                          : `relative overflow-hidden w-full border border-[#0B1528]/11 bg-[#F8FAFC] text-[#0B1528] shadow-[0_1px_2px_rgba(11,21,40,0.03)]`
                      }`}
                    >
                      {isWelcome && (
                        <EngravedCornerFlourish
                          surface="porcelain"
                          className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 opacity-20"
                        />
                      )}
                      {!isCitizen && (
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-2.5">
                          <div className="flex items-center gap-2.5">
                            <IrisLogo size={26} variant="porcelain" />
                            <div>
                              <p className="font-display text-sm font-bold text-[#0B1528]">
                                {isWelcome ? t.assistantPage.shellTitle : 'JANASATHI AI'}
                              </p>
                              {!isWelcome && msg.modelUsed && (
                                <p className="text-[11px] font-medium text-[#047857]">
                                  {msg.modelUsed}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="text-xs text-[#0B1528]/55">{msg.timestamp}</span>
                        </div>
                      )}

                      {isCitizen ? (
                        <p className="whitespace-pre-wrap text-[15px] font-medium leading-relaxed text-[#0B1528]">
                          {msg.content}
                        </p>
                      ) : (
                        <FormattedProse
                          text={msg.content}
                          className="text-[15px] leading-relaxed text-[#0B1528]/90"
                        />
                      )}

                      {/* Ambiguous Document Question -> Zero-AI Searchable Scholarship Picker */}
                      {!isCitizen && msg.disambiguationPicker && (
                        <div
                          data-testid="assistant-scheme-picker"
                          className="mt-4 space-y-3 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.04] p-4"
                        >
                          <div className="flex items-center gap-2 rounded-lg border border-[#0B1528]/15 bg-[#F8FAFC] px-3 py-2">
                            <Search className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                            <input
                              type="text"
                              value={pickerSearch}
                              onChange={(e) => setPickerSearch(e.target.value)}
                              placeholder={t.assistantPage.searchSchemesPlaceholder}
                              aria-label={t.assistantPage.searchSchemesPlaceholder}
                              data-testid="assistant-picker-search"
                              className="w-full bg-transparent text-xs text-[#0B1528] placeholder:text-[#0B1528]/45 focus:outline-none"
                            />
                          </div>
                          <div className="grid max-h-56 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                            {verifiedSchemes
                              .filter((s) =>
                                pickerSearch.trim()
                                  ? `${s.title} ${s.ministry_name} ${s.category}`
                                      .toLowerCase()
                                      .includes(pickerSearch.toLowerCase())
                                  : true,
                              )
                              .map((s) => (
                                <button
                                  key={s.slug}
                                  type="button"
                                  data-testid={`picker-scheme-${s.slug}`}
                                  onClick={() =>
                                    handleSelectPickerScheme(s, msg.originalDocPrompt)
                                  }
                                  className="flex items-center justify-between gap-2 rounded-lg border border-[#0B1528]/12 bg-[#F8FAFC] px-3 py-2 text-left text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] cursor-pointer"
                                >
                                  <span className="line-clamp-2">{s.title}</span>
                                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#047857]" />
                                </button>
                              ))}
                          </div>
                        </div>
                      )}

                      {/* Verified Mandatory & Conditional Documents Card (Zero Unnecessary AI Rewrite) */}
                      {!isCitizen && msg.verifiedSchemeDetail && (
                        <div
                          data-testid="assistant-verified-docs-card"
                          className="mt-4 space-y-4 rounded-xl border border-[#0B1528]/14 bg-[#0B1528]/[0.02] p-4"
                        >
                          <p className="text-[11px] font-semibold text-[#047857]">
                            {t.assistantPage.docsZeroAiNote}
                          </p>

                          {(() => {
                            const detail = msg.verifiedSchemeDetail!
                            const mandatoryDocs = detail.required_documents.filter((d) => d.is_mandatory)
                            const conditionalDocs = detail.required_documents.filter((d) => !d.is_mandatory)
                            return (
                              <div className="space-y-3">
                                <div>
                                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                                    <FileCheck2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                                    <span>Mandatory Documents ({mandatoryDocs.length})</span>
                                  </p>
                                  <ul className="mt-2 space-y-1.5 text-xs text-[#0B1528]/85">
                                    {mandatoryDocs.map((doc) => (
                                      <li
                                        key={doc.id || doc.document_name}
                                        className="rounded-lg border border-[#0B1528]/10 bg-[#F8FAFC] px-3 py-2"
                                      >
                                        <span className="font-semibold text-[#0B1528]">
                                          {doc.document_name}
                                        </span>
                                        {doc.issuing_authority && (
                                          <span className="ml-1.5 text-[#0B1528]/60">
                                            · Issuing Authority: {doc.issuing_authority}
                                          </span>
                                        )}
                                        {doc.notes && (
                                          <p className="mt-0.5 text-[11px] text-[#0B1528]/70">
                                            {doc.notes}
                                          </p>
                                        )}
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                {conditionalDocs.length > 0 && (
                                  <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#92400E]">
                                      Conditional / Additional Documents ({conditionalDocs.length})
                                    </p>
                                    <ul className="mt-2 space-y-1.5 text-xs text-[#0B1528]/85">
                                      {conditionalDocs.map((doc) => (
                                        <li
                                          key={doc.id || doc.document_name}
                                          className="rounded-lg border border-dashed border-[#0B1528]/20 bg-[#F8FAFC] px-3 py-2"
                                        >
                                          <span className="font-semibold text-[#0B1528]">
                                            {doc.document_name}
                                          </span>
                                          {doc.notes && (
                                            <p className="mt-0.5 text-[11px] text-[#0B1528]/70">
                                              {doc.notes}
                                            </p>
                                          )}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0B1528]/10 pt-3 text-xs">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <a
                                      href={detail.official_page_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-3 py-1.5 font-semibold text-[#F8FAFC] hover:bg-[#065F46]"
                                    >
                                      <span>Official Scholarship Portal</span>
                                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                    </a>
                                    <Link
                                      to={`/documents?scheme=${encodeURIComponent(detail.slug)}`}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#0B1528]/18 bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#0B1528] hover:border-[#047857]"
                                    >
                                      <span>Open Document Studio</span>
                                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                    </Link>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={isLoading}
                                    data-testid={`explain-docs-ai-${detail.slug}`}
                                    onClick={() =>
                                      void submitPrompt(
                                        `Explain the document verification tips and any conditional requirements for ${detail.title}.`,
                                        { forceAi: true, overrideSchemeSlug: detail.slug },
                                      )
                                    }
                                    className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline disabled:opacity-50 cursor-pointer"
                                  >
                                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{t.assistantPage.explainWithAiBtn}</span>
                                  </button>
                                </div>
                              </div>
                            )
                          })()}
                        </div>
                      )}

                      {!isCitizen && msg.providerNotice && (
                        <p className="mt-3 rounded-xl border border-dashed border-[#0B1528]/25 bg-[#0B1528]/[0.035] px-3.5 py-2 text-xs text-[#0B1528]">
                          {msg.providerNotice}
                        </p>
                      )}

                      {!isCitizen && msg.adaptionBrief && (
                        <div className="mt-4 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.05] p-4">
                          <p className="text-xs font-bold text-[#047857]">
                            {t.assistantPage.adaptionBriefHeading}
                          </p>
                          <FormattedProse
                            text={msg.adaptionBrief}
                            className="mt-2 text-sm text-[#0B1528]/90"
                          />
                        </div>
                      )}

                      {!isCitizen && msg.actionSteps && msg.actionSteps.length > 0 && (
                        <div className="mt-4 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] p-4">
                          <p className="flex items-center gap-1.5 text-xs font-bold text-[#047857]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t.assistantPage.actionStepsHeading}</span>
                          </p>
                          <ul className="mt-2 space-y-1.5 text-sm text-[#0B1528]/85">
                            {msg.actionSteps.map((step, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]" />
                                <span>{step}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {!isCitizen && msg.citations && msg.citations.length > 0 && (
                        <div className="mt-4 border-t border-[#0B1528]/10 pt-3">
                          <p className="text-xs font-bold text-[#0B1528]/65">
                            {t.assistantPage.sourcesHeading}
                          </p>
                          <div className="mt-2 flex flex-col gap-1.5">
                            {msg.citations.map((cit) => (
                              <div
                                key={`${cit.slug}-${cit.official_page_url}`}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#0B1528]/10 bg-[#F8FAFC] px-3 py-2 text-xs"
                              >
                                <Link
                                  to={`/schemes/${cit.slug}`}
                                  className="font-semibold text-[#0B1528] hover:text-[#047857] hover:underline"
                                >
                                  {cit.title}
                                </Link>
                                <a
                                  href={cit.official_page_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#047857] hover:underline"
                                >
                                  <span>{cit.official_source_name}</span>
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )
              })
              })()}

              {conversation.length === 0 && !isLoading && (
                <div className="space-y-3 pt-1">
                  <p className="text-xs font-semibold text-[#047857]">
                    {t.assistantPage.starterHeading}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {t.assistantPage.suggestedPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void submitPrompt(prompt)}
                        className="group flex flex-col justify-between gap-3 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-4 text-left text-xs font-medium leading-relaxed text-[#0B1528] transition-all duration-150 hover:border-[#047857] hover:bg-[#047857]/[0.04] cursor-pointer sm:text-sm"
                      >
                        <span>{prompt}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                          <span>Ask</span>
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isLoading && (
                <div
                  ref={loaderRef}
                  className="flex items-center gap-3 rounded-2xl border border-[#047857]/25 bg-[#047857]/[0.04] px-5 py-3.5 text-sm font-medium text-[#0B1528]"
                >
                  <RestrainedIrisPulse reducedMotion={prefersReducedMotion} />
                  <span>Consulting verified scheme registry and grounding response...</span>
                </div>
              )}

              {apiError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#991B1B]/30 bg-[#B91C1C]/[0.06] px-4 py-3 text-xs font-semibold text-[#991B1B]"
                >
                  <span>{apiError}</span>
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => void submitPrompt(lastFailedPrompt)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-3 py-1.5 font-semibold text-[#F8FAFC] hover:bg-[#065F46] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Retry question</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Viewport-Pinned Bottom Message Composer */}
          <form
            onSubmit={handleSend}
            className="shrink-0 border-t border-[#0B1528]/10 bg-[#F8FAFC] px-4 py-3.5 sm:px-8 sm:py-4"
          >
            <div className="mx-auto flex max-w-3xl items-end gap-3">
              <div className="flex-1 rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] transition-all focus-within:border-[#047857] focus-within:ring-2 focus-within:ring-[#047857]/15">
                <label htmlFor="assistant-composer" className="sr-only">
                  Ask JANASATHI AI a scheme question
                </label>
                <textarea
                  id="assistant-composer"
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder={t.assistantPage.inputPlaceholder}
                  className="min-h-[68px] w-full resize-none rounded-xl bg-transparent px-3.5 py-2.5 text-sm leading-snug sm:px-4 sm:py-3 sm:text-base text-[#0B1528] placeholder:text-[#0B1528]/45 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46] active:scale-[0.98] disabled:opacity-45 cursor-pointer"
              >
                <span className="hidden sm:inline">Send</span>
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>

        {/* Right Contextual Companion Panel (Matches Concept Board 01 "My Journey" Sidebar Rail) */}
        <aside
          aria-label="My Journey Preparation Summary"
          className="relative hidden w-[308px] shrink-0 flex-col justify-between overflow-y-auto overflow-x-hidden border-l border-[#0B1528]/10 bg-[#F8FAFC] p-6 xl:flex"
        >
          <EngravedIrisSpecimen
            surface="porcelain"
            accentOpacity={0.07}
            className="pointer-events-none absolute -bottom-24 -right-12 h-56 w-56"
          />
          <div className="relative z-10 space-y-5">
            {(verifiedFocusedScheme || focusedEvalSummary) && (
              <div className="rounded-xl border border-[#047857]/25 bg-[#047857]/[0.05] p-3.5 text-xs space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#047857]">
                  Active Scheme Context
                </p>
                <p className="font-display text-sm font-bold text-[#0B1528] leading-snug">
                  {verifiedFocusedScheme?.title ?? focusedEvalSummary?.title}
                </p>
                {focusedEvalSummary && (
                  <p className="text-[11px] font-medium text-[#0B1528]/75">
                    {focusedEvalSummary.satisfied_count} satisfied · {focusedEvalSummary.missing_info_count} info needed
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    to={`/documents?scheme=${encodeURIComponent(
                      verifiedFocusedScheme?.slug ?? focusedEvalSummary?.slug ?? '',
                    )}`}
                    className="font-semibold text-[#047857] hover:underline"
                  >
                    Docs →
                  </Link>
                  <Link
                    to={`/eligibility?scheme=${encodeURIComponent(
                      verifiedFocusedScheme?.slug ?? focusedEvalSummary?.slug ?? '',
                    )}`}
                    className="font-semibold text-[#0B1528] hover:text-[#047857] hover:underline"
                  >
                    Rules →
                  </Link>
                </div>
              </div>
            )}

            <div>
              <h2 className="font-display text-base font-bold text-[#0B1528]">My Journey</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#0B1528]/65">
                Your live scholarship preparation stages.
              </p>
            </div>

            <ol className="relative space-y-5 border-l-2 border-[#0B1528]/12 pl-4">
              {journeyMilestones.map((m) => {
                const done = m.status === 'completed'
                const active = m.status === 'in_progress'
                return (
                  <li key={m.id} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[25px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                        done
                          ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                          : active
                            ? 'border-[#047857] bg-[#F8FAFC] ring-2 ring-[#047857]/25 text-[#047857]'
                            : 'border-[#0B1528]/25 bg-[#F8FAFC] text-[#0B1528]/40'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-2.5 w-2.5" />
                      ) : active ? (
                        <Clock className="h-2.5 w-2.5" />
                      ) : (
                        <Circle className="h-2 w-2" />
                      )}
                    </span>
                    <Link to={m.route} className="group block">
                      <p className="text-xs font-bold text-[#0B1528] group-hover:text-[#047857]">
                        {m.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#0B1528]/65">
                        {m.description}
                      </p>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </div>

          <div className="space-y-3 border-t border-[#0B1528]/10 pt-4 text-xs">
            <div className="flex items-center justify-between text-[#0B1528]/70">
              <span>Bookmarked Schemes</span>
              <strong className="font-bold text-[#0B1528]">{savedSchemeSlugs.length}</strong>
            </div>
            <Link
              to="/journey"
              className="flex items-center justify-between rounded-xl border border-[#0B1528]/14 px-3.5 py-2.5 font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857]"
            >
              <span>Open Full Journey</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
