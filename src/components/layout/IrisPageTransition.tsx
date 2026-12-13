import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { IrisLogo } from '../brand/IrisLogo'
import { useMotionPreference } from '../../context/contextStore'
import { isWorkspaceRoute, useNavMorph } from './navMorphStore'

type TransitionPhase = 'idle' | 'closing' | 'opening'

const SHUTTER_PETALS = [0, 60, 120, 180, 240, 300] as const

/**
 * Global six-petal Iris shutter transition orchestrating smooth ~430ms route transitions
 * across all internal React Router links without layout shifts or white flashes.
 */
export function IrisTransitionProvider({ children }: { children: ReactNode }) {
  const { prefersReducedMotion } = useMotionPreference()
  const navMorph = useNavMorph()
  const navigate = useNavigate()
  const location = useLocation()

  const [phase, setPhase] = useState<TransitionPhase>('idle')
  const phaseRef = useRef<TransitionPhase>('idle')
  const timersRef = useRef<number[]>([])
  const locationRef = useRef(location)
  const navigateRef = useRef(navigate)
  const navMorphRef = useRef(navMorph)

  useEffect(() => {
    locationRef.current = location
  }, [location])

  useEffect(() => {
    navigateRef.current = navigate
  }, [navigate])

  useEffect(() => {
    navMorphRef.current = navMorph
  }, [navMorph])

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    const clearAllTimers = () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id)
      }
      timersRef.current = []
    }

    const handleCaptureClick = (event: MouseEvent) => {
      if (prefersReducedMotion) return
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const rawTarget = event.target
      if (!(rawTarget instanceof Element)) return

      const anchor = rawTarget.closest('a[href]')
      if (!(anchor instanceof HTMLAnchorElement)) return
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return

      const rawHref = anchor.getAttribute('href')
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return
      }

      let parsed: URL
      try {
        parsed = new URL(anchor.href, window.location.origin)
      } catch {
        return
      }

      if (parsed.origin !== window.location.origin) return

      const nextPath = `${parsed.pathname}${parsed.search}${parsed.hash}`
      const current = locationRef.current
      if (parsed.pathname === current.pathname && parsed.search === current.search) {
        return
      }

      // Preserve continuous Iris Genesis sculpture when switching directly between Login and Registration
      const isDirectAuthSwitch =
        (current.pathname === '/login' || current.pathname === '/register') &&
        (parsed.pathname === '/login' || parsed.pathname === '/register')
      if (isDirectAuthSwitch) {
        event.preventDefault()
        event.stopPropagation()
        navigateRef.current(nextPath, { state: { skipIrisGenesis: true } })
        return
      }

      // Seamlessly morph horizontal Navbar <-> vertical Workspace Sidebar across layout boundary
      if (navMorphRef.current?.tryHandleMorphNavigation(current.pathname, parsed.pathname, nextPath)) {
        event.preventDefault()
        event.stopPropagation()
        return
      }

      // Routine workspace navigation swaps cleanly via content crossfade instead of blocking full-screen shutter
      if (isWorkspaceRoute(current.pathname) && isWorkspaceRoute(parsed.pathname)) {
        event.preventDefault()
        event.stopPropagation()
        navigateRef.current(nextPath)
        return
      }

      // Block duplicate navigation triggers cleanly while shutter is active
      if (phaseRef.current !== 'idle') {
        event.preventDefault()
        event.stopPropagation()
        return
      }

      event.preventDefault()
      event.stopPropagation()

      clearAllTimers()
      phaseRef.current = 'closing'
      setPhase('closing')

      // Switch route at peak viewport coverage (~190ms), then fan petals open cleanly
      const navTimer = window.setTimeout(() => {
        navigateRef.current(nextPath)
        const openTimer = window.setTimeout(() => {
          phaseRef.current = 'opening'
          setPhase('opening')
          const doneTimer = window.setTimeout(() => {
            phaseRef.current = 'idle'
            setPhase('idle')
          }, 220)
          timersRef.current.push(doneTimer)
        }, 36)
        timersRef.current.push(openTimer)
      }, 190)
      timersRef.current.push(navTimer)
    }

    window.addEventListener('click', handleCaptureClick, { capture: true })
    return () => {
      window.removeEventListener('click', handleCaptureClick, { capture: true })
      clearAllTimers()
    }
  }, [prefersReducedMotion])

  const isClosed = phase === 'closing'
  const isVisible = phase !== 'idle'

  const overlay = (
    <div
      aria-hidden="true"
      data-iris-phase={phase}
      className={`fixed inset-0 z-[9995] flex items-center justify-center overflow-hidden ${
        isVisible
          ? isClosed
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-100'
          : 'pointer-events-none opacity-0'
      }`}
    >
      {/* Anti-flash Deep Midnight Navy Underlay */}
      <div
        className="absolute inset-0 bg-[#0B1528] transition-opacity"
        style={{
          opacity: isClosed ? 0.94 : 0,
          transitionDuration: isClosed ? '170ms' : '210ms',
          transitionTimingFunction: 'cubic-bezier(0.65, 0, 0.35, 1)',
        }}
      />

      {/* Six Concentric Emerald & Midnight Navy Iris Shutter Petals Centered Precisely */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="relative h-[165vmax] w-[165vmax] shrink-0">
          {SHUTTER_PETALS.map((angle, idx) => (
            <div
              key={angle}
              className="absolute left-1/2 top-1/2 h-[92vmax] w-[78vmax] origin-bottom transition-transform"
              style={{
                marginLeft: '-39vmax',
                marginTop: '-92vmax',
                transform: isClosed
                  ? `rotate(${angle}deg) translate3d(0, 2vmax, 0) scale(1)`
                  : `rotate(${angle + (idx % 2 === 0 ? 16 : -16)}deg) translate3d(0, -78vmax, 0) scale(0.74)`,
                transitionDuration: isClosed ? '185ms' : '220ms',
                transitionTimingFunction: isClosed
                  ? 'cubic-bezier(0.55, 0.05, 0.35, 1)'
                  : 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <svg viewBox="0 0 200 260" className="h-full w-full" preserveAspectRatio="none">
                <path
                  d="M100 260 C22 190 4 95 100 0 C196 95 178 190 100 260 Z"
                  fill={idx % 2 === 0 ? '#047857' : '#0B1528'}
                  stroke={idx % 2 === 0 ? 'rgba(248, 250, 252, 0.22)' : 'rgba(4, 120, 87, 0.45)'}
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          ))}
        </div>
      </div>

      {/* Central Iris Brand Seal Dead-Center at Shutter Apex */}
      <div
        className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-all"
        style={{
          opacity: isClosed ? 1 : 0,
          transform: isClosed ? 'scale(1)' : 'scale(0.68)',
          transitionDuration: isClosed ? '160ms' : '150ms',
        }}
      >
        <div className="rounded-full bg-[#0B1528] p-4 shadow-[0_0_48px_rgba(4,120,87,0.55)] ring-1 ring-[#F8FAFC]/25">
          <IrisLogo size={42} surface="navy" />
        </div>
      </div>
    </div>
  )

  return (
    <>
      {children}
      {!prefersReducedMotion && typeof document !== 'undefined'
        ? createPortal(overlay, document.body)
        : null}
    </>
  )
}
