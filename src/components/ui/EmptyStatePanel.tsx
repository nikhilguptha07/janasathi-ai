import type { ReactNode } from 'react'
import { EngravedIrisSpecimen } from '../brand/EngravedIrisArtwork'

interface EmptyStatePanelProps {
  title: string
  description: string
  action?: ReactNode
  icon?: ReactNode
  surface?: 'porcelain' | 'navy'
  className?: string
  'data-testid'?: string
}

/**
 * Unified institutional empty state featuring restrained engraved Iris linework,
 * accessible copy hierarchy, and a clear recovery action.
 */
export function EmptyStatePanel({
  title,
  description,
  action,
  icon,
  surface = 'porcelain',
  className = '',
  'data-testid': dataTestId,
}: EmptyStatePanelProps) {
  const isNavy = surface === 'navy'
  return (
    <div
      data-testid={dataTestId}
      className={`relative overflow-hidden rounded-2xl border px-6 py-10 text-center sm:px-10 ${
        isNavy
          ? 'border-[#F8FAFC]/14 bg-[#0B1528] text-[#F8FAFC]'
          : 'border-[#0B1528]/12 bg-[#F8FAFC] text-[#0B1528] shadow-[0_1px_2px_rgba(11,21,40,0.04)]'
      } ${className}`}
    >
      <EngravedIrisSpecimen
        surface={surface}
        accentOpacity={isNavy ? 0.14 : 0.1}
        className="absolute -bottom-24 right-[-30px] h-64 w-64"
      />
      <div className="relative z-10 mx-auto max-w-md space-y-3">
        {icon && (
          <div
            className={`mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl border ${
              isNavy
                ? 'border-[#F8FAFC]/15 bg-[#F8FAFC]/[0.06] text-[#34D399]'
                : 'border-[#047857]/25 bg-[#047857]/[0.07] text-[#047857]'
            }`}
          >
            {icon}
          </div>
        )}
        <h3 className="font-display text-lg font-bold tracking-tight sm:text-xl">{title}</h3>
        <p
          className={`text-sm leading-relaxed ${
            isNavy ? 'text-[#F8FAFC]/75' : 'text-[#0B1528]/70'
          }`}
        >
          {description}
        </p>
        {action && <div className="flex flex-wrap justify-center gap-3 pt-2">{action}</div>}
      </div>
    </div>
  )
}
