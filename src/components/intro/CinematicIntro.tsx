import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useMotionPreference } from '../../context/contextStore'

/**
 * Refined architectural geometric brand sequence (no black holes or particle noise).
 * Only triggered deliberately via Settings -> Replay Brand Introduction so first-time
 * visitors land straight on the product-led hero without delay.
 */
export function CinematicIntro() {
  const { shouldShowIntro, dismissIntro, prefersReducedMotion } = useMotionPreference()
  const { t } = useLanguage()
  const overlayRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!shouldShowIntro) return

    if (prefersReducedMotion) {
      dismissIntro()
      return
    }

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissIntro()
    }
    window.addEventListener('keydown', onEsc)

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: () => dismissIntro() })

      tl.fromTo(
        '.monolith-intro-plane',
        { opacity: 0, x: (i: number) => (i % 2 === 0 ? -36 : 36), y: (i: number) => (i < 2 ? -18 : 18) },
        { opacity: 1, x: 0, y: 0, duration: 0.45, stagger: 0.06, ease: 'power3.out' },
        0,
      )
      tl.fromTo(
        '.monolith-intro-emblem',
        { opacity: 0, scale: 0.9 },
        { opacity: 1, scale: 1, duration: 0.45, ease: 'power3.out' },
        0.35,
      )
      tl.to(overlayRef.current, { opacity: 0, duration: 0.36, ease: 'power2.inOut' }, 1.28)
    }, overlayRef)

    return () => {
      window.removeEventListener('keydown', onEsc)
      ctx.revert()
    }
  }, [shouldShowIntro, prefersReducedMotion, dismissIntro])

  if (!shouldShowIntro) return null

  const overlay = (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="JANASATHI AI architectural introduction"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0B1528] text-[#F8FAFC]"
    >
      <button
        type="button"
        onClick={dismissIntro}
        className="fixed right-6 top-6 z-50 rounded-lg border border-[#F8FAFC]/25 bg-[#0B1528] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
      >
        Skip Intro
      </button>

      <div className="relative flex flex-col items-center px-6 text-center">
        {/* Four converging geometric architectural fragments framing original emblem */}
        <div className="relative grid h-36 w-36 grid-cols-2 gap-2.5 p-4">
          <div className="monolith-intro-plane rounded-tl-xl border border-[#047857]/55 bg-[#047857]/12" />
          <div className="monolith-intro-plane rounded-tr-xl border border-[#F8FAFC]/20 bg-[#F8FAFC]/[0.05]" />
          <div className="monolith-intro-plane rounded-bl-xl border border-[#F8FAFC]/20 bg-[#F8FAFC]/[0.05]" />
          <div className="monolith-intro-plane rounded-br-xl border border-[#047857]/55 bg-[#047857]/12" />
          <div className="monolith-intro-emblem absolute inset-0 flex items-center justify-center">
            <IrisLogo size={54} surface="navy" />
          </div>
        </div>

        <div className="monolith-intro-emblem mt-5 space-y-1.5">
          <h2 className="font-display text-xl font-bold tracking-[0.08em] text-[#F8FAFC]">
            {t.brandName}
          </h2>
          <p className="font-editorial text-lg italic text-[#F8FAFC]/78">
            {t.tagline}
          </p>
        </div>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(overlay, document.body) : overlay
}
