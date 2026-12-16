/**
 * Prefetches lazy route chunks on hover or browser idle so workspace transitions
 * execute instantaneously without blocking GSAP layout animations.
 */
let prefetched = false

export function prefetchRouteChunk(pathname: string) {
  switch (pathname) {
    case '/schemes':
      void import('../pages/SchemesPage')
      break
    case '/eligibility':
      void import('../pages/EligibilityPage')
      break
    case '/documents':
      void import('../pages/DocumentsPage')
      break
    case '/assistant':
      void import('../pages/AssistantPage')
      break
    case '/journey':
      void import('../pages/JourneyPage')
      break
    case '/dashboard':
      void import('../pages/DashboardPage')
      break
    case '/compare':
      void import('../pages/ComparePage')
      break
    case '/settings':
      void import('../pages/SettingsPage')
      break
    case '/login':
      void import('../pages/LoginPage')
      void import('../components/auth/IrisGenesisAuthShell')
      break
    case '/register':
      void import('../pages/RegisterPage')
      void import('../components/auth/IrisGenesisAuthShell')
      break
    default:
      break
  }
}

export function prefetchAllWorkspaceChunksOnce() {
  if (prefetched || typeof window === 'undefined') return
  prefetched = true
  const run = () => {
    void import('../pages/SchemesPage')
    void import('../pages/EligibilityPage')
    void import('../pages/DocumentsPage')
    void import('../pages/AssistantPage')
    void import('../pages/JourneyPage')
  }
  const win = window as Window & { requestIdleCallback?: (cb: () => void) => number }
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(run)
  } else {
    window.setTimeout(run, 650)
  }
}
