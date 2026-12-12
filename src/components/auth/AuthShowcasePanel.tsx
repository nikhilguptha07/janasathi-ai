import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { IrisLogo } from '../brand/IrisLogo'
import { StatusBadge } from '../ui/StatusBadge'

interface AuthShowcasePanelProps {
  badgeText: string
  heading: string
  description: string
  guestNote: string
  guestButtonLabel: string
  onGuestContinue: () => void
  glowAlignment?: 'left' | 'right'
}

/**
 * Shared Midnight Navy split showcase panel for Login and Registration pages.
 * Renders the sculptural emerald Iris framelessly on atmospheric lighting without spinning ring chrome.
 */
export function AuthShowcasePanel({
  badgeText,
  heading,
  description,
  guestNote,
  guestButtonLabel,
  onGuestContinue,
  glowAlignment = 'left',
}: AuthShowcasePanelProps) {
  return (
    <div className="hairline-grid-dark relative flex flex-col justify-between overflow-hidden bg-[#0B1528] px-6 py-10 text-[#F8FAFC] sm:px-10 lg:col-span-5 lg:min-h-[calc(100vh-4.25rem)] lg:px-12 lg:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            glowAlignment === 'right'
              ? 'radial-gradient(circle at 68% 34%, rgba(4, 120, 87, 0.25) 0%, rgba(11, 21, 40, 0) 64%)'
              : 'radial-gradient(circle at 32% 34%, rgba(4, 120, 87, 0.25) 0%, rgba(11, 21, 40, 0) 64%)',
        }}
      />

      <div className="relative z-10">
        <Link to="/" className="inline-flex items-center gap-2.5 text-[#F8FAFC] lg:hidden">
          <IrisLogo size={34} surface="navy" />
          <span className="font-display text-sm font-bold tracking-[0.08em]">JANASATHI AI</span>
        </Link>

        {/* Frameless Luminous Sculptural Iris Artwork */}
        <div className="mt-4 hidden lg:flex lg:justify-center">
          <div className="relative h-72 w-72 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(4, 120, 87, 0.28) 0%, rgba(11, 21, 40, 0) 70%)',
              }}
            />
            <img
              src="/assets/visuals/sculptural-iris.webp"
              alt="JANASATHI AI sculptural translucent emerald iris artwork"
              className="relative z-10 h-full w-full object-contain mix-blend-lighten"
              style={{
                WebkitMaskImage:
                  'radial-gradient(circle, black 50%, rgba(0,0,0,0.85) 68%, transparent 92%)',
                maskImage:
                  'radial-gradient(circle, black 50%, rgba(0,0,0,0.85) 68%, transparent 92%)',
              }}
            />
          </div>
        </div>

        <div className="mt-6 lg:mt-2">
          <StatusBadge tone="emerald">{badgeText}</StatusBadge>
          <h1 className="mt-4 font-editorial text-4xl font-bold leading-tight text-[#F8FAFC] sm:text-5xl">
            {heading}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#F8FAFC]/80">
            {description}
          </p>
        </div>
      </div>

      <div className="relative z-10 mt-8 border-t border-[#F8FAFC]/12 pt-6">
        <p className="text-sm leading-relaxed text-[#F8FAFC]/70">
          {guestNote}
        </p>
        <button
          type="button"
          onClick={onGuestContinue}
          className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#F8FAFC]/25 px-5 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#047857] hover:bg-[#047857] cursor-pointer"
        >
          <span>{guestButtonLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
