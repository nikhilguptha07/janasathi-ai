import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Loader2, UserCheck } from 'lucide-react'
import {
  AuthErrorAlert,
  AuthFormFooter,
  AuthPasswordField,
  AuthTextField,
} from '../components/auth/AuthFieldControls'
import { resolveSafePostAuthTarget } from '../components/auth/authNavigation'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useLanguage, useSession } from '../context/contextStore'
import { signInCitizen, supabaseBoundary } from '../services/supabaseClient'

interface LoginLocationState {
  from?: string
}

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
    return 'Network connection error while verifying your account. Check connectivity and retry.'
  }
  return raw
}

export function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { language, t } = useLanguage()
  const { startLocalGuestSession, syncAuthSession, authError, clearAuthError } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const state = location.state as LoginLocationState | null
  const redirectTarget = resolveSafePostAuthTarget(state?.from)
  const isIndic = language === 'te' || language === 'hi'
  const displayedError = errorMsg || authError || ''

  useEffect(() => {
    const id = window.setTimeout(() => {
      void import('./RegisterPage')
    }, 800)
    return () => window.clearTimeout(id)
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    clearAuthError()

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.')
      return
    }

    setSubmitting(true)
    const result = await signInCitizen(email, password)
    if (!result.ok) {
      setSubmitting(false)
      setErrorMsg(formatAuthMessage(result.error ?? 'Unable to sign in.'))
      return
    }

    if (result.session) {
      const outcome = await syncAuthSession(result.session)
      setSubmitting(false)
      if (outcome.otpRequired && !outcome.sessionVerified) {
        navigate('/verify-otp', {
          replace: true,
          state: { from: redirectTarget, skipIrisGenesis: true },
        })
        return
      }
      if (!outcome.authenticated) {
        return
      }
    } else {
      setSubmitting(false)
    }

    navigate(redirectTarget, { replace: true })
  }

  const handleGuestExplore = () => {
    startLocalGuestSession('Citizen Guest')
    navigate('/schemes')
  }

  const emailInvalid = Boolean(errorMsg && !email.trim())
  const passwordInvalid = Boolean(errorMsg && !password)

  return (
    <>
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
          <span>{t.auth.loginBadge}</span>
        </p>
        <h1
          className={`font-bold tracking-tight text-[#0B1528] ${
            isIndic
              ? 'font-display text-2xl sm:text-3xl'
              : 'font-editorial text-3xl sm:text-[38px] leading-[1.08]'
          }`}
        >
          {t.auth.loginHeading}
        </h1>
        <p className="text-sm leading-relaxed text-[#0B1528]/68">{t.auth.loginSubtitle}</p>

        {!supabaseBoundary.isConfigured && (
          <div className="pt-2">
            <PhaseNotice tone="warning" title={t.auth.supabaseMissingTitle}>
              {t.auth.supabaseMissingLogin}
            </PhaseNotice>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <AuthTextField
          id="login-email"
          label={t.auth.emailLabel}
          type="email"
          value={email}
          onChange={setEmail}
          placeholder={t.auth.emailPlaceholder}
          autoComplete="email"
          required
          invalid={emailInvalid}
        />

        <AuthPasswordField
          id="login-password"
          label={t.auth.passwordLabel}
          value={password}
          onChange={setPassword}
          placeholder={t.auth.passwordPlaceholder}
          autoComplete="current-password"
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((prev) => !prev)}
          showAriaLabel={t.auth.showPasswordAria}
          hideAriaLabel={t.auth.hidePasswordAria}
          invalid={passwordInvalid}
        />

        <AuthErrorAlert message={displayedError} />

        <div className="pt-1">
          <MagneticButton
            type="submit"
            variant="primary"
            disabled={submitting}
            className="w-full min-h-[46px] gap-2 py-2.5 text-sm"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{submitting ? t.auth.signingInBtn : t.auth.signInBtn}</span>
          </MagneticButton>
        </div>
      </form>

      <AuthFormFooter
        promptText={t.auth.newCitizenPrompt}
        switchLinkText={t.auth.createAccountLink}
        switchTo="/register"
        guestLabel={t.auth.guestBtn}
        onGuestExplore={handleGuestExplore}
        privacyNote={t.auth.privacyNoteLogin}
        privacyPolicyLabel={t.auth.privacyPolicyLink}
      />
    </>
  )
}
