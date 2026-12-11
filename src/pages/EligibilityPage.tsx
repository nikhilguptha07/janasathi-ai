import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, SlidersHorizontal } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'
import { EditorialCard } from '../components/ui/EditorialCard'
import { MagneticButton } from '../components/ui/MagneticButton'
import { PhaseNotice } from '../components/ui/PhaseNotice'
import { SCHEME_CATEGORY_BLUEPRINTS } from '../data/officialSources'
import { useLanguage, useSession } from '../context/contextStore'

const AGE_GROUPS = ['Under 18', '18 – 25', '26 – 45', '46 – 59', '60 and above'] as const
const OCCUPATIONS = [
  'Student / Researcher',
  'Farmer / Cultivator',
  'Skilled / Unorganized Worker',
  'Job Seeker / Entrepreneur',
  'Homemaker / Caregiver',
  'Senior / Retired Citizen',
] as const

export function EligibilityPage() {
  const { language } = useLanguage()
  const { eligibilityDraft, saveEligibilityDraft } = useSession()
  const [form, setForm] = useState({
    ...eligibilityDraft,
    preferredLanguage: eligibilityDraft.preferredLanguage || language,
  })
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    saveEligibilityDraft(form)
    setSubmitted(true)
  }

  const matchingDomains = SCHEME_CATEGORY_BLUEPRINTS.filter((domain) => {
    if (!form.occupation) return true
    const occ = form.occupation.toLowerCase()
    if (occ.includes('student')) return domain.slug === 'education-scholarships'
    if (occ.includes('farmer')) return domain.slug === 'agriculture-rural'
    if (occ.includes('worker') || occ.includes('job')) return domain.slug === 'employment-skills'
    if (occ.includes('senior')) return domain.slug === 'accessibility-social-security' || domain.slug === 'healthcare-protection'
    return true
  })

  return (
    <PageShell
      eyebrow="02 / Eligibility Checker"
      title="Structure your citizen context."
      subtitle="Answer a few non-sensitive profile questions to align with relevant official scheme domains. No mandatory login and zero automated approval claims."
      badge="Rules Engine + Adaption AI · Phase 2"
    >
      <div className="space-y-8">
        <PhaseNotice description="Phase 1 captures your local profile draft and narrows relevant official scheme domains. Deterministic Central/State rules evaluation via FastAPI and Adaption AI adaptive questioning will connect in Phase 2." />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <EditorialCard surface="dark" className="lg:col-span-6">
            <div className="mb-6 flex items-center gap-3">
              <SlidersHorizontal className="h-5 w-5 text-[#FF806A]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#FFE5DE]">
                Citizen Context Builder
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="elig-age"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                >
                  Age Band
                </label>
                <select
                  id="elig-age"
                  value={form.ageGroup}
                  onChange={(e) => setForm({ ...form, ageGroup: e.target.value })}
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
                >
                  <option value="">Select age band</option>
                  {AGE_GROUPS.map((age) => (
                    <option key={age} value={age}>
                      {age}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="elig-state"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                >
                  State or Union Territory
                </label>
                <input
                  id="elig-state"
                  type="text"
                  value={form.stateOrUt}
                  onChange={(e) => setForm({ ...form, stateOrUt: e.target.value })}
                  placeholder="e.g., Telangana, Karnataka, Uttar Pradesh"
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="elig-occ"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                >
                  Primary Role / Occupation
                </label>
                <select
                  id="elig-occ"
                  value={form.occupation}
                  onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] focus:border-[#FF806A] focus:outline-none"
                >
                  <option value="">All citizen categories</option>
                  {OCCUPATIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="elig-focus"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#FFB29D]"
                >
                  Primary Support Focus (Optional)
                </label>
                <input
                  id="elig-focus"
                  type="text"
                  value={form.householdFocus}
                  onChange={(e) => setForm({ ...form, householdFocus: e.target.value })}
                  placeholder="e.g., Higher education scholarship, healthcare card"
                  className="mt-2 w-full rounded-2xl border border-[#A52E36]/60 bg-[#351016] px-4 py-3 text-sm text-[#FFE5DE] placeholder:text-[#FFB29D]/45 focus:border-[#FF806A] focus:outline-none"
                />
              </div>

              <div className="pt-2">
                <MagneticButton type="submit" variant="primary">
                  <span>Save &amp; Preview Matching Domains</span>
                </MagneticButton>
              </div>
            </form>
          </EditorialCard>

          <EditorialCard surface="light" className="space-y-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#351016]">
                Suggested Official Domains
              </h2>
              {submitted && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#351016] px-3 py-1 text-xs font-semibold text-[#FFE5DE]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#FF806A]" />
                  Saved Locally
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-[#351016]/80">
              Based on your selected context, inspect the official domains below to verify required
              documentation and source circulars.
            </p>

            <div className="space-y-3">
              {matchingDomains.map((domain) => (
                <Link
                  key={domain.slug}
                  to={`/schemes/${domain.slug}`}
                  className="group flex items-center justify-between rounded-2xl border border-[#A52E36]/25 bg-[#FFE5DE] p-4 transition-colors hover:border-[#351016]"
                >
                  <div>
                    <p className="font-display text-base font-bold text-[#351016]">
                      {domain.title}
                    </p>
                    <p className="text-xs text-[#A52E36]">{domain.officialPortalName}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#A52E36] transition-transform group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </EditorialCard>
        </div>
      </div>
    </PageShell>
  )
}
