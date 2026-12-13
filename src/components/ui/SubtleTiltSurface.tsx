import type { ReactNode } from 'react'

/**
 * Architectural surface wrapper providing restrained elevation without erratic 3D card tilting.
 */
export function SubtleTiltSurface({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
  intensity?: number
}) {
  return (
    <div className={`transition-shadow duration-200 hover:shadow-sm ${className}`}>
      {children}
    </div>
  )
}
