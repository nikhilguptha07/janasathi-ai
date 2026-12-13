import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, ShieldCheck, UserCheck } from 'lucide-react'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useLanguage, useSession } from '../context/contextStore'
import { signInCitizen, supabaseBoundary } from '../services/supabaseClient'

interface LoginLocationState {
  from?: string
}

const INPUT_CLASS =
  'w-full min-h-[48px] rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-3 text-base text-[#0B1528] placeholder:text-[#0B1528]/45 transition-all focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20 focus:outline-none'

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
  const { t } = useLanguage()
  const { startLocalGuestSession } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const state = location.state as LoginLocationState | null
  const redirectTarget = state?.from && state.from !== '/login' ? state.from : '/dashboard'

  useEffect(() => {
    const id = window.setTimeout(() => {
      void import('./RegisterPage')
    }, 800)
    return () => window.clearTimeout(id)
  }, [])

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
    <>
      {/* Step 4: Citizen Login Heading & Notice */}
      <div data-genesis-step="heading" className="mt-5 space-y-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
          <span>{t.auth.loginBadge}</span>
        </p>
        <h1 className="font-editorial text-3xl font-bold leading-tight text-[#0B1528] sm:text-[34px]">
          {t.auth.loginHeading}
        </h1>
        <p className="text-sm leading-relaxed text-[#0B1528]/70">{t.auth.loginSubtitle}</p>
        {!supabaseBoundary.isConfigured && (
          <div className="pt-2">
            <PhaseNotice tone="warning" title={t.auth.supabaseMissingTitle}>
              {t.auth.supabaseMissingLogin}
            </PhaseNotice>
          </div>
        )}
      </div>

      {/* Step 5, 6, 7: Email Input, Password Control & Emerald Primary CTA */}
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div data-genesis-step="fields">
          <label htmlFor="login-email" className="block text-sm font-semibold text-[#0B1528]">
            {t.auth.emailLabel}
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.auth.emailPlaceholder}
            className={`mt-1.5 ${INPUT_CLASS}`}
          />
        </div>

        <div data-genesis-step="password" className="space-y-4">
          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-[#0B1528]">
              {t.auth.passwordLabel}
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.auth.passwordPlaceholder}
                className={`${INPUT_CLASS} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t.auth.hidePasswordAria : t.auth.showPasswordAria}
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
        </div>

        <div data-genesis-step="cta" className="pt-1">
          <MagneticButton
            type="submit"
            variant="primary"
            disabled={submitting}
            className="w-full gap-2 py-3 text-sm"
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? t.auth.signingInBtn : t.auth.signInBtn}</span>
          </MagneticButton>
        </div>
      </form>

      {/* Step 8: Registration Switch, Guest Exploration & Privacy Note */}
      <div data-genesis-step="footer" className="mt-5 space-y-4 border-t border-[#0B1528]/10 pt-5">
        <p className="text-center text-xs text-[#0B1528]/75">
          {t.auth.newCitizenPrompt}{' '}
          <Link
            to="/register"
            className="font-semibold text-[#047857] underline-offset-4 hover:underline"
          >
            {t.auth.createAccountLink}
          </Link>
        </p>

        <button
          type="button"
          onClick={handleGuestExplore}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:bg-[#047857]/[0.05] hover:text-[#047857] cursor-pointer"
        >
          <span>{t.auth.guestBtn}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-2 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.03] px-3.5 py-2.5 text-xs text-[#0B1528]/75">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
          <span>{t.auth.privacyNoteLogin}</span>
        </div>
      </div>
    </>
  )
}
