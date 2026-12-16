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
  benefits_summary: string
  application_deadline: string
  last_verified_at: string | null
  education_tags?: string[]
  scholarship_type?: string
  target_categories?: string[]
  application_window_status?: 'open' | 'closed' | 'unconfirmed'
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
  matching_profile?: EligibilityEvaluatePayload
  updated_at?: string | null
}

export interface CitizenProfileUpdatePayload {
  full_name: string
  preferred_language: SupportedLanguage
  state_or_ut: string
  district: string
  age_band: string
  occupation: string
  matching_profile?: EligibilityEvaluatePayload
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
  checklist_state: Record<string, boolean>
  notes: string
  updated_at?: string | null
}

export type RuleEvaluationStatus =
  | 'satisfied'
  | 'not_satisfied'
  | 'additional_information_required'

export type CriterionGroup = 'age' | 'state' | 'education' | 'family_income' | 'other'
export type SchemeVerdict = 'potentially_eligible' | 'needs_more_info' | 'not_eligible'

export interface EligibilityEvaluatePayload {
  age?: number | null
  state_or_ut?: string | null
  education_level?: string | null
  application_type?: 'fresh' | 'renewal' | null
  annual_family_income_inr?: number | null
  gender?: string | null
  social_category?: string | null
  disability_percent?: number | null
  class12_percentile?: number | null
  previous_exam_percent?: number | null
  attendance_percent?: number | null
  no_other_scholarship?: boolean | null
  aicte_approved_institution?: boolean | null
  govt_or_aided_school?: boolean | null
  not_full_time_employed?: boolean | null
  no_govt_employee_or_taxpayer?: boolean | null
  ap_convener_quota?: boolean | null
  ap_land_within_limit?: boolean | null
  ap_no_four_wheeler?: boolean | null
  ap_urban_property_within_limit?: boolean | null
  ap_no_govt_employee_or_pensioner?: boolean | null
  ap_no_income_tax_payee?: boolean | null
  first_time_coaching_applicant?: boolean | null
  gate_gpat_ceed_qualified?: boolean | null
  single_girl_child?: boolean | null
  swanath_eligible_category?: boolean | null
  scheme_slugs?: string[] | null
}

export interface EvaluatedRuleResult {
  rule_key: string
  rule_label: string
  criterion_group: CriterionGroup
  status: RuleEvaluationStatus
  expected: string
  provided: string | null
  explanation: string
  official_source_name: string
  official_source_url: string
  is_mandatory: boolean
}

export interface SchemeEvaluationResult {
  scheme_id: string
  slug: string
  title: string
  category: string
  government_level: 'central' | 'state' | 'joint'
  state_or_ut: string | null
  ministry_name: string
  benefits_summary: string
  application_deadline: string
  official_page_url: string
  official_source_name: string
  official_source_url: string
  last_verified_at: string | null
  verdict: SchemeVerdict
  satisfied_count: number
  not_satisfied_count: number
  missing_info_count: number
  criteria: EvaluatedRuleResult[]
  required_documents: RequiredDocumentRecord[]
}

export interface EligibilityEvaluateResponse {
  disclaimer: string
  supabase_configured: boolean
  total_evaluated: number
  potentially_eligible_count: number
  needs_more_info_count: number
  not_eligible_count: number
  results: SchemeEvaluationResult[]
}

export interface AssistantStatusResponse {
  gemini_configured: boolean
  gemini_model: string
  adaption_configured: boolean
  adaption_model: string
  supported_languages: SupportedLanguage[]
  pii_redaction_active: boolean
  rate_limit_requests: number
  rate_limit_window_seconds: number
}

export interface AssistantCitation {
  slug: string
  title: string
  official_source_name: string
  official_page_url: string
  application_deadline: string
}

export interface EligibilitySummarySchemeContext {
  slug: string
  title: string
  verdict: SchemeVerdict
  satisfied_count: number
  not_satisfied_count: number
  missing_info_count: number
  unmet_rules: string[]
  missing_rules: string[]
}

export interface AssistantHistoryTurn {
  role: 'citizen' | 'assistant'
  content: string
}

export interface AssistantChatPayload {
  message: string
  language: SupportedLanguage
  history?: AssistantHistoryTurn[]
  scheme_slugs?: string[]
  include_adaption_brief?: boolean
  eligibility_summary?: EligibilitySummarySchemeContext[]
}

