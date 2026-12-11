import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Bookmark, BookmarkCheck, Search } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { SCHEME_CATEGORY_BLUEPRINTS } from '../data/officialSources'
import { useSession } from '../context/contextStore'

export function SchemesPage() {
  const { savedSchemeSlugs, toggleSavedScheme } = useSession()
  const [query, setQuery] = useState('')
  const [selectedCitizenGroup, setSelectedCitizenGroup] = useState('All')

  const citizenFilters = ['All', 'Students', 'Farmers', 'Health', 'Employment', 'Women', 'Accessibility']

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SCHEME_CATEGORY_BLUEPRINTS.filter((cat) => {
      const matchesQuery =
        !q ||
        cat.title.toLowerCase().includes(q) ||
        cat.summary.toLowerCase().includes(q) ||
        cat.ministryScope.toLowerCase().includes(q) ||
        cat.targetCitizens.some((t) => t.toLowerCase().includes(q))

      const matchesGroup =
        selectedCitizenGroup === 'All' ||
        cat.title.toLowerCase().includes(selectedCitizenGroup.toLowerCase()) ||
        cat.summary.toLowerCase().includes(selectedCitizenGroup.toLowerCase())

      return matchesQuery && matchesGroup
    })
  }, [query, selectedCitizenGroup])

  return (
    <PageShell
      eyebrow="01 / Scheme Explorer"
      title="Discover verified public pathways."
      subtitle="Explore official Government of India civic domains, expected document readiness, and authoritative source portals without fabricated benefit promises."
      badge="Phase 1 Domain Blueprints"
    >
      <div className="space-y-8">
        <PhaseNotice
          title="Verified Portal Architecture (No Fabricated Scheme Data)"
          description="JANASATHI AI never fabricates payout figures or approval probabilities. Live Central & State scheme records will synchronize from Supabase PostgreSQL via Python FastAPI in Phase 2; meanwhile, each domain below links directly to authentic Government of India portals."
        />

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-4 rounded-3xl border border-[#A52E36]/45 bg-[#351016] p-5 sm:p-6">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FFB29D]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search scheme domains, ministries, or citizen needs..."
              aria-label="Search scheme domains"
              className="w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] py-3 pl-11 pr-4 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/50 focus:border-[#FF806A] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {citizenFilters.map((filter) => {
              const active = selectedCitizenGroup === filter
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setSelectedCitizenGroup(filter)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#FF806A] bg-[#FF806A] text-[#351016]'
                      : 'border-[#A52E36]/55 text-[#FFB29D] hover:border-[#FFB29D] hover:text-[#FFE5DE]'
                  }`}
                >
                  {filter}
                </button>
              )
            })}
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <EditorialCard surface="dark" className="text-center">
            <p className="text-base font-medium text-[#FFE5DE]">
              No matching public domains for "{query}".
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setSelectedCitizenGroup('All')
              }}
              className="mt-4 rounded-full border border-[#FF806A] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#FF806A] cursor-pointer"
            >
              Reset Filters
            </button>
          </EditorialCard>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((category) => {
              const isSaved = savedSchemeSlugs.includes(category.slug)
              return (
                <EditorialCard
                  key={category.slug}
                  surface="dark"
                  className="flex flex-col justify-between space-y-6 hover:border-[#FF806A]/65"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <StatusBadge tone="crimson">{category.officialPortalName}</StatusBadge>
                      <button
                        type="button"
                        onClick={() => toggleSavedScheme(category.slug)}
                        aria-label={isSaved ? `Remove ${category.title} bookmark` : `Bookmark ${category.title}`}
                        className="rounded-full border border-[#A52E36]/50 p-2 text-[#FFB29D] transition-colors hover:border-[#FF806A] hover:text-[#FF806A] cursor-pointer"
                      >
                        {isSaved ? (
                          <BookmarkCheck className="h-4 w-4 text-[#FF806A]" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <div>
                      <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
                        {category.title}
                      </h2>
                      <p className="mt-1 text-xs font-medium text-[#FFB29D]/75">
                        {category.ministryScope}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-[#FFB29D]/90">{category.summary}</p>

                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF806A]">
                        Typical Required Documents
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {category.sampleDocuments.slice(0, 3).map((doc) => (
                          <span
                            key={doc}
                            className="rounded-lg border border-[#A52E36]/40 bg-[#A52E36]/15 px-2.5 py-1 text-[11px] text-[#FFE5DE]"
                          >
                            {doc}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#A52E36]/35 pt-4">
                    <Link
                      to={`/schemes/${category.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF806A] hover:text-[#FFE5DE]"
                    >
                      <span>View Structure</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <a
                      href={category.officialPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#FFB29D] hover:text-[#FFE5DE]"
                    >
                      <span>Official Site</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </EditorialCard>
              )
            })}
          </div>
        )}
      </div>
    </PageShell>
  )
}
