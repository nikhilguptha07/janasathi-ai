import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { EngravedIrisSpecimen } from '../brand/EngravedIrisArtwork'
import { IrisLogo } from '../brand/IrisLogo'
import { OFFICIAL_GOVERNMENT_PORTALS } from '../../data/officialSources'
import { useLanguage } from '../../context/contextStore'

export function Footer() {
  const { t } = useLanguage()

  return (
    <footer className="relative overflow-hidden border-t border-[#F8FAFC]/12 bg-[#0B1528] text-[#F8FAFC]">
      <EngravedIrisSpecimen
        surface="navy"
        accentOpacity={0.14}
        className="absolute -bottom-24 right-[-30px] h-72 w-72 sm:right-6"
      />

      <div className="relative z-10 mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <div className="flex items-center gap-3">
              <IrisLogo size={34} variant="navy" />
              <div>
                <p className="font-display text-base font-bold tracking-[0.06em] text-[#F8FAFC]">
                  {t.brandName}
                </p>
                <p className="text-xs text-[#F8FAFC]/70">{t.tagline}</p>
              </div>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#F8FAFC]/75">
              {t.footer.disclaimer}
            </p>
            <p className="text-xs font-medium text-[#34D399]">
              Team Abbc · Rack It Up 2026
            </p>
          </div>

          <div className="space-y-3.5 md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]/65">
              {t.footer.officialTitle}
            </h2>
            <ul className="space-y-2.5 text-sm">
              {OFFICIAL_GOVERNMENT_PORTALS.map((portal) => (
                <li key={portal.id}>
                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1.5 text-[#F8FAFC]/90 transition-colors hover:text-[#F8FAFC]"
                  >
                    <span className="border-b border-transparent group-hover:border-[#047857]">
                      {portal.name}
                    </span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-[#047857] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3.5 md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]/65">
              Platform Tools
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/schemes"
                  className="text-[#F8FAFC]/85 transition-colors hover:text-[#F8FAFC] hover:underline hover:decoration-[#047857] hover:underline-offset-4"
                >
                  {t.nav.schemes}
                </Link>
              </li>
              <li>
                <Link
                  to="/eligibility"
                  className="text-[#F8FAFC]/85 transition-colors hover:text-[#F8FAFC] hover:underline hover:decoration-[#047857] hover:underline-offset-4"
                >
                  {t.nav.eligibility}
                </Link>
              </li>
              <li>
                <Link
                  to="/compare"
                  className="text-[#F8FAFC]/85 transition-colors hover:text-[#F8FAFC] hover:underline hover:decoration-[#047857] hover:underline-offset-4"
                >
                  {t.nav.compare}
                </Link>
              </li>
              <li>
                <Link
                  to="/documents"
                  className="text-[#F8FAFC]/85 transition-colors hover:text-[#F8FAFC] hover:underline hover:decoration-[#047857] hover:underline-offset-4"
                >
                  {t.nav.documents}
                </Link>
              </li>
              <li>
                <Link
                  to="/assistant"
                  className="text-[#F8FAFC]/85 transition-colors hover:text-[#F8FAFC] hover:underline hover:decoration-[#047857] hover:underline-offset-4"
                >
                  {t.nav.assistant}
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="text-[#F8FAFC]/85 transition-colors hover:text-[#F8FAFC] hover:underline hover:decoration-[#047857] hover:underline-offset-4"
                >
                  {t.footer.about}
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="text-[#F8FAFC]/85 transition-colors hover:text-[#047857]"
                >
                  {t.footer.privacy}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#F8FAFC]/12 pt-6 text-xs text-[#F8FAFC]/65 sm:flex-row sm:items-center">
          <p>{t.footer.copyright}</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy" className="transition-colors hover:text-[#F8FAFC]">
              {t.footer.privacy}
            </Link>
            <Link to="/about" className="transition-colors hover:text-[#F8FAFC]">
              {t.footer.about}
            </Link>
            <Link to="/settings" className="transition-colors hover:text-[#F8FAFC]">
              {t.nav.settings}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
