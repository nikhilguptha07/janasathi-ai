import { useRef } from 'react'
import { useLanguage } from '../../context/contextStore'
import { IrisFlowerAssembly } from './IrisFlowerAssembly'

export function PurposeSection() {
  const { t } = useLanguage()
  const sectionRef = useRef<HTMLElement>(null)

  return (
    <section
      ref={sectionRef}
      aria-label="Intelligence with Purpose"
      className="relative flex min-h-screen w-full items-center overflow-hidden bg-[#FFE5DE] px-4 py-24 text-[#351016] sm:px-6 lg:px-8"
    >
      <div className="editorial-hairline-grid-light pointer-events-none absolute inset-0 opacity-65" />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Editorial Storytelling */}
        <div className="space-y-8 lg:col-span-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A52E36]">
              {t.purpose.eyebrow}
            </p>
            <h2 className="font-display text-4xl font-extrabold leading-[1.06] text-[#351016] sm:text-5xl lg:text-6xl">
              {t.purpose.heading}
            </h2>
            <p className="text-lg font-medium leading-relaxed text-[#351016]/90 sm:text-xl">
              {t.purpose.lead}
            </p>
            <p className="max-w-xl text-base leading-relaxed text-[#351016]/75">
              {t.purpose.body}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[#A52E36]/25 pt-6 sm:grid-cols-3">
            {t.purpose.pillars.map((pillar, idx) => (
              <div
                key={pillar.title}
                className="rounded-2xl border border-[#A52E36]/20 bg-[#FFE5DE] p-4"
              >
                <span className="font-display text-xs font-bold tracking-widest text-[#A52E36]">
                  0{idx + 1}
                </span>
                <h3 className="mt-2 font-display text-sm font-bold text-[#351016]">
                  {pillar.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#351016]/75">
                  {pillar.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Scroll-Assembled Iris Flower */}
        <div className="flex flex-col items-center lg:col-span-6">
          <IrisFlowerAssembly triggerRef={sectionRef} />
          <p className="mt-4 text-center text-xs font-medium tracking-wide text-[#A52E36]">
            The Iris Emblem — Clarity assembling as you scroll
          </p>
        </div>
      </div>
    </section>
  )
}
