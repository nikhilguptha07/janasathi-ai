import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useMotionPreference } from '../../context/contextStore'

interface MagneticBaseProps {
  children: ReactNode
  className?: string
  strength?: number
  variant?: 'primary' | 'secondary' | 'navy' | 'dark' | 'ghost' | 'outline-dark'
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
    'bg-[#047857] text-[#F8FAFC] hover:bg-[#047857]/90 border border-transparent shadow-xs',
  secondary:
    'bg-[#F8FAFC] text-[#0B1528] hover:border-[#0B1528] hover:bg-[#0B1528]/[0.04] border border-[#0B1528]/25',
  navy:
    'bg-[#0B1528] text-[#F8FAFC] hover:bg-[#047857] border border-[#0B1528]',
  dark:
    'bg-[#047857] text-[#F8FAFC] hover:bg-[#0B1528] border border-transparent',
  ghost:
    'bg-transparent text-[#F8FAFC] hover:bg-[#F8FAFC]/10 border border-[#F8FAFC]/30',
  'outline-dark':
    'bg-[#F8FAFC] text-[#0B1528] hover:bg-[#0B1528] hover:text-[#F8FAFC] border border-[#0B1528]/25',
}

export function MagneticButton(props: MagneticButtonProps) {
  const {
    children,
    className = '',
    strength = 0.16,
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

    const xTo = gsap.quickTo(el, 'x', { duration: 0.22, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.22, ease: 'power3.out' })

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

  const classes = `inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors duration-200 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${className}`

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
      className={classes}
    >
      {children}
    </button>
  )
}
