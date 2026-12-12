import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, KeyRound, ShieldCheck, UserCheck } from 'lucide-react'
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
  'w-full rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-3 text-sm text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none'

function formatAuthMessage(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower.includes('email not confirmed')) {
    return 'Email confirmation required. Check your inbox and click the confirmation link before signing in.'
  }
  if (lower.includes('invalid login credentials')) {
    return 'Invalid email or password. Verify your credentials or confirm your email if you registered recently.'
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Authentication rate limit reached. Wait a moment before retrying.'
  }
  if (lower.includes('fetch') || lower.includes('network')) {
    return 'Network connection error while contacting Supabase authentication. Check internet connectivity and retry.'
  }
  return raw
}

export function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { startLocalGuestSession } = useSession()
  const { prefersReducedMotion } = useMotionPreference()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
      setErrorMsg(formatAuthMessage(result.error ?? 'Unable to sign in.'))
      return
    }

    navigate(redirectTarget, { replace: true })
  }

  const handleGuestExplore = () => {
    startLocalGuestSession('Citizen Guest')
    navigate('/schemes')
  }

  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-[#F8FAFC] text-[#0B1528] lg:grid lg:grid-cols-12">
      {/* Desktop Left Panel: Royal Midnight Navy + Procedural Emerald Iris */}
      <div className="hairline-grid-dark relative flex flex-col justify-between overflow-hidden bg-[#0B1528] px-6 py-10 text-[#F8FAFC] sm:px-10 lg:col-span-5 lg:min-h-[calc(100vh-4.25rem)] lg:px-12 lg:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 30% 35%, rgba(4, 120, 87, 0.22) 0%, rgba(11, 21, 40, 0) 65%)',
          }}
        />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5 text-[#F8FAFC] lg:hidden">
            <IrisLogo size={36} variant="navy" />
            <span className="font-display text-sm font-bold tracking-[0.08em]">JANASATHI AI</span>
          </Link>

          <div className="mt-8 hidden lg:flex lg:justify-center lg:py-4">
            <div className="relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-full border border-[#047857]/45 bg-[#0B1528] shadow-[0_0_70px_rgba(4,120,87,0.28)]">
              <div
                className={`pointer-events-none absolute inset-2 z-10 rounded-full border border-dashed border-[#F8FAFC]/25 ${
                  prefersReducedMotion ? '' : 'animate-[spin_36s_linear_infinite]'
                }`}
              />
              <img
                src="/assets/visuals/sculptural-iris.webp"
                alt="JANASATHI AI sculptural translucent emerald iris artwork"
                className="h-full w-full scale-105 object-cover"
              />
            </div>
          </div>

          <div className="mt-6 lg:mt-4">
            <StatusBadge tone="emerald">Citizen Portal Access</StatusBadge>
            <h1 className="mt-4 font-editorial text-4xl font-bold leading-tight text-[#F8FAFC] sm:text-5xl">
              Discover opportunities tailored to your profile.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#F8FAFC]/75 sm:text-base">
              Sign in to sync bookmarked Central and Andhra Pradesh scholarships, document checklists, and evaluation progress across devices.
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-8 border-t border-[#F8FAFC]/12 pt-6">
          <p className="text-xs leading-relaxed text-[#F8FAFC]/65">
            No account needed to browse or check eligibility. You can explore every public feature as a guest right away.
          </p>
          <button
            type="button"
            onClick={handleGuestExplore}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#F8FAFC]/25 px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
          >
            <span>Browse Schemes as Guest</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Right Panel: Porcelain Centered Form */}
      <div className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7 lg:py-16">
        <div className="w-full max-w-md space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#047857]">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#0B1528] sm:text-3xl">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-[#0B1528]/70">
              Sign in with your Supabase verified citizen account to access your private workspace.
            </p>
          </div>

          {!supabaseBoundary.isConfigured && (
            <PhaseNotice tone="warning" title="Supabase Configuration Missing">
              Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY locally to sign in with Supabase Auth.
            </PhaseNotice>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-6 shadow-sm sm:p-8">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-[#0B1528]">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="citizen@example.in"
                className={`mt-1.5 ${INPUT_CLASS}`}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-[#0B1528]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${INPUT_CLASS} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#0B1528]/60 hover:bg-[#0B1528]/10 hover:text-[#0B1528] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[#0B1528] bg-[#0B1528]/[0.05] px-4 py-3 text-xs font-semibold text-[#0B1528]"
              >
                {errorMsg}
              </div>
            )}

            <div className="space-y-3 pt-1">
              <MagneticButton
                type="submit"
                variant="primary"
                disabled={submitting}
                className="w-full gap-2 py-3 text-sm"
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
              </MagneticButton>

              <p className="text-center text-xs text-[#0B1528]/75">
                New citizen?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[#047857] underline-offset-4 hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </form>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.03] px-4 py-3 text-xs text-[#0B1528]/75">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
            <span>
              Protected by Row-Level Security (RLS). Your saved schemes and checklist states belong exclusively to your account.
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
