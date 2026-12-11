import { Info } from 'lucide-react'

interface PhaseNoticeProps {
  title?: string
  description: string
  surface?: 'dark' | 'light'
}

export function PhaseNotice({
  title = 'Phase 1 Frontend Preview',
  description,
  surface = 'dark',
}: PhaseNoticeProps) {
  const containerClass =
    surface === 'dark'
      ? 'border-[#A52E36]/60 bg-[#351016]/80 text-[#FFE5DE]'
      : 'border-[#A52E36]/35 bg-[#FFE5DE] text-[#351016]'

  const textMuted = surface === 'dark' ? 'text-[#FFB29D]' : 'text-[#A52E36]'

  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm ${containerClass}`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FF806A]" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-semibold tracking-tight">{title}</p>
        <p className={`leading-relaxed ${textMuted}`}>{description}</p>
      </div>
    </div>
  )
}
