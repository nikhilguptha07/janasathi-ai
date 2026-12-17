import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, ChevronDown, Globe, LogOut, Menu, Settings, User, X } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useSession } from '../../context/contextStore'
import { useDrawerAccessibility } from '../../hooks/useDrawerAccessibility'
import { prefetchAllWorkspaceChunksOnce, prefetchRouteChunk } from '../../utils/routePrefetch'
import type { SupportedLanguage } from '../../types'

const LANGUAGE_OPTIONS: readonly { code: SupportedLanguage; label: string; native: string; short: string }[] = [
  { code: 'en', label: 'English', native: 'English', short: 'EN' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', short: 'తె' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', short: 'हि' },
]

export function Navbar() {
  const { language, setLanguage, t } = useLanguage()
  const { isAuthenticated, citizenName, citizenEmail, signOut } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const langDropdownRef = useRef<HTMLDivElement | null>(null)
  const accountDropdownRef = useRef<HTMLDivElement | null>(null)
  const mobileDrawerRef = useRef<HTMLDivElement | null>(null)
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null)

  const navLinks = [
    { to: '/', label: t.nav.home, morphId: 'nav-item-home', end: true },
    { to: '/schemes', label: t.nav.schemes, morphId: 'nav-item-schemes', end: false },
    { to: '/eligibility', label: t.nav.eligibility, morphId: 'nav-item-eligibility', end: false },
    { to: '/documents', label: t.nav.documents, morphId: 'nav-item-documents', end: false },
    { to: '/assistant', label: t.nav.assistant, morphId: 'nav-item-assistant', end: false },
  ]

  useEffect(() => {
    prefetchAllWorkspaceChunksOnce()
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setLangMenuOpen(false)
    setAccountMenuOpen(false)
  }, [location.pathname])

  const closeMobile = useCallback(() => setMobileOpen(false), [])
  useDrawerAccessibility({
    isOpen: mobileOpen,
    containerRef: mobileDrawerRef,
    triggerRef: mobileTriggerRef,
    onClose: closeMobile,
  })

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (langDropdownRef.current && !langDropdownRef.current.contains(target)) {
        setLangMenuOpen(false)
      }
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(target)) {
        setAccountMenuOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLangMenuOpen(false)
        setAccountMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const currentLangOption =
    LANGUAGE_OPTIONS.find((item) => item.code === language) ?? LANGUAGE_OPTIONS[0]

  const citizenInitial = (citizenName || citizenEmail || 'C').trim().charAt(0).toUpperCase() || 'C'

  const handleLogout = async () => {
    setAccountMenuOpen(false)
    setMobileOpen(false)
    await signOut()
    navigate('/login')
  }

  return (
    <header
      data-nav-shell="public"
      data-nav-morph-id="nav-surface"
      className={`sticky top-0 z-40 w-full transition-all duration-200 ${
        scrolled
          ? 'border-b border-[#0B1528]/12 bg-[#F8FAFC]/96 shadow-[0_2px_16px_-8px_rgba(11,21,40,0.08)] backdrop-blur-md'
          : 'border-b border-[#0B1528]/8 bg-[#F8FAFC]/95 backdrop-blur-xs'
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10"
      >
        {/* Left: Original JANASATHI AI Iris Emblem & Wordmark */}
        <Link
          to="/"
          data-nav-morph-id="nav-brand"
          className="group flex shrink-0 items-center gap-2.5 rounded-lg py-1 text-[#0B1528]"
        >
          <IrisLogo
            size={30}
            variant="porcelain"
            className="shrink-0 transition-transform duration-150 group-hover:scale-105"
          />
          <span className="whitespace-nowrap font-display text-sm font-bold tracking-[0.06em] text-[#0B1528] sm:text-[15px]">
            {t.brandName}
          </span>
        </Link>

        {/* Center: Clean Public Navigation */}
        <ul className="hidden items-center gap-1 lg:flex xl:gap-1.5">
          {navLinks.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                data-nav-morph-id={item.morphId}
                data-nav-morph-label={item.label}
                onMouseEnter={() => {
                  if (item.to !== '/') prefetchRouteChunk(item.to)
                }}
                onFocus={() => {
                  if (item.to !== '/') prefetchRouteChunk(item.to)
                }}
                className={({ isActive }) =>
                  `relative inline-flex items-center whitespace-nowrap rounded-lg px-3 py-2 text-[14px] font-medium transition-colors duration-150 ${
                    isActive
                      ? 'font-semibold text-[#047857]'
                      : 'text-[#0B1528]/78 hover:bg-[#0B1528]/[0.04] hover:text-[#0B1528]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-underline"
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-[#047857]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Right: Language Switcher & Auth / Workspace Actions */}
        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <div ref={langDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              data-nav-morph-id="nav-lang"
              data-nav-morph-label={currentLangOption.short}
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              aria-label="Select display language"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#0B1528]/14 bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
              <span className="whitespace-nowrap">{currentLangOption.short}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#0B1528]/60 transition-transform duration-150 ${
                  langMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.ul
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  role="listbox"
                  aria-label="Languages"
                  className="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] p-1.5 shadow-xl"
                >
                  {LANGUAGE_OPTIONS.map((option) => {
                    const selected = option.code === language
                    return (
                      <li key={option.code} role="option" aria-selected={selected}>
                        <button
                          type="button"
                          onClick={() => {
                            setLanguage(option.code)
                            setLangMenuOpen(false)
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#047857] text-[#F8FAFC]'
                              : 'text-[#0B1528] hover:bg-[#0B1528]/[0.05]'
                          }`}
                        >
                          <span>{option.native}</span>
                          <span className="text-xs opacity-70">{option.label}</span>
                        </button>
                      </li>
                    )
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                to="/dashboard"
                onMouseEnter={() => prefetchRouteChunk('/dashboard')}
                data-nav-morph-id="nav-cta"
                data-nav-morph-label={t.nav.dashboard}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors duration-150 hover:bg-[#065F46] whitespace-nowrap"
              >
                {t.nav.dashboard}
              </Link>

              <div ref={accountDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Open citizen account menu"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#0B1528]/15 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] cursor-pointer"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#047857] text-xs font-bold text-[#F8FAFC]">
                    {citizenInitial}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#0B1528]/60 transition-transform duration-150 ${
                      accountMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence>
                  {accountMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      role="menu"
                      className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] p-1.5 shadow-xl"
                    >
                      <div className="border-b border-[#0B1528]/10 px-3 py-2">
                        <p className="truncate text-xs font-semibold text-[#0B1528]">
                          {citizenName || 'Citizen Account'}
                        </p>
                        {citizenEmail && (
                          <p className="truncate text-xs text-[#0B1528]/65">{citizenEmail}</p>
                        )}
                      </div>
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#0B1528] hover:bg-[#0B1528]/[0.05]"
                      >
                        <User className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                        <span>{t.nav.dashboard}</span>
                      </Link>
                      <Link
                        to="/settings"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#0B1528] hover:bg-[#0B1528]/[0.05]"
                      >
                        <Settings className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                        <span>{t.nav.settings}</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-[#0B1528]/10 px-3 py-2 text-left text-xs font-medium text-[#0B1528] hover:bg-[#0B1528]/[0.05] cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5 text-[#0B1528]/70" aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                onMouseEnter={() => prefetchRouteChunk('/login')}
                className="inline-flex h-9 items-center justify-center rounded-lg px-3 text-xs font-semibold text-[#0B1528] transition-colors hover:text-[#047857] whitespace-nowrap"
              >
                {t.nav.login}
              </Link>
              <Link
                to="/register"
                onMouseEnter={() => prefetchRouteChunk('/register')}
                data-nav-morph-id="nav-cta"
                data-nav-morph-label="Get Started"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors duration-150 hover:bg-[#065F46] whitespace-nowrap"
              >
                <span>Get Started</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            ref={mobileTriggerRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#0B1528]/15 text-[#0B1528] hover:border-[#047857] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Accessible Focus-Contained Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 top-16 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeMobile}
              className="fixed inset-0 top-16 bg-[#0B1528]/45 backdrop-blur-xs"
            />
            <motion.div
              ref={mobileDrawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="relative z-10 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-[#0B1528]/12 bg-[#F8FAFC] shadow-xl"
            >
              <div className="space-y-4 px-4 py-5">
                <div className="flex items-center justify-between border-b border-[#0B1528]/10 pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                    Navigation
                  </span>
                  <button
                    type="button"
                    onClick={closeMobile}
                    aria-label="Close navigation menu"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#0B1528]/15 text-[#0B1528]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <ul className="space-y-1">
                  {navLinks.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) =>
                          `flex min-h-[44px] items-center justify-between rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                            isActive
                              ? 'border-l-4 border-[#047857] bg-[#047857]/[0.08] font-semibold text-[#047857]'
                              : 'text-[#0B1528]/85 hover:bg-[#0B1528]/[0.04]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span>{item.label}</span>
                            {isActive && <span className="h-2 w-2 rounded-full bg-[#047857]" />}
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                  <li>
                    <NavLink
                      to="/journey"
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center justify-between rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? 'border-l-4 border-[#047857] bg-[#047857]/[0.08] font-semibold text-[#047857]'
                            : 'text-[#0B1528]/85 hover:bg-[#0B1528]/[0.04]'
                        }`
                      }
                    >
                      <span>{t.nav.journey}</span>
                    </NavLink>
                  </li>
                </ul>

                <div className="border-t border-[#0B1528]/10 pt-4">
                  <p className="mb-2.5 text-xs font-semibold text-[#0B1528]/65">Language</p>
                  <div className="grid grid-cols-3 gap-2">
                    {LANGUAGE_OPTIONS.map((option) => (
                      <button
                        key={option.code}
                        type="button"
                        onClick={() => setLanguage(option.code)}
                        className={`min-h-[40px] rounded-lg border px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          option.code === language
                            ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                            : 'border-[#0B1528]/15 text-[#0B1528] hover:border-[#047857]'
                        }`}
                      >
                        {option.native}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-[#0B1528]/10 pt-4">
                  {isAuthenticated ? (
                    <>
                      <Link
                        to="/dashboard"
                        className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC]"
                      >
                        {t.nav.dashboard}
                      </Link>
                      <Link
                        to="/settings"
                        className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#0B1528]/20 px-4 text-xs font-semibold text-[#0B1528]"
                      >
                        {t.nav.settings}
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleLogout()}
                        className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-[#0B1528]/20 px-4 text-xs font-semibold text-[#0B1528] cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-[#0B1528]/20 px-5 text-xs font-semibold text-[#0B1528]"
                      >
                        {t.nav.login}
                      </Link>
                      <Link
                        to="/register"
                        className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[#047857] px-5 text-xs font-semibold text-[#F8FAFC]"
                      >
                        Get Started
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  )
}
