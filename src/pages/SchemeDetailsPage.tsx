import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Bookmark, BookmarkCheck, CheckSquare } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { SCHEME_CATEGORY_BLUEPRINTS } from '../data/officialSources'
import { useSession } from '../context/contextStore'

export function SchemeDetailsPage() {
  const { slug } = useParams<{ slug: string }>()
  const { savedSchemeSlugs, toggleSavedScheme } = useSession()

  const category =
    SCHEME_CATEGORY_BLUEPRINTS.find((item) => item.slug === slug) ??
    SCHEME_CATEGORY_BLUEPRINTS[0]

  const isSaved = savedSchemeSlugs.includes(category.slug)

  return (
    <PageShell
      eyebrow={`Scheme Blueprint · ${category.ministryScope}`}
      title={category.title}
      subtitle={category.summary}
      badge={category.phase2Status}
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/schemes"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FFB29D] hover:text-[#FF806A]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Scheme Explorer</span>
          </Link>

          <button
            type="button"
            onClick={() => toggleSavedScheme(category.slug)}
            className="inline-flex items-center gap-2 rounded-full border border-[#A52E36]/60 px-4 py-2 text-xs font-semibold text-[#FFE5DE] hover:border-[#FF806A] cursor-pointer"
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-4 w-4 text-[#FF806A]" />
                <span>Saved in Citizen Workspace</span>
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4 text-[#FFB29D]" />
                <span>Bookmark Domain</span>
              </>
            )}
          </button>
        </div>

        <PhaseNotice description="This detail blueprint outlines the verified structural fields prepared for Supabase PostgreSQL & FastAPI synchronization in Phase 2. Always verify final notification circulars and deadlines on the official portal linked below." />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <EditorialCard surface="light" className="space-y-6 lg:col-span-7">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#351016]">
                Primary Citizen Groups Covered
              </h2>
              <ul className="mt-4 space-y-2.5">
                {category.targetCitizens.map((group) => (
                  <li key={group} className="flex items-center gap-3 text-sm text-[#351016]/85">
                    <span className="h-2 w-2 rounded-full bg-[#A52E36]" />
                    <span>{group}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#A52E36]/20 pt-6">
              <h3 className="font-display text-xl font-bold text-[#351016]">
                Preparation Steps
              </h3>
              <ol className="mt-4 space-y-3 text-sm text-[#351016]/85">
                <li>1. Confirm state/central eligibility thresholds on the official portal.</li>
                <li>2. Assemble and validate identity, domicile, and category documents.</li>
                <li>3. Submit your application directly via the authentic Government portal.</li>
              </ol>
            </div>
          </EditorialCard>

          <EditorialCard surface="dark" className="flex flex-col justify-between space-y-6 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#FF806A]">
                <CheckSquare className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
                  Expected Document Checklist
                </h2>
              </div>

              <ul className="space-y-2.5">
                {category.sampleDocuments.map((doc) => (
                  <li
                    key={doc}
                    className="rounded-xl border border-[#A52E36]/45 bg-[#A52E36]/15 px-3.5 py-2.5 text-sm text-[#FFE5DE]"
                  >
                    {doc}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 border-t border-[#A52E36]/35 pt-5">
              <a
                href={category.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FF806A] px-6 py-3 text-sm font-semibold text-[#351016] transition-colors hover:bg-[#FFE5DE]"
              >
                <span>Visit {category.officialPortalName}</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>

              <MagneticButton to="/eligibility" variant="ghost" className="w-full">
                <span>Check Eligibility Readiness</span>
              </MagneticButton>
            </div>
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
