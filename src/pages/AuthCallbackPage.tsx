import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Loader2, RefreshCw, ShieldAlert } from 'lucide-react'
import { IrisLogo } from '../components/brand/IrisLogo'
import { AuthErrorAlert } from '../components/auth/AuthFieldControls'
import { useSession } from '../context/contextStore'
import { notifyOriginalTabAndAwaitHandoff } from '../services/authHandoff'
import { resendConfirmationEmail, supabase } from '../services/supabaseClient'

/**
 * Dedicated authentication callback landing view (`/auth/callback`).
 * Awaits Supabase email verification link completion (`#access_token`, `?token_hash`,
 * or `?code=`), hands off to an already-open JANASATHI AI tab when available so users
 * stay in their same tab, or redirects directly to `/dashboard` in standalone flows.
 */
export function AuthCallbackPage() {
  const {
    isAuthenticated,
    hasUnverifiedEmail,
    unverifiedEmail,
    authLoading,
    authCallbackStatus,
    authError,
    clearAuthError,
    signOut,
  } = useSession()
  const navigate = useNavigate()
  const [resendEmail, setResendEmail] = useState('')
  const [resending, setResending] = useState(false)
  const [resendNotice, setResendNotice] = useState('')
  const [handedOffToOriginalTab, setHandedOffToOriginalTab] = useState(false)
  const handoffDoneRef = useRef(false)
  const tabIdRef = useRef(`cb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)

  useEffect(() => {
    if (authLoading || !isAuthenticated || handoffDoneRef.current) return
    let active = true

    void (async () => {
      const currentSession = (await supabase?.auth.getSession())?.data.session ?? null
      const ackedByOriginalTab = await notifyOriginalTabAndAwaitHandoff(
        tabIdRef.current,
        currentSession,
      )
      if (!active) return
      handoffDoneRef.current = true

      if (ackedByOriginalTab) {
        try {
          window.close()
        } catch {
          // Browsers may keep tabs not opened via window.open open
        }
        setHandedOffToOriginalTab(true)
        return
      }

      navigate('/dashboard', { replace: true })
    })()

    return () => {
      active = false
    }
  }, [authLoading, isAuthenticated, navigate])

  const stillResolving = authLoading || authCallbackStatus === 'processing'

  const effectiveEmail = (unverifiedEmail || resendEmail).trim()

  const handleResend = async () => {
    if (!effectiveEmail) return
    setResending(true)
    setResendNotice('')
    const res = await resendConfirmationEmail(effectiveEmail)
    setResending(false)
    setResendNotice(
      res.ok
        ? `Confirmation link sent to ${effectiveEmail}.`
        : res.error ?? 'Could not resend confirmation email.',
    )
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F8FAFC] px-4 py-10 text-[#0B1528]">
      <div className="w-full max-w-[440px] rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-7 shadow-sm">
        <div className="flex items-center gap-2.5">
          <IrisLogo size={30} variant="porcelain" />
          <span className="font-display text-sm font-bold tracking-[0.07em] text-[#0B1528]">
            JANASATHI AI
          </span>
        </div>

        {handedOffToOriginalTab ? (
          <div role="status" aria-live="polite" className="mt-6 space-y-4">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#047857]/12 text-[#047857]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-editorial text-2xl font-bold text-[#0B1528]">
              Email confirmed.
            </h1>
            <p className="text-sm leading-relaxed text-[#0B1528]/72">
              Your original JANASATHI AI tab has signed in and opened your Dashboard. You can close this tab cleanly or continue here.
            </p>
            <Link
              to="/dashboard"
              replace
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#047857] px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46]"
            >
              Open Dashboard Here
            </Link>
          </div>
        ) : stillResolving || isAuthenticated ? (
          <div role="status" aria-live="polite" className="mt-6 space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#047857]/10 text-[#047857]">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            </div>
            <h1 className="font-editorial text-2xl font-bold text-[#0B1528]">
              Confirming your account.
            </h1>
            <p className="text-sm leading-relaxed text-[#0B1528]/70">
              Verifying your email link and preparing your citizen workspace...
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#991B1B]/10 text-[#991B1B]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-editorial text-2xl font-bold text-[#0B1528]">
              {hasUnverifiedEmail
                ? 'Email confirmation still required.'
                : 'Sign-in confirmation incomplete.'}
            </h1>
            <AuthErrorAlert
              message={
                authError ||
                (hasUnverifiedEmail
                  ? `Confirm your email address (${unverifiedEmail}) via the link in your inbox before accessing protected workspace features.`
                  : 'No active session was found for this link. If your email is already confirmed, sign in with your password below.')
              }
            />

            {resendNotice && (
              <p
                role="status"
                className="rounded-xl border border-[#047857]/30 bg-[#047857]/[0.06] px-3.5 py-2.5 text-xs font-medium text-[#047857]"
              >
                {resendNotice}
              </p>
            )}

            <div className="flex flex-col gap-2.5 pt-2">
              {!unverifiedEmail && (
                <input
                  type="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="Enter your registered email to resend link"
                  aria-label="Registered email address"
                  className="w-full rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B1528] placeholder:text-[#0B1528]/45 focus:border-[#047857] focus:outline-none"
                />
              )}
              {effectiveEmail && (
                <button
                  type="button"
                  disabled={resending}
                  onClick={() => void handleResend()}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#047857] bg-[#047857]/[0.08] px-4 py-2 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#047857] hover:text-[#F8FAFC] disabled:opacity-55 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{resending ? 'Sending link...' : 'Resend Confirmation Email'}</span>
                </button>
              )}

              <Link
                to="/login"
                onClick={() => {
                  clearAuthError()
                  if (hasUnverifiedEmail) {
                    void signOut()
                  }
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#047857] px-4 py-2.5 text-sm font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46]"
              >
                Continue to Sign In
              </Link>
              <Link
                to="/"
                onClick={clearAuthError}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#0B1528]/16 px-4 py-2 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Home</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
