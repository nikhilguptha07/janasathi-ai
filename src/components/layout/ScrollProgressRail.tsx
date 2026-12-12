import { useEffect, useState } from 'react'

export function ScrollProgressRail() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let rafId = 0
    const updateProgress = () => {
      const doc = document.documentElement
      const scrollTop = window.scrollY || doc.scrollTop
      const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1)
      const ratio = Math.min(Math.max(scrollTop / maxScroll, 0), 1)
      setProgress(ratio)
    }

    const onScroll = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(updateProgress)
    }

    updateProgress()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-2.5 md:flex lg:right-5"
    >
      <span className="rounded-full border border-[#A52E36]/45 bg-[#351016] px-2 py-0.5 font-display text-[10px] font-bold tracking-widest text-[#FF806A] tabular-nums">
        {String(Math.round(progress * 100)).padStart(2, '0')}
      </span>
      <div className="relative h-36 w-[3px] overflow-hidden rounded-full bg-[#A52E36]/35">
        <div
          className="w-full origin-top rounded-full bg-[#FF806A] transition-transform duration-75"
          style={{
            height: '100%',
            transform: `scaleY(${Math.max(progress, 0.04)})`,
          }}
        />
      </div>
    </div>
  )
}
