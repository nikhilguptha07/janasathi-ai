import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  FileCheck2,
  FileText,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { EngravedCornerFlourish } from '../components/brand/EngravedIrisArtwork'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { EmptyStatePanel } from '../components/ui/EmptyStatePanel'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { SCHEME_CATEGORY_BLUEPRINTS } from '../data/officialSources'
import { useLanguage, useSession } from '../context/contextStore'
import { fetchVerifiedSchemeDetail } from '../services/apiClient'
import {
  getCachedPublicSchemeDetail,
  setCachedPublicSchemeDetail,
} from '../services/publicSchemeCache'
import { translateWithCache } from '../services/translationCache'
import { formatStudentDeadline } from '../components/schemes/schemeDisplay'
import type { VerifiedSchemeDetail } from '../types'

function formatDeadline(raw?: string | null): { text: string; isConfirmed: boolean } {
  if (!raw || /varies|unknown|tbd|not confirmed|see official/i.test(raw)) {
    return { text: 'Not confirmed (check official portal)', isConfirmed: false }
  }
  return { text: raw, isConfirmed: true }
}

export function SchemeDetailsPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const { language, t } = useLanguage()
  const {
    savedSchemeSlugs,
    progressRemote,
    toggleSavedScheme,
    updateSchemeProgress,
  } = useSession()

  const [dbScheme, setDbScheme] = useState<VerifiedSchemeDetail | null>(null)
  const [fetchedSlug, setFetchedSlug] = useState<string | null>(null)
  const [trackerFeedback, setTrackerFeedback] = useState('')
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({})

  const loading = Boolean(slug) && fetchedSlug !== slug

  useEffect(() => {
    if (!slug) return
    const cached = getCachedPublicSchemeDetail(slug)
    if (cached) {
      setDbScheme(cached)
      setFetchedSlug(slug)
    }
    const controller = new AbortController()
    void fetchVerifiedSchemeDetail(slug, controller.signal).then((res) => {
      if (controller.signal.aborted) return
      if (res.ok && res.data) {
        setCachedPublicSchemeDetail(slug, res.data)
        setDbScheme(res.data)
      } else if (!cached) {
        setDbScheme(null)
      }
      setFetchedSlug(slug)
    })
    return () => controller.abort()
  }, [slug])

  useEffect(() => {
    if (language === 'en' || !dbScheme) {
      setTranslatedMap({})
      return
    }
    const controller = new AbortController()
    const texts = [
      dbScheme.summary,
      dbScheme.benefits_summary,
      ...dbScheme.eligibility_rules.map((r) => r.description),
      ...dbScheme.required_documents.map((d) => d.notes),
    ].filter(Boolean)

    void translateWithCache(language, texts, `scheme:${dbScheme.slug}`, controller.signal).then(
      (res) => {
        if (controller.signal.aborted) return
        setTranslatedMap(res.map)
      },
    )
    return () => controller.abort()
  }, [language, dbScheme])

  const tx = (raw: string) => translatedMap[raw] ?? raw

  const isSaved = savedSchemeSlugs.includes(slug)
  const trackedRecord = progressRemote.find((p) => p.scheme_slug === slug)

  const handleStartPreparation = async () => {
    if (!dbScheme) return
    const res = await updateSchemeProgress(dbScheme.slug, {
      scheme_id: dbScheme.id,
      status: trackedRecord?.status ?? 'preparing_documents',
      checklist_state: trackedRecord?.checklist_state ?? {},
    })
    setTrackerFeedback(
      res.ok
        ? 'Added to your Dashboard preparation checklist.'
        : res.error ?? 'Could not save preparation state.',
    )
  }

  if (loading) {
    return (
      <PageShell
        eyebrow="Scheme Record"
        title="Loading verified details..."
        subtitle="Retrieving official requirements, benefits, and documentation checklists."
        surface="porcelain"
      >
        <div className="space-y-4">
          <div className="h-44 animate-pulse rounded-2xl border border-[#0B1528]/10 bg-[#0B1528]/[0.04]" />
          <div className="h-72 animate-pulse rounded-2xl border border-[#0B1528]/10 bg-[#0B1528]/[0.04]" />
        </div>
      </PageShell>
    )
  }

  if (dbScheme) {
    const deadline = formatDeadline(dbScheme.application_deadline)
    const studentDeadline = formatStudentDeadline(
      dbScheme.application_deadline,
      {
        notConfirmed: t.schemesPage.deadlineNotConfirmed,
        closed: t.schemesPage.deadlineClosed,
      },
      language,
    )
    return (
      <PageShell
        eyebrow={dbScheme.category}
        title={dbScheme.title}
        subtitle={dbScheme.ministry_name}
        badge={dbScheme.state_or_ut || 'Central Government'}
        surface="porcelain"
        actions={
          <Link
            to="/schemes"
            className="inline-flex items-center gap-2 rounded-xl border border-[#0B1528]/20 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0B1528] hover:border-[#047857]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.schemeDetails.backToExplorer}</span>
          </Link>
        }
      >
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Main Organized Sections (left 8 columns) */}
          <div className="space-y-8 lg:col-span-8">
            {/* 1. Overview */}
            <EditorialCard surface="porcelain">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#047857]">
                01 · Overview
              </p>
              <p className="mt-3 text-base leading-relaxed text-[#0B1528]/85">
                {tx(dbScheme.summary)}
              </p>
              <div className="mt-5 grid gap-4 border-t border-[#0B1528]/10 pt-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="block text-[#0B1528]/60">Jurisdiction</span>
                  <strong className="mt-0.5 block font-semibold text-[#0B1528]">
                    {dbScheme.state_or_ut || 'All India (Central)'}
                  </strong>
                </div>
                <div>
                  <span className="block text-[#0B1528]/60">{t.schemesPage.studentDeadlineLabel}</span>
                  <strong className="mt-0.5 block font-semibold text-[#0B1528]">
                    {studentDeadline.text}
                  </strong>
                </div>
                <div>
                  <span className="block text-[#0B1528]/60">Last Verified</span>
                  <strong className="mt-0.5 block font-semibold text-[#0B1528]">
                    {dbScheme.last_verified_at
                      ? new Date(dbScheme.last_verified_at).toLocaleDateString('en-IN')
                      : 'Verified registry'}
                  </strong>
                </div>
              </div>
            </EditorialCard>

            {/* 2. Benefits */}
            <EditorialCard surface="navy" className="relative overflow-hidden">
              <EngravedCornerFlourish
                surface="navy"
                className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 opacity-20"
              />
              <div className="relative z-10">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6EE7B7]">
                  02 · {t.schemeDetails.benefitsTitle}
                </p>
                <p className="mt-3 font-display text-lg font-semibold leading-relaxed text-[#F8FAFC] sm:text-xl">
                  {tx(dbScheme.benefits_summary)}
                </p>
                {dbScheme.application_deadline && (
                  <div className="mt-4 border-t border-[#F8FAFC]/15 pt-3 text-xs leading-relaxed text-[#F8FAFC]/80">
                    <strong className="font-semibold text-[#F8FAFC]">
                      {t.schemeDetails.deadlineTitle}:{' '}
                    </strong>
                    <span>{deadline.text}</span>
                  </div>
                )}
              </div>
            </EditorialCard>

            {/* 3. Eligibility Requirements */}
            <EditorialCard surface="porcelain">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-[#0B1528]">
                  03 · {t.schemeDetails.rulesTitle}
                </h2>
                <StatusBadge tone="navy">
                  {dbScheme.eligibility_rules.length} Rule{dbScheme.eligibility_rules.length === 1 ? '' : 's'}
                </StatusBadge>
              </div>

              {dbScheme.eligibility_rules.length === 0 ? (
                <p className="mt-4 text-sm text-[#0B1528]/70">
                  Refer to the official source portal for complete eligibility conditions.
                </p>
              ) : (
                <ul className="mt-5 divide-y divide-[#0B1528]/10 border-t border-[#0B1528]/10">
                  {dbScheme.eligibility_rules.map((rule) => (
                    <li key={rule.id} className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#0B1528]">{rule.rule_label}</h3>
                        <StatusBadge tone={rule.is_mandatory ? 'emerald' : 'outline'}>
                          {rule.is_mandatory
                            ? t.schemeDetails.mandatoryTag
                            : t.schemeDetails.conditionalTag}
                        </StatusBadge>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#0B1528]/75">
                        {tx(rule.description)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </EditorialCard>

            {/* 4. Required Documents */}
            <EditorialCard surface="porcelain">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-[#0B1528]">
                  04 · {t.schemeDetails.documentsTitle}
                </h2>
                <StatusBadge tone="navy">
                  {dbScheme.required_documents.length} Document
                  {dbScheme.required_documents.length === 1 ? '' : 's'}
                </StatusBadge>
              </div>

              {dbScheme.required_documents.length === 0 ? (
                <p className="mt-4 text-sm text-[#0B1528]/70">
                  Refer to the official source portal for the latest required documents list.
                </p>
              ) : (
                <div className="mt-5 space-y-6">
                  {dbScheme.required_documents.some((d) => d.is_mandatory) && (
                    <div>
                      <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#047857]">
                        Mandatory Certificates &amp; Proofs ({dbScheme.required_documents.filter((d) => d.is_mandatory).length})
                      </p>
                      <ul className="grid gap-3 sm:grid-cols-2">
                        {dbScheme.required_documents
                          .filter((doc) => doc.is_mandatory)
                          .map((doc) => (
                            <li
                              key={doc.id}
                              className="rounded-xl border border-[#0B1528]/14 bg-[#F8FAFC] p-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5">
                                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                                  <div>
                                    <p className="text-sm font-bold text-[#0B1528]">{doc.document_name}</p>
                                    {doc.issuing_authority && (
                                      <p className="mt-0.5 text-xs text-[#0B1528]/65">
                                        Issuing Authority: {doc.issuing_authority}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <StatusBadge tone="emerald">{t.schemeDetails.mandatoryTag}</StatusBadge>
                              </div>
                              {doc.notes && (
                                <p className="mt-2.5 text-xs leading-relaxed text-[#0B1528]/75">
                                  {tx(doc.notes)}
                                </p>
                              )}
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}

                  {dbScheme.required_documents.some((d) => !d.is_mandatory) && (
                    <div>
                      <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#0B1528]/65">
                        Conditional &amp; Case-Specific Proofs ({dbScheme.required_documents.filter((d) => !d.is_mandatory).length})
                      </p>
                      <ul className="grid gap-3 sm:grid-cols-2">
                        {dbScheme.required_documents
                          .filter((doc) => !doc.is_mandatory)
                          .map((doc) => (
                            <li
                              key={doc.id}
                              className="rounded-xl border border-dashed border-[#0B1528]/18 bg-[#F8FAFC] p-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5">
                                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#0B1528]/60" aria-hidden="true" />
                                  <div>
                                    <p className="text-sm font-bold text-[#0B1528]">{doc.document_name}</p>
                                    {doc.issuing_authority && (
                                      <p className="mt-0.5 text-xs text-[#0B1528]/65">
                                        Issuing Authority: {doc.issuing_authority}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <StatusBadge tone="dashed">{t.schemeDetails.conditionalTag}</StatusBadge>
                              </div>
                              {doc.notes && (
                                <p className="mt-2.5 text-xs leading-relaxed text-[#0B1528]/75">
                                  {tx(doc.notes)}
                                </p>
                              )}
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </EditorialCard>

            {/* 5. Application Process & Disclaimer */}
            <EditorialCard surface="porcelain">
              <h2 className="font-display text-xl font-bold text-[#0B1528]">
                05 · Application Process & Preparation Notes
              </h2>
              <ol className="mt-4 space-y-3 text-sm text-[#0B1528]/80">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#047857] text-xs font-bold text-[#F8FAFC]">
                    1
                  </span>
                  <span>
                    Check rule-by-rule eligibility to see if any mandatory condition is unmet or needs more details.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#047857] text-xs font-bold text-[#F8FAFC]">
                    2
                  </span>
                  <span>
                    Verify certificate validity and academic year in Document Intelligence before opening the portal.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#047857] text-xs font-bold text-[#F8FAFC]">
                    3
                  </span>
                  <span>
                    Submit your application directly on the official government portal linked below. JANASATHI AI does not submit applications on your behalf or guarantee approval.
                  </span>
                </li>
              </ol>
            </EditorialCard>

            {/* 6. Official Sources */}
            <EditorialCard surface="porcelain">
              <h2 className="font-display text-xl font-bold text-[#0B1528]">
                06 · {t.schemeDetails.officialSourceTitle}
              </h2>
              <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-[#0B1528]/15 bg-[#F8FAFC] p-5 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                    <p className="text-sm font-bold text-[#0B1528]">
                      {dbScheme.official_source?.name ?? dbScheme.ministry_name}
                    </p>
                  </div>
                  <p className="text-xs text-[#0B1528]/70">
                    External Official Government Website · Opens in new tab
                  </p>
                </div>
                <a
                  href={dbScheme.official_page_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0B1528] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#047857]"
                >
                  <span>{t.schemeDetails.applyOnPortal}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </EditorialCard>
          </div>

          {/* Right Sticky Application Summary (4 columns) */}
          <aside className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <EditorialCard surface="navy" className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F8FAFC]/65">
                    Application Summary
                  </p>
                  <h2 className="mt-2 font-display text-xl font-bold text-[#F8FAFC]">
                    {dbScheme.title}
                  </h2>
                </div>

                <div className="space-y-2.5 border-y border-[#F8FAFC]/15 py-4 text-xs text-[#F8FAFC]/85">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[#F8FAFC]/80">
                      <Calendar className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                      Deadline
                    </span>
                    <span className="font-semibold text-right">{deadline.text}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#F8FAFC]/80">Mandatory Rules</span>
                    <span className="font-semibold">
                      {dbScheme.eligibility_rules.filter((r) => r.is_mandatory).length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#F8FAFC]/80">Documents Listed</span>
                    <span className="font-semibold">{dbScheme.required_documents.length}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <MagneticButton
                    to={`/eligibility?scheme=${encodeURIComponent(dbScheme.slug)}`}
                    data-testid="scheme-evaluate-eligibility-cta"
                    variant="primary"
                    className="w-full gap-2 text-xs"
                  >
                    <Scale className="h-4 w-4" aria-hidden="true" />
                    <span>{t.schemeDetails.evaluateEligibility}</span>
                  </MagneticButton>

                  <MagneticButton
                    to={`/documents?scheme=${encodeURIComponent(dbScheme.slug)}`}
                    variant="ghost"
                    className="w-full gap-2 text-xs"
                  >
                    <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                    <span>Prepare Documents</span>
                  </MagneticButton>

                  <MagneticButton
                    to={`/journey?scheme=${encodeURIComponent(dbScheme.slug)}`}
                    variant="ghost"
                    className="w-full gap-2 text-xs"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    <span>{t.prepWorkspace.openPrepBtn}</span>
                  </MagneticButton>

                  <MagneticButton
                    to={`/assistant?scheme=${encodeURIComponent(dbScheme.slug)}`}
                    variant="ghost"
                    className="w-full gap-2 text-xs"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Ask AI Assistant</span>
                  </MagneticButton>

                  <button
                    type="button"
                    onClick={() => void toggleSavedScheme(dbScheme.slug, dbScheme.id)}
                    className={`flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isSaved
                        ? 'border-[#047857] bg-[#047857]/25 text-[#F8FAFC]'
                        : 'border-[#F8FAFC]/25 text-[#F8FAFC] hover:border-[#047857]'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                    <span>{isSaved ? 'Saved in Dashboard' : t.schemeDetails.bookmarkScheme}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleStartPreparation()}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[#F8FAFC]/25 px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#047857] cursor-pointer"
                  >
                    {trackedRecord ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                        <span>{t.schemeDetails.trackedInDashboard}</span>
                      </>
                    ) : (
                      <>
                        <CheckSquare className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                        <span>{t.schemeDetails.trackPreparation}</span>
                      </>
                    )}
                  </button>

                  {trackerFeedback && (
                    <p className="text-center text-xs text-[#F8FAFC]/80">{trackerFeedback}</p>
                  )}
                </div>

                <div className="border-t border-[#F8FAFC]/15 pt-4">
                  <a
                    href={dbScheme.official_page_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#F8FAFC] px-4 py-2.5 text-xs font-bold text-[#0B1528] transition-colors hover:bg-[#F8FAFC]/90"
                  >
                    <span>Visit Official Portal (External)</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                  </a>
                </div>
              </EditorialCard>
            </div>
          </aside>
        </div>
      </PageShell>
    )
  }

  // Fallback for category blueprint slugs
  const category = SCHEME_CATEGORY_BLUEPRINTS.find((item) => item.slug === slug)
  if (!category) {
    return (
      <PageShell
        eyebrow="Scheme Record"
        title="Scheme record not found"
        subtitle="The requested scholarship or public domain record could not be located."
        surface="porcelain"
      >
        <EmptyStatePanel
          title="Scholarship record not found"
          description="Return to the Verified Scheme Explorer to search Central and Andhra Pradesh scholarships."
          icon={<Scale className="h-5 w-5" aria-hidden="true" />}
          action={
            <MagneticButton to="/schemes" variant="primary" className="gap-2 text-xs">
              <span>{t.schemeDetails.backToExplorer}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </MagneticButton>
          }
        />
      </PageShell>
    )
  }

  return (
    <PageShell
      eyebrow={category.ministryScope}
      title={category.title}
      subtitle={category.summary}
      badge="Official Domain"
      surface="porcelain"
    >
      <div className="space-y-6">
        <PhaseNotice tone="info" title="Official Government Portal Directory">
          Visit the official portal below to view complete ministry circulars and current schedules.
        </PhaseNotice>
        <div className="grid gap-6 md:grid-cols-2">
          <EditorialCard surface="porcelain">
            <h2 className="font-display text-lg font-bold text-[#0B1528]">Target Beneficiaries</h2>
            <ul className="mt-3 space-y-2 text-sm text-[#0B1528]/80">
              {category.targetCitizens.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </EditorialCard>

          <EditorialCard surface="porcelain">
            <h2 className="font-display text-lg font-bold text-[#0B1528]">Expected Documentation</h2>
            <ul className="mt-3 space-y-2 text-sm text-[#0B1528]/80">
              {category.sampleDocuments.map((doc) => (
                <li key={doc} className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </EditorialCard>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <a
            href={category.officialPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#047857] px-6 py-3 text-xs font-semibold text-[#F8FAFC] hover:bg-[#047857]/90"
          >
            <span>Open {category.officialPortalName} (External Website)</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => void toggleSavedScheme(category.slug)}
            className="inline-flex items-center gap-2 rounded-full border border-[#0B1528]/20 bg-[#F8FAFC] px-5 py-3 text-xs font-semibold text-[#0B1528] hover:border-[#047857] cursor-pointer"
          >
            <Bookmark className="h-4 w-4 text-[#047857]" aria-hidden="true" />
            <span>{isSaved ? 'Saved' : 'Save Category'}</span>
          </button>
        </div>
      </div>
    </PageShell>
  )
}
