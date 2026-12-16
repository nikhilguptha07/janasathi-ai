from typing import Any, Literal
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal['ok', 'degraded']
    service: str
    environment: str
    supabase_configured: bool
    database_reachable: bool
    auth_configured: bool
    message: str


class OfficialSourceOut(BaseModel):
    id: str
    name: str
    portal_url: str
    ministry_or_authority: str
    description: str = ''
    is_verified: bool = True


class EligibilityRuleOut(BaseModel):
    id: str
    rule_key: str
    rule_label: str
    rule_operator: Literal['eq', 'lte', 'gte', 'in', 'text']
    rule_value: str
    description: str = ''
    is_mandatory: bool = True
    sort_order: int = 0


class RequiredDocumentOut(BaseModel):
    id: str
    document_name: str
    document_code: str | None = None
    issuing_authority: str | None = None
    notes: str = ''
    is_mandatory: bool = True
    sort_order: int = 0


class SchemeSummaryOut(BaseModel):
    id: str
    slug: str
    title: str
    summary: str
    category: str
    government_level: Literal['central', 'state', 'joint']
    state_or_ut: str | None = None
    ministry_name: str
    official_page_url: str
    benefits_summary: str = 'Unknown — check official portal'
    application_deadline: str = 'Unknown — check official portal'
    last_verified_at: str | None = None
    education_tags: list[str] = Field(default_factory=list)
    scholarship_type: str = 'General & Welfare'
    target_categories: list[str] = Field(default_factory=list)
    application_window_status: Literal['open', 'closed', 'unconfirmed'] = 'unconfirmed'


class SchemeDetailOut(SchemeSummaryOut):
    official_source: OfficialSourceOut | None = None
    eligibility_rules: list[EligibilityRuleOut] = Field(default_factory=list)
    required_documents: list[RequiredDocumentOut] = Field(default_factory=list)


class SchemeListResponse(BaseModel):
    items: list[SchemeSummaryOut]
    total: int
    supabase_configured: bool
    source: Literal['supabase', 'unconfigured']
    message: str


class CitizenProfileOut(BaseModel):
    id: str
    full_name: str = ''
    preferred_language: Literal['en', 'te', 'hi'] = 'en'
    state_or_ut: str = ''
    district: str = ''
    age_band: str = ''
    occupation: str = ''
    matching_profile: 'EligibilityEvaluateRequest' = Field(default_factory=lambda: EligibilityEvaluateRequest())
    updated_at: str | None = None


class CitizenProfileUpdate(BaseModel):
    full_name: str = Field(default='', max_length=120)
    preferred_language: Literal['en', 'te', 'hi'] = 'en'
    state_or_ut: str = Field(default='', max_length=80)
    district: str = Field(default='', max_length=80)
    age_band: str = Field(default='', max_length=40)
    occupation: str = Field(default='', max_length=80)
    matching_profile: 'EligibilityEvaluateRequest | None' = None


class SavedSchemeOut(BaseModel):
    id: str
    user_id: str
    scheme_id: str | None = None
    scheme_slug: str
    notes: str = ''
    created_at: str | None = None


class SavedSchemeCreate(BaseModel):
    scheme_slug: str = Field(min_length=2, max_length=120)
    scheme_id: str | None = None
    notes: str = Field(default='', max_length=300)


ApplicationStatus = Literal[
    'not_started',
    'preparing_documents',
    'ready_to_apply',
    'submitted_externally',
]


class ApplicationProgressOut(BaseModel):
    id: str
    user_id: str
    scheme_id: str | None = None
    scheme_slug: str
    status: ApplicationStatus = 'not_started'
    checklist_state: dict[str, Any] = Field(default_factory=dict)
    notes: str = ''
    updated_at: str | None = None


class ApplicationProgressUpsert(BaseModel):
    scheme_id: str | None = None
    status: ApplicationStatus = 'not_started'
    checklist_state: dict[str, Any] = Field(default_factory=dict)
    notes: str = Field(default='', max_length=500)


# ============================================================================
# Phase 3 Eligibility Transparency Engine Models
# ============================================================================

RuleEvaluationStatus = Literal['satisfied', 'not_satisfied', 'additional_information_required']
CriterionGroup = Literal['age', 'state', 'education', 'family_income', 'other']
SchemeVerdict = Literal['potentially_eligible', 'needs_more_info', 'not_eligible']


