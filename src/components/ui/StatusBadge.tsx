import type { ReactNode } from 'react'

interface StatusBadgeProps {
  children: ReactNode
  tone?: 'emerald' | 'navy' | 'outline' | 'dashed' | 'coral' | 'rose' | 'crimson' | 'peach' | 'accent'
  className?: string
}

const TONE_CLASSES = {
  // Primary accessible semantic roles strictly using #047857, #0B1528, #F8FAFC
  emerald: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
  navy: 'bg-[#0B1528] text-[#F8FAFC] border-[#0B1528]',
  outline: 'bg-[#F8FAFC] text-[#0B1528] border-[#0B1528]/25',
  dashed: 'bg-[#0B1528]/[0.04] text-[#0B1528] border-dashed border-[#0B1528]/45',
  // Legacy prop aliases cleanly mapped to WCAG AA three-color pairs
  crimson: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
  coral: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
  accent: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
  rose: 'bg-[#0B1528] text-[#F8FAFC] border-[#0B1528]',
  peach: 'bg-[#0B1528]/[0.05] text-[#0B1528] border-[#0B1528]/25',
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
