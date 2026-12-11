import { useState, type FormEvent } from 'react'
import { Send, Sparkles } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useLanguage } from '../context/contextStore'
import { requestMultilingualGuidance } from '../services/aiOrchestrator'
import type { AssistantPreviewMessage } from '../types'

const SAMPLE_PROMPTS = [
  'What documents are commonly needed for Central student scholarships?',
  'How do I verify an official Government of India scheme portal?',
  'Explain what to do if an application shows income certificate mismatch.',
] as const

export function AssistantPage() {
  const { language } = useLanguage()
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<AssistantPreviewMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Namaste! Welcome to the JANASATHI AI Assistant preview. In Phase 2, queries entered here route through Python FastAPI to Gemini API (multilingual clarity) and Adaption AI (personalized follow-up reasoning). You can test the conversation shell below.',
      language,
      timestamp: 'Phase 1 Ready',
      isPhase1Preview: true,
    },
  ])

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim()
    if (!trimmed) return

    const userMsg: AssistantPreviewMessage = {
      id: `u-${Date.now()}`,
      role: 'citizen',
      content: trimmed,
      language,
      timestamp: new Date().toLocaleTimeString(),
      isPhase1Preview: true,
    }

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setIsLoading(true)

    const envelope = await requestMultilingualGuidance({
      prompt: trimmed,
      language,
      contextRoute: '/assistant',
    })

    const assistantReply: AssistantPreviewMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      content:
        envelope.ok && envelope.data
          ? envelope.data.reply
          : `Phase 1 Architecture Preview (${language.toUpperCase()}): Live AI generation is intentionally offline until Phase 2 connects Python FastAPI + Gemini API + Adaption AI. Meanwhile, use Scheme Explorer and Official Government Sources in the footer to verify authentic circulars for: "${trimmed}".`,
      language,
      timestamp: new Date().toLocaleTimeString(),
      isPhase1Preview: !envelope.ok,
    }

    setMessages((prev) => [...prev, assistantReply])
    setIsLoading(false)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void sendPrompt(input)
  }

  return (
    <PageShell
      eyebrow="05 / AI Assistant"
      title="Multilingual guidance, built for clarity."
      subtitle="Structured conversational workspace prepared for Gemini API and Adaption AI orchestration via Python FastAPI."
      badge="Phase 1 UI Shell · Zero Exposed Keys"
    >
      <div className="space-y-6">
        <PhaseNotice description="Security Boundary: Gemini API and Adaption AI keys are never embedded in the frontend. Live conversational responses activate in Phase 2 when connected to the FastAPI backend." />

        <EditorialCard surface="dark" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A52E36]/35 pb-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-[#FF806A]" aria-hidden="true" />
              <span className="font-display text-sm font-bold tracking-wider text-[#FFE5DE]">
                JANASATHI CONVERSATION SHELL ({language.toUpperCase()})
              </span>
            </div>
            <span className="text-xs text-[#FFB29D]/75">Mode: Phase 1 Local Preview</span>
          </div>

          {/* Prompt Starters */}
          <div className="flex flex-wrap gap-2">
            {SAMPLE_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendPrompt(prompt)}
                className="rounded-full border border-[#A52E36]/55 bg-[#A52E36]/15 px-3.5 py-1.5 text-left text-xs text-[#FFB29D] transition-colors hover:border-[#FF806A] hover:text-[#FFE5DE] cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Thread */}
          <div className="max-h-[420px] space-y-4 overflow-y-auto pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'citizen' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'citizen'
                      ? 'bg-[#A52E36] text-[#FFE5DE]'
                      : 'border border-[#A52E36]/45 bg-[#FFE5DE] text-[#351016]'
                  }`}
                >
                  <p>{msg.content}</p>
                  <p
                    className={`mt-1.5 text-[10px] font-semibold uppercase tracking-wider ${
                      msg.role === 'citizen' ? 'text-[#FFB29D]' : 'text-[#A52E36]'
                    }`}
                  >
                    {msg.role === 'citizen' ? 'Citizen' : 'JANASATHI Preview'} · {msg.timestamp}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-3 border-t border-[#A52E36]/35 pt-4">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a scheme, document, or eligibility question..."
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