class EligibilityEvaluateRequest(BaseModel):
    age: int | None = Field(default=None, ge=1, le=100)
    state_or_ut: str | None = Field(default=None, max_length=80)
    education_level: str | None = Field(default=None, max_length=60)
    application_type: Literal['fresh', 'renewal'] | None = None
    annual_family_income_inr: int | None = Field(default=None, ge=0, le=100_000_000)
    gender: str | None = Field(default=None, max_length=30)
    social_category: str | None = Field(default=None, max_length=40)
    disability_percent: int | None = Field(default=None, ge=0, le=100)
    class12_percentile: float | None = Field(default=None, ge=0, le=100)
    previous_exam_percent: float | None = Field(default=None, ge=0, le=100)
    attendance_percent: float | None = Field(default=None, ge=0, le=100)
    no_other_scholarship: bool | None = None
    aicte_approved_institution: bool | None = None
    govt_or_aided_school: bool | None = None
    not_full_time_employed: bool | None = None
    no_govt_employee_or_taxpayer: bool | None = None
    ap_convener_quota: bool | None = None
    ap_land_within_limit: bool | None = None
    ap_no_four_wheeler: bool | None = None
    ap_urban_property_within_limit: bool | None = None
    ap_no_govt_employee_or_pensioner: bool | None = None
    ap_no_income_tax_payee: bool | None = None
    first_time_coaching_applicant: bool | None = None
    gate_gpat_ceed_qualified: bool | None = None
    single_girl_child: bool | None = None
    swanath_eligible_category: bool | None = None
    scheme_slugs: list[str] | None = None


class EvaluatedRuleResult(BaseModel):
    rule_key: str
    rule_label: str
    criterion_group: CriterionGroup
    status: RuleEvaluationStatus
    expected: str
    provided: str | None = None
    explanation: str
    official_source_name: str
    official_source_url: str
    is_mandatory: bool = True


class SchemeEvaluationResult(BaseModel):
    scheme_id: str
    slug: str
    title: str
    category: str
    government_level: Literal['central', 'state', 'joint']
    state_or_ut: str | None = None
    ministry_name: str
    benefits_summary: str
    application_deadline: str
    official_page_url: str
    official_source_name: str
    official_source_url: str
    last_verified_at: str | None = None
    verdict: SchemeVerdict
    satisfied_count: int
    not_satisfied_count: int
    missing_info_count: int
    criteria: list[EvaluatedRuleResult]
    required_documents: list[RequiredDocumentOut] = Field(default_factory=list)


class EligibilityEvaluateResponse(BaseModel):
    disclaimer: str
    supabase_configured: bool
    total_evaluated: int
    potentially_eligible_count: int
    needs_more_info_count: int
    not_eligible_count: int
    results: list[SchemeEvaluationResult]


SupportedLanguage = Literal['en', 'te', 'hi']


class AssistantStatusResponse(BaseModel):
    gemini_configured: bool
    gemini_model: str
    adaption_configured: bool
    adaption_model: str
    supported_languages: list[SupportedLanguage]
    pii_redaction_active: bool = True
    rate_limit_requests: int
    rate_limit_window_seconds: int


class AssistantHistoryTurn(BaseModel):
    role: Literal['citizen', 'assistant']
    content: str = Field(min_length=1, max_length=1200)


class EligibilitySummarySchemeContext(BaseModel):
    """Strictly non-PII snapshot of deterministic eligibility outcomes."""

    slug: str = Field(min_length=1, max_length=120)
    title: str = Field(min_length=1, max_length=240)
    verdict: SchemeVerdict
    satisfied_count: int = Field(ge=0)
    not_satisfied_count: int = Field(ge=0)
    missing_info_count: int = Field(ge=0)
    unmet_rules: list[str] = Field(default_factory=list, max_length=12)
    missing_rules: list[str] = Field(default_factory=list, max_length=12)


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1200)
    language: SupportedLanguage = 'en'
    history: list[AssistantHistoryTurn] = Field(default_factory=list, max_length=6)
    scheme_slugs: list[str] = Field(default_factory=list, max_length=5)
    include_adaption_brief: bool = False
    eligibility_summary: list[EligibilitySummarySchemeContext] = Field(
        default_factory=list, max_length=9
    )


