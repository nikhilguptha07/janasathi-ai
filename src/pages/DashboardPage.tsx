import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, CheckCircle2, Compass, FileText, Settings } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { SCHEME_CATEGORY_BLUEPRINTS } from '../data/officialSources'
import { useLanguage, useSession } from '../context/contextStore'

export function DashboardPage() {
  const { language } = useLanguage()
  const {
    citizenName,
    isGuest,
    savedSchemeSlugs,
    journeyMilestones,
    eligibilityDraft,
    documentsDraft,
    supabaseStatusText,
  } = useSession()

  const savedCategories = SCHEME_CATEGORY_BLUEPRINTS.filter((cat) =>
    savedSchemeSlugs.includes(cat.slug),
  )
  const completedSteps = journeyMilestones.filter((m) => m.status === 'completed').length

  return (
    <PageShell
      eyebrow="Citizen Workspace"
      title={`Welcome, ${citizenName}.`}
      subtitle="A quiet editorial overview of your saved scheme domains, checklist preparation, and regional preferences."
      badge={isGuest ? 'Guest Mode Active' : 'Citizen Session'}
    >
      <div className="space-y-8">
        <PhaseNotice
          title="Phase 1 Workspace Readiness"
          description={`${supabaseStatusText}. All progress below reflects only actions you take in this browser—zero fabricated statistics.`}
        />

        {/* Editorial Tri-Column Summary */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <EditorialCard surface="light" className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[#A52E36]">
                Saved Domains
              </span>
              <Bookmark className="h-4 w-4 text-[#A52E36]" aria-hidden="true" />
            </div>
            <p className="font-display text-4xl font-extrabold text-[#351016]">
              {savedCategories.length}
            </p>
            <p className="text-xs leading-relaxed text-[#351016]/75">
              Bookmark relevant scheme domains in the Explorer to track required documents.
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
                Journey Progress
              </span>
              <Compass className="h-4 w-4 text-[#FF806A]" aria-hidden="true" />
            </div>
            <p className="font-display text-4xl font-extrabold text-[#FFE5DE]">
              {completedSteps} / {journeyMilestones.length}
            </p>
            <p className="text-xs leading-relaxed text-[#FFB29D]/80">
              Checklist milestones marked ready in your local citizen journey.
            </p>
            <Link
              to="/journey"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF806A] hover:text-[#FFE5DE]"
            >
              <span>View My Journey</span>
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
              Active UI Language: {language.toUpperCase()} · Prepared for Gemini multimodal review.
            </p>
            <Link
              to="/documents"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE5DE] hover:text-[#FF806A]"
            >
              <span>Inspect Documents</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </EditorialCard>
        </div>

        {/* Lower Split: Saved Schemes + Profile Snapshot */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <EditorialCard surface="dark" className="space-y-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
                Bookmarked Scheme Domains
              </h2>
              <Link
                to="/schemes"
                className="text-xs font-semibold uppercase tracking-wider text-[#FF806A] hover:underline"
              >
                Explore All
              </Link>
            </div>

            {savedCategories.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#A52E36]/55 p-6 text-sm text-[#FFB29D]/80">
                No scheme domains bookmarked yet. Visit the Scheme Explorer to bookmark categories
                you want to track.
              </div>
            ) : (
              <ul className="space-y-3">
                {savedCategories.map((cat) => (
                  <li
                    key={cat.slug}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[#A52E36]/45 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-display text-base font-bold text-[#FFE5DE]">{cat.title}</p>
                      <p className="text-xs text-[#FFB29D]/75">{cat.ministryScope}</p>
                    </div>
                    <Link
                      to={`/schemes/${cat.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF806A] hover:text-[#FFE5DE]"
                    >
                      <span>Open Blueprint</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </EditorialCard>

          <EditorialCard surface="dark" className="space-y-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
                Eligibility Profile Draft
              </h2>
              <Link
                to="/settings"
                aria-label="Open Settings"
                className="text-[#FFB29D] hover:text-[#FF806A]"
              >
                <Settings className="h-4 w-4" />
              </Link>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-[#A52E36]/30 pb-2">
                <dt className="text-[#FFB29D]/75">State / UT</dt>
                <dd className="font-medium text-[#FFE5DE]">
                  {eligibilityDraft.stateOrUt || 'Not specified yet'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[#A52E36]/30 pb-2">
                <dt className="text-[#FFB29D]/75">Age Band</dt>
                <dd className="font-medium text-[#FFE5DE]">
                  {eligibilityDraft.ageGroup || 'Not specified yet'}
                </dd>
              </div>
              <div className="flex justify-between border-b border-[#A52E36]/30 pb-2">
                <dt className="text-[#FFB29D]/75">Occupation</dt>
                <dd className="font-medium text-[#FFE5DE]">
                  {eligibilityDraft.occupation || 'Not specified yet'}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between pt-2">
              <StatusBadge tone="peach">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#FF806A]" />
                <span>Guest Ready</span>
              </StatusBadge>
              <Link
                to="/eligibility"
                className="text-xs font-semibold uppercase tracking-wider text-[#FF806A] hover:underline"
              >
                Update Profile →
              </Link>
            </div>
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
