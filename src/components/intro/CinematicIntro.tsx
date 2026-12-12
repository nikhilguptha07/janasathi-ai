import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { CheckCircle2, FileWarning } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { GravitationalDustCanvas } from '../home/GravitationalDustCanvas'

const UNORGANIZED_PAPERS = [
  { id: 'doc-1', title: 'Scholarship Form', stamp: 'PENDING', x: -32, y: -22, rot: -15 },
  { id: 'doc-2', title: 'Income Certificate', stamp: 'INCOMPLETE', x: 30, y: -20, rot: 13 },
  { id: 'doc-3', title: 'Caste Declaration', stamp: 'UNRESOLVED', x: -30, y: 20, rot: 11 },
  { id: 'doc-4', title: 'Fee Receipt', stamp: 'UNCLEAR', x: 28, y: 22, rot: -12 },
]

const CLARITY_PANELS = [
  { id: 'clr-1', title: 'Rule Assessment', label: 'ELIGIBILITY CHECKED', x: -27, y: -17 },
  { id: 'clr-2', title: 'Document Status', label: 'CHECKLIST READY', x: 27, y: -17 },
  { id: 'clr-3', title: 'Portal Path', label: 'NEXT STEP CLEAR', x: -25, y: 18 },
  { id: 'clr-4', title: 'Multilingual Help', label: 'APPLICATION GUIDANCE', x: 25, y: 18 },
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

      // 0.0s - 1.2s: Scattered raw application forms settle around enlarged event horizon
      tl.fromTo(
        '.intro-raw-paper',
        {
          opacity: 0,
          scale: 0.78,
          x: (i: number) => `${UNORGANIZED_PAPERS[i]?.x ?? 0}vw`,
          y: (i: number) => `${(UNORGANIZED_PAPERS[i]?.y ?? 0) + 4}vh`,
          rotation: (i: number) => UNORGANIZED_PAPERS[i]?.rot ?? 0,
        },
        {
          opacity: 1,
          scale: 1,
          x: (i: number) => `${UNORGANIZED_PAPERS[i]?.x ?? 0}vw`,
          y: (i: number) => `${UNORGANIZED_PAPERS[i]?.y ?? 0}vh`,
          rotation: (i: number) => UNORGANIZED_PAPERS[i]?.rot ?? 0,
          duration: 0.65,
          stagger: 0.06,
          ease: 'power2.out',
        },
        0,
      )
      tl.fromTo(
        '.intro-core',
        { opacity: 0, scale: 0.65 },
        { opacity: 1, scale: 1, duration: 0.7, ease: 'power2.out' },
        0.15,
      )

      // 1.1s - 3.0s: Gravitational spiral inward cleanly into event horizon core
      tl.to(
        '.intro-blackhole-art',
        { scale: 1.25, rotation: 32, duration: 1.85, ease: 'power2.inOut' },
        1.1,
      )
      tl.to(
        '.intro-raw-paper',
        {
          x: 0,
          y: 0,
          scale: 0.04,
          rotation: 210,
          opacity: 0,
          duration: 1.55,
          stagger: 0.06,
          ease: 'power3.in',
        },
        1.15,
      )

      // 3.0s - 4.5s: Luminous atmospheric emergence & clear guidance panels
      tl.add(() => {
        setPhaseLabel('emergence')
      }, 3.0)
      tl.to('.intro-blackhole-art', { opacity: 0.14, scale: 0.82, duration: 0.35 }, 3.0)
      tl.fromTo(
        '.intro-white-flash',
        { opacity: 0, scale: 0.35 },
        { opacity: 1, scale: 1.9, duration: 0.48, ease: 'power2.out' },
        3.0,
      )
      tl.to('.intro-white-flash', { opacity: 0, scale: 2.6, duration: 0.9, ease: 'power2.out' }, 3.48)

      tl.fromTo(
        '.intro-clean-paper',
        { opacity: 0, scale: 0.18, x: 0, y: 0 },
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
        { opacity: 1, scale: 1, y: 0, duration: 0.72, ease: 'power3.out' },
        4.55,
      )
      tl.to(
        overlayRef.current,
        { opacity: 0, duration: 0.48, ease: 'power2.inOut' },
        5.52,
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
      <button
        type="button"
        onClick={dismissIntro}
        className="fixed right-5 top-5 z-50 min-h-[40px] rounded-xl border border-[#F8FAFC]/25 bg-[#0B1528]/90 px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
      >
        Skip Intro
      </button>

      {/* Enlarged Full-Stage Seamless Black-Hole Visual with Gravitational Dust */}
      <div className="relative flex h-full w-full items-center justify-center">
        {!prefersReducedMotion && (
          <>
            <div className="pointer-events-none absolute inset-0 opacity-75">
              <GravitationalDustCanvas centerXRatio={0.5} centerYRatio={0.5} />
            </div>
            <div className="intro-core relative flex h-[min(94vw,560px)] w-[min(94vw,560px)] items-center justify-center sm:h-[740px] sm:w-[740px] lg:h-[920px] lg:w-[920px]">
              <img
                src="/assets/visuals/emerald-black-hole.webp"
                alt=""
                aria-hidden="true"
                className="intro-blackhole-art h-full w-full object-contain opacity-95"
                style={{
                  WebkitMaskImage:
                    'radial-gradient(circle at 54% 50%, black 38%, transparent 74%)',
                  maskImage:
                    'radial-gradient(circle at 54% 50%, black 38%, transparent 74%)',
                }}
              />
              <div
                className="intro-white-flash pointer-events-none absolute h-80 w-80 rounded-full opacity-0"
                style={{
                  background:
                    'radial-gradient(circle, rgba(248, 250, 252, 0.94) 0%, rgba(4, 120, 87, 0.36) 44%, rgba(11, 21, 40, 0) 76%)',
                }}
              />
            </div>

            {UNORGANIZED_PAPERS.map((paper) => (
              <div
                key={paper.id}
                className="intro-raw-paper pointer-events-none absolute w-44 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] p-3.5 text-[#0B1528] shadow-2xl sm:w-52 sm:p-4"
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
                className="intro-clean-paper pointer-events-none absolute w-48 rounded-xl border border-[#047857] bg-[#F8FAFC] p-3.5 text-[#0B1528] opacity-0 shadow-2xl sm:w-56 sm:p-4"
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
          <div
            className="relative h-44 w-44 overflow-hidden rounded-full sm:h-52 sm:w-52"
            style={{
              WebkitMaskImage: 'radial-gradient(circle, black 55%, transparent 80%)',
              maskImage: 'radial-gradient(circle, black 55%, transparent 80%)',
            }}
          >
            <img
              src="/assets/visuals/sculptural-iris.webp"
              alt="JANASATHI AI sculptural iris"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="mt-4 flex items-center gap-2.5">
            <IrisLogo size={28} surface="navy" />
            <h2 className="font-display text-2xl font-bold tracking-[0.08em] text-[#F8FAFC] sm:text-3xl">
              {t.brandName}
            </h2>
          </div>
          <p className="mt-2 font-editorial text-xl italic text-[#F8FAFC]/85">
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
