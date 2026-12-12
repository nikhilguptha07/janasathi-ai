import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown, Globe, LogOut, Menu, X } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { useLanguage, useSession } from '../../context/contextStore'
import type { SupportedLanguage } from '../../types'

const LANGUAGE_OPTIONS: readonly { code: SupportedLanguage; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
] as const

export function Navbar() {
  const { language, setLanguage, t } = useLanguage()
  const { isAuthenticated, signOut } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null)
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const langDropdownRef = useRef<HTMLDivElement>(null)

  const mobileOpen = openMenuPath === location.pathname

  const navLinks = [
    { to: '/', label: t.nav.home },
    { to: '/schemes', label: t.nav.schemes },
    { to: '/eligibility', label: t.nav.eligibility },
    { to: '/documents', label: t.nav.documents },
    { to: '/journey', label: t.nav.journey },
    { to: '/assistant', label: t.nav.assistant },
  ]

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
        setLangMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const currentLangOption =
    LANGUAGE_OPTIONS.find((item) => item.code === language) ?? LANGUAGE_OPTIONS[0]

  const handleLogout = async () => {
    setOpenMenuPath(null)
    await signOut()
    navigate('/login')
  }

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-300 ${
        isScrolled
          ? 'border-b border-[#A52E36]/45 bg-[#351016]/95 backdrop-blur-md'
          : 'border-b border-[#A52E36]/20 bg-[#351016]/85 backdrop-blur-sm'
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        {/* Brand Identity */}
        <Link
          to="/"
          onClick={() => setOpenMenuPath(null)}
          className="group flex items-center gap-3 text-[#FFE5DE] focus-visible:rounded-lg"
        >
          <IrisLogo
            size={32}
            surface="dark"
            className="transition-transform duration-300 group-hover:scale-105"
          />
          <div className="flex flex-col leading-none">
            <span className="whitespace-nowrap font-display text-sm font-bold tracking-[0.14em] text-[#FFE5DE] sm:text-base">
              {t.brandName}
            </span>
            <span className="hidden text-[10px] font-medium tracking-wide text-[#FFB29D]/85 xl:block">
              {t.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <div className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          {navLinks.map((item) => {
            const isActive =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to)

            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setLangMenuOpen(false)}
                className={`relative whitespace-nowrap px-2.5 py-2 text-[13px] font-medium transition-colors duration-200 xl:px-3.5 xl:text-sm ${
                  isActive ? 'text-[#FFE5DE]' : 'text-[#FFB29D]/80 hover:text-[#FFE5DE]'
                }`}
              >
                <span className="relative z-10">{item.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-[#FF806A]"
                  />
                )}
              </NavLink>
            )
          })}
        </div>

        {/* Right Utility Controls */}
        <div className="hidden items-center gap-3 lg:flex">
          {/* Language Selector */}
          <div className="relative" ref={langDropdownRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              aria-label="Select Language"
              className="inline-flex items-center gap-2 rounded-full border border-[#A52E36]/60 bg-[#351016] px-3.5 py-1.5 text-xs font-medium text-[#FFE5DE] transition-colors hover:border-[#FF806A] cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#FF806A]" aria-hidden="true" />
              <span>{currentLangOption.label}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#FFB29D] transition-transform duration-200 ${
                  langMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.ul
                  role="listbox"
                  aria-label="Languages"
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-44 overflow-hidden rounded-2xl border border-[#A52E36]/60 bg-[#351016] p-1.5 shadow-xl"
                >
                  {LANGUAGE_OPTIONS.map((option) => {
                    const selected = option.code === language
                    return (
                      <li key={option.code}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setLanguage(option.code)
                            setLangMenuOpen(false)
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#A52E36] text-[#FFE5DE]'
                              : 'text-[#FFB29D] hover:bg-[#A52E36]/30 hover:text-[#FFE5DE]'
                          }`}
                        >
                          <span>{option.label}</span>
                          <span className="text-[11px] opacity-80">{option.native}</span>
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
                onClick={() => setLangMenuOpen(false)}
                className="inline-flex items-center justify-center rounded-full bg-[#FF806A] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#351016] transition-colors duration-200 hover:bg-[#FFE5DE]"
              >
                {t.nav.dashboard}
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                aria-label="Log out"
                title="Log out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#A52E36]/60 text-[#FFB29D] transition-colors hover:border-[#FF806A] hover:text-[#FFE5DE] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              onClick={() => setLangMenuOpen(false)}
              className="inline-flex items-center justify-center rounded-full bg-[#FF806A] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#351016] transition-colors duration-200 hover:bg-[#FFE5DE]"
            >
              {t.nav.login}
            </Link>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() =>
              setOpenMenuPath((prev) =>
                prev === location.pathname ? null : location.pathname,
              )
            }
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#A52E36]/60 text-[#FFE5DE] hover:border-[#FF806A] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Responsive Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-[#A52E36]/45 bg-[#351016] lg:hidden"
          >
            <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
              <div className="grid grid-cols-1 gap-1">
                {navLinks.map((item) => {
                  const isActive =
                    item.to === '/'
                      ? location.pathname === '/'
                      : location.pathname.startsWith(item.to)
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpenMenuPath(null)}
                      className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#A52E36]/40 text-[#FFE5DE]'
                          : 'text-[#FFB29D] hover:bg-[#A52E36]/20 hover:text-[#FFE5DE]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive && <span className="h-2 w-2 rounded-full bg-[#FF806A]" />}
                    </NavLink>
                  )
                })}
              </div>

              <div className="border-t border-[#A52E36]/35 pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#FFB29D]/75">
                  Language
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGE_OPTIONS.map((option) => (
                    <button
                      key={option.code}
                      type="button"
                      onClick={() => setLanguage(option.code)}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        language === option.code
                          ? 'border-[#FF806A] bg-[#A52E36] text-[#FFE5DE]'
                          : 'border-[#A52E36]/50 text-[#FFB29D] hover:border-[#FFB29D]'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setOpenMenuPath(null)}
                      className="flex-1 rounded-full bg-[#FF806A] px-5 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-[#351016]"
                    >
                      {t.nav.dashboard}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex-1 rounded-full border border-[#A52E36] px-5 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-[#FFE5DE] cursor-pointer"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setOpenMenuPath(null)}
                      className="flex-1 rounded-full bg-[#FF806A] px-5 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-[#351016]"
                    >
                      {t.nav.login}
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setOpenMenuPath(null)}
                      className="flex-1 rounded-full border border-[#A52E36] px-5 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-[#FFE5DE]"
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
