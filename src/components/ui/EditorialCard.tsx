import type { ReactNode } from 'react'

interface EditorialCardProps {
  children: ReactNode
  surface?: 'dark' | 'light' | 'crimson'
  className?: string
}

const SURFACE_CLASSES = {
  dark: 'bg-[#351016] text-[#FFE5DE] border-[#A52E36]/45',
  light: 'bg-[#FFE5DE] text-[#351016] border-[#A52E36]/25',
  crimson: 'bg-[#A52E36]/25 text-[#FFE5DE] border-[#FFB29D]/25',
} as const

export function EditorialCard({
  children,
  surface = 'dark',
  className = '',
}: EditorialCardProps) {
  return (
    <div
      className={`rounded-3xl border p-6 sm:p-8 transition-colors duration-300 ${SURFACE_CLASSES[surface]} ${className}`}
    >
      {children}
    </div>
  )
}
