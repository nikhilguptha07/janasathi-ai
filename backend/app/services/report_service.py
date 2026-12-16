from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
import re
from typing import Any

from app.core.ai_security import sanitize_untrusted_text, strip_pii
from app.core.config import Settings
from app.schemas.models import (
    ApplicationStatus,
    ComparedSchemeItem,
    ComparisonDifferenceItem,
    ComparisonReportRequest,
    EligibilityEvaluateRequest,
    EvaluatedRuleResult,
    OfficialSourceOut,
    PreparationActionItem,
    PreparationDocumentCheckItem,
    PreparationProvider,
    ReportPreviewResponse,
    ScholarshipReportRequest,
    SchemeVerdict,
    SupportedLanguage,
)
from app.services.adaption_planner import (
    PREPARATION_LIMITATIONS,
    generate_preparation_plan,
    verify_adaption_plan_attestation,
)
from app.services.eligibility_engine import ELIGIBILITY_DISCLAIMER, evaluate_schemes
from app.services.scholarship_intelligence import (
    _enrich_match,
    _is_deadline_verified,
    build_scholarship_compare_response,
    merge_citizen_profile_inputs,
)

EXCLUDED_PRIVACY_ITEMS: list[str] = [
    'Aadhaar, PAN, and ration card ID numbers',
    'Bank account numbers and IFSC codes',
    'Passwords and active authentication JWTs',
    'Raw uploaded documents and internal file bytes',
    'Private personal notes and email/phone identifiers',
]

_FONTS_DIR = Path(__file__).resolve().parent.parent / 'assets' / 'fonts'
_REQUIRED_FONT_FILES = (
    'NotoSans-Regular.ttf',
    'NotoSans-Bold.ttf',
    'NotoSans-Italic.ttf',
    'NotoSansTelugu-Regular.ttf',
    'NotoSansTelugu-Bold.ttf',
    'NotoSansDevanagari-Regular.ttf',
    'NotoSansDevanagari-Bold.ttf',
)


def check_multilingual_shaping_support() -> tuple[bool, str | None]:
    missing = [f for f in _REQUIRED_FONT_FILES if not (_FONTS_DIR / f).exists()]
    if missing:
        return (
            False,
            f'Bundled regional font assets missing ({", ".join(missing)}); regional scripts may require English export.',
        )
    try:
        import uharfbuzz  # noqa: F401
    except Exception:
        return (
            False,
            'HarfBuzz script shaping extension is unavailable; English export is recommended for guaranteed readability.',
        )
    return True, None


def _clean_text(raw: str | None, *, max_length: int = 800) -> str:
    if not raw:
        return ''
    cleaned = sanitize_untrusted_text(raw, max_length=max_length)
    cleaned = strip_pii(cleaned)
    return re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f]+', ' ', cleaned).strip()


def _resolve_display_name(
    *,
    is_authenticated: bool,
    profile_row: dict[str, Any] | None,
    include_citizen_name: bool,
    guest_display_name: str | None,
) -> str | None:
    if not include_citizen_name:
        return None
    if is_authenticated:
        raw_name = str((profile_row or {}).get('full_name') or '').strip()
        cleaned = _clean_text(raw_name, max_length=80)
        return cleaned if cleaned else 'Verified Citizen'
    cleaned_guest = _clean_text(guest_display_name, max_length=80)
    return cleaned_guest if cleaned_guest else None


def _safe_filename(prefix: str, slug: str, language: SupportedLanguage) -> str:
    clean_slug = re.sub(r'[^a-z0-9-]+', '-', slug.lower()).strip('-') or 'report'
    date_tag = datetime.now(timezone.utc).strftime('%Y%m%d')
    return f'janasathi-{prefix}-{clean_slug}-{language}-{date_tag}.pdf'


@dataclass
class ScholarshipReportBundle:
    filename: str
    language: SupportedLanguage
    multilingual_shaping_supported: bool
    language_notice: str | None
    generated_at: str
    generated_date_display: str
    citizen_display_name: str | None
    scheme_slug: str
    scheme_title: str
    category: str
    ministry_name: str
    region_label: str
    benefits_summary: str
    academic_requirement_summary: str
    income_limit_summary: str
    application_deadline: str
    deadline_verified: bool
    official_page_url: str
    official_sources: list[OfficialSourceOut]
    application_links: list[str]
    eligibility_verdict: SchemeVerdict
    eligibility_verdict_label: str
    satisfied_count: int
    not_satisfied_count: int
    missing_info_count: int
    criteria: list[EvaluatedRuleResult]
    missing_profile_fields: list[str]
    application_status: ApplicationStatus
    documents_total: int
    documents_completed: int
    mandatory_documents_total: int
    mandatory_documents_completed: int
    readiness_percentage: int
    required_documents: list[PreparationDocumentCheckItem]
    checklist_state: dict[str, bool]
    preparation_summary: str
    high_priority_next_action: PreparationActionItem | None
    priority_actions: list[PreparationActionItem]
    important_limitations: list[str]
    roadmap_provider: PreparationProvider
    roadmap_model: str | None
    roadmap_stale: bool
    roadmap_notice: str | None
    disclaimer: str


