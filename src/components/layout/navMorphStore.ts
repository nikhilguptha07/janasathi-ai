import { createContext, useContext } from 'react'

export type NavMorphDirection = 'to-workspace' | 'to-public'

export interface MorphSnapshotItem {
  id: string
  rect: { left: number; top: number; width: number; height: number }
  label: string
  borderRadius: string
  isActive?: boolean
}

export interface PendingMorphSession {
  direction: NavMorphDirection
  targetPath: string
  isMobile: boolean
  items: Record<string, MorphSnapshotItem>
}

export interface NavMorphContextValue {
  tryHandleMorphNavigation: (fromPath: string, toPath: string, fullNextUrl: string) => boolean
  isMorphing: boolean
}

const WORKSPACE_PREFIXES = [
  '/dashboard',
  '/schemes',
  '/eligibility',
  '/documents',
  '/journey',
  '/assistant',
  '/settings',
] as const

export function isWorkspaceRoute(pathname: string): boolean {
  return WORKSPACE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

export function isPublicNavbarRoute(pathname: string): boolean {
  if (isWorkspaceRoute(pathname)) return false
  // Auth Gateway & Verification routes render outside Navbar-to-Sidebar morph
  if (
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/verify-otp' ||
    pathname === '/auth/callback'
  ) {
    return false
  }
  return true
}

export const MORPH_TRACKED_IDS = [
  'nav-surface',
  'nav-brand',
  'nav-item-home',
  'nav-item-schemes',
  'nav-item-eligibility',
  'nav-item-documents',
  'nav-item-journey',
  'nav-item-assistant',
  'nav-lang',
  'nav-cta',
] as const

export type MorphTrackedId = (typeof MORPH_TRACKED_IDS)[number]

export const NavMorphContext = createContext<NavMorphContextValue | null>(null)

export function useNavMorph(): NavMorphContextValue | null {
  return useContext(NavMorphContext)
}
