import { useState, type ReactNode } from 'react'
import { useMotionPreference } from '../../context/contextStore'

/**
 * Adds restrained 3D pointer tilt strictly on hover-capable desktop devices,
 * resetting cleanly on pointer leave and disabled when prefers-reduced-motion is enabled.
 */
export function SubtleTiltSurface({
  children,
  className = '',
  intensity = 3.2,
}: {
  children: ReactNode
  className?: string
  intensity?: number
}) {
  const { prefersReducedMotion } = useMotionPreference()
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  const supportsHoverDesktop =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: hover)').matches

  const active = !prefersReducedMotion && supportsHoverDesktop

  return (
    <div
      onPointerMove={(e) => {
        if (!active) return
        const rect = e.currentTarget.getBoundingClientRect()
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
        setTilt({ x: nx, y: ny })
      }}
      onPointerLeave={() => {
        if (tilt.x !== 0 || tilt.y !== 0) setTilt({ x: 0, y: 0 })
      }}
      className={className}
      style={
        active
          ? {
              transform: `perspective(950px) rotateY(${(tilt.x * intensity).toFixed(2)}deg) rotateX(${(-tilt.y * intensity).toFixed(2)}deg)`,
              transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              willChange: 'transform',
            }
          : undefined
      }
    >
      {children}
    </div>
  )
}
