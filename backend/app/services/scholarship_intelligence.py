from datetime import datetime, timezone
import re
from typing import Any
from app.schemas.models import (
    ApplicationStatus,
    ComparedSchemeItem,
    ComparisonDifferenceItem,
    EligibilityEvaluateRequest,
    EvaluatedRuleResult,
    MissingProfileFieldSummary,
    PersonalizedActionItem,
    PersonalizedMatchResponse,
    PersonalizedSchemeMatch,
    ScholarshipCompareResponse,
    SchemeEvaluationResult,
    SchemePreparationReadiness,
)
from app.services.eligibility_engine import ELIGIBILITY_DISCLAIMER, evaluate_schemes

COVERAGE_FORMULA_EXPLANATION = (
    'Requirement Coverage shows the percentage of documented official conditions for a scheme '
    'for which you provided an answer (Answered Rules / Total Rules). It measures profile '
    'completeness only and never alters deterministic eligibility or predicts approval odds.'
)

_MISSING_FIELD_LABELS: dict[str, str] = {
    'age': 'Applicant Age',
    'state_or_ut': 'State / Union Territory Domicile',
    'education_level': 'Current Study Level / Course Stage',
    'application_type': 'Application Type (Fresh vs Renewal)',
    'annual_family_income_inr': 'Annual Family Income (INR)',
    'gender': 'Gender',
    'social_category': 'Social / Community Category',
    'disability_percent': 'Disability Percentage (PwD %)',
    'class12_percentile': 'Class 12 Board Stream Percentile',
    'previous_exam_percent': 'Previous Qualifying Exam Marks (%)',
    'attendance_percent': 'Academic Attendance (%)',
    'no_other_scholarship': 'No Concurrent Scholarship Declaration',
    'aicte_approved_institution': 'AICTE-Approved Technical Institution Status',
    'govt_or_aided_school': 'Government / Local-Body / Aided School Status',
    'not_full_time_employed': 'Not Full-Time Employed Declaration',
    'no_govt_employee_or_taxpayer': 'No Govt Employee / Taxpayer in Family Declaration',
    'ap_convener_quota': 'AP Convener Quota (Category-A) Admission',
    'ap_land_within_limit': 'AP Agricultural Land Limit (<10 Ac Wet / <25 Ac Dry)',
    'ap_no_four_wheeler': 'AP Family No Four-Wheeler Declaration',
    'ap_urban_property_within_limit': 'AP Urban Property Limit (<1500 sq.ft)',
    'ap_no_govt_employee_or_pensioner': 'AP No Govt Employee / Pensioner Declaration',
    'ap_no_income_tax_payee': 'AP No Income Tax Payee Declaration',
    'first_time_coaching_applicant': 'First-Time Civil Services Coaching Applicant',
    'gate_gpat_ceed_qualified': 'Valid GATE / GPAT / CEED Score at Admission',
    'single_girl_child': 'Single Girl Child (No Brothers) Declaration',
    'swanath_eligible_category': 'Swanath Orphan / COVID / Martyr Ward Status',
}

# Advisory / official-verification text rules resolved via portal/institution checks rather than generic form inputs
_MANUAL_PORTAL_VERIFICATION_KEYS: frozenset[str] = frozenset({
    'top_class_notified_institute',
    'pm_vidyalaxmi_qhei_merit',
    'inspire_merit_pathway',
    'overseas_university_admission',
    'ap_household_rice_card_units',
    'ugc_non_professional_pg_track',
    'ugc_sjsgc_age_and_research_track',
    'udid_portal_consent',
    'recognized_school_enrollment',
})


def _normalize_field_key(rule_key: str) -> str:
    if rule_key in {'age', 'age_min', 'age_max'}:
        return 'age'
    return rule_key


def merge_citizen_profile_inputs(
    *,
    profile_row: dict[str, Any] | None,
    override_payload: EligibilityEvaluateRequest | None,
    use_saved_profile: bool = True,
) -> tuple[EligibilityEvaluateRequest, str]:
    """
    Merge persisted citizen matching_profile with non-null explicit request fields.
    Only deterministic facts (never guessed defaults) are hydrated.
    """
    base_data: dict[str, Any] = {}
    used_saved = False

    if use_saved_profile and profile_row:
        raw_matching = profile_row.get('matching_profile')
        if isinstance(raw_matching, dict):
            base_data.update({k: v for k, v in raw_matching.items() if v is not None})
            if base_data:
                used_saved = True

        saved_state = str(profile_row.get('state_or_ut') or '').strip()
        if saved_state and not base_data.get('state_or_ut'):
            base_data['state_or_ut'] = saved_state
            used_saved = True

        raw_age_band = str(profile_row.get('age_band') or '').strip()
        if raw_age_band.isdigit() and base_data.get('age') is None:
            parsed_age = int(raw_age_band)
            if 1 <= parsed_age <= 100:
                base_data['age'] = parsed_age
                used_saved = True

    if override_payload is not None:
        override_dict = override_payload.model_dump(exclude_none=True, exclude={'scheme_slugs'})
        base_data.update(override_dict)

    base_data.pop('scheme_slugs', None)
    return EligibilityEvaluateRequest(**base_data), (
        'saved_profile_merged' if used_saved else 'request_only'
    )


