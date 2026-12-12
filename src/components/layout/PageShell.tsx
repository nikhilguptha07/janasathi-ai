import type { ReactNode } from 'react'
import { StatusBadge } from '../ui/StatusBadge'

interface PageShellProps {
  eyebrow: string
  title: string
  subtitle: string
  badge?: string
  surface?: 'cream' | 'light' | 'dark' | 'burgundy'
  children: ReactNode
}

export function PageShell({
  eyebrow,
  title,
  subtitle,
  badge,
  surface = 'cream',
  children,
}: PageShellProps) {
  const isLight = surface === 'cream' || surface === 'light'

  return (
    <div
      className={`min-h-[calc(100vh-4.5rem)] w-full ${
        isLight
          ? 'bg-[#FFE5DE] text-[#351016]'
          : 'bg-[#351016] text-[#FFE5DE]'
      }`}
    >
      <div
        className={`relative border-b ${
          isLight
            ? 'editorial-hairline-grid-light border-[#A52E36]/20'
            : 'editorial-hairline-grid border-[#A52E36]/35'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              className={`text-xs font-bold uppercase tracking-[0.22em] ${
                isLight ? 'text-[#A52E36]' : 'text-[#FF806A]'
              }`}
            >
              {eyebrow}
            </p>
            {badge && <StatusBadge tone={isLight ? 'crimson' : 'coral'}>{badge}</StatusBadge>}
          </div>

          <h1
            className={`mt-5 max-w-4xl font-display text-3xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3.35rem] ${
              isLight ? 'text-[#351016]' : 'text-[#FFE5DE]'
            }`}
          >
            {title}
          </h1>

          <p
            className={`mt-5 max-w-2xl text-base leading-relaxed sm:text-lg ${
              isLight ? 'text-[#351016]/80' : 'text-[#FFB29D]/90'
            }`}
          >
            {subtitle}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {children}
      </div>
    </div>
  )
}
