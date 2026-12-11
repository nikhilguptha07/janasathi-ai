import type { JourneyMilestone, OfficialPortalLink, SchemeCategory } from '../types'

/**
 * Verified official Government of India reference portals.
 * JANASATHI AI does not fabricate scheme payouts, beneficiary counts, or approvals.
 */
export const OFFICIAL_GOVERNMENT_PORTALS: readonly OfficialPortalLink[] = [
  {
    id: 'india-gov',
    name: 'National Portal of India',
    url: 'https://www.india.gov.in/',
    description: 'Central gateway to official Government of India ministries, services, and citizen circulars.',
  },
  {
    id: 'myscheme',
    name: 'myScheme (MeitY)',
    url: 'https://www.myscheme.gov.in/',
    description: 'Official national discovery portal aggregating verified Central and State welfare schemes.',
  },
  {
    id: 'nsp',
    name: 'National Scholarship Portal',
    url: 'https://scholarships.gov.in/',
    description: 'Official single-window portal for Central and State student scholarship programs.',
  },
  {
    id: 'digilocker',
    name: 'DigiLocker',
    url: 'https://www.digilocker.gov.in/',
    description: 'Official digital document wallet for authentic Aadhaar, PAN, and academic certificates.',
  },
] as const

/**
 * Phase 1 structural scheme domain blueprints (no fabricated scheme amounts or approval odds).
 * Live verified scheme criteria and updates will stream from Supabase PostgreSQL via FastAPI in Phase 2.
 */
export const SCHEME_CATEGORY_BLUEPRINTS: readonly SchemeCategory[] = [
  {
    slug: 'education-scholarships',
    title: 'Education & Scholarships',
    ministryScope: 'Ministry of Education & State Higher Education Departments',
    summary:
      'Structured navigation for pre-matric, post-matric, merit-cum-means, and higher-education fellowships listed on official portals.',
    targetCitizens: ['School students', 'Undergraduate & postgraduate learners', 'Technical & vocational trainees'],
    sampleDocuments: ['Aadhaar Card', 'Institution Bonafide Certificate', 'Previous Academic Marksheet', 'Income Certificate'],
    officialPortalName: 'National Scholarship Portal',
    officialPortalUrl: 'https://scholarships.gov.in/',
    phase2Status: 'Official criteria registry scheduled for Phase 2 Supabase sync',
  },
  {
    slug: 'agriculture-rural',
    title: 'Agriculture & Rural Support',
    ministryScope: 'Ministry of Agriculture & Farmers Welfare',
    summary:
      'Clarity on crop insurance frameworks, soil health cards, rural credit guidance, and farmer support registries.',
    targetCitizens: ['Small & marginal farmers', 'Tenant cultivators', 'Rural self-help groups'],
    sampleDocuments: ['Land Record / RoR Extract', 'Aadhaar-linked Bank Passbook', 'Sowing Declaration (where applicable)'],
    officialPortalName: 'myScheme Agriculture Directory',
    officialPortalUrl: 'https://www.myscheme.gov.in/',
    phase2Status: 'State-wise circular mapping scheduled for Phase 2 FastAPI sync',
  },
  {
    slug: 'healthcare-protection',
    title: 'Healthcare & Citizen Welfare',
    ministryScope: 'Ministry of Health & Family Welfare',
    summary:
      'Plain-language guidance on public health coverage eligibility checks, empaneled hospital lookups, and maternal support frameworks.',
    targetCitizens: ['Low-income households', 'Senior citizens', 'Expectant mothers & families'],
    sampleDocuments: ['Ration Card / Family ID', 'Aadhaar Card', 'State Residence Proof'],
    officialPortalName: 'National Portal of India — Health',
    officialPortalUrl: 'https://www.india.gov.in/',
    phase2Status: 'Multilingual circular translation via Gemini API in Phase 2',
  },
  {
    slug: 'employment-skills',
    title: 'Employment & Skill Development',
    ministryScope: 'Ministry of Skill Development & Entrepreneurship / Labour',
    summary:
      'Guidance on apprenticeship portals, unorganized worker registration workflows, and accredited skill certification.',
    targetCitizens: ['Job seekers & apprentices', 'Unorganized sector workers', 'Youth entrepreneurs'],
    sampleDocuments: ['Aadhaar Card', 'Skill / Trade Certificate (if any)', 'Bank Account Details'],
    officialPortalName: 'myScheme Employment & Training',
    officialPortalUrl: 'https://www.myscheme.gov.in/',
    phase2Status: 'Adaptive guidance powered by Adaption AI in Phase 2',
  },
  {
    slug: 'accessibility-social-security',
    title: 'Accessibility & Social Security',
    ministryScope: 'Ministry of Social Justice & Empowerment',
    summary:
      'Accessible step-by-step document checklists for UDID disability certification, senior citizen pensions, and assistive support.',
    targetCitizens: ['Persons with disabilities (Divyangjan)', 'Senior citizens', 'Widows & vulnerable households'],
    sampleDocuments: ['UDID / Medical Assessment Certificate', 'Age Proof', 'Residence & Bank Verification'],
    officialPortalName: 'National Portal of India — Social Welfare',
    officialPortalUrl: 'https://www.india.gov.in/',
    phase2Status: 'Voice & regional script accessibility expansion in Phase 2',
  },
  {
    slug: 'women-child-empowerment',
    title: 'Women & Child Support',
    ministryScope: 'Ministry of Women & Child Development',
    summary:
      'Structured checklist clarity for nutrition missions, girl-child savings frameworks, and women enterprise support.',
    targetCitizens: ['Women entrepreneurs', 'Girl-child guardians', 'Mothers & Anganwadi beneficiaries'],
    sampleDocuments: ['Birth Certificate (for child programs)', 'Guardian Identity Proof', 'Bank / Post Office Passbook'],
    officialPortalName: 'myScheme Women & Child',
    officialPortalUrl: 'https://www.myscheme.gov.in/',
    phase2Status: 'Live eligibility verification pending Phase 2 backend',
  },
] as const

