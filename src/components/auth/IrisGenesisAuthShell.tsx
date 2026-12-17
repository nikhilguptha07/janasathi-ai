import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import gsap from 'gsap'
import { ArrowLeft, Globe } from 'lucide-react'
import { EngravedIrisSpecimen } from '../brand/EngravedIrisArtwork'
import { IrisLogo } from '../brand/IrisLogo'
import { IrisGatewayArchitecturalRelief } from './IrisGatewayArtwork'
import { resolveSafePostAuthTarget } from './authNavigation'
import { useLanguage, useMotionPreference, useSession } from '../../context/contextStore'
import type { SupportedLanguage } from '../../types'

const AUTH_LANGUAGE_TABS: readonly { code: SupportedLanguage; short: string; name: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'te', short: 'తె', name: 'తెలుగు' },
  { code: 'hi', short: 'हि', name: 'हिन्दी' },
]

/**
 * Dedicated full-screen authentication gateway layout (`/login` and `/register`).
 * Renders a compact single header (original logo, Back to Home, Language selector),
 * a 46:54 asymmetric Midnight Navy / Porcelain White architectural split derived from
 * `IrisLogo` petal curves, and one continuous 5-stage GSAP architectural opening (~1.75s).
 */
export function IrisGenesisRouteLayout() {
  const { language, setLanguage, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const { isAuthenticated, hasPendingOtp, authLoading } = useSession()
  const location = useLocation()

  const rootRef = useRef<HTMLDivElement | null>(null)
  const formPanelRef = useRef<HTMLElement | null>(null)
  const curtainRef = useRef<HTMLDivElement | null>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  const locState = location.state as { skipIrisGenesis?: boolean; from?: string } | null
  const redirectTarget = resolveSafePostAuthTarget(locState?.from)
  const [settled, setSettled] = useState<boolean>(
    () => Boolean(prefersReducedMotion || locState?.skipIrisGenesis),
  )

  const handleSkip = () => {
    if (timelineRef.current) {
      timelineRef.current.progress(1).kill()
      timelineRef.current = null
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
      // Seal right Porcelain workspace behind opening gateway seam before paint (zero flash)
      gsap.set(panel, { opacity: 0, clipPath: 'inset(0% 0% 0% 100%)' })
      gsap.set(curtain, { opacity: 1, display: 'flex' })
      gsap.set(['.gateway-wing-left', '.gateway-wing-right'], { xPercent: 0 })
      gsap.set('.gateway-leaf-left', { scale: 0.68, opacity: 0, transformOrigin: '100% 50%' })
      gsap.set('.gateway-leaf-right', { scale: 0.68, opacity: 0, transformOrigin: '0% 50%' })
      gsap.set('.gateway-seam', { scaleY: 0, opacity: 0.9, transformOrigin: '50% 50%' })

      const tl = gsap.timeline({
        onComplete: () => {
          if (curtain) curtain.style.display = 'none'
          if (panel) gsap.set(panel, { clearProps: 'transform,clipPath', opacity: 1 })
          setSettled(true)
        },
      })
      timelineRef.current = tl

      // Stage 1 — Identity (0.00s – 0.40s): Actual JANASATHI emblem & datum stem resolve cleanly
      tl.fromTo(
        '.gateway-seal',
        { opacity: 0, scale: 0.9 },
        { opacity: 1, scale: 1, duration: 0.34, ease: 'power3.out' },
        0,
      )
      tl.to(
        '.gateway-seam',
        { scaleY: 1, duration: 0.4, ease: 'power2.out' },
        0.05,
      )

      // Stage 2 — Expansion (0.28s – 0.86s): Emblem curves extend into monumental architectural blades
      tl.to(
        ['.gateway-leaf-left', '.gateway-leaf-right'],
        { scale: 1, opacity: 1, duration: 0.54, ease: 'power2.out' },
        0.28,
      )
      tl.to(
        '.gateway-seal',
        { opacity: 0, scale: 1.06, duration: 0.26, ease: 'power2.inOut' },
        0.5,
      )

      // Stage 3 — Gateway (0.72s – 1.50s): Doors separate asymmetrically, unveiling Porcelain light & sculpture
      tl.to(
        '.gateway-wing-left',
        { xPercent: -102, duration: 0.76, ease: 'power3.inOut' },
        0.72,
      )
      tl.to(
        '.gateway-wing-right',
        { xPercent: 102, duration: 0.76, ease: 'power3.inOut' },
        0.72,
      )
      tl.to(
        '.gateway-seam',
        { opacity: 0, duration: 0.22, ease: 'power2.out' },
        0.74,
      )

      // Stage 4 — Access (0.76s – 1.54s): Continuous aperture clip reveals right form workspace
      tl.set(panel, { opacity: 1 }, 0.76)
      tl.to(
        panel,
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.74,
          ease: 'power3.inOut',
        },
        0.76,
      )

      // Stage 5 — Resolution (0.98s – 1.72s): Left architectural headline settles; curtain exits cleanly
      tl.fromTo(
        '.gateway-arch-copy',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.52, ease: 'power3.out' },
        0.98,
      )
      tl.to(
        curtain,
        { opacity: 0, duration: 0.28, ease: 'power2.out' },
        1.44,
      )
    }, rootRef)

    return () => {
      timelineRef.current = null
      ctx.revert()
    }
    // Play Gateway opening strictly once on initial entry (not across Login <-> Register toggle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefersReducedMotion])

  const isRegister = location.pathname === '/register'
  const isVerifyOtp = location.pathname === '/verify-otp'
  const isIndic = language === 'te' || language === 'hi'

  if (!authLoading && hasPendingOtp && !isVerifyOtp) {
    return (
      <Navigate
        to="/verify-otp"
        replace
        state={{ from: redirectTarget, skipIrisGenesis: true }}
      />
    )
  }

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTarget} replace />
  }

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-[100dvh] w-full flex-col bg-[#F8FAFC] text-[#0B1528]"
    >
      {/* Keyboard Skip Navigation Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#047857] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#F8FAFC]"
      >
        Skip to main content
      </a>

      {/* Compact Single Authentication Header: Original Logo, Back to Home, Language Selector */}
      <header className="relative z-20 flex h-16 w-full shrink-0 items-center justify-between gap-2 border-b border-[#F8FAFC]/10 bg-[#0B1528] px-3.5 text-[#F8FAFC] sm:px-6 lg:pointer-events-none lg:fixed lg:inset-x-0 lg:top-0 lg:border-b-0 lg:bg-transparent lg:px-8">
        <Link
          to="/"
          className="pointer-events-auto inline-flex shrink-0 items-center gap-2 rounded-lg py-1 pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
        >
          <IrisLogo size={28} variant="navy" />
          <span className="whitespace-nowrap font-display text-[13px] font-bold tracking-[0.07em] text-[#F8FAFC] sm:text-sm">
            {t.brandName}
          </span>
        </Link>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
          <Link
            to="/"
            aria-label={t.auth.backToHome}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold text-[#F8FAFC]/85 transition-colors hover:bg-[#F8FAFC]/10 hover:text-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] lg:text-[#0B1528]/75 lg:hover:bg-[#0B1528]/[0.06] lg:hover:text-[#0B1528]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sm:hidden">Home</span>
            <span className="hidden sm:inline">{t.auth.backToHome}</span>
          </Link>

          <div
            role="group"
            aria-label="Choose authentication language"
            className="inline-flex shrink-0 items-center gap-0.5 rounded-xl border border-[#F8FAFC]/18 bg-[#F8FAFC]/[0.06] p-1 lg:border-[#0B1528]/14 lg:bg-[#F8FAFC]"
          >
            <Globe className="ml-1.5 mr-0.5 hidden h-3.5 w-3.5 text-[#047857] sm:block" aria-hidden="true" />
            {AUTH_LANGUAGE_TABS.map((tab) => (
              <button
                key={tab.code}
                type="button"
                onClick={() => setLanguage(tab.code)}
                aria-label={tab.name}
                aria-pressed={language === tab.code}
                className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  language === tab.code
                    ? 'bg-[#047857] text-[#F8FAFC]'
                    : 'text-[#F8FAFC]/75 hover:text-[#F8FAFC] lg:text-[#0B1528]/70 lg:hover:bg-[#0B1528]/[0.05] lg:hover:text-[#0B1528]'
                }`}
              >
                {tab.short}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Skip Control only while gateway curtain actively animates (hidden once curtain fades out) */}
      {!settled && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            type="button"
            onClick={handleSkip}
            className="rounded-lg border border-[#F8FAFC]/30 bg-[#0B1528]/95 px-3.5 py-1.5 text-xs font-semibold text-[#F8FAFC] shadow-md transition-colors hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
          >
            {t.auth.skipAnimation}
          </button>
        </div>
      )}

      {/* Continuous 5-Stage Iris Gateway Opening Overlay (Transparent Center Reveals Porcelain Light) */}
      {!settled && !prefersReducedMotion && (
        <div
          ref={curtainRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden"
        >
          {/* Left Architectural Gateway Leaf derived from Iris wing & fall curves */}
          <div className="gateway-wing-left absolute inset-y-0 left-0 w-1/2 overflow-hidden bg-[#0B1528]">
            <svg
              viewBox="0 0 500 900"
              preserveAspectRatio="none"
              className="gateway-leaf-left h-full w-full"
            >
              <defs>
                <linearGradient id="gw-left-blade" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#162B4E" />
                  <stop offset="65%" stopColor="#0D1C35" />
                  <stop offset="100%" stopColor="#0B1528" />
                </linearGradient>
                <linearGradient id="gw-left-fall" x1="0" y1="0.2" x2="1" y2="1">
                  <stop offset="0%" stopColor="#047857" stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#08242B" stopOpacity="0.96" />
                </linearGradient>
              </defs>
              <path
                d="M500 60 C340 160 225 320 260 510 C340 420 425 390 500 410 Z"
                fill="url(#gw-left-blade)"
                stroke="#F8FAFC"
                strokeOpacity="0.16"
                strokeWidth="1.5"
              />
              <path
                d="M500 410 C310 430 140 560 40 900 H500 Z"
                fill="url(#gw-left-fall)"
                stroke="#047857"
                strokeOpacity="0.65"
                strokeWidth="1.5"
              />
              <line x1="499" y1="0" x2="499" y2="900" stroke="#F8FAFC" strokeOpacity="0.14" strokeWidth="2" />
            </svg>
          </div>

          {/* Right Architectural Gateway Leaf parting cleanly to unveil Porcelain Light */}
          <div className="gateway-wing-right absolute inset-y-0 right-0 w-1/2 overflow-hidden bg-[#0B1528]">
            <svg
              viewBox="0 0 500 900"
              preserveAspectRatio="none"
              className="gateway-leaf-right h-full w-full"
            >
              <defs>
                <linearGradient id="gw-right-blade" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#162B4E" />
                  <stop offset="65%" stopColor="#0D1C35" />
                  <stop offset="100%" stopColor="#0B1528" />
                </linearGradient>
                <linearGradient id="gw-right-fall" x1="1" y1="0.2" x2="0" y2="1">
                  <stop offset="0%" stopColor="#047857" stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#08242B" stopOpacity="0.96" />
                </linearGradient>
              </defs>
              <path
                d="M0 60 C160 160 275 320 240 510 C160 420 75 390 0 410 Z"
                fill="url(#gw-right-blade)"
                stroke="#F8FAFC"
                strokeOpacity="0.16"
                strokeWidth="1.5"
              />
              <path
                d="M0 410 C190 430 360 560 460 900 H0 Z"
                fill="url(#gw-right-fall)"
                stroke="#047857"
                strokeOpacity="0.65"
                strokeWidth="1.5"
              />
              <line x1="1" y1="0" x2="1" y2="900" stroke="#F8FAFC" strokeOpacity="0.18" strokeWidth="2" />
            </svg>
          </div>

          {/* Central Vertical Plumb Seam & Stage 1 JANASATHI AI Identity Emblem */}
          <div className="gateway-seam absolute inset-y-0 left-1/2 w-[1px] -translate-x-1/2 bg-gradient-to-b from-transparent via-[#047857]/85 to-transparent" />
          <div className="gateway-seal relative z-10 flex flex-col items-center text-center text-[#F8FAFC]">
            <IrisLogo size={58} variant="navy" />
            <span className="mt-3 font-display text-xs font-bold uppercase tracking-[0.22em] text-[#F8FAFC]/85">
              {t.brandName}
            </span>
          </div>
        </div>
      )}

      {/* Main 46:54 Asymmetric Architectural Viewport */}
      <section
        aria-label={isRegister ? t.auth.registerHeading : t.auth.loginHeading}
        data-genesis-state={settled ? 'settled' : 'animating'}
        className="relative flex flex-1 flex-col lg:min-h-[100dvh] lg:flex-row"
      >
        {/* LEFT PANE (46% Desktop): Midnight Navy Architectural Relief & Editorial Serif Headline */}
        <aside
          aria-label="JANASATHI AI Architectural Showcase"
          className="relative flex shrink-0 flex-col justify-end overflow-hidden bg-[#0B1528] px-6 pb-9 pt-8 text-[#F8FAFC] sm:px-10 sm:pb-11 lg:w-[46%] lg:px-14 lg:pb-14 lg:pt-24"
        >
          <IrisGatewayArchitecturalRelief />
          <EngravedIrisSpecimen
            surface="navy"
            accentOpacity={0.14}
            className="pointer-events-none absolute -top-20 -right-12 h-80 w-80 sm:h-96 sm:w-96"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-[#0B1528]/90 via-[#0B1528]/45 to-transparent"
          />

          {/* Architectural Copy anchored cleanly in lower-left negative space over subtle vignette */}
          <div className="gateway-arch-copy relative z-10 max-w-md space-y-4">
            <div className="h-[2px] w-11 bg-[#047857]" aria-hidden="true" />
            <h2
              className={`font-bold tracking-tight text-[#F8FAFC] ${
                isIndic
                  ? 'font-display text-2xl leading-[1.28] sm:text-3xl lg:text-[34px]'
                  : 'font-editorial text-3xl leading-[1.04] sm:text-4xl lg:text-[46px]'
              }`}
            >
              <span className="block">{t.auth.gatewayHeadlineLead}</span>
              <span className="mt-0.5 block text-[#A7F3D0] italic">
                {t.auth.gatewayHeadlineAccent}
              </span>
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-[#F8FAFC]/78 sm:text-[15px]">
              {t.auth.gatewaySub}
            </p>
          </div>
        </aside>

        {/* RIGHT PANE (54% Desktop): Porcelain White Accessible Authentication Workspace */}
        <main
          id="main-content"
          ref={formPanelRef}
          data-genesis-shell="true"
          className={`relative flex flex-1 flex-col bg-[#F8FAFC] px-5 py-8 sm:px-10 sm:py-10 lg:w-[54%] lg:overflow-y-auto lg:px-14 lg:pb-10 lg:pt-20 ${
            settled ? 'opacity-100 pointer-events-auto' : 'opacity-0'
          }`}
        >
          <motion.div
            key={location.pathname}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto my-auto w-full max-w-[440px]"
          >
            <Outlet />
          </motion.div>
        </main>
      </section>
    </div>
  )
}
