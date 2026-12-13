import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileCheck2,
  FileText,
  HelpCircle,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { FormattedProse } from '../components/ui/FormattedProse'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { ReadinessRing } from '../components/ui/ReadinessRing'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  useLanguage,
  useMotionPreference,
  useSession,
} from '../context/contextStore'
import {
  analyzeDocumentsUpload,
  fetchDocumentsStatus,
  fetchVerifiedSchemes,
  recalculateDocumentReadiness,
} from '../services/apiClient'
import type {
  DocumentAnalyzeResponse,
  DocumentCategory,
  DocumentsStatusResponse,
  ExtractedDocumentResult,
  SchemeReadinessResult,
  SupportedLanguage,
  VerifiedSchemeSummary,
} from '../types'

const MAX_BYTES = 10 * 1024 * 1024
const MAX_FILES = 8
const ACCEPTED_EXTS = ['.pdf', '.jpg', '.jpeg', '.png'] as const

const SYNTHETIC_SAMPLES: readonly { path: string; fileName: string; mimeType: string }[] = [
  {
    path: '/samples/documents/synthetic_income_certificate.pdf',
    fileName: 'synthetic_income_certificate.pdf',
    mimeType: 'application/pdf',
  },
  {
    path: '/samples/documents/synthetic_bonafide_certificate.pdf',
    fileName: 'synthetic_bonafide_certificate.pdf',
    mimeType: 'application/pdf',
  },
  {
    path: '/samples/documents/synthetic_fee_receipt.pdf',
    fileName: 'synthetic_fee_receipt.pdf',
    mimeType: 'application/pdf',
  },
  {
    path: '/samples/documents/synthetic_class12_marksheet.png',
    fileName: 'synthetic_class12_marksheet.png',
    mimeType: 'image/png',
  },
  {
    path: '/samples/documents/synthetic_unreadable_blur.png',
    fileName: 'synthetic_unreadable_blur.png',
    mimeType: 'image/png',
  },
] as const

interface StagedDocumentFile {
  id: string
  file: File
  previewUrl: string | null
  isImage: boolean
}

function isAcceptedFile(file: File): string | null {
  const lower = file.name.toLowerCase()
  const okExt = ACCEPTED_EXTS.some((ext) => lower.endsWith(ext))
  if (!okExt) {
    return `${file.name}: Unsupported format. Upload PDF, JPG, JPEG, or PNG only.`
  }
  if (file.size === 0) {
    return `${file.name}: File is empty.`
  }
  if (file.size > MAX_BYTES) {
    return `${file.name}: Exceeds 10 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`
  }
  return null
}

function confidenceTone(
  conf: ExtractedDocumentResult['confidence'],
): 'emerald' | 'dashed' | 'navy' {
  if (conf === 'high') return 'emerald'
  if (conf === 'medium') return 'dashed'
  return 'navy'
}

const MANUAL_CATEGORY_LABELS: Record<DocumentCategory, Record<SupportedLanguage, string>> = {
  income_certificate: {
    en: 'Income Certificate',
    te: 'ఆదాయ ధృవీకరణ పత్రం',
    hi: 'आय प्रमाण-पत्र',
  },
  caste_certificate: {
    en: 'Caste / Community Certificate',
    te: 'కుల / కమ్యూనిటీ ధృవీకరణ పత్రం',
    hi: 'जाति / समुदाय प्रमाण-पत्र',
  },
  bonafide_certificate: {
    en: 'Bonafide / Study Certificate',
    te: 'బోనఫైడ్ / స్టడీ సర్టిఫికేట్',
    hi: 'बोनाफाइड / अध्ययन प्रमाण-पत्र',
  },
  residence_certificate: {
    en: 'Residence / Domicile Certificate',
    te: 'నివాస ధృవీకరణ పత్రం',
    hi: 'निवास / अधिवास प्रमाण-पत्र',
  },
  academic_marksheet: {
    en: 'Academic Marksheet / Score Card',
    te: 'విద్యా మార్కుల జాబితా',
    hi: 'शैक्षणिक अंकतालिका',
  },
  disability_certificate: {
    en: 'Disability Certificate (PwD)',
    te: 'దివ్యాంగ ధృవీకరణ పత్రం (PwD)',
    hi: 'दिव्यांगता प्रमाण-पत्र (PwD)',
  },
  admission_letter: {
    en: 'Admission Letter / Seat Allotment Order',
    te: 'ప్రవేశ పత్రం / సీట్ అలాట్‌మెంట్ ఆర్డర్',
    hi: 'प्रवेश पत्र / सीट आवंटन आदेश',
  },
  fee_receipt: {
    en: 'Tuition / Academic Fee Receipt',
    te: 'ట్యూషన్ ఫీజు రసీదు',
    hi: 'शिक्षण शुल्क रसीद',
  },
  other_supporting_document: {
    en: 'Other Supporting Document',
    te: 'ఇతర సహాయక పత్రం',
    hi: 'अन्य सहायक दस्तावेज़',
  },
  unreadable: {
    en: 'Unreadable / Manual Review Needed',
    te: 'చదవలేని / మాన్యువల్ సమీక్ష అవసరం',
    hi: 'अपठनीय / मैन्युअल समीक्षा आवश्यक',
  },
}

const MANUAL_CATEGORY_OPTIONS: readonly DocumentCategory[] = [
  'unreadable',
  'income_certificate',
  'bonafide_certificate',
  'academic_marksheet',
  'fee_receipt',
  'caste_certificate',
  'residence_certificate',
  'admission_letter',
  'disability_certificate',
  'other_supporting_document',
]

