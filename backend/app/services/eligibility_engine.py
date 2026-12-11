from typing import Any
from app.schemas.models import (
    CriterionGroup,
    EligibilityEvaluateRequest,
    EvaluatedRuleResult,
    RequiredDocumentOut,
    SchemeEvaluationResult,
    SchemeVerdict,
)

ELIGIBILITY_DISCLAIMER = (
    'Transparency Notice: This deterministic evaluation compares your inputs against '
    'documented official scheme rules only. Matching criteria indicates potential eligibility '
    'and never guarantees government approval or fund disbursement.'
)

# Maps standardized citizen education levels to all scheme-level tags they satisfy.
# Intentionally avoids false positives (e.g., diploma does NOT satisfy degree-only CSSS).
EDUCATION_EQUIVALENCES: dict[str, set[str]] = {
    'class_9': {'class_9', 'school_9_12'},
    'school_9_12': {'school_9_12'},
    'class_11_12': {'class_11_12'},
    'iti': {'iti'},
    'polytechnic': {'polytechnic', 'diploma'},
    'diploma_year1': {'diploma_year1', 'diploma', 'polytechnic'},
    'diploma_lateral': {'diploma_lateral', 'diploma', 'polytechnic'},
    'ug_year1': {'ug_year1', 'ug'},
    'ug_technical_year1': {'ug_technical_year1', 'ug_year1', 'ug'},
    'ug_technical_lateral': {'ug_technical_lateral', 'ug'},
    'ug_final': {'ug_final', 'ug'},
    'ug': {'ug'},
    'graduate': {'graduate'},
    'pg': {'pg', 'graduate'},
    'phd': {'phd'},
}

EDUCATION_HUMAN_LABELS: dict[str, str] = {
    'class_9': 'Class IX (Regular School)',
    'school_9_12': 'Classes X–XII (Regular School)',
    'class_11_12': 'Class XI / XII (Intermediate)',
    'iti': 'ITI Course',
    'polytechnic': 'Polytechnic',
    'diploma_year1': 'Technical Diploma (1st Year)',
    'diploma_lateral': 'Technical Diploma (2nd Year Lateral Entry)',
    'ug_year1': 'Undergraduate Degree (1st Year)',
    'ug_technical_year1': 'Technical / Engineering Degree (1st Year)',
    'ug_technical_lateral': 'Technical / Engineering Degree (2nd Year Lateral Entry)',
    'ug_final': 'Undergraduate Degree (Final Year)',
    'ug': 'Undergraduate Degree (Continuing)',
    'graduate': 'Graduate (Bachelor Degree Completed)',
    'pg': 'Postgraduate Degree',
    'phd': 'Ph.D. / Doctoral Program',
}


def _classify_criterion_group(rule_key: str) -> CriterionGroup:
    if rule_key in {'age', 'age_min', 'age_max'}:
        return 'age'
    if rule_key == 'state_or_ut':
        return 'state'
    if rule_key == 'education_level':
        return 'education'
    if rule_key == 'annual_family_income_inr':
        return 'family_income'
    return 'other'


def _extract_input_value(req: EligibilityEvaluateRequest, rule_key: str) -> Any:
    if rule_key in {'age', 'age_min', 'age_max'}:
        return req.age
    value = getattr(req, rule_key, None)
    if isinstance(value, str):
        stripped = value.strip()
        return stripped if stripped else None
    return value


def _format_provided_value(rule_key: str, raw_val: Any) -> str:
    if raw_val is None:
        return ''
    if rule_key == 'annual_family_income_inr':
        return f'Rs. {int(raw_val):,}'
    if rule_key == 'education_level':
        return EDUCATION_HUMAN_LABELS.get(str(raw_val), str(raw_val))
    if isinstance(raw_val, bool):
        return 'Yes' if raw_val else 'No'
    return str(raw_val)


