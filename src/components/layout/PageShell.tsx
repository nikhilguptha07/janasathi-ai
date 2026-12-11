import type { ReactNode } from 'react'
import { StatusBadge } from '../ui/StatusBadge'

interface PageShellProps {
  eyebrow: string
  title: string
  subtitle: string
  badge?: string
  surface?: 'dark' | 'light'
  children: ReactNode
}

export function PageShell({
  eyebrow,
  title,
  subtitle,
  badge,
  surface = 'dark',
  children,
}: PageShellProps) {
  const isLight = surface === 'light'

  return (
    <div
      className={`min-h-[calc(100vh-4.5rem)] w-full ${
        isLight ? 'bg-[#FFE5DE] text-[#351016]' : 'bg-[#351016] text-[#FFE5DE]'
      }`}
    >
      <div
        className={`border-b ${
          isLight ? 'border-[#A52E36]/20' : 'border-[#A52E36]/35'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <p
              className={`text-xs font-semibold uppercase tracking-[0.2em] ${
                isLight ? 'text-[#A52E36]' : 'text-[#FF806A]'
              }`}
            >
              {eyebrow}
            </p>
            {badge && <StatusBadge tone="crimson">{badge}</StatusBadge>}
          </div>

          <h1
            className={`mt-4 max-w-4xl font-display text-3xl font-extrabold leading-tight sm:text-5xl ${
              isLight ? 'text-[#351016]' : 'text-[#FFE5DE]'
            }`}
          >
            {title}
          </h1>

          <p
            className={`mt-4 max-w-2xl text-base leading-relaxed sm:text-lg ${
              isLight ? 'text-[#351016]/80' : 'text-[#FFB29D]/90'
            }`}
          >
            {subtitle}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {children}
      </div>
    </div>
  )
}
