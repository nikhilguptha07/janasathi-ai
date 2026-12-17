import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Lock, MailCheck, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react'
import { AuthErrorAlert } from '../auth/AuthFieldControls'
import { EditorialCard } from '../ui/EditorialCard'
import { StatusBadge } from '../ui/StatusBadge'
import { useLanguage, useSession } from '../../context/contextStore'
import { resendConfirmationEmail } from '../../services/supabaseClient'

/**
 * Settings Security Card displaying standard Supabase email verification status
 * (`email_confirmed_at` / `confirmed_at`), RLS enforcement notice, and verification resend action.
 */
export function EmailSecurityCard() {
  const { t } = useLanguage()
  const { isAuthenticated, isEmailConfirmed, hasUnverifiedEmail, unverifiedEmail, citizenEmail } =
    useSession()

  const [resending, setResending] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const targetEmail = citizenEmail || unverifiedEmail

  const handleResendVerification = async () => {
    if (!targetEmail) return
    setResending(true)
    setErrorMsg('')
    setSuccessMsg('')
    const res = await resendConfirmationEmail(targetEmail)
    setResending(false)
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not resend verification email.')
      return
    }
    setSuccessMsg(`Verification link re-sent to ${targetEmail}.`)
  }

  return (
    <EditorialCard surface="porcelain" className="space-y-4">
      <div className="flex items-start gap-2.5 border-b border-[#0B1528]/10 pb-3.5 text-[#0B1528]">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" aria-hidden="true" />
        <div>
          <h2 className="font-display text-lg font-bold">{t.settingsPage.securityCenterTitle}</h2>
          <p className="text-xs text-[#0B1528]/65">{t.settingsPage.securityCenterSubtitle}</p>
        </div>
      </div>

      {!isAuthenticated && !hasUnverifiedEmail ? (
        <div className="space-y-3 text-sm text-[#0B1528]/75">
          <p>
            Sign in with your verified email and password to manage your citizen profile,
            bookmarks, and application progress backed by Supabase RLS.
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
                <span className="font-semibold text-[#0B1528]">{targetEmail}</span>
                <StatusBadge tone={isEmailConfirmed ? 'emerald' : 'warning'}>
                  {isEmailConfirmed
                    ? t.settingsPage.securityEmailConfirmed
                    : t.settingsPage.securityEmailPending}
                </StatusBadge>
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-2.5">
              <dt className="font-medium text-[#0B1528]/75">
                {t.settingsPage.securitySessionLabel}
              </dt>
              <dd className="flex items-center gap-1.5 font-semibold text-[#0B1528]">
                {isEmailConfirmed ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                    <span>{t.settingsPage.securitySessionVerifiedBadge}</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5 text-[#92400E]" aria-hidden="true" />
                    <span>{t.settingsPage.securityEmailPending}</span>
                  </>
                )}
              </dd>
            </div>
          </dl>

          {isEmailConfirmed ? (
            <p className="flex items-start gap-2 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.05] px-3.5 py-2.5 text-xs leading-relaxed text-[#0B1528]/80">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
              <span>{t.settingsPage.securityVerifiedNotice}</span>
            </p>
          ) : (
            <div className="space-y-3">
              <p className="flex items-start gap-2 rounded-xl border border-[#B45309]/25 bg-[#B45309]/[0.06] px-3.5 py-2.5 text-xs leading-relaxed text-[#92400E]">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.settingsPage.securityPendingNotice}</span>
              </p>

              <button
                type="button"
                disabled={resending || !targetEmail}
                onClick={() => void handleResendVerification()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46] disabled:opacity-55 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{resending ? 'Sending Link...' : 'Resend Confirmation Email'}</span>
              </button>
            </div>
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
        </div>
      )}
    </EditorialCard>
  )
}
