import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  ExternalLink,
  PanelRightClose,
  Send,
  Sparkles,
} from 'lucide-react'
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
  actionSteps?: string[]
}

const COPILOT_SUGGESTIONS = [
  'Compare PM-USP CSSS Fresh vs Renewal criteria.',
  'What AP asset rules apply to RTF & MTF?',
  'Which documents are mandatory for Saksham?',
] as const

export function DashboardCopilotPanel({ onCollapse }: { onCollapse: () => void }) {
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

    const assistantTurn: CopilotMessage = {
      id: `cp-a-${Date.now()}`,
      role: 'assistant',
      content: res.data.reply,
      modelUsed: res.data.model_used,
      citations: res.data.citations,
      actionSteps: res.data.action_steps,
    }
    setMessages((prev) => [...prev, assistantTurn])
    setSending(false)
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages.length, sending])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void sendQuery(input)
  }

  return (
    <aside
      aria-label="Workspace AI Copilot"
      className="flex flex-col overflow-hidden rounded-2xl border border-[#0B1528]/15 bg-[#F8FAFC] shadow-sm xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)]"
    >
      {/* Copilot Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#0B1528]/10 bg-[#0B1528] px-4 py-3.5 text-[#F8FAFC]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#047857] text-[#F8FAFC]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-[#F8FAFC]">
              AI Copilot
            </p>
            <p className="truncate text-xs text-[#F8FAFC]/65">
              {status?.gemini_configured
                ? `Grounded · ${status.gemini_model}`
                : 'Verified Registry RAG'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            to="/assistant"
            aria-label="Open full-screen AI Assistant"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#F8FAFC]/75 hover:bg-[#F8FAFC]/10 hover:text-[#F8FAFC]"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse AI Copilot panel"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#F8FAFC]/75 hover:bg-[#F8FAFC]/10 hover:text-[#F8FAFC] cursor-pointer"
          >
            <PanelRightClose className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Conversation Area */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 min-h-[260px] max-h-[420px]">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.03] p-3.5 text-xs leading-relaxed text-[#0B1528]/80">
              Ask about any of your saved schemes, rule cutoffs, or certificate requirements in{' '}
              <strong>{language.toUpperCase()}</strong>.
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
              Suggested Questions
            </p>
            <div className="space-y-2">
              {COPILOT_SUGGESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendQuery(q)}
                  className="w-full rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] px-3 py-2 text-left text-xs font-medium text-[#0B1528] transition-colors hover:border-[#047857] hover:bg-[#047857]/[0.05] cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-3 text-xs ${
                  m.role === 'citizen'
                    ? 'ml-6 bg-[#0B1528] text-[#F8FAFC]'
                    : 'mr-2 border border-[#0B1528]/12 bg-[#F8FAFC] text-[#0B1528]'
                }`}
              >
                {m.role === 'citizen' ? (
                  <p className="leading-relaxed">{m.content}</p>
                ) : (
                  <div className="space-y-2.5">
                    {m.modelUsed && (
                      <span className="inline-block rounded bg-[#047857] px-2 py-0.5 text-xs font-semibold text-[#F8FAFC]">
                        {m.modelUsed}
                      </span>
                    )}
                    <FormattedProse text={m.content} className="text-xs text-[#0B1528]" />

                    {m.actionSteps && m.actionSteps.length > 0 && (
                      <div className="border-t border-[#0B1528]/10 pt-2">
                        <p className="font-semibold text-[#047857]">Next Steps:</p>
                        <ul className="mt-1 space-y-1 text-[#0B1528]/80">
                          {m.actionSteps.slice(0, 3).map((step, i) => (
                            <li key={i}>• {step}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {m.citations && m.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 border-t border-[#0B1528]/10 pt-2">
                        {m.citations.slice(0, 2).map((cit) => (
                          <a
                            key={cit.slug}
                            href={cit.official_page_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-[#0B1528]/15 px-2 py-1 font-semibold text-[#047857] hover:border-[#047857]"
                          >
                            <span className="max-w-[140px] truncate">{cit.title}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {sending && (
          <div className="flex items-center gap-2 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.03] px-3 py-2 text-xs text-[#0B1528]/75">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#047857]" />
            <span>Checking verified records...</span>
          </div>
        )}

        {errorMsg && (
          <p className="rounded-xl border border-[#0B1528] bg-[#0B1528]/[0.05] px-3 py-2 text-xs font-semibold text-[#0B1528]">
            {errorMsg}
          </p>
        )}
        <div ref={endRef} />
      </div>

      {/* Functional Composer */}
      <form onSubmit={handleSubmit} className="border-t border-[#0B1528]/10 bg-[#F8FAFC] p-3">
        <div className="flex items-center gap-2">
          <label htmlFor="dash-copilot-input" className="sr-only">
            Ask Copilot a scholarship question
          </label>
          <input
            id="dash-copilot-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Copilot..."
            className="h-10 flex-1 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3 text-xs text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message to AI Copilot"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#047857] text-[#F8FAFC] transition-colors hover:bg-[#047857]/90 disabled:opacity-45 cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </aside>
  )
}