export function DocumentsPage() {
  const [searchParams] = useSearchParams()
  const queryScheme = searchParams.get('scheme')
  const { language, t } = useLanguage()
  const { prefersReducedMotion } = useMotionPreference()
  const {
    isAuthenticated,
    accessToken,
    progressRemote,
    savedSchemeSlugs,
    updateSchemeProgress,
  } = useSession()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const stagedRef = useRef<StagedDocumentFile[]>([])

  const [docStatus, setDocStatus] = useState<DocumentsStatusResponse | null>(null)
  const [schemes, setSchemes] = useState<VerifiedSchemeSummary[]>([])
  const [schemesLoading, setSchemesLoading] = useState(true)
  const [schemesError, setSchemesError] = useState('')
  const [schemesReloadTick, setSchemesReloadTick] = useState(0)
  const [selectedSlug, setSelectedSlug] = useState<string>(
    () => queryScheme || savedSchemeSlugs[0] || 'central-pm-usp-csss',
  )
  const [aiConsent, setAiConsent] = useState(false)
  const [includeAdaptionPlan, setIncludeAdaptionPlan] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [stagedFiles, setStagedFiles] = useState<StagedDocumentFile[]>([])
  const [activeDocIdx, setActiveDocIdx] = useState(0)
  const [fileError, setFileError] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [loadingSamples, setLoadingSamples] = useState(false)
  const [savingChecklist, setSavingChecklist] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [analysisResult, setAnalysisResult] = useState<DocumentAnalyzeResponse | null>(null)
  const [readinessOverride, setReadinessOverride] = useState<SchemeReadinessResult | null>(null)
  const [manualConfirmations, setManualConfirmations] = useState<string[]>([])
  const [infoOpen, setInfoOpen] = useState(false)

  useEffect(() => {
    stagedRef.current = stagedFiles
  }, [stagedFiles])

  useEffect(() => {
    return () => {
      for (const item of stagedRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      }
    }
  }, [])

  useEffect(() => {
    if (queryScheme) {
      setSelectedSlug(queryScheme)
      setAnalysisResult(null)
      setReadinessOverride(null)
      setSaveMessage('')
      setFileError('')
    }
  }, [queryScheme])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      fetchDocumentsStatus(controller.signal),
      fetchVerifiedSchemes({}, controller.signal),
    ]).then(([stRes, schRes]) => {
      if (controller.signal.aborted) return
      if (stRes.ok && stRes.data) setDocStatus(stRes.data)
      if (schRes.ok && schRes.data) {
        const items = schRes.data.items
        setSchemes(items)
        setSchemesError('')
        if (!queryScheme && items.length > 0) {
          setSelectedSlug((curr) =>
            items.some((i) => i.slug === curr) ? curr : items[0].slug,
          )
        }
      } else {
        setSchemesError(t.documentsPage.schemesLoadErrorNotice)
      }
      setSchemesLoading(false)
    })
    return () => controller.abort()
  }, [schemesReloadTick, queryScheme, t.documentsPage.schemesLoadErrorNotice])

  const persistedChecklistForScheme = useMemo(() => {
    const rec = progressRemote.find((p) => p.scheme_slug === selectedSlug)
    if (!rec?.checklist_state) return []
    return Object.entries(rec.checklist_state)
      .filter(([, checked]) => Boolean(checked))
      .map(([code]) => code)
  }, [progressRemote, selectedSlug])

  const activeManualConfirmations = useMemo(
    () => Array.from(new Set([...persistedChecklistForScheme, ...manualConfirmations])),
    [manualConfirmations, persistedChecklistForScheme],
  )

  const activeReadiness = readinessOverride ?? analysisResult?.readiness ?? null
  const selectedSchemeObj = schemes.find((s) => s.slug === selectedSlug) ?? null
  const unknownRequestedSlug =
    !schemesLoading && !schemesError && schemes.length > 0 && !selectedSchemeObj
  const resolvedSelectedTitle = schemesLoading
    ? t.documentsPage.loadingSchemeLabel
    : (selectedSchemeObj?.title ??
      (unknownRequestedSlug
        ? t.documentsPage.unknownSchemeTitle
        : t.documentsPage.loadingSchemeLabel))

  const handleSelectScheme = (nextSlug: string) => {
    setSelectedSlug(nextSlug)
    setAnalysisResult(null)
    setReadinessOverride(null)
    setSaveMessage('')
    setFileError('')
  }

  const stageIncomingFiles = (incoming: File[]) => {
    setFileError('')
    setSaveMessage('')
    const errors: string[] = []
    const additions: StagedDocumentFile[] = []

    for (const file of incoming) {
      if (stagedFiles.length + additions.length >= MAX_FILES) {
        errors.push(`Maximum ${MAX_FILES} files allowed per batch.`)
        break
      }
      const err = isAcceptedFile(file)
      if (err) {
        errors.push(err)
        continue
      }
      const isImage = file.type.startsWith('image/') || /\.(jpg|jpeg|png)$/i.test(file.name)
      const previewUrl = isImage ? URL.createObjectURL(file) : null
      additions.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.name}`,
        file,
        previewUrl,
        isImage,
      })
    }

    if (additions.length > 0) {
      setStagedFiles((prev) => [...prev, ...additions])
    }
    if (errors.length > 0) {
      setFileError(errors.join(' '))
    }
  }

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : []
    if (files.length > 0) stageIncomingFiles(files)
    e.target.value = ''
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) stageIncomingFiles(files)
  }

  const removeStagedFile = (id: string) => {
    setStagedFiles((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((item) => item.id !== id)
    })
  }

  const clearAll = () => {
    for (const item of stagedFiles) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
    }
    setStagedFiles([])
    setAnalysisResult(null)
    setReadinessOverride(null)
    setManualConfirmations([])
    setFileError('')
    setSaveMessage('')
  }

  const loadSyntheticSamples = async () => {
    setLoadingSamples(true)
    setFileError('')
    try {
      const loaded: File[] = []
      for (const item of SYNTHETIC_SAMPLES) {
        const res = await fetch(item.path)
        if (!res.ok) continue
        const blob = await res.blob()
        loaded.push(new File([blob], item.fileName, { type: item.mimeType }))
      }
      if (loaded.length === 0) {
        setFileError('Synthetic sample files could not be loaded.')
      } else {
        stageIncomingFiles(loaded)
      }
    } catch {
      setFileError('Unable to load synthetic sample pack.')
    } finally {
      setLoadingSamples(false)
    }
  }

  const handleAnalyze = async () => {
    setFileError('')
    setSaveMessage('')
    if (!aiConsent) {
      setFileError(t.documentsPage.consentWarning)
      return
    }
    if (stagedFiles.length === 0) {
      setFileError('Please add at least one PDF, JPG, JPEG, or PNG document to analyze.')
      return
    }

    setAnalyzing(true)
    const formData = new FormData()
    for (const item of stagedFiles) {
      formData.append('files', item.file)
    }
    formData.append('ai_consent', 'true')
    formData.append('scheme_slug', selectedSlug)
    formData.append('language', language)
    formData.append('include_adaption_plan', includeAdaptionPlan ? 'true' : 'false')
    formData.append('manual_confirmations', activeManualConfirmations.join(','))

    const res = await analyzeDocumentsUpload(
      formData,
      isAuthenticated && accessToken ? accessToken : undefined,
    )
    setAnalyzing(false)

    if (!res.ok || !res.data) {
      setFileError(res.error ?? 'Document analysis request failed.')
      return
    }

    setAnalysisResult(res.data)
    setReadinessOverride(null)
  }

  const handleToggleManualConfirmation = async (docCode: string) => {
    const exists = activeManualConfirmations.includes(docCode)
    const next = exists
      ? activeManualConfirmations.filter((c) => c !== docCode)
      : [...activeManualConfirmations, docCode]
    setManualConfirmations(next)
    setSaveMessage('')

    const docsForCalc = analysisResult?.analyzed_documents ?? []
    const res = await recalculateDocumentReadiness(
      {
        scheme_slug: selectedSlug,
        language,
        analyzed_documents: docsForCalc,
        manual_confirmations: next,
        include_adaption_plan: includeAdaptionPlan,
      },
      isAuthenticated && accessToken ? accessToken : undefined,
    )
    if (res.ok && res.data) {
      setReadinessOverride(res.data)
    }
  }

  const handleManualClassifyDocument = async (
    fileIndex: number,
    nextCategory: DocumentCategory,
  ) => {
    if (!analysisResult) return
    setSaveMessage('')
    const updatedDocs = analysisResult.analyzed_documents.map((item, idx) => {
      if (idx !== fileIndex) return item
      const isReset = nextCategory === 'unreadable'
      return {
        ...item,
        document_type: nextCategory,
        document_label: MANUAL_CATEGORY_LABELS[nextCategory][language],
        confidence: (isReset ? 'unreadable' : 'medium') as ExtractedDocumentResult['confidence'],
        manual_review_needed: isReset,
        uncertainty_reason: isReset
          ? 'Marked for manual verification.'
          : 'Classified manually by citizen — not AI extracted.',
        provider_used: isReset ? null : 'manual-user-confirmed',
      }
    })
    setAnalysisResult({ ...analysisResult, analyzed_documents: updatedDocs })

    const res = await recalculateDocumentReadiness(
      {
        scheme_slug: selectedSlug,
        language,
        analyzed_documents: updatedDocs,
        manual_confirmations: activeManualConfirmations,
        include_adaption_plan: includeAdaptionPlan,
      },
      isAuthenticated && accessToken ? accessToken : undefined,
    )
    if (res.ok && res.data) {
      setReadinessOverride(res.data)
    }
  }

  const handleCheckEmptyReadiness = async () => {
    setFileError('')
    const res = await recalculateDocumentReadiness(
      {
        scheme_slug: selectedSlug,
        language,
        analyzed_documents: analysisResult?.analyzed_documents ?? [],
        manual_confirmations: activeManualConfirmations,
        include_adaption_plan: includeAdaptionPlan,
      },
      isAuthenticated && accessToken ? accessToken : undefined,
    )
    if (res.ok && res.data) {
      setReadinessOverride(res.data)
    } else if (res.error) {
      setFileError(res.error)
    }
  }

  const handleSaveChecklistToWorkspace = async () => {
    if (!activeReadiness || !isAuthenticated) return
    setSavingChecklist(true)
    setSaveMessage('')
    const nextStatus =
      activeReadiness.readiness_percentage === 100 ? 'ready_to_apply' : 'preparing_documents'
    const res = await updateSchemeProgress(activeReadiness.scheme_slug, {
      scheme_id: activeReadiness.scheme_id,
      status: nextStatus,
      checklist_state: activeReadiness.checklist_state,
      notes: `Document readiness: ${activeReadiness.readiness_percentage}% (${activeReadiness.mandatory_satisfied}/${activeReadiness.mandatory_total} mandatory)`,
    })
    setSavingChecklist(false)
    setSaveMessage(
      res.ok
        ? t.documentsPage.checklistSavedNotice
        : res.error ?? 'Failed to save readiness checklist.',
    )
  }

  return (
    <PageShell
      surface="porcelain"
      eyebrow={t.documentsPage.eyebrow}
      title={t.documentsPage.title}
      subtitle={t.documentsPage.subtitle}
      badge={
        docStatus
          ? `Gemini: ${docStatus.gemini_model} · Zero Disk Storage`
          : 'Document Intelligence · Privacy First'
      }
    >
      <div className="space-y-6">
        {/* Compact Expandable Privacy Disclosure & Technical Model Diagnostics */}
        <div className="rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.025] px-4 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B1528]/75">
              <ShieldCheck className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              <span className="font-semibold text-[#0B1528]">Zero-retention in-memory inspection</span>
              <span>· PDF, JPG, PNG up to 10 MB/file</span>
            </div>
            <button
              type="button"
              onClick={() => setInfoOpen((prev) => !prev)}
              aria-expanded={infoOpen}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] hover:text-[#0B1528] cursor-pointer"
            >
              <span>Privacy & Model Info</span>
              {infoOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>

          {infoOpen && (
            <div className="mt-3 space-y-3 border-t border-[#0B1528]/10 pt-3">
              <PhaseNotice
                surface="porcelain"
                title={t.documentsPage.privacyTitle}
                description={t.documentsPage.privacyBody}
              />
              {docStatus && (
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <StatusBadge tone={docStatus.gemini_configured ? 'emerald' : 'dashed'}>
                    <Cpu className="h-3.5 w-3.5" />
                    <span>
                      Gemini Multimodal:{' '}
                      {docStatus.gemini_configured ? docStatus.gemini_model : 'Key Pending'}
                    </span>
                  </StatusBadge>
                  <StatusBadge tone={docStatus.adaption_configured ? 'navy' : 'outline'}>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      Adaption Planner:{' '}
                      {docStatus.adaption_configured ? docStatus.adaption_model : 'Unavailable'}
                    </span>
                  </StatusBadge>
                  <StatusBadge tone="outline">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Max 10 MB/file · {docStatus.supported_formats.join(' / ')}</span>
                  </StatusBadge>
                </div>
              )}
            </div>
          )}
        </div>

        {schemesError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0B1528]/25 bg-[#0B1528]/[0.04] px-4 py-3 text-xs text-[#0B1528]"
          >
            <span className="font-semibold">{schemesError}</span>
            <button
              type="button"
              onClick={() => {
                setSchemesError('')
                setSchemesLoading(true)
                setSchemesReloadTick((prev) => prev + 1)
              }}
              className="rounded-lg bg-[#047857] px-3 py-1.5 font-semibold text-[#F8FAFC] hover:bg-[#0B1528] cursor-pointer"
            >
              {t.documentsPage.retrySchemesBtn}
            </button>
          </div>
        )}

        {unknownRequestedSlug && (
          <PhaseNotice
            surface="porcelain"
            title={t.documentsPage.unknownSchemeTitle}
            description={t.documentsPage.unknownSchemeNotice}
          />
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Large Midnight Navy Document Scanning Environment */}
          <EditorialCard surface="navy" className="h-fit space-y-5 lg:col-span-6">
            <div className="space-y-2">
              <label
                htmlFor="doc-scheme-select"
                className="block text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]/80"
              >
                {t.documentsPage.schemeLabel}
              </label>
              <select
                id="doc-scheme-select"
                value={selectedSlug}
                onChange={(e) => handleSelectScheme(e.target.value)}
                className="w-full rounded-xl border border-[#F8FAFC]/20 bg-[#0B1528] px-3.5 py-2.5 text-sm font-medium text-[#F8FAFC] focus:border-[#047857] focus:outline-none"
              >
                {schemes.length === 0 ? (
                  <option value={selectedSlug}>
                    {schemesLoading
                      ? t.documentsPage.loadingSchemeLabel
                      : t.documentsPage.unknownSchemeTitle}
                  </option>
                ) : (
                  <>
                    {unknownRequestedSlug && (
                      <option value={selectedSlug} disabled>
                        {t.documentsPage.unknownSchemeTitle}
                      </option>
                    )}
                    {schemes.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.title}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>

            {/* Active Navy Document Scanning Viewport / Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`relative overflow-hidden rounded-2xl border-2 transition-colors ${
                stagedFiles.length > 0
                  ? 'border-[#F8FAFC]/20 bg-[#0B1528]'
                  : isDragging
                    ? 'border-dashed border-[#047857] bg-[#047857]/15'
                    : 'border-dashed border-[#F8FAFC]/25 bg-[#0B1528]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={handleFileInput}
                className="sr-only"
                aria-label="Choose document files"
              />

              {stagedFiles.length === 0 ? (
                <div className="flex aspect-[16/11] flex-col items-center justify-center px-5 py-8 text-center">
                  <UploadCloud className="h-10 w-10 text-[#047857]" aria-hidden="true" />
                  <p className="mt-3 font-display text-base font-bold text-[#F8FAFC]">
                    {t.documentsPage.dropTitle}
                  </p>
                  <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#F8FAFC]/70">
                    {t.documentsPage.dropHint}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-xl bg-[#047857] px-5 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#047857]/90 cursor-pointer"
                    >
                      {t.documentsPage.chooseFiles}
                    </button>
                    <button
                      type="button"
                      disabled={loadingSamples}
                      onClick={() => void loadSyntheticSamples()}
                      className="rounded-xl border border-[#047857] bg-[#047857]/20 px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
                    >
                      {loadingSamples ? 'Loading...' : t.documentsPage.loadSamplesBtn}
                    </button>
                  </div>
                </div>
              ) : (
                (() => {
                  const safeIdx = Math.min(activeDocIdx, stagedFiles.length - 1)
                  const previewDoc = stagedFiles[safeIdx]
                  return (
                    <div className="relative aspect-[16/11] w-full overflow-hidden p-4">
                      {/* Illuminated Calibration Reticle Corners */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute left-2 top-2 z-20 h-4 w-4 rounded-tl-md border-l-2 border-t-2 transition-colors ${
                          analyzing ? 'border-[#047857]' : 'border-[#F8FAFC]/30'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute right-2 top-2 z-20 h-4 w-4 rounded-tr-md border-r-2 border-t-2 transition-colors ${
                          analyzing ? 'border-[#047857]' : 'border-[#F8FAFC]/30'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute bottom-2 left-2 z-20 h-4 w-4 rounded-bl-md border-b-2 border-l-2 transition-colors ${
                          analyzing ? 'border-[#047857]' : 'border-[#F8FAFC]/30'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute bottom-2 right-2 z-20 h-4 w-4 rounded-br-md border-b-2 border-r-2 transition-colors ${
                          analyzing ? 'border-[#047857]' : 'border-[#F8FAFC]/30'
                        }`}
                      />

                      {/* Emerald Optical Scanning Beam Strictly During Actual Processing */}
                      {analyzing && (
                        <>
                          {!prefersReducedMotion && (
                            <motion.div
                              aria-hidden="true"
                              initial={{ top: '2%' }}
                              animate={{ top: ['2%', '90%', '2%'] }}
                              transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
                              className="pointer-events-none absolute inset-x-3 z-20"
                            >
                              <div className="h-0.5 w-full bg-[#047857] shadow-[0_0_24px_rgba(4,120,87,0.95)]" />
                              <div
                                className="h-12 w-full"
                                style={{
                                  background:
                                    'linear-gradient(to bottom, rgba(4, 120, 87, 0.28), rgba(4, 120, 87, 0))',
                                }}
                              />
                            </motion.div>
                          )}
                          <div className="pointer-events-none absolute inset-0 z-10 bg-[#047857]/10" />
                          <span className="absolute right-4 top-4 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#047857] px-3 py-1 text-xs font-bold text-[#F8FAFC] shadow-lg">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            <span>Scanning with Gemini...</span>
                          </span>
                        </>
                      )}

                      <AnimatePresence mode="wait">
                        <motion.div
                          key={previewDoc.id}
                          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.985 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.985 }}
                          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                          className="flex h-full w-full flex-col justify-between rounded-xl border border-[#F8FAFC]/15 bg-[#F8FAFC]/[0.04] p-3"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-[#F8FAFC]/80">
                            <span className="truncate font-semibold">{previewDoc.file.name}</span>
                            <span className="shrink-0 font-mono text-xs text-[#F8FAFC]/65">
                              {(previewDoc.file.size / 1024).toFixed(1)} KB
                            </span>
                          </div>

                          {previewDoc.isImage && previewDoc.previewUrl ? (
                            <div className="mt-2 flex flex-1 items-center justify-center overflow-hidden rounded-lg bg-[#0B1528]">
                              <img
                                src={previewDoc.previewUrl}
                                alt={`Preview of ${previewDoc.file.name}`}
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                          ) : (
                            <div className="mt-2 flex flex-1 flex-col items-center justify-center rounded-lg border border-[#F8FAFC]/10 bg-[#F8FAFC] p-5 text-[#0B1528]">
                              <FileText className="h-10 w-10 text-[#047857]" aria-hidden="true" />
                              <p className="mt-2 text-center font-display text-sm font-bold text-[#0B1528] break-all">
                                {previewDoc.file.name}
                              </p>
                              <p className="mt-1 text-xs text-[#0B1528]/65">
                                PDF Document Ready for In-Memory Analysis
                              </p>
                            </div>
                          )}
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  )
                })()
              )}
            </div>

            {/* Thumbnail Navigation Strip + Quick Add Actions */}
            {stagedFiles.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]/80">
                    Staged Batch ({stagedFiles.length}/{MAX_FILES})
                  </h3>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold text-[#F8FAFC] underline decoration-[#047857] underline-offset-4 hover:text-[#F8FAFC]/80 cursor-pointer"
                    >
                      + Add Files
                    </button>
                    <button
                      type="button"
                      onClick={clearAll}
                      className="text-xs font-semibold text-[#F8FAFC]/70 hover:text-[#F8FAFC] cursor-pointer"
                    >
                      {t.documentsPage.clearResultsBtn}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {stagedFiles.map((item, idx) => {
                    const selected = idx === Math.min(activeDocIdx, stagedFiles.length - 1)
                    return (
                      <div
                        key={item.id}
                        className={`relative flex w-36 shrink-0 items-center justify-between gap-2 rounded-xl border p-2 transition-colors ${
                          selected
                            ? 'border-[#047857] bg-[#047857]/25'
                            : 'border-[#F8FAFC]/15 bg-[#F8FAFC]/[0.04] hover:border-[#F8FAFC]/35'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveDocIdx(idx)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                        >
                          {item.isImage && item.previewUrl ? (
                            <img
                              src={item.previewUrl}
                              alt=""
                              className="h-8 w-8 shrink-0 rounded object-cover"
                            />
                          ) : (
                            <FileText className="h-5 w-5 shrink-0 text-[#F8FAFC]/80" aria-hidden="true" />
                          )}
                          <span className="truncate text-xs font-medium text-[#F8FAFC]">
                            {item.file.name}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStagedFile(item.id)}
                          aria-label={`Remove ${item.file.name}`}
                          className="rounded p-1 text-[#F8FAFC]/65 hover:text-[#F8FAFC] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Consent & Adaption Switches inside Scanning Bay */}
            <div className="space-y-3 rounded-xl border border-[#F8FAFC]/15 bg-[#F8FAFC]/[0.05] p-4 text-xs text-[#F8FAFC]/90">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#047857]"
                />
                <span className="font-medium leading-relaxed">{t.documentsPage.consentLabel}</span>
              </label>

              <label className="flex items-start gap-2.5 border-t border-[#F8FAFC]/12 pt-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAdaptionPlan}
                  onChange={(e) => setIncludeAdaptionPlan(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#047857]"
                />
                <span className="leading-relaxed">
                  Generate personalized preparation plan via Adaption AI (metadata only, zero PII or
                  raw files sent)
                </span>
              </label>
            </div>

            {fileError && (
              <p
                role="alert"
                className="rounded-xl border border-[#F8FAFC]/25 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#0B1528]"
              >
                {fileError}
              </p>
            )}

            <div className="space-y-2.5">
              <MagneticButton
                type="button"
                variant="primary"
                disabled={analyzing || stagedFiles.length === 0}
                onClick={() => void handleAnalyze()}
                className="w-full"
              >
                {analyzing && <Loader2 className="h-4 w-4 animate-spin text-[#F8FAFC]" />}
                <span>
                  {analyzing ? t.documentsPage.analyzingBtn : t.documentsPage.analyzeBtn}
                </span>
              </MagneticButton>

              <button
                type="button"
                onClick={() => void handleCheckEmptyReadiness()}
                className="w-full rounded-full border border-[#F8FAFC]/25 px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#047857] cursor-pointer"
              >
                Inspect Checklist Without Uploading Files
              </button>
            </div>
          </EditorialCard>

          {/* Right Column: Side-by-Side Readiness Visualization, Adaption Plan & Metadata */}
          <div className="space-y-6 lg:col-span-6">
            {!activeReadiness && !analysisResult ? (
              <EditorialCard surface="porcelain" className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#047857]">
                  Readiness Workbench
                </p>
                <h2 className="font-display text-2xl font-extrabold text-[#0B1528]">
                  Stage documents or inspect checklist requirements.
                </h2>
                <p className="text-sm leading-relaxed text-[#0B1528]/80">
                  Selected scheme:{' '}
                  <strong className="text-[#0B1528]">{resolvedSelectedTitle}</strong>. Attach
                  redacted certificates on the left (or click{' '}
                  <strong>{t.documentsPage.loadSamplesBtn}</strong>), confirm AI consent, and
                  evaluate readiness deterministically.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  {stagedFiles.length === 0 && (
                    <button
                      type="button"
                      disabled={loadingSamples}
                      onClick={() => void loadSyntheticSamples()}
                      className="rounded-xl border border-[#047857] bg-[#047857]/[0.08] px-4 py-2 text-xs font-bold text-[#047857] transition-colors hover:bg-[#047857] hover:text-[#F8FAFC] disabled:opacity-50 cursor-pointer"
                    >
                      {loadingSamples ? 'Loading...' : t.documentsPage.loadSamplesBtn}
                    </button>
                  )}
                  <Link
                    to={selectedSchemeObj ? `/schemes/${selectedSchemeObj.slug}` : '/schemes'}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857] hover:text-[#0B1528]"
                  >
                    <span>Inspect Official Scheme Document List</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </EditorialCard>
            ) : (
              <motion.div
                key={`readiness-${activeReadiness?.scheme_slug ?? 'none'}-${analysisResult?.gemini_status ?? 'idle'}`}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: 'easeOut' }}
                className="space-y-6"
              >
                {analysisResult?.provider_notice && (
                  <PhaseNotice
                    surface="porcelain"
                    title={`Gemini Status (${analysisResult.gemini_status} · ${analysisResult.gemini_model})`}
                    description={analysisResult.provider_notice}
                  />
                )}

                {activeReadiness && (
                  <EditorialCard surface="porcelain" className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-5 border-b border-[#0B1528]/20 pb-5">
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-widest text-[#047857]">
                          {t.documentsPage.readinessTitle}
                        </p>
                        <h2 className="font-display text-2xl font-extrabold text-[#0B1528]">
                          {activeReadiness.scheme_title}
                        </h2>
                        <p className="text-xs font-medium text-[#0B1528]/75">
                          Deadline: {activeReadiness.application_deadline} ·{' '}
                          <strong className="text-[#047857]">
                            {activeReadiness.mandatory_satisfied}/{activeReadiness.mandatory_total}{' '}
                            Mandatory Ready
                          </strong>
                        </p>
                      </div>

                      <ReadinessRing
                        percentage={activeReadiness.readiness_percentage}
                        surface="porcelain"
                        size="lg"
                        label="Ready"
                      />
                    </div>

                    <div
                      role="progressbar"
                      aria-valuenow={activeReadiness.readiness_percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2.5 w-full overflow-hidden rounded-full bg-[#0B1528]/12"
                    >
                      <div
                        style={{ width: `${activeReadiness.readiness_percentage}%` }}
                        className="h-full rounded-full bg-[#047857] transition-all duration-500"
                      />
                    </div>

                    <p className="rounded-xl border border-[#047857]/25 bg-[#047857]/[0.05] px-4 py-3 text-xs leading-relaxed text-[#0B1528]">
                      {t.documentsPage.readinessDisclaimer}
                    </p>

                    {activeReadiness.validity_issues.length > 0 && (
                      <div className="space-y-1.5 rounded-xl border border-dashed border-[#0B1528]/45 bg-[#0B1528]/[0.04] p-4 text-xs text-[#0B1528]">
                        <p className="flex items-center gap-1.5 font-bold text-[#0B1528]">
                          <AlertTriangle className="h-4 w-4 text-[#047857]" />
                          <span>{t.documentsPage.validityHeading}</span>
                        </p>
                        <ul className="list-disc space-y-1 pl-5">
                          {activeReadiness.validity_issues.map((issue) => (
                            <li key={issue}>{issue}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Present vs Missing Mandatory Checklist */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-2.5 rounded-2xl border border-[#047857]/35 bg-[#047857]/[0.04] p-4">
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                          <CheckCircle2 className="h-4 w-4 text-[#047857]" />
                          <span>{t.documentsPage.presentHeading}</span>
                        </p>
                        {activeReadiness.present_documents.length === 0 ? (
                          <p className="text-xs text-[#0B1528]/65">None verified yet.</p>
                        ) : (
                          <ul className="space-y-2 text-xs">
                            {activeReadiness.present_documents.map((doc) => (
                              <li key={doc.document_code} className="rounded-xl bg-[#F8FAFC] p-2.5">
                                <p className="font-bold text-[#0B1528]">{doc.document_name}</p>
                                {doc.matched_files.length > 0 && (
                                  <p className="text-xs font-medium text-[#047857]">
                                    Matched: {doc.matched_files.join(', ')}
                                  </p>
                                )}
                                {doc.status === 'manual_confirmed' && (
                                  <label className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#0B1528]/80 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked
                                      onChange={() =>
                                        void handleToggleManualConfirmation(doc.document_code)
                                      }
                                      className="h-3.5 w-3.5 accent-[#047857]"
                                    />
                                    <span>Confirmed privately in checklist</span>
                                  </label>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="space-y-2.5 rounded-2xl border border-[#0B1528]/45 bg-[#0B1528]/10 p-4">
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857]">
                          <XCircle className="h-4 w-4 text-[#0B1528]" />
                          <span>{t.documentsPage.missingMandatoryHeading}</span>
                        </p>
                        {activeReadiness.missing_mandatory_documents.length === 0 ? (
                          <p className="text-xs font-semibold text-[#0B1528]">
                            All mandatory items satisfied.
                          </p>
                        ) : (
                          <ul className="space-y-2 text-xs">
                            {activeReadiness.missing_mandatory_documents.map((doc) => (
                              <li key={doc.document_code} className="rounded-xl bg-[#F8FAFC] p-2.5">
                                <p className="font-bold text-[#0B1528]">{doc.document_name}</p>
                                {doc.issuing_authority && (
                                  <p className="text-xs text-[#047857]">
                                    Authority: {doc.issuing_authority}
                                  </p>
                                )}
                                <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1528] cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={activeManualConfirmations.includes(doc.document_code)}
                                    onChange={() =>
                                      void handleToggleManualConfirmation(doc.document_code)
                                    }
                                    className="h-3.5 w-3.5 accent-[#047857]"
                                  />
                                  <span>
                                    {doc.requires_manual_confirmation_only
                                      ? 'I have this ready privately (do not upload ID/bank files)'
                                      : 'Mark available physically for readiness'}
                                  </span>
                                </label>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    {activeReadiness.conditional_documents.length > 0 && (
                      <div className="space-y-2 rounded-2xl border border-[#0B1528]/20 p-4 text-xs">
                        <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#0B1528]">
                          <HelpCircle className="h-4 w-4 text-[#047857]" />
                          <span>{t.documentsPage.conditionalHeading}</span>
                        </p>
                        <ul className="space-y-1.5 text-[#0B1528]/85">
                          {activeReadiness.conditional_documents.map((doc) => (
                            <li key={doc.document_code}>
                              <strong>{doc.document_name}</strong>
                              {doc.notes ? ` — ${doc.notes}` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Next Steps & Adaption Plan Dark Contrast Frame */}
                    <div className="space-y-3 rounded-2xl bg-[#0B1528] p-5 text-[#F8FAFC]">
                      <p className="border-l-2 border-[#047857] pl-2.5 text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                        {t.documentsPage.nextStepsHeading}
                      </p>
                      <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#F8FAFC]/90">
                        {activeReadiness.personalized_next_steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>

                      {activeReadiness.adaption_plan && (
                        <div className="mt-3 space-y-1.5 border-t border-[#F8FAFC]/15 pt-3 text-xs">
                          <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#F8FAFC]">
                            <Sparkles className="h-3.5 w-3.5 text-[#047857]" />
                            <span>{t.documentsPage.adaptionPlanHeading}</span>
                          </p>
                          <FormattedProse
                            text={activeReadiness.adaption_plan}
                            tone="navy"
                            className="text-[#F8FAFC]/90"
                          />
                        </div>
                      )}

                      {includeAdaptionPlan &&
                        activeReadiness.adaption_status === 'credential_required' && (
                          <p className="text-xs text-[#F8FAFC]/75">
                            Adaption AI plan skipped (ADAPTION_API_KEY not configured on FastAPI);
                            deterministic plan shown above.
                          </p>
                        )}
                    </div>

                    {/* Save Checklist & Portal Link */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0B1528]/20 pt-4">
                      {isAuthenticated ? (
                        <button
                          type="button"
                          disabled={savingChecklist}
                          onClick={() => void handleSaveChecklistToWorkspace()}
                          className="inline-flex items-center gap-2 rounded-full bg-[#0B1528] px-5 py-2.5 text-xs font-bold text-[#F8FAFC] hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5 text-[#047857]" />
                          <span>
                            {savingChecklist ? 'Saving...' : t.documentsPage.saveChecklistBtn}
                          </span>
                        </button>
                      ) : (
                        <p className="text-xs font-medium text-[#047857]">
                          {t.documentsPage.signInToSaveHint}
                        </p>
                      )}

                      <a
                        href={activeReadiness.official_page_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1528] hover:text-[#047857]"
                      >
                        <span>Official Application Portal</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    {saveMessage && (
                      <p
                        role="status"
                        className="rounded-xl border border-[#0B1528]/30 bg-[#047857]/25 px-3.5 py-2.5 text-xs font-semibold text-[#0B1528]"
                      >
                        {saveMessage}
                      </p>
                    )}
                  </EditorialCard>
                )}

                {/* Extracted Document Metadata Cards with Honest Manual Confirmation Workflow */}
                {analysisResult && analysisResult.analyzed_documents.length > 0 && (
                  <EditorialCard surface="porcelain" className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/20 pb-3">
                      <div className="flex items-center gap-2">
                        <FileCheck2 className="h-5 w-5 text-[#047857]" />
                        <h3 className="font-display text-lg font-extrabold text-[#0B1528]">
                          Extracted Document Metadata (Non-Sensitive Only)
                        </h3>
                      </div>
                      {activeReadiness && activeReadiness.unreadable_documents.length > 0 && (
                        <span className="text-xs font-bold text-[#0B1528]">
                          {activeReadiness.unreadable_documents.length}{' '}
                          {t.documentsPage.unreadableHeading}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {analysisResult.analyzed_documents.map((doc, docIndex) => (
                        <div
                          key={`${doc.file_name}-${doc.file_size_bytes}-${docIndex}`}
                          className="space-y-2.5 rounded-2xl border border-[#0B1528]/15 bg-[#F8FAFC] p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <StatusBadge tone={confidenceTone(doc.confidence)}>
                              {doc.document_label}
                            </StatusBadge>
                            <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                              {doc.provider_used === 'manual-user-confirmed'
                                ? 'Manual Verification'
                                : `${doc.confidence} confidence`}
                            </span>
                          </div>

                          <p className="font-display text-sm font-extrabold text-[#0B1528] [overflow-wrap:anywhere]">
                            {doc.file_name}
                          </p>

                          <details className="group rounded-xl bg-[#0B1528]/[0.03] px-3 py-2">
                            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[#0B1528]/80">
                              <span>Inspect Extracted Metadata Fields</span>
                              <ChevronDown className="h-3.5 w-3.5 text-[#047857] transition-transform group-open:rotate-180" />
                            </summary>
                            <dl className="mt-2 space-y-1 border-t border-[#0B1528]/10 pt-2 text-[#0B1528]/85">
                              <div>
                                <dt className="inline font-bold text-[#0B1528]">Authority: </dt>
                                <dd className="inline">{doc.issuing_authority ?? 'Not detected'}</dd>
                              </div>
                              <div>
                                <dt className="inline font-bold text-[#0B1528]">Academic Year: </dt>
                                <dd className="inline">{doc.academic_year ?? 'Uncertain / N/A'}</dd>
                              </div>
                              <div>
                                <dt className="inline font-bold text-[#0B1528]">Valid Until: </dt>
                                <dd className="inline">{doc.valid_until ?? 'Not specified'}</dd>
                              </div>
                            </dl>
                          </details>

                          {doc.uncertainty_reason && (
                            <p className="rounded-lg bg-[#0B1528]/[0.04] px-2.5 py-1.5 text-xs font-medium text-[#0B1528]/80">
                              {doc.uncertainty_reason}
                            </p>
                          )}
                          {doc.sensitive_document_warning && (
                            <p className="rounded-lg border-l-4 border-[#047857] bg-[#0B1528] px-3 py-2 text-xs text-[#F8FAFC]">
                              {doc.sensitive_document_warning}
                            </p>
                          )}
                          {doc.validity_warning && (
                            <p className="rounded-lg border border-[#0B1528]/25 bg-[#0B1528]/[0.05] px-2.5 py-1.5 text-xs font-medium text-[#0B1528]">
                              {doc.validity_warning}
                            </p>
                          )}

                          {!doc.sensitive_document_warning &&
                            (doc.manual_review_needed ||
                              doc.provider_used === 'manual-user-confirmed') && (
                              <div className="space-y-1.5 rounded-xl border border-[#047857]/35 bg-[#047857]/[0.045] p-3">
                                <label
                                  htmlFor={`manual-doc-select-${docIndex}`}
                                  className="block text-xs font-bold text-[#047857]"
                                >
                                  Manual Confirmation Workflow (Not AI Extraction)
                                </label>
                                <select
                                  id={`manual-doc-select-${docIndex}`}
                                  value={doc.document_type}
                                  onChange={(e) =>
                                    void handleManualClassifyDocument(
                                      docIndex,
                                      e.target.value as DocumentCategory,
                                    )
                                  }
                                  className="w-full rounded-lg border border-[#0B1528]/25 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
                                >
                                  {MANUAL_CATEGORY_OPTIONS.map((option) => (
                                    <option key={option} value={option}>
                                      {MANUAL_CATEGORY_LABELS[option][language]}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                        </div>
                      ))}
                    </div>
                  </EditorialCard>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  )
}
