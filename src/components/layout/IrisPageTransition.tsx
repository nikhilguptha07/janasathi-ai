import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useNavMorph } from './navMorphStore'

/**
 * Coordinates clean route transitions across public and workspace boundaries without
 * inserting blocking full-screen shutters on routine navigation.
 */
export function IrisTransitionProvider({ children }: { children: ReactNode }) {
  const navMorph = useNavMorph()
  const navigate = useNavigate()
  const location = useLocation()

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
    const handleCaptureClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const target = event.target as HTMLElement | null
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null
      if (!anchor) return

      const rawHref = anchor.getAttribute('href')
      if (
        !rawHref ||
        rawHref.startsWith('#') ||
        rawHref.startsWith('mailto:') ||
        rawHref.startsWith('tel:') ||
        anchor.target === '_blank' ||
        anchor.hasAttribute('download')
      ) {
        return
      }

      let parsed: URL
      try {
        parsed = new URL(anchor.href, window.location.origin)
      } catch {
        return
      }

      if (parsed.origin !== window.location.origin) {
        return
      }

      const nextPath = `${parsed.pathname}${parsed.search}${parsed.hash}`
      const current = locationRef.current
      if (parsed.pathname === current.pathname && parsed.search === current.search) {
        return
      }

      // Preserve settled architectural layout when switching directly between Login and Registration
      const isDirectAuthSwitch =
        (current.pathname === '/login' || current.pathname === '/register') &&
        (parsed.pathname === '/login' || parsed.pathname === '/register')
      if (isDirectAuthSwitch) {
        event.preventDefault()
        event.stopPropagation()
        navigateRef.current(nextPath, { state: { skipIrisGenesis: true } })
        return
      }

      // Smoothly morph Porcelain Topbar <-> Navy Sidebar across public/workspace boundary
      if (navMorphRef.current?.tryHandleMorphNavigation(current.pathname, parsed.pathname, nextPath)) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    window.addEventListener('click', handleCaptureClick, { capture: true })
    return () => {
      window.removeEventListener('click', handleCaptureClick, { capture: true })
    }
  }, [])

  return (
    <div data-iris-phase="idle" className="min-h-screen w-full">
      {children}
    </div>
  )
}
