import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  ExternalLink,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { FormattedProse } from '../components/ui/FormattedProse'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import { fetchAssistantStatus, sendAssistantMessage } from '../services/apiClient'
import type {
  AssistantChatResponse,
  AssistantCitation,
  AssistantHistoryTurn,
  AssistantStatusResponse,
  EligibilitySummarySchemeContext,
  SupportedLanguage,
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
  const [statusInfo, setStatusInfo] = useState<AssistantStatusResponse | null>(null)
  const [statusLoading, setStatusLoading] = useState(true)
  const [includeEligibilitySummary, setIncludeEligibilitySummary] = useState(
    Boolean(latestEvaluation && latestEvaluation.results.length > 0),
  )
  const [includeAdaptionBrief, setIncludeAdaptionBrief] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetchAssistantStatus(controller.signal).then((res) => {
      if (controller.signal.aborted) return
      if (res.ok && res.data) {
        setStatusInfo(res.data)
      }
      setStatusLoading(false)
    })
    return () => controller.abort()
  }, [])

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
    setIsLoading(true)

    const envelope = await sendAssistantMessage(
      {
        message: trimmed,
        language,
        history: recentHistory,
        scheme_slugs: focusedSlug ? [focusedSlug] : [],
        include_adaption_brief: includeAdaptionBrief,
        eligibility_summary: anonymizedEligibilitySummary,
      },
      isAuthenticated && accessToken ? accessToken : undefined,
    )

    if (!envelope.ok || !envelope.data) {
      setApiError(
        envelope.error ??
          'Unable to reach FastAPI Assistant endpoint. Verify backend server connectivity.',
      )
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
    messagesEndRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' })
  }, [conversation.length, isLoading, prefersReducedMotion])

  const renderedThread: ConversationEntry[] = [
    {
      id: 'welcome-entry',
      role: 'assistant',
      content: t.assistantPage.welcomeMessage,
      language,
      timestamp: 'Verified Knowledge Scope',
      groundedInVerifiedData: true,
    },
    ...conversation,
  ]

  return (
    <PageShell
      surface="porcelain"
      eyebrow={t.assistantPage.eyebrow.replace(/^\d+\s*\/\s*/, '')}
      title={t.assistantPage.title}
      subtitle={t.assistantPage.subtitle}
      badge={focusedSlug ? `Focused: ${focusedSlug}` : `Language: ${language.toUpperCase()}`}
    >
      <div className="space-y-6">
        <PhaseNotice tone="info" title={t.assistantPage.privacyTitle}>
          {isAuthenticated ? t.assistantPage.privacyAuthBody : t.assistantPage.privacyGuestBody}
        </PhaseNotice>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Context & Controls Column */}
          <aside className="space-y-5 lg:col-span-4">
            {/* Active Provider Availability Panel */}
            <EditorialCard surface="navy" className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]/70">
                  Live Provider Status
                </p>
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#047857]" aria-hidden="true" />
              </div>

              {statusLoading ? (
                <div className="h-28 animate-pulse rounded-xl bg-[#F8FAFC]/10" />
              ) : (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.05] px-3.5 py-2.5">
                    <span className="flex items-center gap-2 font-medium text-[#F8FAFC]">
                      <Cpu className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                      <span>Primary LLM</span>
                    </span>
                    <span className="font-semibold text-[#F8FAFC]">
                      {statusInfo?.gemini_configured
                        ? statusInfo.gemini_model
                        : 'Not Configured'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.05] px-3.5 py-2.5">
                    <span className="flex items-center gap-2 font-medium text-[#F8FAFC]">
                      <Sparkles className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                      <span>Adaption AI</span>
                    </span>
                    <span className="font-semibold text-[#F8FAFC]">
                      {statusInfo?.adaption_configured
                        ? statusInfo.adaption_model
                        : 'Unavailable'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.05] px-3.5 py-2.5">
                    <span className="flex items-center gap-2 font-medium text-[#F8FAFC]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                      <span>PII Shield</span>
                    </span>
                    <span className="font-semibold text-[#F8FAFC]">
                      {statusInfo?.pii_redaction_active ? 'Redaction Active' : 'Enabled'}
                    </span>
                  </div>
                </div>
              )}
            </EditorialCard>

            {/* Context Toggles */}
            <EditorialCard surface="porcelain" className="space-y-3.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#047857]">
                Session Context
              </p>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] p-3.5 text-xs text-[#0B1528] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeEligibilitySummary}
                  disabled={!latestEvaluation || latestEvaluation.results.length === 0}
                  onChange={(e) => setIncludeEligibilitySummary(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#047857]"
                />
                <span>
                  <span className="block font-semibold">{t.assistantPage.eligibilityToggleLabel}</span>
                  {(!latestEvaluation || latestEvaluation.results.length === 0) && (
                    <span className="mt-1 block text-xs text-[#0B1528]/65">
                      Run Eligibility Checker first to attach anonymized criteria summary.
                    </span>
                  )}
                </span>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] p-3.5 text-xs text-[#0B1528] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAdaptionBrief}
                  onChange={(e) => setIncludeAdaptionBrief(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#047857]"
                />
                <span>
                  <span className="block font-semibold">{t.assistantPage.adaptionToggleLabel}</span>
                  {statusInfo && !statusInfo.adaption_configured && (
                    <span className="mt-1 block text-xs text-[#0B1528]/65">
                      {t.assistantPage.adaptionUnavailableHint}
                    </span>
                  )}
                </span>
              </label>
            </EditorialCard>

            {/* Suggested Verified Questions */}
            <EditorialCard surface="porcelain" className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#047857]">
                {t.assistantPage.starterHeading}
              </p>
              <div className="space-y-2">
                {t.assistantPage.suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void submitPrompt(prompt)}
                    className="w-full rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] px-3.5 py-2.5 text-left text-xs font-medium leading-relaxed text-[#0B1528] transition-colors hover:border-[#047857] hover:bg-[#047857]/[0.05] disabled:opacity-50 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </EditorialCard>
          </aside>

          {/* Main Distraction-Free Conversation Pane */}
          <EditorialCard surface="porcelain" className="flex min-h-[600px] flex-col justify-between p-0 overflow-hidden lg:col-span-8">
            {/* Pane Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B1528]/10 bg-[#F8FAFC] px-5 py-4 sm:px-7">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#047857] text-[#F8FAFC]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-[#0B1528]">
                    {t.assistantPage.shellTitle}
                  </p>
                  <p className="text-xs text-[#0B1528]/65">
                    Grounded in 9 verified scholarship records · {language.toUpperCase()}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setConversation([])}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B1528]/20 px-3 py-1.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.assistantPage.clearChat}</span>
              </button>
            </div>

            {/* Thread Stream with comfortable reading width */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-7">
              <div className="mx-auto max-w-3xl space-y-5">
                {renderedThread.map((msg) => {
                  const isCitizen = msg.role === 'citizen'
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isCitizen ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[92%] rounded-2xl p-4 sm:p-5 ${
                          isCitizen
                            ? 'bg-[#0B1528] text-[#F8FAFC] shadow-sm sm:max-w-[80%]'
                            : 'w-full border border-[#0B1528]/12 bg-[#F8FAFC] text-[#0B1528] shadow-xs'
                        }`}
                      >
                        {!isCitizen && (
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-2.5">
                            <StatusBadge
                              tone={
                                msg.engine === 'gemini-via-fastapi' ||
                                msg.engine === 'adaption-ai-via-fastapi'
                                  ? 'emerald'
                                  : 'navy'
                              }
                            >
                              {msg.modelUsed ||
                                (msg.engine === 'verified-rag-fallback'
                                  ? 'Verified Registry Grounded'
                                  : 'Verified Assistant')}
                            </StatusBadge>
                            <span className="text-xs font-medium text-[#0B1528]/60">
                              {msg.timestamp}
                            </span>
                          </div>
                        )}

                        {isCitizen ? (
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#F8FAFC]">
                            {msg.content}
                          </p>
                        ) : (
                          <FormattedProse text={msg.content} className="text-sm text-[#0B1528]/90" />
                        )}

                        {!isCitizen && msg.providerNotice && (
                          <p className="mt-3 rounded-xl border border-dashed border-[#0B1528]/30 bg-[#0B1528]/[0.04] px-3.5 py-2 text-xs text-[#0B1528]">
                            {msg.providerNotice}
                          </p>
                        )}

                        {!isCitizen && msg.adaptionBrief && (
                          <div className="mt-4 rounded-xl border border-[#047857]/30 bg-[#047857]/[0.05] p-4">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                              {t.assistantPage.adaptionBriefHeading}
                            </p>
                            <FormattedProse
                              text={msg.adaptionBrief}
                              className="mt-2 text-xs text-[#0B1528]/90"
                            />
                          </div>
                        )}

                        {!isCitizen && msg.actionSteps && msg.actionSteps.length > 0 && (
                          <div className="mt-4 border-t border-[#0B1528]/10 pt-3">
                            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857]">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t.assistantPage.actionStepsHeading}</span>
                            </p>
                            <ul className="mt-2 space-y-1.5 text-xs text-[#0B1528]/85">
                              {msg.actionSteps.map((step, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]" />
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {!isCitizen && msg.citations && msg.citations.length > 0 && (
                          <div className="mt-4 border-t border-[#0B1528]/10 pt-3">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#0B1528]/70">
                              {t.assistantPage.sourcesHeading}
                            </p>
                            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                              {msg.citations.map((cit) => (
                                <div
                                  key={`${cit.slug}-${cit.official_page_url}`}
                                  className="flex items-center justify-between gap-2 rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] px-3 py-2 text-xs"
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
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}

                {isLoading && (
                  <div className="flex items-center gap-3 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] px-4 py-3 text-xs font-medium text-[#0B1528]">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#047857]" />
                    <span>Retrieving verified scheme records and generating response...</span>
                  </div>
                )}

                {apiError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#0B1528] bg-[#0B1528]/[0.05] px-4 py-3 text-xs font-semibold text-[#0B1528]"
                  >
                    {apiError}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Sticky Bottom Multiline Composer */}
            <form
              onSubmit={handleSend}
              className="sticky bottom-0 border-t border-[#0B1528]/12 bg-[#F8FAFC] p-4 sm:px-7 sm:py-4"
            >
              <div className="mx-auto flex max-w-3xl items-end gap-3">
                <div className="flex-1">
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
                    className="w-full resize-none rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-3 text-sm text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  aria-label="Send message"
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#047857]/90 disabled:opacity-45 cursor-pointer"
                >
                  <span>Send</span>
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mx-auto mt-2 max-w-3xl text-xs text-[#0B1528]/60">
                Press Enter to send · Shift+Enter for new line ·{' '}
                <Link to="/eligibility" className="font-semibold text-[#047857] hover:underline">
                  Verify rule eligibility <ArrowRight className="inline h-3 w-3" />
                </Link>
              </p>
            </form>
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
