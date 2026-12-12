import { useEffect, useRef } from 'react'

interface DustParticle {
  angle: number
  radius: number
  speed: number
  size: number
  emerald: boolean
  depth: number
}

/**
 * Lightweight offscreen-pausing particle stream rendering multi-depth Porcelain (#F8FAFC)
 * and Rich Emerald (#047857) motes spiraling gracefully toward a focal horizon coordinate.
 */
export function GravitationalDustCanvas({
  centerXRatio = 0.66,
  centerYRatio = 0.48,
  variant = 'dark',
  reducedMotion = false,
  className = '',
}: {
  centerXRatio?: number
  centerYRatio?: number
  variant?: 'dark' | 'light'
  reducedMotion?: boolean
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let active = true
    let inViewport = true
    let rafId = 0

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const particles: DustParticle[] = Array.from({ length: 44 }, (_, idx) => ({
      angle: (idx * Math.PI * 2) / 44 + (idx % 5) * 0.19,
      radius: 0.14 + ((idx * 17) % 100) / 145,
      speed: 0.00055 + ((idx % 7) * 0.00018),
      size: idx % 3 === 0 ? 1.8 : 1.15,
      emerald: idx % 3 === 1,
      depth: 0.45 + (idx % 4) * 0.16,
    }))

    const resize = () => {
      const w = canvas.clientWidth || 1200
      const h = canvas.clientHeight || 720
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    resize()

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              if (entries[0]) inViewport = entries[0].isIntersecting
            },
            { rootMargin: '80px' },
          )
        : null
    observer?.observe(canvas)

    const renderFrame = (tick: boolean) => {
      const w = canvas.width
      const h = canvas.height
      if (!w || !h) return

      ctx.clearRect(0, 0, w, h)
      const cx = w * centerXRatio
      const cy = h * centerYRatio
      const maxR = Math.max(w, h) * 0.62

      for (const p of particles) {
        if (tick) {
          p.angle += p.speed * (1.35 - p.radius * 0.5)
          p.radius -= p.speed * 0.34
          if (p.radius < 0.08) {
            p.radius = 0.72
          }
        }

        const rPx = p.radius * maxR
        const x = cx + Math.cos(p.angle) * rPx
        const y = cy + Math.sin(p.angle) * rPx * 0.68
        const alpha = Math.min(0.65, Math.max(0.08, (1 - p.radius) * 0.72)) * p.depth

        ctx.beginPath()
        ctx.arc(x, y, p.size * dpr * p.depth, 0, Math.PI * 2)
        if (variant === 'light') {
          ctx.fillStyle = p.emerald
            ? `rgba(4, 120, 87, ${(alpha * 0.9).toFixed(3)})`
            : `rgba(11, 21, 40, ${(alpha * 0.48).toFixed(3)})`
        } else {
          ctx.fillStyle = p.emerald
            ? `rgba(4, 120, 87, ${(alpha * 1.15).toFixed(3)})`
            : `rgba(248, 250, 252, ${alpha.toFixed(3)})`
        }
        ctx.fill()
      }
    }

    const onResize = () => {
      resize()
      renderFrame(false)
    }
    window.addEventListener('resize', onResize, { passive: true })

    if (reducedMotion) {
      renderFrame(false)
      return () => {
        window.removeEventListener('resize', onResize)
        observer?.disconnect()
      }
    }

    const loop = () => {
      if (!active) return
      if (inViewport) renderFrame(true)
      rafId = window.requestAnimationFrame(loop)
    }
    rafId = window.requestAnimationFrame(loop)

    return () => {
      active = false
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      observer?.disconnect()
    }
  }, [centerXRatio, centerYRatio, variant, reducedMotion])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  )
}
