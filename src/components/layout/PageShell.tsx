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
        className={`relative border-b pt-6 pb-5 sm:pt-8 sm:pb-6 ${
          isLight
            ? 'border-[#0B1528]/10 bg-[#F8FAFC]'
            : 'border-[#F8FAFC]/12 bg-[#0B1528]'
        }`}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center gap-2.5">
            {isLight ? (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#047857]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                {cleanEyebrow}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#047857]/60 bg-[#047857]/20 px-3 py-1 text-xs font-semibold text-[#F8FAFC]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                {cleanEyebrow}
              </span>
            )}
            {badge && <StatusBadge tone={isLight ? 'emerald' : 'navy'}>{badge}</StatusBadge>}
          </div>

          <div className="mt-2.5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1
                className={`font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-[40px] lg:leading-[1.1] ${
                  isLight ? 'text-[#0B1528]' : 'text-[#F8FAFC]'
                }`}
              >
                {title}
              </h1>

              {subtitle && (
                <p
                  className={`mt-2 text-sm leading-relaxed sm:text-base ${
                    isLight ? 'text-[#0B1528]/75' : 'text-[#F8FAFC]/80'
                  }`}
                >
                  {subtitle}
                </p>
              )}
            </div>

            {actions && <div className="shrink-0">{actions}</div>}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-7 lg:px-10 lg:py-8">
        {children}
      </div>
    </div>
  )
}