class AssistantCitation(BaseModel):
    slug: str
    title: str
    official_source_name: str
    official_page_url: str
    application_deadline: str


class AssistantChatResponse(BaseModel):
    reply: str
    language: SupportedLanguage
    engine: Literal['gemini-via-fastapi', 'adaption-ai-via-fastapi', 'verified-rag-fallback']
    model_used: str | None = None
    adaption_brief: str | None = None
    adaption_status: Literal['not_requested', 'active', 'credential_required', 'provider_error']
    provider_notice: str | None = None
    grounded_in_verified_data: bool
    citations: list[AssistantCitation] = Field(default_factory=list)
    action_steps: list[str] = Field(default_factory=list)
    disclaimer: str


class TranslateBatchRequest(BaseModel):
    target_language: SupportedLanguage
    texts: list[str] = Field(min_length=1, max_length=25)
    context_hint: str | None = Field(default=None, max_length=120)


class TranslateBatchResponse(BaseModel):
    target_language: SupportedLanguage
    translations: list[str]
    translated_count: int
    cached_count: int
    fallback_count: int
    provider_used: str | None = None
    notice: str | None = None


# ============================================================================
# Phase 5 Document Intelligence & Application Readiness Models
# ============================================================================

DocumentCategory = Literal[
    'income_certificate',
    'caste_certificate',
    'bonafide_certificate',
    'residence_certificate',
    'academic_marksheet',
    'disability_certificate',
    'admission_letter',
    'fee_receipt',
    'other_supporting_document',
    'unreadable',
]
DocumentConfidence = Literal['high', 'medium', 'low', 'unreadable']


class ExtractedDocumentResult(BaseModel):
    file_name: str
    mime_type: str
    file_size_bytes: int
    document_type: DocumentCategory
    document_label: str
    confidence: DocumentConfidence
    issuing_authority: str | None = None
    academic_year: str | None = None
    issue_date: str | None = None
    valid_until: str | None = None
    state_or_ut: str | None = None
    manual_review_needed: bool = False
    uncertainty_reason: str | None = None
    sensitive_document_warning: str | None = None
    validity_warning: str | None = None
    provider_used: str | None = None


class ReadinessDocumentItem(BaseModel):
    document_code: str
    document_name: str
    issuing_authority: str | None = None
    notes: str = ''
    is_mandatory: bool = True
    requires_manual_confirmation_only: bool = False
    status: Literal[
        'present',
        'missing_mandatory',
        'conditional_pending',
        'manual_confirmed',
        'unreadable_review',
    ]
    matched_files: list[str] = Field(default_factory=list)
    validity_issue: str | None = None


class SchemeReadinessResult(BaseModel):
    scheme_id: str
    scheme_slug: str
    scheme_title: str
    official_page_url: str
    application_deadline: str
    readiness_percentage: int = Field(ge=0, le=100)
    mandatory_total: int = Field(ge=0)
    mandatory_satisfied: int = Field(ge=0)
    conditional_total: int = Field(ge=0)
    conditional_satisfied: int = Field(ge=0)
    present_documents: list[ReadinessDocumentItem] = Field(default_factory=list)
    missing_mandatory_documents: list[ReadinessDocumentItem] = Field(default_factory=list)
    conditional_documents: list[ReadinessDocumentItem] = Field(default_factory=list)
    unreadable_documents: list[ExtractedDocumentResult] = Field(default_factory=list)
    validity_issues: list[str] = Field(default_factory=list)
    checklist_state: dict[str, bool] = Field(default_factory=dict)
    personalized_next_steps: list[str] = Field(default_factory=list)
    adaption_plan: str | None = None
    adaption_status: Literal['not_requested', 'active', 'credential_required', 'provider_error']


class DocumentAnalyzeResponse(BaseModel):
    disclaimer: str
    language: SupportedLanguage
    ai_consent_recorded: bool
    raw_documents_retained: bool = False
    gemini_status: Literal[
        'ok',
        'partial',
        'missing_key',
        'service_unavailable',
        'quota_exceeded',
        'timeout',
        'provider_error',
    ]
    gemini_model: str
    provider_notice: str | None = None
    analyzed_documents: list[ExtractedDocumentResult] = Field(default_factory=list)
    readiness: SchemeReadinessResult | None = None


