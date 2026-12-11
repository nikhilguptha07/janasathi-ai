export type SupportedLanguage = 'en' | 'te' | 'hi'

export type BackendSyncStatus =
  | 'phase1-preview'
  | 'checking'
  | 'connected'
  | 'offline'
  | 'unconfigured'

export interface OfficialPortalLink {
  id: string
  name: string
  url: string
  description: string
}

export interface OfficialSourceRecord {
  id: string
  name: string
  portal_url: string
  ministry_or_authority: string
  description: string
  is_verified: boolean
}

export interface EligibilityRuleRecord {
  id: string
  rule_key: string
  rule_label: string
  rule_operator: 'eq' | 'lte' | 'gte' | 'in' | 'text'
  rule_value: string
  description: string
  is_mandatory: boolean
  sort_order: number
}

export interface RequiredDocumentRecord {
  id: string
  document_name: string
  document_code: string | null
  issuing_authority: string | null
  notes: string
  is_mandatory: boolean
  sort_order: number
}

export interface VerifiedSchemeSummary {
  id: string
  slug: string
  title: string
  summary: string
  category: string
  government_level: 'central' | 'state' | 'joint'
  state_or_ut: string | null
  ministry_name: string
  official_page_url: string
  last_verified_at: string | null
}

export interface VerifiedSchemeDetail extends VerifiedSchemeSummary {
  official_source: OfficialSourceRecord | null
  eligibility_rules: EligibilityRuleRecord[]
  required_documents: RequiredDocumentRecord[]
}

export interface SchemeListApiResponse {
  items: VerifiedSchemeSummary[]
  total: number
  supabase_configured: boolean
  source: 'supabase' | 'unconfigured'
  message: string
}

export interface ApiHealthResponse {
  status: 'ok' | 'degraded'
  service: string
  environment: string
  supabase_configured: boolean
  database_reachable: boolean
  auth_configured: boolean
  message: string
}

export interface CitizenProfile {
  id: string
  full_name: string
  preferred_language: SupportedLanguage
  state_or_ut: string
  district: string
  age_band: string
  occupation: string
  updated_at?: string | null
}

export interface CitizenProfileUpdatePayload {
  full_name: string
  preferred_language: SupportedLanguage
  state_or_ut: string
  district: string
  age_band: string
  occupation: string
}

export interface SavedSchemeRecord {
  id: string
  user_id: string
  scheme_id: string | null
  scheme_slug: string
  notes: string
  created_at?: string | null
}

export type ApplicationProgressStatus =
  | 'not_started'
  | 'preparing_documents'
  | 'ready_to_apply'
  | 'submitted_externally'

export interface ApplicationProgressRecord {
  id: string
  user_id: string
  scheme_id: string | null
  scheme_slug: string
  status: ApplicationProgressStatus
  checklist_state: Record<string, unknown>
  notes: string
  updated_at?: string | null
}

export interface SchemeCategory {
  slug: string
  title: string
  ministryScope: string
  summary: string
  targetCitizens: string[]
  sampleDocuments: string[]
  officialPortalName: string
  officialPortalUrl: string
  phase2Status: string
}

export interface EligibilityProfileDraft {
  ageGroup: string
  stateOrUt: string
  occupation: string
  educationLevel: string
  householdFocus: string
  preferredLanguage: SupportedLanguage
}

export interface DocumentInspectionDraft {
  id: string
  fileName: string
  fileSizeBytes: number
  mimeType: string
  inspectedAt: string
  phase1Note: string
}

export interface JourneyMilestone {
  id: string
  stepOrder: number
  title: string
  description: string
  route: string
  status: 'not_started' | 'in_progress' | 'completed'
}

export interface AssistantPreviewMessage {
  id: string
  role: 'citizen' | 'assistant'
  content: string
  language: SupportedLanguage
  timestamp: string
  isPhase1Preview: boolean
}

export interface ApiEnvelope<T> {
  ok: boolean
  data: T | null
  error?: string
  status?: number
  mode: BackendSyncStatus
}
