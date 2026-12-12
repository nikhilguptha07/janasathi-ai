import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Registers a clean one-shot mask & vertical reveal on a homepage section container,
 * preserving full initial visibility when prefers-reduced-motion is enabled.
 */
export function registerSectionMaskReveal(
  section: HTMLElement | null,
  targetSelector: string,
  reducedMotion: boolean,
): gsap.Context | null {
  if (!section || reducedMotion) return null

  return gsap.context(() => {
    const targets = section.querySelectorAll(targetSelector)
    if (targets.length === 0) return

    gsap.fromTo(
      targets,
      { clipPath: 'inset(6% 0% 0% 0%)', opacity: 0.35, y: 22 },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        opacity: 1,
        y: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 82%',
          once: true,
        },
      },
    )
  }, section)
}