export interface AssistantChatResponse {
  reply: string
  language: SupportedLanguage
  engine: 'gemini-via-fastapi' | 'adaption-ai-via-fastapi' | 'verified-rag-fallback'
  model_used: string | null
  adaption_brief: string | null
  adaption_status: 'not_requested' | 'active' | 'credential_required' | 'provider_error'
  provider_notice: string | null
  grounded_in_verified_data: boolean
  citations: AssistantCitation[]
  action_steps: string[]
  disclaimer: string
}

export interface TranslateBatchPayload {
  target_language: SupportedLanguage
  texts: string[]
  context_hint?: string
}

export interface TranslateBatchResponse {
  target_language: SupportedLanguage
  translations: string[]
  translated_count: number
  cached_count: number
  fallback_count: number
  provider_used: string | null
  notice: string | null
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
}

export interface EligibilityProfileDraft {
  ageGroup: string
  stateOrUt: string
  occupation: string
  educationLevel: string
  householdFocus: string
  preferredLanguage: SupportedLanguage
}

export interface JourneyMilestone {
  id: string
  stepOrder: number
  title: string
  description: string
  route: string
  status: 'not_started' | 'in_progress' | 'completed'
}

export interface ApiEnvelope<T> {
  ok: boolean
  data: T | null
  error?: string
  status?: number
  mode: BackendSyncStatus
}

export type DocumentCategory =
  | 'income_certificate'
  | 'caste_certificate'
  | 'bonafide_certificate'
  | 'residence_certificate'
  | 'academic_marksheet'
  | 'disability_certificate'
  | 'admission_letter'
  | 'fee_receipt'
  | 'other_supporting_document'
  | 'unreadable'

export type DocumentConfidence = 'high' | 'medium' | 'low' | 'unreadable'

export interface ExtractedDocumentResult {
  file_name: string
  mime_type: string
  file_size_bytes: number
  document_type: DocumentCategory
  document_label: string
  confidence: DocumentConfidence
  issuing_authority: string | null
  academic_year: string | null
  issue_date: string | null
  valid_until: string | null
  state_or_ut: string | null
  manual_review_needed: boolean
  uncertainty_reason: string | null
  sensitive_document_warning: string | null
  validity_warning: string | null
  provider_used: string | null
}

export interface ReadinessDocumentItem {
  document_code: string
  document_name: string
  issuing_authority: string | null
  notes: string
  is_mandatory: boolean
  requires_manual_confirmation_only: boolean
  status:
    | 'present'
    | 'missing_mandatory'
    | 'conditional_pending'
    | 'manual_confirmed'
    | 'unreadable_review'
  matched_files: string[]
  validity_issue: string | null
}

export interface SchemeReadinessResult {
  scheme_id: string
  scheme_slug: string
  scheme_title: string
  official_page_url: string
  application_deadline: string
  readiness_percentage: number
  mandatory_total: number
  mandatory_satisfied: number
  conditional_total: number
  conditional_satisfied: number
  present_documents: ReadinessDocumentItem[]
  missing_mandatory_documents: ReadinessDocumentItem[]
  conditional_documents: ReadinessDocumentItem[]
  unreadable_documents: ExtractedDocumentResult[]
  validity_issues: string[]
  checklist_state: Record<string, boolean>
  personalized_next_steps: string[]
  adaption_plan: string | null
  adaption_status: 'not_requested' | 'active' | 'credential_required' | 'provider_error'
}

export interface DocumentAnalyzeResponse {
  disclaimer: string
  language: SupportedLanguage
  ai_consent_recorded: boolean
  raw_documents_retained: boolean
  gemini_status:
    | 'ok'
    | 'partial'
    | 'missing_key'
    | 'service_unavailable'
    | 'quota_exceeded'
    | 'timeout'
    | 'provider_error'
  gemini_model: string
  provider_notice: string | null
  analyzed_documents: ExtractedDocumentResult[]
  readiness: SchemeReadinessResult | null
}

export interface DocumentReadinessPayload {
  scheme_slug: string
  language: SupportedLanguage
  analyzed_documents: ExtractedDocumentResult[]
  manual_confirmations: string[]
  include_adaption_plan: boolean
}