@dataclass
class ComparisonSchemeReportRow:
    item: ComparedSchemeItem
    verdict_label: str
    application_status: ApplicationStatus
    mandatory_total: int
    mandatory_completed: int
    documents_total: int
    documents_completed: int
    readiness_percentage: int
    required_documents: list[PreparationDocumentCheckItem]
    unique_mandatory_docs: list[str] = field(default_factory=list)


@dataclass
class ComparisonReportBundle:
    filename: str
    language: SupportedLanguage
    multilingual_shaping_supported: bool
    language_notice: str | None
    generated_at: str
    generated_date_display: str
    citizen_display_name: str | None
    schemes: list[ComparisonSchemeReportRow]
    differences: list[ComparisonDifferenceItem]
    shared_mandatory_docs: list[str]
    disclaimer: str


_VERDICT_LOCALIZED: dict[str, dict[SupportedLanguage, str]] = {
    'potentially_eligible': {
        'en': 'Potentially Eligible',
        'te': 'అర్హత పొందే అవకాశం ఉంది',
        'hi': 'संभावित रूप से पात्र',
    },
    'needs_more_info': {
        'en': 'Additional Information Required',
        'te': 'అదనపు సమాచారం అవసరం',
        'hi': 'अतिरिक्त जानकारी आवश्यक',
    },
    'not_eligible': {
        'en': 'Mandatory Conditions Not Met',
        'te': 'తప్పనిసరి నిబంధనలు నెరవేరలేదు',
        'hi': 'अनिवार्य शर्तें पूरी नहीं हुईं',
    },
}


