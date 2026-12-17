import { Compass } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EmptyStatePanel } from '../components/ui/EmptyStatePanel'
import { MagneticButton } from '../components/ui/MagneticButton'

export function NotFoundPage() {
  return (
    <PageShell
      surface="porcelain"
      eyebrow="Error 404 · Route Notice"
      title="The requested page could not be found."
      subtitle="Verify the web address or continue directly to the homepage or Verified Scheme Explorer."
    >
      <EmptyStatePanel
        title="404 — Destination Unavailable"
        description="This route does not match an active JANASATHI AI page. All verified scholarship data remains accessible from Explorer."
        icon={<Compass className="h-5 w-5" aria-hidden="true" />}
        action={
          <>
            <MagneticButton to="/" variant="primary" className="text-xs">
              Return Home
            </MagneticButton>
            <MagneticButton to="/schemes" variant="secondary" className="text-xs">
              Explore Schemes
            </MagneticButton>
          </>
        }
      />
    </PageShell>
  )
}
