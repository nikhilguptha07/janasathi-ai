import { useRef, useState, type ChangeEvent } from 'react'
import { FileSearch, Trash2, UploadCloud } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useSession } from '../context/contextStore'

const SAMPLE_ARCHETYPES = [
  {
    label: 'Rejection / Deficiency Notice',
    statusTag: 'REASON FOUND',
    summary:
      'In Phase 2, Gemini API multimodal parsing extracts exact administrative deficiency clauses (e.g., mismatch in income certificate date or missing attestation) and explains corrective action in English, Telugu, or Hindi.',
  },
  {
    label: 'Scheme Circular PDF',
    statusTag: 'CHECKLIST READY',
    summary:
      'Dense government notifications are converted into plain-language eligibility thresholds, validity windows, and attested document checklists.',
  },
] as const

export function DocumentsPage() {
  const { documentsDraft, addDocumentDraft, removeDocumentDraft } = useSession()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedSample, setSelectedSample] = useState(0)

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    Array.from(files).forEach((file) => {
      addDocumentDraft({
        id: `${Date.now()}-${file.name}`,
        fileName: file.name,
        fileSizeBytes: file.size,
        mimeType: file.type || 'application/octet-stream',
        inspectedAt: new Date().toLocaleTimeString(),
        phase1Note:
          'Metadata staged locally. Phase 2 FastAPI + Gemini API integration will securely extract document fields and explain requirements.',
      })
    })
    e.target.value = ''
  }

  return (
    <PageShell
      eyebrow="03 / Document Intelligence"
      title="Turn dense notices into clear checklists."
      subtitle="Inspect document preparation workflows designed for Phase 2 Gemini API multimodal document understanding and multilingual translation."
      badge="Gemini API Pipeline · Phase 2"
    >
      <div className="space-y-8">
        <PhaseNotice description="Privacy First in Phase 1: Files selected here stay strictly inside your browser session and are never uploaded externally. Phase 2 connects securely through FastAPI without exposing API keys." />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Staging Dropzone */}
          <EditorialCard surface="dark" className="space-y-6 lg:col-span-6">
            <div className="flex items-center gap-3">
              <FileSearch className="h-5 w-5 text-[#FF806A]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#FFE5DE]">
                Stage Document for Inspection
              </h2>
            </div>

            <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#A52E36]/65 bg-[#351016] px-6 py-12 text-center">
              <UploadCloud className="h-10 w-10 text-[#FF806A]" aria-hidden="true" />
              <p className="mt-4 font-display text-base font-bold text-[#FFE5DE]">
                Select a PDF, image, or circular locally
              </p>
              <p className="mt-1.5 max-w-sm text-xs text-[#FFB29D]/80">
                Inspects local metadata immediately in Phase 1; multimodal OCR &amp; translation runs in
                Phase 2.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,image/*,.txt"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Choose document files"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-6 rounded-full bg-[#FF806A] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#351016] transition-colors hover:bg-[#FFE5DE] cursor-pointer"
              >
                Choose File
              </button>
            </div>

            {documentsDraft.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FFB29D]">
                  Staged in Browser ({documentsDraft.length})
                </h3>
                {documentsDraft.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-start justify-between gap-4 rounded-2xl border border-[#A52E36]/45 p-4"
                  >
                    <div className="space-y-1">
                      <p className="font-display text-sm font-bold text-[#FFE5DE]">{doc.fileName}</p>
                      <p className="text-xs text-[#FFB29D]/75">
                        {(doc.fileSizeBytes / 1024).toFixed(1)} KB · {doc.mimeType} · {doc.inspectedAt}
                      </p>
                      <p className="text-xs text-[#FF806A]">{doc.phase1Note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeDocumentDraft(doc.id)}
                      aria-label={`Remove ${doc.fileName}`}
                      className="rounded-lg p-1.5 text-[#FFB29D] hover:bg-[#A52E36]/30 hover:text-[#FFE5DE] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </EditorialCard>

          {/* How Gemini Document Clarity Works */}
          <EditorialCard surface="light" className="space-y-6 lg:col-span-6">
            <h2 className="font-display text-2xl font-bold text-[#351016]">
              Document Transformation Preview
            </h2>
            <p className="text-sm leading-relaxed text-[#351016]/80">
              Preview how JANASATHI translates confusing administrative statuses into calm citizen-ready
              guidance without implying guaranteed approval.
            </p>

            <div className="flex flex-wrap gap-2">
              {SAMPLE_ARCHETYPES.map((sample, idx) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setSelectedSample(idx)}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    selectedSample === idx
                      ? 'border-[#351016] bg-[#351016] text-[#FFE5DE]'
                      : 'border-[#A52E36]/35 text-[#351016] hover:border-[#351016]'
                  }`}
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border border-[#A52E36]/25 bg-[#FFE5DE] p-5 space-y-3">
              <StatusBadge tone="crimson">
                {SAMPLE_ARCHETYPES[selectedSample].statusTag}
              </StatusBadge>
              <p className="font-display text-lg font-bold text-[#351016]">
                {SAMPLE_ARCHETYPES[selectedSample].label}
              </p>
              <p className="text-sm leading-relaxed text-[#351016]/80">
                {SAMPLE_ARCHETYPES[selectedSample].summary}
              </p>
            </div>
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
