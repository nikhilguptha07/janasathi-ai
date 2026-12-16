import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Loader2, LogOut, MailCheck, RefreshCw, ShieldCheck } from 'lucide-react'
import { AuthErrorAlert } from '../components/auth/AuthFieldControls'
import { OtpSixDigitInput } from '../components/auth/OtpSixDigitInput'
import { resolveSafePostAuthTarget } from '../components/auth/authNavigation'
import { MagneticButton } from '../components/ui/MagneticButton'
import { useLanguage, useSession } from '../context/contextStore'
import {
  requestEmailOtpChallenge,
  verifyEmailOtpCode,
} from '../services/apiClient'
import type { EmailOtpChallengeMeta } from '../types'

interface VerifyLocationState {
  from?: string
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function maskFallbackEmail(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed.includes('@')) return '***'
  const [local, domain] = trimmed.split('@', 2)
  const maskedLocal =
    local.length <= 2 ? `${local[0] ?? '*'}***` : `${local.slice(0, 2)}***${local.slice(-1)}`
  const parts = domain.split('.')
  if (parts.length >= 2) {
    const root = parts[0]
    const tld = parts.slice(1).join('.')
    return `${maskedLocal}@${root.slice(0, Math.min(2, root.length))}***.${tld}`
  }
  return `${maskedLocal}@***`
}

