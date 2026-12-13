/**
 * Project Monolith Centralized Design Tokens
 * Strict 60:30:10 brand architecture:
 * - 60% Porcelain White (#F8FAFC) — clarity & structured reading surfaces
 * - 30% Royal Midnight Navy (#0B1528) — institutional authority, sidebar & contrast
 * - 10% Rich Emerald (#047857) — opportunity, active states & verified progress
 */

export const MONOLITH_COLORS = {
  porcelain: '#F8FAFC',
  navy: '#0B1528',
  emerald: '#047857',
  emeraldHover: '#065F46',
  emeraldSoft: 'rgba(4, 120, 87, 0.08)',
  navyMuted: 'rgba(11, 21, 40, 0.72)',
  navySubtle: 'rgba(11, 21, 40, 0.48)',
  borderLight: 'rgba(11, 21, 40, 0.11)',
  borderDark: 'rgba(248, 250, 252, 0.14)',
  // Restrained accessible semantic text/border pairs (never decorative; paired with icons)
  semanticErrorText: '#991B1B',
  semanticErrorBg: 'rgba(185, 28, 28, 0.06)',
  semanticErrorBorder: 'rgba(185, 28, 28, 0.28)',
  semanticWarningText: '#92400E',
  semanticWarningBg: 'rgba(180, 83, 9, 0.06)',
  semanticWarningBorder: 'rgba(180, 83, 9, 0.26)',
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
  sectionLg: 96,
} as const

export const MONOLITH_MOTION = {
  hoverMs: 160,
  controlMs: 190,
  swapMs: 220,
  morphMs: 440,
  editorialSec: 0.65,
  easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
  gsapEaseOut: 'power3.out',
  gsapEaseInOut: 'power3.inOut',
} as const
