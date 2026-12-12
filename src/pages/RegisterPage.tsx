import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ShieldCheck, UserPlus } from 'lucide-react'
import { IrisLogo } from '../components/brand/IrisLogo'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import { signUpCitizen, supabaseBoundary } from '../services/supabaseClient'
import { updateCitizenProfile } from '../services/apiClient'

const INPUT_CLASS =
  'mt-2 w-full rounded-xl border border-[#A52E36]/30 bg-[#FFE5DE] px-4 py-3 text-sm text-[#351016] placeholder:text-[#351016]/45 focus:border-[#351016] focus:outline-none'

export function RegisterPage() {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const { supabaseStatusText, refreshCitizenWorkspace } = useSession()

  const [fullName, setFullName] = useState('')
  const [stateUt, setStateUt] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [confirmationNotice, setConfirmationNotice] = useState('')

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setConfirmationNotice('')

    if (!email.trim() || password.length < 6) {
      setErrorMsg('Provide a valid email address and a password of at least 6 characters.')
      return
    }

    setSubmitting(true)
    const result = await signUpCitizen({
      email,
      password,
      fullName,
      stateOrUt: stateUt,
      preferredLanguage: language,
    })

    if (!result.ok) {
      setSubmitting(false)
      setErrorMsg(result.error ?? 'Registration failed.')
      return
    }

    if (result.session?.access_token) {
      await updateCitizenProfile(result.session.access_token, {
        full_name: fullName.trim(),
        preferred_language: language,
        state_or_ut: stateUt.trim(),
        district: '',
        age_band: '',
        occupation: '',
      })
      await refreshCitizenWorkspace()
      setSubmitting(false)
      navigate('/dashboard', { replace: true })
      return
    }

    setSubmitting(false)
    if (result.possibleExistingAccount) {
      setConfirmationNotice(
        'An account with this email may already exist. Check your inbox or sign in via Login.',
      )
    } else if (result.needsEmailConfirmation) {
      setConfirmationNotice(
        'Account created! Check your inbox to confirm your email address before signing in.',
      )
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-4.5rem)] w-full grid-cols-1 lg:grid-cols-12">
      {/* Left Split Visual Canvas — Deep Burgundy Iris Showcase */}
      <div className="editorial-hairline-grid relative flex flex-col justify-between overflow-hidden border-b border-[#A52E36]/35 bg-[#351016] px-6 py-12 text-[#FFE5DE] sm:px-10 lg:col-span-5 lg:border-b-0 lg:border-r lg:py-16">
        <div className="space-y-2">
          <StatusBadge tone="coral">
            {supabaseBoundary.isConfigured() ? 'Supabase Auth Active' : 'Supabase Config Pending'}
          </StatusBadge>
          <p className="pt-2 text-xs font-bold uppercase tracking-[0.22em] text-[#FFB29D]/80">
            JANASATHI AI · Onboarding
          </p>
        </div>

        <div className="relative my-10 flex flex-col items-center justify-center py-6">
          <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
            <div
              className={`absolute inset-0 rounded-full border border-[#FF806A]/45 ${
                prefersReducedMotion ? '' : 'animate-[spin_36s_linear_infinite]'
              }`}
            />
            <div
              className={`absolute inset-6 rounded-full border border-[#FFB29D]/30 ${
                prefersReducedMotion ? '' : 'animate-[spin_24s_linear_infinite_reverse]'
              }`}
            />
            <div className="flex h-28 w-28 items-center justify-center rounded-full border border-[#A52E36] bg-[#351016]">
              <IrisLogo size={64} surface="dark" />
            </div>
          </div>
          <p className="mt-6 max-w-xs text-center font-display text-lg font-bold text-[#FFE5DE]">
            Intelligence designed for every citizen.
          </p>
        </div>

        <div className="space-y-2.5 border-t border-[#A52E36]/35 pt-6 text-xs text-[#FFB29D]/85">
          <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#FF806A]">
            <ShieldCheck className="h-4 w-4" />
            <span>Citizen Privacy Commitment</span>
          </div>
          <p className="leading-relaxed">
            Your email, language script ({language.toUpperCase()}), and saved readiness checklists
            stay strictly protected by PostgreSQL Row Level Security.
          </p>
        </div>
      </div>

      {/* Right Split Form Surface — Soft Cream */}
      <div className="flex items-center justify-center bg-[#FFE5DE] px-6 py-12 text-[#351016] sm:px-12 lg:col-span-7 lg:py-16">
        <div className="w-full max-w-xl space-y-7">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#A52E36]">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Citizen Account Registration</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold leading-tight text-[#351016] sm:text-4xl">
              Create your persistent workspace.
            </h1>
            <p className="text-sm leading-relaxed text-[#351016]/75">
              Save verified Andhra Pradesh &amp; Central scholarships, prepare mandatory documents,
              and sync milestones across devices.
            </p>
          </div>

          <PhaseNotice surface="cream" title="Authentication Status" description={supabaseStatusText} />

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
                >
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Ananya Rao"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="reg-state"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
                >
                  State / Union Territory
                </label>
                <input
                  id="reg-state"
                  type="text"
                  value={stateUt}
                  onChange={(e) => setStateUt(e.target.value)}
                  placeholder="e.g., Andhra Pradesh"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
                >
                  Email Address
                </label>
                <input
                  id="reg-email"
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
                  htmlFor="reg-password"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#A52E36]"
                >
                  Password (min 6 characters)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-xl border border-[#E25454] bg-[#E25454]/14 px-4 py-3 text-xs font-semibold text-[#A52E36]"
              >
                {errorMsg}
              </p>
            )}

            {confirmationNotice && (
              <div
                role="status"
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#A52E36]/35 bg-[#FFB29D]/30 p-4 text-sm font-medium text-[#351016] sm:flex-row sm:items-center"
              >
                <span>{confirmationNotice}</span>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 font-bold text-[#A52E36] hover:underline"
                >
                  <span>Go to Login</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <MagneticButton type="submit" variant="dark" disabled={submitting} className="px-8">
                <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              </MagneticButton>
              <Link
                to="/login"
                className="text-sm font-bold text-[#A52E36] underline-offset-4 hover:text-[#351016] hover:underline"
              >
                Already registered? Sign in →
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
