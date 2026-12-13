import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import Flip from 'gsap/Flip'
import { Compass, FileCheck2, Globe, Home, Map as MapIcon, Scale, Sparkles } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useMotionPreference, useSession } from '../../context/contextStore'
import {
  MORPH_TRACKED_IDS,
  NavMorphContext,
  isPublicNavbarRoute,
  isWorkspaceRoute,
  type MorphSnapshotItem,
  type NavMorphDirection,
  type PendingMorphSession,
} from './navMorphStore'

gsap.registerPlugin(Flip)

interface ActiveOverlayItem {
  id: string
  from: MorphSnapshotItem['rect']
  to: MorphSnapshotItem['rect']
  label: string
  isActiveTarget: boolean
}

interface ActiveOverlayRun {
  direction: NavMorphDirection
  isMobile: boolean
  items: ActiveOverlayItem[]
}

function captureDomRects(): Record<string, MorphSnapshotItem> {
  const result: Record<string, MorphSnapshotItem> = {}
  for (const id of MORPH_TRACKED_IDS) {
    const candidates = Array.from(
      document.querySelectorAll(`[data-nav-morph-id="${id}"]`),
    ) as HTMLElement[]
    for (const el of candidates) {
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) continue
      const style = window.getComputedStyle(el)
      result[id] = {
        id,
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        label: el.getAttribute('data-nav-morph-label') || el.innerText.trim().split('\n')[0] || '',
        borderRadius: style.borderRadius || '0px',
        isActive: el.getAttribute('aria-current') === 'page',
      }
      break
    }
  }
  return result
}

function renderItemIcon(id: string) {
  const cls = 'h-[17px] w-[17px] shrink-0'
  switch (id) {
    case 'nav-item-schemes':
      return <Compass className={cls} aria-hidden="true" />
    case 'nav-item-eligibility':
      return <Scale className={cls} aria-hidden="true" />
    case 'nav-item-documents':
      return <FileCheck2 className={cls} aria-hidden="true" />
    case 'nav-item-journey':
      return <MapIcon className={cls} aria-hidden="true" />
    case 'nav-item-assistant':
      return <Sparkles className={cls} aria-hidden="true" />
    case 'nav-item-home':
      return <Home className={cls} aria-hidden="true" />
    default:
      return null
  }
}

/**
 * Coordinates GSAP Flip transformations between the horizontal Public Topbar (`MainLayout`)
 * and vertical Workspace Sidebar (`WorkspaceLayout`) exclusively when crossing that boundary.
 */
