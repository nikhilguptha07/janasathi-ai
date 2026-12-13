import type { ReactNode } from 'react'
import { AlertTriangle, Info } from 'lucide-react'

interface PhaseNoticeProps {
  title?: string
  description?: string
  children?: ReactNode
  surface?: 'porcelain' | 'navy' | 'cream' | 'light' | 'dark'
  tone?: 'info' | 'warning'
}

export function PhaseNotice({
  title = 'Transparency Notice',
  description,
  children,
  surface = 'porcelain',
  tone = 'info',
}: PhaseNoticeProps) {
  const isDark = surface === 'navy' || surface === 'dark'
  const Icon = tone === 'warning' ? AlertTriangle : Info
  const body = children ?? description

  const containerClass = isDark
    ? 'border-[#047857] bg-[#F8FAFC]/[0.06] text-[#F8FAFC]'
    : tone === 'warning'
      ? 'border-[#92400E]/60 bg-[#B45309]/[0.06] text-[#0B1528]'
      : 'border-[#047857]/75 bg-[#047857]/[0.055] text-[#0B1528]'

  const descClass = isDark ? 'text-[#F8FAFC]/80' : 'text-[#0B1528]/80'
  const iconClass = isDark
    ? 'text-[#F8FAFC]'
    : tone === 'warning'
      ? 'text-[#92400E]'
      : 'text-[#047857]'

  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-r-xl border-l-[3px] px-4 py-3 text-sm ${containerClass}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-display text-xs font-bold tracking-wide">{title}</p>
        <p className={`text-xs leading-relaxed sm:text-sm ${descClass}`}>{body}</p>
      </div>
    </div>
  )
}
