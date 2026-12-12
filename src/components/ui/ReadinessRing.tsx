interface ReadinessRingProps {
  percentage: number
  surface?: 'navy' | 'porcelain'
  size?: 'md' | 'lg'
  label?: string
}

const TICK_ANGLES = Array.from({ length: 12 }, (_, idx) => idx * 30)

/**
 * Shared radial readiness indicator with subtle perimeter calibration ticks and accessible contrast
 * parameterized for both dark midnight navy and porcelain light surfaces.
 */
export function ReadinessRing({
  percentage,
  surface = 'porcelain',
  size = 'lg',
  label = 'Ready',
}: ReadinessRingProps) {
  const safePct = Math.max(0, Math.min(100, Math.round(percentage)))
  const radius = 43
  const circumference = 2 * Math.PI * radius
  const strokeOffset = circumference - (safePct / 100) * circumference

  const sizeClass = size === 'lg' ? 'h-40 w-40' : 'h-32 w-32'
  const isNavy = surface === 'navy'
  const trackStroke = isNavy ? 'rgba(248, 250, 252, 0.16)' : 'rgba(11, 21, 40, 0.12)'
  const tickStroke = isNavy ? 'rgba(248, 250, 252, 0.25)' : 'rgba(11, 21, 40, 0.2)'
  const activeStroke = isNavy ? '#047857' : '#047857'

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-full ${sizeClass}`}
      style={{
        background: isNavy
          ? 'radial-gradient(circle, rgba(4, 120, 87, 0.22) 0%, rgba(11, 21, 40, 0) 72%)'
          : 'radial-gradient(circle, rgba(4, 120, 87, 0.09) 0%, rgba(248, 250, 252, 0) 72%)',
      }}
    >
      <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90" aria-hidden="true">
        {TICK_ANGLES.map((deg) => {
          const rad = (deg * Math.PI) / 180
          const x1 = 56 + Math.cos(rad) * 51
          const y1 = 56 + Math.sin(rad) * 51
          const x2 = 56 + Math.cos(rad) * 54
          const y2 = 56 + Math.sin(rad) * 54
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={tickStroke}
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          )
        })}

        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke={trackStroke}
          strokeWidth="8.5"
        />

        {isNavy && safePct > 0 && (
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="color-mix(in srgb, #047857 52%, #F8FAFC 48%)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
            opacity="0.35"
            className="transition-all duration-500"
          />
        )}

        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke={isNavy ? 'color-mix(in srgb, #047857 56%, #F8FAFC 44%)' : activeStroke}
          strokeWidth="8.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeOffset}
          className="transition-all duration-500"
        />
      </svg>

      <div className="absolute text-center">
        <span
          className={`block font-display text-3xl font-extrabold tabular-nums ${
            isNavy ? 'text-[#F8FAFC]' : 'text-[#0B1528]'
          }`}
        >
          {safePct}%
        </span>
        <span
          className={`mt-0.5 block text-xs font-semibold ${
            isNavy ? 'text-[#F8FAFC]/70' : 'text-[#0B1528]/65'
          }`}
        >
          {label}
        </span>
      </div>
    </div>
  )
}
