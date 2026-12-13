import { useEffect, useState, type ReactNode } from 'react'
import { MotionContext } from './contextStore'

const INTRO_REPLAY_KEY = 'janasathi_monolith_intro_requested'
const MOTION_PREF_KEY = 'janasathi_motion_pref'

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

  // Prioritize the product-led hero by default; play intro overlay only when explicitly replayed
  const [introDismissed, setIntroDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true
    return window.sessionStorage.getItem(INTRO_REPLAY_KEY) !== 'true'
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
    window.sessionStorage.removeItem(INTRO_REPLAY_KEY)
    setIntroDismissed(true)
  }

  const replayIntro = () => {
    window.sessionStorage.setItem(INTRO_REPLAY_KEY, 'true')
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
