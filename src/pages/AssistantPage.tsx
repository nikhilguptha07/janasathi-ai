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
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useSession } from '../context/contextStore'
import { requestMultilingualGuidance } from '../services/aiOrchestrator'
import { fetchAssistantStatus } from '../services/apiClient'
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
  const { isAuthenticated, accessToken, latestEvaluation } = useSession()

  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [statusInfo, setStatusInfo] = useState<AssistantStatusResponse | null>(null)
  const [includeAdaptionBrief, setIncludeAdaptionBrief] = useState(false)
  const [includeEligibilitySummary, setIncludeEligibilitySummary] = useState(() =>
    Boolean(latestEvaluation && latestEvaluation.results.length > 0),
  )
  const [conversation, setConversation] = useState<ConversationEntry[]>([])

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
    if (!includeEligibilitySummary || !latestEvaluation?.results?.length) return []
    const relevant = focusedSlug
      ? latestEvaluation.results.filter((r) => r.slug === focusedSlug)
      : latestEvaluation.results
    const targetList = relevant.length > 0 ? relevant : latestEvaluation.results
    return targetList.slice(0, 5).map((item) => ({
      slug: item.slug,
      title: item.title,
      verdict: item.verdict,
      satisfied_count: item.satisfied_count,
      not_satisfied_count: item.not_satisfied_count,
      missing_info_count: item.missing_info_count,
      unmet_rules: item.criteria
        .filter((c) => c.status === 'not_satisfied')
        .map((c) => `${c.rule_label}: ${c.explanation}`)
        .slice(0, 6),
      missing_rules: item.criteria
        .filter((c) => c.status === 'additional_information_required')
        .map((c) => c.rule_label)
        .slice(0, 6),
    }))
  }, [focusedSlug, includeEligibilitySummary, latestEvaluation])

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

    const envelope = await requestMultilingualGuidance(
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
      : 'Verified RAG Fallback (Gemini Key Pending)'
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
      eyebrow={t.assistantPage.eyebrow}
      title={t.assistantPage.title}
      subtitle={t.assistantPage.subtitle}
      badge={focusedSlug ? `${badgeLabel} · ${focusedSlug}` : badgeLabel}
    >
      <div className="space-y-6">
        <PhaseNotice
          title={t.assistantPage.privacyTitle}
          description={
            isAuthenticated ? t.assistantPage.privacyAuthBody : t.assistantPage.privacyGuestBody
          }
        />

        {/* Server-side AI configuration status strip */}
        {statusInfo && (
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <StatusBadge tone={statusInfo.gemini_configured ? 'coral' : 'peach'}>
              <Cpu className="h-3.5 w-3.5" />
              <span>
                Gemini: {statusInfo.gemini_configured ? `Ready (${statusInfo.gemini_model})` : 'API Key Required'}
              </span>
            </StatusBadge>
            <StatusBadge tone={statusInfo.adaption_configured ? 'coral' : 'crimson'}>
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Adaption AI: {statusInfo.adaption_configured ? `Ready (${statusInfo.adaption_model})` : 'Optional Key Required'}
              </span>
            </StatusBadge>
            <StatusBadge tone="coral">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                PII Redaction &amp; Rate Limit ({statusInfo.rate_limit_requests}/
                {statusInfo.rate_limit_window_seconds}s)
              </span>
            </StatusBadge>
          </div>
        )}

        <EditorialCard surface="dark" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A52E36]/35 pb-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[#FF806A]" aria-hidden="true" />
              <span className="font-display text-sm font-bold tracking-wider text-[#FFE5DE]">
                {t.assistantPage.shellTitle} ({language.toUpperCase()})
              </span>
            </div>
            {conversation.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setConversation([])
                  setApiError('')
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#A52E36]/55 px-3 py-1 text-xs font-semibold text-[#FFB29D] hover:border-[#FF806A] hover:text-[#FFE5DE] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t.assistantPage.clearChat}</span>
              </button>
            )}
          </div>

          {/* Privacy & Provider Options */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#A52E36]/35 bg-[#351016] p-4 sm:grid-cols-2">
            <label className="flex items-start gap-2.5 text-xs text-[#FFE5DE] cursor-pointer">
              <input
                type="checkbox"
                checked={includeEligibilitySummary}
                disabled={!latestEvaluation || latestEvaluation.results.length === 0}
                onChange={(e) => setIncludeEligibilitySummary(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#FF806A]"
              />
              <span>
                {t.assistantPage.eligibilityToggleLabel}
                {(!latestEvaluation || latestEvaluation.results.length === 0) && (
                  <span className="block text-[11px] text-[#FFB29D]/65">
                    (Run Eligibility Checker first to attach anonymized criteria summary)
                  </span>
                )}
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-[#FFE5DE] cursor-pointer">
              <input
                type="checkbox"
                checked={includeAdaptionBrief}
                onChange={(e) => setIncludeAdaptionBrief(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#FF806A]"
              />
              <span>
                {t.assistantPage.adaptionToggleLabel}
                {statusInfo && !statusInfo.adaption_configured && (
                  <span className="block text-[11px] text-[#FFB29D]/75">
                    ({t.assistantPage.adaptionUnavailableHint})
                  </span>
                )}
              </span>
            </label>
          </div>

          {/* Suggested Questions */}
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFB29D]/75">
              {t.assistantPage.starterHeading}
            </p>
            <div className="flex flex-wrap gap-2">
              {t.assistantPage.suggestedPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void sendPrompt(prompt)}
                  className="rounded-full border border-[#A52E36]/55 bg-[#A52E36]/15 px-3.5 py-1.5 text-left text-xs text-[#FFB29D] transition-colors hover:border-[#FF806A] hover:text-[#FFE5DE] disabled:opacity-50 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation Thread */}
          <div className="max-h-[520px] space-y-5 overflow-y-auto pr-1">
            {renderedThread.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'citizen' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-3xl space-y-3 rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                    msg.role === 'citizen'
                      ? 'bg-[#A52E36] text-[#FFE5DE]'
                      : 'border border-[#A52E36]/45 bg-[#FFE5DE] text-[#351016]'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.content}</p>

                  {msg.providerNotice && (
                    <p className="rounded-xl border border-[#A52E36]/30 bg-[#351016]/5 px-3 py-2 text-xs text-[#A52E36]">
                      {msg.providerNotice}
                    </p>
                  )}

                  {msg.adaptionBrief && (
                    <div className="space-y-1 rounded-xl border border-[#A52E36]/35 bg-[#FFB29D]/25 p-3 text-xs text-[#351016]">
                      <p className="font-bold uppercase tracking-wider text-[#A52E36]">
                        {t.assistantPage.adaptionBriefHeading}
                      </p>
                      <p className="whitespace-pre-line leading-relaxed">{msg.adaptionBrief}</p>
                    </div>
                  )}

                  {msg.adaptionStatus === 'credential_required' && (
                    <p className="text-xs italic text-[#A52E36]">
                      Adaption AI brief was requested, but ADAPTION_API_KEY is not configured on FastAPI.
                    </p>
                  )}

                  {msg.actionSteps && msg.actionSteps.length > 0 && (
                    <div className="space-y-1.5 border-t border-[#A52E36]/20 pt-2.5 text-xs">
                      <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#A52E36]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{t.assistantPage.actionStepsHeading}</span>
                      </p>
                      <ul className="space-y-1 pl-4 text-[#351016]/90 list-disc">
                        {msg.actionSteps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {msg.citations && msg.citations.length > 0 && (
                    <div className="space-y-1.5 border-t border-[#A52E36]/20 pt-2.5 text-xs">
                      <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#A52E36]">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>{t.assistantPage.sourcesHeading}</span>
                      </p>
                      <div className="space-y-1.5">
                        {msg.citations.map((cit) => (
                          <div
                            key={`${cit.slug}-${cit.official_page_url}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A52E36]/25 bg-[#351016]/5 px-3 py-2"
                          >
                            <Link
                              to={`/schemes/${cit.slug}`}
                              className="font-semibold text-[#351016] hover:text-[#A52E36]"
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

                  <p
                    className={`pt-1 text-[10px] font-semibold uppercase tracking-wider ${
                      msg.role === 'citizen' ? 'text-[#FFB29D]' : 'text-[#A52E36]'
                    }`}
                  >
                    {msg.role === 'citizen'
                      ? 'Citizen'
                      : `${msg.engine ?? 'Verified Assistant'}${msg.modelUsed ? ` · ${msg.modelUsed}` : ''}`}{' '}
                    · {msg.timestamp}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-[#A52E36]/45 bg-[#FFE5DE]/90 px-4 py-3 text-xs font-semibold text-[#351016]">
                  Retrieving verified Supabase records and generating guidance...
                </div>
              </div>
            )}
          </div>

          {apiError && (
            <p
              role="alert"
              className="rounded-xl border border-[#E25454]/60 bg-[#E25454]/15 px-4 py-2.5 text-xs text-[#FFE5DE]"
            >
              {apiError}
            </p>
          )}

          <form onSubmit={handleSubmit} className="flex gap-3 border-t border-[#A52E36]/35 pt-4">
            <input
              type="text"
              value={input}
              maxLength={1200}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.assistantPage.inputPlaceholder}
              aria-label="Ask JANASATHI AI"
              className="flex-1 rounded-full border border-[#A52E36]/60 bg-[#351016] px-5 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FF806A] text-[#351016] transition-colors hover:bg-[#FFE5DE] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
