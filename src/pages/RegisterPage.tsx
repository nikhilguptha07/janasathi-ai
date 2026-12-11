import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, UserPlus } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useLanguage, useSession } from '../context/contextStore'
import { signUpCitizen, supabaseBoundary } from '../services/supabaseClient'
import { updateCitizenProfile } from '../services/apiClient'

export function RegisterPage() {
  const navigate = useNavigate()
  const { language } = useLanguage()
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
    <PageShell
      eyebrow="Citizen Onboarding"
      title="Create your citizen account."
      subtitle="Register with Supabase Authentication to persist your regional profile, bookmarked schemes, and application progress."
      badge={supabaseBoundary.isConfigured() ? 'Supabase Auth Active' : 'Supabase Env Required'}
    >
      <div className="mx-auto max-w-3xl">
        <EditorialCard surface="dark" className="space-y-6">
          <div className="flex items-center gap-3">
            <UserPlus className="h-5 w-5 text-[#FF806A]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-[#FFE5DE]">
              Citizen Registration
            </h2>
          </div>

          <PhaseNotice description={supabaseStatusText} />

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                >
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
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

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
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
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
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
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                />
              </div>
            </div>

            <p className="text-xs text-[#FFB29D]/80">
              Preferred UI Language:{' '}
              <span className="font-semibold text-[#FFE5DE]">{language.toUpperCase()}</span>
            </p>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-xl border border-[#E25454]/60 bg-[#E25454]/15 px-4 py-3 text-xs leading-relaxed text-[#FFE5DE]"
              >
                {errorMsg}
              </p>
            )}

            {confirmationNotice && (
              <div
                role="status"
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#FF806A]/45 bg-[#A52E36]/25 p-4 text-sm text-[#FFE5DE] sm:flex-row sm:items-center"
              >
                <span>{confirmationNotice}</span>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#FF806A] hover:underline"
                >
                  <span>Go to Login</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <MagneticButton type="submit" variant="primary" disabled={submitting}>
                <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              </MagneticButton>
              <Link to="/login" className="text-sm font-medium text-[#FFB29D] hover:text-[#FFE5DE]">
                Already registered? Sign In
              </Link>
              <Link
                to="/schemes"
                className="text-xs font-semibold uppercase tracking-wider text-[#FF806A] hover:underline"
              >
                Explore as Guest
              </Link>
            </div>
          </form>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
