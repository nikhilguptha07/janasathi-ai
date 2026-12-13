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
  RotateCcw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { IrisLogo } from '../components/brand/IrisLogo'
import { FormattedProse } from '../components/ui/FormattedProse'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import {
  fetchAssistantStatus,
  fetchVerifiedSchemes,
  sendAssistantMessage,
} from '../services/apiClient'
import type {
  AssistantChatResponse,
  AssistantCitation,
  AssistantHistoryTurn,
  AssistantStatusResponse,
  EligibilitySummarySchemeContext,
  SupportedLanguage,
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
  const [searchParams] = useSearchParams()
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
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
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

  const submitPrompt = async (promptText: string) => {
    const trimmed = promptText.trim()
    if (!trimmed || isLoading) return

    const userMsg: ConversationEntry = {
      id: `u-${Date.now()}`,
      role: 'citizen',
      content: trimmed,
      language,
      timestamp: new Date().toLocaleTimeString(),
    }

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
        scheme_slugs: verifiedFocusedScheme ? [verifiedFocusedScheme.slug] : [],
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'nearest',
    })
  }, [conversation.length, isLoading, prefersReducedMotion])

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

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-3xl space-y-5">
              {renderedThread.map((msg) => {
                const isCitizen = msg.role === 'citizen'
                const isWelcome = msg.id === 'welcome-entry'
                return (
                  <motion.div
                    key={msg.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
                    className={`flex flex-col ${isCitizen ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`rounded-2xl p-5 ${
                        isCitizen
                          ? 'max-w-[88%] rounded-br-sm border border-[#047857]/25 bg-[#047857]/[0.1] text-[#0B1528] sm:max-w-[78%]'
                          : 'w-full border border-[#0B1528]/11 bg-[#F8FAFC] text-[#0B1528] shadow-[0_1px_2px_rgba(11,21,40,0.03)]'
                      }`}
                    >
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
              })}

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
                <div className="flex items-center gap-3 rounded-2xl border border-[#047857]/25 bg-[#047857]/[0.04] px-5 py-3.5 text-sm font-medium text-[#0B1528]">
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
              <div ref={messagesEndRef} />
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
                  className="w-full resize-none rounded-xl bg-transparent px-4 py-3 text-sm sm:text-base text-[#0B1528] placeholder:text-[#0B1528]/45 focus:outline-none"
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
          className="hidden w-[300px] shrink-0 flex-col justify-between overflow-y-auto border-l border-[#0B1528]/10 bg-[#F8FAFC] p-6 xl:flex"
        >
          <div className="space-y-5">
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
