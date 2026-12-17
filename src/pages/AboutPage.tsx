import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Compass, ExternalLink, ShieldCheck, Sparkles } from 'lucide-react'
import { EngravedIrisSpecimen } from '../components/brand/EngravedIrisArtwork'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { OFFICIAL_GOVERNMENT_PORTALS } from '../data/officialSources'

export function AboutPage() {
  return (
    <PageShell
      surface="porcelain"
      eyebrow="About Platform"
      title="JANASATHI AI — From Complexity to Clarity."
      subtitle="An independent civic discovery and preparation platform built to make verified Indian scholarship information accessible in English, Telugu, and Hindi."
      badge="Independent Citizen Guidance"
    >
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <EditorialCard surface="porcelain" className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#0B1528]">
              Why JANASATHI AI Exists
            </h2>
            <p className="text-base leading-relaxed text-[#0B1528]/80">
              Millions of Indian students miss eligible scholarships every year not from lack of merit, but due to fragmented circulars, technical eligibility terminology, and overlooked document requirements across portals.
            </p>
            <p className="text-base leading-relaxed text-[#0B1528]/80">
              JANASATHI AI combines deterministic eligibility rule verification, live Supabase scholarship registries, in-memory document readiness checks, and grounded multilingual AI guidance across English, Telugu, and Hindi—while directing applicants straight to official government websites for final submission.
            </p>
            <div className="pt-2">
              <MagneticButton to="/schemes" variant="primary" className="gap-2 text-xs">
                <span>Explore Verified Scholarships</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </MagneticButton>
            </div>
          </EditorialCard>

          <EditorialCard surface="porcelain" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B1528]">
              Architecture & Verification Principles
            </h2>
            <ul className="space-y-3 text-sm leading-relaxed text-[#0B1528]/80">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                <span>
                  <strong className="text-[#0B1528]">Deterministic Decisions:</strong> Eligibility and application readiness percentages are calculated deterministically against verified statutory rules—AI explains results without overriding rules.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                <span>
                  <strong className="text-[#0B1528]">Verified Grounding:</strong> Every recommendation cites official National Scholarship Portal, AP Jnanabhumi, AICTE, or Ministry URLs. Unknown deadlines are marked as unconfirmed rather than invented.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                <span>
                  <strong className="text-[#0B1528]">AI Assistance:</strong> Gemini multimodal intelligence and Adaption AI planning provide multilingual translations and actionable checklists when explicitly consented to.
                </span>
              </li>
            </ul>
          </EditorialCard>
        </div>

        <aside className="space-y-6 lg:col-span-5">
          <EditorialCard surface="navy" className="relative overflow-hidden space-y-4">
            <EngravedIrisSpecimen
              surface="navy"
              accentOpacity={0.14}
              className="pointer-events-none absolute -bottom-24 right-[-24px] h-64 w-64"
            />
            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#6EE7B7]">
                <ShieldCheck className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                <span>Important Disclosure</span>
              </div>
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                Independent Platform Disclaimer
              </h2>
              <p className="text-sm leading-relaxed text-[#F8FAFC]/80">
                JANASATHI AI (Team Abbc · Rack It Up 2026 Semifinal Edition) is an independent citizen-assistance software platform covering 25 verified Central and Andhra Pradesh scholarships. It is not affiliated with any ministry, does not accept official applications, and never guarantees government approval or disbursal.
              </p>
              <div className="border-t border-[#F8FAFC]/15 pt-4 text-xs text-[#F8FAFC]/75">
                Always verify final cutoffs and submit applications only through the linked official{' '}
                <code className="font-mono text-[#F8FAFC]">.gov.in</code> /{' '}
                <code className="font-mono text-[#F8FAFC]">.nic.in</code> portals.
              </div>
              <Link
                to="/privacy"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6EE7B7] underline decoration-[#34D399] underline-offset-4 hover:text-[#F8FAFC]"
              >
                <span>Read Privacy &amp; AI Data Handling</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </EditorialCard>

          <EditorialCard surface="porcelain" className="space-y-3">
            <h2 className="font-display text-base font-bold text-[#0B1528]">
              Verified Official Government Sources
            </h2>
            <ul className="divide-y divide-[#0B1528]/10 text-xs">
              {OFFICIAL_GOVERNMENT_PORTALS.map((portal) => (
                <li key={portal.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="font-semibold text-[#0B1528]">{portal.name}</p>
                    <p className="text-[11px] text-[#0B1528]/60">{portal.description}</p>
                  </div>
                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#047857] hover:underline"
                  >
                    <span>Portal</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </EditorialCard>
        </aside>
      </div>
    </PageShell>
  )
}
