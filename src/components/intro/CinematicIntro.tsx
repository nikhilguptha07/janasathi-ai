import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { CheckCircle2, FileWarning } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useMotionPreference } from '../../context/contextStore'

const UNORGANIZED_PAPERS = [
  { id: 'doc-1', title: 'Scholarship Form', stamp: 'PENDING', x: -30, y: -22, rot: -14 },
  { id: 'doc-2', title: 'Income Certificate', stamp: 'REJECTED', x: 28, y: -20, rot: 12 },
  { id: 'doc-3', title: 'Caste Declaration', stamp: 'INCOMPLETE', x: -28, y: 20, rot: 10 },
  { id: 'doc-4', title: 'Fee Receipt', stamp: 'UNRESOLVED', x: 26, y: 22, rot: -11 },
]

const CLARITY_PAPERS = [
  { id: 'clr-1', title: 'Citizen Checklist', label: 'CHECKLIST READY', x: -28, y: -18 },
  { id: 'clr-2', title: 'Verified Eligibility', label: 'UNDERSTOOD', x: 28, y: -18 },
  { id: 'clr-3', title: 'Document Plan', label: 'NEXT STEP IDENTIFIED', x: -26, y: 18 },
  { id: 'clr-4', title: 'Official Pathway', label: 'ACTION READY', x: 26, y: 18 },
]

