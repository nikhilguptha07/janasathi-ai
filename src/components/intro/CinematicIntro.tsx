import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { CheckCircle2, FileWarning } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useMotionPreference } from '../../context/contextStore'

const UNORGANIZED_PAPERS = [
  { id: 'doc-1', title: 'Scholarship Form', stamp: 'PENDING', x: -28, y: -20, rot: -12 },
  { id: 'doc-2', title: 'Income Certificate', stamp: 'INCOMPLETE', x: 26, y: -18, rot: 11 },
  { id: 'doc-3', title: 'Caste Declaration', stamp: 'UNRESOLVED', x: -25, y: 18, rot: 9 },
  { id: 'doc-4', title: 'Fee Receipt', stamp: 'UNCLEAR', x: 24, y: 20, rot: -10 },
]

const CLARITY_PANELS = [
  { id: 'clr-1', title: 'Rule Assessment', label: 'ELIGIBILITY CHECKED', x: -26, y: -16 },
  { id: 'clr-2', title: 'Document Status', label: 'CHECKLIST READY', x: 26, y: -16 },
  { id: 'clr-3', title: 'Portal Path', label: 'NEXT STEP CLEAR', x: -24, y: 17 },
  { id: 'clr-4', title: 'Multilingual Help', label: 'APPLICATION GUIDANCE', x: 24, y: 17 },
]

