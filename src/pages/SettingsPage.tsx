import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  Activity,
  Globe,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EmailSecurityCard } from '../components/settings/EmailSecurityCard'
import { EditorialCard } from '../components/ui/EditorialCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import { appEnv } from '../config/env'
import { fetchApiHealth, fetchAssistantStatus } from '../services/apiClient'
import type { ApiHealthResponse, AssistantStatusResponse } from '../types'

export function SettingsPage() {
  const { language, setLanguage, t } = useLanguage()
  const { userMotionOverride, setUserMotionOverride, replayIntro } = useMotionPreference()
  const { isAuthenticated, hasPendingOtp, authLoading, citizenEmail, signOut, resetLocalSession } =
    useSession()
  const navigate = useNavigate()
  const [health, setHealth] = useState<ApiHealthResponse | null>(null)
  const [aiStatus, setAiStatus] = useState<AssistantStatusResponse | null>(null)
  const [initialChecked, setInitialChecked] = useState(false)
  const [checkingHealth, setCheckingHealth] = useState(false)
  const [sessionNotice, setSessionNotice] = useState('')
  const [confirmingClear, setConfirmingClear] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      fetchApiHealth(controller.signal),
      fetchAssistantStatus(controller.signal),
    ]).then(([healthRes, aiRes]) => {
      if (controller.signal.aborted) return
      setHealth(healthRes.data)
      setAiStatus(aiRes.data)
      setInitialChecked(true)
    })
    return () => controller.abort()
  }, [])

  const runHealthCheck = async () => {
    setCheckingHealth(true)
    const [healthRes, aiRes] = await Promise.all([fetchApiHealth(), fetchAssistantStatus()])
    setHealth(healthRes.data)
    setAiStatus(aiRes.data)
    setCheckingHealth(false)
  }

  const handleReplayIntro = () => {
    replayIntro()
    navigate('/')
  }

  const handleResetLocal = () => {
    resetLocalSession()
    setConfirmingClear(false)
    setSessionNotice(t.settingsPage.draftsClearedNotice)
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  if (!authLoading && hasPendingOtp) {
    return (
      <Navigate
        to="/verify-otp"
        replace
        state={{ from: '/settings', skipIrisGenesis: true }}
      />
    )
  }

  return (
    <PageShell
      surface="porcelain"
      eyebrow={t.settingsPage.eyebrow}
      title={t.settingsPage.title}
      subtitle={t.settingsPage.subtitle}
      badge={language.toUpperCase()}
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Language, Accessibility & Session Controls */}
        <div className="space-y-6 lg:col-span-7">
          <EditorialCard surface="porcelain" className="space-y-6">
            <div className="flex items-center gap-2.5 border-b border-[#0B1528]/10 pb-3.5 text-[#0B1528]">
              <Globe className="h-5 w-5 text-[#047857]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold">
                {t.settingsPage.languageSectionTitle}
              </h2>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
                {t.settingsPage.displayScriptLabel}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    { code: 'en', label: 'English' },
                    { code: 'te', label: 'తెలుగు (Telugu)' },
                    { code: 'hi', label: 'हिन्दी (Hindi)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLanguage(item.code)}
                    className={`min-h-[42px] rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      language === item.code
                        ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                        : 'border-[#0B1528]/15 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#0B1528]/10 pt-5">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
                  {t.settingsPage.motionHeading}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    { mode: 'system', label: t.settingsPage.motionSystem },
                    { mode: 'full', label: t.settingsPage.motionFull },
                    { mode: 'reduced', label: t.settingsPage.motionReduced },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.mode}
                    type="button"
                    onClick={() => setUserMotionOverride(item.mode)}
                    className={`min-h-[42px] rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      userMotionOverride === item.mode
                        ? 'border-[#0B1528] bg-[#0B1528] text-[#F8FAFC]'
                        : 'border-[#0B1528]/15 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 border-t border-[#0B1528]/10 pt-5">
              <button
                type="button"
                onClick={handleReplayIntro}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.settingsPage.replaySampleLabel}</span>
              </button>
              <p className="text-xs text-[#0B1528]/65">{t.settingsPage.replaySampleHint}</p>
            </div>
          </EditorialCard>

          <EditorialCard surface="porcelain" className="space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#0B1528]/10 pb-3.5 text-[#0B1528]">
              <ShieldCheck className="h-5 w-5 text-[#047857]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold">
                {t.settingsPage.accountPrivacyTitle}
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-[#0B1528]/75">
              {isAuthenticated
                ? `${t.settingsPage.signedInAccountPrefix} ${citizenEmail || t.settingsPage.signedInAccountFallback}. ${t.settingsPage.signedInPrivacyCopy}`
                : t.settingsPage.guestPrivacyCopy}
            </p>

            {sessionNotice && (
              <p className="rounded-xl border border-[#047857]/35 bg-[#047857]/[0.05] px-4 py-2.5 text-xs font-semibold text-[#0B1528]">
                {sessionNotice}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {!confirmingClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmingClear(true)}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#0B1528] cursor-pointer"
                >
                  {t.settingsPage.clearDraftsBtn}
                </button>
              ) : (
                <div
                  role="region"
                  aria-label={t.settingsPage.confirmRegionAria}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-[#0B1528]/25 bg-[#0B1528]/[0.04] px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-[#0B1528]">
                    {t.settingsPage.confirmClearQuestion}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetLocal}
                    className="rounded-lg bg-[#0B1528] px-3 py-1 font-semibold text-[#F8FAFC] hover:bg-[#047857] cursor-pointer"
                  >
                    {t.settingsPage.confirmClearBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingClear(false)}
                    className="rounded-lg border border-[#0B1528]/20 bg-[#F8FAFC] px-3 py-1 font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
                  >
                    {t.settingsPage.cancelBtn}
                  </button>
                </div>
              )}

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0B1528] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#047857] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.settingsPage.signOutBtn}</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex min-h-[40px] items-center rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#047857]/90"
                >
                  {t.settingsPage.signInSyncBtn}
                </Link>
              )}
            </div>
          </EditorialCard>

          <EmailSecurityCard />
        </div>

        {/* Right Column: Privacy Assurance + Expandable Technical Service Diagnostics */}
        <aside className="space-y-5 lg:col-span-5">
          <EditorialCard surface="navy" className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6EE7B7]">
              Session &amp; Policy Posture
            </p>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Zero Secrets in Browser · RLS Active
            </h2>
            <p className="text-xs leading-relaxed text-[#F8FAFC]/80">
              {t.settingsPage.securityFootnote}{' '}
              <Link to="/privacy" className="font-semibold text-[#6EE7B7] underline underline-offset-4">
                {t.settingsPage.reviewPrivacyLink} →
              </Link>
            </p>
          </EditorialCard>

          <EditorialCard surface="porcelain" className="p-0 overflow-hidden">
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#0B1528]/[0.025]">
                <div className="flex items-center gap-2.5">
                  <Activity className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0B1528]">
                      {t.settingsPage.backendSectionTitle}
                    </h2>
                    <p className="text-[11px] text-[#0B1528]/65">{t.settingsPage.aiSectionTitle}</p>
                  </div>
                </div>
                <span className="rounded-lg border border-[#0B1528]/15 px-2.5 py-1 text-[11px] font-semibold text-[#0B1528] group-open:bg-[#0B1528] group-open:text-[#F8FAFC]">
                  Diagnostics
                </span>
              </summary>

              <div className="space-y-4 border-t border-[#0B1528]/10 px-5 py-4">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void runHealthCheck()}
                    disabled={checkingHealth}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{t.settingsPage.recheck}</span>
                  </button>
                </div>

                <dl className="space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-[#0B1528]/10 pb-2.5">
                    <dt className="font-medium text-[#0B1528]/75">
                      {t.settingsPage.supabaseClientLabel}
                    </dt>
                    <dd>
                      <StatusBadge tone={appEnv.isSupabaseConfigured ? 'emerald' : 'dashed'}>
                        {appEnv.isSupabaseConfigured
                          ? t.settingsPage.configuredTag
                          : t.settingsPage.pendingTag}
                      </StatusBadge>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between border-b border-[#0B1528]/10 pb-2.5">
                    <dt className="font-medium text-[#0B1528]/75">{t.settingsPage.fastApiLabel}</dt>
                    <dd>
                      <StatusBadge
                        tone={!initialChecked ? 'dashed' : health ? 'emerald' : 'outline'}
                      >
                        {!initialChecked
                          ? t.settingsPage.checkingTag
                          : health
                            ? t.settingsPage.reachableTag
                            : t.settingsPage.offlineTag}
                      </StatusBadge>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between border-b border-[#0B1528]/10 pb-2.5">
                    <dt className="font-medium text-[#0B1528]/75">{t.settingsPage.postgresLabel}</dt>
                    <dd className="font-semibold text-[#0B1528]">
                      {health?.database_reachable
                        ? t.settingsPage.connectedTag
                        : t.settingsPage.unverifiedTag}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between border-b border-[#0B1528]/10 pb-2.5">
                    <dt className="font-medium text-[#0B1528]/75">{t.settingsPage.geminiLabel}</dt>
                    <dd className="font-semibold text-[#0B1528]">
                      {aiStatus?.gemini_configured
                        ? `${t.settingsPage.activePrefix} (${aiStatus.gemini_model})`
                        : t.settingsPage.unavailableTag}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between border-b border-[#0B1528]/10 pb-2.5">
                    <dt className="font-medium text-[#0B1528]/75">{t.settingsPage.adaptionLabel}</dt>
                    <dd className="font-semibold text-[#0B1528]">
                      {aiStatus?.adaption_configured
                        ? `${t.settingsPage.activePrefix} (${aiStatus.adaption_model})`
                        : t.settingsPage.notConfiguredTag}
                    </dd>
                  </div>
                </dl>
              </div>
            </details>
          </EditorialCard>
        </aside>
      </div>
    </PageShell>
  )
}
