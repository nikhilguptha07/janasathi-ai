import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { IrisLogo } from '../brand/IrisLogo'
import { useMotionPreference } from '../../context/contextStore'

interface CinematicIntroProps {
  onComplete: () => void
}

const CHAOTIC_DOCS = [
  {
    id: 'doc-1',
    code: 'FORM-SCH-104',
    title: 'Scholarship Fee Circular',
    beforeStamp: 'PENDING',
    afterStamp: 'CHECKLIST READY',
    startX: -27,
    startY: -22,
    startRot: -13,
    endX: -30,
  },
  {
    id: 'doc-2',
    code: 'CERT-INC-208',
    title: 'Household Income Annexure',
    beforeStamp: 'REJECTED',
    afterStamp: 'UNDERSTOOD',
    startX: 26,
    startY: -20,
    startRot: 11,
    endX: -10,
  },
  {
    id: 'doc-3',
    code: 'ELIG-DOC-319',
    title: 'State Domicile Verification',
    beforeStamp: 'INCOMPLETE',
    afterStamp: 'NEXT STEP IDENTIFIED',
    startX: -26,
    startY: 20,
    startRot: 10,
    endX: 10,
  },
  {
    id: 'doc-4',
    code: 'PORTAL-APP-402',
    title: 'Citizen Welfare Submission',
    beforeStamp: 'UNSOLVED',
    afterStamp: 'ACTION READY',
    startX: 27,
    startY: 22,
    startRot: -11,
    endX: 30,
  },
] as const

interface VoidParticle {
  angle: number
  radiusRatio: number
  speed: number
  size: number
  color: string
  alpha: number
}

/**
 * Modular, skippable 6-second cinematic intro:
 * Procedural Canvas black hole absorption of scattered stamped papers ->
 * white-hole cream emergence -> organized ACTION/CHECKLIST/UNDERSTOOD slips ->
 * Iris brand reveal -> seamless Hero handoff.
 */
