import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, KeyRound, UserCheck } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useSession } from '../context/contextStore'

export function LoginPage() {
  const navigate = useNavigate()
  const { startLocalGuestSession, supabaseStatusText } = useSession()
  const [email, setEmail] = useState('')
  const [notice, setNotice] = useState('')

  const handlePhase1Submit = (e: FormEvent) => {
    e.preventDefault()
    setNotice(
      'Supabase Authentication will activate in Phase 2. You can continue immediately in Guest Mode with full access to all discovery and checklist tools.',
    )
  }

  const handleGuestContinue = () => {
    startLocalGuestSession('Citizen Guest')
    navigate('/dashboard')
  }

  return (
    <PageShell
      eyebrow="Citizen Access"
      title="Sign in or continue freely as a guest."
      subtitle="Essential scheme discovery, eligibility preparation, and document checklists remain accessible without compulsory registration."
      badge="Supabase Auth · Phase 2"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EditorialCard surface="dark" className="space-y-6">
            <div className="flex items-center gap-3">
              <KeyRound className="h-5 w-5 text-[#FF806A]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#FFE5DE]">
                Citizen Account Sign In
              </h2>
            </div>

            <PhaseNotice description={supabaseStatusText} />

            <form onSubmit={handlePhase1Submit} className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                >
                  Email or Phone Identifier
                </label>
                <input
                  id="login-email"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="citizen@example.in"
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                >
                  Passcode / OTP (Phase 2)
                </label>
                <input
                  id="login-password"
                  type="password"
                  placeholder="Enabled upon Supabase Auth activation"
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                />
              </div>

              {notice && (
                <p
                  role="status"
                  className="rounded-xl border border-[#FF806A]/45 bg-[#A52E36]/25 px-4 py-3 text-xs leading-relaxed text-[#FFE5DE]"
                >
                  {notice}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <MagneticButton type="submit" variant="secondary">
                  <span>Preview Sign-In Flow</span>
                </MagneticButton>
                <Link
                  to="/register"
                  className="text-sm font-medium text-[#FFB29D] underline-offset-4 hover:text-[#FF806A] hover:underline"
                >
                  Create citizen profile →
                </Link>
              </div>
            </form>
          </EditorialCard>
        </div>

        <div className="lg:col-span-5">
          <EditorialCard surface="light" className="flex h-full flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#351016] text-[#FF806A]">
                <UserCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#351016]">
                Immediate Guest Access
              </h2>
              <p className="text-sm leading-relaxed text-[#351016]/80">
                No account is required to explore government scheme domains, draft an eligibility
                profile, inspect document checklists, or track your civic journey locally in this browser.
              </p>
            </div>

            <div className="space-y-3 border-t border-[#A52E36]/20 pt-5">
              <button
                type="button"
                onClick={handleGuestContinue}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#351016] px-6 py-3.5 text-sm font-semibold text-[#FFE5DE] transition-colors hover:bg-[#A52E36] cursor-pointer"
              >
                <span>Continue as Guest to Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link
                to="/schemes"
                className="block text-center text-xs font-semibold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
              >
                Or jump straight to Scheme Explorer
              </Link>
            </div>
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
