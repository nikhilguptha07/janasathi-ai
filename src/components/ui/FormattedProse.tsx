import type { ReactNode } from 'react'

function renderInlineFormatted(text: string, isNavy: boolean): ReactNode[] {
  const tokenPattern =
    /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s<>"')\]]+)/g
  const parts = text.split(tokenPattern)
  const strongClass = isNavy ? 'font-semibold text-[#F8FAFC]' : 'font-semibold text-[#0B1528]'
  const linkClass = isNavy
    ? 'font-medium text-[#F8FAFC] underline decoration-[#047857] decoration-2 underline-offset-4 hover:text-[#F8FAFC]/85 break-words'
    : 'font-medium text-[#047857] underline decoration-[#047857]/40 underline-offset-4 hover:decoration-[#047857] break-words'

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className={strongClass}>
          {part.slice(2, -2)}
        </strong>
      )
    }

    const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(part)
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {linkMatch[1]}
        </a>
      )
    }

    if (/^https?:\/\//.test(part)) {
      const trailingPunctMatch = /^(.+?)([.,;:!?]+)$/.exec(part)
      const url = trailingPunctMatch ? trailingPunctMatch[1] : part
      const suffix = trailingPunctMatch ? trailingPunctMatch[2] : ''
      return (
        <span key={idx}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            {url}
          </a>
          {suffix}
        </span>
      )
    }

    return part
  })
}

export function FormattedProse({
  text,
  className = '',
  tone = 'porcelain',
}: {
  text: string
  className?: string
  tone?: 'porcelain' | 'navy'
}) {
  const isNavy = tone === 'navy'
  const lines = text.split(/\r?\n/)
  const blocks: ReactNode[] = []
  let bulletItems: string[] = []
  let orderedItems: { num: string; body: string }[] = []

  const flushLists = (keyBase: string) => {
    if (bulletItems.length > 0) {
      blocks.push(
        <ul key={`${keyBase}-ul`} className="my-2.5 space-y-1.5 pl-1">
          {bulletItems.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">{renderInlineFormatted(item, isNavy)}</span>
            </li>
          ))}
        </ul>,
      )
      bulletItems = []
    }
    if (orderedItems.length > 0) {
      blocks.push(
        <ol key={`${keyBase}-ol`} className="my-2.5 space-y-1.5 pl-1">
          {orderedItems.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-[#047857]">
                {item.num}.
              </span>
              <span className="min-w-0 flex-1">{renderInlineFormatted(item.body, isNavy)}</span>
            </li>
          ))}
        </ol>,
      )
      orderedItems = []
    }
  }

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      flushLists(`list-${index}`)
      return
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed)
    if (headingMatch) {
      flushLists(`h-${index}`)
      const level = headingMatch[1].length
      const content = headingMatch[2].trim()
      const headingClass = isNavy
        ? level === 1
          ? 'font-display text-base font-extrabold text-[#F8FAFC] pt-1'
          : level === 2
            ? 'font-display text-sm font-bold text-[#34D399] pt-1'
            : 'font-display text-xs font-bold uppercase tracking-wider text-[#F8FAFC]/90 pt-0.5'
        : level === 1
          ? 'font-display text-base font-extrabold text-[#0B1528] pt-1'
          : level === 2
            ? 'font-display text-sm font-bold text-[#047857] pt-1'
            : 'font-display text-xs font-bold uppercase tracking-wider text-[#0B1528]/85 pt-0.5'
      blocks.push(
        <h4 key={`h-${index}`} className={headingClass}>
          {renderInlineFormatted(content, isNavy)}
        </h4>,
      )
      return
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
      if (orderedItems.length > 0) flushLists(`ol-switch-${index}`)
      bulletItems.push(trimmed.slice(2).trim())
      return
    }

    const orderedMatch = /^(\d+)\.\s+(.+)$/.exec(trimmed)
    if (orderedMatch) {
      if (bulletItems.length > 0) flushLists(`ul-switch-${index}`)
      orderedItems.push({ num: orderedMatch[1], body: orderedMatch[2].trim() })
      return
    }

    flushLists(`list-${index}`)
    blocks.push(
      <p key={`p-${index}`} className="leading-relaxed">
        {renderInlineFormatted(trimmed, isNavy)}
      </p>,
    )
  })
  flushLists('list-end')

  return <div className={`space-y-2.5 ${className}`}>{blocks}</div>
}