def _is_deadline_verified(deadline: str) -> bool:
    lowered = deadline.strip().lower()
    if not lowered:
        return False
    return not any(
        token in lowered
        for token in ('unknown', 'not confirmed', 'varies', 'not published', 'check official', 'check jnanabhumi')
    )


def _summarize_academic_rules(criteria: list[EvaluatedRuleResult]) -> str:
    academic = [c for c in criteria if c.criterion_group == 'education']
    if not academic:
        parts = [c.expected for c in criteria if c.rule_key in {'previous_exam_percent', 'attendance_percent', 'class12_percentile'}]
        return ' · '.join(parts[:2]) if parts else 'See official scheme guidelines'
    return ' · '.join(c.expected for c in academic[:2])


def _summarize_income_rules(criteria: list[EvaluatedRuleResult]) -> str:
    income = [c for c in criteria if c.criterion_group == 'family_income']
    if not income:
        return 'No specific family income ceiling listed'
    return ' · '.join(c.expected for c in income[:2])


def _build_preparation_readiness(
    scheme: SchemeEvaluationResult,
    *,
    saved_slugs: set[str],
    progress_by_slug: dict[str, dict[str, Any]],
) -> SchemePreparationReadiness:
    docs = scheme.required_documents
    total_docs = len(docs)
    mandatory_docs = sum(1 for d in docs if d.is_mandatory)
    prog = progress_by_slug.get(scheme.slug) or {}
    raw_status = str(prog.get('status') or 'not_started')
    valid_statuses: tuple[ApplicationStatus, ...] = (
        'not_started',
        'preparing_documents',
        'ready_to_apply',
        'submitted_externally',
    )
    status_val: ApplicationStatus = raw_status if raw_status in valid_statuses else 'not_started'  # type: ignore[assignment]
    checklist = prog.get('checklist_state') if isinstance(prog.get('checklist_state'), dict) else {}
    completed_docs = sum(
        1 for d in docs if bool(checklist.get(d.document_code or d.id))
    )
    readiness_pct = round((completed_docs / total_docs) * 100) if total_docs > 0 else 0
    return SchemePreparationReadiness(
        status=status_val,
        total_documents=total_docs,
        mandatory_documents=mandatory_docs,
        completed_documents=completed_docs,
        readiness_percent=readiness_pct,
        is_bookmarked=scheme.slug in saved_slugs,
    )


def _build_scheme_next_action(
    scheme: SchemeEvaluationResult,
    *,
    missing_fields: list[str],
    missing_labels: list[str],
    unmet_labels: list[str],
    prep: SchemePreparationReadiness,
) -> PersonalizedActionItem:
    if scheme.verdict == 'potentially_eligible':
        if prep.status == 'submitted_externally':
            return PersonalizedActionItem(
                action_id=f'track-{scheme.slug}',
                scheme_slug=scheme.slug,
                scheme_title=scheme.title,
                action_type='track_submission',
                title=f'Track submitted application for {scheme.title}',
                description=f'Verify application updates directly on {scheme.official_source_name}.',
                external_url=scheme.official_page_url,
            )
        remaining_docs = max(0, prep.total_documents - prep.completed_documents)
        if remaining_docs > 0:
            doc_names = [d.document_name for d in scheme.required_documents if d.is_mandatory][:3]
            return PersonalizedActionItem(
                action_id=f'docs-{scheme.slug}',
                scheme_slug=scheme.slug,
                scheme_title=scheme.title,
                action_type='prepare_documents',
                title=f'Prepare {remaining_docs} required document(s) for {scheme.title}',
                description=f'Key documents: {", ".join(doc_names) or "See verified checklist"}.',
                target_route=f'/documents?scheme={scheme.slug}',
            )
        return PersonalizedActionItem(
            action_id=f'apply-{scheme.slug}',
            scheme_slug=scheme.slug,
            scheme_title=scheme.title,
            action_type='verify_and_apply',
            title=f'Verify dates and apply on {scheme.official_source_name}',
            description='Mandatory rules evaluated satisfy documented requirements. Confirm active window on the official portal.',
            external_url=scheme.official_page_url,
        )

    if scheme.verdict == 'needs_more_info':
        preview_labels = ', '.join(missing_labels[:3]) or 'required profile details'
        return PersonalizedActionItem(
            action_id=f'complete-{scheme.slug}',
            scheme_slug=scheme.slug,
            scheme_title=scheme.title,
            action_type='complete_profile',
            title=f'Provide {preview_labels}',
            description=f'Needed to complete deterministic check for {scheme.title}.',
            target_route='/dashboard#matching-profile',
            missing_fields=missing_fields,
        )

    first_unmet = unmet_labels[0] if unmet_labels else 'Mandatory scheme condition'
    return PersonalizedActionItem(
        action_id=f'unmet-{scheme.slug}',
        scheme_slug=scheme.slug,
        scheme_title=scheme.title,
        action_type='review_unmet',
        title=f'Mandatory condition unmet: {first_unmet}',
        description=f'Review official criteria on {scheme.official_source_name} before investing application effort.',
        external_url=scheme.official_page_url,
    )


