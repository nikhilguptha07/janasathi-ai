import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'

export function PrivacyPage() {
  return (
    <PageShell
      surface="cream"
      eyebrow="Governance & Trust"
      title="Privacy by architectural default."
      subtitle="JANASATHI AI handles citizen profiles and uploaded document inspections with zero raw retention, PII redaction, and explicit consent."
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <EditorialCard surface="cream" className="space-y-3">
          <h2 className="font-display text-xl font-extrabold text-[#351016]">
            Zero Raw Document Retention &amp; PII Redaction
          </h2>
          <p className="text-sm leading-relaxed text-[#351016]/80">
            Uploaded PDF, JPG, and PNG files require explicit AI processing consent, are verified
            by file signature in server memory only, and are never persisted or logged. Personal
            identifiers such as Aadhaar, PAN, emails, and phone numbers are stripped before external
            AI routing.
          </p>
        </EditorialCard>

        <EditorialCard surface="dark" className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
            Server-Side Secrets &amp; Supabase RLS
          </h2>
          <p className="text-sm leading-relaxed text-[#FFB29D]/85">
            Gemini and Adaption AI credentials remain strictly inside FastAPI server configuration
            and are never shipped to browser bundles. Citizen profiles, saved schemes, and document
            checklists in Supabase PostgreSQL enforce user-isolated Row Level Security while Guest
            Mode keeps core discovery open without login.
          </p>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
