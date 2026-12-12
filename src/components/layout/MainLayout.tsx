import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { ScrollProgressRail } from './ScrollProgressRail'
import { useMotionPreference } from '../../context/contextStore'

gsap.registerPlugin(ScrollTrigger)

export function MainLayout() {
  const location = useLocation()
  const { prefersReducedMotion } = useMotionPreference()
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    if (prefersReducedMotion) {
      lenisRef.current?.destroy()
      lenisRef.current = null
      return
    }

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })

    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)

    const tick = (time: number) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [prefersReducedMotion])

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' })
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
      <ScrollProgressRail />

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

      <Footer />
    </div>
  )
}