def _enrich_match(
    base: SchemeEvaluationResult,
    *,
    saved_slugs: set[str],
    progress_by_slug: dict[str, dict[str, Any]],
) -> PersonalizedSchemeMatch:
    total_rules = len(base.criteria)
    answered_rules = max(0, total_rules - base.missing_info_count)
    coverage_pct = round((answered_rules / total_rules) * 100) if total_rules > 0 else 100

    satisfied_labels = [c.rule_label for c in base.criteria if c.status == 'satisfied']
    unmet_labels = [c.rule_label for c in base.criteria if c.status == 'not_satisfied']

    missing_keys: list[str] = []
    missing_labels: list[str] = []
    seen_keys: set[str] = set()
    for c in base.criteria:
        if c.status == 'additional_information_required':
            norm_key = _normalize_field_key(c.rule_key)
            if norm_key not in seen_keys:
                seen_keys.add(norm_key)
                missing_keys.append(norm_key)
                missing_labels.append(_MISSING_FIELD_LABELS.get(norm_key, c.rule_label))

    prep = _build_preparation_readiness(
        base,
        saved_slugs=saved_slugs,
        progress_by_slug=progress_by_slug,
    )
    next_action = _build_scheme_next_action(
        base,
        missing_fields=missing_keys,
        missing_labels=missing_labels,
        unmet_labels=unmet_labels,
        prep=prep,
    )

    return PersonalizedSchemeMatch(
        **base.model_dump(),
        total_rules_count=total_rules,
        profile_coverage_percent=coverage_pct,
        satisfied_rule_labels=satisfied_labels,
        unmet_rule_labels=unmet_labels,
        missing_rule_keys=missing_keys,
        missing_rule_labels=missing_labels,
        region_label=base.state_or_ut or 'All India (Central)',
        academic_requirement_summary=_summarize_academic_rules(base.criteria),
        income_limit_summary=_summarize_income_rules(base.criteria),
        deadline_verified=_is_deadline_verified(base.application_deadline),
        preparation=prep,
        next_action=next_action,
    )


