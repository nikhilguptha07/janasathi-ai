interface IrisLogoProps {
  className?: string
  size?: number
  surface?: 'navy' | 'porcelain' | 'dark' | 'light'
  variant?: 'navy' | 'porcelain' | 'dark' | 'light'
}

/**
 * Architectural Iris emblem engineered strictly from the 3 approved tokens:
 * Royal Midnight Navy (#0B1528), Porcelain White (#F8FAFC), and Rich Emerald (#047857).
 */
export function IrisLogo({
  className = '',
  size = 34,
  surface = 'navy',
  variant,
}: IrisLogoProps) {
  const activeSurface = variant ?? surface
  const isDarkBg = activeSurface === 'navy' || activeSurface === 'dark'
  const primaryPetal = isDarkBg ? '#F8FAFC' : '#0B1528'
  const wingOpacity = isDarkBg ? 0.72 : 0.78
  const emerald = '#047857'
  const coreDot = isDarkBg ? '#F8FAFC' : '#F8FAFC'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Central upright standard petal */}
      <path d="M32 6C25.5 16 24 25.5 32 34C40 25.5 38.5 16 32 6Z" fill={primaryPetal} />
      {/* Paired lateral wing petals */}
      <path
        d="M13 18.5C13.5 27.5 19.5 34 29 36C26 27 21 21 13 18.5Z"
        fill={primaryPetal}
        fillOpacity={wingOpacity}
      />
      <path
        d="M51 18.5C50.5 27.5 44.5 34 35 36C38 27 43 21 51 18.5Z"
        fill={primaryPetal}
        fillOpacity={wingOpacity}
      />
      {/* Rich Emerald paired lower falls */}
      <path
        d="M32 35.5C21.5 36.5 13 43.5 11.5 53C20.5 53 27.5 47 32 38.5C36.5 47 43.5 53 52.5 53C51 43.5 42.5 36.5 32 35.5Z"
        fill={emerald}
      />
      {/* Stem & crisp core focal dot */}
      <path
        d="M32 38V58"
        stroke={primaryPetal}
        strokeOpacity={0.65}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="34.5" r="4.4" fill={emerald} />
      <circle cx="32" cy="34.5" r="2" fill={coreDot} />
    </svg>
  )
}
