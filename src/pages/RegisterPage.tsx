import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Loader2, RefreshCw, UserPlus } from 'lucide-react'
import {
  AuthErrorAlert,
  AuthFormFooter,
  AuthPasswordField,
  AuthTextField,
} from '../components/auth/AuthFieldControls'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useLanguage, useSession } from '../context/contextStore'
import { resendConfirmationEmail, signUpCitizen, supabaseBoundary, verifySessionEmailConfirmed } from '../services/supabaseClient'
import { updateCitizenProfile } from '../services/apiClient'

function formatRegistrationError(raw: string): string {
  const lower = raw.toLowerCase()
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email already exists. Try signing in instead.'
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Confirmation limit reached. Please wait briefly before trying again.'
  }
  if (lower.includes('fetch') || lower.includes('network')) {
    return 'Network error creating your account. Verify connectivity and retry.'
  }
  return raw
}

export function RegisterPage() {
  const navigate = useNavigate()
  const { language, t } = useLanguage()
  const {
    isAuthenticated,
    authLoading,
    startLocalGuestSession,
    syncAuthSession,
    clearAuthError,
  } = useSession()
  const [fullName, setFullName] = useState('')
  const [stateUt, setStateUt] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendFeedback, setResendFeedback] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [confirmationNotice, setConfirmationNotice] = useState('')
  const [possibleExisting, setPossibleExisting] = useState(false)

  const isIndic = language === 'te' || language === 'hi'

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/dashboard', { replace: true })
    }
  }, [authLoading, isAuthenticated, navigate])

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
    setResendFeedback('')
    setPossibleExisting(false)
    clearAuthError()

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
      const check = await verifySessionEmailConfirmed(result.session)
      const activeSession = check.session ?? result.session
      if (check.verified) {
        await syncAuthSession(activeSession)
        // Sync initial profile metadata cleanly after confirmed session without blocking navigation.
        void updateCitizenProfile(activeSession.access_token, {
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
    }

    if (result.session) {
      await syncAuthSession(result.session)
    }

    setSubmitting(false)
    if (result.possibleExistingAccount) {
      setPossibleExisting(true)
      setConfirmationNotice(
        `An account for ${email.trim()} may already exist. Check your inbox for a confirmation link or sign in below.`,
      )
      return
    }

    if (result.needsEmailConfirmation || result.session) {
      setConfirmationNotice(
        `Account created! Check ${email.trim()} and click the verification link in your inbox — opening that link confirms your email and sends you directly to your dashboard.`,
      )
      return
    }

    navigate('/login', { state: { skipIrisGenesis: true } })
  }

  const handleResendConfirmation = async () => {
    if (!email.trim()) return
    setResending(true)
    setResendFeedback('')
    const res = await resendConfirmationEmail(email)
    setResending(false)
    setResendFeedback(
      res.ok
        ? `Confirmation email re-sent to ${email.trim()}.`
        : formatRegistrationError(res.error ?? 'Could not resend confirmation link.'),
    )
  }

  const handleGuestExplore = () => {
    startLocalGuestSession('Citizen Guest')
    navigate('/schemes')
  }

  const emailInvalid = Boolean(errorMsg && !email.trim())
  const passwordInvalid = Boolean(errorMsg && password.length < 6)

  return (
    <>
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
          <span>{t.auth.registerBadge}</span>
        </p>
        <h1
          className={`font-bold tracking-tight text-[#0B1528] ${
            isIndic
              ? 'font-display text-2xl sm:text-3xl'
              : 'font-editorial text-3xl sm:text-[38px] leading-[1.08]'
          }`}
        >
          {t.auth.registerHeading}
        </h1>
        <p className="text-sm leading-relaxed text-[#0B1528]/68">{t.auth.registerSubtitle}</p>

        {(!supabaseBoundary.isConfigured || confirmationNotice) && (
          <div className="space-y-3 pt-2">
            {!supabaseBoundary.isConfigured && (
              <PhaseNotice tone="warning" title={t.auth.supabaseMissingTitle}>
                {t.auth.supabaseMissingRegister}
              </PhaseNotice>
            )}
            {confirmationNotice && (
              <div className="space-y-3 rounded-xl border border-[#047857]/30 bg-[#047857]/[0.06] p-4">
                <PhaseNotice
                  tone="info"
                  title={possibleExisting ? 'Account Check Required' : 'Email Confirmation Required'}
                >
                  {confirmationNotice}
                </PhaseNotice>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/login"
                    state={{ unverifiedEmail: email.trim(), skipIrisGenesis: true }}
                    onClick={clearAuthError}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#047857] px-3.5 py-1.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46]"
                  >
                    <span>{t.auth.signInLink}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    disabled={resending}
                    onClick={() => void handleResendConfirmation()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#0B1528]/18 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{resending ? 'Sending...' : 'Resend Link'}</span>
                  </button>
                </div>
                {resendFeedback && (
                  <p role="status" className="text-xs font-medium text-[#0B1528]/80">
                    {resendFeedback}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleRegister} noValidate className="mt-5 space-y-3.5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:items-end">
          <AuthTextField
            id="reg-name"
            label={t.auth.fullNameLabel}
            value={fullName}
            onChange={setFullName}
            placeholder={t.auth.fullNamePlaceholder}
            autoComplete="name"
          />

          <AuthTextField
            id="reg-state"
            label={t.auth.stateLabel}
            value={stateUt}
            onChange={setStateUt}
            placeholder={t.auth.statePlaceholder}
          />
        </div>

        <AuthTextField
          id="reg-email"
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
          id="reg-password"
          label={t.auth.passwordLabel}
          value={password}
          onChange={setPassword}
          placeholder={t.auth.registerPasswordPlaceholder}
          autoComplete="new-password"
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((prev) => !prev)}
          showAriaLabel={t.auth.showPasswordAria}
          hideAriaLabel={t.auth.hidePasswordAria}
          minLength={6}
          invalid={passwordInvalid}
        />

        <AuthErrorAlert message={errorMsg} />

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
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{submitting ? t.auth.creatingAccountBtn : t.auth.createAccountBtn}</span>
          </MagneticButton>
        </div>
      </form>

      <AuthFormFooter
        promptText={t.auth.existingCitizenPrompt}
        switchLinkText={t.auth.signInLink}
        switchTo="/login"
        guestLabel={t.auth.guestBtn}
        onGuestExplore={handleGuestExplore}
        privacyNote={t.auth.privacyNoteRegister}
        privacyPolicyLabel={t.auth.privacyPolicyLink}
      />
    </>
  )
}
