import { useNavigate } from 'react-router-dom'
import { RotateCcw, Sliders } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { useLanguage, useMotionPreference, useSession } from '../context/contextStore'
import { appEnv } from '../config/env'

export function SettingsPage() {
  const navigate = useNavigate()
  const { language, setLanguage } = useLanguage()
  const { userMotionOverride, setUserMotionOverride, replayIntro } = useMotionPreference()
  const { resetLocalSession } = useSession()

  const handleReplayIntro = () => {
    replayIntro()
    navigate('/')
  }

  return (
    <PageShell
      eyebrow="Preferences & Accessibility"
      title="Language, motion, and transparency controls."
      subtitle="Customize your viewing experience across regional scripts, animation intensity, and local browser session state."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditorialCard surface="dark" className="space-y-6">
          <div className="flex items-center gap-2.5 text-[#FF806A]">
            <Sliders className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
              Language &amp; Animation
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
          </div>
        </EditorialCard>

        <EditorialCard surface="light" className="space-y-5">
          <h2 className="font-display text-xl font-bold text-[#351016]">
            Phase 2 Integration Readiness
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-[#A52E36]/20 pb-2">
              <dt className="text-[#A52E36]">Python FastAPI Gateway</dt>
              <dd className="font-semibold text-[#351016]">
                {appEnv.isPhase2BackendConfigured ? 'URL Configured' : 'Phase 2 Pending'}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#A52E36]/20 pb-2">
              <dt className="text-[#A52E36]">Supabase PostgreSQL &amp; Auth</dt>
              <dd className="font-semibold text-[#351016]">
                {appEnv.isSupabaseConfigured ? 'Configured' : 'Phase 2 Pending'}
              </dd>
            </div>
            <div className="flex justify-between border-b border-[#A52E36]/20 pb-2">
              <dt className="text-[#A52E36]">Gemini API &amp; Adaption AI</dt>
              <dd className="font-semibold text-[#351016]">Server-Side Proxy (Phase 2)</dd>
            </div>
          </dl>
          <p className="text-xs leading-relaxed text-[#351016]/75">
            All secret keys remain strictly outside the frontend build. Guest access remains
            enabled across all primary citizen workflows.
          </p>
        </EditorialCard>
      </div>
    </PageShell>
  )
}
