import { useId } from 'react'

/**
 * Botanical Engraved Iris System for JANASATHI AI v2.
 * Derived directly from the original IrisLogo geometry (central upright crest,
 * paired lateral wings, emerald lower falls, stem, and circular core focal point)
 * rendered with currency-style contour hatching and restrained linework.
 */

interface EngravedIrisProps {
  className?: string
  surface?: 'navy' | 'porcelain'
  accentOpacity?: number
}

export function EngravedIrisSpecimen({
  className = '',
  surface = 'navy',
  accentOpacity = 1,
}: EngravedIrisProps) {
  const uid = useId().replace(/:/g, '')
  const isDark = surface === 'navy'
  const primaryStroke = isDark ? '#F8FAFC' : '#0B1528'
  const emeraldStroke = isDark ? '#34D399' : '#047857'
  const fillPrimary = isDark ? '#F8FAFC' : '#0B1528'

  return (
    <svg
      viewBox="0 0 360 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ opacity: accentOpacity }}
    >
      <defs>
        <pattern
          id={`${uid}-hatch`}
          width="6"
          height="6"
          patternTransform="rotate(28)"
          patternUnits="userSpaceOnUse"
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="6"
            stroke={primaryStroke}
            strokeOpacity={isDark ? '0.16' : '0.12'}
            strokeWidth="0.9"
          />
        </pattern>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#047857" stopOpacity={isDark ? '0.26' : '0.12'} />
          <stop offset="65%" stopColor="#047857" stopOpacity={isDark ? '0.07' : '0.03'} />
          <stop offset="100%" stopColor={isDark ? '#0B1528' : '#F8FAFC'} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Atmospheric compass glow & datum axis */}
      <circle cx="180" cy="188" r="168" fill={`url(#${uid}-aura)`} />
      <circle
        cx="180"
        cy="188"
        r="146"
        stroke={primaryStroke}
        strokeOpacity={isDark ? '0.1' : '0.09'}
        strokeWidth="0.9"
        strokeDasharray="3 5"
      />
      <circle
        cx="180"
        cy="188"
        r="112"
        stroke={emeraldStroke}
        strokeOpacity={isDark ? '0.25' : '0.22'}
        strokeWidth="0.85"
      />
      <line
        x1="180"
        y1="14"
        x2="180"
        y2="386"
        stroke={primaryStroke}
        strokeOpacity={isDark ? '0.11' : '0.1'}
        strokeWidth="0.9"
      />

      {/* Upright Central Standard Petal (Engraved Fill + Parallel Vein Ribs) */}
      <path
        d="M180 28 C134 94 126 154 180 202 C234 154 226 94 180 28 Z"
        fill={fillPrimary}
        fillOpacity={isDark ? '0.08' : '0.045'}
        stroke={primaryStroke}
        strokeOpacity={isDark ? '0.78' : '0.72'}
        strokeWidth="1.35"
      />
      <path
        d="M180 34 C143 96 138 148 180 194 C222 148 217 96 180 34 Z"
        fill={`url(#${uid}-hatch)`}
        stroke={primaryStroke}
        strokeOpacity="0.28"
        strokeWidth="0.85"
      />
      <path
        d="M180 42 C156 100 153 145 180 186 M180 42 C204 100 207 145 180 186 M180 56 V192"
        stroke={emeraldStroke}
        strokeOpacity={isDark ? '0.45' : '0.35'}
        strokeWidth="0.9"
      />

      {/* Left Lateral Wing Petal */}
      <path
        d="M52 104 C56 164 98 206 162 216 C144 158 108 120 52 104 Z"
        fill={`url(#${uid}-hatch)`}
        stroke={primaryStroke}
        strokeOpacity={isDark ? '0.68' : '0.64'}
        strokeWidth="1.25"
      />
      <path
        d="M66 116 C86 152 114 182 152 206 M74 134 C98 160 124 182 148 200"
        stroke={primaryStroke}
        strokeOpacity={isDark ? '0.32' : '0.28'}
        strokeWidth="0.8"
      />

      {/* Right Lateral Wing Petal */}
      <path
        d="M308 104 C304 164 262 206 198 216 C216 158 252 120 308 104 Z"
        fill={`url(#${uid}-hatch)`}
        stroke={primaryStroke}
        strokeOpacity={isDark ? '0.68' : '0.64'}
        strokeWidth="1.25"
      />
      <path
        d="M294 116 C274 152 246 182 208 206 M286 134 C262 160 236 182 212 200"
        stroke={primaryStroke}
        strokeOpacity={isDark ? '0.32' : '0.28'}
        strokeWidth="0.8"
      />

      {/* Lower Paired Falls — Rich Emerald Engraved Architecture */}
      <path
        d="M180 212 C114 218 60 264 46 326 C106 326 150 288 180 232 C210 288 254 326 314 326 C300 264 246 218 180 212 Z"
        fill="#047857"
        fillOpacity={isDark ? '0.32' : '0.16'}
        stroke={emeraldStroke}
        strokeOpacity={isDark ? '0.92' : '0.88'}
        strokeWidth="1.45"
      />
      {/* Botanical parallel engraving ribs across lower falls */}
      <path
        d="M174 224 C122 234 78 272 64 316 M168 232 C126 246 92 280 80 314 M160 242 C130 260 106 286 98 310"
        stroke={emeraldStroke}
        strokeOpacity={isDark ? '0.52' : '0.45'}
        strokeWidth="0.85"
      />
      <path
        d="M186 224 C238 234 282 272 296 316 M192 232 C234 246 268 280 280 314 M200 242 C230 260 254 286 262 310"
        stroke={emeraldStroke}
        strokeOpacity={isDark ? '0.52' : '0.45'}
        strokeWidth="0.85"
      />

      {/* Stem & Subtle Grounding Leaves */}
      <path
        d="M180 230 V372 M180 330 C162 312 146 296 132 290 M180 342 C198 324 214 308 228 302"
        stroke={primaryStroke}
        strokeOpacity={isDark ? '0.58' : '0.55'}
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Emblem Core Aperture */}
      <circle
        cx="180"
        cy="208"
        r="16"
        fill={isDark ? '#0B1528' : '#F8FAFC'}
        stroke={emeraldStroke}
        strokeWidth="1.5"
      />
      <circle cx="180" cy="208" r="8" fill="#047857" />
      <circle cx="180" cy="208" r="3" fill="#F8FAFC" />
    </svg>
  )
}

