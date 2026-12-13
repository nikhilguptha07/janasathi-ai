import { useId } from 'react'

/**
 * Architectural sculptural installation derived mathematically from the
 * original `IrisLogo` geometry (`viewBox="0 0 64 64"` paths extrapolated
 * into layered matte Navy and tonal Emerald architectural surfaces with
 * subtle overhead grazing highlights and restrained drop shadows).
 */
export function IrisGatewayArchitecturalRelief({ compact = false }: { compact?: boolean }) {
  const uid = useId().replace(/:/g, '')

  return (
    <svg
      aria-hidden="true"
      viewBox={compact ? '0 80 640 420' : '0 0 640 880'}
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
    >
      <defs>
        {/* Matte architectural Navy monolith gradients (30% dark system) */}
        <linearGradient id={`${uid}-slate-deep`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#14294A" />
          <stop offset="55%" stopColor="#0E1D36" />
          <stop offset="100%" stopColor="#091222" />
        </linearGradient>

        <linearGradient id={`${uid}-slate-wing`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#183056" />
          <stop offset="65%" stopColor="#0E1E38" />
          <stop offset="100%" stopColor="#0B1528" />
        </linearGradient>

        {/* Tonal Emerald sculptural planes derived cleanly from #047857 + #0B1528 */}
        <linearGradient id={`${uid}-emerald-fall-outer`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#065F46" stopOpacity="0.92" />
          <stop offset="60%" stopColor="#053E31" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#072227" stopOpacity="0.98" />
        </linearGradient>

        <linearGradient id={`${uid}-emerald-fall-inner`} x1="0" y1="0.1" x2="0.9" y2="0.95">
          <stop offset="0%" stopColor="#047857" stopOpacity="0.88" />
          <stop offset="55%" stopColor="#064E3B" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#091D2C" stopOpacity="0.98" />
        </linearGradient>

        {/* Subtle overhead directional lighting cone */}
        <radialGradient id={`${uid}-ambient-light`} cx="0.62" cy="0.22" r="0.68">
          <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.065" />
          <stop offset="45%" stopColor="#047857" stopOpacity="0.055" />
          <stop offset="100%" stopColor="#0B1528" stopOpacity="0" />
        </radialGradient>

        {/* Precision specular hairline strokes */}
        <linearGradient id={`${uid}-edge-porcelain`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.24" />
          <stop offset="50%" stopColor="#F8FAFC" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#047857" stopOpacity="0.02" />
        </linearGradient>

        <linearGradient id={`${uid}-edge-emerald`} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.18" />
          <stop offset="35%" stopColor="#047857" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#047857" stopOpacity="0.05" />
        </linearGradient>

        {/* Restrained architectural cast shadow */}
        <filter id={`${uid}-cast-shadow`} x="-12%" y="-12%" width="124%" height="128%">
          <feDropShadow dx="-8" dy="18" stdDeviation="16" floodColor="#040812" floodOpacity="0.52" />
        </filter>
      </defs>

      {/* Directional architectural ambient wash */}
      <rect x="0" y="0" width="640" height="880" fill={`url(#${uid}-ambient-light)`} />

      {/* Plumb datum axis derived from Iris stem (M32 38 V58) */}
      <line
        x1="468"
        y1="0"
        x2="468"
        y2="880"
        stroke="#F8FAFC"
        strokeOpacity="0.055"
        strokeWidth="1"
      />
      <circle
        cx="468"
        cy="392"
        r="118"
        stroke="#F8FAFC"
        strokeOpacity="0.045"
        strokeWidth="1"
        fill="none"
      />

      {/* Plane 1 (Deep Vault Backing Wing): Right lateral Iris wing scaled as architectural canopy */}
      <path
        d="M640 -20 C515 95 452 248 468 418 C525 322 586 246 640 202 Z"
        fill={`url(#${uid}-slate-wing)`}
        stroke={`url(#${uid}-edge-porcelain)`}
        strokeWidth="1"
        filter={`url(#${uid}-cast-shadow)`}
      />

      {/* Plane 2 (Monumental Upright Crest): Central Iris standard petal (M32 6 C25.5 16 24 25.5 32 34...) */}
      <path
        d="M468 48 C356 205 332 360 468 492 C586 368 574 205 468 48 Z"
        fill={`url(#${uid}-slate-deep)`}
        stroke={`url(#${uid}-edge-porcelain)`}
        strokeWidth="1.1"
        filter={`url(#${uid}-cast-shadow)`}
      />

      {/* Plane 3 (Left Lateral Wing Cantilever): Paired Iris wing blade sweeping diagonally down-right */}
      <path
        d="M92 162 C110 304 226 408 424 446 C366 300 258 204 92 162 Z"
        fill={`url(#${uid}-slate-wing)`}
        stroke={`url(#${uid}-edge-porcelain)`}
        strokeWidth="1.1"
        filter={`url(#${uid}-cast-shadow)`}
      />

      {/* Plane 4 (Lower Outer Emerald Fall Arch): Extrapolated from Iris paired falls */}
      <path
        d="M640 442 C412 454 218 564 142 880 L640 880 Z"
        fill={`url(#${uid}-emerald-fall-outer)`}
        stroke={`url(#${uid}-edge-emerald)`}
        strokeWidth="1.2"
        filter={`url(#${uid}-cast-shadow)`}
      />

      {/* Plane 5 (Foreground Paired Emerald Threshold Wing): Precision miter cut */}
      <path
        d="M-40 658 C164 624 348 538 468 428 C538 568 588 712 584 880 L-40 880 Z"
        fill={`url(#${uid}-emerald-fall-inner)`}
        stroke={`url(#${uid}-edge-emerald)`}
        strokeWidth="1.2"
        filter={`url(#${uid}-cast-shadow)`}
      />

      {/* Plane 6 (Front Matte Basalt Footing) */}
      <path
        d="M-20 880 C162 720 356 672 560 880 Z"
        fill="#0B1528"
        fillOpacity="0.88"
        stroke="#F8FAFC"
        strokeOpacity="0.08"
        strokeWidth="1"
      />

      {/* Keystone Focal Aperture centered at Iris coordinate junction */}
      <circle
        cx="468"
        cy="428"
        r="24"
        fill="#0B1528"
        stroke="#047857"
        strokeOpacity="0.65"
        strokeWidth="1.5"
      />
      <circle cx="468" cy="428" r="9" fill="#047857" />
      <circle cx="468" cy="428" r="3.5" fill="#F8FAFC" fillOpacity="0.92" />
    </svg>
  )
}
