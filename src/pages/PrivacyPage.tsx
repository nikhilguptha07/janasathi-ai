import { Link } from 'react-router-dom'
import { ArrowRight, Database, FileLock2, Lock, ShieldCheck } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'

export function PrivacyPage() {
  return (
    <PageShell
      surface="porcelain"
      eyebrow="Privacy & Data Protection"
      title="How JANASATHI AI Protects Citizen Information."
      subtitle="Strict minimization, in-memory document checks, PII redaction before AI requests, and authenticated Row-Level Security."
      badge="Privacy First"
    >
      <div className="grid gap-6 md:grid-cols-2">
        <EditorialCard surface="porcelain" className="space-y-3">
          <div className="flex items-center gap-2 text-[#047857]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0B1528]">
              Public Guest Access Without Tracking Profiles
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#0B1528]/80">
            Citizens can browse verified schemes, evaluate deterministic eligibility criteria, inspect required documents, and ask questions in the AI Assistant without registering or creating personal accounts. Local guest drafts remain strictly in your browser storage.
          </p>
        </EditorialCard>

        <EditorialCard surface="porcelain" className="space-y-3">
          <div className="flex items-center gap-2 text-[#047857]">
            <Database className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0B1528]">
              Authenticated Row-Level Security (RLS)
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#0B1528]/80">
            When you create a citizen account via Supabase Auth, profile details, saved schemes, and checklist progress are protected by PostgreSQL Row-Level Security policies scoped to your authenticated session JWT (`auth.uid()`). No citizen can access another citizen&apos;s data.
          </p>
        </EditorialCard>

        <EditorialCard surface="porcelain" className="space-y-3">
          <div className="flex items-center gap-2 text-[#047857]">
            <FileLock2 className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0B1528]">
              In-Memory Document Inspection &amp; Non-Retention
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#0B1528]/80">
            Uploaded PDF and image certificates are validated for file signature and size limits, then analyzed strictly in memory only after explicit citizen consent. Raw files are never stored permanently on server disk or logged. Only non-sensitive checklist readiness booleans may be saved if you choose to sync them.
          </p>
        </EditorialCard>

        <EditorialCard surface="navy" className="space-y-3">
          <div className="flex items-center gap-2 text-[#F8FAFC]">
            <Lock className="h-5 w-5 text-[#047857]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              External AI Providers &amp; PII Redaction
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#F8FAFC]/80">
            AI requests route exclusively through the FastAPI server—API credentials never ship in frontend code. Before contacting Gemini or Adaption AI, the backend automatically redacts phone numbers, email addresses, Aadhaar numbers, PAN patterns, and sensitive tokens. Never upload Aadhaar cards, PAN cards, or banking credentials.
          </p>
          <div className="pt-2">
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F8FAFC] underline decoration-[#047857] underline-offset-4"
            >
              <span>Inspect Live System Diagnostics</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </EditorialCard>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B1528]">
            Manage Motion, Language, or Session Data
          </h3>
          <p className="text-xs text-[#0B1528]/70">
            Clear local session storage or check backend connectivity anytime from Settings.
          </p>
        </div>
        <MagneticButton to="/settings" variant="primary" className="text-xs">
          Open Settings
        </MagneticButton>
      </div>
    </PageShell>
  )
}
