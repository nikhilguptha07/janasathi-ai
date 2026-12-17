import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface ActionButtonBaseProps {
  children: ReactNode
  className?: string
  strength?: number
  variant?: 'primary' | 'secondary' | 'navy' | 'dark' | 'ghost' | 'outline-dark'
  onClick?: () => void
  ariaLabel?: string
  'data-testid'?: string
}

interface ActionLinkProps extends ActionButtonBaseProps {
  to: string
  type?: never
  disabled?: never
}

interface ActionClickProps extends ActionButtonBaseProps {
  to?: never
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
}

export type MagneticButtonProps = ActionLinkProps | ActionClickProps

const VARIANT_CLASSES: Record<NonNullable<ActionButtonBaseProps['variant']>, string> = {
  primary:
    'bg-[#047857] text-[#F8FAFC] hover:bg-[#065F46] border border-transparent shadow-xs',
  secondary:
    'bg-[#F8FAFC] text-[#0B1528] hover:border-[#0B1528] hover:bg-[#0B1528]/[0.04] border border-[#0B1528]/20',
  navy:
    'bg-[#0B1528] text-[#F8FAFC] hover:bg-[#047857] border border-[#0B1528]',
  dark:
    'bg-[#047857] text-[#F8FAFC] hover:bg-[#0B1528] border border-transparent',
  ghost:
    'bg-transparent text-[#F8FAFC] hover:bg-[#F8FAFC]/10 border border-[#F8FAFC]/28',
  'outline-dark':
    'bg-[#F8FAFC] text-[#0B1528] hover:bg-[#0B1528] hover:text-[#F8FAFC] border border-[#0B1528]/22',
}

/**
 * Tactile action button with crisp 160ms directional micro-interaction and restrained press states.
 */
export function MagneticButton(props: MagneticButtonProps) {
  const {
    children,
    className = '',
    variant = 'primary',
    onClick,
    ariaLabel,
    'data-testid': dataTestId,
  } = props

  const classes = `group inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all duration-150 ease-out active:scale-[0.985] cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${className}`

  if ('to' in props && props.to !== undefined) {
    return (
      <Link to={props.to} onClick={onClick} aria-label={ariaLabel} data-testid={dataTestId} className={classes}>
        {children}
      </Link>
    )
  }

  return (
    <button
      type={props.type ?? 'button'}
      disabled={props.disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      data-testid={dataTestId}
      className={classes}
    >
      {children}
    </button>
  )
}
