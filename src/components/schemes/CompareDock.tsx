import { ArrowRight, Columns3, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useLanguage, useSession } from '../../context/contextStore'

/**
 * Persistent bottom dock inside the Workspace allowing citizens & guests
 * to track selected schemes (up to 3) across Schemes, Dashboard, and Eligibility
 * before jumping into the side-by-side comparison matrix.
 */
export function CompareDock() {
  const location = useLocation()
  const { t } = useLanguage()
  const { comparedSchemeSlugs, toggleCompareScheme, clearComparedSchemes } = useSession()

  if (comparedSchemeSlugs.length === 0 || location.pathname === '/compare') {
    return null
  }

  return (
    <aside
      aria-label={t.intelligenceHub.compareBarTitle}
      className="fixed bottom-4 left-4 right-4 z-40 lg:left-[264px] lg:right-8 xl:left-[276px]"
    >
      <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-3 rounded-2xl border border-[#F8FAFC]/18 bg-[#0B1528] px-4 py-3 text-[#F8FAFC] shadow-2xl sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#34D399]">
            <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {t.intelligenceHub.compareBarTitle} ({comparedSchemeSlugs.length}/3)
            </span>
          </span>

          <div className="flex flex-wrap gap-1.5">
            {comparedSchemeSlugs.map((slug) => (
              <span
                key={slug}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F8FAFC]/20 bg-[#F8FAFC]/[0.08] px-2.5 py-1 text-xs font-medium text-[#F8FAFC]"
              >
                <span className="max-w-[170px] truncate">{slug}</span>
                <button
                  type="button"
                  onClick={() => toggleCompareScheme(slug)}
                  aria-label={`Remove ${slug} from comparison`}
                  className="rounded p-0.5 text-[#F8FAFC]/70 hover:bg-[#F8FAFC]/15 hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={clearComparedSchemes}
            className="rounded-lg border border-[#F8FAFC]/20 px-3 py-1.5 text-xs font-semibold text-[#F8FAFC]/80 hover:border-[#F8FAFC]/45 hover:text-[#F8FAFC] cursor-pointer"
          >
            {t.intelligenceHub.clearCompareBtn}
          </button>

          <Link
            to={`/compare?schemes=${encodeURIComponent(comparedSchemeSlugs.join(','))}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#059669]"
          >
            <span>{t.intelligenceHub.compareSelectedBtn}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </aside>
  )
}