export function CinematicIntro() {
  const { shouldShowIntro, dismissIntro, prefersReducedMotion } = useMotionPreference()
  const { t } = useLanguage()
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [phaseLabel, setPhaseLabel] = useState<'singularity' | 'emergence' | 'iris'>('singularity')

  useEffect(() => {
    if (!shouldShowIntro) return

    if (prefersReducedMotion) {
      setPhaseLabel('iris')
      const timer = window.setTimeout(() => {
        dismissIntro()
      }, 1500)
      return () => window.clearTimeout(timer)
    }

    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    let rafId = 0
    const particleState = { mode: 'inward' as 'inward' | 'outward', intensity: 1 }

    const particles = Array.from({ length: 76 }, (_, idx) => ({
      angle: (idx / 76) * Math.PI * 2,
      radius: 44 + (idx % 12) * 18,
      speed: 0.015 + (idx % 5) * 0.004,
      size: 1.4 + (idx % 3) * 0.7,
      emerald: idx % 3 === 0,
    }))

    const resizeCanvas = () => {
      if (!canvas) return
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    const renderLoop = () => {
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        const cx = canvas.width / 2
        const cy = canvas.height / 2
        const maxR = Math.min(canvas.width, canvas.height) * 0.42

        for (const p of particles) {
          p.angle += p.speed * (particleState.mode === 'inward' ? 1.35 : 0.9)
          if (particleState.mode === 'inward') {
            p.radius -= 1.05
            if (p.radius < 16) p.radius = maxR
          } else {
            p.radius += 2.35
            if (p.radius > maxR) p.radius = 22
          }

          const px = cx + Math.cos(p.angle) * p.radius
          const py = cy + Math.sin(p.angle) * p.radius * 0.68
          ctx.beginPath()
          ctx.arc(px, py, p.size, 0, Math.PI * 2)
          ctx.fillStyle = p.emerald
            ? `rgba(4, 120, 87, ${0.85 * particleState.intensity})`
            : `rgba(248, 250, 252, ${0.65 * particleState.intensity})`
          ctx.fill()
        }
      }
      rafId = window.requestAnimationFrame(renderLoop)
    }

    rafId = window.requestAnimationFrame(renderLoop)

    const gsapCtx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => dismissIntro(),
      })

      // 0.0s - 1.2s: Scattered unorganized Porcelain papers in Royal Midnight Navy space
      tl.fromTo(
        '.intro-raw-paper',
        { opacity: 0, scale: 0.75, y: 24 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power2.out',
        },
        0,
      )
      tl.fromTo(
        '.intro-core',
        { opacity: 0, scale: 0.5 },
        { opacity: 1, scale: 1, duration: 0.7, ease: 'power2.out' },
        0.35,
      )

      // 1.2s - 3.0s: Gravitational spiral into procedural black hole
      tl.to(
        '.intro-singularity-ring',
        { scale: 1.38, rotation: 165, duration: 1.75, ease: 'power2.inOut' },
        1.2,
      )
      tl.to(
        '.intro-raw-paper',
        {
          x: 0,
          y: 0,
          scale: 0.06,
          rotation: 240,
          opacity: 0,
          duration: 1.55,
          stagger: 0.06,
          ease: 'power3.in',
        },
        1.2,
      )

      // 3.0s - 4.5s: White-hole porcelain emergence & organized slips
      tl.add(() => {
        particleState.mode = 'outward'
        setPhaseLabel('emergence')
      }, 3.0)
      tl.to('.intro-core-void', { opacity: 0, duration: 0.25 }, 3.0)
      tl.fromTo(
        '.intro-white-flash',
        { opacity: 0, scale: 0.3 },
        { opacity: 0.96, scale: 1.35, duration: 0.45, ease: 'power2.out' },
        3.0,
      )
      tl.to('.intro-white-flash', { opacity: 0, scale: 2.2, duration: 0.8, ease: 'power2.out' }, 3.45)

      tl.fromTo(
        '.intro-clean-paper',
        { opacity: 0, scale: 0.2, x: 0, y: 0 },
        {
          opacity: 1,
          scale: 1,
          x: (i: number) => `${CLARITY_PAPERS[i]?.x ?? 0}vw`,
          y: (i: number) => `${CLARITY_PAPERS[i]?.y ?? 0}vh`,
          duration: 0.85,
          stagger: 0.07,
          ease: 'back.out(1.2)',
        },
        3.15,
      )

      // 4.5s - 6.0s: Organized cards recede and Iris brand logo assembles
      tl.add(() => {
        particleState.intensity = 0.35
        setPhaseLabel('iris')
      }, 4.5)
      tl.to(
        '.intro-clean-paper, .intro-singularity-ring',
        { opacity: 0, scale: 0.9, duration: 0.4, ease: 'power2.in' },
        4.5,
      )
      tl.fromTo(
        '.intro-brand-reveal',
        { opacity: 0, scale: 0.84, y: 14 },
        { opacity: 1, scale: 1, y: 0, duration: 0.75, ease: 'power3.out' },
        4.55,
      )
      tl.to(
        overlayRef.current,
        { opacity: 0, duration: 0.55, ease: 'power2.inOut' },
        5.45,
      )
    }, overlayRef)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resizeCanvas)
      gsapCtx.revert()
    }
  }, [shouldShowIntro, prefersReducedMotion, dismissIntro])

  if (!shouldShowIntro) return null

  const overlayContent = (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="JANASATHI AI introductory animation"
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[#0B1528] text-[#F8FAFC]"
    >
      {!prefersReducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}

      {/* Subtle architectural depth ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(4, 120, 87, 0.16) 0%, rgba(11, 21, 40, 0.92) 55%, rgba(11, 21, 40, 1) 100%)',
        }}
      />

      {/* Skip Intro */}
      <button
        type="button"
        onClick={dismissIntro}
        className="fixed right-5 top-5 z-50 min-h-[40px] rounded-lg border border-[#F8FAFC]/25 bg-[#0B1528]/90 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#F8FAFC] transition-colors hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
      >
        Skip Intro
      </button>

      {/* Center Core */}
      <div className="relative flex h-full w-full items-center justify-center">
        {!prefersReducedMotion && (
          <>
            <div className="intro-core intro-singularity-ring relative flex h-44 w-44 items-center justify-center sm:h-56 sm:w-56">
              <div className="absolute inset-0 rounded-full border border-[#047857]/60" />
              <div className="absolute inset-4 rounded-full border border-dashed border-[#F8FAFC]/30" />
              <div className="intro-core-void flex h-24 w-24 items-center justify-center rounded-full border border-[#F8FAFC]/25 bg-[#0B1528] shadow-[0_0_50px_rgba(4,120,87,0.35)]">
                <span className="h-3 w-3 rounded-full bg-[#047857]" />
              </div>
              <div
                className="intro-white-flash pointer-events-none absolute h-28 w-28 rounded-full bg-[#F8FAFC] opacity-0"
                style={{ boxShadow: '0 0 80px 30px rgba(248, 250, 252, 0.7)' }}
              />
            </div>

            {UNORGANIZED_PAPERS.map((paper) => (
              <div
                key={paper.id}
                style={{ transform: `translate(${paper.x}vw, ${paper.y}vh) rotate(${paper.rot}deg)` }}
                className="intro-raw-paper pointer-events-none absolute w-40 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] p-3 text-[#0B1528] shadow-xl sm:w-48 sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0B1528]">{paper.title}</p>
                  <FileWarning className="h-3.5 w-3.5 shrink-0 text-[#0B1528]/70" aria-hidden="true" />
                </div>
                <div className="mt-2 space-y-1.5 opacity-40">
                  <div className="h-1.5 w-full rounded bg-[#0B1528]" />
                  <div className="h-1.5 w-3/4 rounded bg-[#0B1528]" />
                </div>
                <span className="mt-2.5 inline-block rounded border border-dashed border-[#0B1528] px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                  {paper.stamp}
                </span>
              </div>
            ))}

            {CLARITY_PAPERS.map((paper) => (
              <div
                key={paper.id}
                className="intro-clean-paper pointer-events-none absolute w-40 rounded-xl border border-[#047857] bg-[#F8FAFC] p-3 text-[#0B1528] opacity-0 shadow-xl sm:w-48 sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0B1528]">{paper.title}</p>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                </div>
                <span className="mt-2.5 inline-block rounded bg-[#047857] px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                  {paper.label}
                </span>
              </div>
            ))}
          </>
        )}

        {/* Brand Identity Reveal */}
        <div
          className={`intro-brand-reveal pointer-events-none absolute flex flex-col items-center text-center px-6 ${
            prefersReducedMotion ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <IrisLogo size={84} variant="navy" />
          <h2 className="mt-5 font-display text-2xl font-bold tracking-[0.12em] text-[#F8FAFC] sm:text-4xl">
            {t.brandName}
          </h2>
          <p className="mt-2 text-sm font-medium text-[#F8FAFC]/80 sm:text-base">{t.tagline}</p>
          <p className="mt-4 max-w-md text-xs text-[#F8FAFC]/60">
            Independent citizen guidance tool. Eligibility checks and checklists do not imply guaranteed government approval.
          </p>
        </div>

        <span className="sr-only" aria-live="polite">
          {phaseLabel === 'singularity' && 'Transforming scattered citizen paperwork into structured guidance.'}
          {phaseLabel === 'emergence' && 'Documents organized into checklist ready steps.'}
          {phaseLabel === 'iris' && 'JANASATHI AI. From Complexity to Clarity.'}
        </span>
      </div>
    </div>
  )

  return typeof document !== 'undefined'
    ? createPortal(overlayContent, document.body)
    : overlayContent
}