export function VerifyOtpPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { language, t } = useLanguage()
  const {
    isAuthenticated,
    hasPendingOtp,
    authLoading,
    authError,
    otpStatus,
    otpPendingEmail,
    pendingOtpAccessToken,
    refreshCitizenOtpState,
    notifyOtpTabsChanged,
    signOut,
  } = useSession()

  const state = location.state as VerifyLocationState | null
  const redirectTarget = resolveSafePostAuthTarget(state?.from)
  const isIndic = language === 'te' || language === 'hi'

  const [challenge, setChallenge] = useState<EmailOtpChallengeMeta | null>(null)
  const [code, setCode] = useState('')
  const [issuing, setIssuing] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [infoNotice, setInfoNotice] = useState('')
  const [nowMs, setNowMs] = useState(() => Date.now())

  const autoRequestedRef = useRef<string | null>(null)

  // Live 1-second timer for expiration & resend cooldown display
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const activeChallenge =
    otpStatus?.active_challenge &&
    (!challenge || otpStatus.active_challenge.challenge_id === challenge.challenge_id)
      ? otpStatus.active_challenge
      : challenge

  const dispatchChallenge = useCallback(
    async (forceResend: boolean) => {
      if (!pendingOtpAccessToken) return
      setIssuing(true)
      setErrorMsg('')
      if (forceResend) {
        setInfoNotice('')
      }
      const res = await requestEmailOtpChallenge(pendingOtpAccessToken, {
        language,
        force_resend: forceResend,
      })
      setIssuing(false)
      if (!res.ok || !res.data) {
        setErrorMsg(
          res.error ?? 'Unable to send email verification code. Please check configuration or retry.',
        )
        return
      }
      setChallenge(res.data.challenge)
      setNowMs(Date.now())
      setCode('')
      if (res.data.dispatched) {
        setInfoNotice(res.data.message)
      }
    },
    [language, pendingOtpAccessToken],
  )

  useEffect(() => {
    if (authLoading || !hasPendingOtp || !pendingOtpAccessToken) return
    if (activeChallenge) return
    if (autoRequestedRef.current === pendingOtpAccessToken) return
    autoRequestedRef.current = pendingOtpAccessToken
    void dispatchChallenge(false)
  }, [authLoading, hasPendingOtp, activeChallenge, pendingOtpAccessToken, dispatchChallenge])

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTarget} replace />
  }

  if (!authLoading && !hasPendingOtp) {
    return <Navigate to="/login" replace />
  }

  const expiresMs = activeChallenge?.expires_at ? Date.parse(activeChallenge.expires_at) : 0
  const resendMs = activeChallenge?.resend_available_at
    ? Date.parse(activeChallenge.resend_available_at)
    : 0
  const expiresRemainingSec = expiresMs ? Math.max(0, Math.round((expiresMs - nowMs) / 1000)) : 0
  const resendCooldownSec = resendMs ? Math.max(0, Math.round((resendMs - nowMs) / 1000)) : 0

  const isChallengeExpired = Boolean(
    activeChallenge && (activeChallenge.status === 'expired' || expiresRemainingSec === 0),
  )
  const isChallengeExhausted = Boolean(
    activeChallenge &&
      (activeChallenge.status === 'exhausted' || activeChallenge.attempts_remaining === 0),
  )
  const maskedTarget =
    activeChallenge?.email_masked || otpStatus?.masked_email || maskFallbackEmail(otpPendingEmail)

  const handleVerify = async (e?: FormEvent, submittedCode?: string) => {
    if (e) e.preventDefault()
    const targetCode = (submittedCode ?? code).replace(/\D/g, '')
    setErrorMsg('')

    if (!pendingOtpAccessToken || !activeChallenge?.challenge_id) {
      setErrorMsg('No active verification challenge found. Request a fresh code below.')
      return
    }
    if (targetCode.length !== 6) {
      setErrorMsg('Enter all six digits sent to your registered email address.')
      return
    }
    if (isChallengeExpired) {
      setErrorMsg(t.auth.otpExpiredLabel)
      return
    }

    setVerifying(true)
    const res = await verifyEmailOtpCode(pendingOtpAccessToken, {
      challenge_id: activeChallenge.challenge_id,
      code: targetCode,
    })
    if (!res.ok || !res.data?.verified) {
      setVerifying(false)
      setErrorMsg(res.error ?? 'Verification failed. Check your six-digit code and retry.')
      await refreshCitizenOtpState()
      return
    }

    const synced = await refreshCitizenOtpState()
    notifyOtpTabsChanged()
    setVerifying(false)

    if (synced.authenticated) {
      navigate(redirectTarget, { replace: true })
    }
  }

  const handleSignOutChangeAccount = async () => {
    await signOut()
    navigate('/login', { replace: true, state: { skipIrisGenesis: true } })
  }

  const displayedError = errorMsg || authError || ''

  return (
    <>
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
          <span>{t.auth.otpBadge}</span>
        </p>
        <h1
          className={`font-bold tracking-tight text-[#0B1528] ${
            isIndic
              ? 'font-display text-2xl sm:text-3xl'
              : 'font-editorial text-3xl leading-[1.08] sm:text-[38px]'
          }`}
        >
          {t.auth.otpHeading}
        </h1>
        <p className="text-sm leading-relaxed text-[#0B1528]/70">{t.auth.otpSubtitle}</p>
      </div>

      {/* Masked Registered Email Context */}
      <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#0B1528]/14 bg-[#0B1528]/[0.03] px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <MailCheck className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
          <div className="min-w-0">
            <span className="block text-[11px] text-[#0B1528]/60">{t.auth.otpSentToPrefix}</span>
            <span className="truncate font-display text-sm font-bold text-[#0B1528]">
              {maskedTarget}
            </span>
          </div>
        </div>

        {activeChallenge && (
          <div className="shrink-0 text-right">
            {isChallengeExpired ? (
              <span className="font-semibold text-[#991B1B]">00:00</span>
            ) : (
              <span
                className={`font-display text-xs font-bold tabular-nums ${
                  expiresRemainingSec <= 60 ? 'text-[#92400E]' : 'text-[#047857]'
                }`}
              >
                {formatClock(expiresRemainingSec)}
              </span>
            )}
          </div>
        )}
      </div>

      {issuing && !activeChallenge ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-6 flex items-center gap-2.5 rounded-xl border border-[#0B1528]/12 bg-[#F8FAFC] px-4 py-4 text-xs font-medium text-[#0B1528]/75"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[#047857]" aria-hidden="true" />
          <span>{t.auth.otpSendingCode}</span>
        </div>
      ) : (
        <form onSubmit={(e) => void handleVerify(e)} noValidate className="mt-5 space-y-4">
          <OtpSixDigitInput
            value={code}
            onChange={(next) => {
              setCode(next)
              if (errorMsg) setErrorMsg('')
            }}
            onComplete={(completed) => {
              if (!verifying && !issuing && activeChallenge?.challenge_id && !isChallengeExpired) {
                void handleVerify(undefined, completed)
              }
            }}
            disabled={verifying || issuing}
            invalid={Boolean(displayedError)}
          />

          {/* Expiration & Remaining Attempts Status Row */}
          {activeChallenge && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0B1528]/65">
              <span>
                {isChallengeExpired
                  ? t.auth.otpExpiredLabel
                  : `${t.auth.otpExpiresLabel} ${formatClock(expiresRemainingSec)}`}
              </span>
              <span className="font-semibold text-[#0B1528]/75">
                {t.auth.otpAttemptsPrefix} {activeChallenge.attempts_remaining}/
                {activeChallenge.max_attempts}
              </span>
            </div>
          )}

          {infoNotice && !displayedError && (
            <p
              role="status"
              className="rounded-xl border border-[#047857]/25 bg-[#047857]/[0.05] px-3.5 py-2.5 text-xs font-medium text-[#0B1528]"
            >
              {infoNotice}
            </p>
          )}

          <AuthErrorAlert message={displayedError} />

          <MagneticButton
            type="submit"
            variant="primary"
            disabled={
              verifying ||
              issuing ||
              code.length !== 6 ||
              !activeChallenge?.challenge_id ||
              isChallengeExpired ||
              isChallengeExhausted
            }
            className="w-full min-h-[46px] gap-2 py-2.5 text-sm"
          >
            {verifying ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{verifying ? t.auth.otpVerifyingBtn : t.auth.otpVerifyBtn}</span>
          </MagneticButton>
        </form>
      )}

      {/* Resend Countdown + Change Account / Sign Out */}
      <div className="mt-5 space-y-3 border-t border-[#0B1528]/10 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {(activeChallenge || displayedError) ? (
            <button
              type="button"
              disabled={issuing || verifying || (!isChallengeExpired && !isChallengeExhausted && resendCooldownSec > 0)}
              onClick={() => void dispatchChallenge(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#0B1528]/18 bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${issuing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>
                {!isChallengeExpired && !isChallengeExhausted && resendCooldownSec > 0
                  ? `${t.auth.otpResendWaitPrefix} ${formatClock(resendCooldownSec)}`
                  : t.auth.otpResendReadyBtn}
              </span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            disabled={verifying}
            onClick={() => void handleSignOutChangeAccount()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0B1528]/75 transition-colors hover:bg-[#0B1528]/[0.05] hover:text-[#0B1528] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.auth.otpChangeAccountBtn}</span>
          </button>
        </div>

        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[#0B1528]/62">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
          <span>{t.auth.otpSecurityNote}</span>
        </p>
      </div>
    </>
  )
}
