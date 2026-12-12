import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CheckSquare,
  ShieldCheck,
} from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { SCHEME_CATEGORY_BLUEPRINTS } from '../data/officialSources'
import { useLanguage, useSession } from '../context/contextStore'
import { fetchVerifiedSchemeDetail } from '../services/apiClient'
import { translateWithCache } from '../services/translationCache'
import type { VerifiedSchemeDetail } from '../types'

export function SchemeDetailsPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const { language, t } = useLanguage()
  const {
    isAuthenticated,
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
    const controller = new AbortController()
    void fetchVerifiedSchemeDetail(slug, controller.signal).then((res) => {
      if (controller.signal.aborted) return
      setDbScheme(res.ok && res.data ? res.data : null)
      setFetchedSlug(slug)
    })
    return () => controller.abort()
  }, [slug])

  useEffect(() => {
    if (language === 'en' || !dbScheme) return
    const controller = new AbortController()
    const texts = [
      dbScheme.title,
      dbScheme.summary,
      dbScheme.benefits_summary,
      dbScheme.application_deadline,
      ...dbScheme.eligibility_rules.flatMap((r) => [r.rule_label, r.description].filter(Boolean)),
      ...dbScheme.required_documents.flatMap((d) => [d.document_name, d.notes].filter(Boolean)),
    ]
    void translateWithCache(language, texts, `scheme:${dbScheme.slug}`, controller.signal).then(
      (res) => {
        if (!controller.signal.aborted) {
          setTranslatedMap((prev) => ({ ...prev, ...res.map }))
        }
      },
    )
    return () => controller.abort()
  }, [dbScheme, language])

  const tr = (text: string): string => (language === 'en' ? text : (translatedMap[text] ?? text))

  if (loading) {
    return (
      <PageShell
        surface="cream"
        eyebrow="Scheme Specification"
        title="Loading verified scheme record..."
        subtitle="Querying Python FastAPI and Supabase PostgreSQL."
      >
        <div className="h-44 animate-pulse rounded-2xl border border-[#A52E36]/20 bg-[#FFB29D]/20" />
      </PageShell>
    )
  }

  if (dbScheme) {
    const isSaved = savedSchemeSlugs.includes(dbScheme.slug)
    const trackedRecord = progressRemote.find((p) => p.scheme_slug === dbScheme.slug)
    const verifiedDate = dbScheme.last_verified_at
      ? new Date(dbScheme.last_verified_at).toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : 'Unknown'

    const handleStartPreparation = async () => {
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

    return (
      <PageShell
        surface="cream"
        eyebrow={`${dbScheme.category} · ${dbScheme.ministry_name}`}
        title={tr(dbScheme.title)}
        subtitle={tr(dbScheme.summary)}
        badge={`${
          dbScheme.government_level === 'state' && dbScheme.state_or_ut
            ? dbScheme.state_or_ut
            : 'Central Government'
        } · Verified ${verifiedDate}`}
      >
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#A52E36]/20 pb-5">
            <Link
              to="/schemes"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.schemeDetails.backToExplorer}</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3">
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => void handleStartPreparation()}
                  className="inline-flex items-center gap-2 rounded-full border border-[#351016] bg-[#351016] px-4 py-2 text-xs font-semibold text-[#FFE5DE] hover:bg-[#A52E36] cursor-pointer"
                >
                  <CheckSquare className="h-4 w-4 text-[#FF806A]" />
                  <span>
                    {trackedRecord
                      ? t.schemeDetails.trackedInDashboard
                      : t.schemeDetails.trackPreparation}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void toggleSavedScheme(dbScheme.slug, dbScheme.id)}
                className="inline-flex items-center gap-2 rounded-full border border-[#A52E36]/40 px-4 py-2 text-xs font-bold text-[#351016] hover:border-[#351016] cursor-pointer"
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-[#E25454]" />
                    <span>{t.schemeDetails.savedWorkspace}</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4 text-[#A52E36]" />
                    <span>{t.schemeDetails.bookmarkScheme}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {trackerFeedback && (
            <p
              role="status"
              className="rounded-xl border border-[#A52E36]/30 bg-[#FFB29D]/25 px-4 py-3 text-xs font-semibold text-[#351016]"
            >
              {trackerFeedback}
            </p>
          )}

          {/* Strong Benefit / Deadline / Official Portal Strip */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <EditorialCard surface="peach" className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#A52E36]">
                {t.schemeDetails.benefitsTitle}
              </p>
              <p className="font-display text-base font-bold leading-snug text-[#351016]">
                {tr(dbScheme.benefits_summary)}
              </p>
            </EditorialCard>

            <EditorialCard surface="cream" className="space-y-2">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#A52E36]">
                <Calendar className="h-3.5 w-3.5" />
                <span>{t.schemeDetails.deadlineTitle}</span>
              </p>
              <p className="text-sm font-semibold leading-relaxed text-[#351016]">
                {tr(dbScheme.application_deadline)}
              </p>
            </EditorialCard>

            <EditorialCard surface="cream" className="space-y-2">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#A52E36]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{t.schemeDetails.officialSourceTitle}</span>
              </p>
              <p className="text-sm font-bold text-[#351016]">
                {dbScheme.official_source?.name ?? 'Official Portal'}
              </p>
              <a
                href={dbScheme.official_page_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#A52E36] underline-offset-4 hover:text-[#351016] hover:underline break-all"
              >
                <span>{dbScheme.official_page_url}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </a>
            </EditorialCard>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <EditorialCard surface="cream" className="space-y-6 lg:col-span-7">
              <h2 className="font-display text-2xl font-extrabold text-[#351016]">
                {t.schemeDetails.rulesTitle}
              </h2>
              {dbScheme.eligibility_rules.length === 0 ? (
                <p className="text-sm text-[#351016]/75">
                  No structured eligibility rules recorded for this scheme yet. Refer to the official
                  source circular.
                </p>
              ) : (
                <ul className="divide-y divide-[#A52E36]/15">
                  {dbScheme.eligibility_rules.map((rule) => (
                    <li key={rule.id} className="py-4 first:pt-0 last:pb-0 text-sm text-[#351016]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-display font-bold">{tr(rule.rule_label)}</p>
                        <StatusBadge tone={rule.is_mandatory ? 'crimson' : 'peach'}>
                          {rule.is_mandatory
                            ? t.schemeDetails.mandatoryTag
                            : t.schemeDetails.conditionalTag}
                        </StatusBadge>
                      </div>
                      {rule.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#351016]/80">
                          {tr(rule.description)}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </EditorialCard>

            <EditorialCard
              surface="dark"
              className="flex flex-col justify-between space-y-6 lg:col-span-5"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-[#FF806A]">
                  <CheckSquare className="h-5 w-5" aria-hidden="true" />
                  <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
                    {t.schemeDetails.documentsTitle}
                  </h2>
                </div>
                {dbScheme.required_documents.length === 0 ? (
                  <p className="text-sm text-[#FFB29D]/80">
                    Refer to the official source portal for the latest checklist.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {dbScheme.required_documents.map((doc) => (
                      <li
                        key={doc.id}
                        className="rounded-xl border border-[#A52E36]/40 bg-[#FFE5DE]/[0.05] px-3.5 py-3 text-sm text-[#FFE5DE]"
                      >
                        <p className="font-semibold">
                          {tr(doc.document_name)}
                          {!doc.is_mandatory && (
                            <span className="ml-2 text-[10px] font-normal text-[#FFB29D]">
                              {t.schemeDetails.optionalDoc}
                            </span>
                          )}
                        </p>
                        {doc.issuing_authority && (
                          <p className="mt-0.5 text-xs text-[#FFB29D]/80">
                            Issued by: {doc.issuing_authority}
                          </p>
                        )}
                        {doc.notes && (
                          <p className="mt-0.5 text-xs text-[#FFB29D]/65">{tr(doc.notes)}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-3 border-t border-[#A52E36]/35 pt-5">
                <a
                  href={dbScheme.official_page_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FF806A] px-6 py-3 text-sm font-bold text-[#351016] transition-colors hover:bg-[#FFE5DE]"
                >
                  <span>{t.schemeDetails.applyOnPortal}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <MagneticButton
                  to={`/eligibility?scheme=${dbScheme.slug}`}
                  variant="ghost"
                  className="w-full"
                >
                  <span>{t.schemeDetails.evaluateEligibility}</span>
                </MagneticButton>
                <MagneticButton
                  to={`/documents?scheme=${dbScheme.slug}`}
                  variant="secondary"
                  className="w-full"
                >
                  <span>Verify Document Readiness</span>
                </MagneticButton>
                <MagneticButton
                  to={`/assistant?scheme=${dbScheme.slug}`}
                  variant="ghost"
                  className="w-full"
                >
                  <span>{t.eligibilityPage.explainInAssistant}</span>
                </MagneticButton>
              </div>
            </EditorialCard>
          </div>
        </div>
      </PageShell>
    )
  }

  const category =
    SCHEME_CATEGORY_BLUEPRINTS.find((item) => item.slug === slug) ?? SCHEME_CATEGORY_BLUEPRINTS[0]
  const isSaved = savedSchemeSlugs.includes(category.slug)

  return (
    <PageShell
      surface="cream"
      eyebrow={`Domain Reference · ${category.ministryScope}`}
      title={category.title}
      subtitle={category.summary}
      badge="Official Domain Reference"
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#A52E36]/20 pb-5">
          <Link
            to="/schemes"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A52E36] hover:text-[#351016]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Scheme Explorer</span>
          </Link>

          <button
            type="button"
            onClick={() => void toggleSavedScheme(category.slug)}
            className="inline-flex items-center gap-2 rounded-full border border-[#A52E36]/40 px-4 py-2 text-xs font-bold text-[#351016] hover:border-[#351016] cursor-pointer"
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="h-4 w-4 text-[#E25454]" />
                <span>Saved in Workspace</span>
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4 text-[#A52E36]" />
                <span>Bookmark Domain</span>
              </>
            )}
          </button>
        </div>

        <PhaseNotice
          surface="cream"
          description="No matching scheme row is currently loaded in Supabase verified_schemes for this slug, so this view renders the verified domain reference directory. Always confirm official circulars at the Government portal below."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <EditorialCard surface="cream" className="space-y-6 lg:col-span-7">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#351016]">
                Primary Citizen Groups Covered
              </h2>
              <ul className="mt-4 space-y-2.5">
                {category.targetCitizens.map((group) => (
                  <li key={group} className="flex items-center gap-3 text-sm text-[#351016]/85">
                    <span className="h-2 w-2 rounded-full bg-[#A52E36]" />
                    <span>{group}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#A52E36]/20 pt-6">
              <h3 className="font-display text-xl font-bold text-[#351016]">Preparation Steps</h3>
              <ol className="mt-4 space-y-3 text-sm text-[#351016]/85">
                <li>1. Confirm state/central eligibility thresholds on the official portal.</li>
                <li>2. Assemble and validate identity, domicile, and category documents.</li>
                <li>3. Submit your application directly via the authentic Government portal.</li>
              </ol>
            </div>
          </EditorialCard>

          <EditorialCard
            surface="dark"
            className="flex flex-col justify-between space-y-6 lg:col-span-5"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#FF806A]">
                <CheckSquare className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-[#FFE5DE]">
                  Expected Document Checklist
                </h2>
              </div>

              <ul className="space-y-2.5">
                {category.sampleDocuments.map((doc) => (
                  <li
                    key={doc}
                    className="rounded-xl border border-[#A52E36]/45 bg-[#FFE5DE]/[0.05] px-3.5 py-2.5 text-sm text-[#FFE5DE]"
                  >
                    {doc}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 border-t border-[#A52E36]/35 pt-5">
              <a
                href={category.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FF806A] px-6 py-3 text-sm font-bold text-[#351016] transition-colors hover:bg-[#FFE5DE]"
              >
                <span>Visit {category.officialPortalName}</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>

              <MagneticButton to="/eligibility" variant="ghost" className="w-full">
                <span>Check Eligibility Readiness</span>
              </MagneticButton>
            </div>
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
