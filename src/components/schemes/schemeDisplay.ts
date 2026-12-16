import type { SupportedLanguage } from '../../types'

export interface ConciseBenefitResult {
  text: string
  hasDetailsCaveat: boolean
  usedFallback: boolean
}

export interface StudentDeadlineResult {
  text: string
  status: 'open' | 'unconfirmed' | 'closed'
}

export function formatDirectorySummary(raw?: string | null): string {
  if (!raw || !raw.trim()) return ''
  return raw
    .replace(
      /\s*\([^)]*(?:\.pdf|myscheme\.gov\.in|scholarships\.gov\.in|jnanabhumi\.ap\.gov\.in)[^)]*\)/gi,
      '',
    )
    .replace(/\s*(?:Official\s+)?[Gg]uidelines?\s+PDF:.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function extractDirectoryBenefitSource(raw?: string | null): string {
  if (!raw || !raw.trim()) return ''
  return raw
    .replace(/\s*Guidelines?:.*$/i, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Produces a concise verified benefit summary for scholarship cards without truncating
 * on common abbreviations like "Rs." or dropping important qualifiers.
 */
export function formatConciseDirectoryBenefit(
  raw: string | undefined | null,
  seeDetailsLabel: string,
): ConciseBenefitResult {
  const cleaned = extractDirectoryBenefitSource(raw)
  if (!cleaned) {
    return { text: seeDetailsLabel, hasDetailsCaveat: false, usedFallback: true }
  }

  const hasCurrencyOrAmount = /(?:₹|Rs\.?\s*\d)/i.test(cleaned)
  const isPurelyVariableProse = /\b(?:vary by|varies by|per State Government guidelines)\b/i.test(
    cleaned,
  )
  if (!hasCurrencyOrAmount && isPurelyVariableProse) {
    return { text: seeDetailsLabel, hasDetailsCaveat: true, usedFallback: true }
  }

  const hasCaveat = /\b(?:subject to|up to|max|earmarked|varies|attend|maintenance)\b/i.test(cleaned)
  if (cleaned.length <= 145) {
    return { text: cleaned, hasDetailsCaveat: hasCaveat, usedFallback: false }
  }

  const ABBR_SENTINEL = '___ABBR_SP___'
  const protectedText = cleaned.replace(
    /\b(Rs|No|Govt|Dept|Prof|Dr|Mr|Ms)\.\s+/gi,
    `$1.${ABBR_SENTINEL}`,
  )
  const firstClause = (protectedText.split(/\.\s+/)[0] ?? protectedText)
    .replaceAll(ABBR_SENTINEL, ' ')
    .trim()
  if (firstClause.length <= 195) {
    return {
      text: firstClause.endsWith('.') ? firstClause : `${firstClause}.`,
      hasDetailsCaveat: true,
      usedFallback: false,
    }
  }

  return { text: seeDetailsLabel, hasDetailsCaveat: true, usedFallback: true }
}

/**
 * Separates the student-facing application deadline from institutional/DNO verification dates
 * while keeping full schedule strings inside Scheme Details.
 */
export function formatStudentDeadline(
  raw: string | undefined | null,
  labels: {
    notConfirmed: string
    closed: string
  },
  _language?: SupportedLanguage,
): StudentDeadlineResult {
  const value = (raw || '').trim()
  if (
    !value ||
    /^(?:unknown|varies|tbd|not confirmed)/i.test(value) ||
    /\b(?:unknown|varies by state|not published|see official portal)\b/i.test(value)
  ) {
    return { text: labels.notConfirmed, status: 'unconfirmed' }
  }

  const beforeSemis = value.split(';')[0]?.trim() || value
  if (/\b(?:student\s+application(?:s)?\s+)?closed\b/i.test(beforeSemis) && !/\bopen\b/i.test(beforeSemis)) {
    const closedIso = beforeSemis.match(/\b(\d{4}-\d{2}-\d{2})\b/)
    if (closedIso) {
      const cd = new Date(`${closedIso[1]}T00:00:00Z`)
      const fmtClosed = Number.isNaN(cd.getTime())
        ? closedIso[1]
        : cd.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC',
          })
      return { text: `${labels.closed} (${fmtClosed})`, status: 'closed' }
    }
    return { text: labels.closed, status: 'closed' }
  }

  const isoMatch = value.match(/^(\d{4}-\d{2}-\d{2})(?:\s*\(([^;)]+))?/)
  if (isoMatch) {
    const [, isoDate, note] = isoMatch
    const d = new Date(`${isoDate}T00:00:00Z`)
    const formattedDate = Number.isNaN(d.getTime())
      ? isoDate
      : d.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        })
    if (note && /(?:NSP|AICTE)\s+AY\s+\d{4}-\d{2}/i.test(note)) {
      const ay = note.match(/(?:NSP|AICTE)\s+AY\s+\d{4}-\d{2}/i)?.[0]
      return { text: ay ? `${formattedDate} (${ay})` : formattedDate, status: 'open' }
    }
    return { text: formattedDate, status: 'open' }
  }

  if (beforeSemis.length <= 42) {
    return { text: beforeSemis, status: 'open' }
  }

  return { text: labels.notConfirmed, status: 'unconfirmed' }
}
