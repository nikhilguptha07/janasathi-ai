import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { Globe } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import type { SupportedLanguage } from '../../types'
import {
  IrisGenesisStage,
  type IrisGenesisPanelTargets,
  type IrisGenesisStageHandle,
} from './IrisGenesisStage'

const AUTH_LANGUAGE_TABS: readonly { code: SupportedLanguage; short: string; name: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'te', short: 'తె', name: 'తెలుగు' },
  { code: 'hi', short: 'हि', name: 'हिन्दी' },
]

/**
 * Shared route layout for `/login` and `/register`.
 * Keeps the 3D WebGL Iris Genesis emblem mounted seamlessly across direct Login <-> Register
 * navigation so switching between authentication forms triggers a quick panel transition
 * without replaying the 3-second genesis sequence.
 */
export function IrisGenesisRouteLayout() {
  const { language, setLanguage, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const location = useLocation()

  const stageRef = useRef<IrisGenesisStageHandle | null>(null)
  const sectionRef = useRef<HTMLElement | null>(null)
  const shellRef = useRef<HTMLDivElement | null>(null)
  const brandRef = useRef<HTMLDivElement | null>(null)
  const ghostLayerRef = useRef<HTMLDivElement | null>(null)
  const leftCaptionRef = useRef<HTMLDivElement | null>(null)

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  )
  const [initialSkip] = useState<boolean>(() => prefersReducedMotion)
  const [settled, setSettled] = useState<boolean>(() => prefersReducedMotion)

  const handleSettledChange = useCallback((nextSettled: boolean) => {
    setSettled(nextSettled)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(max-width: 1023px)')
    const onChange = () => setIsMobile(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (settled) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stageRef.current?.skipToSettled()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [settled])

  const panelTargets = useMemo<IrisGenesisPanelTargets>(
    () => ({
      sectionRef,
      shellRef,
      brandRef,
      ghostLayerRef,
      leftCaptionRef,
    }),
    [],
  )

  const isRegister = location.pathname === '/register'
  const effectiveSkip = prefersReducedMotion || initialSkip

  return (
    <section
      ref={sectionRef}
      aria-label={isRegister ? t.auth.registerHeading : t.auth.loginHeading}
      data-genesis-state={settled ? 'settled' : 'animating'}
      className="relative flex min-h-[calc(100vh-4.25rem)] w-full flex-col overflow-x-clip bg-[#0B1528] text-[#F8FAFC] lg:block"
    >
      {/* Top-Right Accessible Skip Control strictly during the <=3s Genesis Sequence */}
      {!settled && (
        <div className="pointer-events-none fixed right-4 top-20 z-30 flex justify-end sm:right-8 lg:top-24">
          <button
            type="button"
            onClick={() => stageRef.current?.skipToSettled()}
            className="pointer-events-auto inline-flex min-h-[36px] items-center gap-2 rounded-full border border-[#F8FAFC]/30 bg-[#0B1528]/90 px-4 py-1.5 text-xs font-semibold text-[#F8FAFC] shadow-lg backdrop-blur-sm transition-colors hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
          >
            <span>{t.auth.skipAnimation}</span>
          </button>
        </div>
      )}

      {/* Full-Viewport Desktop / Top Crown Mobile 3D WebGL Iris Genesis Canvas */}
      <div className="relative h-[236px] w-full shrink-0 lg:pointer-events-none lg:absolute lg:inset-0 lg:h-full">
        <IrisGenesisStage
          ref={stageRef}
          skipImmediately={effectiveSkip}
          isMobile={isMobile}
          prefersReducedMotion={prefersReducedMotion}
          panelTargets={panelTargets}
          onSettledChange={handleSettledChange}
        />
      </div>

      {/* Connected Foreground Composition (Left 48% Sculptural Brand / Right 52% Porcelain Card) */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-between px-4 pb-10 pt-2 sm:px-8 lg:min-h-[calc(100vh-4.25rem)] lg:flex-row lg:items-center lg:gap-8 lg:px-10 lg:py-8">
        {/* Desktop Left 48%: Open Sculpture Theatre + Restrained Lower Brand Caption */}
        <div className="hidden lg:flex lg:min-h-[540px] lg:w-[48%] lg:flex-col lg:justify-end lg:pr-6">
          <div
            ref={leftCaptionRef}
            className={`max-w-md space-y-2 border-l-2 border-[#047857] pl-4 ${
              effectiveSkip || settled ? '' : 'opacity-0'
            }`}
          >
            <p className="font-editorial text-2xl font-bold tracking-tight text-[#F8FAFC]">
              {t.auth.sculptureTagline}
            </p>
            <p className="text-sm leading-relaxed text-[#F8FAFC]/75">
              {t.auth.sculptureSub}
            </p>
          </div>
        </div>

        {/* Desktop Right 52% / Mobile Vertical Continuation: Floating Porcelain Authentication Card */}
        <div className="relative flex w-full items-center justify-center lg:w-[52%] lg:justify-center">
          <div className="relative w-full max-w-[512px]">
            {/* Stage 4 Translucent Optical Construction Silhouette Frame */}
            <div
              ref={ghostLayerRef}
              aria-hidden="true"
              style={{ transformOrigin: isMobile ? 'top center' : 'left center' }}
              className="pointer-events-none absolute -inset-1 rounded-[26px] border border-[#047857]/60 bg-[#047857]/[0.08] opacity-0 shadow-[0_0_48px_rgba(4,120,87,0.2)]"
            />

            {/* Stage 5 Floating Porcelain Panel */}
            <div
              ref={shellRef}
              data-genesis-shell="true"
              style={{ transformOrigin: isMobile ? 'top center' : 'left center' }}
              className={`relative overflow-hidden rounded-3xl border border-[#F8FAFC]/85 bg-[#F8FAFC] text-[#0B1528] shadow-[0_28px_72px_-18px_rgba(0,0,0,0.6),0_12px_36px_-10px_rgba(4,120,87,0.24)] ${
                effectiveSkip || settled ? '' : 'pointer-events-none opacity-0'
              }`}
            >
              {/* Soft Dimensional Top Emerald Ribbon Accent */}
              <div className="h-1 w-full bg-[#047857]" aria-hidden="true" />

              <div className="p-6 sm:p-8">
                {/* Step 3: JANASATHI AI Brand Header + Inline Language Selector */}
                <div
                  ref={brandRef}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B1528]/10 pb-4"
                >
                  <div className="flex items-center gap-2.5">
                    <IrisLogo size={28} surface="porcelain" className="shrink-0" />
                    <span className="font-display text-sm font-bold tracking-[0.07em] text-[#0B1528]">
                      {t.brandName}
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Language"
                    className="inline-flex items-center gap-0.5 rounded-xl border border-[#0B1528]/15 bg-[#0B1528]/[0.03] p-0.5"
                  >
                    <Globe
                      className="mx-1.5 h-3.5 w-3.5 text-[#047857]"
                      aria-hidden="true"
                    />
                    {AUTH_LANGUAGE_TABS.map((tab) => {
                      const active = language === tab.code
                      return (
                        <button
                          key={tab.code}
                          type="button"
                          onClick={() => setLanguage(tab.code)}
                          aria-label={tab.name}
                          aria-pressed={active}
                          className={`min-h-[28px] rounded-lg px-2 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#047857] text-[#F8FAFC]'
                              : 'text-[#0B1528]/75 hover:text-[#0B1528]'
                          }`}
                        >
                          {tab.short}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Coordinated Route Content Swap (Zero 3s Replay on Login <-> Register Switch) */}
                <motion.div
                  key={location.pathname}
                  initial={
                    settled && !prefersReducedMotion
                      ? { opacity: 0, y: 8 }
                      : false
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                >
                  <Outlet />
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
