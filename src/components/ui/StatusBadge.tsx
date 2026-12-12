import type { ReactNode } from 'react'

interface StatusBadgeProps {
  children: ReactNode
  tone?: 'coral' | 'rose' | 'crimson' | 'peach' | 'accent' | 'outline'
  className?: string
}

const TONE_CLASSES = {
  coral: 'bg-[#351016] text-[#FF806A] border-[#351016]',
  rose: 'bg-[#E25454] text-[#FFE5DE] border-[#E25454]',
  crimson: 'bg-[#A52E36] text-[#FFE5DE] border-[#A52E36]',
  peach: 'bg-[#FFB29D]/45 text-[#351016] border-[#A52E36]/30',
  accent: 'bg-[#FF806A] text-[#351016] border-[#FF806A]',
  outline: 'bg-transparent text-[#351016] border-[#A52E36]/35',
} as const

export function StatusBadge({
  children,
  tone = 'crimson',
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
