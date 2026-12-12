import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'

export function AboutPage() {
  return (
    <PageShell
      eyebrow="About JANASATHI AI"
      title="From Complexity to Clarity."
      subtitle="Built for Rack It Up 2026 under the theme AI for Everyday India—bridging citizens and verified public opportunities with dignity."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <EditorialCard surface="dark" className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold text-[#FFE5DE]">
            Why We Built JANASATHI AI
          </h2>
          <p className="text-sm leading-relaxed text-[#FFB29D]/90">
            Millions of eligible Indian citizens miss educational scholarships, welfare protections,
            and skill initiatives simply because notifications are scattered across ministries,
            written in dense bureaucratic prose, or unavailable in regional languages.
          </p>
          <p className="text-sm leading-relaxed text-[#FFB29D]/90">
            JANASATHI AI separates brand warmth (represented by the Iris emblem) from product
            rigor (our interactive intelligence core), offering clarity without fabricating promises
            or impersonating official government portals.
          </p>
          <div className="pt-2">
            <MagneticButton to="/schemes" variant="primary">
              <span>Explore Scheme Domains</span>
            </MagneticButton>
          </div>
        </EditorialCard>

        <EditorialCard surface="light" className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-[#351016]">
            Full-Stack Architecture
          </h2>
          <ul className="space-y-2.5 text-sm text-[#351016]/85">
            <li>• React + TypeScript + Vite editorial frontend (EN / TE / HI)</li>
            <li>• Python FastAPI deterministic rules &amp; AI orchestration gateway</li>
            <li>• Supabase PostgreSQL &amp; Auth with strict Row Level Security &amp; Guest Mode</li>
            <li>• Google Gemini (`gemini-4-hydrogen`) for grounded RAG &amp; document intelligence</li>
            <li>• Adaption AI (`qwen3.5-397b`) failover &amp; personalized readiness planning</li>
          </ul>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
