import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, RefreshCw, RotateCcw, Sliders } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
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
  const [checkingHealth, setCheckingHealth] = useState(false)

  const checkBackend = async () => {
    setCheckingHealth(true)
    const [healthRes, aiRes] = await Promise.all([fetchApiHealth(), fetchAssistantStatus()])
    setHealth(healthRes.ok && healthRes.data ? healthRes.data : null)
    setAiStatus(aiRes.ok && aiRes.data ? aiRes.data : null)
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
      eyebrow={t.settingsPage.eyebrow}
      title={t.settingsPage.title}
      subtitle={t.settingsPage.subtitle}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditorialCard surface="dark" className="space-y-6">
          <div className="flex items-center gap-2.5 text-[#FF806A]">
            <Sliders className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
              {t.settingsPage.languageSectionTitle}
            </h2>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB29D]">
              Interface Script
            </p>
            <div className="grid grid-cols-3 gap-2">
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
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    language === item.code
                      ? 'border-[#FF806A] bg-[#FF806A] text-[#351016]'
                      : 'border-[#A52E36]/55 text-[#FFE5DE] hover:border-[#FFB29D]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB29D]">
              Motion Preference
            </p>
            <div className="grid grid-cols-3 gap-2">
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
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    userMotionOverride === item.mode
                      ? 'border-[#FF806A] bg-[#A52E36] text-[#FFE5DE]'
                      : 'border-[#A52E36]/55 text-[#FFB29D] hover:border-[#FFB29D]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-[#A52E36]/35 pt-4">
            <button
              type="button"
              onClick={handleReplayIntro}
              className="inline-flex items-center gap-2 rounded-full border border-[#FFB29D]/40 px-4 py-2 text-xs font-semibold text-[#FFE5DE] hover:border-[#FF806A] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay 6s Intro on Home</span>
            </button>

            <button
              type="button"
              onClick={resetLocalSession}
              className="rounded-full border border-[#E25454]/60 px-4 py-2 text-xs font-semibold text-[#E25454] hover:bg-[#E25454]/15 cursor-pointer"
            >
              Clear Local Guest Data
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-2 rounded-full border border-[#FF806A]/60 px-4 py-2 text-xs font-semibold text-[#FF806A] hover:bg-[#FF806A]/15 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out ({citizenEmail})</span>
              </button>
            )}
          </div>
        </EditorialCard>

        <EditorialCard surface="light" className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#351016]">
              {t.settingsPage.backendSectionTitle}
            </h2>
            <button
              type="button"
              onClick={() => void checkBackend()}
              disabled={checkingHealth}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#A52E36]/35 px-3 py-1.5 text-xs font-semibold text-[#351016] hover:border-[#351016] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
              <span>{t.settingsPage.recheck}</span>
            </button>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-[#A52E36]/20 pb-2">
              <dt className="text-[#A52E36]">Frontend Supabase Client</dt>
              <dd className="font-semibold text-[#351016]">
                {appEnv.isSupabaseConfigured ? 'Configured (.env)' : 'Credentials Missing'}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#A52E36]/20 pb-2">
              <dt className="text-[#A52E36]">FastAPI Backend</dt>
              <dd className="font-semibold text-[#351016]">
                {health ? `Online (${health.status})` : 'Unreachable / Not Running'}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#A52E36]/20 pb-2">
              <dt className="text-[#A52E36]">Supabase PostgreSQL Reachable</dt>
              <dd className="font-semibold text-[#351016]">
                {health?.database_reachable ? 'Connected' : 'Pending Credentials / Migrations'}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#A52E36]/20 pb-2">
              <dt className="text-[#A52E36]">Gemini API (FastAPI Server)</dt>
              <dd className="font-semibold text-[#351016]">
                {aiStatus
                  ? aiStatus.gemini_configured
                    ? `Configured (${aiStatus.gemini_model})`
                    : `API Key Pending (${aiStatus.gemini_model})`
                  : 'Checking...'}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#A52E36]/20 pb-2">
              <dt className="text-[#A52E36]">Adaption AI (Responses API)</dt>
              <dd className="font-semibold text-[#351016]">
                {aiStatus
                  ? aiStatus.adaption_configured
                    ? `Configured (${aiStatus.adaption_model})`
                    : `Optional Key Pending (${aiStatus.adaption_model})`
                  : 'Checking...'}
              </dd>
            </div>
          </dl>

          <p className="text-xs leading-relaxed text-[#351016]/75">
            {health?.message ??
              'Start the FastAPI server inside backend/ and configure .env files with your Supabase, Gemini, and optional Adaption credentials.'}
          </p>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
