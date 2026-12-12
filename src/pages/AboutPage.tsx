import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'

export function AboutPage() {
  return (
    <PageShell
      surface="cream"
      eyebrow="About JANASATHI AI"
      title="From Complexity to Clarity."
      subtitle="Built for Rack It Up 2026 under AI for Everyday India—connecting citizens with verified public opportunities through multilingual civic intelligence."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <EditorialCard surface="cream" className="space-y-5 lg:col-span-7">
          <h2 className="font-display text-2xl font-extrabold text-[#351016]">
            Why We Built JANASATHI AI
          </h2>
          <p className="text-sm leading-relaxed text-[#351016]/85">
            Millions of eligible Indian citizens miss educational scholarships, welfare protections,
            and skill initiatives simply because notifications are scattered across ministries,
            written in dense bureaucratic prose, or unavailable in regional scripts.
          </p>
          <p className="text-sm leading-relaxed text-[#351016]/85">
            JANASATHI AI separates brand warmth (represented by the Iris emblem) from deterministic
            verification rigor, offering clear explanations without fabricating approvals or
            impersonating official government portals.
          </p>
          <div className="pt-2">
            <MagneticButton to="/schemes" variant="dark">
              <span>Explore Verified Schemes</span>
            </MagneticButton>
          </div>
        </EditorialCard>

        <EditorialCard surface="dark" className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
            Verified Full-Stack Architecture
          </h2>
          <ul className="space-y-2.5 text-sm text-[#FFB29D]/90">
            <li>• React + TypeScript + Vite editorial interface (English, Telugu, Hindi)</li>
            <li>• Python FastAPI deterministic rules &amp; AI orchestration gateway</li>
            <li>• Supabase PostgreSQL &amp; Auth with Row Level Security &amp; Guest Mode</li>
            <li>• Gemini 4 Hydrogen (`gemini-4-hydrogen`) for grounded RAG &amp; document intelligence</li>
            <li>• Adaption AI (`qwen3.5-397b`) failover &amp; personalized readiness planning</li>
          </ul>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
