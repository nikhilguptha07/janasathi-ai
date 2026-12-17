import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Loader2, MailCheck, RefreshCw, UserCheck } from 'lucide-react'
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
import { resendConfirmationEmail, signInCitizen, supabaseBoundary } from '../services/supabaseClient'

interface LoginLocationState {
  from?: string
  unverifiedEmail?: string
}

function formatAuthMessage(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower.includes('email not confirmed')) {
    return 'This email is not yet confirmed on the server. Click the newest verification link in your inbox (earlier links expire when resent), or click Resend Confirmation Email below.'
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
  const {
    isAuthenticated,
    authLoading,
    startLocalGuestSession,
    syncAuthSession,
    signOut,
    hasUnverifiedEmail,
    unverifiedEmail,
    authError,
    clearAuthError,
  } = useSession()
  const state = location.state as LoginLocationState | null
  const [email, setEmail] = useState(state?.unverifiedEmail || unverifiedEmail || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState(
    () => state?.unverifiedEmail || unverifiedEmail || '',
  )
  const [resendingLink, setResendingLink] = useState(false)
  const [resendFeedback, setResendFeedback] = useState('')

  const redirectTarget = resolveSafePostAuthTarget(state?.from)
  const isIndic = language === 'te' || language === 'hi'
  const effectivePendingEmail = pendingConfirmEmail || unverifiedEmail || ''
  const displayedError =
    errorMsg ||
    authError ||
    (hasUnverifiedEmail && effectivePendingEmail
      ? `Email confirmation is required for ${effectivePendingEmail}. Click the verification link sent to your inbox before accessing the workspace.`
      : '')

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(redirectTarget, { replace: true })
    }
  }, [authLoading, isAuthenticated, navigate, redirectTarget])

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
    setResendFeedback('')
    const result = await signInCitizen(email, password)
    if (!result.ok) {
      setSubmitting(false)
      const rawErr = result.error ?? 'Unable to sign in.'
      if (rawErr.toLowerCase().includes('email not confirmed')) {
        setPendingConfirmEmail(email.trim())
      }
      setErrorMsg(formatAuthMessage(rawErr))
      return
    }

    if (result.session) {
      const outcome = await syncAuthSession(result.session)
      setSubmitting(false)
      if (!outcome.emailConfirmed) {
        setPendingConfirmEmail(result.session.user?.email || email.trim())
        setErrorMsg(
          'Email confirmation required. Check your inbox and click the verification link before signing in.',
        )
        return
      }
      if (outcome.authenticated) {
        navigate(redirectTarget, { replace: true })
        return
      }
    } else {
      setSubmitting(false)
      setErrorMsg('Sign in did not return an active session. Please try again.')
      return
    }
  }

  const handleResendVerification = async () => {
    const targetEmail = (effectivePendingEmail || email).trim()
    if (!targetEmail) return
    setResendingLink(true)
    setResendFeedback('')
    const res = await resendConfirmationEmail(targetEmail)
    setResendingLink(false)
    setResendFeedback(
      res.ok
        ? `Confirmation link sent to ${targetEmail}.`
        : formatAuthMessage(res.error ?? 'Could not resend verification email.'),
    )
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

        {(effectivePendingEmail || displayedError.toLowerCase().includes('confirmation')) && (
          <div className="space-y-2.5 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.05] p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-[#0B1528]">
              <MailCheck className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              <span>Need a fresh verification email?</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={resendingLink || !(effectivePendingEmail || email).trim()}
                onClick={() => void handleResendVerification()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#047857] bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#047857] transition-colors hover:bg-[#047857] hover:text-[#F8FAFC] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resendingLink ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{resendingLink ? 'Sending...' : 'Resend Confirmation Email'}</span>
              </button>
              {hasUnverifiedEmail && (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-[#0B1528]/18 bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#0B1528] hover:border-[#0B1528] cursor-pointer"
                >
                  Sign Out
                </button>
              )}
            </div>
            {resendFeedback && (
              <p role="status" className="font-medium text-[#047857]">
                {resendFeedback}
              </p>
            )}
          </div>
        )}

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