class DocumentReadinessRequest(BaseModel):
    scheme_slug: str = Field(min_length=2, max_length=120)
    language: SupportedLanguage = 'en'
    analyzed_documents: list[ExtractedDocumentResult] = Field(default_factory=list, max_length=12)
    manual_confirmations: list[str] = Field(default_factory=list, max_length=25)
    include_adaption_plan: bool = True


class DocumentsStatusResponse(BaseModel):
    max_file_size_bytes: int
    max_batch_files: int
    supported_formats: list[str]
    raw_documents_retained: bool = False
    gemini_configured: bool
    gemini_model: str
    adaption_configured: bool
    adaption_model: str


# ==============================================================================
# Project Monolith 2.0 — Email Two-Step Verification & Security Center
# ==============================================================================


class EmailOtpChallengeMeta(BaseModel):
    challenge_id: str
    email_masked: str
    status: Literal['pending', 'verified', 'invalidated', 'exhausted', 'expired']
    expires_at: str
    resend_available_at: str
    attempts_used: int = Field(ge=0)
    max_attempts: int = Field(ge=1)
    attempts_remaining: int = Field(ge=0)


class EmailOtpStatusResponse(BaseModel):
    two_factor_method: Literal['email_otp', 'none']
    rollout_mode: Literal['off', 'optional', 'required']
    email_otp_required: bool
    email_otp_enabled_for_user: bool
    session_verified: bool
    provider_configured: bool
    durable_postgres_configured: bool
    masked_email: str
    email_confirmed: bool
    session_verified_at: str | None = None
    session_expires_at: str | None = None
    active_challenge: EmailOtpChallengeMeta | None = None


class EmailOtpChallengeRequest(BaseModel):
    language: SupportedLanguage = 'en'
    force_resend: bool = False


class EmailOtpChallengeIssueResponse(BaseModel):
    two_factor_method: Literal['email_otp'] = 'email_otp'
    dispatched: bool
    message: str
    challenge: EmailOtpChallengeMeta


class EmailOtpVerifyRequest(BaseModel):
    challenge_id: str = Field(min_length=8, max_length=120)
    code: str = Field(min_length=6, max_length=12)


class EmailOtpVerifyResponse(BaseModel):
    two_factor_method: Literal['email_otp'] = 'email_otp'
    verified: bool
    session_expires_at: str
    message: str


class EmailOtpPreferenceUpdate(BaseModel):
    enabled: bool


# ============================================================================
# Project Monolith 2.0 Phase 2 — Personalized Scholarship Intelligence & Compare
# ============================================================================

ActionCategory = Literal[
    'complete_profile',
    'prepare_documents',
    'review_unmet',
    'verify_and_apply',
    'track_submission',
]


class PersonalizedActionItem(BaseModel):
    action_id: str
    scheme_slug: str | None = None
    scheme_title: str | None = None
    action_type: ActionCategory
    title: str
    description: str
    target_route: str | None = None
    external_url: str | None = None
    missing_fields: list[str] = Field(default_factory=list)


class MissingProfileFieldSummary(BaseModel):
    field_key: str
    label: str
    schemes_requiring_count: int
    potentially_unlockable_count: int
    sample_scheme_titles: list[str] = Field(default_factory=list)


class SchemePreparationReadiness(BaseModel):
    status: ApplicationStatus = 'not_started'
    total_documents: int = 0
    mandatory_documents: int = 0
    completed_documents: int = 0
    readiness_percent: int = 0
    is_bookmarked: bool = False


class PersonalizedSchemeMatch(SchemeEvaluationResult):
    total_rules_count: int = 0
    profile_coverage_percent: int = 0
    satisfied_rule_labels: list[str] = Field(default_factory=list)
    unmet_rule_labels: list[str] = Field(default_factory=list)
    missing_rule_keys: list[str] = Field(default_factory=list)
    missing_rule_labels: list[str] = Field(default_factory=list)
    region_label: str = 'All India (Central)'
    academic_requirement_summary: str = 'See documented academic rules'
    income_limit_summary: str = 'See documented income threshold'
    deadline_verified: bool = False
    preparation: SchemePreparationReadiness = Field(default_factory=SchemePreparationReadiness)
    next_action: PersonalizedActionItem


