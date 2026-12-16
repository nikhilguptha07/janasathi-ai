const AUTH_ROUTE_PATHS = new Set(['/login', '/register', '/verify-otp', '/auth/callback'])

/**
 * Resolve a safe internal post-authentication redirect destination.
 * Defaults to `/dashboard`, never allows external open redirects, and never loops back to auth pages.
 */
export function resolveSafePostAuthTarget(candidate?: string | null): string {
  if (!candidate || typeof candidate !== 'string') {
    return '/dashboard'
  }
  const trimmed = candidate.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/dashboard'
  }
  const basePath = trimmed.split('?')[0]?.split('#')[0] ?? ''
  if (AUTH_ROUTE_PATHS.has(basePath)) {
    return '/dashboard'
  }
  return trimmed
}
