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
