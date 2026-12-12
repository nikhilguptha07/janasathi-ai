import type { ReactNode } from 'react'
import { StatusBadge } from '../ui/StatusBadge'

interface PageShellProps {
  eyebrow: string
  title: string
  subtitle: string
  badge?: string
  surface?: 'porcelain' | 'navy' | 'cream' | 'light' | 'dark' | 'burgundy'
  actions?: ReactNode
  children: ReactNode
}

export function PageShell({
  eyebrow,
  title,
  subtitle,
  badge,
  surface = 'porcelain',
  actions,
  children,
}: PageShellProps) {
  const isLight = surface === 'porcelain' || surface === 'cream' || surface === 'light'

  return (
    <div
      className={
        isLight
          ? 'min-h-[calc(100vh-4.5rem)] bg-[#F8FAFC] text-[#0B1528]'
          : 'min-h-[calc(100vh-4.5rem)] bg-[#0B1528] text-[#F8FAFC]'
      }
    >
      <section
        className={`relative overflow-hidden border-b pt-10 pb-8 sm:pt-12 sm:pb-10 ${
          isLight
            ? 'hairline-grid-light border-[#0B1528]/10 bg-[#F8FAFC]'
            : 'hairline-grid-dark border-[#F8FAFC]/12 bg-[#0B1528]'
        }`}
      >
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            {isLight ? (
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#047857]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                {eyebrow}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#047857]/60 bg-[#047857]/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#F8FAFC]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                {eyebrow}
              </span>
            )}
            {badge && <StatusBadge tone={isLight ? 'emerald' : 'navy'}>{badge}</StatusBadge>}
          </div>

          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1
                className={`font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-[46px] lg:leading-[1.08] ${
                  isLight ? 'text-[#0B1528]' : 'text-[#F8FAFC]'
                }`}
              >
                {title}
              </h1>

              <p
                className={`mt-3 text-base leading-relaxed sm:text-[17px] ${
                  isLight ? 'text-[#0B1528]/75' : 'text-[#F8FAFC]/80'
                }`}
              >
                {subtitle}
              </p>
            </div>

            {actions && <div className="shrink-0">{actions}</div>}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {children}
      </div>
    </div>
  )
}
