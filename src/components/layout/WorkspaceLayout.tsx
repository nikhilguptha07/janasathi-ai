import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import Lenis from 'lenis'
import {
  Compass,
  ExternalLink,
  FileCheck2,
  Globe,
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
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useMotionPreference, useSession } from '../../context/contextStore'
import type { SupportedLanguage } from '../../types'

const LANGUAGE_TABS: readonly { code: SupportedLanguage; short: string; label: string }[] = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'te', short: 'తె', label: 'తెలుగు' },
  { code: 'hi', short: 'हि', label: 'हिन्दी' },
]

export function WorkspaceLayout() {
  const { language, setLanguage, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const { isAuthenticated, citizenName, citizenEmail, signOut } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const lenisRef = useRef<Lenis | null>(null)

  const isDedicatedChatRoute = location.pathname === '/assistant'

  const workspaceLinks = [
    { to: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard, morphId: undefined },
    { to: '/schemes', label: t.nav.schemes, icon: Compass, morphId: 'nav-item-schemes' },
    { to: '/eligibility', label: t.nav.eligibility, icon: Scale, morphId: 'nav-item-eligibility' },
    { to: '/documents', label: t.nav.documents, icon: FileCheck2, morphId: 'nav-item-documents' },
    { to: '/assistant', label: t.nav.assistant, icon: Sparkles, morphId: 'nav-item-assistant' },
    { to: '/journey', label: t.nav.journey, icon: MapIcon, morphId: 'nav-item-journey' },
    { to: '/settings', label: t.nav.settings, icon: Settings, morphId: undefined },
  ]

  useEffect(() => {
    setMobileDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (prefersReducedMotion || isDedicatedChatRoute) return
    const lenis = new Lenis({ duration: 0.95, smoothWheel: true, touchMultiplier: 1.1 })
    lenisRef.current = lenis
    let rafId = 0
    const loop = (time: number) => {
      lenis.raf(time)
      rafId = window.requestAnimationFrame(loop)
    }
    rafId = window.requestAnimationFrame(loop)
    return () => {
      window.cancelAnimationFrame(rafId)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [prefersReducedMotion, isDedicatedChatRoute])

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo(0, 0)
    }
  }, [location.pathname])

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false)
    }
    document.addEventListener('keydown', onEsc)
    return () => document.removeEventListener('keydown', onEsc)
  }, [])

  const handleSignOut = async () => {
    setMobileDrawerOpen(false)
    await signOut()
    navigate('/login')
  }

  const citizenLabel = isAuthenticated
    ? citizenName || citizenEmail?.split('@')[0] || t.workspace.guestTitle
    : t.workspace.guestTitle

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between">
      {/* Brand + Enlarged Primary Navigation */}
      <div className="space-y-6 p-5">
        <Link to="/" data-nav-morph-id="nav-brand" className="group flex items-center gap-3 text-[#F8FAFC]">
          <IrisLogo size={34} surface="navy" className="shrink-0" />
          <div>
            <span className="block font-display text-[15px] font-bold tracking-[0.06em] text-[#F8FAFC]">
              {t.brandName}
            </span>
            <span className="block text-xs text-[#F8FAFC]/60">{t.workspace.subtitle}</span>
          </div>
        </Link>

        <nav aria-label="Workspace Navigation">
          <ul className="space-y-1.5">
            {workspaceLinks.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    data-nav-morph-id={item.morphId}
                    data-nav-morph-label={item.label}
                    className={({ isActive }) =>
                      `relative flex min-h-[44px] items-center gap-3.5 overflow-hidden rounded-xl px-4 py-2.5 text-[15px] font-medium transition-colors ${
                        isActive
                          ? 'font-semibold text-[#F8FAFC]'
                          : 'text-[#F8FAFC]/80 hover:bg-[#F8FAFC]/[0.08] hover:text-[#F8FAFC]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId={prefersReducedMotion ? undefined : 'workspace-sidebar-active'}
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-xl bg-[#047857]"
                          />
                        )}
                        <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                        <span className="relative z-10 truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>

      {/* Lower Subordinate Sculptural Iris Artwork + Language + Auth Dock */}
      <div className="relative flex flex-col justify-end overflow-hidden border-t border-[#F8FAFC]/10 px-5 pb-5 pt-4">
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto mb-2.5 hidden h-24 w-24 overflow-hidden lg:block"
        >
          <img
            src="/assets/visuals/sculptural-iris.webp"
            alt=""
            className="h-full w-full object-contain opacity-75 mix-blend-lighten"
            style={{
              WebkitMaskImage: 'radial-gradient(circle, black 48%, transparent 86%)',
              maskImage: 'radial-gradient(circle, black 48%, transparent 86%)',
            }}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#F8FAFC]/65">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
              <span>{t.workspace.languageLabel}</span>
            </span>
            <Link
              to="/"
              data-nav-morph-id="nav-item-home"
              data-nav-morph-label={t.nav.home}
              className="inline-flex items-center gap-1 text-[#F8FAFC]/75 hover:text-[#F8FAFC]"
            >
              <span>{t.workspace.publicHome}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
          <div
            data-nav-morph-id="nav-lang"
            data-nav-morph-label={(LANGUAGE_TABS.find((tab) => tab.code === language) ?? LANGUAGE_TABS[0]).short}
            className="grid grid-cols-3 gap-1 rounded-xl border border-[#F8FAFC]/15 bg-[#F8FAFC]/[0.04] p-1"
          >
            {LANGUAGE_TABS.map((tab) => (
              <button
                key={tab.code}
                type="button"
                onClick={() => setLanguage(tab.code)}
                aria-label={`${t.workspace.switchLangAriaPrefix} ${tab.label}`}
                aria-pressed={language === tab.code}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  language === tab.code
                    ? 'bg-[#047857] text-[#F8FAFC]'
                    : 'text-[#F8FAFC]/75 hover:text-[#F8FAFC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#F8FAFC]/10 pt-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#F8FAFC]">{citizenLabel}</p>
            <p className="text-xs text-[#F8FAFC]/60">
              {isAuthenticated ? t.workspace.signedInBadge : t.workspace.guestBadge}
            </p>
          </div>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              data-nav-morph-id="nav-cta"
              data-nav-morph-label={t.nav.dashboard}
              aria-label={t.workspace.signOutAria}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F8FAFC]/20 text-[#F8FAFC] transition-colors hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <Link
              to="/login"
              data-nav-morph-id="nav-cta"
              data-nav-morph-label={t.nav.login}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#047857] px-3.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#047857]/90"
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

      {/* Desktop Midnight Navy Sidebar (Compact Footprint Preserving Workspace Width) */}
      <aside
        aria-label="Application Sidebar"
        data-nav-shell="workspace"
        data-nav-morph-id="nav-surface"
        className="sticky top-0 hidden h-screen w-[240px] shrink-0 overflow-y-auto border-r border-[#F8FAFC]/10 bg-[#0B1528] text-[#F8FAFC] lg:block xl:w-[252px]"
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Top Header */}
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

      {/* Mobile Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-[#0B1528]/60 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="relative z-10 h-full w-72 overflow-y-auto bg-[#0B1528] text-[#F8FAFC] shadow-2xl"
            >
              {renderSidebarContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#F8FAFC]">
        <main id="main-content" className="flex-1">
          <motion.div
            key={location.pathname}
            initial={prefersReducedMotion ? false : { opacity: 0.5 }}
            animate={{ opacity: 1 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
            className={isDedicatedChatRoute ? 'h-full' : undefined}
          >
            <Outlet />
          </motion.div>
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
