import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLanguage, useMotionPreference } from '../../context/contextStore'
import { IrisFlowerAssembly } from './IrisFlowerAssembly'

gsap.registerPlugin(ScrollTrigger)

export function PurposeSection() {
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const sectionRef = useRef<HTMLElement | null>(null)
  const [assemblyProgress, setAssemblyProgress] = useState(0)

  const isIndic = language === 'te' || language === 'hi'

  useEffect(() => {
    if (prefersReducedMotion) {
      setAssemblyProgress(1)
      return
    }
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top 78%',
        end: 'center center',
        scrub: 0.5,
        onUpdate: (self) => {
          setAssemblyProgress(self.progress)
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [prefersReducedMotion])

  const cleanEyebrow = t.purpose.eyebrow.replace(/^\d+\s*\/\s*/, '')

  return (
    <section
      ref={sectionRef}
      aria-label="Intelligence With Purpose"
      className="relative overflow-hidden border-t border-[#F8FAFC]/10 bg-[#0B1528] py-20 text-[#F8FAFC] sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Narrative */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#047857]/60 bg-[#047857]/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#F8FAFC]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                {cleanEyebrow}
              </span>

              <h2
                className={`mt-4 font-bold tracking-tight text-[#F8FAFC] ${
                  isIndic
                    ? 'font-display text-3xl sm:text-4xl'
                    : 'font-editorial text-4xl sm:text-5xl lg:text-[54px] lg:leading-[1.06]'
                }`}
              >
                {t.purpose.heading}
              </h2>

              <p className="mt-4 text-lg leading-relaxed text-[#F8FAFC]/90">
                {t.purpose.lead}
              </p>

              <p className="mt-3 text-base leading-relaxed text-[#F8FAFC]/75">
                {t.purpose.body}
              </p>
            </div>

            <div className="grid gap-4 border-t border-[#F8FAFC]/15 pt-6 sm:grid-cols-3">
              {t.purpose.pillars.map((pillar) => (
                <div key={pillar.title} className="border-l-2 border-[#047857] pl-3.5">
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">{pillar.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#F8FAFC]/75">
                    {pillar.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Interactive 3D Assembling Iris + Sculptural Glass Aura */}
          <div className="relative lg:col-span-6">
            <IrisFlowerAssembly progress={assemblyProgress} />
          </div>
        </div>
      </div>
    </section>
  )
}
