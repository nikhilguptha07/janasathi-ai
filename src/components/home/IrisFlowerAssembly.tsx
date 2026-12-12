import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useMotionPreference } from '../../context/contextStore'

gsap.registerPlugin(ScrollTrigger)

interface IrisFlowerAssemblyProps {
  triggerRef: React.RefObject<HTMLElement | null>
}

/**
 * Bespoke animated Iris flower for Section 3.
 * Individual petals begin separated and converge reversibly on scroll.
 */
export function IrisFlowerAssembly({ triggerRef }: IrisFlowerAssemblyProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const { prefersReducedMotion } = useMotionPreference()

  useEffect(() => {
    const svg = svgRef.current
    const trigger = triggerRef.current
    if (!svg || !trigger || prefersReducedMotion) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger,
          start: 'top 78%',
          end: 'center 42%',
          scrub: 0.75,
        },
      })

      tl.fromTo(
        '.iris-petal-top',
        { y: -72, scale: 0.8, opacity: 0.3, transformOrigin: '50% 80%' },
        { y: 0, scale: 1, opacity: 1, ease: 'power2.out' },
        0,
      )
        .fromTo(
          '.iris-petal-left',
          { x: -62, y: -34, rotation: -22, opacity: 0.28, transformOrigin: '80% 70%' },
          { x: 0, y: 0, rotation: 0, opacity: 1, ease: 'power2.out' },
          0.04,
        )
        .fromTo(
          '.iris-petal-right',
          { x: 62, y: -34, rotation: 22, opacity: 0.28, transformOrigin: '20% 70%' },
          { x: 0, y: 0, rotation: 0, opacity: 1, ease: 'power2.out' },
          0.04,
        )
        .fromTo(
          '.iris-fall-left',
          { x: -52, y: 52, rotation: 18, opacity: 0.28, transformOrigin: '90% 10%' },
          { x: 0, y: 0, rotation: 0, opacity: 1, ease: 'power2.out' },
          0.08,
        )
        .fromTo(
          '.iris-fall-right',
          { x: 52, y: 52, rotation: -18, opacity: 0.28, transformOrigin: '10% 10%' },
          { x: 0, y: 0, rotation: 0, opacity: 1, ease: 'power2.out' },
          0.08,
        )
        .fromTo(
          '.iris-fall-center',
          { y: 68, scale: 0.8, opacity: 0.28, transformOrigin: '50% 15%' },
          { y: 0, scale: 1, opacity: 1, ease: 'power2.out' },
          0.1,
        )
        .fromTo(
          '.iris-stem',
          { scaleY: 0.2, opacity: 0.2, transformOrigin: '50% 0%' },
          { scaleY: 1, opacity: 1, ease: 'power2.out' },
          0.1,
        )
        .fromTo(
          '.iris-crest',
          { scale: 0, opacity: 0, transformOrigin: '50% 50%' },
          { scale: 1, opacity: 1, ease: 'back.out(1.6)' },
          0.35,
        )
    }, svg)

    return () => ctx.revert()
  }, [prefersReducedMotion, triggerRef])

  return (
    <div className="relative flex w-full items-center justify-center">
      <div className="relative flex aspect-square w-full max-w-[440px] items-center justify-center rounded-full border border-[#A52E36]/20 bg-[#FFE5DE] p-6 sm:p-10">
        {/* Subtle concentric botanical ring */}
        <div className="pointer-events-none absolute inset-6 rounded-full border border-dashed border-[#A52E36]/25" />

        <svg
          ref={svgRef}
          viewBox="0 0 360 360"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label="Animated Iris flower converging on scroll"
        >
          {/* Central stem & leaf sheath */}
          <g className="iris-stem">
            <path
              d="M180 198V326"
              stroke="#351016"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M180 284C156 272 138 250 130 226C149 235 167 254 180 284Z"
              fill="#A52E36"
              fillOpacity="0.28"
            />
            <path
              d="M180 296C204 284 222 262 230 238C211 247 193 266 180 296Z"
              fill="#A52E36"
              fillOpacity="0.28"
            />
          </g>

          {/* Left upper standard petal */}
          <g className="iris-petal-left">
            <path
              d="M84 96C80 142 110 176 168 186C156 138 128 106 84 96Z"
              fill="#A52E36"
            />
            <path
              d="M100 112C108 138 128 160 158 175"
              stroke="#FFE5DE"
              strokeWidth="1.5"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
          </g>

          {/* Right upper standard petal */}
          <g className="iris-petal-right">
            <path
              d="M276 96C280 142 250 176 192 186C204 138 232 106 276 96Z"
              fill="#A52E36"
            />
            <path
              d="M260 112C252 138 232 160 202 175"
              stroke="#FFE5DE"
              strokeWidth="1.5"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
          </g>

          {/* Center upright standard petal */}
          <g className="iris-petal-top">
            <path
              d="M180 34C144 82 138 136 180 182C222 136 216 82 180 34Z"
              fill="#351016"
            />
            <path
              d="M180 56V164"
              stroke="#FFB29D"
              strokeWidth="1.8"
              strokeOpacity="0.5"
              strokeLinecap="round"
            />
          </g>

          {/* Left drooping fall petal */}
          <g className="iris-fall-left">
            <path
              d="M174 188C118 190 70 222 64 268C106 272 146 244 174 196Z"
              fill="#E25454"
            />
            <path
              d="M156 206C128 218 102 238 86 254"
              stroke="#FFE5DE"
              strokeWidth="1.5"
              strokeOpacity="0.5"
              strokeLinecap="round"
            />
          </g>

          {/* Right drooping fall petal */}
          <g className="iris-fall-right">
            <path
              d="M186 188C242 190 290 222 296 268C254 272 214 244 186 196Z"
              fill="#E25454"
            />
            <path
              d="M204 206C232 218 258 238 274 254"
              stroke="#FFE5DE"
              strokeWidth="1.5"
              strokeOpacity="0.5"
              strokeLinecap="round"
            />
          </g>

          {/* Center lower fall petal */}
          <g className="iris-fall-center">
            <path
              d="M180 192C146 214 142 262 180 294C218 262 214 214 180 192Z"
              fill="#FF806A"
            />
            <path
              d="M180 206V270"
              stroke="#351016"
              strokeWidth="1.8"
              strokeOpacity="0.35"
              strokeLinecap="round"
            />
          </g>

          {/* Floral crest */}
          <g className="iris-crest">
            <circle cx="180" cy="186" r="14" fill="#FFB29D" />
            <circle cx="180" cy="186" r="7.5" fill="#351016" />
            <circle cx="180" cy="186" r="3" fill="#FF806A" />
          </g>
        </svg>
      </div>
    </div>
  )
}
