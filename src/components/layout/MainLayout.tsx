import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { useMotionPreference } from '../../context/contextStore'

gsap.registerPlugin(ScrollTrigger)

export function MainLayout() {
  const { prefersReducedMotion } = useMotionPreference()
  const location = useLocation()
  const lenisRef = useRef<Lenis | null>(null)

  const hideFooterOnAuth = location.pathname === '/login' || location.pathname === '/register'

  useEffect(() => {
    if (prefersReducedMotion) return

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.15,
    })
    lenisRef.current = lenis

    const updateScrollTrigger = () => ScrollTrigger.update()
    lenis.on('scroll', updateScrollTrigger)

    const raf = (time: number) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(raf)
      lenis.off('scroll', updateScrollTrigger)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [prefersReducedMotion])

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo(0, 0)
    }
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh()
    }, 80)
    return () => window.clearTimeout(timer)
  }, [location.pathname])

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F8FAFC] text-[#0B1528]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#047857] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#F8FAFC]"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="flex-1">
        <motion.div
          key={location.pathname}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: 'easeOut' }}
        >
          <Outlet />
        </motion.div>
      </main>

      {!hideFooterOnAuth && <Footer />}
    </div>
  )
}