async def build_scholarship_report_bundle(
    *,
    settings: Settings,
    request: ScholarshipReportRequest,
    scheme: dict[str, Any],
    rules: list[dict[str, Any]],
    required_doc_rows: list[dict[str, Any]],
    sources_by_id: dict[str, dict[str, Any]],
    is_authenticated: bool,
    profile_row: dict[str, Any] | None,
    saved_slugs: set[str],
    progress_row: dict[str, Any] | None,
) -> ScholarshipReportBundle:
    from app.schemas.models import PreparationPlanRequest

    slug = str(scheme.get('slug') or request.scheme_slug).strip()
    scheme_id = str(scheme.get('id') or '')

    # Always recompute eligibility rules & readiness authoritatively server-side without calling AI
    auth_plan = await generate_preparation_plan(
        settings=settings,
        request=PreparationPlanRequest(
            scheme_slug=slug,
            language=request.language,
            mode='refresh_state',
            manual_confirmations=request.manual_confirmations if not is_authenticated else [],
            profile=request.profile if not is_authenticated else None,
        ),
        scheme=scheme,
        rules=rules,
        required_doc_rows=required_doc_rows,
        sources_by_id=sources_by_id,
        profile_row=profile_row if is_authenticated else None,
        saved_slugs=saved_slugs if is_authenticated else set(),
        progress_row=progress_row if is_authenticated else None,
    )

    effective_profile, _ = merge_citizen_profile_inputs(
        profile_row=profile_row if is_authenticated else None,
        override_payload=None if is_authenticated else request.profile,
        use_saved_profile=is_authenticated,
    )
    if is_authenticated and request.profile is not None:
        # Allow authenticated citizens who just tweaked eligibility filters on Eligibility page
        # (without overwriting their saved account or spoofing progress) ONLY if no saved profile fields set
        effective_profile, _ = merge_citizen_profile_inputs(
            profile_row=profile_row,
            override_payload=request.profile,
            use_saved_profile=True,
        )

    eval_results = evaluate_schemes(
        schemes=[scheme],
        sources_by_id=sources_by_id,
        rules_by_scheme={scheme_id: rules},
        docs_by_scheme={scheme_id: required_doc_rows},
        request=effective_profile,
    )
    eval_result = eval_results[0]
    match = _enrich_match(
        eval_result,
        saved_slugs=saved_slugs if is_authenticated else set(),
        progress_by_slug={slug: progress_row} if (is_authenticated and progress_row) else {},
    )

    # For authenticated citizens who passed profile overrides from /eligibility, align authoritative verdict cleanly
    if is_authenticated and request.profile is not None:
        auth_plan = await generate_preparation_plan(
            settings=settings,
            request=PreparationPlanRequest(
                scheme_slug=slug,
                language=request.language,
                mode='refresh_state',
                manual_confirmations=[],
                profile=request.profile,
            ),
            scheme=scheme,
            rules=rules,
            required_doc_rows=required_doc_rows,
            sources_by_id=sources_by_id,
            profile_row=profile_row,
            saved_slugs=saved_slugs,
            progress_row=progress_row,
        )

    roadmap_provider: PreparationProvider = 'deterministic-fallback'
    roadmap_model: str | None = None
    roadmap_stale = False
    roadmap_notice: str | None = None
    final_summary = auth_plan.preparation_summary
    final_actions = auth_plan.priority_actions
    final_limits = list(auth_plan.important_limitations)

    snap = request.adaption_plan_snapshot
    if snap is not None and snap.scheme_slug == slug:
        attested = verify_adaption_plan_attestation(
            settings=settings,
            scheme_slug=snap.scheme_slug,
            model_used=snap.model_used,
            context_fingerprint=snap.context_fingerprint,
            preparation_summary=snap.preparation_summary,
            priority_actions=snap.priority_actions,
            attestation_token=snap.attestation_token,
        )
        if attested:
            roadmap_provider = 'adaption'
            roadmap_model = snap.model_used or settings.adaption_model
            roadmap_stale = snap.context_fingerprint != auth_plan.context_fingerprint
            if roadmap_stale:
                roadmap_notice = (
                    'Your eligibility inputs or document checklist changed after this Adaption AI roadmap was generated. '
                    'Task completion statuses below have been synchronized with your latest checklist; regenerate the plan in My Journey if needed.'
                )
            final_summary = _clean_text(snap.preparation_summary, max_length=900)
            reconciled_actions: list[PreparationActionItem] = []
            for act in snap.priority_actions:
                is_done = False
                if act.linked_document_code and act.linked_document_code in auth_plan.checklist_state:
                    is_done = bool(auth_plan.checklist_state[act.linked_document_code])
                else:
                    matched_det = next(
                        (d for d in auth_plan.priority_actions if d.destination_route == act.destination_route),
                        None,
                    )
                    is_done = matched_det.is_completed if matched_det else False
                reconciled_actions.append(
                    act.model_copy(
                        update={
                            'title': _clean_text(act.title, max_length=160),
                            'explanation': _clean_text(act.explanation, max_length=600),
                            'completion_criteria': _clean_text(act.completion_criteria, max_length=280),
                            'is_completed': is_done,
                        }
                    )
                )
            final_actions = reconciled_actions
            cleaned_limits = [_clean_text(x, max_length=240) for x in snap.important_limitations if x.strip()]
            for lim in PREPARATION_LIMITATIONS[request.language]:
                if lim not in cleaned_limits:
                    cleaned_limits.append(lim)
            final_limits = cleaned_limits[:6]
        else:
            roadmap_notice = (
                'Supplied AI plan signature could not be verified; report includes authoritative deterministic checklist instead.'
            )

    priority_rank = {'high': 0, 'medium': 1, 'advisory': 2}
    pending_actions = [a for a in final_actions if not a.is_completed]
    high_next = (
        sorted(pending_actions, key=lambda a: priority_rank.get(a.priority, 9))[0]
        if pending_actions
        else (final_actions[0] if final_actions else auth_plan.high_priority_next_action)
    )

    shaping_ok, shaping_notice = check_multilingual_shaping_support()
    now_dt = datetime.now(timezone.utc)
    display_name = _resolve_display_name(
        is_authenticated=is_authenticated,
        profile_row=profile_row,
        include_citizen_name=request.include_citizen_name,
        guest_display_name=request.guest_display_name,
    )

    return ScholarshipReportBundle(
        filename=_safe_filename('readiness', slug, request.language),
        language=request.language,
        multilingual_shaping_supported=shaping_ok,
        language_notice=shaping_notice,
        generated_at=now_dt.isoformat(),
        generated_date_display=now_dt.strftime('%d %b %Y, %H:%M UTC'),
        citizen_display_name=display_name,
        scheme_slug=slug,
        scheme_title=_clean_text(auth_plan.scheme_title, max_length=200),
        category=_clean_text(auth_plan.category, max_length=120),
        ministry_name=_clean_text(auth_plan.ministry_name, max_length=200),
        region_label=_clean_text(match.region_label or auth_plan.state_or_ut, max_length=120),
        benefits_summary=_clean_text(auth_plan.benefits_summary or 'Refer to verified portal circulars.', max_length=400),
        academic_requirement_summary=_clean_text(match.academic_requirement_summary, max_length=240),
        income_limit_summary=_clean_text(match.income_limit_summary, max_length=200),
        application_deadline=_clean_text(auth_plan.application_deadline, max_length=220),
        deadline_verified=_is_deadline_verified(auth_plan.application_deadline),
        official_page_url=auth_plan.official_page_url,
        official_sources=auth_plan.official_sources,
        application_links=auth_plan.application_links,
        eligibility_verdict=auth_plan.eligibility_verdict,
        eligibility_verdict_label=auth_plan.eligibility_verdict_label,
        satisfied_count=auth_plan.satisfied_count,
        not_satisfied_count=auth_plan.not_satisfied_count,
        missing_info_count=auth_plan.missing_info_count,
        criteria=eval_result.criteria,
        missing_profile_fields=auth_plan.missing_profile_fields,
        application_status=auth_plan.application_status,
        documents_total=auth_plan.documents_total,
        documents_completed=auth_plan.documents_completed,
        mandatory_documents_total=auth_plan.mandatory_documents_total,
        mandatory_documents_completed=auth_plan.mandatory_documents_completed,
        readiness_percentage=auth_plan.readiness_percentage,
        required_documents=auth_plan.required_documents,
        checklist_state=auth_plan.checklist_state,
        preparation_summary=final_summary,
        high_priority_next_action=high_next,
        priority_actions=final_actions,
        important_limitations=final_limits,
        roadmap_provider=roadmap_provider,
        roadmap_model=roadmap_model,
        roadmap_stale=roadmap_stale,
        roadmap_notice=roadmap_notice,
        disclaimer=ELIGIBILITY_DISCLAIMER,
    )


