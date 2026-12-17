import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { EngravedCornerFlourish } from '../brand/EngravedIrisArtwork'
import { StatusBadge } from '../ui/StatusBadge'

interface PageShellProps {
  eyebrow: string
  breadcrumbSection?: string
  title: string
  subtitle: string
  badge?: string
  surface?: 'porcelain' | 'navy' | 'cream' | 'light' | 'dark' | 'burgundy'
  actions?: ReactNode
  children: ReactNode
}

export function PageShell({
  eyebrow,
  breadcrumbSection,
  title,
  subtitle,
  badge,
  surface = 'porcelain',
  actions,
  children,
}: PageShellProps) {
  const isLight = surface === 'porcelain' || surface === 'cream' || surface === 'light'
  const cleanEyebrow = eyebrow.replace(/^\d+\s*\/\s*/, '')

  return (
    <div
      className={
        isLight
          ? 'min-h-full bg-[#F8FAFC] text-[#0B1528]'
          : 'min-h-full bg-[#0B1528] text-[#F8FAFC]'
      }
    >
      <section
        className={`relative overflow-hidden border-b pt-6 pb-5 sm:pt-7 sm:pb-6 ${
          isLight
            ? 'border-[#0B1528]/10 bg-[#F8FAFC]'
            : 'border-[#F8FAFC]/12 bg-[#0B1528]'
        }`}
      >
        <EngravedCornerFlourish
          surface={isLight ? 'porcelain' : 'navy'}
          className="absolute right-0 top-0 h-24 w-24 opacity-60 sm:h-28 sm:w-28"
        />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {breadcrumbSection ? (
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  isLight ? 'text-[#0B1528]/60' : 'text-[#F8FAFC]/65'
                }`}
              >
                <span>{breadcrumbSection}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className={isLight ? 'font-semibold text-[#047857]' : 'font-semibold text-[#F8FAFC]'}>
                  {cleanEyebrow}
                </span>
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-2 font-semibold ${
                  isLight ? 'text-[#047857]' : 'text-[#F8FAFC]/85'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                <span>{cleanEyebrow}</span>
              </span>
            )}

            {badge && <StatusBadge tone={isLight ? 'emerald-soft' : 'navy'}>{badge}</StatusBadge>}
          </div>

          <div className="mt-2.5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1
                className={`type-page-heading font-display font-bold tracking-tight ${
                  isLight ? 'text-[#0B1528]' : 'text-[#F8FAFC]'
                }`}
              >
                {title}
              </h1>

              {subtitle && (
                <p
                  className={`mt-1.5 text-sm leading-relaxed sm:text-[15px] ${
                    isLight ? 'text-[#0B1528]/72' : 'text-[#F8FAFC]/78'
                  }`}
                >
                  {subtitle}
                </p>
              )}
            </div>

            {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-7 lg:px-10 lg:py-8">
        {children}
      </div>
    </div>
  )
}
