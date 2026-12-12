import type { ReactNode } from 'react'

interface EditorialCardProps {
  children: ReactNode
  surface?: 'dark' | 'light' | 'cream' | 'peach' | 'crimson'
  className?: string
}

const SURFACE_CLASSES = {
  dark: 'bg-[#351016] text-[#FFE5DE] border-[#A52E36]/35',
  light: 'bg-[#FFE5DE] text-[#351016] border-[#A52E36]/22',
  cream: 'bg-[#FFE5DE] text-[#351016] border-[#A52E36]/22',
  peach: 'bg-[#FFB29D]/22 text-[#351016] border-[#A52E36]/25',
  crimson: 'bg-[#A52E36] text-[#FFE5DE] border-[#A52E36]',
} as const

export function EditorialCard({
  children,
  surface = 'cream',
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
