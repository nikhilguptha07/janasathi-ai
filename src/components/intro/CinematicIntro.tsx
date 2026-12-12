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
    afterStamp: 'ACTION READY',
    startX: -27,
    startY: -22,
    startRot: -12,
    endX: -29,
    endY: 0,
  },
  {
    id: 'doc-2',
    code: 'CERT-INC-208',
    title: 'Household Income Annexure',
    beforeStamp: 'REJECTED',
    afterStamp: 'REASON FOUND',
    startX: 26,
    startY: -20,
    startRot: 11,
    endX: -10,
    endY: 0,
  },
  {
    id: 'doc-3',
    code: 'ELIG-DOC-319',
    title: 'State Domicile Verification',
    beforeStamp: 'INCOMPLETE',
    afterStamp: 'CHECKLIST READY',
    startX: -26,
    startY: 20,
    startRot: 10,
    endX: 10,
    endY: 0,
  },
  {
    id: 'doc-4',
    code: 'PORTAL-APP-402',
    title: 'Citizen Welfare Submission',
    beforeStamp: 'UNSOLVED',
    afterStamp: 'UNDERSTOOD',
    startX: 27,
    startY: 22,
    startRot: -11,
    endX: 29,
    endY: 0,
  },
] as const

/**
 * Modular, skippable 6-second cinematic intro sequence:
 * Scattered stamped documents -> AI core -> black hole absorption ->
 * white hole emergence -> organized clarity -> Iris brand reveal -> Hero.
 */
