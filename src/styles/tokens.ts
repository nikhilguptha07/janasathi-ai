/**
 * JANASATHI AI v2 — Centralized Design Tokens (Project Monolith 2.0)
 * Strict 60:30:10 color architecture:
 * - 60% Porcelain White (#F8FAFC): primary reading & form surfaces
 * - 30% Royal Midnight Navy (#0B1528): institutional authority, navigation & emphasis
 * - 10% Rich Emerald (#047857): primary actions, active states & verified progress
 */

export const MONOLITH_COLORS = {
  porcelain: '#F8FAFC',
  navy: '#0B1528',
  navyElevated: '#11203A',
  navyDeep: '#070E1B',
  emerald: '#047857',
  emeraldHover: '#065F46',
  emeraldBright: '#10B981',
  emeraldTint: '#D1FAE5',
  emeraldSoft: 'rgba(4, 120, 87, 0.08)',
  navyMuted: 'rgba(11, 21, 40, 0.72)',
  navySubtle: 'rgba(11, 21, 40, 0.52)',
  borderLight: 'rgba(11, 21, 40, 0.11)',
  borderStrong: 'rgba(11, 21, 40, 0.22)',
  borderDark: 'rgba(248, 250, 252, 0.14)',
  // Restrained accessible semantic status pairs (always paired with explicit icon & label)
  semanticErrorText: '#991B1B',
  semanticErrorBg: 'rgba(185, 28, 28, 0.06)',
  semanticErrorBorder: 'rgba(185, 28, 28, 0.28)',
  semanticWarningText: '#92400E',
  semanticWarningBg: 'rgba(180, 83, 9, 0.06)',
  semanticWarningBorder: 'rgba(180, 83, 9, 0.28)',
} as const

export const MONOLITH_TYPOGRAPHY = {
  heroDesktopClamp: 'clamp(2.5rem, 4.9vw, 4.85rem)',
  pageHeadingClamp: 'clamp(1.85rem, 3vw, 2.75rem)',
  sectionHeadingClamp: 'clamp(1.375rem, 2.3vw, 1.875rem)',
} as const

export const MONOLITH_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  sectionSm: 48,
  sectionMd: 64,
  sectionLg: 88,
} as const

export const MONOLITH_MOTION = {
  hoverMs: 160,
  pressMs: 120,
  revealMs: 240,
  pageTransitionMs: 260,
  graphConnectorMs: 420,
  progressMs: 520,
  easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
  gsapEaseOut: 'power3.out',
  gsapEaseInOut: 'power3.inOut',
} as const
