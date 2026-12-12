import type { ReactNode } from 'react'

interface EditorialCardProps {
  children: ReactNode
  surface?: 'porcelain' | 'muted' | 'tint' | 'navy' | 'cream' | 'light' | 'dark' | 'peach' | 'crimson'
  className?: string
}

const SURFACE_CLASSES = {
  porcelain: 'bg-[#F8FAFC] text-[#0B1528] border-[#0B1528]/12',
  muted: 'bg-[#0B1528]/[0.03] text-[#0B1528] border-[#0B1528]/12',
  tint: 'bg-[#047857]/[0.05] text-[#0B1528] border-[#047857]/25',
  navy: 'bg-[#0B1528] text-[#F8FAFC] border-[#0B1528]',
  // Compatible aliases strictly mapped to our 3-color design system
  light: 'bg-[#F8FAFC] text-[#0B1528] border-[#0B1528]/12',
  cream: 'bg-[#F8FAFC] text-[#0B1528] border-[#0B1528]/12',
  peach: 'bg-[#0B1528]/[0.03] text-[#0B1528] border-[#0B1528]/14',
  dark: 'bg-[#0B1528] text-[#F8FAFC] border-[#F8FAFC]/15',
  crimson: 'bg-[#047857] text-[#F8FAFC] border-[#047857]',
} as const

export function EditorialCard({
  children,
  surface = 'porcelain',
  className = '',
}: EditorialCardProps) {
  return (
    <div
      className={`rounded-2xl border p-6 sm:p-8 transition-colors duration-200 ${SURFACE_CLASSES[surface]} ${className}`}
    >
      {children}
    </div>
  )
}
