import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Loader2, Lock, MailCheck, ShieldAlert, ShieldCheck } from 'lucide-react'
import { AuthErrorAlert } from '../auth/AuthFieldControls'
import { OtpSixDigitInput } from '../auth/OtpSixDigitInput'
import { EditorialCard } from '../ui/EditorialCard'
import { StatusBadge } from '../ui/StatusBadge'
import { useLanguage, useSession } from '../../context/contextStore'
import {
  completeOptInEnrollment,
  startOptInEnrollment,
  updateOtpPreference,
} from '../../services/apiClient'
import type { EmailOtpChallengeMeta } from '../../types'

/**
 * Settings Security Center displaying real citizen email confirmation status,
 * server-authoritative Email Two-Step Verification policy, session status,
 * and self-service verified opt-in/opt-out (when rollout_mode='optional').
 */
export function EmailSecurityCard() {
  const { language, t } = useLanguage()
  const {
    isAuthenticated,
    accessToken,
    citizenEmail,
    otpStatus,
    refreshCitizenOtpState,
    notifyOtpTabsChanged,
  } = useSession()

  const [enrollingChallenge, setEnrollingChallenge] = useState<EmailOtpChallengeMeta | null>(null)
  const [enrollCode, setEnrollCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const handleStartEnable = async () => {
    if (!accessToken) return
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')
    const res = await startOptInEnrollment(accessToken, { language, force_resend: false })
    setBusy(false)
    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? 'Could not send two-step verification confirmation code.')
      return
    }
    setEnrollingChallenge(res.data.challenge)
    setEnrollCode('')
  }

  const handleConfirmEnable = async () => {
    if (!accessToken || !enrollingChallenge) return
    const cleaned = enrollCode.replace(/\D/g, '')
    if (cleaned.length !== 6) {
      setErrorMsg('Enter the six-digit security code sent to your email.')
      return
    }
    setBusy(true)
    setErrorMsg('')
    const res = await completeOptInEnrollment(accessToken, {
      challenge_id: enrollingChallenge.challenge_id,
      code: cleaned,
    })
    setBusy(false)
    if (!res.ok || !res.data?.verified) {
      setErrorMsg(res.error ?? 'Verification code rejected.')
      return
    }
    setEnrollingChallenge(null)
    setEnrollCode('')
    setSuccessMsg(res.data.message)
    await refreshCitizenOtpState()
    notifyOtpTabsChanged()
  }

  const handleDisableOptional = async () => {
    if (!accessToken) return
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')
    const res = await updateOtpPreference(accessToken, false)
    setBusy(false)
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Unable to update two-step preference.')
      return
    }
    setSuccessMsg('Optional email two-step verification disabled.')
    await refreshCitizenOtpState()
    notifyOtpTabsChanged()
  }

  const rolloutMode = otpStatus?.rollout_mode ?? 'off'
  const isTwoStepEnabled = Boolean(otpStatus?.email_otp_required)
  const emailConfirmed = Boolean(otpStatus?.email_confirmed)

  return (
    <EditorialCard surface="porcelain" className="space-y-4">
      <div className="flex items-start gap-2.5 border-b border-[#0B1528]/10 pb-3.5 text-[#0B1528]">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" aria-hidden="true" />
        <div>
          <h2 className="font-display text-lg font-bold">{t.settingsPage.securityCenterTitle}</h2>
          <p className="text-xs text-[#0B1528]/65">{t.settingsPage.securityCenterSubtitle}</p>
        </div>
      </div>

      {!isAuthenticated ? (
        <div className="space-y-3 text-sm text-[#0B1528]/75">
          <p>
            Sign in with your citizen account to view your registered email confirmation status,
            current session verification, and two-step email security controls.
          </p>
          <Link
            to="/login"
            className="inline-flex min-h-[40px] items-center rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46]"
          >
            {t.settingsPage.signInSyncBtn}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <dl className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-2.5">
              <dt className="font-medium text-[#0B1528]/75">
                {t.settingsPage.securityEmailStatusLabel}
              </dt>
              <dd className="flex items-center gap-2">
                <span className="font-semibold text-[#0B1528]">
                  {otpStatus?.masked_email || citizenEmail}
                </span>
                <StatusBadge tone={emailConfirmed ? 'emerald' : 'warning'}>
                  {emailConfirmed
                    ? t.settingsPage.securityEmailConfirmed
                    : t.settingsPage.securityEmailPending}
                </StatusBadge>
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-2.5">
              <dt className="font-medium text-[#0B1528]/75">
                {t.settingsPage.securityTwoStepLabel}
              </dt>
              <dd>
                <StatusBadge tone={isTwoStepEnabled ? 'emerald' : 'dashed'}>
                  {rolloutMode === 'off'
                    ? t.settingsPage.securityRolloutOffBadge
                    : isTwoStepEnabled
                      ? t.settingsPage.securityActiveBadge
                      : t.settingsPage.securityOptionalOffBadge}
                </StatusBadge>
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-2.5">
              <dt className="font-medium text-[#0B1528]/75">
                {t.settingsPage.securitySessionLabel}
              </dt>
              <dd className="flex items-center gap-1.5 font-semibold text-[#0B1528]">
                {isTwoStepEnabled && otpStatus?.session_verified ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                    <span>{t.settingsPage.securitySessionVerifiedBadge}</span>
                  </>
                ) : (
                  <span>{t.settingsPage.securitySessionPasswordOnly}</span>
                )}
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-2.5">
              <dt className="font-medium text-[#0B1528]/75">
                {t.settingsPage.securityProviderLabel}
              </dt>
              <dd className="font-semibold text-[#0B1528]">
                {otpStatus?.provider_configured
                  ? t.settingsPage.securityProviderReady
                  : t.settingsPage.securityProviderPending}
              </dd>
            </div>
          </dl>

          {otpStatus?.session_expires_at && otpStatus.session_verified && isTwoStepEnabled && (
            <p className="flex items-center gap-2 text-[11px] text-[#0B1528]/65">
              <MailCheck className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
              <span>
                Session authorization active until{' '}
                {new Date(otpStatus.session_expires_at).toLocaleString()}. A fresh six-digit email
                code is requested on new logins.
              </span>
            </p>
          )}

          {rolloutMode === 'off' && (
            <p className="flex items-start gap-2 rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.03] px-3.5 py-2.5 text-xs leading-relaxed text-[#0B1528]/75">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              <span>{t.settingsPage.securityRolloutNotice}</span>
            </p>
          )}

          {rolloutMode === 'required' && (
            <p className="flex items-start gap-2 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.05] px-3.5 py-2.5 text-xs leading-relaxed text-[#0B1528]/80">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              <span>{t.settingsPage.securityMandatoryNotice}</span>
            </p>
          )}

          <AuthErrorAlert message={errorMsg} />

          {successMsg && (
            <p
              role="status"
              className="rounded-xl border border-[#047857]/30 bg-[#047857]/[0.06] px-3.5 py-2.5 text-xs font-semibold text-[#047857]"
            >
              {successMsg}
            </p>
          )}

          {rolloutMode === 'optional' && (
            <div className="space-y-3 pt-1">
              {!isTwoStepEnabled && !enrollingChallenge && (
                <button
                  type="button"
                  disabled={busy || !otpStatus?.provider_configured || !emailConfirmed}
                  onClick={() => void handleStartEnable()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{t.settingsPage.securityEnableBtn}</span>
                </button>
              )}

              {enrollingChallenge && (
                <div className="space-y-3 rounded-xl border border-[#047857]/30 bg-[#F8FAFC] p-4">
                  <p className="text-xs leading-relaxed text-[#0B1528]/80">
                    {t.settingsPage.securityEnterCodeHint}{' '}
                    <strong>({enrollingChallenge.email_masked})</strong>
                  </p>
                  <OtpSixDigitInput
                    value={enrollCode}
                    onChange={setEnrollCode}
                    disabled={busy}
                    invalid={Boolean(errorMsg)}
                    idPrefix="enroll-otp"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy || enrollCode.length !== 6}
                      onClick={() => void handleConfirmEnable()}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#047857] px-3.5 py-1.5 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] disabled:opacity-55 cursor-pointer"
                    >
                      {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                      <span>{t.settingsPage.securityVerifyEnableBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEnrollingChallenge(null)
                        setEnrollCode('')
                        setErrorMsg('')
                      }}
                      className="inline-flex min-h-[38px] items-center rounded-lg border border-[#0B1528]/18 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
                    >
                      {t.settingsPage.securityCancelBtn}
                    </button>
                  </div>
                </div>
              )}

              {isTwoStepEnabled && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDisableOptional()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#991B1B] hover:text-[#991B1B] disabled:opacity-55 cursor-pointer"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  <span>{t.settingsPage.securityDisableBtn}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </EditorialCard>
  )
}
