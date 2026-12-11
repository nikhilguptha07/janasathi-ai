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
            Phase 1 Local-Only State
          </h2>
          <p className="text-sm leading-relaxed text-[#351016]/80">
            In Phase 1, your language preference, guest profile draft, saved scheme domains, and
            staged document filenames remain inside your own browser storage. Nothing is
            transmitted to external AI services or databases.
          </p>
        </EditorialCard>

        <EditorialCard surface="dark" className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
            Phase 2 Security Commitments
          </h2>
          <p className="text-sm leading-relaxed text-[#FFB29D]/85">
            When Python FastAPI, Supabase PostgreSQL, Gemini API, and Adaption AI are enabled in
            Phase 2, all AI model credentials remain strictly server-side, protected by explicit
            consent and row-level security policies.
          </p>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
