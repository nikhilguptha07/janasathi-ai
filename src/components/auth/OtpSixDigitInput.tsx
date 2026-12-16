import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'

interface OtpSixDigitInputProps {
  value: string
  onChange: (next: string) => void
  onComplete?: (code: string) => void
  disabled?: boolean
  invalid?: boolean
  ariaLabelPrefix?: string
  idPrefix?: string
}

const SLOTS = [0, 1, 2, 3, 4, 5] as const

/**
 * Accessible 6-slot verification code input matching Project Monolith's
 * 60:30:10 Porcelain/Navy/Emerald palette. Supports auto-progression,
 * multi-digit paste, arrow/backspace navigation, and SMS/email OTP autofill.
 */
export function OtpSixDigitInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  invalid = false,
  ariaLabelPrefix = 'Verification digit',
  idPrefix = 'otp-digit',
}: OtpSixDigitInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const normalized = value.replace(/\D/g, '').slice(0, 6)
  const chars = SLOTS.map((idx) => normalized[idx] ?? '')

  const focusSlot = (idx: number) => {
    const bounded = Math.max(0, Math.min(5, idx))
    inputRefs.current[bounded]?.focus()
    inputRefs.current[bounded]?.select()
  }

  const commitDigits = (nextRaw: string) => {
    const nextDigits = nextRaw.replace(/\D/g, '').slice(0, 6)
    onChange(nextDigits)
    if (nextDigits.length === 6 && onComplete) {
      onComplete(nextDigits)
    }
  }

  const handleSlotChange = (idx: number, rawInput: string) => {
    const cleaned = rawInput.replace(/\D/g, '')
    if (!cleaned) {
      const nextArr = [...chars]
      nextArr[idx] = ''
      commitDigits(nextArr.join(''))
      return
    }

    // Handle multi-character autofill or rapid paste into a single box
    if (cleaned.length > 1) {
      const padded = (normalized.slice(0, idx) + cleaned).slice(0, 6)
      commitDigits(padded)
      focusSlot(Math.min(5, padded.length - 1))
      return
    }

    const nextArr = [...chars]
    nextArr[idx] = cleaned[0]
    const merged = nextArr.join('')
    commitDigits(merged)
    if (idx < 5) {
      focusSlot(idx + 1)
    }
  }

  const handleKeyDown = (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      focusSlot(idx - 1)
      return
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      focusSlot(idx + 1)
      return
    }
    if (e.key === 'Backspace') {
      e.preventDefault()
      const nextArr = [...chars]
      if (nextArr[idx]) {
        nextArr[idx] = ''
        commitDigits(nextArr.join(''))
      } else if (idx > 0) {
        nextArr[idx - 1] = ''
        commitDigits(nextArr.join(''))
        focusSlot(idx - 1)
      }
      return
    }
    if (e.key === 'Home') {
      e.preventDefault()
      focusSlot(0)
      return
    }
    if (e.key === 'End') {
      e.preventDefault()
      focusSlot(5)
    }
  }

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    e.preventDefault()
    commitDigits(pasted)
    focusSlot(Math.min(5, Math.max(0, pasted.length - 1)))
  }

  return (
    <div
      role="group"
      aria-label="Six-digit verification code"
      className="grid grid-cols-6 gap-2 sm:gap-2.5"
    >
      {SLOTS.map((idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el
          }}
          id={`${idPrefix}-${idx + 1}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={idx === 0 ? 6 : 1}
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          disabled={disabled}
          aria-label={`${ariaLabelPrefix} ${idx + 1} of 6`}
          aria-invalid={invalid || undefined}
          value={chars[idx]}
          onChange={(e) => handleSlotChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={`h-13 w-full rounded-xl border bg-[#F8FAFC] text-center font-display text-xl font-bold tracking-tight text-[#0B1528] transition-[border-color,box-shadow,background-color] duration-150 focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 sm:h-14 sm:text-2xl ${
            invalid
              ? 'border-[#991B1B]/70 focus:border-[#991B1B] focus:ring-[3px] focus:ring-[#991B1B]/16'
              : chars[idx]
                ? 'border-[#047857]/60 bg-[#047857]/[0.03] focus:border-[#047857] focus:ring-[3px] focus:ring-[#047857]/18'
                : 'border-[#0B1528]/20 hover:border-[#0B1528]/38 focus:border-[#047857] focus:ring-[3px] focus:ring-[#047857]/18'
          }`}
        />
      ))}
    </div>
  )
}
