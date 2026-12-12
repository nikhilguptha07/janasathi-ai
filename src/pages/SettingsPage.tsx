import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, RefreshCw, RotateCcw, Sliders } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import { appEnv } from '../config/env'
import { fetchApiHealth, fetchAssistantStatus } from '../services/apiClient'
import type { ApiHealthResponse, AssistantStatusResponse } from '../types'

export function SettingsPage() {
  const navigate = useNavigate()
  const { language, setLanguage, t } = useLanguage()
  const { userMotionOverride, setUserMotionOverride, replayIntro } = useMotionPreference()
  const { isAuthenticated, citizenEmail, signOut, resetLocalSession } = useSession()
  const [health, setHealth] = useState<ApiHealthResponse | null>(null)
  const [aiStatus, setAiStatus] = useState<AssistantStatusResponse | null>(null)
  const [initialChecked, setInitialChecked] = useState(false)
  const [checkingHealth, setCheckingHealth] = useState(false)

  const checkBackend = async () => {
    setCheckingHealth(true)
    const [healthRes, aiRes] = await Promise.all([fetchApiHealth(), fetchAssistantStatus()])
    setHealth(healthRes.ok && healthRes.data ? healthRes.data : null)
    setAiStatus(aiRes.ok && aiRes.data ? aiRes.data : null)
    setInitialChecked(true)
    setCheckingHealth(false)
  }

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      fetchApiHealth(controller.signal),
      fetchAssistantStatus(controller.signal),
    ]).then(([healthRes, aiRes]) => {
      if (!controller.signal.aborted) {
        setHealth(healthRes.ok && healthRes.data ? healthRes.data : null)
        setAiStatus(aiRes.ok && aiRes.data ? aiRes.data : null)
        setInitialChecked(true)
      }
    })
    return () => controller.abort()
  }, [])

  const handleReplayIntro = () => {
    replayIntro()
    navigate('/')
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <PageShell
      surface="cream"
      eyebrow={t.settingsPage.eyebrow}
      title={t.settingsPage.title}
      subtitle={t.settingsPage.subtitle}
      badge={health?.database_reachable ? 'Live Services Connected' : 'Diagnostics'}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditorialCard surface="cream" className="space-y-6">
          <div className="flex items-center gap-2.5 border-b border-[#A52E36]/20 pb-3 text-[#351016]">
            <Sliders className="h-5 w-5 text-[#A52E36]" aria-hidden="true" />
            <h2 className="font-display text-xl font-extrabold">
              {t.settingsPage.languageSectionTitle}
            </h2>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A52E36]">
              Interface Script
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                    language === item.code
                      ? 'border-[#351016] bg-[#351016] text-[#FFE5DE]'
                      : 'border-[#A52E36]/30 bg-[#FFB29D]/14 text-[#351016] hover:border-[#351016]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A52E36]">
              Motion Accessibility
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(
                [
                  { mode: 'system', label: 'System Default' },
                  { mode: 'reduced', label: 'Reduced Motion' },
                  { mode: 'full', label: 'Full Animation' },
                ] as const
              ).map((item) => (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => setUserMotionOverride(item.mode)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                    userMotionOverride === item.mode
                      ? 'border-[#A52E36] bg-[#A52E36] text-[#FFE5DE]'
                      : 'border-[#A52E36]/30 bg-[#FFB29D]/14 text-[#351016] hover:border-[#351016]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-[#A52E36]/20 pt-5">
            <button
              type="button"
              onClick={handleReplayIntro}
              className="inline-flex items-center gap-2 rounded-full border border-[#351016]/35 px-4 py-2 text-xs font-bold text-[#351016] transition-colors hover:bg-[#351016] hover:text-[#FFE5DE] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay 6s Intro on Home</span>
            </button>

            <button
              type="button"
              onClick={resetLocalSession}
              className="rounded-full border border-[#E25454] px-4 py-2 text-xs font-bold text-[#A52E36] transition-colors hover:bg-[#E25454] hover:text-[#FFE5DE] cursor-pointer"
            >
              Clear Local Guest Data
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-2 rounded-full bg-[#351016] px-4 py-2 text-xs font-bold text-[#FF806A] transition-colors hover:bg-[#A52E36] hover:text-[#FFE5DE] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out ({citizenEmail})</span>
              </button>
            )}
          </div>
        </EditorialCard>

        <EditorialCard surface="peach" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#A52E36]/20 pb-3">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#351016]">
                {t.settingsPage.backendSectionTitle}
              </h2>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#A52E36]">
                {t.settingsPage.aiSectionTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void checkBackend()}
              disabled={checkingHealth}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#351016] bg-[#351016] px-4 py-1.5 text-xs font-bold text-[#FFE5DE] hover:bg-[#A52E36] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
              <span>{t.settingsPage.recheck}</span>
            </button>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-[#A52E36]/18 pb-2.5">
              <dt className="font-medium text-[#351016]/80">Frontend Supabase Client</dt>
              <dd>
                <StatusBadge tone={appEnv.isSupabaseConfigured ? 'crimson' : 'rose'}>
                  {appEnv.isSupabaseConfigured ? 'Configured' : 'Pending'}
                </StatusBadge>
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#A52E36]/18 pb-2.5">
              <dt className="font-medium text-[#351016]/80">FastAPI Backend</dt>
              <dd>
                <StatusBadge
                  tone={!initialChecked ? 'peach' : health ? 'crimson' : 'rose'}
                >
                  {!initialChecked
                    ? 'Checking...'
                    : health
                      ? `Online (${health.status})`
                      : 'Unreachable'}
                </StatusBadge>
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#A52E36]/18 pb-2.5">
              <dt className="font-medium text-[#351016]/80">Supabase PostgreSQL</dt>
              <dd className="font-bold text-[#351016]">
                {health?.database_reachable ? 'Connected' : 'Pending Credentials / Migrations'}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#A52E36]/18 pb-2.5">
              <dt className="font-medium text-[#351016]/80">Gemini API (Server-Side)</dt>
              <dd className="font-bold text-[#351016]">
                {aiStatus
                  ? aiStatus.gemini_configured
                    ? `Ready (${aiStatus.gemini_model})`
                    : `Key Pending (${aiStatus.gemini_model})`
                  : 'Checking...'}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#A52E36]/18 pb-2.5">
              <dt className="font-medium text-[#351016]/80">Adaption AI Failover</dt>
              <dd className="font-bold text-[#351016]">
                {aiStatus
                  ? aiStatus.adaption_configured
                    ? `Ready (${aiStatus.adaption_model})`
                    : `Optional Key Pending (${aiStatus.adaption_model})`
                  : 'Checking...'}
              </dd>
            </div>
          </dl>

          <p className="text-xs leading-relaxed text-[#351016]/80">
            {health?.message ??
              'Start the FastAPI server inside backend/ and configure .env files with your Supabase, Gemini, and optional Adaption credentials.'}
          </p>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