export function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const containerRef = useRef<HTMLDivElement>(null)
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

  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power3.inOut' },
        onComplete: () => {
          dismissIntro()
          onComplete()
        },
      })

      // Initial state
      gsap.set('.intro-doc', { opacity: 0, scale: 0.72 })
      gsap.set('.intro-doc-mobile', { opacity: 0, y: -120, scale: 0.86, rotation: -6 })
      gsap.set('.intro-after-badge', { opacity: 0, scale: 0.85 })
      gsap.set('.intro-core', { opacity: 0, scale: 0.2 })
      gsap.set('.intro-blackhole', { opacity: 0, scale: 0.1 })
      gsap.set('.intro-whitehole', { opacity: 0, scale: 0.1 })
      gsap.set('.intro-brand', { opacity: 0, y: 18, scale: 0.92 })
      gsap.set('.intro-timeline-bar', { scaleX: 0, transformOrigin: 'left center' })

      tl.to('.intro-timeline-bar', { scaleX: 1, duration: 5.9, ease: 'none' }, 0)

      // 1-2. Scattered documents with red stamps appear (0.0s -> 1.1s)
      CHAOTIC_DOCS.forEach((doc, index) => {
        tl.to(
          `#${doc.id}`,
          {
            opacity: 1,
            scale: 1,
            x: `${doc.startX}vw`,
            y: `${doc.startY}vh`,
            rotation: doc.startRot,
            duration: 0.6,
            ease: 'power2.out',
          },
          index * 0.1,
        )
      })
      tl.to(
        '.intro-doc-mobile',
        { opacity: 1, y: -110, scale: 1, rotation: -4, duration: 0.6, ease: 'power2.out' },
        0.1,
      )

      // 3. JANASATHI AI core emerges in center (1.1s -> 1.8s)
      tl.to(
        '.intro-core',
        { opacity: 1, scale: 1, duration: 0.65, ease: 'back.out(1.6)' },
        1.05,
      )

      // 4. Core transforms into black hole (1.8s -> 2.35s)
      tl.to('.intro-core', { scale: 0.35, opacity: 0, duration: 0.45 }, 1.8)
      tl.to(
        '.intro-blackhole',
        { opacity: 1, scale: 1.25, duration: 0.55, ease: 'power4.inOut' },
        1.85,
      )

      // 5. Documents spiral inward and are absorbed (2.25s -> 3.25s)
      CHAOTIC_DOCS.forEach((doc, index) => {
        tl.to(
          `#${doc.id}`,
          {
            x: 0,
            y: 0,
            rotation: doc.startRot + 260,
            scale: 0.08,
            opacity: 0,
            duration: 0.85,
            ease: 'power3.in',
          },
          2.2 + index * 0.07,
        )
      })
      tl.to(
        '.intro-doc-mobile',
        { y: 0, rotation: 180, scale: 0.08, opacity: 0, duration: 0.85, ease: 'power3.in' },
        2.25,
      )

      // 6. Black hole transforms into white hole expansion (3.15s -> 3.75s)
      tl.to('.intro-blackhole', { scale: 0.15, opacity: 0, duration: 0.35 }, 3.15)
      tl.to(
        '.intro-whitehole',
        { opacity: 1, scale: 1.8, duration: 0.55, ease: 'expo.out' },
        3.25,
      )
      tl.to('.intro-whitehole', { opacity: 0, scale: 2.6, duration: 0.45 }, 3.7)

      // Swap stamp labels while documents are inside core
      tl.set('.intro-before-badge', { opacity: 0 }, 3.3)
      tl.set('.intro-after-badge', { opacity: 1, scale: 1 }, 3.3)

      // 7-8. Organized documents emerge with ACTION READY / REASON FOUND / CHECKLIST READY / UNDERSTOOD (3.55s -> 4.65s)
      CHAOTIC_DOCS.forEach((doc, index) => {
        tl.to(
          `#${doc.id}`,
          {
            x: `${doc.endX}vw`,
            y: '14vh',
            rotation: 0,
            scale: 0.92,
            opacity: 1,
            duration: 0.7,
            ease: 'power3.out',
          },
          3.55 + index * 0.08,
        )
      })
      tl.to(
        '.intro-doc-mobile',
        { y: '14vh', rotation: 0, scale: 0.96, opacity: 1, duration: 0.7, ease: 'power3.out' },
        3.6,
      )

      // 9. Iris brand & JANASATHI AI headline reveal above organized documents (4.4s -> 5.45s)
      tl.to(
        '.intro-brand',
        { opacity: 1, y: -36, scale: 1, duration: 0.75, ease: 'power3.out' },
        4.4,
      )

      // 10. Seamless transition out to Hero (5.45s -> 6.0s)
      tl.to(
        root,
        { opacity: 0, duration: 0.55, ease: 'power2.inOut' },
        5.45,
      )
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
      {/* Timeline Progress Bar (6s) */}
      <div className="intro-timeline-bar pointer-events-none fixed inset-x-0 top-0 z-[60] h-1 bg-[#FF806A]" />

      {/* Skip button always accessible */}
      <button
        type="button"
        onClick={handleSkip}
        className="fixed right-5 top-5 z-[60] rounded-full border border-[#FFB29D]/40 bg-[#351016]/90 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[#FFE5DE] transition-colors hover:border-[#FF806A] hover:text-[#FF806A] cursor-pointer"
      >
        Skip Intro
      </button>

      {/* Subtle architectural grid backdrop */}
      <div className="editorial-hairline-grid pointer-events-none absolute inset-0 opacity-50" />

      {/* Center Stage */}
      <div className="relative flex h-full w-full items-center justify-center">
        {/* AI Intelligence Core */}
        <div className="intro-core pointer-events-none absolute flex h-28 w-28 items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-[#FF806A]/65" />
          <div className="absolute inset-3 rounded-full border border-[#FFB29D]/55" />
          <div className="h-10 w-10 rounded-full bg-[#FF806A]" />
        </div>

        {/* Black Hole Transformation */}
        <div className="intro-blackhole pointer-events-none absolute flex h-40 w-40 items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-[#A52E36] bg-[#351016]" />
          <div className="absolute inset-4 rounded-full border border-[#FF806A]/70" />
          <div className="h-16 w-16 rounded-full bg-[#351016] ring-2 ring-[#E25454]/80" />
        </div>

        {/* White Hole Emergence */}
        <div className="intro-whitehole pointer-events-none absolute h-44 w-44 rounded-full border border-[#FFE5DE] bg-[#FFE5DE]/90" />

        {/* Documents */}
        {CHAOTIC_DOCS.map((doc) => (
          <div
            key={doc.id}
            id={doc.id}
            className="intro-doc pointer-events-none absolute hidden w-32 rounded-2xl border border-[#A52E36]/60 bg-[#FFE5DE] p-3 text-[#351016] shadow-lg sm:block md:w-44 md:p-3.5 lg:w-52"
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
              <span className="intro-before-badge absolute left-0 top-0 inline-block rounded border border-[#E25454] bg-[#E25454]/15 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#A52E36]">
                {doc.beforeStamp}
              </span>
              <span className="intro-after-badge absolute left-0 top-0 inline-block rounded border border-[#351016] bg-[#351016] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#FFE5DE]">
                {doc.afterStamp}
              </span>
            </div>
          </div>
        ))}

        {/* Mobile compact document representation */}
        <div className="intro-doc-mobile pointer-events-none absolute flex flex-col items-center gap-2 sm:hidden">
          <div className="w-56 rounded-2xl border border-[#A52E36] bg-[#FFE5DE] p-4 text-[#351016]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#A52E36]">
              Public Circulars
            </p>
            <p className="mt-1 font-display text-sm font-bold">From Ambiguity to Action</p>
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

        {/* Final Iris Brand Reveal */}
        <div className="intro-brand pointer-events-none relative z-20 flex flex-col items-center text-center">
          <IrisLogo size={68} surface="dark" />
          <h2 className="mt-4 font-display text-2xl font-extrabold tracking-[0.18em] text-[#FFE5DE] sm:text-4xl">
            JANASATHI AI
          </h2>
          <p className="mt-2 text-xs font-medium tracking-[0.2em] uppercase text-[#FFB29D]">
            From Complexity to Clarity
          </p>
        </div>
      </div>
    </div>
  )
}
