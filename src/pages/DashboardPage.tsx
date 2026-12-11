import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Bookmark, CheckCircle2, Compass, FileText, LogOut, Save } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useLanguage, useSession } from '../context/contextStore'
import type { CitizenProfile, CitizenProfileUpdatePayload, SupportedLanguage } from '../types'

function CitizenProfileForm({
  initialProfile,
  defaultLanguage,
  onSave,
}: {
  initialProfile: CitizenProfile | null
  defaultLanguage: SupportedLanguage
  onSave: (payload: CitizenProfileUpdatePayload) => Promise<{ ok: boolean; error?: string }>
}) {
  const { setLanguage } = useLanguage()
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? '')
  const [stateOrUt, setStateOrUt] = useState(initialProfile?.state_or_ut ?? '')
  const [district, setDistrict] = useState(initialProfile?.district ?? '')
  const [ageBand, setAgeBand] = useState(initialProfile?.age_band ?? '')
  const [occupation, setOccupation] = useState(initialProfile?.occupation ?? '')
  const [prefLang, setPrefLang] = useState<SupportedLanguage>(
    initialProfile?.preferred_language ?? defaultLanguage,
  )
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveMessage('')
    const res = await onSave({
      full_name: fullName,
      preferred_language: prefLang,
      state_or_ut: stateOrUt,
      district,
      age_band: ageBand,
      occupation,
    })
    setSaving(false)
    if (res.ok) {
      setLanguage(prefLang)
      setSaveMessage('Citizen profile saved to Supabase PostgreSQL.')
    } else {
      setSaveMessage(res.error ?? 'Failed to update profile.')
    }
  }

  return (
    <form onSubmit={handleSaveProfile} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="dash-name"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            Full Name
          </label>
          <input
            id="dash-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="dash-lang"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            Preferred Language
          </label>
          <select
            id="dash-lang"
            value={prefLang}
            onChange={(e) => setPrefLang(e.target.value as SupportedLanguage)}
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          >
            <option value="en">English</option>
            <option value="te">Telugu (తెలుగు)</option>
            <option value="hi">Hindi (हिन्दी)</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="dash-state"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            State / UT
          </label>
          <input
            id="dash-state"
            type="text"
            value={stateOrUt}
            onChange={(e) => setStateOrUt(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="dash-district"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            District
          </label>
          <input
            id="dash-district"
            type="text"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="dash-age"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            Age Band
          </label>
          <input
            id="dash-age"
            type="text"
            value={ageBand}
            onChange={(e) => setAgeBand(e.target.value)}
            placeholder="e.g., 18 - 25"
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="dash-occ"
            className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
          >
            Occupation
          </label>
          <input
            id="dash-occ"
            type="text"
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            placeholder="e.g., Student, Farmer"
            className="mt-1.5 w-full rounded-xl border border-[#A52E36]/60 bg-[#351016] px-3.5 py-2.5 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
          />
        </div>
      </div>

      {saveMessage && (
        <p
          role="status"
          className="rounded-xl border border-[#FF806A]/45 bg-[#A52E36]/25 px-3.5 py-2.5 text-xs text-[#FFE5DE]"
        >
          {saveMessage}
        </p>
      )}

      <MagneticButton type="submit" variant="primary" disabled={saving}>
        <Save className="h-4 w-4" />
        <span>{saving ? 'Saving Profile...' : 'Save Citizen Profile'}</span>
      </MagneticButton>
    </form>
  )
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const {
    citizenName,
    citizenEmail,
    profile,
    savedSchemeSlugs,
    progressRemote,
    journeyMilestones,
    documentsDraft,
    backendError,
    syncStatus,
    saveProfile,
    signOut,
  } = useSession()

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const completedSteps = journeyMilestones.filter((m) => m.status === 'completed').length
  const profileFormKey = `${profile?.id ?? 'loading'}:${profile?.updated_at ?? ''}`

  return (
    <PageShell
      eyebrow="Protected Citizen Workspace"
      title={`Welcome, ${citizenName}.`}
      subtitle={`Authenticated as ${citizenEmail}. Manage your persistent profile, saved scheme bookmarks, and application readiness.`}
      badge={
        syncStatus === 'connected'
          ? 'SYNC: ONLINE'
          : syncStatus === 'checking'
            ? 'SYNC: CHECKING'
            : 'SYNC: OFFLINE'
      }
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <StatusBadge tone="coral">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Authenticated Session</span>
          </StatusBadge>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 rounded-full border border-[#A52E36]/60 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FFE5DE] hover:border-[#FF806A] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {backendError && <PhaseNotice title="Backend Sync Notice" description={backendError} />}

        {/* Editorial Tri-Column Summary */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <EditorialCard surface="light" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[#A52E36]">
                Saved Schemes
              </span>
              <Bookmark className="h-4 w-4 text-[#A52E36]" aria-hidden="true" />
            </div>
            <p className="font-display text-4xl font-extrabold text-[#351016]">
              {savedSchemeSlugs.length}
            </p>
            <p className="text-xs leading-relaxed text-[#351016]/75">
              User-isolated bookmarks persisted in Supabase PostgreSQL.
            </p>
            <Link
              to="/schemes"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
            >
              <span>Browse Schemes</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </EditorialCard>

          <EditorialCard surface="dark" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[#FF806A]">
                Tracked Progress
              </span>
              <Compass className="h-4 w-4 text-[#FF806A]" aria-hidden="true" />
            </div>
            <p className="font-display text-4xl font-extrabold text-[#FFE5DE]">
              {progressRemote.length > 0
                ? progressRemote.length
                : `${completedSteps} / ${journeyMilestones.length}`}
            </p>
            <p className="text-xs leading-relaxed text-[#FFB29D]/80">
              {progressRemote.length > 0
                ? 'Application readiness entries synced with Supabase.'
                : 'Local citizen roadmap steps completed.'}
            </p>
            <Link
              to="/journey"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF806A] hover:text-[#FFE5DE]"
            >
              <span>Open My Journey</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </EditorialCard>

          <EditorialCard surface="crimson" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[#FFB29D]">
                Documents Staged
              </span>
              <FileText className="h-4 w-4 text-[#FFE5DE]" aria-hidden="true" />
            </div>
            <p className="font-display text-4xl font-extrabold text-[#FFE5DE]">
              {documentsDraft.length}
            </p>
            <p className="text-xs leading-relaxed text-[#FFE5DE]/80">
              Document intelligence pipeline scheduled after Phase 2.
            </p>
            <Link
              to="/documents"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE5DE] hover:text-[#FF806A]"
            >
              <span>Documents Page</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </EditorialCard>
        </div>

        {/* Lower Split: Citizen Profile Form + Bookmarked Schemes */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <EditorialCard surface="dark" className="space-y-5 lg:col-span-7">
            <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
              Citizen Profile (Supabase PostgreSQL)
            </h2>
            <CitizenProfileForm
              key={profileFormKey}
              initialProfile={profile}
              defaultLanguage={language}
              onSave={saveProfile}
            />
          </EditorialCard>

          <EditorialCard surface="dark" className="space-y-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
                Bookmarked Items
              </h2>
              <Link
                to="/schemes"
                className="text-xs font-semibold uppercase tracking-wider text-[#FF806A] hover:underline"
              >
                Explore All
              </Link>
            </div>

            {savedSchemeSlugs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#A52E36]/55 p-6 text-sm text-[#FFB29D]/80">
                No bookmarked schemes yet. Bookmark items in Scheme Explorer to sync them to your
                account.
              </div>
            ) : (
              <ul className="space-y-3">
                {savedSchemeSlugs.map((slug) => (
                  <li
                    key={slug}
                    className="flex items-center justify-between rounded-2xl border border-[#A52E36]/45 p-3.5"
                  >
                    <span className="font-display text-sm font-semibold text-[#FFE5DE]">{slug}</span>
                    <Link
                      to={`/schemes/${slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF806A] hover:text-[#FFE5DE]"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
