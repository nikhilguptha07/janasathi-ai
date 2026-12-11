import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, KeyRound, UserCheck } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useSession } from '../context/contextStore'
import { signInCitizen, supabaseBoundary } from '../services/supabaseClient'

interface LoginLocationState {
  from?: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, citizenEmail, startLocalGuestSession, supabaseStatusText } = useSession()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const state = location.state as LoginLocationState | null
  const redirectTarget = state?.from && state.from !== '/login' ? state.from : '/dashboard'

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.')
      return
    }

    setSubmitting(true)
    const result = await signInCitizen(email, password)
    setSubmitting(false)

    if (!result.ok) {
      setErrorMsg(result.error ?? 'Unable to sign in.')
      return
    }

    navigate(redirectTarget, { replace: true })
  }

  const handleGuestExplore = () => {
    startLocalGuestSession('Citizen Guest')
    navigate('/schemes')
  }

  return (
    <PageShell
      eyebrow="Citizen Access"
      title="Sign in or explore freely as a guest."
      subtitle="Essential scheme discovery, eligibility checks, and document preparation stay open to guests. Sign in to unlock your protected Citizen Dashboard and sync bookmarks."
      badge={supabaseBoundary.isConfigured() ? 'Supabase Auth Active' : 'Supabase Env Required'}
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

            <PhaseNotice
              title={supabaseBoundary.isConfigured() ? 'Supabase Authentication' : 'Configuration Required'}
              description={
                state?.from
                  ? `Sign in to access protected route "${state.from}". ${supabaseStatusText}.`
                  : supabaseStatusText
              }
            />

            {isAuthenticated ? (
              <div className="space-y-4 rounded-2xl border border-[#FF806A]/45 bg-[#A52E36]/20 p-5">
                <p className="text-sm text-[#FFE5DE]">
                  You are currently signed in as{' '}
                  <span className="font-semibold">{citizenEmail}</span>.
                </p>
                <MagneticButton to="/dashboard" variant="primary">
                  <span>Open Citizen Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                  >
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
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
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#E25454]/60 bg-[#E25454]/15 px-4 py-3 text-xs leading-relaxed text-[#FFE5DE]"
                  >
                    {errorMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <MagneticButton type="submit" variant="primary" disabled={submitting}>
                    <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                  </MagneticButton>
                  <Link
                    to="/register"
                    className="text-sm font-medium text-[#FFB29D] underline-offset-4 hover:text-[#FF806A] hover:underline"
                  >
                    Create citizen account →
                  </Link>
                </div>
              </form>
            )}
          </EditorialCard>
        </div>

        <div className="lg:col-span-5">
          <EditorialCard surface="light" className="flex h-full flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#351016] text-[#FF806A]">
                <UserCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#351016]">
                Guest Access Preserved
              </h2>
              <p className="text-sm leading-relaxed text-[#351016]/80">
                No account is required to browse verified public schemes, check eligibility context,
                stage document checklists, or explore guidance tools.
              </p>
            </div>

            <div className="space-y-3 border-t border-[#A52E36]/20 pt-5">
              <button
                type="button"
                onClick={handleGuestExplore}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#351016] px-6 py-3.5 text-sm font-semibold text-[#FFE5DE] transition-colors hover:bg-[#A52E36] cursor-pointer"
              >
                <span>Continue as Guest to Schemes</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link
                to="/eligibility"
                className="block text-center text-xs font-semibold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
              >
                Or open Eligibility Checker as Guest
              </Link>
            </div>
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
