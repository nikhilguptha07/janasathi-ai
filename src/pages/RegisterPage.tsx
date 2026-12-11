import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, UserPlus } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useLanguage, useSession } from '../context/contextStore'

export function RegisterPage() {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const { startLocalGuestSession } = useSession()
  const [name, setName] = useState('')
  const [stateUt, setStateUt] = useState('')
  const [savedLocally, setSavedLocally] = useState(false)

  const handleDraftRegister = (e: FormEvent) => {
    e.preventDefault()
    startLocalGuestSession(name || 'Citizen Guest')
    setSavedLocally(true)
  }

  return (
    <PageShell
      eyebrow="Citizen Onboarding"
      title="Prepare your regional profile."
      subtitle="Set a display name and preferred language locally in Phase 1. Cloud account creation via Supabase Authentication arrives in Phase 2."
      badge="Guest-First Onboarding"
    >
      <div className="mx-auto max-w-3xl">
        <EditorialCard surface="dark" className="space-y-6">
          <div className="flex items-center gap-3">
            <UserPlus className="h-5 w-5 text-[#FF806A]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-[#FFE5DE]">
              Citizen Registration Blueprint
            </h2>
          </div>

          <PhaseNotice description="Phase 1 stores your optional display preferences in browser local storage only. Persistent account sync via Supabase PostgreSQL and Auth is planned for Phase 2." />

          <form onSubmit={handleDraftRegister} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                >
                  Preferred Name (Optional)
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Ananya Rao"
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-state"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                >
                  State / Union Territory
                </label>
                <input
                  id="reg-state"
                  type="text"
                  value={stateUt}
                  onChange={(e) => setStateUt(e.target.value)}
                  placeholder="e.g., Telangana, Maharashtra"
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                />
              </div>
            </div>

            <p className="text-xs text-[#FFB29D]/80">
              Active UI Language: <span className="font-semibold text-[#FFE5DE]">{language.toUpperCase()}</span>
            </p>

            {savedLocally && (
              <div
                role="status"
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#FF806A]/45 bg-[#A52E36]/25 p-4 text-sm text-[#FFE5DE] sm:flex-row sm:items-center"
              >
                <span>Local guest workspace initialized. No cloud credentials were transmitted.</span>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#FF806A] hover:underline cursor-pointer"
                >
                  <span>Open Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <MagneticButton type="submit" variant="primary">
                <span>Save Local Guest Profile</span>
              </MagneticButton>
              <Link
                to="/login"
                className="text-sm font-medium text-[#FFB29D] hover:text-[#FFE5DE]"
              >
                Already have a Phase 2 plan? Back to Login
              </Link>
            </div>
          </form>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
