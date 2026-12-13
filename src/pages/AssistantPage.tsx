import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowUpRight,
  CheckCircle2,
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

const MINI_PETALS = [0, 60, 120, 180, 240, 300] as const

function MiniIrisProcessing({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <span className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center" aria-hidden="true">
      <svg
        viewBox="0 0 32 32"
        className={`h-6 w-6 ${reducedMotion ? '' : 'animate-[spin_2.6s_linear_infinite]'}`}
      >
        {MINI_PETALS.map((deg, idx) => (
          <g key={deg} transform={`rotate(${deg} 16 16)`}>
            <ellipse
              cx="16"
              cy="8"
              rx="2.3"
              ry="5.2"
              fill={idx % 2 === 0 ? '#047857' : '#0B1528'}
              opacity={idx % 2 === 0 ? 0.92 : 0.72}
            />
          </g>
        ))}
        <circle cx="16" cy="16" r="2.6" fill="#047857" />
      </svg>
    </span>
  )
}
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

export function AssistantPage() {
  const [searchParams] = useSearchParams()
  const focusedSlug = searchParams.get('scheme')
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const { isAuthenticated, accessToken, latestEvaluation } = useSession()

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
    const assistantMsg: ConversationEntry = {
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
    }

    setConversation((prev) => [...prev, assistantMsg])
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
      {/* Compact Top Conversational Toolbar (Replaces oversized PageShell heading) */}
      <header className="shrink-0 border-b border-[#0B1528]/10 bg-[#F8FAFC] px-4 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#047857] text-[#F8FAFC]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-bold text-[#0B1528] sm:text-xl">
                  {t.assistantPage.eyebrow}
                </h1>
                <StatusBadge tone="emerald">{language.toUpperCase()}</StatusBadge>
                {verifiedFocusedScheme && (
                  <StatusBadge tone="navy">{verifiedFocusedScheme.title}</StatusBadge>
                )}
              </div>
              <p className="truncate text-xs text-[#0B1528]/65">
                {t.assistantPage.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDetailsOpen((prev) => !prev)}
              aria-expanded={detailsOpen}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                detailsOpen
                  ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                  : 'border-[#0B1528]/20 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Options &amp; Status</span>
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
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#0B1528]/20 px-3 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.assistantPage.clearChat}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Technical Provider & Context Controls Panel */}
        {detailsOpen && (
          <div className="mx-auto mt-3 max-w-5xl rounded-2xl border border-[#0B1528]/12 bg-[#0B1528] p-4 text-xs text-[#F8FAFC] shadow-lg">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2 border-b border-[#F8FAFC]/12 pb-3 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
                <p className="font-semibold text-[#F8FAFC]/75">Live AI Configuration</p>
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
                    {isAuthenticated ? 'RLS Protected + Redacted' : 'Guest + PII Redacted'}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 sm:col-span-1 lg:col-span-2">
                <p className="font-semibold text-[#F8FAFC]/75">Session Grounding Controls</p>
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

      {/* Independently Scrollable Full-Width Conversation Viewport */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-6">
          {renderedThread.map((msg) => {
            const isCitizen = msg.role === 'citizen'
            const isWelcome = msg.id === 'welcome-entry'
            return (
              <motion.div
                key={msg.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: 'easeOut' }}
                className={`flex flex-col ${isCitizen ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`rounded-2xl p-5 sm:p-6 ${
                    isCitizen
                      ? 'max-w-[90%] bg-[#0B1528] text-[#F8FAFC] shadow-sm sm:max-w-[78%]'
                      : isWelcome
                        ? 'w-full border border-[#0B1528] bg-[#0B1528] text-[#F8FAFC] shadow-sm'
                        : 'w-full border border-[#0B1528]/12 border-l-4 border-l-[#047857] bg-[#F8FAFC] text-[#0B1528] shadow-xs'
                  }`}
                >
                  {!isCitizen && (
                    <div
                      className={`mb-3 flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 ${
                        isWelcome ? 'border-[#F8FAFC]/15' : 'border-[#0B1528]/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {isWelcome && <IrisLogo size={32} surface="navy" />}
                        {isWelcome ? (
                          <div>
                            <p className="font-display text-base font-bold text-[#F8FAFC]">
                              {t.assistantPage.shellTitle}
                            </p>
                            <p className="text-xs text-[#F8FAFC]/65">{msg.timestamp}</p>
                          </div>
                        ) : (
                          <StatusBadge
                            tone={
                              msg.engine === 'gemini-via-fastapi' ||
                              msg.engine === 'adaption-ai-via-fastapi'
                                ? 'emerald'
                                : 'navy'
                            }
                          >
                            {msg.modelUsed || 'Verified Registry Grounded'}
                          </StatusBadge>
                        )}
                      </div>
                      {isWelcome ? (
                        <StatusBadge tone="emerald">
                          {statusInfo?.gemini_configured
                            ? statusInfo.gemini_model
                            : 'Verified RAG'}
                        </StatusBadge>
                      ) : (
                        <span className="text-xs text-[#0B1528]/60">{msg.timestamp}</span>
                      )}
                    </div>
                  )}

                  {isCitizen ? (
                    <p className="whitespace-pre-wrap text-base leading-relaxed text-[#F8FAFC]">
                      {msg.content}
                    </p>
                  ) : (
                    <FormattedProse
                      text={msg.content}
                      className={`text-[15px] leading-relaxed ${
                        isWelcome ? 'text-[#F8FAFC]/90' : 'text-[#0B1528]/90'
                      }`}
                    />
                  )}

                  {!isCitizen && msg.providerNotice && (
                    <p className="mt-3 rounded-xl border border-dashed border-[#0B1528]/25 bg-[#0B1528]/[0.04] px-3.5 py-2 text-xs text-[#0B1528]">
                      {msg.providerNotice}
                    </p>
                  )}

                  {!isCitizen && msg.adaptionBrief && (
                    <div className="mt-4 rounded-xl border border-[#047857]/30 bg-[#047857]/[0.05] p-4">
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
                      <p className="text-xs font-bold text-[#0B1528]/70">
                        {t.assistantPage.sourcesHeading}
                      </p>
                      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                        {msg.citations.map((cit, cIdx) => (
                          <motion.div
                            key={`${cit.slug}-${cit.official_page_url}`}
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.22,
                              delay: prefersReducedMotion ? 0 : cIdx * 0.045,
                            }}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] px-3.5 py-2.5 text-xs transition-colors hover:border-[#047857]"
                          >
                            <Link
                              to={`/schemes/${cit.slug}`}
                              className="truncate font-semibold text-[#0B1528] hover:text-[#047857]"
                            >
                              {cit.title}
                            </Link>
                            <a
                              href={cit.official_page_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#047857] hover:underline"
                            >
                              <span>Portal</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}

          {/* Suggested Questions Directly Inside Conversation Area When Fresh */}
          {conversation.length === 0 && !isLoading && (
            <div className="space-y-3 pt-2">
              <p className="text-xs font-semibold text-[#047857]">
                {t.assistantPage.starterHeading}
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {t.assistantPage.suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void submitPrompt(prompt)}
                    className="group flex flex-col justify-between gap-3 rounded-2xl border border-[#0B1528]/15 bg-[#F8FAFC] p-4 text-left text-sm font-medium leading-relaxed text-[#0B1528] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#047857] hover:bg-[#047857]/[0.05] hover:shadow-xs cursor-pointer"
                  >
                    <span>{prompt}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                      <span>Ask Assistant</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {isLoading && (
            <div className="flex items-center gap-3 rounded-2xl border border-[#047857]/30 bg-[#047857]/[0.045] px-5 py-3.5 text-sm font-medium text-[#0B1528]">
              <MiniIrisProcessing reducedMotion={prefersReducedMotion} />
              <span>Consulting verified scheme registry and grounding response...</span>
            </div>
          )}

          {apiError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0B1528] bg-[#0B1528]/[0.05] px-4 py-3 text-xs font-semibold text-[#0B1528]"
            >
              <span>{apiError}</span>
              {lastFailedPrompt && (
                <button
                  type="button"
                  onClick={() => void submitPrompt(lastFailedPrompt)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-3 py-1.5 font-semibold text-[#F8FAFC] hover:bg-[#0B1528] cursor-pointer"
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

      {/* Viewport-Pinned Bottom Message Composer (No Page Scrolling Required) */}
      <form
        onSubmit={handleSend}
        className="shrink-0 border-t border-[#0B1528]/12 bg-[#F8FAFC] px-4 py-3.5 sm:px-8 sm:py-4"
      >
        <div className="mx-auto flex max-w-4xl items-end gap-3">
          <div className="flex-1 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] transition-all focus-within:border-[#047857] focus-within:ring-2 focus-within:ring-[#047857]/18">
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
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#047857] px-6 text-sm font-semibold text-[#F8FAFC] transition-all duration-150 hover:bg-[#047857]/90 active:scale-95 disabled:opacity-45 cursor-pointer"
          >
            <span>Send</span>
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  )
}