def build_scholarship_report_preview(bundle: ScholarshipReportBundle) -> ReportPreviewResponse:
    return ReportPreviewResponse(
        report_type='scholarship_readiness',
        filename=bundle.filename,
        language=bundle.language,
        multilingual_shaping_supported=bundle.multilingual_shaping_supported,
        language_notice=bundle.language_notice,
        generated_at=bundle.generated_at,
        scheme_titles=[bundle.scheme_title],
        included_citizen_name=bundle.citizen_display_name,
        eligibility_verdicts=[bundle.eligibility_verdict_label],
        readiness_percentages=[bundle.readiness_percentage],
        roadmap_provider=bundle.roadmap_provider,
        roadmap_model=bundle.roadmap_model,
        roadmap_stale=bundle.roadmap_stale,
        sections_included=[
            'Cover & Executive Summary (JANASATHI AI Branding, Verdict & Progress)',
            'Scholarship Overview (Benefits, Department, Region, Academic & Income Limits, Portal Link)',
            f'Explainable Eligibility Rules ({len(bundle.criteria)} evaluated rules with portal sources)',
            f'Document Readiness ({bundle.mandatory_documents_completed}/{bundle.mandatory_documents_total} mandatory ready · {bundle.readiness_percentage}%)',
            f'Personalized Preparation Roadmap ({bundle.roadmap_provider} · {len(bundle.priority_actions)} ordered steps)',
            'Verified Official Sources & Non-Guarantee Transparency Disclaimer',
        ],
        excluded_privacy_items=EXCLUDED_PRIVACY_ITEMS,
        disclaimer=bundle.disclaimer,
    )


