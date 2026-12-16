import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'
import { useLanguage, useSession } from '../../context/contextStore'
import {
  downloadComparisonReportPdfApi,
  downloadScholarshipReportPdfApi,
  previewComparisonReportApi,
  previewScholarshipReportApi,
} from '../../services/apiClient'
import type {
  AttestedPlanSnapshot,
  EligibilityEvaluatePayload,
  PreparationPlanResponse,
  ReportPreviewResponse,
  SupportedLanguage,
} from '../../types'

export type ReportExportTarget =
  | {
      kind: 'scholarship'
      schemeSlug: string
      schemeTitle: string
      adaptionPlan?: PreparationPlanResponse | null
      profileOverride?: EligibilityEvaluatePayload
      manualConfirmations?: string[]
    }
  | {
      kind: 'comparison'
      schemeSlugs: string[]
      schemeTitles: string[]
      profileOverride?: EligibilityEvaluatePayload
      manualConfirmationsByScheme?: Record<string, string[]>
    }

interface ReportPreviewModalProps {
  target: ReportExportTarget | null
  onClose: () => void
}

function buildAttestedSnapshot(plan?: PreparationPlanResponse | null): AttestedPlanSnapshot | null {
  if (!plan || plan.provider_used !== 'adaption' || !plan.attestation_token) {
    return null
  }
  return {
    scheme_slug: plan.scheme_slug,
    model_used: plan.model_used,
    context_fingerprint: plan.context_fingerprint,
    preparation_summary: plan.preparation_summary,
    priority_actions: plan.priority_actions,
    important_limitations: plan.important_limitations,
    attestation_token: plan.attestation_token,
  }
}

