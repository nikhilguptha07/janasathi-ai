import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Globe, LogOut, Menu, Settings, User, X } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useSession } from '../../context/contextStore'
import type { SupportedLanguage } from '../../types'

const LANGUAGE_OPTIONS: readonly { code: SupportedLanguage; label: string; native: string; short: string }[] = [
  { code: 'en', label: 'English', native: 'English', short: 'EN' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', short: 'తెలుగు' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', short: 'हिन्दी' },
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

  const navLinks = [
    { to: '/', label: t.nav.home, morphId: 'nav-item-home' },
    { to: '/schemes', label: t.nav.schemes, morphId: 'nav-item-schemes' },
    { to: '/eligibility', label: t.nav.eligibility, morphId: 'nav-item-eligibility' },
    { to: '/documents', label: t.nav.documents, morphId: 'nav-item-documents' },
    { to: '/journey', label: t.nav.journey, morphId: 'nav-item-journey' },
    { to: '/assistant', label: t.nav.assistant, morphId: 'nav-item-assistant' },
  ]

  useEffect(() => {
    setMobileOpen(false)
    setLangMenuOpen(false)
    setAccountMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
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
        setMobileOpen(false)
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
      className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
        scrolled
          ? 'border-b border-[#F8FAFC]/15 bg-[#0B1528]/96 shadow-md backdrop-blur-md'
          : 'border-b border-[#F8FAFC]/10 bg-[#0B1528]/92 backdrop-blur-sm'
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex h-[68px] max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8"
      >
        {/* Left: Iris Logo + JANASATHI AI */}
        <Link
          to="/"
          data-nav-morph-id="nav-brand"
          className="group flex shrink-0 items-center gap-2.5 rounded-lg py-1 text-[#F8FAFC]"
        >
          <IrisLogo
            size={32}
            variant="navy"
            className="shrink-0 transition-transform duration-200 group-hover:scale-105"
          />
          <span className="whitespace-nowrap font-display text-sm font-bold tracking-[0.06em] text-[#F8FAFC] sm:text-base">
            {t.brandName}
          </span>
        </Link>

        {/* Center: Primary Links */}
        <ul className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          {navLinks.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                data-nav-morph-id={item.morphId}
                data-nav-morph-label={item.label}
                className={({ isActive }) =>
                  `relative inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors duration-200 xl:px-3.5 xl:text-sm ${
                    isActive
                      ? 'text-[#F8FAFC]'
                      : 'text-[#F8FAFC]/75 hover:bg-[#F8FAFC]/5 hover:text-[#F8FAFC]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-underline"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-x-2.5 -bottom-0.5 h-[2px] rounded-full bg-[#047857]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Right: Language + Login / Dashboard + Account Menu */}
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
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#F8FAFC]/20 bg-[#0B1528] px-3 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#047857] cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
              <span className="whitespace-nowrap">{currentLangOption.short}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#F8FAFC]/70 transition-transform duration-200 ${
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
                  transition={{ duration: 0.16 }}
                  role="listbox"
                  aria-label="Languages"
                  className="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border border-[#F8FAFC]/15 bg-[#0B1528] p-1.5 shadow-2xl"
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
                              : 'text-[#F8FAFC]/85 hover:bg-[#F8FAFC]/10 hover:text-[#F8FAFC]'
                          }`}
                        >
                          <span>{option.native}</span>
                          <span className="text-xs opacity-75">{option.label}</span>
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
                data-nav-morph-id="nav-cta"
                data-nav-morph-label={t.nav.dashboard}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors duration-200 hover:bg-[#047857]/90 whitespace-nowrap"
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#F8FAFC]/20 bg-[#0B1528] px-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#047857] cursor-pointer"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#047857] text-xs font-bold text-[#F8FAFC]">
                    {citizenInitial}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#F8FAFC]/70 transition-transform duration-200 ${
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
                      transition={{ duration: 0.16 }}
                      role="menu"
                      className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-[#F8FAFC]/15 bg-[#0B1528] p-1.5 shadow-2xl"
                    >
                      <div className="border-b border-[#F8FAFC]/12 px-3 py-2">
                        <p className="truncate text-xs font-semibold text-[#F8FAFC]">
                          {citizenName || 'Citizen Account'}
                        </p>
                        {citizenEmail && (
                          <p className="truncate text-xs text-[#F8FAFC]/65">{citizenEmail}</p>
                        )}
                      </div>
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#F8FAFC]/90 hover:bg-[#F8FAFC]/10"
                      >
                        <User className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                        <span>{t.nav.dashboard}</span>
                      </Link>
                      <Link
                        to="/settings"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#F8FAFC]/90 hover:bg-[#F8FAFC]/10"
                      >
                        <Settings className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                        <span>{t.nav.settings}</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-[#F8FAFC]/12 px-3 py-2 text-left text-xs font-medium text-[#F8FAFC]/90 hover:bg-[#F8FAFC]/10 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5 text-[#F8FAFC]/70" aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <Link
              to="/login"
              data-nav-morph-id="nav-cta"
              data-nav-morph-label={t.nav.login}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors duration-200 hover:bg-[#047857]/90 whitespace-nowrap"
            >
              {t.nav.login}
            </Link>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#F8FAFC]/20 text-[#F8FAFC] hover:border-[#047857] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-[#F8FAFC]/12 bg-[#0B1528] lg:hidden"
          >
            <div className="space-y-4 px-4 py-5">
              <ul className="space-y-1">
                {navLinks.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center justify-between rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? 'border-l-4 border-[#047857] bg-[#F8FAFC]/10 text-[#F8FAFC]'
                            : 'text-[#F8FAFC]/80 hover:bg-[#F8FAFC]/5 hover:text-[#F8FAFC]'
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
              </ul>

              <div className="border-t border-[#F8FAFC]/12 pt-4">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]/65">
                  Language
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGE_OPTIONS.map((option) => (
                    <button
                      key={option.code}
                      type="button"
                      onClick={() => setLanguage(option.code)}
                      className={`min-h-[40px] rounded-lg border px-2 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        option.code === language
                          ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                          : 'border-[#F8FAFC]/20 text-[#F8FAFC]/85 hover:border-[#F8FAFC]/40'
                      }`}
                    >
                      {option.native}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-[#F8FAFC]/12 pt-4">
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
                      className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#F8FAFC]/25 px-4 text-xs font-semibold text-[#F8FAFC]"
                    >
                      {t.nav.settings}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-[#F8FAFC]/25 px-4 text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[#047857] px-5 text-xs font-semibold text-[#F8FAFC]"
                    >
                      {t.nav.login}
                    </Link>
                    <Link
                      to="/register"
                      className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-[#F8FAFC]/25 px-5 text-xs font-semibold text-[#F8FAFC]"
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