def build_personalized_match_response(
    *,
    schemes: list[dict[str, Any]],
    sources_by_id: dict[str, dict[str, Any]],
    rules_by_scheme: dict[str, list[dict[str, Any]]],
    docs_by_scheme: dict[str, list[dict[str, Any]]],
    effective_profile: EligibilityEvaluateRequest,
    source_mode: str,
    saved_slugs: set[str],
    progress_by_slug: dict[str, dict[str, Any]],
) -> PersonalizedMatchResponse:
    raw_results = evaluate_schemes(
        schemes=schemes,
        sources_by_id=sources_by_id,
        rules_by_scheme=rules_by_scheme,
        docs_by_scheme=docs_by_scheme,
        request=effective_profile,
    )
    enriched = [
        _enrich_match(item, saved_slugs=saved_slugs, progress_by_slug=progress_by_slug)
        for item in raw_results
    ]

    potentially_eligible = [r for r in enriched if r.verdict == 'potentially_eligible']
    needs_more_info = [r for r in enriched if r.verdict == 'needs_more_info']
    not_eligible = [r for r in enriched if r.verdict == 'not_eligible']

    # Aggregate genuinely missing fillable profile fields prioritized by schemes not disqualified by unmet mandatory rules
    field_stats: dict[str, dict[str, Any]] = {}
    for item in enriched:
        if item.not_satisfied_count > 0:
            # Never ask users for more data just to complete a scheme already ruled out
            continue
        for key in item.missing_rule_keys:
            if key in _MANUAL_PORTAL_VERIFICATION_KEYS:
                continue
            entry = field_stats.setdefault(
                key,
                {
                    'field_key': key,
                    'label': _MISSING_FIELD_LABELS.get(key, key.replace('_', ' ').title()),
                    'schemes_requiring_count': 0,
                    'potentially_unlockable_count': 0,
                    'sample_scheme_titles': [],
                },
            )
            entry['schemes_requiring_count'] += 1
            entry['potentially_unlockable_count'] += 1
            if len(entry['sample_scheme_titles']) < 3:
                entry['sample_scheme_titles'].append(item.title)

    missing_fields = [
        MissingProfileFieldSummary(**v)
        for v in sorted(
            field_stats.values(),
            key=lambda x: (-x['potentially_unlockable_count'], -x['schemes_requiring_count'], x['label']),
        )
    ]

    priority_actions: list[PersonalizedActionItem] = []
    seen_action_ids: set[str] = set()
    for match in potentially_eligible:
        if match.next_action.action_id not in seen_action_ids:
            seen_action_ids.add(match.next_action.action_id)
            priority_actions.append(match.next_action)
        if len(priority_actions) >= 3:
            break

    if missing_fields and len(priority_actions) < 5:
        top_missing = missing_fields[:3]
        priority_actions.append(
            PersonalizedActionItem(
                action_id='priority-complete-missing-fields',
                action_type='complete_profile',
                title=f'Complete {", ".join(m.label for m in top_missing[:2])}',
                description=(
                    f'Resolving {len(missing_fields)} missing profile field(s) clarifies '
                    f'{len(needs_more_info)} scheme(s) currently awaiting information.'
                ),
                target_route='/dashboard#matching-profile',
                missing_fields=[m.field_key for m in top_missing],
            )
        )

    for match in not_eligible:
        if match.preparation.is_bookmarked and match.next_action.action_id not in seen_action_ids:
            seen_action_ids.add(match.next_action.action_id)
            priority_actions.append(match.next_action)
        if len(priority_actions) >= 5:
            break

    return PersonalizedMatchResponse(
        disclaimer=ELIGIBILITY_DISCLAIMER,
        coverage_explanation=COVERAGE_FORMULA_EXPLANATION,
        supabase_configured=True,
        source_mode=source_mode,  # type: ignore[arg-type]
        evaluated_at=datetime.now(timezone.utc).isoformat(),
        effective_profile=effective_profile,
        total_evaluated=len(enriched),
        potentially_eligible_count=len(potentially_eligible),
        needs_more_info_count=len(needs_more_info),
        not_eligible_count=len(not_eligible),
        potentially_eligible=potentially_eligible,
        needs_more_info=needs_more_info,
        not_eligible=not_eligible,
        results=enriched,
        missing_profile_fields=missing_fields,
        priority_next_actions=priority_actions,
    )


def _extract_income_ceiling_inr(criteria: list[EvaluatedRuleResult]) -> int | None:
    for c in criteria:
        if c.rule_key == 'annual_family_income_inr':
            rs_match = re.search(r'Rs\.?\s*([\d,]+)', c.expected, flags=re.IGNORECASE)
            if rs_match:
                digits = rs_match.group(1).replace(',', '')
                if digits.isdigit():
                    return int(digits)
            num_match = re.search(r'\b(\d[\d,]{3,})\b', c.expected)
            if num_match:
                digits = num_match.group(1).replace(',', '')
                if digits.isdigit():
                    return int(digits)
    return None


