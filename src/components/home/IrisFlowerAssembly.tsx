import { useState } from 'react'
import { useMotionPreference } from '../../context/contextStore'

interface SculptedPetalLayer {
  id: string
  // Radial mask focal region exposing that anatomical iris petal cleanly from sculptural-iris.webp
  mask: string
  startX: number
  startY: number
  startRot: number
  startScale: number
}

const PETAL_LAYERS: readonly SculptedPetalLayer[] = [
  {
    id: 'std-left',
    mask: 'radial-gradient(ellipse 30% 34% at 39% 35%, black 38%, transparent 86%)',
    startX: -88,
    startY: -62,
    startRot: -22,
    startScale: 0.84,
  },
  {
    id: 'std-center',
    mask: 'radial-gradient(ellipse 30% 36% at 50% 28%, black 38%, transparent 86%)',
    startX: 0,
    startY: -88,
    startRot: 4,
    startScale: 0.86,
  },
  {
    id: 'std-right',
    mask: 'radial-gradient(ellipse 30% 34% at 62% 35%, black 38%, transparent 86%)',
    startX: 88,
    startY: -62,
    startRot: 22,
    startScale: 0.84,
  },
  {
    id: 'fall-left',
    mask: 'radial-gradient(ellipse 32% 28% at 28% 62%, black 38%, transparent 86%)',
    startX: -102,
    startY: 54,
    startRot: -28,
    startScale: 0.82,
  },
  {
    id: 'fall-center',
    mask: 'radial-gradient(ellipse 32% 34% at 50% 72%, black 42%, transparent 86%)',
    startX: 0,
    startY: 96,
    startRot: 8,
    startScale: 0.84,
  },
  {
    id: 'fall-right',
    mask: 'radial-gradient(ellipse 32% 28% at 74% 62%, black 38%, transparent 86%)',
    startX: 102,
    startY: 54,
    startRot: 28,
    startScale: 0.82,
  },
]

/**
 * Scroll-driven optical petal assembly rendering the sculpted translucent frosted porcelain
 * and veined emerald Iris artwork with anatomical petal separation and lock-in convergence.
 */
export function IrisFlowerAssembly({ progress }: { progress: number }) {
  const { prefersReducedMotion } = useMotionPreference()
  const [tilt, setTilt] = useState({ x: 0, y: 0 })

  const clamped = prefersReducedMotion ? 1 : Math.min(1, Math.max(0, progress))
  const eased = 1 - Math.pow(1 - clamped, 3)
  const bloomBlend = Math.max(0, (eased - 0.55) / 0.45)

  const handlePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    setTilt({ x, y })
  }

  return (
    <div
      onPointerMove={handlePointer}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      className="relative flex h-[430px] w-full items-center justify-center sm:h-[520px] lg:h-[580px]"
      aria-label="Scroll-assembled sculptural translucent Emerald Iris flower"
    >
      {/* Ambient Emerald Core Luminance Behind Iris Sculpture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, rgba(4, 120, 87, ${(0.16 + eased * 0.14).toFixed(3)}) 0%, rgba(11, 21, 40, 0) 64%)`,
        }}
      />

      <div
        className="relative aspect-square w-full max-w-[540px]"
        style={{
          transform: prefersReducedMotion
            ? undefined
            : `perspective(1200px) rotateY(${tilt.x * 5.5}deg) rotateX(${-tilt.y * 5.5}deg)`,
          transition: 'transform 180ms ease-out',
        }}
      >
        {/* 6 Separated Anatomical Petals Converging on Scroll */}
        {PETAL_LAYERS.map((petal) => {
          const tx = petal.startX * (1 - eased)
          const ty = petal.startY * (1 - eased)
          const rot = petal.startRot * (1 - eased)
          const sc = petal.startScale + (1 - petal.startScale) * eased

          return (
            <img
              key={petal.id}
              src="/assets/visuals/sculptural-iris.webp"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain mix-blend-lighten"
              style={{
                WebkitMaskImage: petal.mask,
                maskImage: petal.mask,
                opacity: 0.72 + eased * 0.28,
                transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`,
                willChange: 'transform, opacity',
              }}
            />
          )
        })}

        {/* Full Crisp Sculptural Iris Lock-In Layer (Zero seam at full scroll convergence) */}
        <img
          src="/assets/visuals/sculptural-iris.webp"
          alt="Translucent frosted porcelain and veined emerald sculptural Iris blossom"
          className="pointer-events-none relative z-10 h-full w-full object-contain mix-blend-lighten"
          style={{
            WebkitMaskImage:
              'radial-gradient(circle, black 54%, rgba(0,0,0,0.85) 72%, transparent 94%)',
            maskImage:
              'radial-gradient(circle, black 54%, rgba(0,0,0,0.85) 72%, transparent 94%)',
            opacity: bloomBlend,
            transform: `scale(${(0.95 + eased * 0.05).toFixed(3)})`,
          }}
        />
      </div>
    </div>
  )
}