export function EngravedCornerFlourish({
  surface = 'porcelain',
  className = '',
}: {
  surface?: 'navy' | 'porcelain'
  className?: string
}) {
  const stroke = surface === 'navy' ? '#F8FAFC' : '#0B1528'
  const emerald = surface === 'navy' ? '#34D399' : '#047857'
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M120 12 C76 16 40 42 22 96 M120 34 C86 38 58 60 44 102"
        stroke={stroke}
        strokeOpacity="0.16"
        strokeWidth="1"
      />
      <path
        d="M108 4 C102 30 84 48 56 54 C64 28 82 12 108 4 Z"
        stroke={emerald}
        strokeOpacity="0.38"
        strokeWidth="1"
      />
      <circle cx="108" cy="12" r="2.5" fill={emerald} fillOpacity="0.65" />
    </svg>
  )
}

export function BotanicalDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-[#0B1528]/12" />
      <svg width="24" height="18" viewBox="0 0 24 18" fill="none">
        <path
          d="M12 2 C9.5 6 9.5 10 12 13 C14.5 10 14.5 6 12 2 Z"
          stroke="#0B1528"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
        <path
          d="M12 13 C8.5 13.5 6 15.5 5.5 17.5 M12 13 C15.5 13.5 18 15.5 18.5 17.5"
          stroke="#047857"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx="12" cy="13" r="1.5" fill="#047857" />
      </svg>
      <div className="h-px flex-1 bg-[#0B1528]/12" />
    </div>
  )
}
