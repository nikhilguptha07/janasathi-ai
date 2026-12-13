import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { Globe } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import type { SupportedLanguage } from '../../types'

const AUTH_LANGUAGE_TABS: readonly { code: SupportedLanguage; short: string; name: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'te', short: 'తె', name: 'తెలుగు' },
  { code: 'hi', short: 'हि', name: 'हिन्दी' },
]

/**
 * Shared route layout for `/login` and `/register`.
 * Implements Signature Interaction IV — Iris Architecture Authentication:
 * asymmetric Midnight Navy architectural geometry derived cleanly from the original
 * IrisLogo curves + clipped mask transition revealing the Porcelain form workspace.
 */
export function IrisGenesisRouteLayout() {
  const { language, setLanguage, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const location = useLocation()

  const rootRef = useRef<HTMLElement | null>(null)
  const formPanelRef = useRef<HTMLDivElement | null>(null)
  const curtainRef = useRef<HTMLDivElement | null>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  const locState = location.state as { skipIrisGenesis?: boolean } | null
  const [settled, setSettled] = useState<boolean>(
    () => Boolean(prefersReducedMotion || locState?.skipIrisGenesis),
  )

  const handleSkip = () => {
    if (timelineRef.current) {
      timelineRef.current.progress(1)
    }
    if (curtainRef.current) {
      curtainRef.current.style.display = 'none'
    }
    if (formPanelRef.current) {
      gsap.set(formPanelRef.current, { clearProps: 'transform,clipPath', opacity: 1 })
    }
    setSettled(true)
  }

  useEffect(() => {
    if (settled) return
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleSkip()
    }
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [settled])

  useLayoutEffect(() => {
    if (prefersReducedMotion || locState?.skipIrisGenesis) {
      setSettled(true)
      return
    }

    const curtain = curtainRef.current
    const panel = formPanelRef.current
    if (!curtain || !panel) {
      setSettled(true)
      return
    }

    const ctx = gsap.context(() => {
      gsap.set(panel, { opacity: 0, clipPath: 'inset(0% 0% 0% 100%)' })
      gsap.set(curtain, { opacity: 1, display: 'flex' })

      const tl = gsap.timeline({
        onComplete: () => {
          if (curtain) curtain.style.display = 'none'
          if (panel) gsap.set(panel, { clearProps: 'transform,clipPath', opacity: 1 })
          setSettled(true)
        },
      })
      timelineRef.current = tl

      // Stage 1: Identity — centered original emblem awakens cleanly
      tl.fromTo(
        '.auth-mask-emblem',
        { opacity: 0, scale: 0.92 },
        { opacity: 1, scale: 1, duration: 0.34, ease: 'power3.out' },
        0,
      )
      // Stage 2: Architectural Iris curves expand symmetrically into opening frame
      tl.to(
        '.auth-mask-wing-left',
        { xPercent: -100, duration: 0.52, ease: 'power3.inOut' },
        0.4,
      )
      tl.to(
        '.auth-mask-wing-right',
        { xPercent: 100, duration: 0.52, ease: 'power3.inOut' },
        0.4,
      )
      tl.to(curtain, { opacity: 0, duration: 0.25, ease: 'power2.out' }, 0.72)

      // Stage 3: Access — Porcelain form panel opens through expanded aperture cleanly
      tl.to(
        panel,
        {
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.48,
          ease: 'power3.out',
        },
        0.44,
      )
      tl.fromTo(
        '.auth-arch-caption',
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out' },
        0.52,
      )
    }, rootRef)

    return () => {
      timelineRef.current = null
      ctx.revert()
    }
    // Run crisp architectural opening only on initial mount / preference change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefersReducedMotion])

  const isRegister = location.pathname === '/register'

  return (
    <section
      ref={rootRef}
      aria-label={isRegister ? t.auth.registerHeading : t.auth.loginHeading}
      data-genesis-state={settled ? 'settled' : 'animating'}
      className="relative flex min-h-[calc(100vh-4.25rem)] w-full flex-col overflow-hidden bg-[#F8FAFC] text-[#0B1528] lg:flex-row"
    >
      {/* Skip Control during brief architectural mask opening */}
      {!settled && (
        <div className="fixed right-5 top-20 z-40">
          <button
            type="button"
            onClick={handleSkip}
            className="rounded-lg border border-[#F8FAFC]/30 bg-[#0B1528]/90 px-3.5 py-1.5 text-xs font-semibold text-[#F8FAFC] shadow-md transition-colors hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
          >
            {t.auth.skipAnimation}
          </button>
        </div>
      )}

      {/* Brief Identity -> Access Architectural Aperture Overlay (Hidden cleanly on completion) */}
      {!settled && !prefersReducedMotion && (
        <div
          ref={curtainRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden"
        >
          <div className="auth-mask-wing-left absolute inset-y-0 left-0 w-1/2 bg-[#0B1528]" />
          <div className="auth-mask-wing-right absolute inset-y-0 right-0 w-1/2 bg-[#0B1528]" />
          <div className="auth-mask-emblem relative z-10 flex flex-col items-center text-center text-[#F8FAFC]">
            <IrisLogo size={54} surface="navy" />
            <p className="mt-3 font-display text-sm font-bold tracking-[0.12em]">
              {t.brandName}
            </p>
          </div>
        </div>
      )}

      {/* LEFT REGION (46% Desktop): Midnight Navy Architectural Surface Derived from Iris Curves */}
      <div className="relative flex shrink-0 flex-col justify-between overflow-hidden bg-[#0B1528] px-6 py-10 text-[#F8FAFC] sm:px-10 lg:w-[46%] lg:px-14 lg:py-16">
        {/* Swept Layered Architectural Bezier Curves derived from original IrisLogo geometry */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 720"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {/* Deep translucent emerald curve matching Concept Board 02 bottom-right left plane */}
          <path
            d="M0 720C140 540 310 470 590 480L600 720H0Z"
            fill="#047857"
            fillOpacity="0.22"
          />
          <path
            d="M-30 720C120 450 380 410 600 540L600 720H-30Z"
            fill="#047857"
            fillOpacity="0.34"
          />
          <path
            d="M20 720C210 580 390 560 560 720H20Z"
            fill="#0B1528"
            fillOpacity="0.72"
          />
          {/* Subtle upper right architectural arc */}
          <path
            d="M420 0C380 180 460 340 600 420V0H420Z"
            fill="#F8FAFC"
            fillOpacity="0.03"
          />
        </svg>

        <div className="auth-arch-caption relative z-10 my-auto max-w-md space-y-5">
          <div className="h-0.5 w-10 bg-[#047857]" aria-hidden="true" />
          <h2 className="font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#F8FAFC] sm:text-4xl lg:text-[42px]">
            {isRegister ? 'Join JANASATHI AI' : 'Welcome to JANASATHI AI'}
          </h2>
          <p className="text-sm leading-relaxed text-[#F8FAFC]/75 sm:text-base">
            Access your personalized scholarship workspace, deterministic eligibility rules, and certificate checklists in English, తెలుగు, and हिन्दी.
          </p>
        </div>

        <p className="relative z-10 mt-8 text-xs text-[#F8FAFC]/55">
          From Complexity to Clarity · Intelligence Made Visible
        </p>
      </div>

      {/* RIGHT REGION (54% Desktop): Crisp Porcelain Form Workspace */}
      <div
        ref={formPanelRef}
        data-genesis-shell="true"
        className={`relative flex flex-1 flex-col justify-between bg-[#F8FAFC] px-5 py-6 sm:px-10 lg:w-[54%] lg:px-16 lg:py-8 ${
          settled ? 'opacity-100 pointer-events-auto' : 'opacity-0'
        }`}
      >
        {/* Top-Right Compact Language Switcher */}
        <div className="flex justify-end">
          <div
            role="group"
            aria-label="Choose form language"
            className="inline-flex items-center gap-1 rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] p-1"
          >
            <Globe className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
            {AUTH_LANGUAGE_TABS.map((tab) => (
              <button
                key={tab.code}
                type="button"
                onClick={() => setLanguage(tab.code)}
                aria-label={tab.name}
                aria-pressed={language === tab.code}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  language === tab.code
                    ? 'bg-[#047857] text-[#F8FAFC]'
                    : 'text-[#0B1528]/70 hover:bg-[#0B1528]/[0.05] hover:text-[#0B1528]'
                }`}
              >
                {tab.short}
              </button>
            ))}
          </div>
        </div>

        {/* Centered Original Brand Header + Active Auth Form */}
        <div className="mx-auto my-auto w-full max-w-[430px] py-3">
          <div className="flex flex-col items-center text-center">
            <IrisLogo size={38} variant="porcelain" />
            <span className="mt-2 font-display text-sm font-bold tracking-[0.08em] text-[#0B1528]">
              {t.brandName}
            </span>
          </div>

          <Outlet />
        </div>

        <div className="text-center text-xs text-[#0B1528]/65">
          Verified Supabase Session · Zero Aadhaar or Banking Storage
        </div>
      </div>
    </section>
  )
}
