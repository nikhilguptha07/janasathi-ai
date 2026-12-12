import type { ReactNode } from 'react'

function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

/**
 * Safely renders AI/RAG responses containing simple headings (###), bullet points (* / -),
 * and **bold** inline emphasis into clean structured typography without external parsers.
 */
export function FormattedProse({
  text,
  className = '',
}: {
  text: string
  className?: string
}) {
  const lines = text.split(/\r?\n/)

  return (
    <div className={`space-y-2 ${className}`}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim()
        if (!line) {
          return <div key={idx} className="h-1" aria-hidden="true" />
        }

        if (line.startsWith('### ') || line.startsWith('## ')) {
          const cleanHeading = line.replace(/^#{2,3}\s+/, '')
          return (
            <p key={idx} className="pt-1.5 font-display text-sm font-extrabold tracking-tight">
              {renderInlineBold(cleanHeading)}
            </p>
          )
        }

        if (/^[*-]\s+/.test(line)) {
          const itemText = line.replace(/^[*-]\s+/, '')
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-65" />
              <p className="leading-relaxed">{renderInlineBold(itemText)}</p>
            </div>
          )
        }

        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineBold(line)}
          </p>
        )
      })}
    </div>
  )
}
