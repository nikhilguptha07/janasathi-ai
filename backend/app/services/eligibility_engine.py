from collections import defaultdict
from typing import Any
from app.db.supabase_rest import SupabaseRestClient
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


def _evaluate_csss_rule(
    *,
    rule_key: str,
    rule_label: str,
    rule_desc: str,
    rule_value: str,
    is_mandatory: bool,
    group: CriterionGroup,
    req: EligibilityEvaluateRequest,
    source_name: str,
    source_url: str,
) -> EvaluatedRuleResult | None:
    app_type = req.application_type.strip().lower() if req.application_type else None

    if rule_key == 'application_type':
        if app_type is None:
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='additional_information_required',
                expected='fresh or renewal',
                provided=None,
                explanation=(
                    'Additional information required: select Fresh (newly admitted 1st-year regular UG/integrated student) '
                    'or Renewal (continuing scholar) so PM-USP CSSS applies the correct board percentile vs marks/attendance checks.'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        matched = app_type in {'fresh', 'renewal'}
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='satisfied' if matched else 'not_satisfied',
            expected='fresh or renewal',
            provided=app_type.title(),
            explanation=(
                f'Satisfied: Evaluating PM-USP CSSS under {app_type.title()} application rules. {rule_desc}'.strip()
                if matched
                else f'Not satisfied: "{app_type}" must be fresh or renewal.'
            ),
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    if rule_key == 'education_level':
        fresh_levels = {'ug_year1', 'ug_technical_year1'}
        renewal_levels = {'ug', 'ug_final', 'ug_technical_lateral', 'pg'}
        all_degree_levels = fresh_levels | renewal_levels
        if not req.education_level or not req.education_level.strip():
            return None
        candidate_key = req.education_level.strip().lower()
        provided_str = _format_provided_value('education_level', req.education_level)
        if candidate_key not in all_degree_levels:
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='not_satisfied',
                expected='Regular UG/Integrated/PG degree (Fresh: 1st year; Renewal: continuing)',
                provided=provided_str,
                explanation=(
                    f'Not satisfied: "{provided_str}" is ineligible for PM-USP CSSS. Only regular undergraduate, '
                    'integrated, or postgraduate degree courses qualify (diploma, ITI, school, and distance courses excluded).'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        if app_type is None:
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='additional_information_required',
                expected='Fresh: 1st-year regular UG/Integrated degree; Renewal: continuing UG/PG',
                provided=provided_str,
                explanation=(
                    f'Additional information required: "{provided_str}" is a degree course, but confirm Fresh vs Renewal '
                    'application type to verify whether 1st-year Fresh or continuing Renewal eligibility applies.'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        if app_type == 'fresh':
            matched = candidate_key in fresh_levels
            msg = (
                f'Satisfied: "{provided_str}" qualifies as a 1st-year regular undergraduate/integrated degree for Fresh CSSS.'
                if matched
                else f'Not satisfied: "{provided_str}" is a continuing/PG stage; Fresh CSSS awards require new 1st-year regular degree admission.'
            )
        else:
            matched = candidate_key in renewal_levels
            msg = (
                f'Satisfied: "{provided_str}" qualifies as a continuing regular degree stage for CSSS Renewal.'
                if matched
                else f'Not satisfied: "{provided_str}" is a 1st-year entry stage; CSSS Renewal applies to continuing years.'
            )
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='satisfied' if matched else 'not_satisfied',
            expected='1st-year regular UG (Fresh) / Continuing UG or PG (Renewal)',
            provided=provided_str,
            explanation=msg,
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    if rule_key == 'class12_percentile':
        if app_type is None:
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='additional_information_required',
                expected='Above 80th Class 12 Board stream percentile (Fresh entry)',
                provided=f'{req.class12_percentile:g}' if req.class12_percentile is not None else None,
                explanation=(
                    'Additional information required: select Fresh vs Renewal first. Fresh CSSS strictly requires >=80th '
                    'Class 12 Board percentile in the respective stream (raw Class 12 marks % cannot substitute).'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        if app_type == 'renewal':
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='satisfied',
                expected='Verified at Fresh entry (>=80th Class 12 Board percentile)',
                provided='Renewal applicant',
                explanation=(
                    'Satisfied: Class 12 Board >80th percentile applies at Fresh entry; CSSS Renewal evaluates '
                    'continuing >=50% exam marks and >=75% attendance.'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        if req.class12_percentile is None:
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='additional_information_required',
                expected='at or above 80th Class 12 Board stream percentile (never marks %)',
                provided=None,
                explanation=(
                    'Additional information required: provide your Class 12 Board stream percentile (must be >=80th '
                    'percentile from your examination board; raw marks percentage is not a valid substitute).'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        pct = float(req.class12_percentile)
        matched = pct >= 80.0
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='satisfied' if matched else 'not_satisfied',
            expected='at or above 80th Class 12 Board stream percentile',
            provided=f'{pct:g} percentile',
            explanation=(
                f'Satisfied: Class 12 Board percentile ({pct:g}) meets the >=80th stream percentile benchmark. {rule_desc}'
                if matched
                else f'Not satisfied: Class 12 Board percentile ({pct:g}) must be at or above the 80th stream percentile (marks % cannot substitute). {rule_desc}'
            ).strip(),
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    if rule_key in {'previous_exam_percent', 'attendance_percent'}:
        min_req = 50.0 if rule_key == 'previous_exam_percent' else 75.0
        if app_type is None:
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='additional_information_required',
                expected=f'Renewal only: at or above {min_req:g}%',
                provided=None,
                explanation=(
                    f'Additional information required: confirm Fresh or Renewal application type. '
                    f'Minimum {min_req:g}% applies to CSSS Renewal applications.'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        if app_type == 'fresh':
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='satisfied',
                expected=f'Renewal only (at or above {min_req:g}%)',
                provided='Fresh applicant',
                explanation=(
                    f'Satisfied: Not required for Fresh CSSS entry (applies only during subsequent Renewal years).'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        raw_val = req.previous_exam_percent if rule_key == 'previous_exam_percent' else req.attendance_percent
        if raw_val is None:
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='additional_information_required',
                expected=f'at or above {min_req:g}% (Renewal)',
                provided=None,
                explanation=(
                    f'Additional information required: mandatory for CSSS Renewal — provide {rule_label} '
                    f'(must be at or above {min_req:g}%).'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        val = float(raw_val)
        matched = val >= min_req
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='satisfied' if matched else 'not_satisfied',
            expected=f'at or above {min_req:g}% (Renewal)',
            provided=f'{val:g}%',
            explanation=(
                f'Satisfied: {val:g}% meets the CSSS Renewal requirement (>= {min_req:g}%). {rule_desc}'
                if matched
                else f'Not satisfied: {val:g}% is below the mandatory CSSS Renewal threshold of {min_req:g}%. {rule_desc}'
            ).strip(),
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    return None


def _evaluate_ntr_vidyonnathi_age_max(
    *,
    rule_key: str,
    rule_label: str,
    rule_desc: str,
    is_mandatory: bool,
    group: CriterionGroup,
    req: EligibilityEvaluateRequest,
    source_name: str,
    source_url: str,
) -> EvaluatedRuleResult:
    if req.age is None:
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='additional_information_required',
            expected=rule_desc or 'Up to 32–37 years (42 PwD) by category',
            provided=None,
            explanation=(
                'Additional information required: provide Age and Social Category to evaluate category-specific '
                'NTR Vidyonnathi upper age ceilings (32 Kapu/Brahmin/Minority/EBC, 35 BC, 37 SC/ST, 42 PwD).'
            ),
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

    age_val = int(req.age)
    is_pwd = req.disability_percent is not None and req.disability_percent >= 40
    cat = req.social_category.strip().lower() if req.social_category else ''

    if is_pwd:
        cap, cap_note = 42, '42 years (PwD relaxation >=40%)'
    elif cat in {'sc', 'st'}:
        cap, cap_note = 37, '37 years (SC/ST limit)'
    elif cat == 'bc':
        cap, cap_note = 35, '35 years (BC limit)'
    elif cat in {'kapu', 'brahmin', 'minority', 'ebc'}:
        cap, cap_note = 32, '32 years (Kapu/Brahmin/Minority/EBC limit)'
    elif not cat:
        if age_val <= 32:
            cap, cap_note = 32, 'within all category upper limits (32–42 years)'
        elif age_val <= 42:
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='additional_information_required',
                expected='32 (Kapu/Brahmin/Minority/EBC), 35 (BC), 37 (SC/ST), 42 (PwD)',
                provided=str(age_val),
                explanation=(
                    f'Additional information required: age {age_val} depends on Social Category or PwD relaxation '
                    '(32 Kapu/Brahmin/Minority/EBC, 35 BC, 37 SC/ST, 42 PwD).'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )
        else:
            cap, cap_note = 42, 'maximum 37 years (42 years for PwD)'
    else:
        cap, cap_note = 37, '32–37 years (42 PwD)'

    matched = age_val <= cap
    return EvaluatedRuleResult(
        rule_key=rule_key,
        rule_label=rule_label,
        criterion_group=group,
        status='satisfied' if matched else 'not_satisfied',
        expected=f'at or below {cap} years ({cap_note})',
        provided=str(age_val),
        explanation=(
            f'Satisfied: Age {age_val} is at or below {cap_note}. {rule_desc}'
            if matched
            else f'Not satisfied: Age {age_val} exceeds {cap_note}. {rule_desc}'
        ).strip(),
        official_source_name=source_name,
        official_source_url=source_url,
        is_mandatory=is_mandatory,
    )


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

    if scheme_slug == 'central-pm-usp-csss':
        csss_override = _evaluate_csss_rule(
            rule_key=rule_key,
            rule_label=rule_label,
            rule_desc=rule_desc,
            rule_value=rule_value,
            is_mandatory=is_mandatory,
            group=group,
            req=req,
            source_name=source_name,
            source_url=source_url,
        )
        if csss_override is not None:
            return csss_override

    if scheme_slug == 'ap-ntr-vidyonnathi' and rule_key == 'age_max':
        return _evaluate_ntr_vidyonnathi_age_max(
            rule_key=rule_key,
            rule_label=rule_label,
            rule_desc=rule_desc,
            is_mandatory=is_mandatory,
            group=group,
            req=req,
            source_name=source_name,
            source_url=source_url,
        )

    if scheme_slug == 'central-dst-inspire-she' and rule_key == 'education_level':
        raw_lvl = req.education_level.strip().lower() if req.education_level else ''
        if raw_lvl:
            provided_str = _format_provided_value('education_level', req.education_level)
            basic_science_eligible_levels = {'ug_year1', 'ug', 'ug_final', 'pg'}
            matched = raw_lvl in basic_science_eligible_levels
            return EvaluatedRuleResult(
                rule_key=rule_key,
                rule_label=rule_label,
                criterion_group=group,
                status='satisfied' if matched else 'not_satisfied',
                expected='B.Sc. / B.S. / Integrated M.Sc. in Basic & Natural Sciences (B.Tech/MBBS excluded)',
                provided=provided_str,
                explanation=(
                    f'Satisfied (course stage only): "{provided_str}" can cover B.Sc./B.S./Int-M.Sc.; '
                    'confirm your enrolled subjects fall under Basic & Natural Sciences (professional B.Tech/MBBS excluded).'
                    if matched
                    else f'Not satisfied: "{provided_str}" does not qualify for INSPIRE-SHE. Only B.Sc., B.S., or Integrated M.Sc. programs in Basic & Natural Sciences qualify (engineering/diploma/school/Ph.D. tracks excluded).'
                ),
                official_source_name=source_name,
                official_source_url=source_url,
                is_mandatory=is_mandatory,
            )

    if operator == 'text':
        provided_str = _format_provided_value(rule_key, _extract_input_value(req, rule_key)) or None
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='additional_information_required',
            expected=rule_desc or rule_value,
            provided=provided_str,
            explanation=f'Manual / official verification required: {rule_desc or rule_value}',
            official_source_name=source_name,
            official_source_url=source_url,
            is_mandatory=is_mandatory,
        )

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
        pwd_note = ''
        if (
            not matched
            and rule_key == 'social_category'
            and 'pwd' in allowed_values
            and req.disability_percent is not None
            and req.disability_percent >= 40
        ):
            matched = True
            pwd_note = ' (Eligible under Differently-Abled / PwD >=40% category.)'
        return EvaluatedRuleResult(
            rule_key=rule_key,
            rule_label=rule_label,
            criterion_group=group,
            status='satisfied' if matched else 'not_satisfied',
            expected=rule_value,
            provided=provided_str,
            explanation=(
                f'Satisfied: "{provided_str}" is an eligible option ({rule_value}).{pwd_note} {rule_desc}'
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
        source_url = str(scheme.get('official_page_url') or src.get('portal_url') or '')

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


async def load_verified_scheme_bundle(
    client: SupabaseRestClient,
    *,
    scheme_slugs: list[str] | None = None,
) -> tuple[
    list[dict[str, Any]],
    dict[str, dict[str, Any]],
    dict[str, list[dict[str, Any]]],
    dict[str, list[dict[str, Any]]],
]:
    """Load published schemes, verified sources, rules, and required docs via one shared query path."""
    scheme_params: dict[str, str] = {
        'select': '*',
        'status': 'eq.published',
        'order': 'title.asc',
    }
    if scheme_slugs:
        cleaned = [s.strip() for s in scheme_slugs if s.strip()]
        if cleaned:
            scheme_params['slug'] = f'in.({",".join(cleaned)})'

    schemes = await client.select('verified_schemes', params=scheme_params)
    if not schemes:
        return [], {}, {}, {}

    sources = await client.select(
        'official_sources',
        params={
            'select': 'id,name,portal_url,ministry_or_authority,description,is_verified',
            'is_verified': 'eq.true',
        },
    )
    sources_by_id = {str(src['id']): src for src in sources}

    scheme_ids = [str(s['id']) for s in schemes]
    id_filter = f'in.({",".join(scheme_ids)})'

    rules = await client.select(
        'eligibility_rules',
        params={
            'select': 'id,scheme_id,rule_key,rule_label,rule_operator,rule_value,description,is_mandatory,sort_order',
            'scheme_id': id_filter,
            'order': 'sort_order.asc',
        },
    )
    docs = await client.select(
        'required_documents',
        params={
            'select': 'id,scheme_id,document_name,document_code,issuing_authority,notes,is_mandatory,sort_order',
            'scheme_id': id_filter,
            'order': 'sort_order.asc',
        },
    )

    rules_by_scheme: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in rules:
        rules_by_scheme[str(r['scheme_id'])].append(r)

    docs_by_scheme: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for d in docs:
        docs_by_scheme[str(d['scheme_id'])].append(d)

    return schemes, sources_by_id, rules_by_scheme, docs_by_scheme
