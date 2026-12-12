import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Cpu,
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
  const [includeEligibilitySummary, setIncludeEligibilitySummary] = useState(
    Boolean(latestEvaluation?.results?.length),
  )
  const [includeAdaptionBrief, setIncludeAdaptionBrief] = useState(false)
  const [statusInfo, setStatusInfo] = useState<AssistantStatusResponse | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetchAssistantStatus(controller.signal).then((res) => {
      if (!controller.signal.aborted && res.ok && res.data) {
        setStatusInfo(res.data)
      }
    })
    return () => controller.abort()
  }, [])

  const anonymizedEligibilitySummary = useMemo<EligibilitySummarySchemeContext[]>(() => {
    if (!includeEligibilitySummary || !latestEvaluation?.results) return []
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

  const sendPrompt = async (promptText: string) => {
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
          'Unable to reach Python FastAPI Assistant endpoint. Verify backend server is running.',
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void sendPrompt(input)
  }

  const badgeLabel = statusInfo
    ? statusInfo.gemini_configured
      ? `Gemini RAG (${statusInfo.gemini_model})`
      : 'Verified RAG Fallback'
    : 'Verified Knowledge Assistant'

  const renderedThread: ConversationEntry[] = [
    {
      id: 'welcome-live',
      role: 'assistant',
      content: t.assistantPage.welcomeMessage,
      language,
      timestamp: 'Grounded',
      groundedInVerifiedData: true,
    },
    ...conversation,
  ]

  return (
    <PageShell
      surface="cream"
      eyebrow={t.assistantPage.eyebrow}
      title={t.assistantPage.title}
      subtitle={t.assistantPage.subtitle}
      badge={focusedSlug ? `${badgeLabel} · ${focusedSlug}` : badgeLabel}
    >
      <div className="space-y-6">
        <PhaseNotice
          surface="cream"
          title={t.assistantPage.privacyTitle}
          description={
            isAuthenticated ? t.assistantPage.privacyAuthBody : t.assistantPage.privacyGuestBody
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Rail: Active Providers, Context Controls, Starter Questions */}
          <aside className="space-y-5 lg:col-span-4">
            <EditorialCard surface="dark" className="space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF806A]">
                Active AI Runtime
              </p>
              {statusInfo ? (
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-[#A52E36]/45 bg-[#FFE5DE]/[0.05] px-3 py-2.5">
                    <span className="flex items-center gap-2 font-semibold text-[#FFE5DE]">
                      <Cpu className="h-3.5 w-3.5 text-[#FF806A]" />
                      <span>Primary Model</span>
                    </span>
                    <span className="font-bold text-[#FF806A]">
                      {statusInfo.gemini_configured ? statusInfo.gemini_model : 'Key Pending'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[#A52E36]/45 bg-[#FFE5DE]/[0.05] px-3 py-2.5">
                    <span className="flex items-center gap-2 font-semibold text-[#FFE5DE]">
                      <Sparkles className="h-3.5 w-3.5 text-[#FFB29D]" />
                      <span>Adaption Failover</span>
                    </span>
                    <span className="font-bold text-[#FFB29D]">
                      {statusInfo.adaption_configured ? statusInfo.adaption_model : 'Unavailable'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[#A52E36]/45 bg-[#FFE5DE]/[0.05] px-3 py-2.5">
                    <span className="flex items-center gap-2 font-semibold text-[#FFE5DE]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#FF806A]" />
                      <span>PII Shield</span>
                    </span>
                    <span className="font-semibold text-[#FFE5DE]">
                      Active ({statusInfo.rate_limit_requests}/{statusInfo.rate_limit_window_seconds}s)
                    </span>
                  </div>
                </div>
              ) : (
                <div className="h-24 animate-pulse rounded-xl bg-[#FFE5DE]/[0.06]" />
              )}
            </EditorialCard>

            <EditorialCard surface="peach" className="space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A52E36]">
                Session Options ({language.toUpperCase()})
              </p>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#A52E36]/20 bg-[#FFE5DE] p-3 text-xs text-[#351016] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeEligibilitySummary}
                  disabled={!latestEvaluation || latestEvaluation.results.length === 0}
                  onChange={(e) => setIncludeEligibilitySummary(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#A52E36]"
                />
                <span>
                  <span className="font-semibold">{t.assistantPage.eligibilityToggleLabel}</span>
                  {(!latestEvaluation || latestEvaluation.results.length === 0) && (
                    <span className="mt-0.5 block text-[11px] text-[#A52E36]">
                      Run Eligibility Checker first to attach anonymized criteria summary
                    </span>
                  )}
                </span>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-[#A52E36]/20 bg-[#FFE5DE] p-3 text-xs text-[#351016] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAdaptionBrief}
                  onChange={(e) => setIncludeAdaptionBrief(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#A52E36]"
                />
                <span>
                  <span className="font-semibold">{t.assistantPage.adaptionToggleLabel}</span>
                  {statusInfo && !statusInfo.adaption_configured && (
                    <span className="mt-0.5 block text-[11px] text-[#A52E36]">
                      ({t.assistantPage.adaptionUnavailableHint})
                    </span>
                  )}
                </span>
              </label>
            </EditorialCard>

            <EditorialCard surface="cream" className="space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#A52E36]">
                {t.assistantPage.starterHeading}
              </p>
              <div className="space-y-2">
                {t.assistantPage.suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void sendPrompt(prompt)}
                    className="w-full rounded-xl border border-[#A52E36]/25 bg-[#FFB29D]/14 px-3.5 py-2.5 text-left text-xs font-medium leading-relaxed text-[#351016] transition-colors hover:border-[#351016] hover:bg-[#FFB29D]/30 disabled:opacity-50 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </EditorialCard>
          </aside>

          {/* Right Main Conversation Canvas */}
          <EditorialCard surface="cream" className="flex flex-col justify-between space-y-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A52E36]/20 pb-4">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-[#A52E36]" aria-hidden="true" />
                <span className="font-display text-sm font-extrabold tracking-wide text-[#351016]">
                  {t.assistantPage.shellTitle} · {language.toUpperCase()}
                </span>
              </div>
              {conversation.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setConversation([])
                    setApiError('')
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#A52E36]/35 px-3.5 py-1.5 text-xs font-bold text-[#351016] hover:bg-[#351016] hover:text-[#FFE5DE] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{t.assistantPage.clearChat}</span>
                </button>
              )}
            </div>

            {/* Thread Stream */}
            <div className="max-h-[580px] flex-1 space-y-5 overflow-y-auto pr-1">
              {renderedThread.map((msg) => {
                const isCitizen = msg.role === 'citizen'
                const engineLabel =
                  msg.engine === 'adaption-ai-via-fastapi'
                    ? `Adaption AI (${msg.modelUsed ?? 'qwen3.5-397b'})`
                    : msg.engine === 'gemini-via-fastapi'
                      ? `Gemini (${msg.modelUsed ?? 'gemini-4-hydrogen'})`
                      : msg.engine === 'verified-rag-fallback'
                        ? 'Verified RAG Fallback'
                        : 'Grounded System Ready'

                return (
                  <div
                    key={msg.id}
                    className={`flex ${isCitizen ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-3xl space-y-3.5 rounded-2xl px-5 py-4 text-sm leading-relaxed ${
                        isCitizen
                          ? 'bg-[#351016] text-[#FFE5DE]'
                          : 'border border-[#A52E36]/25 bg-[#FFB29D]/18 text-[#351016]'
                      }`}
                    >
                      {!isCitizen && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#A52E36]/15 pb-2">
                          <StatusBadge
                            tone={msg.engine === 'adaption-ai-via-fastapi' ? 'coral' : 'crimson'}
                          >
                            {engineLabel}
                          </StatusBadge>
                          <span className="text-[11px] font-semibold text-[#A52E36]">
                            {msg.timestamp}
                          </span>
                        </div>
                      )}

                      <FormattedProse text={msg.content} />

                      {msg.providerNotice && (
                        <p className="rounded-xl border border-[#A52E36]/25 bg-[#FFE5DE] px-3 py-2 text-xs font-medium text-[#A52E36]">
                          {msg.providerNotice}
                        </p>
                      )}

                      {msg.adaptionBrief && (
                        <div className="space-y-1.5 rounded-xl border border-[#351016]/20 bg-[#FFE5DE] p-3.5 text-xs text-[#351016]">
                          <p className="font-bold uppercase tracking-wider text-[#A52E36]">
                            {t.assistantPage.adaptionBriefHeading}
                          </p>
                          <FormattedProse text={msg.adaptionBrief} />
                        </div>
                      )}

                      {msg.adaptionStatus === 'credential_required' && (
                        <p className="text-xs italic text-[#A52E36]">
                          Adaption AI brief was requested, but ADAPTION_API_KEY is not configured on
                          FastAPI.
                        </p>
                      )}

                      {msg.actionSteps && msg.actionSteps.length > 0 && (
                        <div className="space-y-1.5 border-t border-[#A52E36]/20 pt-3 text-xs">
                          <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#A52E36]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{t.assistantPage.actionStepsHeading}</span>
                          </p>
                          <ul className="list-disc space-y-1 pl-4 text-[#351016]/90">
                            {msg.actionSteps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {msg.citations && msg.citations.length > 0 && (
                        <div className="space-y-2 border-t border-[#A52E36]/20 pt-3 text-xs">
                          <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#A52E36]">
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>{t.assistantPage.sourcesHeading}</span>
                          </p>
                          <div className="space-y-2">
                            {msg.citations.map((cit) => (
                              <div
                                key={`${cit.slug}-${cit.official_page_url}`}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A52E36]/25 bg-[#FFE5DE] px-3 py-2"
                              >
                                <Link
                                  to={`/schemes/${cit.slug}`}
                                  className="font-bold text-[#351016] hover:text-[#A52E36]"
                                >
                                  {cit.title}
                                </Link>
                                <a
                                  href={cit.official_page_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-bold text-[#A52E36] underline-offset-4 hover:underline"
                                >
                                  <span>{cit.official_source_name}</span>
                                  <ArrowUpRight className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {isCitizen && (
                        <p className="text-right text-[10px] font-bold uppercase tracking-wider text-[#FFB29D]">
                          Citizen · {msg.timestamp}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}

              {isLoading && (
                <div className="flex justify-start" role="status" aria-live="polite">
                  <div className="flex items-center gap-3 rounded-2xl border border-[#A52E36]/30 bg-[#FFB29D]/20 px-4 py-3 text-xs font-semibold text-[#351016]">
                    <div className="flex items-center gap-1">
                      <span
                        className={`h-2 w-2 rounded-full bg-[#A52E36] ${
                          prefersReducedMotion ? '' : 'animate-bounce'
                        }`}
                      />
                      <span
                        className={`h-2 w-2 rounded-full bg-[#A52E36] ${
                          prefersReducedMotion ? '' : 'animate-bounce [animation-delay:140ms]'
                        }`}
                      />
                      <span
                        className={`h-2 w-2 rounded-full bg-[#A52E36] ${
                          prefersReducedMotion ? '' : 'animate-bounce [animation-delay:280ms]'
                        }`}
                      />
                    </div>
                    <span>
                      Retrieving Supabase records &amp; consulting verified AI guidance...
                    </span>
                  </div>
                </div>
              )}
            </div>

            {apiError && (
              <p
                role="alert"
                className="rounded-xl border border-[#E25454] bg-[#E25454]/14 px-4 py-2.5 text-xs font-semibold text-[#A52E36]"
              >
                {apiError}
              </p>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-3 border-t border-[#A52E36]/20 pt-4"
            >
              <input
                type="text"
                value={input}
                maxLength={1200}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.assistantPage.inputPlaceholder}
                aria-label="Ask JANASATHI AI"
                className="flex-1 rounded-full border border-[#A52E36]/35 bg-[#FFE5DE] px-5 py-3 text-sm text-[#351016] placeholder:text-[#351016]/45 focus:border-[#351016] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#351016] text-[#FF806A] transition-colors hover:bg-[#A52E36] hover:text-[#FFE5DE] disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