export function CinematicIntro() {
  const { shouldShowIntro, dismissIntro, prefersReducedMotion } = useMotionPreference()
  const { t } = useLanguage()
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const [phaseLabel, setPhaseLabel] = useState<'singularity' | 'emergence' | 'iris'>('singularity')

  useEffect(() => {
    if (!shouldShowIntro) return

    if (prefersReducedMotion) {
      setPhaseLabel('iris')
      const timer = window.setTimeout(() => {
        dismissIntro()
      }, 1400)
      return () => window.clearTimeout(timer)
    }

    const gsapCtx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => dismissIntro(),
      })

      // 0.0s - 1.2s: Scattered unorganized porcelain papers appear
      tl.fromTo(
        '.intro-raw-paper',
        { opacity: 0, scale: 0.82, y: 18 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power2.out',
        },
        0,
      )
      tl.fromTo(
        '.intro-core',
        { opacity: 0, scale: 0.72 },
        { opacity: 1, scale: 1, duration: 0.75, ease: 'power2.out' },
        0.2,
      )

      // 1.2s - 3.0s: Absorption into rotating emerald black hole
      tl.to(
        '.intro-blackhole-art',
        { scale: 1.18, rotation: 24, duration: 1.8, ease: 'power2.inOut' },
        1.2,
      )
      tl.to(
        '.intro-raw-paper',
        {
          x: 0,
          y: 0,
          scale: 0.05,
          rotation: 190,
          opacity: 0,
          duration: 1.5,
          stagger: 0.06,
          ease: 'power3.in',
        },
        1.2,
      )

      // 3.0s - 4.5s: White-hole porcelain emergence & organized guidance panels
      tl.add(() => {
        setPhaseLabel('emergence')
      }, 3.0)
      tl.to('.intro-blackhole-art', { opacity: 0.15, scale: 0.85, duration: 0.35 }, 3.0)
      tl.fromTo(
        '.intro-white-flash',
        { opacity: 0, scale: 0.35 },
        { opacity: 0.95, scale: 1.5, duration: 0.45, ease: 'power2.out' },
        3.0,
      )
      tl.to('.intro-white-flash', { opacity: 0, scale: 2.3, duration: 0.85, ease: 'power2.out' }, 3.45)

      tl.fromTo(
        '.intro-clean-paper',
        { opacity: 0, scale: 0.25, x: 0, y: 0 },
        {
          opacity: 1,
          scale: 1,
          x: (i: number) => `${CLARITY_PANELS[i]?.x ?? 0}vw`,
          y: (i: number) => `${CLARITY_PANELS[i]?.y ?? 0}vh`,
          duration: 0.85,
          stagger: 0.07,
          ease: 'back.out(1.2)',
        },
        3.15,
      )

      // 4.5s - 6.0s: Sculptural emerald Iris reveals brand identity cleanly
      tl.add(() => {
        setPhaseLabel('iris')
      }, 4.5)
      tl.to(
        '.intro-clean-paper, .intro-core',
        { opacity: 0, scale: 0.9, duration: 0.4, ease: 'power2.in' },
        4.5,
      )
      tl.fromTo(
        '.intro-brand-reveal',
        { opacity: 0, scale: 0.88, y: 12 },
        { opacity: 1, scale: 1, y: 0, duration: 0.75, ease: 'power3.out' },
        4.55,
      )
      tl.to(
        overlayRef.current,
        { opacity: 0, duration: 0.5, ease: 'power2.inOut' },
        5.5,
      )
    }, overlayRef)

    return () => {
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
      {/* Skip Intro */}
      <button
        type="button"
        onClick={dismissIntro}
        className="fixed right-5 top-5 z-50 min-h-[40px] rounded-xl border border-[#F8FAFC]/25 bg-[#0B1528]/90 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#F8FAFC] transition-colors hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
      >
        Skip Intro
      </button>

      {/* Center Black-Hole Visual Stage */}
      <div className="relative flex h-full w-full items-center justify-center">
        {!prefersReducedMotion && (
          <>
            <div className="intro-core relative flex h-72 w-72 items-center justify-center sm:h-96 sm:w-96">
              <img
                src="/assets/visuals/emerald-black-hole.webp"
                alt=""
                aria-hidden="true"
                className="intro-blackhole-art h-full w-full rounded-full object-cover opacity-90 mix-blend-screen"
              />
              <div
                className="intro-white-flash pointer-events-none absolute h-64 w-64 rounded-full opacity-0"
                style={{
                  background:
                    'radial-gradient(circle, rgba(248, 250, 252, 0.94) 0%, rgba(4, 120, 87, 0.38) 45%, rgba(11, 21, 40, 0) 75%)',
                }}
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
                <div className="mt-2 space-y-1.5 opacity-35">
                  <div className="h-1.5 w-full rounded bg-[#0B1528]" />
                  <div className="h-1.5 w-3/4 rounded bg-[#0B1528]" />
                </div>
                <span className="mt-2.5 inline-block rounded border border-dashed border-[#0B1528] px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                  {paper.stamp}
                </span>
              </div>
            ))}

            {CLARITY_PANELS.map((panel) => (
              <div
                key={panel.id}
                className="intro-clean-paper pointer-events-none absolute w-44 rounded-xl border border-[#047857] bg-[#F8FAFC] p-3 text-[#0B1528] opacity-0 shadow-xl sm:w-52 sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0B1528]">{panel.title}</p>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                </div>
                <span className="mt-2.5 inline-block rounded bg-[#047857] px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                  {panel.label}
                </span>
              </div>
            ))}
          </>
        )}

        {/* Sculptural Iris Brand Reveal */}
        <div
          className={`intro-brand-reveal pointer-events-none absolute flex flex-col items-center px-6 text-center ${
            prefersReducedMotion ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="relative h-36 w-36 overflow-hidden rounded-full border border-[#047857]/40 bg-[#0B1528] shadow-[0_0_60px_rgba(4,120,87,0.3)] sm:h-44 sm:w-44">
            <img
              src="/assets/visuals/sculptural-iris.webp"
              alt="JANASATHI AI sculptural iris"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="mt-5 flex items-center gap-2.5">
            <IrisLogo size={28} surface="navy" />
            <h2 className="font-display text-2xl font-bold tracking-[0.1em] text-[#F8FAFC] sm:text-3xl">
              {t.brandName}
            </h2>
          </div>
          <p className="mt-2 font-editorial text-lg italic text-[#F8FAFC]/85 sm:text-xl">
            {t.tagline}
          </p>
        </div>

        <span className="sr-only" aria-live="polite">
          {phaseLabel === 'singularity' && 'Organizing scattered civic paperwork into clear guidance.'}
          {phaseLabel === 'emergence' && 'Eligibility checked, checklist ready, next step clear.'}
          {phaseLabel === 'iris' && 'JANASATHI AI. From Complexity to Clarity.'}
        </span>
      </div>
    </div>
  )

  return typeof document !== 'undefined'
    ? createPortal(overlayContent, document.body)
    : overlayContent
}
