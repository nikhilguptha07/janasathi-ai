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
    updated_at: str | None = None


class CitizenProfileUpdate(BaseModel):
    full_name: str = Field(default='', max_length=120)
    preferred_language: Literal['en', 'te', 'hi'] = 'en'
    state_or_ut: str = Field(default='', max_length=80)
    district: str = Field(default='', max_length=80)
    age_band: str = Field(default='', max_length=40)
    occupation: str = Field(default='', max_length=80)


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
