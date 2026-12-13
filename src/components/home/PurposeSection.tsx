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
  const effectiveProgress = prefersReducedMotion ? 1 : assemblyProgress

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.purpose-mask-reveal',
        { clipPath: 'inset(6% 0% 0% 0%)', opacity: 0.35, y: 20 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          y: 0,
          duration: 0.72,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 82%',
            once: true,
          },
        },
      )

      ScrollTrigger.create({
        trigger: section,
        start: 'top 80%',
        end: 'center center',
        scrub: 0.45,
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
      className="relative overflow-hidden bg-[#0B1528] py-14 text-[#F8FAFC] sm:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Narrative */}
          <div className="purpose-mask-reveal space-y-6 lg:col-span-6">
            <div>
              <span className="inline-flex items-center gap-2 text-sm font-semibold" style={{ color: 'color-mix(in srgb, #047857 52%, #F8FAFC 48%)' }}>
                <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
                {cleanEyebrow}
              </span>

              <h2
                className={`mt-4 font-bold tracking-tight text-[#F8FAFC] ${
                  isIndic
                    ? 'font-display text-3xl sm:text-4xl'
                    : 'font-editorial text-4xl sm:text-5xl lg:text-[56px] lg:leading-[1.06]'
                }`}
              >
                {t.purpose.heading}
              </h2>

              <p className="mt-5 text-lg leading-relaxed text-[#F8FAFC]/90 sm:text-xl">
                {t.purpose.lead}
              </p>

              <p className="mt-3 text-base leading-relaxed text-[#F8FAFC]/75 sm:text-lg">
                {t.purpose.body}
              </p>
            </div>

            <div className="grid gap-5 border-t border-[#F8FAFC]/15 pt-7 sm:grid-cols-3">
              {t.purpose.pillars.map((pillar) => (
                <div key={pillar.title} className="border-l-2 border-[#047857] pl-4">
                  <h3 className="text-base font-semibold text-[#F8FAFC]">{pillar.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#F8FAFC]/75">
                    {pillar.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Interactive Sculptural Assembling Iris */}
          <div className="relative lg:col-span-6">
            <IrisFlowerAssembly progress={effectiveProgress} />
          </div>
        </div>
      </div>
    </section>
  )
}
