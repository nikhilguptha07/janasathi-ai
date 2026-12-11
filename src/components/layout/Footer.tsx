import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { OFFICIAL_GOVERNMENT_PORTALS } from '../../data/officialSources'
import { useLanguage } from '../../context/contextStore'

export function Footer() {
  const { t } = useLanguage()

  return (
    <footer className="border-t border-[#A52E36]/45 bg-[#351016] text-[#FFE5DE]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <IrisLogo size={32} surface="dark" />
              <div>
                <p className="font-display text-base font-bold tracking-[0.14em] text-[#FFE5DE]">
                  {t.brandName}
                </p>
                <p className="text-xs text-[#FFB29D]">{t.tagline}</p>
              </div>
            </Link>
            <p className="max-w-md text-xs leading-relaxed text-[#FFB29D]/85">
              {t.footer.disclaimer}
            </p>
          </div>

          {/* Official Government Source Links */}
          <div className="space-y-3 lg:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF806A]">
              {t.footer.officialTitle}
            </h2>
            <ul className="space-y-2.5 text-sm">
              {OFFICIAL_GOVERNMENT_PORTALS.map((portal) => (
                <li key={portal.id}>
                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1.5 text-[#FFE5DE]/90 transition-colors hover:text-[#FF806A]"
                  >
                    <span>{portal.name}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-[#FFB29D] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform & Governance Links */}
          <div className="space-y-3 lg:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FF806A]">
              Platform
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="text-[#FFE5DE]/90 transition-colors hover:text-[#FF806A]">
                  {t.footer.about}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-[#FFE5DE]/90 transition-colors hover:text-[#FF806A]">
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-[#FFE5DE]/90 transition-colors hover:text-[#FF806A]">
                  {t.nav.dashboard}
                </Link>
              </li>
              <li>
                <Link to="/settings" className="text-[#FFE5DE]/90 transition-colors hover:text-[#FF806A]">
                  {t.nav.settings}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#A52E36]/35 pt-6 text-xs text-[#FFB29D]/75 sm:flex-row sm:items-center">
          <p>{t.footer.copyright}</p>
          <p>Rack It Up 2026 · AI for Everyday India</p>
        </div>
      </div>
    </footer>
  )
}