def evaluate_single_rule(
    rule: dict[str, Any],
    req: EligibilityEvaluateRequest,
    *,
    scheme_slug: str,
    source_name: str,
    source_url: str,
) -> EvaluatedRuleResult:
    rule_key = str(rule['rule_key'])
    rule_label = str(rule['rule_label'])
    operator = str(rule['rule_operator'])
    rule_value = str(rule['rule_value'])
    rule_desc = str(rule.get('description') or '')
    is_mandatory = bool(rule.get('is_mandatory', True))
    group = _classify_criterion_group(rule_key)

    raw_input = _extract_input_value(req, rule_key)

    if raw_input is None:
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='additional_information_required',
            expected=rule_desc or f'{rule_label}: {rule_value}',
            provided=None,
            explanation=(
                f'Additional information required: provide {rule_label} to check against '
                f'the official requirement ({rule_desc or rule_value}).'
            ),
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    provided_str = _format_provided_value(rule_key, raw_input)

    # 1. Education level equivalence matching
    if rule_key == 'education_level' and operator == 'in':
        allowed_levels = {item.strip().lower() for item in rule_value.split(',') if item.strip()}
        candidate_key = str(raw_input).strip().lower()
        expanded = EDUCATION_EQUIVALENCES.get(candidate_key, {candidate_key})
        matched = bool(allowed_levels & expanded)
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='satisfied' if matched else 'not_satisfied',
            expected=rule_desc or f'Accepted: {rule_value}',
            provided=provided_str,
            explanation=(
                f'Satisfied: "{provided_str}" falls within the eligible academic stages. {rule_desc}'
                if matched
                else f'Not satisfied: "{provided_str}" does not match eligible course stages. {rule_desc}'
            ).strip(),
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    # 2. Numeric comparisons (lte / gte)
    if operator in {'lte', 'gte'}:
        threshold = float(rule_value)
        relaxation_note = ''
        if (
            scheme_slug == 'central-nmms-scholarship'
            and rule_key == 'previous_exam_percent'
            and req.social_category
            and req.social_category.strip().upper() in {'SC', 'ST'}
        ):
            threshold = 50.0
            relaxation_note = ' (5% SC/ST relaxation applied: 50% threshold)'

        numeric_input = float(raw_input)
        matched = numeric_input <= threshold if operator == 'lte' else numeric_input >= threshold
        comparator_word = 'at or below' if operator == 'lte' else 'at or above'
        threshold_display = (
            f'Rs. {int(threshold):,}'
            if rule_key == 'annual_family_income_inr'
            else f'{threshold:g}'
        )
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='satisfied' if matched else 'not_satisfied',
            expected=f'{comparator_word} {threshold_display}{relaxation_note}',
            provided=provided_str,
            explanation=(
                f'Satisfied: {provided_str} is {comparator_word} {threshold_display}{relaxation_note}. {rule_desc}'
                if matched
                else f'Not satisfied: {provided_str} must be {comparator_word} {threshold_display}{relaxation_note}. {rule_desc}'
            ).strip(),
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    # 3. Boolean / Equality checks
    if operator == 'eq':
        if isinstance(raw_input, bool):
            expected_bool = rule_value.strip().lower() == 'true'
            matched = raw_input is expected_bool
        else:
            matched = str(raw_input).strip().lower() == rule_value.strip().lower()
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='satisfied' if matched else 'not_satisfied',
            expected=rule_desc or rule_value,
            provided=provided_str,
            explanation=(
                f'Satisfied: {rule_label} meets the official requirement. {rule_desc}'
                if matched
                else f'Not satisfied: {rule_label} ("{provided_str}") does not match "{rule_value}". {rule_desc}'
            ).strip(),
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    # 4. Membership checks (in)
    if operator == 'in':
        allowed_values = {item.strip().lower() for item in rule_value.split(',') if item.strip()}
        matched = str(raw_input).strip().lower() in allowed_values
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='satisfied' if matched else 'not_satisfied',
            expected=rule_value,
            provided=provided_str,
            explanation=(
                f'Satisfied: "{provided_str}" is an eligible option ({rule_value}). {rule_desc}'
                if matched
                else f'Not satisfied: "{provided_str}" is outside eligible values ({rule_value}). {rule_desc}'
            ).strip(),
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    # 5. Text / advisory condition
    return EvaluatedRuleResult(
        rule_key=rule_key,
        rule_label=rule_label,
        criterion_group=group,
        status='additional_information_required',
        expected=rule_desc or rule_value,
        provided=provided_str,
        explanation=f'Verify manually against official guidance: {rule_desc or rule_value}',
        official_source_name=source_name,
        official_source_url=source_url,
        is_mandatory=is_mandatory,
    )


def evaluate_schemes(
    *,
    schemes: list[dict[str, Any]],
    sources_by_id: dict[str, dict[str, Any]],
    rules_by_scheme: dict[str, list[dict[str, Any]]],
    docs_by_scheme: dict[str, list[dict[str, Any]]],
    request: EligibilityEvaluateRequest,
) -> list[SchemeEvaluationResult]:
    results: list[SchemeEvaluationResult] = []

    for scheme in schemes:
        scheme_id = str(scheme['id'])
        slug = str(scheme['slug'])
        src = sources_by_id.get(str(scheme.get('source_id', '')), {})
        source_name = str(src.get('name') or 'Official Government Portal')
        source_url = str(src.get('portal_url') or scheme.get('official_page_url') or '')

        scheme_rules = sorted(
            rules_by_scheme.get(scheme_id, []),
            key=lambda r: int(r.get('sort_order', 0)),
        )
        criteria = [
            evaluate_single_rule(
                rule,
                request,
                scheme_slug=slug,
                source_name=source_name,
                source_url=source_url,
            )
            for rule in scheme_rules
        ]

        satisfied_count = sum(1 for c in criteria if c.status == 'satisfied')
        not_satisfied_count = sum(1 for c in criteria if c.status == 'not_satisfied')
        missing_info_count = sum(
            1 for c in criteria if c.status == 'additional_information_required'
        )

        if any(c.status == 'not_satisfied' and c.is_mandatory for c in criteria):
            verdict: SchemeVerdict = 'not_eligible'
        elif missing_info_count > 0 or not_satisfied_count > 0:
            verdict = 'needs_more_info'
        else:
            verdict = 'potentially_eligible'

        docs = [
            RequiredDocumentOut(**doc)
            for doc in sorted(
                docs_by_scheme.get(scheme_id, []),
                key=lambda d: int(d.get('sort_order', 0)),
            )
        ]

        results.append(
            SchemeEvaluationResult(
                scheme_id=scheme_id,
                slug=slug,
                title=str(scheme['title']),
                category=str(scheme['category']),
                government_level=scheme['government_level'],
                state_or_ut=scheme.get('state_or_ut'),
                ministry_name=str(scheme['ministry_name']),
                benefits_summary=str(scheme.get('benefits_summary') or 'Unknown — check official portal'),
                application_deadline=str(scheme.get('application_deadline') or 'Unknown — check official portal'),
                official_page_url=str(scheme['official_page_url']),
                official_source_name=source_name,
                official_source_url=source_url,
                last_verified_at=scheme.get('last_verified_at'),
                verdict=verdict,
                satisfied_count=satisfied_count,
                not_satisfied_count=not_satisfied_count,
                missing_info_count=missing_info_count,
                criteria=criteria,
                required_documents=docs,
            )
        )

    verdict_order = {'potentially_eligible': 0, 'needs_more_info': 1, 'not_eligible': 2}
    results.sort(key=lambda r: (verdict_order[r.verdict], -r.satisfied_count, r.title))
    return results
