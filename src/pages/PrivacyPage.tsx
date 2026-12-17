import { Link } from 'react-router-dom'
import { ArrowRight, Database, FileLock2, Lock, ShieldCheck } from 'lucide-react'
import { EngravedCornerFlourish } from '../components/brand/EngravedIrisArtwork'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'

const PRIVACY_SECTIONS = [
  { id: 'guest-access', label: '01 · Public Guest Mode' },
  { id: 'auth-rls', label: '02 · Row-Level Security' },
  { id: 'document-retention', label: '03 · In-Memory Document Policy' },
  { id: 'ai-redaction', label: '04 · Server-Side AI Redaction' },
  { id: 'user-controls', label: '05 · Citizen Data Controls' },
] as const

export function PrivacyPage() {
  return (
    <PageShell
      surface="porcelain"
      eyebrow="Privacy & Data Protection"
      title="How JANASATHI AI Protects Citizen Information."
      subtitle="Strict data minimization, in-memory document checks, server-side PII redaction before AI requests, and authenticated Row-Level Security."
      badge="Privacy First"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Document Outline Anchor Sidebar */}
        <aside aria-label="Privacy policy sections" className="lg:col-span-4">
          <nav className="rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 lg:sticky lg:top-24">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
              Policy Document Index
            </p>
            <ul className="mt-3 space-y-1.5 text-xs">
              {PRIVACY_SECTIONS.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className="block rounded-lg px-3 py-2 font-semibold text-[#0B1528]/80 transition-colors hover:bg-[#047857]/[0.06] hover:text-[#047857]"
                  >
                    {sec.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {/* Main Policy Document */}
        <div className="space-y-6 lg:col-span-8">
          <section id="guest-access" className="scroll-mt-24">
            <EditorialCard surface="porcelain" className="space-y-3">
              <div className="flex items-center gap-2 text-[#047857]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#0B1528]">
                  01 · Public Guest Access Without Tracking Profiles
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#0B1528]/80">
                Citizens can browse all verified schemes, evaluate deterministic eligibility criteria, inspect required documents, compare up to 3 scholarships side-by-side, and ask questions in the AI Assistant without registering or creating personal accounts. Local guest drafts remain strictly in your browser storage.
              </p>
            </EditorialCard>
          </section>

          <section id="auth-rls" className="scroll-mt-24">
            <EditorialCard surface="porcelain" className="space-y-3">
              <div className="flex items-center gap-2 text-[#047857]">
                <Database className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#0B1528]">
                  02 · Authenticated Row-Level Security (RLS)
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#0B1528]/80">
                When you create a citizen account via Supabase Auth, profile details, saved schemes, and checklist progress are protected by PostgreSQL Row-Level Security policies scoped to your authenticated session JWT (
                <code className="font-mono text-xs text-[#0B1528]">auth.uid()</code>). Backend requests use only the publishable key plus your session JWT—no{' '}
                <code className="font-mono text-xs text-[#0B1528]">service_role</code> bypass exists.
              </p>
            </EditorialCard>
          </section>

          <section id="document-retention" className="scroll-mt-24">
            <EditorialCard surface="porcelain" className="space-y-3">
              <div className="flex items-center gap-2 text-[#047857]">
                <FileLock2 className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[#0B1528]">
                  03 · In-Memory Document Inspection &amp; Non-Retention
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#0B1528]/80">
                Uploaded PDF and image certificates are validated for file signature and size limits, then inspected strictly in memory only after explicit citizen consent. Raw files are never stored permanently on server disk, logged, or included inside exported PDF readiness reports. Aadhaar or bank passbook requirements use private local confirmation toggles rather than document uploads.
              </p>
            </EditorialCard>
          </section>

          <section id="ai-redaction" className="scroll-mt-24">
            <EditorialCard
              surface="navy"
              className="relative overflow-hidden space-y-3"
            >
              <EngravedCornerFlourish
                surface="navy"
                className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 opacity-20"
              />
              <div className="relative z-10 space-y-3">
                <div className="flex items-center gap-2 text-[#F8FAFC]">
                  <Lock className="h-5 w-5 text-[#34D399]" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                    04 · External AI Providers &amp; Automatic PII Redaction
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-[#F8FAFC]/80">
                  AI requests route exclusively through the FastAPI backend—API keys never ship to the browser. Before contacting Gemini or Adaption AI, the backend automatically redacts phone numbers, email addresses, Aadhaar numbers, PAN patterns, and sensitive tokens. Never upload Aadhaar cards, PAN cards, or banking credentials.
                </p>
                <div className="pt-1">
                  <Link
                    to="/settings"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6EE7B7] underline decoration-[#34D399] underline-offset-4 hover:text-[#F8FAFC]"
                  >
                    <span>Inspect Live System Diagnostics</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </EditorialCard>
          </section>

          <div
            id="user-controls"
            className="scroll-mt-24 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6"
          >
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1528]">
                05 · Manage Motion, Language, or Session Data
              </h2>
              <p className="mt-1 text-xs text-[#0B1528]/70">
                Clear local session storage, toggle reduced motion, or check backend connectivity anytime from Settings.
              </p>
            </div>
            <MagneticButton to="/settings" variant="primary" className="text-xs">
              Open Settings
            </MagneticButton>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