export function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const progressRef = useRef(0)
  const { dismissIntro } = useMotionPreference()

  const handleSkip = () => {
    dismissIntro()
    onComplete()
  }

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissIntro()
        onComplete()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [dismissIntro, onComplete])

  // Procedural 2D Canvas Black Hole -> White Hole Engine synced to 6s timeline
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const palette = ['#FFB29D', '#FF806A', '#E25454', '#FFE5DE']
    const particles: VoidParticle[] = Array.from({ length: 180 }, (_, idx) => ({
      angle: (idx / 180) * Math.PI * 2 + (idx % 7) * 0.4,
      radiusRatio: 0.14 + ((idx * 17) % 100) / 110,
      speed: 0.65 + ((idx * 13) % 10) * 0.14,
      size: 1 + (idx % 3) * 0.7,
      color: palette[idx % palette.length],
      alpha: 0.35 + ((idx * 7) % 60) / 100,
    }))

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize, { passive: true })

    let rafId = 0
    const startTime = performance.now()

    const renderFrame = (now: number) => {
      const w = window.innerWidth
      const h = window.innerHeight
      const cx = w / 2
      const cy = h / 2
      const elapsed = (now - startTime) / 1000
      const p = progressRef.current

      // Base deep burgundy backdrop
      ctx.fillStyle = '#351016'
      ctx.fillRect(0, 0, w, h)

      const maxDim = Math.min(w, h)
      // Black hole visibility curve (fades in 0.18 -> peaks 0.45 -> collapses at 0.56)
      const blackHoleEnvelope =
        p < 0.16
          ? 0
          : p < 0.55
            ? Math.sin(Math.min((p - 0.16) / 0.39, 1) * Math.PI) * 1.15
            : 0
      // White hole burst envelope (0.53 -> 0.72)
      const whiteHoleProgress = p >= 0.52 && p <= 0.75 ? (p - 0.52) / 0.23 : -1

      // Draw accretion spiral particles
      if (p < 0.78) {
        const pullFactor = Math.min(Math.max((p - 0.25) / 0.3, 0), 1)
        const expandFactor = whiteHoleProgress >= 0 ? whiteHoleProgress * 1.45 : 0
        particles.forEach((pt) => {
          const theta = pt.angle + elapsed * pt.speed * (1 + pullFactor * 2.1)
          const baseRadius = pt.radiusRatio * maxDim * 0.46
          const currentRadius =
            whiteHoleProgress >= 0
              ? baseRadius * (0.2 + expandFactor)
              : baseRadius * (1 - pullFactor * 0.82)
          const px = cx + Math.cos(theta) * currentRadius
          const py = cy + Math.sin(theta) * currentRadius * 0.68

          ctx.globalAlpha = pt.alpha * (1 - Math.max((p - 0.6) / 0.2, 0))
          ctx.fillStyle = pt.color
          ctx.beginPath()
          ctx.arc(px, py, pt.size, 0, Math.PI * 2)
          ctx.fill()
        })
        ctx.globalAlpha = 1
      }

      // Draw gravitational accretion rings + pure black event horizon
      if (blackHoleEnvelope > 0.02) {
        const horizonR = maxDim * 0.085 * Math.min(blackHoleEnvelope, 1.1)

        // Tilted outer accretion bands
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(-0.18 + elapsed * 0.35)
        ctx.strokeStyle = 'rgba(255, 128, 106, 0.55)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.ellipse(0, 0, horizonR * 2.15, horizonR * 0.72, 0, 0, Math.PI * 2)
        ctx.stroke()

        ctx.strokeStyle = 'rgba(255, 178, 157, 0.38)'
        ctx.lineWidth = 1.25
        ctx.beginPath()
        ctx.ellipse(0, 0, horizonR * 2.7, horizonR * 0.9, 0.3, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()

        // Event horizon core
        ctx.fillStyle = '#140507'
        ctx.beginPath()
        ctx.arc(cx, cy, horizonR, 0, Math.PI * 2)
        ctx.fill()

        // Photon ring hairline
        ctx.strokeStyle = '#FF806A'
        ctx.lineWidth = 1.75
        ctx.beginPath()
        ctx.arc(cx, cy, horizonR + 2, 0, Math.PI * 2)
        ctx.stroke()
      }

      // Draw clean White Hole emergence wave-ring
      if (whiteHoleProgress >= 0) {
        const whRadius = maxDim * (0.06 + whiteHoleProgress * 0.65)
        const alpha = Math.max(0, 1 - whiteHoleProgress)
        const radial = ctx.createRadialGradient(cx, cy, 0, cx, cy, whRadius)
        radial.addColorStop(0, `rgba(255, 229, 222, ${alpha * 0.92})`)
        radial.addColorStop(0.45, `rgba(255, 178, 157, ${alpha * 0.45})`)
        radial.addColorStop(1, 'rgba(53, 16, 22, 0)')

        ctx.fillStyle = radial
        ctx.beginPath()
        ctx.arc(cx, cy, whRadius, 0, Math.PI * 2)
        ctx.fill()
      }

      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  // Coordinated GSAP 6-second Document Transformation + Brand Reveal
  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    const ctx = gsap.context(() => {
      const driver = { value: 0 }
      const tl = gsap.timeline({
        defaults: { ease: 'power3.inOut' },
        onComplete: () => {
          dismissIntro()
          onComplete()
        },
      })

      tl.to(
        driver,
        {
          value: 1,
          duration: 5.95,
          ease: 'none',
          onUpdate: () => {
            progressRef.current = driver.value
          },
        },
        0,
      )

      gsap.set('.intro-doc', { opacity: 0, scale: 0.72 })
      gsap.set('.intro-doc-mobile', { opacity: 0, y: -115, scale: 0.88, rotation: -5 })
      gsap.set('.intro-after-badge', { opacity: 0, scale: 0.85 })
      gsap.set('.intro-brand', { opacity: 0, y: 18, scale: 0.92 })
      gsap.set('.intro-timeline-bar', { scaleX: 0, transformOrigin: 'left center' })

      tl.to('.intro-timeline-bar', { scaleX: 1, duration: 5.95, ease: 'none' }, 0)

      // 1. Scattered red-stamped bureaucracy papers appear promptly & stay visible before spiral
      CHAOTIC_DOCS.forEach((doc, index) => {
        tl.to(
          `#${doc.id}`,
          {
            opacity: 1,
            scale: 1,
            x: `${doc.startX}vw`,
            y: `${doc.startY}vh`,
            rotation: doc.startRot,
            duration: 0.48,
            ease: 'power2.out',
          },
          0.02 + index * 0.06,
        )
      })
      tl.to(
        '.intro-doc-mobile',
        { opacity: 1, y: -100, scale: 1, rotation: -3, duration: 0.48, ease: 'power2.out' },
        0.04,
      )

      // 2. Documents spiral into the black hole event horizon (1.85s -> 2.95s)
      CHAOTIC_DOCS.forEach((doc, index) => {
        tl.to(
          `#${doc.id}`,
          {
            x: 0,
            y: 0,
            rotation: doc.startRot + 240,
            scale: 0.06,
            opacity: 0,
            duration: 0.9,
            ease: 'power3.in',
          },
          1.85 + index * 0.06,
        )
      })
      tl.to(
        '.intro-doc-mobile',
        { y: 0, rotation: 180, scale: 0.08, opacity: 0, duration: 0.85, ease: 'power3.in' },
        1.9,
      )

      // 3. Transform stamps inside horizon during white-hole inversion
      tl.set('.intro-before-badge', { opacity: 0 }, 3.25)
      tl.set('.intro-after-badge', { opacity: 1, scale: 1 }, 3.25)

      // 4. Organized documents emerge after white hole burst (3.55s -> 4.5s)
      CHAOTIC_DOCS.forEach((doc, index) => {
        tl.to(
          `#${doc.id}`,
          {
            x: `${doc.endX}vw`,
            y: '14vh',
            rotation: 0,
            scale: 0.94,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
          },
          3.55 + index * 0.07,
        )
      })
      tl.to(
        '.intro-doc-mobile',
        { y: '14vh', rotation: 0, scale: 0.96, opacity: 1, duration: 0.65, ease: 'power3.out' },
        3.6,
      )

      // 5. Reveal Iris flower emblem & JANASATHI AI mark above documents (4.35s -> 5.35s)
      tl.to(
        '.intro-brand',
        { opacity: 1, y: -42, scale: 1, duration: 0.72, ease: 'power3.out' },
        4.35,
      )

      // 6. Seamless transition into Hero (5.45s -> 6.0s)
      tl.to(root, { opacity: 0, duration: 0.55, ease: 'power2.inOut' }, 5.45)
    }, root)

    return () => ctx.revert()
  }, [dismissIntro, onComplete])

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="JANASATHI AI Introduction"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#351016] text-[#FFE5DE]"
    >
      {/* Procedural Black Hole -> White Hole Canvas */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* 6s Progress Rule */}
      <div className="intro-timeline-bar pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] bg-[#FF806A]" />

      {/* Accessible Skip Intro Trigger */}
      <button
        type="button"
        onClick={handleSkip}
        className="fixed right-5 top-5 z-[60] rounded-full border border-[#FFB29D]/45 bg-[#351016]/90 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#FFE5DE] transition-colors hover:border-[#FF806A] hover:text-[#FF806A] cursor-pointer"
      >
        Skip Intro
      </button>

      {/* Foreground Documents + Brand Reveal */}
      <div className="relative z-10 flex h-full w-full items-center justify-center">
        {CHAOTIC_DOCS.map((doc) => (
          <div
            key={doc.id}
            id={doc.id}
            className="intro-doc pointer-events-none absolute hidden w-36 rounded-2xl border border-[#A52E36]/45 bg-[#FFE5DE] p-3.5 text-[#351016] sm:block md:w-44 lg:w-52"
          >
            <div className="flex items-center justify-between text-[9px] font-bold tracking-widest text-[#A52E36]">
              <span>{doc.code}</span>
              <span>GOI</span>
            </div>
            <p className="mt-1.5 font-display text-xs font-bold leading-snug text-[#351016]">
              {doc.title}
            </p>
            <div className="mt-2.5 space-y-1.5">
              <div className="h-1.5 w-full rounded bg-[#351016]/15" />
              <div className="h-1.5 w-3/4 rounded bg-[#351016]/15" />
            </div>

            <div className="relative mt-3 h-6">
              <span className="intro-before-badge absolute left-0 top-0 inline-block rounded border border-[#E25454] bg-[#E25454]/15 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-[#A52E36]">
                {doc.beforeStamp}
              </span>
              <span className="intro-after-badge absolute left-0 top-0 inline-block rounded border border-[#351016] bg-[#351016] px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#FFE5DE]">
                {doc.afterStamp}
              </span>
            </div>
          </div>
        ))}

        {/* Mobile Compact Paper Slip */}
        <div className="intro-doc-mobile pointer-events-none absolute flex flex-col items-center sm:hidden">
          <div className="w-60 rounded-2xl border border-[#A52E36] bg-[#FFE5DE] p-4 text-[#351016]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#A52E36]">
              Citizen Circulars
            </p>
            <p className="mt-1 font-display text-sm font-bold">From Ambiguity to Clarity</p>
            <div className="relative mt-2.5 h-6">
              <span className="intro-before-badge absolute left-0 top-0 rounded bg-[#E25454]/15 px-2 py-0.5 text-[10px] font-bold text-[#A52E36]">
                PENDING · INCOMPLETE
              </span>
              <span className="intro-after-badge absolute left-0 top-0 rounded bg-[#351016] px-2 py-0.5 text-[10px] font-bold text-[#FFE5DE]">
                CHECKLIST READY
              </span>
            </div>
          </div>
        </div>

        {/* Final Iris Logo & Wordmark */}
        <div className="intro-brand pointer-events-none absolute flex flex-col items-center gap-3 text-center">
          <IrisLogo size={68} surface="dark" />
          <div>
            <p className="font-display text-2xl font-extrabold tracking-[0.22em] text-[#FFE5DE] sm:text-4xl">
              JANASATHI AI
            </p>
            <p className="mt-1.5 text-xs font-medium tracking-[0.18em] text-[#FFB29D] sm:text-sm">
              FROM COMPLEXITY TO CLARITY
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
