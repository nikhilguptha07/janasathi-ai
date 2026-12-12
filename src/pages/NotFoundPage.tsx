import { PageShell } from '../components/layout/PageShell'
import { MagneticButton } from '../components/ui/MagneticButton'

export function NotFoundPage() {
  return (
    <PageShell
      surface="cream"
      eyebrow="404 · Route Not Found"
      title="This pathway does not exist."
      subtitle="Return to the JANASATHI AI homepage or open the Scheme Explorer to continue."
    >
      <div className="flex flex-wrap gap-4">
        <MagneticButton to="/" variant="dark">
          <span>Return Home</span>
        </MagneticButton>
        <MagneticButton to="/schemes" variant="outline-dark">
          <span>Explore Schemes</span>
        </MagneticButton>
      </div>
    </PageShell>
  )
}
