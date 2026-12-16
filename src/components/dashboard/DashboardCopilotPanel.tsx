import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ExternalLink, Send, Sparkles } from 'lucide-react'
import { FormattedProse } from '../ui/FormattedProse'
import { useLanguage, useSession } from '../../context/contextStore'
import { fetchAssistantStatus, sendAssistantMessage } from '../../services/apiClient'
import type {
  AssistantCitation,
  AssistantHistoryTurn,
  AssistantStatusResponse,
  EligibilitySummarySchemeContext,
} from '../../types'

interface CopilotMessage {
  id: string
  role: 'citizen' | 'assistant'
  content: string
  modelUsed?: string | null
  citations?: AssistantCitation[]
}

const COPILOT_SUGGESTIONS = [
  'Compare PM-USP CSSS Fresh vs Renewal criteria.',
  'What AP asset rules apply to Vidya Deevena (RTF)?',
] as const

export function DashboardCopilotPanel({
  embedded = false,
  onCollapse,
}: {
  embedded?: boolean
  onCollapse?: () => void
}) {
  const { language } = useLanguage()
  const { isAuthenticated, accessToken, latestEvaluation, savedSchemeSlugs } = useSession()
  const [messages, setMessages] = useState<CopilotMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [status, setStatus] = useState<AssistantStatusResponse | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetchAssistantStatus(controller.signal).then((res) => {
      if (!controller.signal.aborted && res.ok && res.data) {
        setStatus(res.data)
      }
    })
    return () => controller.abort()
  }, [])

  const evalSummary: EligibilitySummarySchemeContext[] | undefined = useMemo(() => {
    if (!latestEvaluation?.results.length) return undefined
    return latestEvaluation.results.slice(0, 6).map((s) => ({
      slug: s.slug,
      title: s.title,
      verdict: s.verdict,
      satisfied_count: s.satisfied_count,
      not_satisfied_count: s.not_satisfied_count,
      missing_info_count: s.missing_info_count,
      unmet_rules: s.criteria
        .filter((c) => c.status === 'not_satisfied')
        .map((c) => c.rule_label)
        .slice(0, 5),
      missing_rules: s.criteria
        .filter((c) => c.status === 'additional_information_required')
        .map((c) => c.rule_label)
        .slice(0, 5),
    }))
  }, [latestEvaluation])

  const sendQuery = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim()
    if (!prompt || sending) return

    const citizenTurn: CopilotMessage = {
      id: `cp-u-${Date.now()}`,
      role: 'citizen',
      content: prompt,
    }
    const history: AssistantHistoryTurn[] = messages.slice(-4).map((m) => ({
      role: m.role,
      content: m.content.slice(0, 600),
    }))

    setMessages((prev) => [...prev, citizenTurn])
    setInput('')
    setErrorMsg('')
    setSending(true)

    const res = await sendAssistantMessage(
      {
        message: prompt,
        language,
        history,
        scheme_slugs: savedSchemeSlugs.slice(0, 4),
        include_adaption_brief: false,
        eligibility_summary: evalSummary,
      },
      isAuthenticated && accessToken ? accessToken : undefined,
    )

    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? 'Could not reach Assistant API.')
      setSending(false)
      return
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `cp-a-${Date.now()}`,
        role: 'assistant',
        content: res.data!.reply,
        modelUsed: res.data!.model_used,
        citations: res.data!.citations,
      },
    ])
    setSending(false)
  }

  useEffect(() => {
    if (messages.length > 0 || sending) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [messages.length, sending])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void sendQuery(input)
  }

  return (
    <section
      aria-label="Ask JANASATHI AI"
      className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-[0_1px_2px_rgba(11,21,40,0.04)] sm:p-6 ${
        embedded ? 'h-full' : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#047857]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0B1528]">Ask JANASATHI AI</h2>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              to="/assistant"
              aria-label="Open full-screen AI Assistant"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
            >
              <span>Full chat</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {onCollapse && (
              <button
                type="button"
                onClick={onCollapse}
                className="text-xs font-medium text-[#0B1528]/60 hover:text-[#0B1528] cursor-pointer"
              >
                Hide
              </button>
            )}
          </div>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-[#0B1528]/65">
          Need help with a scholarship rule, document requirement, or official source (
          {status?.gemini_configured ? status.gemini_model : 'Verified RAG'})?
        </p>

        {/* Conversation Preview / Prompt Chips */}
        <div className="mt-4 max-h-48 space-y-2.5 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="space-y-2">
              {COPILOT_SUGGESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendQuery(q)}
                  className="w-full rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.02] px-3 py-2 text-left text-xs font-medium text-[#0B1528] transition-colors hover:border-[#047857] hover:bg-[#047857]/[0.05] cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-3 text-xs ${
                  m.role === 'citizen'
                    ? 'ml-6 bg-[#047857]/[0.1] font-medium text-[#0B1528]'
                    : 'border border-[#0B1528]/10 bg-[#0B1528]/[0.025] text-[#0B1528]'
                }`}
              >
                {m.role === 'citizen' ? (
                  <p>{m.content}</p>
                ) : (
                  <div className="space-y-2">
                    <FormattedProse text={m.content} className="text-xs text-[#0B1528]" />
                    {m.citations && m.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 border-t border-[#0B1528]/10 pt-2">
                        {m.citations.slice(0, 2).map((cit) => (
                          <a
                            key={cit.slug}
                            href={cit.official_page_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-[#0B1528]/14 px-2 py-0.5 font-semibold text-[#047857] hover:border-[#047857]"
                          >
                            <span className="max-w-[130px] truncate">{cit.title}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.04] px-3 py-2 text-xs text-[#0B1528]/80">
              <span className="h-2 w-2 rounded-full bg-[#047857]" />
              <span>Consulting verified scheme registry...</span>
            </div>
          )}

          {errorMsg && (
            <p className="rounded-xl border border-[#991B1B]/25 bg-[#B91C1C]/[0.06] px-3 py-2 text-xs font-semibold text-[#991B1B]">
              {errorMsg}
            </p>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 pt-3 border-t border-[#0B1528]/10">
        <div className="flex items-center gap-2">
          <label htmlFor="dash-copilot-input" className="sr-only">
            Ask Copilot a scholarship question
          </label>
          <input
            id="dash-copilot-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            className="h-10 min-w-0 flex-1 rounded-xl border border-[#0B1528]/16 bg-[#F8FAFC] px-3.5 text-xs text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message to AI Copilot"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#047857] text-[#F8FAFC] transition-colors hover:bg-[#065F46] disabled:opacity-45 cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </section>
  )
}