export interface DocumentsStatusResponse {
  max_file_size_bytes: number
  max_batch_files: number
  supported_formats: string[]
  raw_documents_retained: boolean
  gemini_configured: boolean
  gemini_model: string
  adaption_configured: boolean
  adaption_model: string
}

export interface EmailOtpChallengeMeta {
  challenge_id: string
  email_masked: string
  status: 'pending' | 'verified' | 'invalidated' | 'exhausted' | 'expired'
  expires_at: string
  resend_available_at: string
  attempts_used: number
  max_attempts: number
  attempts_remaining: number
}

export interface EmailOtpStatusResponse {
  two_factor_method: 'email_otp' | 'none'
  rollout_mode: 'off' | 'optional' | 'required'
  email_otp_required: boolean
  email_otp_enabled_for_user: boolean
  session_verified: boolean
  provider_configured: boolean
  durable_postgres_configured: boolean
  masked_email: string
  email_confirmed: boolean
  session_verified_at: string | null
  session_expires_at: string | null
  active_challenge: EmailOtpChallengeMeta | null
}

export interface EmailOtpChallengeIssueResponse {
  two_factor_method: 'email_otp'
  dispatched: boolean
  message: string
  challenge: EmailOtpChallengeMeta
}

export interface EmailOtpVerifyResponse {
  two_factor_method: 'email_otp'
  verified: boolean
  session_expires_at: string
  message: string
}

export type ActionCategory =
  | 'complete_profile'
  | 'prepare_documents'
  | 'review_unmet'
  | 'verify_and_apply'
  | 'track_submission'

export interface PersonalizedActionItem {
  action_id: string
  scheme_slug: string | null
  scheme_title: string | null
  action_type: ActionCategory
  title: string
  description: string
  target_route: string | null
  external_url: string | null
  missing_fields: string[]
}

export interface MissingProfileFieldSummary {
  field_key: string
  label: string
  schemes_requiring_count: number
  potentially_unlockable_count: number
  sample_scheme_titles: string[]
}

export interface SchemePreparationReadiness {
  status: ApplicationProgressStatus
  total_documents: number
  mandatory_documents: number
  completed_documents: number
  readiness_percent: number
  is_bookmarked: boolean
}

export interface PersonalizedSchemeMatch extends SchemeEvaluationResult {
  total_rules_count: number
  profile_coverage_percent: number
  satisfied_rule_labels: string[]
  unmet_rule_labels: string[]
  missing_rule_keys: string[]
  missing_rule_labels: string[]
  region_label: string
  academic_requirement_summary: string
  income_limit_summary: string
  deadline_verified: boolean
  preparation: SchemePreparationReadiness
  next_action: PersonalizedActionItem
}

export interface PersonalizedMatchRequest {
  profile?: EligibilityEvaluatePayload
  use_saved_profile?: boolean
  scheme_slugs?: string[]
}

export interface PersonalizedMatchResponse {
  disclaimer: string
  coverage_explanation: string
  supabase_configured: boolean
  source_mode: 'saved_profile_merged' | 'request_only'
  evaluated_at: string
  effective_profile: EligibilityEvaluatePayload
  total_evaluated: number
  potentially_eligible_count: number
  needs_more_info_count: number
  not_eligible_count: number
  potentially_eligible: PersonalizedSchemeMatch[]
  needs_more_info: PersonalizedSchemeMatch[]
  not_eligible: PersonalizedSchemeMatch[]
  results: PersonalizedSchemeMatch[]
  missing_profile_fields: MissingProfileFieldSummary[]
  priority_next_actions: PersonalizedActionItem[]
}

export interface ComparisonDifferenceItem {
  dimension: string
  title: string
  detail: string
  tone: 'neutral' | 'emerald' | 'warning'
}

export interface ComparedSchemeItem extends PersonalizedSchemeMatch {
  mandatory_documents_list: RequiredDocumentRecord[]
  conditional_documents_list: RequiredDocumentRecord[]
  academic_rules: EvaluatedRuleResult[]
  income_rules: EvaluatedRuleResult[]
  other_rules: EvaluatedRuleResult[]
}

export interface ScholarshipCompareRequest {
  scheme_slugs: string[]
  profile?: EligibilityEvaluatePayload
  use_saved_profile?: boolean
}

