import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileText,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { EngravedIrisSpecimen } from '../components/brand/EngravedIrisArtwork'
import { PageShell } from '../components/layout/PageShell'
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
  const [inspectingReadiness, setInspectingReadiness] = useState(false)
  const [savingChecklist, setSavingChecklist] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [analysisResult, setAnalysisResult] = useState<DocumentAnalyzeResponse | null>(null)
  const [readinessOverride, setReadinessOverride] = useState<SchemeReadinessResult | null>(null)
  const [manualConfirmations, setManualConfirmations] = useState<string[]>([])
  const [infoOpen, setInfoOpen] = useState(false)
  const [rightTab, setRightTab] = useState<'extraction' | 'readiness'>('readiness')
  const [mobilePane, setMobilePane] = useState<'queue' | 'preview' | 'analysis'>('queue')
  const [previewZoom, setPreviewZoom] = useState(100)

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
    if (res.data.analyzed_documents.length > 0) {
      setRightTab('extraction')
      setMobilePane('analysis')
    }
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
    setInspectingReadiness(true)
    try {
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
        setRightTab('readiness')
        setMobilePane('analysis')
      } else if (res.error) {
        setFileError(res.error)
      }
    } finally {
      setInspectingReadiness(false)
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

  const safeActiveIdx = stagedFiles.length > 0 ? Math.min(activeDocIdx, stagedFiles.length - 1) : 0
  const activeStagedFile = stagedFiles[safeActiveIdx] ?? null
  const analyzedDocs = analysisResult?.analyzed_documents ?? []
  const activeExtractedDoc =
    analyzedDocs[safeActiveIdx] ??
    (activeStagedFile
      ? analyzedDocs.find((d) => d.file_name === activeStagedFile.file.name) ?? null
      : analyzedDocs[0] ?? null)

  return (
    <PageShell
      surface="porcelain"
      breadcrumbSection="Documents"
      eyebrow="Document Analysis"
      title={t.documentsPage.title}
      subtitle={t.documentsPage.subtitle}
      badge={
        docStatus
          ? `Zero Disk Retention · ${docStatus.gemini_model}`
          : 'Document Intelligence · Privacy First'
      }
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          {stagedFiles.length === 0 && (
            <button
              type="button"
              disabled={loadingSamples}
              onClick={() => void loadSyntheticSamples()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-4 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] hover:text-[#047857] disabled:opacity-50 cursor-pointer"
            >
              <span>{loadingSamples ? 'Loading Samples...' : t.documentsPage.loadSamplesBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#047857] px-4 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#065F46] cursor-pointer"
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            <span>+ Add Documents</span>
          </button>
        </div>
      }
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

      <div className="space-y-5">
        {/* Top Target Scholarship + Compact Zero-Retention Bar */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#0B1528]/11 bg-[#F8FAFC] px-4 py-3.5 shadow-[0_1px_2px_rgba(11,21,40,0.03)] lg:flex-row lg:items-center">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <label
              htmlFor="doc-scheme-select"
              className="text-xs font-bold uppercase tracking-wider text-[#0B1528]/70 shrink-0"
            >
              Target Scheme:
            </label>
            <select
              id="doc-scheme-select"
              value={selectedSlug}
              onChange={(e) => handleSelectScheme(e.target.value)}
              className="min-w-[240px] flex-1 max-w-md rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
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

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#0B1528]/75">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              <span>Zero-retention in-memory inspection (PDF/JPG/PNG &le; 10 MB)</span>
            </span>
            <button
              type="button"
              onClick={() => setInfoOpen((prev) => !prev)}
              aria-expanded={infoOpen}
              className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:underline cursor-pointer"
            >
              <span>Privacy &amp; Model Info</span>
              {infoOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {infoOpen && (
          <div className="space-y-3 rounded-2xl border border-[#0B1528]/11 bg-[#F8FAFC] p-4">
            <PhaseNotice
              surface="porcelain"
              title={t.documentsPage.privacyTitle}
              description={t.documentsPage.privacyBody}
            />
            {docStatus && (
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <StatusBadge tone={docStatus.gemini_configured ? 'emerald-soft' : 'dashed'}>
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

        {schemesError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#991B1B]/25 bg-[#B91C1C]/[0.06] px-4 py-3 text-xs text-[#991B1B]"
          >
            <span className="font-semibold">{schemesError}</span>
            <button
              type="button"
              onClick={() => {
                setSchemesError('')
                setSchemesLoading(true)
                setSchemesReloadTick((prev) => prev + 1)
              }}
              className="rounded-lg bg-[#047857] px-3 py-1.5 font-semibold text-[#F8FAFC] hover:bg-[#065F46] cursor-pointer"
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

        {/* Mobile Segmented Pane Switcher (< lg) */}
        <div
          role="tablist"
          aria-label="Document workstation sections"
          className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.03] p-1 lg:hidden"
        >
          {(
            [
              { id: 'queue', label: `Queue (${stagedFiles.length})` },
              { id: 'preview', label: 'Preview' },
              { id: 'analysis', label: 'Analysis' },
            ] as const
          ).map((pane) => (
            <button
              key={pane.id}
              type="button"
              role="tab"
              aria-selected={mobilePane === pane.id}
              onClick={() => setMobilePane(pane.id)}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                mobilePane === pane.id
                  ? 'bg-[#047857] text-[#F8FAFC]'
                  : 'text-[#0B1528]/75'
              }`}
            >
              {pane.label}
            </button>
          ))}
        </div>

        {/* Concept Board 3-Column Workstation: LEFT Queue | CENTER Preview | RIGHT Extraction/Readiness */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* LEFT COLUMN (3 cols): My Documents Queue & Controls */}
          <section
            aria-label="Document queue and consent"
            className={`space-y-4 rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-4 shadow-[0_1px_2px_rgba(11,21,40,0.04)] lg:col-span-3 ${
              mobilePane === 'queue' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#0B1528]/10 pb-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-bold text-[#0B1528]">My Documents</h2>
                <span className="rounded-full bg-[#0B1528]/[0.07] px-2 py-0.5 text-[11px] font-bold text-[#0B1528] tabular-nums">
                  {stagedFiles.length}/{MAX_FILES}
                </span>
              </div>
              {stagedFiles.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-xs font-semibold text-[#0B1528]/60 hover:text-[#991B1B] cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            {stagedFiles.length === 0 ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                  isDragging ? 'border-[#047857] bg-[#047857]/[0.05]' : 'border-[#0B1528]/18 bg-[#0B1528]/[0.02]'
                }`}
              >
                <UploadCloud className="mx-auto h-7 w-7 text-[#047857]" aria-hidden="true" />
                <p className="mt-2 font-display text-xs font-bold text-[#0B1528]">
                  {t.documentsPage.dropTitle}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#0B1528]/65">
                  {t.documentsPage.dropHint}
                </p>
                <div className="mt-3.5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl bg-[#047857] px-3 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] cursor-pointer"
                  >
                    {t.documentsPage.chooseFiles}
                  </button>
                  <button
                    type="button"
                    disabled={loadingSamples}
                    onClick={() => void loadSyntheticSamples()}
                    className="rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
                  >
                    {loadingSamples ? 'Loading...' : t.documentsPage.loadSamplesBtn}
                  </button>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {stagedFiles.map((item, idx) => {
                  const selected = idx === safeActiveIdx
                  const extracted =
                    analyzedDocs[idx] ??
                    analyzedDocs.find((d) => d.file_name === item.file.name) ??
                    null
                  const statusLabel = analyzing && selected
                    ? 'Processing...'
                    : extracted
                      ? extracted.manual_review_needed
                        ? 'Review Needed'
                        : extracted.provider_used === 'manual-user-confirmed'
                          ? 'Manual Confirmed'
                          : 'Analyzed ✓'
                      : 'Queued'

                  return (
                    <li
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                        selected
                          ? 'border-[#047857] bg-[#047857]/[0.06]'
                          : 'border-[#0B1528]/12 bg-[#F8FAFC] hover:border-[#047857]/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDocIdx(idx)
                          setMobilePane('preview')
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                      >
                        <FileText
                          className={`h-4 w-4 shrink-0 ${
                            selected ? 'text-[#047857]' : 'text-[#0B1528]/60'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#0B1528]">
                            {item.file.name}
                          </p>
                          <p
                            className={`text-[11px] font-medium ${
                              extracted?.manual_review_needed
                                ? 'text-[#92400E]'
                                : extracted
                                  ? 'text-[#047857]'
                                  : 'text-[#0B1528]/55'
                            }`}
                          >
                            {statusLabel}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStagedFile(item.id)}
                        aria-label={`Remove ${item.file.name}`}
                        className="rounded-lg p-1.5 text-[#0B1528]/50 hover:bg-[#0B1528]/[0.06] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            {/* Consent & Adaption Checkboxes */}
            <div className="space-y-2.5 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] p-3 text-xs text-[#0B1528]/85">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#047857]"
                />
                <span className="font-medium leading-snug">{t.documentsPage.consentLabel}</span>
              </label>

              <label className="flex items-start gap-2 border-t border-[#0B1528]/10 pt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAdaptionPlan}
                  onChange={(e) => setIncludeAdaptionPlan(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#047857]"
                />
                <span className="leading-snug">
                  Include Adaption AI prep plan (metadata only, zero PII)
                </span>
              </label>
            </div>

            {fileError && (
              <p
                role="alert"
                className="rounded-xl border border-[#991B1B]/25 bg-[#B91C1C]/[0.06] px-3 py-2.5 text-xs font-semibold text-[#991B1B]"
              >
                {fileError}
              </p>
            )}

            <div className="space-y-2">
              <MagneticButton
                type="button"
                variant="primary"
                disabled={analyzing || stagedFiles.length === 0}
                onClick={() => void handleAnalyze()}
                className="w-full py-2.5 text-xs"
              >
                {analyzing && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F8FAFC]" />}
                <span>
                  {analyzing ? t.documentsPage.analyzingBtn : t.documentsPage.analyzeBtn}
                </span>
              </MagneticButton>

              <button
                type="button"
                disabled={inspectingReadiness || analyzing}
                onClick={() => void handleCheckEmptyReadiness()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#0B1528]/18 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1528] transition-colors hover:border-[#047857] disabled:opacity-60 cursor-pointer"
              >
                {inspectingReadiness && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#047857]" aria-hidden="true" />}
                <span>{inspectingReadiness ? 'Loading Checklist...' : 'Inspect Scheme Checklist Only'}</span>
              </button>
            </div>
          </section>

          {/* CENTER COLUMN (5 cols): Large Studio Document Preview Viewport */}
          <section
            aria-label="Document preview stage"
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`overflow-hidden rounded-2xl border border-[#0B1528]/14 bg-[#0B1528] text-[#F8FAFC] shadow-[0_12px_36px_-14px_rgba(11,21,40,0.28)] lg:col-span-5 ${
              mobilePane === 'preview' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Preview Toolbar Header matching Concept Board 01 & 02 */}
            <div className="flex items-center justify-between gap-2 border-b border-[#F8FAFC]/12 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-3.5 w-3.5 shrink-0 text-[#047857]" aria-hidden="true" />
                <span className="truncate font-semibold text-[#F8FAFC]">
                  {activeStagedFile ? activeStagedFile.file.name : 'No file staged'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 text-[#F8FAFC]/80">
                <span className="rounded bg-[#F8FAFC]/10 px-2 py-0.5 text-[11px] font-medium tabular-nums">
                  {stagedFiles.length > 0 ? `${safeActiveIdx + 1} / ${stagedFiles.length}` : '0 / 0'}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.max(75, z - 15))}
                  aria-label="Zoom out document preview"
                  className="rounded p-1 hover:bg-[#F8FAFC]/12 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-[11px] font-semibold tabular-nums">
                  {previewZoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.min(160, z + 15))}
                  aria-label="Zoom in document preview"
                  className="rounded p-1 hover:bg-[#F8FAFC]/12 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Active Document Stage */}
            <div className="relative flex min-h-[380px] items-center justify-center overflow-hidden bg-[#0B1528] p-5 sm:min-h-[460px]">
              {!activeStagedFile && (
                <EngravedIrisSpecimen
                  surface="navy"
                  accentOpacity={0.14}
                  className="pointer-events-none absolute -bottom-24 right-[-20px] h-64 w-64"
                />
              )}
              {/* Real Processing Scan Sweep Strictly During Actual Upload/Gemini Processing */}
              {analyzing && (
                <>
                  {!prefersReducedMotion && (
                    <motion.div
                      aria-hidden="true"
                      initial={{ top: '4%' }}
                      animate={{ top: ['4%', '92%', '4%'] }}
                      transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute inset-x-4 z-20"
                    >
                      <div className="h-0.5 w-full bg-[#047857] shadow-[0_0_20px_rgba(4,120,87,0.95)]" />
                      <div
                        className="h-10 w-full"
                        style={{
                          background:
                            'linear-gradient(to bottom, rgba(4, 120, 87, 0.25), rgba(4, 120, 87, 0))',
                        }}
                      />
                    </motion.div>
                  )}
                  <span className="absolute right-4 top-4 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#047857] px-3 py-1 text-xs font-bold text-[#F8FAFC] shadow-lg">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Processing in-memory...</span>
                  </span>
                </>
              )}

              {!activeStagedFile ? (
                <div className="relative z-10 max-w-xs space-y-3 text-center">
                  <UploadCloud className="mx-auto h-10 w-10 text-[#34D399]" aria-hidden="true" />
                  <p className="font-display text-sm font-bold text-[#F8FAFC]">
                    Drop or load synthetic certificates
                  </p>
                  <p className="text-xs leading-relaxed text-[#F8FAFC]/70">
                    Select files from the left queue or load synthetic demo certificates to inspect structured extraction without transmitting real PII.
                  </p>
                </div>
              ) : (
                <div
                  style={{ transform: `scale(${previewZoom / 100})`, transformOrigin: 'center center' }}
                  className="transition-transform duration-150"
                >
                  {activeStagedFile.isImage && activeStagedFile.previewUrl ? (
                    <img
                      src={activeStagedFile.previewUrl}
                      alt={`Preview of ${activeStagedFile.file.name}`}
                      className="max-h-[390px] max-w-full rounded-lg border border-[#F8FAFC]/15 bg-[#F8FAFC] object-contain shadow-xl"
                    />
                  ) : (
                    <div className="w-72 rounded-xl border border-[#F8FAFC]/20 bg-[#F8FAFC] p-6 text-center text-[#0B1528] shadow-2xl sm:w-80">
                      <FileText className="mx-auto h-10 w-10 text-[#047857]" aria-hidden="true" />
                      <p className="mt-3 font-display text-sm font-bold text-[#0B1528] break-all">
                        {activeStagedFile.file.name}
                      </p>
                      <p className="mt-1 text-xs text-[#0B1528]/60 tabular-nums">
                        PDF Document · {(activeStagedFile.file.size / 1024).toFixed(1)} KB
                      </p>
                      <div className="mt-4 space-y-2 border-t border-[#0B1528]/10 pt-3 text-left text-[11px] text-[#0B1528]/70">
                        <div className="h-2 w-4/5 rounded bg-[#0B1528]/10" />
                        <div className="h-2 w-full rounded bg-[#0B1528]/10" />
                        <div className="h-2 w-2/3 rounded bg-[#0B1528]/10" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Connection Strip Synchronized with Right Inspector (No Fabricated BBoxes) */}
            {activeExtractedDoc && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F8FAFC]/12 bg-[#F8FAFC]/[0.04] px-4 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#F8FAFC]/85">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                  <span>Classified: {activeExtractedDoc.document_label}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRightTab('extraction')
                    setMobilePane('analysis')
                  }}
                  className="font-semibold text-[#047857] hover:underline cursor-pointer"
                >
                  Inspect fields →
                </button>
              </div>
            )}
          </section>

          {/* RIGHT COLUMN (4 cols): Segmented Extraction & Deterministic Readiness Workbench */}
          <section
            aria-label="Extraction metadata and scheme readiness"
            className={`rounded-2xl border border-[#0B1528]/12 bg-[#F8FAFC] p-5 shadow-[0_1px_2px_rgba(11,21,40,0.04)] lg:col-span-4 ${
              mobilePane === 'analysis' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Segmented Tab Bar matching Concept Boards */}
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#0B1528]/12 bg-[#0B1528]/[0.03] p-1">
              <button
                type="button"
                onClick={() => setRightTab('extraction')}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  rightTab === 'extraction'
                    ? 'bg-[#0B1528] text-[#F8FAFC]'
                    : 'text-[#0B1528]/70 hover:text-[#0B1528]'
                }`}
              >
                Extraction {analyzedDocs.length > 0 ? `(${analyzedDocs.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setRightTab('readiness')}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  rightTab === 'readiness'
                    ? 'bg-[#047857] text-[#F8FAFC]'
                    : 'text-[#0B1528]/70 hover:text-[#0B1528]'
                }`}
              >
                Readiness {activeReadiness ? `(${activeReadiness.readiness_percentage}%)` : ''}
              </button>
            </div>

            {analysisResult?.provider_notice && (
              <div className="mt-4">
                <PhaseNotice
                  surface="porcelain"
                  tone="warning"
                  title={`Provider Status (${analysisResult.gemini_status} · ${analysisResult.gemini_model})`}
                  description={analysisResult.provider_notice}
                />
              </div>
            )}

            {/* TAB 1: EXTRACTION (Synchronized with Center Selected File) */}
            {rightTab === 'extraction' && (
              <div className="mt-5 space-y-4">
                {!activeExtractedDoc ? (
                  <div className="space-y-3 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] p-5">
                    <p className="font-display text-base font-bold text-[#0B1528]">
                      No extracted metadata yet
                    </p>
                    <p className="text-xs leading-relaxed text-[#0B1528]/70">
                      Selected scheme: <strong>{resolvedSelectedTitle}</strong>. Stage certificates on the left, confirm consent, and run <strong>{t.documentsPage.analyzeBtn}</strong>—or switch to <strong>Readiness</strong> to review required documents right away.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {stagedFiles.length === 0 && (
                        <button
                          type="button"
                          disabled={loadingSamples}
                          onClick={() => void loadSyntheticSamples()}
                          className="rounded-xl bg-[#047857] px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] cursor-pointer"
                        >
                          {loadingSamples ? 'Loading...' : t.documentsPage.loadSamplesBtn}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCheckEmptyReadiness()}
                        className="rounded-xl border border-[#0B1528]/18 px-3.5 py-2 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
                      >
                        Inspect Scheme Checklist
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B1528]/10 pb-3">
                      <StatusBadge tone={confidenceTone(activeExtractedDoc.confidence)}>
                        {activeExtractedDoc.document_label}
                      </StatusBadge>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                        {activeExtractedDoc.provider_used === 'manual-user-confirmed'
                          ? 'User-Confirmed (Manual)'
                          : `AI-Extracted (${activeExtractedDoc.confidence})`}
                      </span>
                    </div>

                    <p className="font-display text-sm font-bold text-[#0B1528] [overflow-wrap:anywhere]">
                      {activeExtractedDoc.file_name}
                    </p>

                    <dl className="divide-y divide-[#0B1528]/10 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] px-3.5 text-xs">
                      <div className="flex justify-between gap-3 py-2.5">
                        <dt className="font-semibold text-[#0B1528]/60">Document Type</dt>
                        <dd className="text-right font-bold text-[#0B1528]">
                          {activeExtractedDoc.document_label}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3 py-2.5">
                        <dt className="font-semibold text-[#0B1528]/60">Issuing Authority</dt>
                        <dd className="text-right font-semibold text-[#0B1528]">
                          {activeExtractedDoc.issuing_authority ?? 'Not detected'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3 py-2.5">
                        <dt className="font-semibold text-[#0B1528]/60">Academic Year</dt>
                        <dd className="text-right font-semibold text-[#0B1528]">
                          {activeExtractedDoc.academic_year ?? 'Uncertain / N/A'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3 py-2.5">
                        <dt className="font-semibold text-[#0B1528]/60">Issue Date</dt>
                        <dd className="text-right font-semibold text-[#0B1528]">
                          {activeExtractedDoc.issue_date ?? 'Not detected'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3 py-2.5">
                        <dt className="font-semibold text-[#0B1528]/60">Valid Until</dt>
                        <dd className="text-right font-semibold text-[#0B1528]">
                          {activeExtractedDoc.valid_until ?? 'Not specified'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3 py-2.5">
                        <dt className="font-semibold text-[#0B1528]/60">Detected State</dt>
                        <dd className="text-right font-semibold text-[#0B1528]">
                          {activeExtractedDoc.state_or_ut ?? 'Not specified'}
                        </dd>
                      </div>
                    </dl>

                    {activeExtractedDoc.uncertainty_reason && (
                      <p className="rounded-xl border border-[#B45309]/25 bg-[#B45309]/[0.06] px-3 py-2 text-xs font-medium text-[#92400E]">
                        {activeExtractedDoc.uncertainty_reason}
                      </p>
                    )}

                    {activeExtractedDoc.sensitive_document_warning && (
                      <p className="rounded-xl border border-[#991B1B]/30 bg-[#B91C1C]/[0.07] px-3 py-2 text-xs font-semibold text-[#991B1B]">
                        {activeExtractedDoc.sensitive_document_warning}
                      </p>
                    )}

                    {activeExtractedDoc.validity_warning && (
                      <p className="rounded-xl border border-[#B45309]/25 bg-[#B45309]/[0.06] px-3 py-2 text-xs font-medium text-[#92400E]">
                        {activeExtractedDoc.validity_warning}
                      </p>
                    )}

                    {!activeExtractedDoc.sensitive_document_warning &&
                      (activeExtractedDoc.manual_review_needed ||
                        activeExtractedDoc.provider_used === 'manual-user-confirmed') && (
                        <div className="space-y-1.5 rounded-xl border border-[#047857]/30 bg-[#047857]/[0.05] p-3">
                          <label
                            htmlFor="manual-doc-select-active"
                            className="block text-xs font-bold text-[#047857]"
                          >
                            Manual Confirmation Workflow (Not AI Extraction)
                          </label>
                          <select
                            id="manual-doc-select-active"
                            value={activeExtractedDoc.document_type}
                            onChange={(e) => {
                              const idxInResult = analyzedDocs.indexOf(activeExtractedDoc)
                              void handleManualClassifyDocument(
                                idxInResult >= 0 ? idxInResult : safeActiveIdx,
                                e.target.value as DocumentCategory,
                              )
                            }}
                            className="w-full rounded-lg border border-[#0B1528]/20 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0B1528] focus:border-[#047857] focus:outline-none cursor-pointer"
                          >
                            {MANUAL_CATEGORY_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {MANUAL_CATEGORY_LABELS[option][language]}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                    <div className="flex items-center gap-2 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.06] px-3.5 py-2.5 text-xs font-medium text-[#0B1528]">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                      <span>Verify extracted fields carefully before submitting on portals.</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: DETERMINISTIC APPLICATION READINESS */}
            {rightTab === 'readiness' && (
              <div className="mt-5 space-y-5">
                {!activeReadiness ? (
                  <div className="space-y-3 rounded-xl border border-[#0B1528]/10 bg-[#0B1528]/[0.02] p-5">
                    <p className="font-display text-base font-bold text-[#0B1528]">
                      Compute Scheme Readiness
                    </p>
                    <p className="text-xs leading-relaxed text-[#0B1528]/70">
                      Compare staged/confirmed documents against the <strong>{resolvedSelectedTitle}</strong> official checklist.
                    </p>
                    <button
                      type="button"
                      disabled={inspectingReadiness || analyzing}
                      onClick={() => void handleCheckEmptyReadiness()}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
                    >
                      {inspectingReadiness && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F8FAFC]" aria-hidden="true" />}
                      <span>{inspectingReadiness ? 'Loading Checklist...' : 'Load Required Documents Checklist'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-4 border-b border-[#0B1528]/10 pb-4">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                          {t.documentsPage.readinessTitle}
                        </p>
                        <h3 className="mt-0.5 truncate font-display text-base font-bold text-[#0B1528]">
                          {activeReadiness.scheme_title}
                        </h3>
                        <p className="mt-1 text-xs text-[#0B1528]/70">
                          <strong className="text-[#047857]">
                            {activeReadiness.mandatory_satisfied}/{activeReadiness.mandatory_total}
                          </strong>{' '}
                          Mandatory Ready · {activeReadiness.application_deadline}
                        </p>
                      </div>
                      <ReadinessRing
                        percentage={activeReadiness.readiness_percentage}
                        surface="porcelain"
                        size="md"
                        label="Ready"
                      />
                    </div>

                    <div
                      role="progressbar"
                      aria-valuenow={activeReadiness.readiness_percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2 w-full overflow-hidden rounded-full bg-[#0B1528]/12"
                    >
                      <div
                        style={{ width: `${activeReadiness.readiness_percentage}%` }}
                        className="h-full rounded-full bg-[#047857] transition-all duration-500"
                      />
                    </div>

                    <p className="text-[11px] leading-relaxed text-[#0B1528]/70">
                      {t.documentsPage.readinessDisclaimer}
                    </p>

                    {activeReadiness.validity_issues.length > 0 && (
                      <div className="space-y-1 rounded-xl border border-[#B45309]/25 bg-[#B45309]/[0.06] p-3 text-xs text-[#92400E]">
                        <p className="flex items-center gap-1.5 font-bold">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.documentsPage.validityHeading}</span>
                        </p>
                        <ul className="list-disc space-y-0.5 pl-4">
                          {activeReadiness.validity_issues.map((issue) => (
                            <li key={issue}>{issue}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Missing Mandatory Checklist */}
                    <div className="space-y-2 rounded-xl border border-[#0B1528]/14 bg-[#0B1528]/[0.025] p-3.5 text-xs">
                      <p className="flex items-center gap-1.5 font-bold text-[#0B1528]">
                        <XCircle className="h-3.5 w-3.5 text-[#991B1B]" aria-hidden="true" />
                        <span>{t.documentsPage.missingMandatoryHeading}</span>
                      </p>
                      {activeReadiness.missing_mandatory_documents.length === 0 ? (
                        <p className="font-semibold text-[#047857]">All mandatory items satisfied.</p>
                      ) : (
                        <ul className="space-y-2">
                          {activeReadiness.missing_mandatory_documents.map((doc) => (
                            <li key={doc.document_code} className="rounded-lg bg-[#F8FAFC] p-2.5">
                              <p className="font-bold text-[#0B1528]">{doc.document_name}</p>
                              <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B1528]/85 cursor-pointer">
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
                                    ? 'Confirmed privately (no upload)'
                                    : 'Mark available manually'}
                                </span>
                              </label>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Present Documents */}
                    {activeReadiness.present_documents.length > 0 && (
                      <div className="space-y-2 rounded-xl border border-[#047857]/25 bg-[#047857]/[0.04] p-3.5 text-xs">
                        <p className="flex items-center gap-1.5 font-bold text-[#047857]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.documentsPage.presentHeading}</span>
                        </p>
                        <ul className="space-y-1.5">
                          {activeReadiness.present_documents.map((doc) => (
                            <li key={doc.document_code} className="rounded-lg bg-[#F8FAFC] p-2">
                              <p className="font-bold text-[#0B1528]">{doc.document_name}</p>
                              {doc.matched_files.length > 0 && (
                                <p className="text-[11px] text-[#047857]">
                                  Matched: {doc.matched_files.join(', ')}
                                </p>
                              )}
                              {doc.status === 'manual_confirmed' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleToggleManualConfirmation(doc.document_code)
                                  }
                                  className="mt-1 text-[11px] font-semibold text-[#0B1528]/70 underline cursor-pointer"
                                >
                                  Undo manual confirmation
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Deterministic Next Steps + Adaption Prep Plan */}
                    <div className="space-y-2.5 rounded-xl bg-[#0B1528] p-4 text-xs text-[#F8FAFC]">
                      <p className="font-bold uppercase tracking-wider text-[#F8FAFC]">
                        {t.documentsPage.nextStepsHeading}
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-[#F8FAFC]/85">
                        {activeReadiness.personalized_next_steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>

                      {activeReadiness.adaption_plan && (
                        <div className="mt-2.5 border-t border-[#F8FAFC]/15 pt-2.5">
                          <p className="flex items-center gap-1.5 font-bold text-[#047857]">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t.documentsPage.adaptionPlanHeading} (AI Recommendation)</span>
                          </p>
                          <FormattedProse
                            text={activeReadiness.adaption_plan}
                            tone="navy"
                            className="mt-1 text-[#F8FAFC]/90"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {isAuthenticated ? (
                        <button
                          type="button"
                          disabled={savingChecklist}
                          onClick={() => void handleSaveChecklistToWorkspace()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1528] px-4 py-2 text-xs font-semibold text-[#F8FAFC] hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5 text-[#047857]" />
                          <span>
                            {savingChecklist ? 'Saving...' : t.documentsPage.saveChecklistBtn}
                          </span>
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium text-[#047857]">
                          {t.documentsPage.signInToSaveHint}
                        </span>
                      )}

                      <a
                        href={activeReadiness.official_page_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1528] hover:text-[#047857]"
                      >
                        <span>Official Portal</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    {saveMessage && (
                      <p
                        role="status"
                        className="rounded-xl border border-[#047857]/30 bg-[#047857]/[0.08] px-3 py-2 text-xs font-semibold text-[#0B1528]"
                      >
                        {saveMessage}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </PageShell>
  )
}