function ReportPreviewDialog({
  target,
  onClose,
}: {
  target: ReportExportTarget
  onClose: () => void
}) {
  const { language, t } = useLanguage()
  const { isAuthenticated, accessToken, citizenName, userId } = useSession()
  const re = t.reportExport

  const [exportLang, setExportLang] = useState<SupportedLanguage>(language)
  const [includeName, setIncludeName] = useState(false)
  const [guestName, setGuestName] = useState('')
  const [previewData, setPreviewData] = useState<ReportPreviewResponse | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [fetchedKey, setFetchedKey] = useState<string>('')

  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const [downloadedFile, setDownloadedFile] = useState<{ url: string; filename: string } | null>(
    null,
  )
  const activeUrlRef = useRef<string | null>(null)

  const snapshot = useMemo(
    () => (target.kind === 'scholarship' ? buildAttestedSnapshot(target.adaptionPlan) : null),
    [target],
  )

  const requestKey = useMemo(() => {
    const scope = target.kind === 'scholarship' ? target.schemeSlug : target.schemeSlugs.join(',')
    return `${target.kind}::${scope}::${exportLang}::${includeName}::${guestName.trim()}::${snapshot?.context_fingerprint ?? 'none'}::${userId ?? 'guest'}`
  }, [target, exportLang, includeName, guestName, snapshot, userId])

  const loadingPreview = fetchedKey !== requestKey

  useEffect(() => {
    const controller = new AbortController()
    const run = async () => {
      const res =
        target.kind === 'scholarship'
          ? await previewScholarshipReportApi(
              {
                scheme_slug: target.schemeSlug,
                language: exportLang,
                include_citizen_name: includeName,
                guest_display_name: !isAuthenticated && includeName ? guestName.trim() || null : null,
                adaption_plan_snapshot: snapshot,
                profile: target.profileOverride,
                manual_confirmations: target.manualConfirmations ?? [],
              },
              accessToken,
              controller.signal,
            )
          : await previewComparisonReportApi(
              {
                scheme_slugs: target.schemeSlugs,
                language: exportLang,
                include_citizen_name: includeName,
                guest_display_name: !isAuthenticated && includeName ? guestName.trim() || null : null,
                profile: target.profileOverride,
                manual_confirmations_by_scheme: target.manualConfirmationsByScheme ?? {},
              },
              accessToken,
              controller.signal,
            )

      if (controller.signal.aborted) return
      if (res.ok && res.data) {
        setPreviewData(res.data)
        setPreviewError(null)
      } else {
        setPreviewError(res.error ?? 'Unable to load authoritative report summary.')
      }
      setFetchedKey(requestKey)
    }
    void run()
    return () => controller.abort()
  }, [
    target,
    exportLang,
    includeName,
    guestName,
    isAuthenticated,
    accessToken,
    snapshot,
    requestKey,
  ])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current)
        activeUrlRef.current = null
      }
    }
  }, [])

  const handleDownloadPdf = async () => {
    setDownloading(true)
    setDownloadError(null)

    const res =
      target.kind === 'scholarship'
        ? await downloadScholarshipReportPdfApi(
            {
              scheme_slug: target.schemeSlug,
              language: exportLang,
              include_citizen_name: includeName,
              guest_display_name: !isAuthenticated && includeName ? guestName.trim() || null : null,
              adaption_plan_snapshot: snapshot,
              profile: target.profileOverride,
              manual_confirmations: target.manualConfirmations ?? [],
            },
            accessToken,
          )
        : await downloadComparisonReportPdfApi(
            {
              scheme_slugs: target.schemeSlugs,
              language: exportLang,
              include_citizen_name: includeName,
              guest_display_name: !isAuthenticated && includeName ? guestName.trim() || null : null,
              profile: target.profileOverride,
              manual_confirmations_by_scheme: target.manualConfirmationsByScheme ?? {},
            },
            accessToken,
          )

    setDownloading(false)

    if (!res.ok || !res.blob) {
      setDownloadError(res.error ?? 'Failed to generate PDF report. Please retry.')
      return
    }

    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current)
    }
    const blobUrl = URL.createObjectURL(res.blob)
    activeUrlRef.current = blobUrl
    setDownloadedFile({ url: blobUrl, filename: res.filename })

    const anchor = document.createElement('a')
    anchor.href = blobUrl
    anchor.download = res.filename
    anchor.rel = 'noopener noreferrer'
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1528]/60 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-preview-title"
      data-testid="report-preview-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#0B1528]/15 bg-[#F8FAFC] text-[#0B1528] shadow-2xl"
        style={{ maxHeight: 'calc(100dvh - 1.5rem)' }}
      >
        {/* Midnight Navy Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#047857]/40 bg-[#0B1528] px-5 py-4 text-[#F8FAFC] sm:px-6">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6EE7B7]">
              {target.kind === 'comparison' ? re.compareModalEyebrow : re.modalEyebrow}
            </span>
            <h2
              id="report-preview-title"
              className="mt-1 font-display text-lg font-bold leading-snug text-[#F8FAFC] sm:text-xl"
            >
              {target.kind === 'comparison'
                ? `${re.compareModalTitle} (${target.schemeSlugs.length})`
                : target.schemeTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={re.closeBtn}
            className="rounded-lg border border-[#F8FAFC]/20 p-1.5 text-[#F8FAFC]/80 transition-colors hover:border-[#F8FAFC] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Export Options: Language & Privacy Name Opt-in */}
          <div className="grid gap-4 rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.025] p-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B1528]/70">
                <Globe className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                <span>{re.languageLabel}</span>
              </span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={re.languageLabel}>
                {(
                  [
                    { code: 'en', label: 'English' },
                    { code: 'te', label: 'తెలుగు' },
                    { code: 'hi', label: 'हिन्दी' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    data-testid={`report-lang-${item.code}`}
                    onClick={() => setExportLang(item.code)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      exportLang === item.code
                        ? 'border-[#047857] bg-[#047857] text-[#F8FAFC]'
                        : 'border-[#0B1528]/18 bg-[#F8FAFC] text-[#0B1528] hover:border-[#047857]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {exportLang !== 'en' && (
                <button
                  type="button"
                  onClick={() => setExportLang('en')}
                  className="mt-1.5 text-[11px] font-semibold text-[#047857] hover:underline cursor-pointer"
                >
                  {re.switchEnglishBtn}
                </button>
              )}
            </div>

            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B1528]/70">
                <Lock className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                <span>{re.privacyHeading}</span>
              </span>
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#0B1528]">
                <input
                  type="checkbox"
                  data-testid="report-include-name-checkbox"
                  checked={includeName}
                  onChange={(e) => setIncludeName(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#047857]"
                />
                <span className="leading-snug">
                  <strong className="font-semibold">{re.includeNameLabel}</strong>
                  <span className="block text-[11px] text-[#0B1528]/65">
                    {isAuthenticated
                      ? `${re.includeNameAccountHint} "${citizenName || 'Verified Citizen'}".`
                      : re.includeNameGuestHint}
                  </span>
                </span>
              </label>
              {!isAuthenticated && includeName && (
                <input
                  type="text"
                  maxLength={60}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder={re.guestNamePlaceholder}
                  className="w-full rounded-lg border border-[#0B1528]/20 bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#0B1528] focus:border-[#047857] focus:outline-none"
                />
              )}
            </div>
          </div>

          {/* Authoritative Preview Status */}
          {previewError && (
            <div className="flex items-start gap-2 rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/[0.06] p-3 text-xs text-[#991B1B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{previewError}</span>
            </div>
          )}

          {loadingPreview && !previewData ? (
            <div className="flex items-center gap-2 rounded-xl border border-[#0B1528]/10 p-5 text-xs text-[#0B1528]/70">
              <Loader2 className="h-4 w-4 animate-spin text-[#047857]" aria-hidden="true" />
              <span>{re.loadingPreview}</span>
            </div>
          ) : previewData ? (
            <div className="space-y-4">
              {/* Authoritative Summary Strip */}
              <div className="flex flex-wrap items-center gap-2">
                {previewData.eligibility_verdicts.map((v, i) => (
                  <StatusBadge
                    key={`${previewData.scheme_titles[i]}-${v}`}
                    tone={
                      /eligible|అర్హత|पात्र/i.test(v) && !/not|నెరవేర|अपात्र|अतिरिक्त|అదనపు|additional/i.test(v)
                        ? 'emerald-soft'
                        : /not met|నెరవేర|अपात्र|अनिवार्य/i.test(v)
                          ? 'error'
                          : 'warning'
                    }
                  >
                    <span>
                      {previewData.scheme_titles.length > 1
                        ? `${previewData.scheme_titles[i].slice(0, 26)}: `
                        : ''}
                      {v} ({previewData.readiness_percentages[i] ?? 0}%)
                    </span>
                  </StatusBadge>
                ))}
                {previewData.roadmap_provider === 'adaption' && (
                  <StatusBadge tone="emerald">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Adaption AI · {previewData.roadmap_model || 'qwen3.5-397b'}</span>
                  </StatusBadge>
                )}
              </div>

              {previewData.roadmap_stale && (
                <div className="flex items-start gap-2 rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.06] p-3 text-xs text-[#92400E]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{re.staleNotice}</span>
                </div>
              )}

              {previewData.language_notice && (
                <div className="flex items-start gap-2 rounded-xl border border-[#B45309]/30 bg-[#B45309]/[0.06] p-3 text-xs text-[#92400E]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{previewData.language_notice}</span>
                </div>
              )}

              {/* Included & Excluded Details */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#0B1528]/12 bg-[#F8FAFC] p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857]">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{re.sectionsTitle}</span>
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-[#0B1528]/82">
                    {previewData.sections_included.map((sec) => (
                      <li key={sec} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                        <span>{sec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.025] p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1528]/75">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                    <span>{re.excludedTitle}</span>
                  </p>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-[#0B1528]/75">
                    {previewData.excluded_privacy_items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Lock className="mt-0.5 h-3 w-3 shrink-0 text-[#047857]" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 border-t border-[#0B1528]/10 pt-2 text-[11px] font-semibold text-[#0B1528]">
                    {re.displayNameStatusLabel}:{' '}
                    <span className="text-[#047857]">
                      {previewData.included_citizen_name ?? re.omittedValue}
                    </span>
                  </p>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-[#0B1528]/65">
                {previewData.disclaimer}
              </p>
            </div>
          ) : null}

          {downloadError && (
            <div className="flex items-start gap-2 rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/[0.06] p-3 text-xs text-[#991B1B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{downloadError}</span>
            </div>
          )}

          {downloadedFile && (
            <div
              data-testid="report-download-success"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#047857]/35 bg-[#047857]/[0.08] px-4 py-3 text-xs text-[#0B1528]"
            >
              <span className="flex items-center gap-2 font-semibold text-[#047857]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {re.readyNotice} ({downloadedFile.filename})
                </span>
              </span>
              <a
                href={downloadedFile.url}
                download={downloadedFile.filename}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#0B1528] underline hover:text-[#047857]"
              >
                <span>{re.openFallbackLink}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#0B1528]/12 bg-[#F8FAFC] px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#0B1528]/20 px-4 py-2.5 text-xs font-semibold text-[#0B1528] hover:border-[#0B1528] cursor-pointer"
          >
            {re.closeBtn}
          </button>

          <button
            type="button"
            data-testid="report-download-pdf-btn"
            disabled={downloading || Boolean(previewError)}
            onClick={() => void handleDownloadPdf()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46] disabled:opacity-50 cursor-pointer sm:text-sm"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{downloading ? re.downloadingBtn : re.downloadBtn}</span>
          </button>
        </div>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent
}

export function ReportPreviewModal({ target, onClose }: ReportPreviewModalProps) {
  if (!target) return null
  const key =
    target.kind === 'scholarship'
      ? `single:${target.schemeSlug}`
      : `compare:${target.schemeSlugs.join(',')}`
  return <ReportPreviewDialog key={key} target={target} onClose={onClose} />
}