export interface ScholarshipCompareResponse {
  disclaimer: string
  supabase_configured: boolean
  compared_count: number
  effective_profile: EligibilityEvaluatePayload
  schemes: ComparedSchemeItem[]
  differences: ComparisonDifferenceItem[]
}

export type PreparationActionPriority = 'high' | 'medium' | 'advisory'

export type PreparationAiStatus =
  | 'active'
  | 'credential_required'
  | 'provider_error'
  | 'timeout'
  | 'quota_exceeded'
  | 'invalid_response'
  | 'validation_rejected'
  | 'deterministic_refresh'

export type PreparationProvider = 'adaption' | 'deterministic-fallback'

export interface PreparationActionItem {
  action_id: string
  title: string
  explanation: string
  priority: PreparationActionPriority
  completion_criteria: string
  destination_route: string
  destination_label: string
  dependencies: string[]
  linked_document_code: string | null
  is_completed: boolean
}

export interface PreparationDocumentCheckItem {
  document_code: string
  document_name: string
  issuing_authority: string | null
  notes: string
  is_mandatory: boolean
  requires_manual_confirmation_only: boolean
  is_completed: boolean
}

export interface PreparationPlanRequest {
  scheme_slug: string
  language?: SupportedLanguage
  mode?: 'generate' | 'refresh_state'
  manual_confirmations?: string[]
  profile?: EligibilityEvaluatePayload
  previous_fingerprint?: string | null
}

export interface PreparationPlanResponse {
  disclaimer: string
  scheme_slug: string
  scheme_title: string
  category: string
  ministry_name: string
  state_or_ut: string
  benefits_summary: string | null
  eligibility_verdict: SchemeVerdict
  eligibility_verdict_label: string
  satisfied_count: number
  not_satisfied_count: number
  missing_info_count: number
  matched_rules: string[]
  unmet_rules: string[]
  missing_rules: string[]
  missing_profile_fields: string[]
  application_status: ApplicationProgressStatus
  documents_total: number
  documents_completed: number
  mandatory_documents_total: number
  mandatory_documents_completed: number
  readiness_percentage: number
  required_documents: PreparationDocumentCheckItem[]
  checklist_state: Record<string, boolean>
  preparation_summary: string
  high_priority_next_action: PreparationActionItem | null
  priority_actions: PreparationActionItem[]
  official_sources: OfficialSourceRecord[]
  application_links: string[]
  official_page_url: string
  application_deadline: string
  deadline_verified: boolean
  important_limitations: string[]
  provider_used: PreparationProvider
  model_used: string | null
  ai_status: PreparationAiStatus
  provider_notice: string | null
  grounded_in_verified_data: boolean
  context_fingerprint: string
  material_change_detected: boolean
  attestation_token?: string | null
  generated_at: string
}

export interface AttestedPlanSnapshot {
  scheme_slug: string
  model_used: string | null
  context_fingerprint: string
  preparation_summary: string
  priority_actions: PreparationActionItem[]
  important_limitations: string[]
  attestation_token: string
}

export interface ScholarshipReportRequest {
  scheme_slug: string
  language?: SupportedLanguage
  include_citizen_name?: boolean
  guest_display_name?: string | null
  adaption_plan_snapshot?: AttestedPlanSnapshot | null
  profile?: EligibilityEvaluatePayload
  manual_confirmations?: string[]
}

export interface ComparisonReportRequest {
  scheme_slugs: string[]
  language?: SupportedLanguage
  include_citizen_name?: boolean
  guest_display_name?: string | null
  profile?: EligibilityEvaluatePayload
  manual_confirmations_by_scheme?: Record<string, string[]>
}

export interface ReportPreviewResponse {
  report_type: 'scholarship_readiness' | 'scholarship_comparison'
  filename: string
  language: SupportedLanguage
  multilingual_shaping_supported: boolean
  language_notice: string | null
  generated_at: string
  scheme_titles: string[]
  included_citizen_name: string | null
  eligibility_verdicts: string[]
  readiness_percentages: number[]
  roadmap_provider: PreparationProvider | null
  roadmap_model: string | null
  roadmap_stale: boolean
  sections_included: string[]
  excluded_privacy_items: string[]
  disclaimer: string
}