class PersonalizedMatchRequest(BaseModel):
    profile: EligibilityEvaluateRequest | None = None
    use_saved_profile: bool = True
    scheme_slugs: list[str] | None = None


class PersonalizedMatchResponse(BaseModel):
    disclaimer: str
    coverage_explanation: str
    supabase_configured: bool
    source_mode: Literal['saved_profile_merged', 'request_only']
    evaluated_at: str
    effective_profile: EligibilityEvaluateRequest
    total_evaluated: int
    potentially_eligible_count: int
    needs_more_info_count: int
    not_eligible_count: int
    potentially_eligible: list[PersonalizedSchemeMatch] = Field(default_factory=list)
    needs_more_info: list[PersonalizedSchemeMatch] = Field(default_factory=list)
    not_eligible: list[PersonalizedSchemeMatch] = Field(default_factory=list)
    results: list[PersonalizedSchemeMatch] = Field(default_factory=list)
    missing_profile_fields: list[MissingProfileFieldSummary] = Field(default_factory=list)
    priority_next_actions: list[PersonalizedActionItem] = Field(default_factory=list)


class ScholarshipCompareRequest(BaseModel):
    scheme_slugs: list[str] = Field(min_length=1, max_length=3)
    profile: EligibilityEvaluateRequest | None = None
    use_saved_profile: bool = True


class ComparisonDifferenceItem(BaseModel):
    dimension: str
    title: str
    detail: str
    tone: Literal['neutral', 'emerald', 'warning'] = 'neutral'


class ComparedSchemeItem(PersonalizedSchemeMatch):
    mandatory_documents_list: list[RequiredDocumentOut] = Field(default_factory=list)
    conditional_documents_list: list[RequiredDocumentOut] = Field(default_factory=list)
    academic_rules: list[EvaluatedRuleResult] = Field(default_factory=list)
    income_rules: list[EvaluatedRuleResult] = Field(default_factory=list)
    other_rules: list[EvaluatedRuleResult] = Field(default_factory=list)


class ScholarshipCompareResponse(BaseModel):
    disclaimer: str
    supabase_configured: bool
    compared_count: int
    effective_profile: EligibilityEvaluateRequest
    schemes: list[ComparedSchemeItem] = Field(default_factory=list)
    differences: list[ComparisonDifferenceItem] = Field(default_factory=list)


# ==============================================================================
# Project Monolith 2.0 Phase 3 — Adaption AI Personalized Preparation Agent
# ==============================================================================

PreparationActionPriority = Literal['high', 'medium', 'advisory']
PreparationAiStatus = Literal[
    'active',
    'credential_required',
    'provider_error',
    'timeout',
    'quota_exceeded',
    'invalid_response',
    'validation_rejected',
    'deterministic_refresh',
]
PreparationProvider = Literal['adaption', 'deterministic-fallback']


class PreparationActionItem(BaseModel):
    action_id: str = Field(min_length=1, max_length=64)
    title: str = Field(min_length=2, max_length=160)
    explanation: str = Field(min_length=2, max_length=600)
    priority: PreparationActionPriority
    completion_criteria: str = Field(min_length=2, max_length=280)
    destination_route: str = Field(min_length=1, max_length=80)
    destination_label: str = Field(min_length=2, max_length=80)
    dependencies: list[str] = Field(default_factory=list, max_length=8)
    linked_document_code: str | None = Field(default=None, max_length=64)
    is_completed: bool = False


class PreparationDocumentCheckItem(BaseModel):
    document_code: str
    document_name: str
    issuing_authority: str | None = None
    notes: str = ''
    is_mandatory: bool = True
    requires_manual_confirmation_only: bool = False
    is_completed: bool = False


class PreparationPlanAiOutput(BaseModel):
    preparation_summary: str = Field(min_length=10, max_length=900)
    priority_actions: list[PreparationActionItem] = Field(min_length=1, max_length=8)
    important_limitations: list[str] = Field(default_factory=list, max_length=6)


class PreparationPlanRequest(BaseModel):
    scheme_slug: str = Field(min_length=2, max_length=120)
    language: SupportedLanguage = 'en'
    mode: Literal['generate', 'refresh_state'] = 'generate'
    manual_confirmations: list[str] = Field(default_factory=list, max_length=25)
    profile: EligibilityEvaluateRequest | None = None
    previous_fingerprint: str | None = Field(default=None, max_length=64)