export function NavigationMorphProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { prefersReducedMotion, dismissIntro } = useMotionPreference()
  const { t } = useLanguage()
  const { isAuthenticated } = useSession()

  const pendingRef = useRef<PendingMorphSession | null>(null)
  const flipCleanupRef = useRef<(() => void) | null>(null)
  const overlayContainerRef = useRef<HTMLDivElement | null>(null)
  const [overlayRun, setOverlayRun] = useState<ActiveOverlayRun | null>(null)

  const tryHandleMorphNavigation = useCallback(
    (fromPath: string, toPath: string, fullNextUrl: string): boolean => {
      const fromPublic = isPublicNavbarRoute(fromPath)
      const toWorkspace = isWorkspaceRoute(toPath)
      const fromWorkspace = isWorkspaceRoute(fromPath)
      const toPublic = isPublicNavbarRoute(toPath)

      const enteringWorkspace = fromPublic && toWorkspace
      const returningHome = fromWorkspace && toPublic

      // Do not trigger when navigating within workspace pages or non-boundary routes
      if (!enteringWorkspace && !returningHome) {
        return false
      }

      if (prefersReducedMotion) {
        if (returningHome && toPath === '/') {
          dismissIntro()
        }
        navigate(fullNextUrl)
        return true
      }

      const isMobile = typeof window !== 'undefined' ? window.innerWidth < 1024 : false
      const captured = captureDomRects()

      if (returningHome && toPath === '/') {
        // Returning from Workspace to Public Home skips cinematic intro splash so reverse morph is unobstructed
        dismissIntro()
      }

      // Abort any prior in-flight transition cleanly
      if (flipCleanupRef.current) {
        flipCleanupRef.current()
        flipCleanupRef.current = null
      }

      const direction: NavMorphDirection = enteringWorkspace ? 'to-workspace' : 'to-public'
      pendingRef.current = {
        direction,
        targetPath: toPath,
        isMobile,
        items: captured,
      }

      document.documentElement.setAttribute('data-nav-morph', 'active')
      document.documentElement.setAttribute('data-nav-morph-direction', direction)
      navigate(fullNextUrl)
      return true
    },
    [dismissIntro, navigate, prefersReducedMotion],
  )

  // Step 1: On destination layout mount, compute target rects and schedule shared Flip overlay
  useLayoutEffect(() => {
    const pending = pendingRef.current
    if (!pending) return

    const destRects = captureDomRects()
    const pairs: ActiveOverlayItem[] = []

    for (const id of MORPH_TRACKED_IDS) {
      const fromEntry = pending.items[id]
      const toEntry = destRects[id]
      if (!fromEntry || !toEntry) continue

      const destPathMatchesItem =
        (id === 'nav-item-schemes' && pending.targetPath.startsWith('/schemes')) ||
        (id === 'nav-item-eligibility' && pending.targetPath === '/eligibility') ||
        (id === 'nav-item-documents' && pending.targetPath === '/documents') ||
        (id === 'nav-item-journey' && pending.targetPath === '/journey') ||
        (id === 'nav-item-assistant' && pending.targetPath === '/assistant') ||
        (id === 'nav-item-home' && pending.targetPath === '/')

      pairs.push({
        id,
        from: fromEntry.rect,
        to: toEntry.rect,
        label: toEntry.label || fromEntry.label,
        isActiveTarget: Boolean(toEntry.isActive || destPathMatchesItem),
      })
    }

    if (pairs.length === 0) {
      pendingRef.current = null
      document.documentElement.setAttribute('data-nav-morph', 'idle')
      document.documentElement.removeAttribute('data-nav-morph-direction')
      return
    }

    pendingRef.current = null
    setOverlayRun({
      direction: pending.direction,
      isMobile: pending.isMobile,
      items: pairs,
    })
  }, [location.pathname])

  // Step 2: Execute GSAP Flip.from cleanly once overlay proxies exist in DOM
  useLayoutEffect(() => {
    if (!overlayRun) return
    const container = overlayContainerRef.current
    if (!container) return

    const toWorkspace = overlayRun.direction === 'to-workspace'
    const fromWorkspace = !toWorkspace
    const shellSelector = toWorkspace
      ? overlayRun.isMobile
        ? '[data-nav-mobile-header="workspace"]'
        : '[data-nav-shell="workspace"]'
      : '[data-nav-shell="public"]'
    const realShell = document.querySelector(shellSelector) as HTMLElement | null
    const mainEl = document.querySelector('#main-content') as HTMLElement | null

    if (realShell) {
      gsap.set(realShell, { opacity: 0 })
    }
    if (mainEl) {
      gsap.fromTo(
        mainEl,
        {
          opacity: 0,
          x: overlayRun.isMobile ? 0 : toWorkspace ? 24 : -20,
          y: overlayRun.isMobile ? 12 : 0,
        },
        {
          opacity: 1,
          x: 0,
          y: 0,
          duration: 0.56,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
      )
    }

    const proxyEls = Array.from(
      container.querySelectorAll('[data-morph-proxy]'),
    ) as HTMLElement[]

    if (proxyEls.length === 0) {
      if (realShell) gsap.set(realShell, { clearProps: 'opacity' })
      setOverlayRun(null)
      document.documentElement.setAttribute('data-nav-morph', 'idle')
      document.documentElement.removeAttribute('data-nav-morph-direction')
      return
    }

    // Explicitly restore exact FROM geometry before Flip.getState so React StrictMode double-mounts work identically
    for (const item of overlayRun.items) {
      const el = container.querySelector(
        `[data-morph-proxy="${item.id}"]`,
      ) as HTMLElement | null
      if (!el) continue
      gsap.killTweensOf(el)
      el.style.left = `${item.from.left}px`
      el.style.top = `${item.from.top}px`
      el.style.width = `${item.from.width}px`
      el.style.height = `${item.from.height}px`
      if (item.id === 'nav-surface') {
        el.style.backgroundColor = '#0B1528'
        el.style.borderRadius = '0px'
      } else if (item.id.startsWith('nav-item-')) {
        el.style.borderRadius = '8px'
        el.style.justifyContent = fromWorkspace || item.id === 'nav-item-home' ? 'center' : 'flex-start'
        el.style.paddingLeft =
          item.id === 'nav-item-home' ? '6px' : fromWorkspace && !overlayRun.isMobile ? '16px' : '10px'
        el.style.paddingRight =
          item.id === 'nav-item-home' ? '6px' : fromWorkspace && !overlayRun.isMobile ? '16px' : '10px'
        el.style.backgroundColor =
          fromWorkspace && item.isActiveTarget ? '#047857' : 'transparent'
      }
    }

    // Capture exact initial horizontal/vertical geometry state via GSAP Flip
    const flipState = Flip.getState(proxyEls, {
      props: 'backgroundColor,borderRadius,padding,opacity',
    })

    // Apply exact target positions/dimensions on the same nodes
    for (const item of overlayRun.items) {
      const el = container.querySelector(
        `[data-morph-proxy="${item.id}"]`,
      ) as HTMLElement | null
      if (!el) continue
      el.style.left = `${item.to.left}px`
      el.style.top = `${item.to.top}px`
      el.style.width = `${item.to.width}px`
      el.style.height = `${item.to.height}px`

      if (item.id === 'nav-surface') {
        el.style.borderRadius = '0px'
      } else if (item.id.startsWith('nav-item-')) {
        if (item.id === 'nav-item-home') {
          el.style.borderRadius = '6px'
          el.style.justifyContent = 'center'
          el.style.paddingLeft = '4px'
          el.style.paddingRight = '4px'
          el.style.backgroundColor = 'transparent'
        } else if (toWorkspace && !overlayRun.isMobile) {
          el.style.borderRadius = '12px'
          el.style.justifyContent = 'flex-start'
          el.style.paddingLeft = '16px'
          el.style.paddingRight = '16px'
          if (item.isActiveTarget) {
            el.style.backgroundColor = '#047857'
          }
        } else {
          el.style.borderRadius = '8px'
          el.style.justifyContent = 'center'
          el.style.paddingLeft = '10px'
          el.style.paddingRight = '10px'
          el.style.backgroundColor = 'transparent'
        }
      }
    }

    const iconsToReveal = Array.from(
      container.querySelectorAll('[data-morph-icon="true"]'),
    ) as HTMLElement[]
    if (iconsToReveal.length > 0) {
      gsap.fromTo(
        iconsToReveal,
        { opacity: toWorkspace ? 0 : 1, scale: toWorkspace ? 0.72 : 1 },
        {
          opacity: toWorkspace ? 1 : 0,
          scale: toWorkspace ? 1 : 0.72,
          duration: 0.42,
          delay: toWorkspace ? 0.14 : 0,
          ease: 'power2.out',
        },
      )
    }

    let cleaned = false
    const finalize = () => {
      if (cleaned) return
      cleaned = true
      if (realShell) {
        gsap.set(realShell, { clearProps: 'opacity' })
      }
      setOverlayRun(null)
      document.documentElement.setAttribute('data-nav-morph', 'idle')
      document.documentElement.removeAttribute('data-nav-morph-direction')
      flipCleanupRef.current = null
    }

    // Smooth cross-reveal of full real sidebar/navbar right as items land (500-680ms total range)
    const shellRevealTween = realShell
      ? gsap.to(realShell, {
          opacity: 1,
          duration: 0.14,
          delay: 0.34,
          ease: 'power2.out',
        })
      : null

    const flipAnim = Flip.from(flipState, {
      targets: proxyEls,
      duration: overlayRun.isMobile ? 0.44 : 0.44,
      stagger: overlayRun.isMobile ? 0 : 0.008,
      ease: 'power3.inOut',
      scale: false,
      absolute: true,
      nested: true,
      prune: true,
      onComplete: finalize,
    })

    flipCleanupRef.current = () => {
      flipAnim.kill()
      shellRevealTween?.kill()
      gsap.killTweensOf(proxyEls)
      if (realShell) gsap.set(realShell, { clearProps: 'opacity' })
      finalize()
    }

    return () => {
      if (!cleaned) {
        flipAnim.kill()
        shellRevealTween?.kill()
        if (realShell) gsap.set(realShell, { clearProps: 'opacity' })
      }
    }
  }, [overlayRun])

  useEffect(() => {
    return () => {
      flipCleanupRef.current?.()
    }
  }, [])

  const isMorphing = Boolean(overlayRun)
  const contextValue = useMemo(
    () => ({
      tryHandleMorphNavigation,
      isMorphing,
    }),
    [tryHandleMorphNavigation, isMorphing],
  )

  const overlay = overlayRun ? (
    <div
      ref={overlayContainerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9992] overflow-hidden"
    >
      {overlayRun.items.map((item) => {
        const isSurface = item.id === 'nav-surface'
        const isBrand = item.id === 'nav-brand'
        const isNavLink = item.id.startsWith('nav-item-')
        const isLang = item.id === 'nav-lang'
        const isCta = item.id === 'nav-cta'
        const fromWorkspace = overlayRun.direction === 'to-public'

        return (
          <div
            key={item.id}
            data-morph-proxy={item.id}
            style={{
              position: 'fixed',
              left: item.from.left,
              top: item.from.top,
              width: item.from.width,
              height: item.from.height,
              zIndex: isSurface ? 1 : 2,
              backgroundColor: isSurface
                ? '#0B1528'
                : isNavLink && fromWorkspace && item.isActiveTarget
                  ? '#047857'
                  : isCta && !isAuthenticated
                    ? '#047857'
                    : 'transparent',
              borderRadius: isNavLink ? (fromWorkspace ? '12px' : '8px') : isCta ? '10px' : '0px',
            }}
            className={`flex items-center whitespace-nowrap text-[#F8FAFC] ${
              isBrand ? 'overflow-visible' : 'overflow-hidden'
            } ${
              isSurface
                ? 'border-b border-r border-[#F8FAFC]/12 shadow-xl'
                : isBrand
                  ? 'gap-2.5 px-1'
                  : isNavLink
                    ? `gap-3 font-medium ${item.id === 'nav-item-home' && !fromWorkspace ? 'text-xs' : 'text-sm'} ${fromWorkspace && !overlayRun.isMobile ? 'justify-start px-4' : 'justify-center px-2.5'}`
                    : isLang
                      ? 'justify-center gap-1.5 rounded-lg border border-[#F8FAFC]/20 bg-[#0B1528] px-2.5 text-xs font-medium'
                      : isCta
                        ? 'justify-center gap-1.5 px-3.5 text-xs font-semibold'
                        : ''
            }`}
          >
            {isBrand && (
              <>
                <IrisLogo size={32} surface="navy" className="shrink-0" />
                <span className="font-display text-[15px] font-bold tracking-[0.06em] text-[#F8FAFC]">
                  {t.brandName}
                </span>
              </>
            )}

            {isNavLink && (
              <>
                {item.id !== 'nav-item-home' && (
                  <span
                    data-morph-icon="true"
                    style={{ opacity: fromWorkspace ? 1 : 0 }}
                    className={overlayRun.isMobile ? 'hidden' : 'inline-flex shrink-0'}
                  >
                    {renderItemIcon(item.id)}
                  </span>
                )}
                <span className="truncate">{item.label}</span>
              </>
            )}

            {isLang && (
              <>
                <Globe className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                <span className="truncate">{item.label || 'EN'}</span>
              </>
            )}

            {isCta && <span className="truncate">{item.label || t.nav.login}</span>}
          </div>
        )
      })}
    </div>
  ) : null

  return (
    <NavMorphContext.Provider value={contextValue}>
      {children}
      {overlay ? createPortal(overlay, document.body) : null}
    </NavMorphContext.Provider>
  )
}