async def build_comparison_report_bundle(
    *,
    settings: Settings,
    request: ComparisonReportRequest,
    schemes: list[dict[str, Any]],
    rules_by_scheme: dict[str, list[dict[str, Any]]],
    docs_by_scheme: dict[str, list[dict[str, Any]]],
    sources_by_id: dict[str, dict[str, Any]],
    is_authenticated: bool,
    profile_row: dict[str, Any] | None,
    saved_slugs: set[str],
    progress_by_slug: dict[str, dict[str, Any]],
) -> ComparisonReportBundle:
    from app.schemas.models import PreparationPlanRequest

    effective_profile, _ = merge_citizen_profile_inputs(
        profile_row=profile_row if is_authenticated else None,
        override_payload=request.profile,
        use_saved_profile=is_authenticated,
    )
    compare_resp = build_scholarship_compare_response(
        requested_slugs=request.scheme_slugs,
        schemes=schemes,
        sources_by_id=sources_by_id,
        rules_by_scheme=rules_by_scheme,
        docs_by_scheme=docs_by_scheme,
        effective_profile=effective_profile,
        saved_slugs=saved_slugs if is_authenticated else set(),
        progress_by_slug=progress_by_slug if is_authenticated else {},
    )

    rows: list[ComparisonSchemeReportRow] = []
    scheme_by_slug = {str(s.get('slug') or ''): s for s in schemes}
    mandatory_sets: list[set[str]] = []

    for item in compare_resp.schemes:
        scheme_row = scheme_by_slug.get(item.slug, {})
        sid = str(scheme_row.get('id') or item.scheme_id)
        guest_confirms = [] if is_authenticated else request.manual_confirmations_by_scheme.get(item.slug, [])

        prep = await generate_preparation_plan(
            settings=settings,
            request=PreparationPlanRequest(
                scheme_slug=item.slug,
                language=request.language,
                mode='refresh_state',
                manual_confirmations=guest_confirms,
                profile=request.profile if not is_authenticated else None,
            ),
            scheme=scheme_row,
            rules=rules_by_scheme.get(sid, []),
            required_doc_rows=docs_by_scheme.get(sid, []),
            sources_by_id=sources_by_id,
            profile_row=profile_row if is_authenticated else None,
            saved_slugs=saved_slugs if is_authenticated else set(),
            progress_row=progress_by_slug.get(item.slug) if is_authenticated else None,
        )
        mandatory_names = {d.document_name for d in prep.required_documents if d.is_mandatory}
        mandatory_sets.append(mandatory_names)
        rows.append(
            ComparisonSchemeReportRow(
                item=item,
                verdict_label=_VERDICT_LOCALIZED[item.verdict][request.language],
                application_status=prep.application_status,
                mandatory_total=prep.mandatory_documents_total,
                mandatory_completed=prep.mandatory_documents_completed,
                documents_total=prep.documents_total,
                documents_completed=prep.documents_completed,
                readiness_percentage=prep.readiness_percentage,
                required_documents=prep.required_documents,
            )
        )

    shared_mandatory: set[str] = set.intersection(*mandatory_sets) if len(mandatory_sets) >= 2 else set()
    for idx, row in enumerate(rows):
        other_union: set[str] = set()
        for j, mset in enumerate(mandatory_sets):
            if j != idx:
                other_union.update(mset)
        row.unique_mandatory_docs = sorted(
            [d.document_name for d in row.required_documents if d.is_mandatory and d.document_name not in other_union]
        )

    shaping_ok, shaping_notice = check_multilingual_shaping_support()
    now_dt = datetime.now(timezone.utc)
    slug_tag = '-'.join(r.item.slug.split('-')[0] for r in rows[:3]) or 'schemes'
    display_name = _resolve_display_name(
        is_authenticated=is_authenticated,
        profile_row=profile_row,
        include_citizen_name=request.include_citizen_name,
        guest_display_name=request.guest_display_name,
    )

    return ComparisonReportBundle(
        filename=_safe_filename('comparison', slug_tag, request.language),
        language=request.language,
        multilingual_shaping_supported=shaping_ok,
        language_notice=shaping_notice,
        generated_at=now_dt.isoformat(),
        generated_date_display=now_dt.strftime('%d %b %Y, %H:%M UTC'),
        citizen_display_name=display_name,
        schemes=rows,
        differences=compare_resp.differences,
        shared_mandatory_docs=sorted(shared_mandatory),
        disclaimer=ELIGIBILITY_DISCLAIMER,
    )


def build_comparison_report_preview(bundle: ComparisonReportBundle) -> ReportPreviewResponse:
    return ReportPreviewResponse(
        report_type='scholarship_comparison',
        filename=bundle.filename,
        language=bundle.language,
        multilingual_shaping_supported=bundle.multilingual_shaping_supported,
        language_notice=bundle.language_notice,
        generated_at=bundle.generated_at,
        scheme_titles=[row.item.title for row in bundle.schemes],
        included_citizen_name=bundle.citizen_display_name,
        eligibility_verdicts=[row.verdict_label for row in bundle.schemes],
        readiness_percentages=[row.readiness_percentage for row in bundle.schemes],
        roadmap_provider=None,
        roadmap_model=None,
        roadmap_stale=False,
        sections_included=[
            f'Side-by-Side Comparison Matrix ({len(bundle.schemes)} scholarships)',
            'Verified Financial Benefits, Department, Region, Academic & Income Conditions',
            'Personal Eligibility Classification & Verified Portal Deadlines',
            'Mandatory Document Differences & Current Readiness Progress',
            'Deterministic Differences Highlights & Official Portal Links',
        ],
        excluded_privacy_items=EXCLUDED_PRIVACY_ITEMS,
        disclaimer=bundle.disclaimer,
    )
