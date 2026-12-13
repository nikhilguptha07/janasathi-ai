import type { ReactNode } from 'react'

interface StatusBadgeProps {
  children: ReactNode
  tone?:
    | 'emerald'
    | 'emerald-soft'
    | 'navy'
    | 'outline'
    | 'dashed'
    | 'error'
    | 'warning'
    | 'coral'
    | 'rose'
    | 'crimson'
    | 'peach'
    | 'accent'
  className?: string
}

const TONE_CLASSES = {
  // Primary accessible 60:30:10 semantic badges
  emerald: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
  'emerald-soft': 'bg-[#047857]/[0.09] text-[#047857] border-[#047857]/25',
  navy: 'bg-[#0B1528] text-[#F8FAFC] border-[#0B1528]',
  outline: 'bg-[#F8FAFC] text-[#0B1528] border-[#0B1528]/20',
  dashed: 'bg-[#0B1528]/[0.035] text-[#0B1528] border-dashed border-[#0B1528]/40',
  // Restrained functional status semantics (always paired with explicit icons/text)
  error: 'bg-[#B91C1C]/[0.07] text-[#991B1B] border-[#B91C1C]/28',
  warning: 'bg-[#B45309]/[0.07] text-[#92400E] border-[#B45309]/28',
  // Legacy aliases cleanly normalized
  crimson: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
  coral: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
  accent: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
  rose: 'bg-[#0B1528] text-[#F8FAFC] border-[#0B1528]',
  peach: 'bg-[#0B1528]/[0.04] text-[#0B1528] border-[#0B1528]/22',
} as const

export function StatusBadge({
  children,
  tone = 'emerald',
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
