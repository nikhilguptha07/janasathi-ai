import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface MotionContextValue {
  prefersReducedMotion: boolean
  userMotionOverride: 'system' | 'reduced' | 'full'
  setUserMotionOverride: (mode: 'system' | 'reduced' | 'full') => void
  shouldShowIntro: boolean
  introDismissed: boolean
  dismissIntro: () => void
  replayIntro: () => void
}

const INTRO_SESSION_KEY = 'janasathi_intro_seen_v1'
const MOTION_PREF_KEY = 'janasathi_motion_pref'

const MotionContext = createContext<MotionContextValue | null>(null)

export function MotionProvider({ children }: { children: ReactNode }) {
  const [systemReduced, setSystemReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const [userMotionOverride, setUserMotionOverrideState] = useState<'system' | 'reduced' | 'full'>(() => {
    if (typeof window === 'undefined') return 'system'
    const stored = window.localStorage.getItem(MOTION_PREF_KEY)
    if (stored === 'reduced' || stored === 'full' || stored === 'system') return stored
    return 'system'
  })

  const [introDismissed, setIntroDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === 'true'
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event: MediaQueryListEvent) => {
      setSystemReduced(event.matches)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const prefersReducedMotion =
    userMotionOverride === 'reduced'
      ? true
      : userMotionOverride === 'full'
        ? false
        : systemReduced

  const setUserMotionOverride = (mode: 'system' | 'reduced' | 'full') => {
    setUserMotionOverrideState(mode)
    window.localStorage.setItem(MOTION_PREF_KEY, mode)
  }

  const dismissIntro = () => {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, 'true')
    setIntroDismissed(true)
  }

  const replayIntro = () => {
    window.sessionStorage.removeItem(INTRO_SESSION_KEY)
    setIntroDismissed(false)
  }

  const shouldShowIntro = !introDismissed && !prefersReducedMotion

  return (
    <MotionContext.Provider
      value={{
        prefersReducedMotion,
        userMotionOverride,
        setUserMotionOverride,
        shouldShowIntro,
        introDismissed,
        dismissIntro,
        replayIntro,
      }}
    >
      {children}
    </MotionContext.Provider>
  )
}

export function useMotionPreference(): MotionContextValue {
  const ctx = useContext(MotionContext)
  if (!ctx) {
    throw new Error('useMotionPreference must be used within a MotionProvider')
  }
  return ctx
}
