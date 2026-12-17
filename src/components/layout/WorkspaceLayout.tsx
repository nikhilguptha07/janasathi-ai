import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Columns3,
  Compass,
  ExternalLink,
  FileCheck2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  Scale,
  Settings,
  Sparkles,
  X,
} from 'lucide-react'
import { EngravedIrisSpecimen } from '../brand/EngravedIrisArtwork'
import { IrisLogo } from '../brand/IrisLogo'
import { CompareDock } from '../schemes/CompareDock'
import { useLanguage, useMotionPreference, useSession } from '../../context/contextStore'
import { useDrawerAccessibility } from '../../hooks/useDrawerAccessibility'
import { prefetchRouteChunk } from '../../utils/routePrefetch'
import type { SupportedLanguage } from '../../types'

const LANGUAGE_TABS: readonly { code: SupportedLanguage; short: string; label: string }[] = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'te', short: 'తె', label: 'తెలుగు' },
  { code: 'hi', short: 'हि', label: 'हिन्दी' },
]

export function WorkspaceLayout() {
  const { language, setLanguage, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const { isAuthenticated, citizenName, citizenEmail, comparedSchemeSlugs, signOut } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const drawerRef = useRef<HTMLElement | null>(null)
  const drawerTriggerRef = useRef<HTMLButtonElement | null>(null)

  const isDedicatedChatRoute = location.pathname === '/assistant'

  const navGroups = [
    {
      heading: 'Overview & Discovery',
      items: [
        { to: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard, morphId: undefined, badge: undefined as string | undefined },
        { to: '/schemes', label: t.nav.schemes, icon: Compass, morphId: 'nav-item-schemes', badge: undefined as string | undefined },
        {
          to: '/compare',
          label: t.nav.compare,
          icon: Columns3,
          morphId: undefined,
          badge: comparedSchemeSlugs.length > 0 ? `${comparedSchemeSlugs.length}/3` : undefined,
        },
      ],
    },
    {
      heading: 'Eligibility & Preparation',
      items: [
        { to: '/eligibility', label: t.nav.eligibility, icon: Scale, morphId: 'nav-item-eligibility', badge: undefined as string | undefined },
        { to: '/documents', label: t.nav.documents, icon: FileCheck2, morphId: 'nav-item-documents', badge: undefined as string | undefined },
        { to: '/assistant', label: t.nav.assistant, icon: Sparkles, morphId: 'nav-item-assistant', badge: undefined as string | undefined },
        { to: '/journey', label: t.nav.journey, icon: MapIcon, morphId: 'nav-item-journey', badge: undefined as string | undefined },
      ],
    },
  ]

  useEffect(() => {
    setMobileDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  const closeDrawer = useCallback(() => setMobileDrawerOpen(false), [])
  useDrawerAccessibility({
    isOpen: mobileDrawerOpen,
    containerRef: drawerRef,
    triggerRef: drawerTriggerRef,
    onClose: closeDrawer,
  })

  const handleSignOut = async () => {
    setMobileDrawerOpen(false)
    await signOut()
    navigate('/login')
  }

  const citizenLabel = isAuthenticated
    ? citizenName || citizenEmail?.split('@')[0] || 'Citizen Account'
    : t.workspace.guestTitle

  const initials =
    citizenLabel
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'C'

  const renderSidebarContent = (showCloseBtn = false) => (
    <div className="relative flex h-full flex-col justify-between overflow-hidden">
      {/* Subtle bottom botanical engraved Iris watermark (non-interfering) */}
      <EngravedIrisSpecimen
        surface="navy"
        accentOpacity={0.14}
        className="absolute -bottom-16 -right-12 h-56 w-56"
      />

      {/* Top: Brand & Grouped Workspace Navigation */}
      <div className="relative z-10 space-y-5 p-5">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" data-nav-morph-id="nav-brand" className="group flex items-center gap-2.5 text-[#F8FAFC]">
            <IrisLogo size={30} surface="navy" className="shrink-0" />
            <span className="font-display text-[15px] font-bold tracking-[0.06em] text-[#F8FAFC]">
              {t.brandName}
            </span>
          </Link>
          {showCloseBtn && (
            <button
              type="button"
              onClick={closeDrawer}
              aria-label={t.workspace.closeMenuAria}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#F8FAFC]/20 text-[#F8FAFC] hover:border-[#047857] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav aria-label="Workspace Navigation" className="space-y-5">
          {navGroups.map((group) => (
            <div key={group.heading} className="space-y-1.5">
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F8FAFC]/45">
                {group.heading}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onMouseEnter={() => prefetchRouteChunk(item.to)}
                        data-nav-morph-id={item.morphId}
                        data-nav-morph-label={item.label}
                        className={({ isActive }) =>
                          `relative flex min-h-[40px] items-center gap-3 overflow-hidden rounded-xl px-3.5 py-2 text-[14px] font-medium transition-colors duration-150 ${
                            isActive
                              ? 'font-semibold text-[#F8FAFC]'
                              : 'text-[#F8FAFC]/75 hover:bg-[#F8FAFC]/[0.07] hover:text-[#F8FAFC]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <motion.span
                                layoutId={prefersReducedMotion ? undefined : 'workspace-sidebar-active'}
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                                aria-hidden="true"
                                className="absolute inset-0 rounded-xl bg-[#047857]"
                              />
                            )}
                            <Icon className="relative z-10 h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                            <span className="relative z-10 flex-1 truncate">{item.label}</span>
                            {item.badge && (
                              <span className="relative z-10 rounded-full bg-[#F8FAFC]/15 px-2 py-0.5 text-[10px] font-bold text-[#F8FAFC] tabular-nums">
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Preferences, Language & Account Identity */}
      <div className="relative z-10 space-y-3 border-t border-[#F8FAFC]/12 bg-[#0B1528]/85 px-5 pb-5 pt-4 backdrop-blur-xs">
        <NavLink
          to="/settings"
          onMouseEnter={() => prefetchRouteChunk('/settings')}
          className={({ isActive }) =>
            `flex min-h-[38px] items-center gap-3 rounded-xl px-3.5 py-2 text-[14px] font-medium transition-colors ${
              isActive
                ? 'bg-[#047857] font-semibold text-[#F8FAFC]'
                : 'text-[#F8FAFC]/75 hover:bg-[#F8FAFC]/[0.07] hover:text-[#F8FAFC]'
            }`
          }
        >
          <Settings className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
          <span>{t.nav.settings}</span>
        </NavLink>

        <div className="space-y-2 pt-0.5">
          <div className="flex items-center justify-between text-xs text-[#F8FAFC]/60">
            <span>{t.workspace.languageLabel}</span>
            <Link
              to="/"
              data-nav-morph-id="nav-item-home"
              data-nav-morph-label={t.nav.home}
              className="inline-flex items-center gap-1 text-[#F8FAFC]/75 transition-colors hover:text-[#F8FAFC]"
            >
              <span>{t.workspace.publicHome}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          <div
            data-nav-morph-id="nav-lang"
            data-nav-morph-label={(LANGUAGE_TABS.find((tab) => tab.code === language) ?? LANGUAGE_TABS[0]).short}
            className="grid grid-cols-3 gap-1 rounded-xl border border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.04] p-1"
          >
            {LANGUAGE_TABS.map((tab) => (
              <button
                key={tab.code}
                type="button"
                onClick={() => setLanguage(tab.code)}
                aria-label={`${t.workspace.switchLangAriaPrefix} ${tab.label}`}
                aria-pressed={language === tab.code}
                className={`rounded-lg py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  language === tab.code
                    ? 'bg-[#047857] text-[#F8FAFC]'
                    : 'text-[#F8FAFC]/70 hover:text-[#F8FAFC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2.5 border-t border-[#F8FAFC]/12 pt-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#047857] text-xs font-bold text-[#F8FAFC]">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F8FAFC]">{citizenLabel}</p>
              <p className="text-[11px] text-[#F8FAFC]/60">
                {isAuthenticated ? t.workspace.signedInBadge : t.workspace.guestBadge}
              </p>
            </div>
          </div>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              data-nav-morph-id="nav-cta"
              data-nav-morph-label={t.nav.dashboard}
              aria-label={t.workspace.signOutAria}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F8FAFC]/18 text-[#F8FAFC]/80 transition-colors hover:border-[#047857] hover:bg-[#047857] hover:text-[#F8FAFC] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <Link
              to="/login"
              data-nav-morph-id="nav-cta"
              data-nav-morph-label={t.nav.login}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#047857] px-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46]"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.nav.login}</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0B1528] lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#047857] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#F8FAFC]"
      >
        {t.workspace.skipToContent}
      </a>

      {/* Desktop Midnight Navy Sidebar */}
      <aside
        aria-label="Application Sidebar"
        data-nav-shell="workspace"
        data-nav-morph-id="nav-surface"
        className="sticky top-0 hidden h-screen w-[244px] shrink-0 overflow-y-auto border-r border-[#F8FAFC]/10 bg-[#0B1528] text-[#F8FAFC] lg:block xl:w-[256px]"
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Workspace Header */}
      <header
        data-nav-mobile-header="workspace"
        data-nav-morph-id="nav-surface"
        className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b border-[#F8FAFC]/10 bg-[#0B1528] px-4 text-[#F8FAFC] lg:hidden"
      >
        <Link to="/" data-nav-morph-id="nav-brand" className="flex items-center gap-2.5 text-[#F8FAFC]">
          <IrisLogo size={28} surface="navy" />
          <span className="font-display text-sm font-bold tracking-[0.06em]">{t.brandName}</span>
        </Link>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-[#F8FAFC]/15 p-0.5">
            {LANGUAGE_TABS.map((tab) => (
              <button
                key={tab.code}
                type="button"
                onClick={() => setLanguage(tab.code)}
                aria-label={`Set language to ${tab.label}`}
                className={`rounded-md px-2 py-1 text-xs font-semibold cursor-pointer ${
                  language === tab.code ? 'bg-[#047857] text-[#F8FAFC]' : 'text-[#F8FAFC]/75'
                }`}
              >
                {tab.short}
              </button>
            ))}
          </div>

          <button
            ref={drawerTriggerRef}
            type="button"
            onClick={() => setMobileDrawerOpen((prev) => !prev)}
            aria-expanded={mobileDrawerOpen}
            aria-label={mobileDrawerOpen ? t.workspace.closeMenuAria : t.workspace.openMenuAria}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#F8FAFC]/20 text-[#F8FAFC] cursor-pointer"
          >
            {mobileDrawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Accessible Slide-Over Navigation Drawer with Scroll Lock & Focus Trap */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeDrawer}
              className="fixed inset-0 bg-[#0B1528]/60 backdrop-blur-xs"
            />
            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Workspace Navigation Drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative z-10 h-full w-72 overflow-y-auto bg-[#0B1528] text-[#F8FAFC] shadow-2xl"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Porcelain Workspace */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#F8FAFC]">
        <main
          id="main-content"
          className={`flex-1 ${
            comparedSchemeSlugs.length > 0 && location.pathname !== '/compare' ? 'pb-24' : ''
          }`}
        >
          <motion.div
            key={location.pathname}
            initial={prefersReducedMotion ? false : { opacity: 0.7 }}
            animate={{ opacity: 1 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: 'easeOut' }}
            className={isDedicatedChatRoute ? 'h-full' : undefined}
          >
            <Outlet />
          </motion.div>
          <CompareDock />
        </main>

        {!isDedicatedChatRoute && (
          <footer className="border-t border-[#0B1528]/10 bg-[#F8FAFC] px-6 py-4 text-xs text-[#0B1528]/65 lg:px-10">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
              <span>{t.footer.disclaimer}</span>
              <div className="flex flex-wrap items-center gap-4">
                <Link to="/about" className="font-medium hover:text-[#047857]">
                  {t.footer.about}
                </Link>
                <Link to="/privacy" className="font-medium hover:text-[#047857]">
                  {t.footer.privacy}
                </Link>
                <Link to="/" className="font-medium hover:text-[#047857]">
                  {t.workspace.publicHome}
                </Link>
              </div>
            </div>
          </footer>
        )}
      </div>
    </div>
  )
}