export const WORD_CLOUD_TERMS = [
  { label: 'Government', emphasis: 'primary', x: 10, y: 12, depth: 1.1 },
  { label: 'Citizens', emphasis: 'accent', x: 54, y: 8, depth: 0.8 },
  { label: 'Scholarships', emphasis: 'secondary', x: 24, y: 27, depth: 1.3 },
  { label: 'Education', emphasis: 'primary', x: 64, y: 24, depth: 0.9 },
  { label: 'Welfare', emphasis: 'coral', x: 6, y: 42, depth: 1.2 },
  { label: 'Eligibility', emphasis: 'primary', x: 42, y: 41, depth: 1.4 },
  { label: 'Documents', emphasis: 'accent', x: 74, y: 43, depth: 1.0 },
  { label: 'Employment', emphasis: 'secondary', x: 14, y: 58, depth: 0.85 },
  { label: 'Benefits', emphasis: 'coral', x: 52, y: 59, depth: 1.25 },
  { label: 'Opportunities', emphasis: 'primary', x: 28, y: 74, depth: 1.15 },
  { label: 'Support', emphasis: 'secondary', x: 70, y: 72, depth: 0.95 },
  { label: 'Accessibility', emphasis: 'accent', x: 8, y: 88, depth: 1.05 },
  { label: 'Public Services', emphasis: 'primary', x: 52, y: 89, depth: 1.2 },
] as const

export const DEFAULT_JOURNEY_MILESTONES: readonly JourneyMilestone[] = [
  {
    id: 'step-discover',
    stepOrder: 1,
    title: 'Discover Relevant Domains',
    description: 'Browse verified scheme categories and locate official government portals relevant to your household.',
    route: '/schemes',
    status: 'in_progress',
  },
  {
    id: 'step-eligibility',
    stepOrder: 2,
    title: 'Prepare Eligibility Profile',
    description: 'Organize basic citizen context (age band, state, occupation) to match official rule criteria.',
    route: '/eligibility',
    status: 'not_started',
  },
  {
    id: 'step-documents',
    stepOrder: 3,
    title: 'Verify Document Readiness',
    description: 'Check required certificates, spot missing attestations, and prepare plain-language checklists.',
    route: '/documents',
    status: 'not_started',
  },
  {
    id: 'step-submit',
    stepOrder: 4,
    title: 'Apply on Official Portal',
    description: 'Proceed directly to the authentic Government of India portal with complete preparation.',
    route: '/assistant',
    status: 'not_started',
  },
] as const