def _build_comparison_differences(items: list[ComparedSchemeItem]) -> list[ComparisonDifferenceItem]:
    if len(items) < 2:
        return []

    diffs: list[ComparisonDifferenceItem] = []

    eligible_titles = [s.title for s in items if s.verdict == 'potentially_eligible']
    unmet_titles = [s.title for s in items if s.verdict == 'not_eligible']
    needs_info_titles = [s.title for s in items if s.verdict == 'needs_more_info']

    if unmet_titles:
        diffs.append(
            ComparisonDifferenceItem(
                dimension='Personal Eligibility',
                title='Unmet mandatory criteria present in comparison',
                detail=(
                    f'{", ".join(unmet_titles)} did not satisfy one or more mandatory rules for your current profile. '
                    + (
                        f'Prioritize reviewing {", ".join(eligible_titles)} first.'
                        if eligible_titles
                        else 'Resolve missing fields on remaining options instead of treating benefits alone as a match.'
                    )
                ),
                tone='warning',
            )
        )
    elif eligible_titles and needs_info_titles:
        diffs.append(
            ComparisonDifferenceItem(
                dimension='Personal Eligibility',
                title='Eligibility certainty differs across selection',
                detail=(
                    f'{", ".join(eligible_titles)} satisfied all evaluated mandatory rules, whereas '
                    f'{", ".join(needs_info_titles)} still require additional profile details.'
                ),
                tone='emerald',
            )
        )

    # Income limit spread
    ceilings = [(s.title, _extract_income_ceiling_inr(s.criteria)) for s in items]
    valid_ceilings = [(title, val) for title, val in ceilings if val is not None]
    if len(valid_ceilings) >= 2:
        distinct = {val for _, val in valid_ceilings}
        if len(distinct) > 1:
            low_title, low_val = min(valid_ceilings, key=lambda x: x[1])
            high_title, high_val = max(valid_ceilings, key=lambda x: x[1])
            diffs.append(
                ComparisonDifferenceItem(
                    dimension='Income Conditions',
                    title='Annual family income ceilings differ',
                    detail=f'{low_title} has a stricter cap (Rs. {low_val:,}) compared to {high_title} (Rs. {high_val:,}).',
                    tone='neutral',
                )
            )

    # Regional / central scope contrast
    regions = {s.region_label for s in items}
    if len(regions) > 1:
        diffs.append(
            ComparisonDifferenceItem(
                dimension='Applicable Region',
                title='Central vs State domicile scope varies',
                detail='Selected schemes span ' + ' vs '.join(sorted(regions)) + '.',
                tone='neutral',
            )
        )

    # Document & deadline readiness contrast
    doc_counts = [(s.title, len(s.mandatory_documents_list)) for s in items]
    if len({cnt for _, cnt in doc_counts}) > 1:
        min_doc = min(doc_counts, key=lambda x: x[1])
        max_doc = max(doc_counts, key=lambda x: x[1])
        diffs.append(
            ComparisonDifferenceItem(
                dimension='Documents & Readiness',
                title='Mandatory document requirements differ',
                detail=f'{max_doc[0]} requires {max_doc[1]} mandatory documents vs {min_doc[1]} for {min_doc[0]}.',
                tone='neutral',
            )
        )

    return diffs


def build_scholarship_compare_response(
    *,
    requested_slugs: list[str],
    schemes: list[dict[str, Any]],
    sources_by_id: dict[str, dict[str, Any]],
    rules_by_scheme: dict[str, list[dict[str, Any]]],
    docs_by_scheme: dict[str, list[dict[str, Any]]],
    effective_profile: EligibilityEvaluateRequest,
    saved_slugs: set[str],
    progress_by_slug: dict[str, dict[str, Any]],
) -> ScholarshipCompareResponse:
    raw_results = evaluate_schemes(
        schemes=schemes,
        sources_by_id=sources_by_id,
        rules_by_scheme=rules_by_scheme,
        docs_by_scheme=docs_by_scheme,
        request=effective_profile,
    )
    by_slug: dict[str, ComparedSchemeItem] = {}
    for res in raw_results:
        enriched = _enrich_match(res, saved_slugs=saved_slugs, progress_by_slug=progress_by_slug)
        mandatory_docs = [d for d in enriched.required_documents if d.is_mandatory]
        conditional_docs = [d for d in enriched.required_documents if not d.is_mandatory]
        academic_rules = [
            c
            for c in enriched.criteria
            if c.criterion_group == 'education'
            or c.rule_key in {'application_type', 'class12_percentile', 'previous_exam_percent', 'attendance_percent'}
        ]
        income_rules = [
            c
            for c in enriched.criteria
            if c.criterion_group == 'family_income' or c.rule_key.startswith('ap_')
        ]
        academic_ids = {id(c) for c in academic_rules}
        income_ids = {id(c) for c in income_rules}
        other_rules = [c for c in enriched.criteria if id(c) not in academic_ids and id(c) not in income_ids]

        by_slug[enriched.slug] = ComparedSchemeItem(
            **enriched.model_dump(),
            mandatory_documents_list=mandatory_docs,
            conditional_documents_list=conditional_docs,
            academic_rules=academic_rules,
            income_rules=income_rules,
            other_rules=other_rules,
        )

    # Preserve student's selection order
    ordered_items = [by_slug[slug] for slug in requested_slugs if slug in by_slug]
    differences = _build_comparison_differences(ordered_items)

    return ScholarshipCompareResponse(
        disclaimer=ELIGIBILITY_DISCLAIMER,
        supabase_configured=True,
        compared_count=len(ordered_items),
        effective_profile=effective_profile,
        schemes=ordered_items,
        differences=differences,
    )
