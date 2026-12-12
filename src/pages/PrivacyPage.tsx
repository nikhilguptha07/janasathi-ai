import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'

export function PrivacyPage() {
  return (
    <PageShell
      eyebrow="Governance & Trust"
      title="Privacy by architectural default."
      subtitle="JANASATHI AI handles citizen profiles and document inspections with minimal retention and clear disclosure."
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <EditorialCard surface="light" className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#351016]">
            Zero Raw Document Retention &amp; PII Redaction
          </h2>
          <p className="text-sm leading-relaxed text-[#351016]/80">
            Uploaded PDF, JPG, and PNG files require explicit AI processing consent, are verified
            by file signature in server memory only, and are never persisted or logged. Personal
            identifiers such as Aadhaar, PAN, emails, and phone numbers are stripped before
            AI routing.
          </p>
        </EditorialCard>

        <EditorialCard surface="dark" className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
            Server-Side AI Keys &amp; Supabase RLS
          </h2>
          <p className="text-sm leading-relaxed text-[#FFB29D]/85">
            Gemini and Adaption AI credentials remain strictly inside FastAPI environment
            variables and are never bundled into the browser. Citizen profiles, saved schemes, and
            document checklists in Supabase PostgreSQL enforce user-isolated Row Level Security,
            while Guest Mode remains fully accessible without mandatory registration.
          </p>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
