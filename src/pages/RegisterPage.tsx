import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, ShieldCheck, UserPlus } from 'lucide-react'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useLanguage, useSession } from '../context/contextStore'
import { signUpCitizen, supabaseBoundary } from '../services/supabaseClient'
import { updateCitizenProfile } from '../services/apiClient'

const INPUT_CLASS =
  'w-full min-h-[48px] rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-3 text-base text-[#0B1528] placeholder:text-[#0B1528]/45 transition-all focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20 focus:outline-none'

function formatRegistrationError(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email already exists. Try signing in instead.'
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Email confirmation rate limit reached. Please wait briefly before trying again.'
  }
  if (lower.includes('fetch') || lower.includes('network')) {
    return 'Network failure reaching Supabase Auth. Verify your internet connection and retry.'
  }
  return raw
}

export function RegisterPage() {
  const navigate = useNavigate()
  const { language, t } = useLanguage()
  const { startLocalGuestSession } = useSession()
  const [fullName, setFullName] = useState('')
  const [stateUt, setStateUt] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [confirmationNotice, setConfirmationNotice] = useState('')

  useEffect(() => {
    const id = window.setTimeout(() => {
      void import('./LoginPage')
    }, 800)
    return () => window.clearTimeout(id)
  }, [])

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
      fullName: fullName.trim() || 'Citizen',
      stateOrUt: stateUt.trim(),
      preferredLanguage: language,
    })

    if (!result.ok) {
      setSubmitting(false)
      setErrorMsg(formatRegistrationError(result.error ?? 'Registration could not be completed.'))
      return
    }

    if (result.session?.access_token) {
      await updateCitizenProfile(result.session.access_token, {
        full_name: fullName.trim() || 'Citizen',
        preferred_language: language,
        state_or_ut: stateUt.trim(),
        district: '',
        age_band: '',
        occupation: '',
      })
      setSubmitting(false)
      navigate('/dashboard', { replace: true })
      return
    }

    setSubmitting(false)
    if (result.needsEmailConfirmation) {
      setConfirmationNotice(
        'Account created! Check your inbox to confirm your email address before signing in.',
      )
      return
    }

    navigate('/login')
  }

  return (
    <>
      {/* Step 4: Citizen Registration Heading & Notices */}
      <div data-genesis-step="heading" className="mt-5 space-y-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
          <span>{t.auth.registerBadge}</span>
        </p>
        <h1 className="font-editorial text-3xl font-bold leading-tight text-[#0B1528] sm:text-[34px]">
          {t.auth.registerHeading}
        </h1>
        <p className="text-sm leading-relaxed text-[#0B1528]/70">{t.auth.registerSubtitle}</p>
        {(!supabaseBoundary.isConfigured || confirmationNotice) && (
          <div className="space-y-3 pt-2">
            {!supabaseBoundary.isConfigured && (
              <PhaseNotice tone="warning" title={t.auth.supabaseMissingTitle}>
                {t.auth.supabaseMissingRegister}
              </PhaseNotice>
            )}
            {confirmationNotice && (
              <PhaseNotice tone="info" title="Email Confirmation Required">
                {confirmationNotice}
              </PhaseNotice>
            )}
          </div>
        )}
      </div>

      {/* Step 5, 6, 7: Name, State, Email, Password & Emerald CTA */}
      <form onSubmit={handleRegister} noValidate className="mt-5 space-y-4">
        <div data-genesis-step="fields" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-semibold text-[#0B1528]">
                {t.auth.fullNameLabel}
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.auth.fullNamePlaceholder}
                className={`mt-1.5 ${INPUT_CLASS}`}
              />
            </div>

            <div>
              <label htmlFor="reg-state" className="block text-sm font-semibold text-[#0B1528]">
                {t.auth.stateLabel}
              </label>
              <input
                id="reg-state"
                type="text"
                value={stateUt}
                onChange={(e) => setStateUt(e.target.value)}
                placeholder={t.auth.statePlaceholder}
                className={`mt-1.5 ${INPUT_CLASS}`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-semibold text-[#0B1528]">
              {t.auth.emailLabel}
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder}
              className={`mt-1.5 ${INPUT_CLASS}`}
            />
          </div>
        </div>

        <div data-genesis-step="password" className="space-y-4">
          <div>
            <label htmlFor="reg-password" className="block text-sm font-semibold text-[#0B1528]">
              {t.auth.passwordLabel}
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.auth.registerPasswordPlaceholder}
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
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? t.auth.creatingAccountBtn : t.auth.createAccountBtn}</span>
          </MagneticButton>
        </div>
      </form>

      {/* Step 8: Sign In Switch, Guest Exploration & Privacy Note */}
      <div data-genesis-step="footer" className="mt-5 space-y-4 border-t border-[#0B1528]/10 pt-5">
        <p className="text-center text-xs text-[#0B1528]/75">
          {t.auth.existingCitizenPrompt}{' '}
          <Link
            to="/login"
            className="font-semibold text-[#047857] underline-offset-4 hover:underline"
          >
            {t.auth.signInLink}
          </Link>
        </p>

        <button
          type="button"
          onClick={() => {
            startLocalGuestSession('Citizen Guest')
            navigate('/schemes')
          }}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:bg-[#047857]/[0.05] hover:text-[#047857] cursor-pointer"
        >
          <span>{t.auth.guestBtn}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-2 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.03] px-3.5 py-2.5 text-xs text-[#0B1528]/75">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
          <span>{t.auth.privacyNoteRegister}</span>
        </div>
      </div>
    </>
  )
}
