import type { ReactNode } from 'react'

function renderInlineFormatted(text: string, isNavy: boolean): ReactNode[] {
  const tokenPattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g
  const parts = text.split(tokenPattern)
  const strongClass = isNavy ? 'font-semibold text-[#F8FAFC]' : 'font-semibold text-[#0B1528]'
  const linkClass = isNavy
    ? 'font-medium text-[#F8FAFC] underline decoration-[#047857] decoration-2 underline-offset-4 hover:text-[#F8FAFC]/85'
    : 'font-medium text-[#047857] underline decoration-[#047857]/40 underline-offset-4 hover:decoration-[#047857]'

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
  let listItems: string[] = []

  const flushList = (keyBase: string) => {
    if (listItems.length === 0) return
    blocks.push(
      <ul key={keyBase} className="my-2.5 space-y-1.5 pl-1">
        {listItems.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
            <span
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857]"
              aria-hidden="true"
            />
            <span>{renderInlineFormatted(item, isNavy)}</span>
          </li>
        ))}
      </ul>,
    )
    listItems = []
  }

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      flushList(`list-${index}`)
      return
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
      listItems.push(trimmed.slice(2).trim())
      return
    }
    flushList(`list-${index}`)
    blocks.push(
      <p key={`p-${index}`} className="leading-relaxed">
        {renderInlineFormatted(trimmed, isNavy)}
      </p>,
    )
  })
  flushList('list-end')

  return <div className={`space-y-2.5 ${className}`}>{blocks}</div>
}
