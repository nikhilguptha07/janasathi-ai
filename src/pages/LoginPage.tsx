import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, KeyRound, ShieldCheck, UserCheck } from 'lucide-react'
import { IrisLogo } from '../components/brand/IrisLogo'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useMotionPreference, useSession } from '../context/contextStore'
import { signInCitizen, supabaseBoundary } from '../services/supabaseClient'

interface LoginLocationState {
  from?: string
}

const INPUT_CLASS =
  'mt-2 w-full rounded-xl border border-[#A52E36]/30 bg-[#FFE5DE] px-4 py-3 text-sm text-[#351016] placeholder:text-[#351016]/45 focus:border-[#351016] focus:outline-none'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { prefersReducedMotion } = useMotionPreference()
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
    <div className="grid min-h-[calc(100vh-4.5rem)] w-full grid-cols-1 lg:grid-cols-12">
      {/* Left Split Visual Canvas — Deep Burgundy Iris Brand Stage */}
      <div className="editorial-hairline-grid relative flex flex-col justify-between overflow-hidden border-b border-[#A52E36]/35 bg-[#351016] px-6 py-12 text-[#FFE5DE] sm:px-10 lg:col-span-5 lg:border-b-0 lg:border-r lg:py-16">
        <div className="space-y-2">
          <StatusBadge tone="coral">
            {supabaseBoundary.isConfigured() ? 'Supabase Auth Active' : 'Supabase Config Pending'}
          </StatusBadge>
          <p className="pt-2 text-xs font-bold uppercase tracking-[0.22em] text-[#FFB29D]/80">
            JANASATHI AI · Citizen Access
          </p>
        </div>

        {/* Breathing Iris Emblem Stage */}
        <div className="relative my-10 flex flex-col items-center justify-center py-6">
          <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
            <div
              className={`absolute inset-0 rounded-full border border-[#A52E36]/60 ${
                prefersReducedMotion ? '' : 'animate-[spin_32s_linear_infinite]'
              }`}
            />
            <div
              className={`absolute inset-5 rounded-full border border-[#FFB29D]/30 ${
                prefersReducedMotion ? '' : 'animate-[spin_22s_linear_infinite_reverse]'
              }`}
            />
            <div className="flex h-28 w-28 items-center justify-center rounded-full border border-[#FF806A]/45 bg-[#351016]">
              <IrisLogo size={64} surface="dark" />
            </div>
          </div>
          <p className="mt-6 max-w-xs text-center font-display text-lg font-bold text-[#FFE5DE]">
            From Complexity to Clarity.
          </p>
          <p className="mt-1.5 max-w-xs text-center text-xs leading-relaxed text-[#FFB29D]/80">
            Row-level isolated profiles, saved scholarships, and persistent document readiness
            checklists.
          </p>
        </div>

        {/* Guest Mode Preserved */}
        <div className="space-y-3 border-t border-[#A52E36]/35 pt-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF806A]">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            <span>Guest Exploration Open</span>
          </div>
          <p className="text-xs leading-relaxed text-[#FFB29D]/80">
            No account needed to explore schemes, evaluate deterministic eligibility, or test
            multilingual AI guidance.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleGuestExplore}
              className="inline-flex items-center gap-2 rounded-full border border-[#FFB29D]/40 px-4 py-2 text-xs font-bold text-[#FFE5DE] transition-colors hover:border-[#FF806A] hover:text-[#FF806A] cursor-pointer"
            >
              <span>Browse Schemes as Guest</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <Link
              to="/eligibility"
              className="inline-flex items-center py-2 text-xs font-semibold text-[#FFB29D] hover:text-[#FF806A]"
            >
              Eligibility Checker →
            </Link>
          </div>
        </div>
      </div>

      {/* Right Split Form Surface — High-Contrast Soft Cream */}
      <div className="flex items-center justify-center bg-[#FFE5DE] px-6 py-12 text-[#351016] sm:px-12 lg:col-span-7 lg:py-16">
        <div className="w-full max-w-lg space-y-7">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#A52E36]">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span>Citizen Account Sign In</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold leading-tight text-[#351016] sm:text-4xl">
              Welcome back to your workspace.
            </h1>
            <p className="text-sm leading-relaxed text-[#351016]/75">
              Sign in with your registered email to synchronize your saved scholarships and personal
              checklist progress.
            </p>
          </div>

          <PhaseNotice
            surface="cream"
            title={supabaseBoundary.isConfigured() ? 'Supabase Security' : 'Configuration Notice'}
            description={
              state?.from
                ? `Sign in to open "${state.from}". ${supabaseStatusText}.`
                : supabaseStatusText
            }
          />

          {isAuthenticated ? (
            <div className="space-y-4 rounded-2xl border border-[#A52E36]/30 bg-[#FFB29D]/20 p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-[#351016]">
                <ShieldCheck className="h-4 w-4 text-[#A52E36]" />
                <span>Signed in as {citizenEmail}</span>
              </div>
              <MagneticButton to="/dashboard" variant="dark">
                <span>Open Citizen Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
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
                  className={INPUT_CLASS}
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#E25454] bg-[#E25454]/14 px-4 py-3 text-xs font-semibold text-[#A52E36]"
                >
                  {errorMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <MagneticButton type="submit" variant="dark" disabled={submitting} className="px-8">
                  <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                </MagneticButton>
                <Link
                  to="/register"
                  className="text-sm font-bold text-[#A52E36] underline-offset-4 hover:text-[#351016] hover:underline"
                >
                  Create citizen account →
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
