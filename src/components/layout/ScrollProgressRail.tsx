import { useEffect, useState } from 'react'

export function ScrollProgressRail() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement
      const scrollTop = window.scrollY || doc.scrollTop
      const scrollable = doc.scrollHeight - window.innerHeight
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, scrollTop / scrollable)) : 0
      setProgress(ratio)
    }

    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress)
    return () => {
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [])

  const pct = Math.round(progress * 100)

  return (
    <aside
      aria-hidden="true"
      className="pointer-events-none fixed right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-2 xl:flex"
    >
      <span className="rounded-md border border-[#0B1528]/15 bg-[#0B1528] px-2 py-0.5 font-display text-xs font-semibold text-[#F8FAFC] tabular-nums shadow-sm">
        {pct.toString().padStart(2, '0')}%
      </span>
      <div className="relative h-32 w-[3px] overflow-hidden rounded-full bg-[#0B1528]/15">
        <div
          className="w-full origin-top rounded-full bg-[#047857] transition-transform duration-75"
          style={{
            height: '100%',
            transform: `scaleY(${Math.max(0.06, progress)})`,
          }}
        />
      </div>
    </aside>
  )
}
