import type { ReactNode } from 'react'

interface EditorialCardProps {
  children: ReactNode
  surface?: 'porcelain' | 'muted' | 'tint' | 'navy' | 'cream' | 'light' | 'dark' | 'peach' | 'crimson'
  className?: string
}

const SURFACE_CLASSES = {
  porcelain: 'bg-[#F8FAFC] text-[#0B1528] border-[#0B1528]/11 shadow-[0_1px_2px_rgba(11,21,40,0.04)]',
  muted: 'bg-[#0B1528]/[0.025] text-[#0B1528] border-[#0B1528]/11',
  tint: 'bg-[#047857]/[0.05] text-[#0B1528] border-[#047857]/25',
  navy: 'bg-[#0B1528] text-[#F8FAFC] border-[#0B1528]',
  // Backward-compatible token aliases
  light: 'bg-[#F8FAFC] text-[#0B1528] border-[#0B1528]/11 shadow-[0_1px_2px_rgba(11,21,40,0.04)]',
  cream: 'bg-[#F8FAFC] text-[#0B1528] border-[#0B1528]/11 shadow-[0_1px_2px_rgba(11,21,40,0.04)]',
  peach: 'bg-[#0B1528]/[0.03] text-[#0B1528] border-[#0B1528]/12',
  dark: 'bg-[#0B1528] text-[#F8FAFC] border-[#F8FAFC]/14',
  crimson: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
} as const

export function EditorialCard({
  children,
  surface = 'porcelain',
  className = '',
}: EditorialCardProps) {
  return (
    <div
      className={`rounded-2xl border p-6 sm:p-7 transition-colors duration-200 ${SURFACE_CLASSES[surface]} ${className}`}
    >
      {children}
    </div>
  )
}
