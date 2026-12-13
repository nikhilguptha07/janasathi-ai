import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, UserPlus } from 'lucide-react'
import {
  AuthErrorAlert,
  AuthFormFooter,
  AuthPasswordField,
  AuthTextField,
} from '../components/auth/AuthFieldControls'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { useLanguage, useSession } from '../context/contextStore'
import { signUpCitizen, supabaseBoundary } from '../services/supabaseClient'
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
  const { startLocalGuestSession } = useSession()
  const [fullName, setFullName] = useState('')
  const [stateUt, setStateUt] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [confirmationNotice, setConfirmationNotice] = useState('')

  const isIndic = language === 'te' || language === 'hi'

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

    navigate('/login', { state: { skipIrisGenesis: true } })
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
              <PhaseNotice tone="info" title="Email Confirmation Required">
                {confirmationNotice}
              </PhaseNotice>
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