class PreparationPlanResponse(BaseModel):
    disclaimer: str
    scheme_slug: str
    scheme_title: str
    category: str
    ministry_name: str
    state_or_ut: str
    benefits_summary: str | None = None
    eligibility_verdict: SchemeVerdict
    eligibility_verdict_label: str
    satisfied_count: int = Field(ge=0)
    not_satisfied_count: int = Field(ge=0)
    missing_info_count: int = Field(ge=0)
    matched_rules: list[str] = Field(default_factory=list)
    unmet_rules: list[str] = Field(default_factory=list)
    missing_rules: list[str] = Field(default_factory=list)
    missing_profile_fields: list[str] = Field(default_factory=list)
    application_status: ApplicationStatus
    documents_total: int = Field(ge=0)
    documents_completed: int = Field(ge=0)
    mandatory_documents_total: int = Field(ge=0)
    mandatory_documents_completed: int = Field(ge=0)
    readiness_percentage: int = Field(ge=0, le=100)
    required_documents: list[PreparationDocumentCheckItem] = Field(default_factory=list)
    checklist_state: dict[str, bool] = Field(default_factory=dict)
    preparation_summary: str
    high_priority_next_action: PreparationActionItem | None = None
    priority_actions: list[PreparationActionItem] = Field(default_factory=list)
    official_sources: list[OfficialSourceOut] = Field(default_factory=list)
    application_links: list[str] = Field(default_factory=list)
    official_page_url: str
    application_deadline: str
    deadline_verified: bool
    important_limitations: list[str] = Field(default_factory=list)
    provider_used: PreparationProvider
    model_used: str | None = None
    ai_status: PreparationAiStatus
    provider_notice: str | None = None
    grounded_in_verified_data: bool = True
    context_fingerprint: str
    material_change_detected: bool = False
    attestation_token: str | None = None
    generated_at: str


# ==============================================================================
# Project Monolith 2.0 Phase 4 — Personalized Intelligence & Readiness PDF Reports
# ==============================================================================


class AttestedPlanSnapshot(BaseModel):
    scheme_slug: str = Field(min_length=2, max_length=120)
    model_used: str | None = Field(default=None, max_length=120)
    context_fingerprint: str = Field(min_length=8, max_length=64)
    preparation_summary: str = Field(min_length=5, max_length=900)
    priority_actions: list[PreparationActionItem] = Field(min_length=1, max_length=8)
    important_limitations: list[str] = Field(default_factory=list, max_length=8)
    attestation_token: str = Field(min_length=16, max_length=128)


class ScholarshipReportRequest(BaseModel):
    scheme_slug: str = Field(min_length=2, max_length=120)
    language: SupportedLanguage = 'en'
    include_citizen_name: bool = False
    guest_display_name: str | None = Field(default=None, max_length=80)
    adaption_plan_snapshot: AttestedPlanSnapshot | None = None
    profile: EligibilityEvaluateRequest | None = None
    manual_confirmations: list[str] = Field(default_factory=list, max_length=25)


class ComparisonReportRequest(BaseModel):
    scheme_slugs: list[str] = Field(min_length=1, max_length=3)
    language: SupportedLanguage = 'en'
    include_citizen_name: bool = False
    guest_display_name: str | None = Field(default=None, max_length=80)
    profile: EligibilityEvaluateRequest | None = None
    manual_confirmations_by_scheme: dict[str, list[str]] = Field(default_factory=dict)


class ReportPreviewResponse(BaseModel):
    report_type: Literal['scholarship_readiness', 'scholarship_comparison']
    filename: str
    language: SupportedLanguage
    multilingual_shaping_supported: bool = True
    language_notice: str | None = None
    generated_at: str
    scheme_titles: list[str] = Field(default_factory=list)
    included_citizen_name: str | None = None
    eligibility_verdicts: list[str] = Field(default_factory=list)
    readiness_percentages: list[int] = Field(default_factory=list)
    roadmap_provider: PreparationProvider | None = None
    roadmap_model: str | None = None
    roadmap_stale: bool = False
    sections_included: list[str] = Field(default_factory=list)
    excluded_privacy_items: list[str] = Field(default_factory=list)
    disclaimer: str


CitizenProfileOut.model_rebuild()
CitizenProfileUpdate.model_rebuild()
