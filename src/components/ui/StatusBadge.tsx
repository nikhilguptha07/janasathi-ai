import type { ReactNode } from 'react'

interface StatusBadgeProps {
  children: ReactNode
  tone?: 'coral' | 'rose' | 'crimson' | 'peach'
  className?: string
}

const TONE_CLASSES = {
  coral: 'bg-[#FF806A]/15 text-[#FF806A] border-[#FF806A]/40',
  rose: 'bg-[#E25454]/15 text-[#E25454] border-[#E25454]/40',
  crimson: 'bg-[#A52E36]/25 text-[#FFB29D] border-[#A52E36]/55',
  peach: 'bg-[#FFE5DE]/12 text-[#FFE5DE] border-[#FFB29D]/30',
} as const

export function StatusBadge({
  children,
  tone = 'coral',
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
