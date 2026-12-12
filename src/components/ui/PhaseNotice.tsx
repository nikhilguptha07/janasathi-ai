import { Info } from 'lucide-react'

interface PhaseNoticeProps {
  title?: string
  description: string
  surface?: 'cream' | 'dark' | 'light'
}

export function PhaseNotice({
  title = 'Transparency Notice',
  description,
  surface = 'cream',
}: PhaseNoticeProps) {
  const isDark = surface === 'dark'
  const containerClass = isDark
    ? 'border-[#FF806A] bg-[#FFE5DE]/[0.06] text-[#FFE5DE]'
    : 'border-[#A52E36] bg-[#FFB29D]/20 text-[#351016]'

  const textMuted = isDark ? 'text-[#FFB29D]' : 'text-[#351016]/85'
  const iconColor = isDark ? 'text-[#FF806A]' : 'text-[#A52E36]'

  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-r-2xl border-l-2 px-4 py-3.5 text-sm ${containerClass}`}
    >
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-display text-xs font-bold uppercase tracking-wider">{title}</p>
        <p className={`text-xs leading-relaxed sm:text-sm ${textMuted}`}>{description}</p>
      </div>
    </div>
  )
}
