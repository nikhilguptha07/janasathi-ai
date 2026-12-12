import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useMotionPreference } from '../../context/contextStore'

interface MagneticBaseProps {
  children: ReactNode
  className?: string
  strength?: number
  variant?: 'primary' | 'secondary' | 'dark' | 'ghost' | 'outline-dark'
  onClick?: () => void
  ariaLabel?: string
}

interface MagneticLinkProps extends MagneticBaseProps {
  to: string
  type?: never
  disabled?: never
}

interface MagneticActionProps extends MagneticBaseProps {
  to?: never
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
}

export type MagneticButtonProps = MagneticLinkProps | MagneticActionProps

const VARIANT_CLASSES: Record<NonNullable<MagneticBaseProps['variant']>, string> = {
  primary:
    'bg-[#FF806A] text-[#351016] hover:bg-[#FFE5DE] border border-transparent',
  secondary:
    'bg-[#A52E36] text-[#FFE5DE] hover:bg-[#351016] border border-[#A52E36]',
  dark:
    'bg-[#351016] text-[#FFE5DE] hover:bg-[#A52E36] border border-[#351016]',
  ghost:
    'bg-transparent text-[#FFE5DE] hover:bg-[#A52E36]/25 border border-[#FFB29D]/40',
  'outline-dark':
    'bg-transparent text-[#351016] hover:bg-[#351016] hover:text-[#FFE5DE] border border-[#A52E36]/40',
}

export function MagneticButton(props: MagneticButtonProps) {
  const {
    children,
    className = '',
    strength = 0.26,
    variant = 'primary',
    onClick,
    ariaLabel,
  } = props

  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null)
  const { prefersReducedMotion } = useMotionPreference()

  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion) return
    if (window.matchMedia('(pointer: coarse)').matches) return

    const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' })

    const handleMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect()
      const relX = e.clientX - (rect.left + rect.width / 2)
      const relY = e.clientY - (rect.top + rect.height / 2)
      xTo(relX * strength)
      yTo(relY * strength)
    }

    const handleLeave = () => {
      xTo(0)
      yTo(0)
    }

    el.addEventListener('mousemove', handleMove)
    el.addEventListener('mouseleave', handleLeave)

    return () => {
      el.removeEventListener('mousemove', handleMove)
      el.removeEventListener('mouseleave', handleLeave)
      gsap.set(el, { clearProps: 'x,y' })
    }
  }, [prefersReducedMotion, strength])

  const classes = `inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-3 text-sm font-semibold tracking-wide transition-colors duration-200 cursor-pointer select-none ${VARIANT_CLASSES[variant]} ${className}`

  if ('to' in props && props.to !== undefined) {
    return (
      <Link
        ref={ref}
        to={props.to}
        onClick={onClick}
        aria-label={ariaLabel}
        className={classes}
      >
        {children}
      </Link>
    )
  }

  return (
    <button
      ref={ref}
      type={props.type ?? 'button'}
      disabled={props.disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={`${classes} disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {children}
    </button>
  )
}
