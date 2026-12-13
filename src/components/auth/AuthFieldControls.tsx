import { type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'

const BASE_INPUT_CLASS =
  'w-full min-h-[46px] rounded-xl border bg-[#F8FAFC] px-3.5 py-2.5 text-[15px] text-[#0B1528] placeholder:text-[#0B1528]/40 transition-[border-color,box-shadow,background-color] duration-200 focus:outline-none'

function getInputStateClass(invalid: boolean): string {
  if (invalid) {
    return 'border-[#991B1B]/65 hover:border-[#991B1B] focus:border-[#991B1B] focus:ring-[3px] focus:ring-[#991B1B]/15'
  }
  return 'border-[#0B1528]/18 hover:border-[#0B1528]/35 focus:border-[#047857] focus:ring-[3px] focus:ring-[#047857]/16'
}

interface AuthTextFieldProps {
  id: string
  label: string
  type?: 'text' | 'email'
  value: string
  onChange: (value: string) => void
  placeholder: string
  autoComplete?: string
  required?: boolean
  invalid?: boolean
}

export function AuthTextField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  required = false,
  invalid = false,
}: AuthTextFieldProps) {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value)
  }

  return (
    <div className="group">
      <label
        htmlFor={id}
        className="block text-[13px] font-semibold text-[#0B1528]/85 transition-colors duration-200 group-focus-within:text-[#047857]"
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className={`mt-1.5 ${BASE_INPUT_CLASS} ${getInputStateClass(invalid)}`}
      />
    </div>
  )
}

interface AuthPasswordFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  autoComplete: string
  showPassword: boolean
  onTogglePassword: () => void
  showAriaLabel: string
  hideAriaLabel: string
  minLength?: number
  invalid?: boolean
}

export function AuthPasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  showPassword,
  onTogglePassword,
  showAriaLabel,
  hideAriaLabel,
  minLength,
  invalid = false,
}: AuthPasswordFieldProps) {
  return (
    <div className="group">
      <label
        htmlFor={id}
        className="block text-[13px] font-semibold text-[#0B1528]/85 transition-colors duration-200 group-focus-within:text-[#047857]"
      >
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={showPassword ? 'text' : 'password'}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          aria-invalid={invalid || undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${BASE_INPUT_CLASS} pr-11 ${getInputStateClass(invalid)}`}
        />
        <button
          type="button"
          onClick={onTogglePassword}
          aria-label={showPassword ? hideAriaLabel : showAriaLabel}
          aria-pressed={showPassword}
          className={`absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] cursor-pointer ${
            showPassword
              ? 'bg-[#047857]/10 text-[#047857]'
              : 'text-[#0B1528]/55 hover:bg-[#0B1528]/[0.06] hover:text-[#0B1528]'
          }`}
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  )
}

export function AuthErrorAlert({ message }: { message: string }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-[#991B1B]/30 bg-[#991B1B]/[0.055] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#991B1B]"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#991B1B]" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

interface AuthFormFooterProps {
  promptText: string
  switchLinkText: string
  switchTo: '/login' | '/register'
  guestLabel: string
  onGuestExplore: () => void
  privacyNote: string
  privacyPolicyLabel: string
}

export function AuthFormFooter({
  promptText,
  switchLinkText,
  switchTo,
  guestLabel,
  onGuestExplore,
  privacyNote,
  privacyPolicyLabel,
}: AuthFormFooterProps) {
  return (
    <div className="mt-5 space-y-3.5">
      <p className="text-center text-xs text-[#0B1528]/72">
        {promptText}{' '}
        <Link
          to={switchTo}
          state={{ skipIrisGenesis: true }}
          className="font-semibold text-[#047857] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] rounded-xs"
        >
          {switchLinkText}
        </Link>
      </p>

      <div className="relative flex items-center py-0.5" aria-hidden="true">
        <div className="flex-grow border-t border-[#0B1528]/10" />
        <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-[#0B1528]/42">
          or
        </span>
        <div className="flex-grow border-t border-[#0B1528]/10" />
      </div>

      <button
        type="button"
        onClick={onGuestExplore}
        className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#0B1528]/16 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0B1528] transition-colors duration-150 hover:border-[#047857] hover:bg-[#047857]/[0.05] hover:text-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] cursor-pointer"
      >
        <span>{guestLabel}</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <p className="flex items-start gap-2 pt-1 text-[11px] leading-relaxed text-[#0B1528]/62">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
        <span>
          {privacyNote}{' '}
          <Link
            to="/privacy"
            className="whitespace-nowrap font-semibold text-[#0B1528]/80 underline underline-offset-2 hover:text-[#047857]"
          >
            {privacyPolicyLabel}
          </Link>
        </span>
      </p>
    </div>
  )
}
