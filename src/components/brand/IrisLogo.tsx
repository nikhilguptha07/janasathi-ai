interface IrisLogoProps {
  className?: string
  size?: number
  surface?: 'dark' | 'light'
}

/**
 * Minimal Iris flower emblem representing the JANASATHI AI brand identity.
 * Kept intentionally distinct from the abstract 3D AI intelligence sphere.
 */
export function IrisLogo({ className = '', size = 34, surface = 'dark' }: IrisLogoProps) {
  const outerPetal = surface === 'dark' ? '#FFE5DE' : '#351016'
  const lateralPetal = surface === 'dark' ? '#FFB29D' : '#A52E36'
  const fallPetal = surface === 'dark' ? '#E25454' : '#E25454'
  const crest = '#FF806A'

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
      <path
        d="M32 6C25.5 16 24 25.5 32 34C40 25.5 38.5 16 32 6Z"
        fill={outerPetal}
      />
      {/* Left & right lateral petals */}
      <path
        d="M13 18.5C13.5 27.5 19.5 34 29 36C26 27 21 21 13 18.5Z"
        fill={lateralPetal}
      />
      <path
        d="M51 18.5C50.5 27.5 44.5 34 35 36C38 27 43 21 51 18.5Z"
        fill={lateralPetal}
      />
      {/* Graceful paired fall petals */}
      <path
        d="M32 35.5C21.5 36.5 13 43.5 11.5 53C20.5 53 27.5 47 32 38.5C36.5 47 43.5 53 52.5 53C51 43.5 42.5 36.5 32 35.5Z"
        fill={fallPetal}
      />
      {/* Delicate central stem & coral crest */}
      <path
        d="M32 38V58"
        stroke={lateralPetal}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="34.5" r="3.4" fill={crest} />
    </svg>
  )
}
