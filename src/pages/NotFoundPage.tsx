import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'

export function NotFoundPage() {
  return (
    <PageShell
      surface="porcelain"
      eyebrow="Navigation Notice"
      title="The requested page could not be found."
      subtitle="Return to the homepage or open the verified scholarship explorer to continue."
    >
      <EditorialCard surface="porcelain" className="max-w-xl">
        <p className="text-sm leading-relaxed text-[#0B1528]/75">
          Check the address bar or use one of the verified public destinations below.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <MagneticButton to="/" variant="primary" className="text-xs">
            Return Home
          </MagneticButton>
          <MagneticButton to="/schemes" variant="secondary" className="text-xs">
            Explore Schemes
          </MagneticButton>
        </div>
      </EditorialCard>
    </PageShell>
  )
}
