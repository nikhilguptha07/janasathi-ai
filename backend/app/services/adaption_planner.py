from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import hmac
import json
import re
import secrets
from typing import Any
from urllib.parse import urlparse

from app.core.ai_security import (
    detect_prompt_injection,
    extract_preserved_tokens,
    sanitize_untrusted_text,
    strip_pii,
)
from app.core.config import Settings
from app.schemas.models import (
    ApplicationStatus,
    EligibilityEvaluateRequest,
    OfficialSourceOut,
    PreparationActionItem,
    PreparationAiStatus,
    PreparationDocumentCheckItem,
    PreparationPlanAiOutput,
    PreparationPlanRequest,
    PreparationPlanResponse,
    PreparationProvider,
    SupportedLanguage,
)
from app.services.ai_providers import call_adaption_responses
from app.services.eligibility_engine import ELIGIBILITY_DISCLAIMER, evaluate_schemes
from app.services.readiness_engine import _infer_requirements
from app.services.scholarship_intelligence import (
    _enrich_match,
    _is_deadline_verified,
    merge_citizen_profile_inputs,
)

PREPARATION_LIMITATIONS: dict[SupportedLanguage, list[str]] = {
    'en': [
        'Eligibility checks and preparation plans are guidance only; official portals make final sanction decisions.',
        'Any preparation sequence time is an estimate for your readiness, never an official government deadline.',
        'Always verify active academic-year dates and portal circulars before submitting your application.',
    ],
    'te': [
        'అర్హత తనిఖీలు మరియు సన్నద్ధత ప్రణాళికలు మార్గదర్శనం మాత్రమే; తుది ఆమోదం అధికారిక పోర్టల్ నిర్ణయంపై ఆధారపడి ఉంటుంది.',
        'తయారీ క్రమం మీ అంచనా కోసం మాత్రమే — ఇది అధికారిక ప్రభుత్వ గడువు తేదీ కాదు.',
        'దరఖాస్తు సమర్పించే ముందు ఎల్లప్పుడూ అధికారిక పోర్టల్‌లో తాజా విద్యా సంవత్సరం తేదీలను ధృవీకరించండి.',
    ],
    'hi': [
        'पात्रता जाँच और तैयारी योजना केवल मार्गदर्शन हैं; अंतिम स्वीकृति का निर्णय आधिकारिक पोर्टल द्वारा किया जाता है।',
        'तैयारी का कोई भी क्रम आपकी तैयारी के अनुमान के लिए है, यह आधिकारिक सरकारी अंतिम तिथि नहीं है।',
        'आवेदन जमा करने से पहले हमेशा आधिकारिक पोर्टल पर सक्रिय शैक्षणिक वर्ष की तिथियों की पुष्टि करें।',
    ],
}

_VERDICT_LABELS: dict[str, dict[SupportedLanguage, str]] = {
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

_FIELD_LABELS: dict[str, str] = {
    'age': 'Applicant Age',
    'state_or_ut': 'State / UT Domicile',
    'education_level': 'Current Study Level & Year',
    'application_type': 'Fresh / Renewal Application Type',
    'annual_family_income_inr': 'Annual Family Income (INR)',
    'gender': 'Gender',
    'social_category': 'Social Category',
    'has_disability': 'Disability Status (PwD)',
    'class12_percentile': 'Class 12 Board Percentile',
    'class8_marks_percent': 'Class 8 Marks %',
    'previous_exam_percent': 'Previous Qualifying Exam Marks %',
    'attendance_percent': 'Institution Attendance %',
    'no_other_scholarship': 'No Concurrent Scholarship Declaration',
    'is_hosteller': 'Hosteller / Day Scholar Status',
    'is_minority': 'Minority Community Status',
    'ap_convener_quota': 'AP Convener Quota Admission Confirmation',
    'ap_land_within_limit': 'AP Agricultural Land Ceiling Declaration',
    'ap_no_four_wheeler': 'AP Household Four-Wheeler Declaration',
    'ap_urban_property_within_limit': 'AP Urban Property Ceiling (<1500 sq ft)',
    'ap_no_govt_employee_or_pensioner': 'AP Household Govt Employee / Pensioner Check',
    'ap_no_income_tax_payee': 'AP Household Income Tax Payee Check',
    'ap_only_child_or_eligible_family_norm': 'AP Family Norm Declaration',
    'ap_single_girl_child': 'Single Girl Child Declaration',
    'gate_gpat_ceed_qualified': 'Valid GATE / GPAT / CEED Score at Admission',
    'single_girl_child': 'Single Girl Child (No Brothers) Declaration',
    'swanath_eligible_category': 'Swanath Humanitarian Eligibility Status',
    'top_class_notified_institute': 'Notified Premier / Top Class Institution Check',
    'pm_vidyalaxmi_qhei_merit': 'Notified QHEI Merit Admission Check',
    'inspire_merit_pathway': 'Basic & Natural Sciences Merit Endorsement',
    'overseas_university_admission': 'Ranked Overseas University Offer & Test Scores',
    'ap_household_rice_card_units': 'AP Rice Card & Electricity (<300 Units) Check',
    'ugc_non_professional_pg_track': 'UGC Non-Professional PG Track Verification',
    'ugc_sjsgc_age_and_research_track': 'SJSGC Ph.D. Cycle & Age Limit Verification',
    'udid_portal_consent': 'UDID Card & Portal Consent (swavlambancard.gov.in)',
    'recognized_school_enrollment': 'Recognized Govt / Board School Verification',
}

_ROUTE_LABELS: dict[str, dict[SupportedLanguage, str]] = {
    '/eligibility': {
        'en': 'Open Eligibility Check',
        'te': 'అర్హత తనిఖీ తెరవండి',
        'hi': 'पात्रता जाँच खोलें',
    },
    '/documents': {
        'en': 'Scan or Verify Documents',
        'te': 'పత్రాలను స్కాన్ లేదా తనిఖీ చేయండి',
        'hi': 'दस्तावेज़ स्कैन या जाँचें',
    },
    '/schemes': {
        'en': 'Explore Other Schemes',
        'te': 'ఇతర పథకాలను చూడండి',
        'hi': 'अन्य योजनाएँ देखें',
    },
    '/journey': {
        'en': 'Review Preparation Checklist',
        'te': 'తయారీ జాబితా చూడండి',
        'hi': 'तैयारी चेकलिस्ट देखें',
    },
    '/dashboard': {
        'en': 'Open Dashboard',
        'te': 'డ్యాష్‌బోర్డ్ తెరవండి',
        'hi': 'डैशबोर्ड खोलें',
    },
    '/settings': {
        'en': 'Update Citizen Profile',
        'te': 'ప్రొఫైల్‌ను నవీకరించండి',
        'hi': 'प्रोफ़ाइल अपडेट करें',
    },
    '/assistant': {
        'en': 'Ask Verified AI Assistant',
        'te': 'ధృవీకరించిన AI సహాయకుడిని అడగండి',
        'hi': 'सत्यापित AI सहायक से पूछें',
    },
}

_GUARANTEE_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r'\bguarantee[ds]?\b', re.IGNORECASE),
    re.compile(r'\b100%\s*(?:approved|approval|selected|sanctioned|confirmed)\b', re.IGNORECASE),
    re.compile(r'\bofficial\s+approval\s+(?:confirmed|assured)\b', re.IGNORECASE),
    re.compile(r'\byou\s+(?:will|shall)\s+definitely\s+(?:receive|get|win)\b', re.IGNORECASE),
)

_OPTIMISTIC_INELIGIBLE_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r'\byou\s+(?:are|appear\s+to\s+be)\s+(?:fully\s+)?eligible\b', re.IGNORECASE),
    re.compile(r'\byou\s+qualify\s+for\s+this\b', re.IGNORECASE),
    re.compile(r'\bproceed\s+to\s+submit\s+your\s+application\b', re.IGNORECASE),
    re.compile(r'\bready\s+to\s+apply\s+now\b', re.IGNORECASE),
)

_DATE_DEADLINE_PATTERN = re.compile(
    r'\b(?:official\s+deadline|last\s+date|closes?\s+on|due\s+by)\s*(?:is|:)?\s*'
    r'(?:20\d{2}-\d{2}-\d{2}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+20\d{2})',
    re.IGNORECASE,
)

_CURRENCY_AMOUNT_PATTERN = re.compile(
    r'(?:rs\.?|inr|₹)\s*([0-9][0-9,]*(?:\.\d+)?)',
    re.IGNORECASE,
)

_URL_PATTERN = re.compile(r'https?://[^\s<>"\')\]]+', re.IGNORECASE)


_PROCESS_FALLBACK_HMAC_KEY = secrets.token_hex(32)


def _attestation_secret(settings: Settings) -> bytes:
    raw = (
        settings.attestation_hmac_secret
        or settings.supabase_jwt_secret
        or _PROCESS_FALLBACK_HMAC_KEY
    ).strip()
    return raw.encode('utf-8')


def sign_adaption_plan(
    *,
    settings: Settings,
    scheme_slug: str,
    model_used: str | None,
    context_fingerprint: str,
    preparation_summary: str,
    priority_actions: list[PreparationActionItem],
) -> str:
    canonical = json.dumps(
        {
            'scheme_slug': scheme_slug,
            'model_used': model_used or '',
            'context_fingerprint': context_fingerprint,
            'preparation_summary': preparation_summary,
            'actions': [
                {
                    'action_id': a.action_id,
                    'title': a.title,
                    'explanation': a.explanation,
                    'priority': a.priority,
                    'completion_criteria': a.completion_criteria,
                    'destination_route': a.destination_route,
                    'dependencies': a.dependencies,
                    'linked_document_code': a.linked_document_code,
                }
                for a in priority_actions
            ],
        },
        sort_keys=True,
        ensure_ascii=False,
        separators=(',', ':'),
    )
    return hmac.new(_attestation_secret(settings), canonical.encode('utf-8'), hashlib.sha256).hexdigest()


def verify_adaption_plan_attestation(
    *,
    settings: Settings,
    scheme_slug: str,
    model_used: str | None,
    context_fingerprint: str,
    preparation_summary: str,
    priority_actions: list[PreparationActionItem],
    attestation_token: str,
) -> bool:
    expected = sign_adaption_plan(
        settings=settings,
        scheme_slug=scheme_slug,
        model_used=model_used,
        context_fingerprint=context_fingerprint,
        preparation_summary=preparation_summary,
        priority_actions=priority_actions,
    )
    return hmac.compare_digest(expected, attestation_token.strip())


def _compute_context_fingerprint(payload: dict[str, Any]) -> str:
    canonical = json.dumps(payload, sort_keys=True, ensure_ascii=True, separators=(',', ':'))
    return hashlib.sha256(canonical.encode('utf-8')).hexdigest()[:24]


def _extract_json_object(raw_text: str) -> dict[str, Any] | None:
    cleaned = raw_text.strip()
    fence_match = re.search(r'```(?:json)?\s*([\s\S]*?)```', cleaned, re.IGNORECASE)
    if fence_match:
        cleaned = fence_match.group(1).strip()

    first_brace = cleaned.find('{')
    last_brace = cleaned.rfind('}')
    if first_brace == -1 or last_brace <= first_brace:
        return None

    candidate = cleaned[first_brace : last_brace + 1]
    try:
        parsed = json.loads(candidate)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def _normalize_workspace_route(route: str, scheme_slug: str, verdict: str) -> str | None:
    cleaned = route.strip()
    if not cleaned.startswith('/'):
        return None
    if 'http://' in cleaned.lower() or 'https://' in cleaned.lower():
        return None

    base = cleaned.split('?', 1)[0].split('#', 1)[0].rstrip('/') or '/'
    scheme_detail_route = f'/schemes/{scheme_slug}'
    allowed = {
        '/eligibility',
        '/documents',
        '/schemes',
        scheme_detail_route,
        '/journey',
        '/dashboard',
        '/assistant',
        '/settings',
    }
    if base in allowed:
        return scheme_detail_route if base == '/schemes' and verdict == 'potentially_eligible' else base
    if base.startswith('/schemes/'):
        return scheme_detail_route if base == scheme_detail_route else '/schemes'
    return None


def _compute_action_completed(
    *,
    route: str,
    linked_doc_code: str | None,
    checklist_state: dict[str, bool],
    verdict: str,
    missing_info_count: int,
    not_satisfied_count: int,
    missing_profile_fields: list[str],
    documents_completed: int,
    documents_total: int,
    mandatory_completed: int,
    mandatory_total: int,
    application_status: ApplicationStatus,
) -> bool:
    if linked_doc_code:
        return bool(checklist_state.get(linked_doc_code, False))
    base = route.split('?', 1)[0]
    if base == '/eligibility':
        return verdict == 'potentially_eligible' and missing_info_count == 0 and not_satisfied_count == 0
    if base == '/settings':
        return len(missing_profile_fields) == 0
    if base == '/documents':
        return documents_total > 0 and documents_completed == documents_total
    if base.startswith('/schemes/') or base == '/journey':
        return (
            verdict == 'potentially_eligible'
            and mandatory_completed == mandatory_total
            and application_status == 'submitted_externally'
        )
    return False


def _route_label(route: str, language: SupportedLanguage, scheme_slug: str) -> str:
    if route == f'/schemes/{scheme_slug}':
        return {
            'en': 'View Official Scheme Portal & Rules',
            'te': 'అధికారిక పథక పోర్టల్ & నిబంధనలు చూడండి',
            'hi': 'आधिकारिक योजना पोर्टल और नियम देखें',
        }[language]
    labels = _ROUTE_LABELS.get(route)
    if labels:
        return labels[language]
    return _ROUTE_LABELS['/journey'][language]


def _build_deterministic_actions(
    *,
    scheme_slug: str,
    scheme_title: str,
    language: SupportedLanguage,
    verdict: str,
    unmet_rules: list[str],
    missing_rules: list[str],
    missing_profile_fields: list[str],
    required_documents: list[PreparationDocumentCheckItem],
    checklist_state: dict[str, bool],
    application_status: ApplicationStatus,
    deadline_verified: bool,
    application_deadline: str,
) -> tuple[str, list[PreparationActionItem]]:
    mandatory_total = sum(1 for d in required_documents if d.is_mandatory)
    mandatory_completed = sum(1 for d in required_documents if d.is_mandatory and d.is_completed)
    missing_mandatory_docs = [d for d in required_documents if d.is_mandatory and not d.is_completed]
    missing_conditional_docs = [d for d in required_documents if not d.is_mandatory and not d.is_completed]
    documents_completed = sum(1 for d in required_documents if d.is_completed)
    documents_total = len(required_documents)
    scheme_detail_route = f'/schemes/{scheme_slug}'

    actions: list[PreparationActionItem] = []

    if verdict == 'not_eligible':
        unmet_preview = '; '.join(unmet_rules[:3]) or 'Mandatory scheme rules are not met.'
        if language == 'te':
            summary = f'{scheme_title} కోసం మీ ప్రొఫైల్‌లో తప్పనిసరి నిబంధనలు నెరవేరలేదు ({len(unmet_rules)} అసంతృప్తి నిబంధనలు). ఇతర అర్హతగల పథకాలను అన్వేషించండి.'
        elif language == 'hi':
            summary = f'{scheme_title} के लिए आपकी प्रोफ़ाइल में अनिवार्य शर्तें पूरी नहीं हुई हैं ({len(unmet_rules)} नियम पूरे नहीं)। अन्य उपयुक्त योजनाएँ देखें।'
        else:
            summary = (
                f'Your profile currently does not satisfy {len(unmet_rules)} mandatory condition(s) '
                f'for {scheme_title} ({unmet_preview}). Review your profile entries or explore matching alternatives.'
            )

        actions.append(
            PreparationActionItem(
                action_id='review-unmet-conditions',
                title={
                    'en': 'Verify unmet mandatory criteria against profile',
                    'te': 'నెరవేరని తప్పనిసరి నిబంధనలను ప్రొఫైల్‌తో తనిఖీ చేయండి',
                    'hi': 'प्रोफ़ाइल के साथ अधूरी अनिवार्य शर्तों की पुष्टि करें',
                }[language],
                explanation=unmet_preview,
                priority='high',
                completion_criteria='Confirm whether any profile values changed or update inaccurate fields.',
                destination_route='/eligibility',
                destination_label=_route_label('/eligibility', language, scheme_slug),
                dependencies=[],
                is_completed=False,
            )
        )
        actions.append(
            PreparationActionItem(
                action_id='explore-alternative-schemes',
                title={
                    'en': 'Explore alternative verified scholarships',
                    'te': 'ప్రత్యామ్నాయ ధృవీకరించబడిన పథకాలను అన్వేషించండి',
                    'hi': 'वैकल्पिक सत्यापित छात्रवृत्तियाँ खोजें',
                }[language],
                explanation='Compare other Central and AP schemes matched to your verified academic and family profile.',
                priority='medium',
                completion_criteria='Select a scheme marked Potentially Eligible or Additional Information Required.',
                destination_route='/schemes',
                destination_label=_route_label('/schemes', language, scheme_slug),
                dependencies=['review-unmet-conditions'],
                is_completed=False,
            )
        )
        return summary, actions

    if missing_profile_fields:
        readable_fields = ', '.join(_FIELD_LABELS.get(f, f) for f in missing_profile_fields[:4])
        actions.append(
            PreparationActionItem(
                action_id='complete-missing-profile',
                title={
                    'en': f'Supply {len(missing_profile_fields)} missing eligibility detail(s)',
                    'te': f'తప్పిపోయిన {len(missing_profile_fields)} అర్హత వివరాలను నమోదు చేయండి',
                    'hi': f'छूटे हुए {len(missing_profile_fields)} पात्रता विवरण भरें',
                }[language],
                explanation=f'Complete required declarations ({readable_fields}) so remaining rules evaluate cleanly.',
                priority='high',
                completion_criteria='All mandatory scheme rules evaluate without Missing Information status.',
                destination_route='/eligibility',
                destination_label=_route_label('/eligibility', language, scheme_slug),
                dependencies=[],
                is_completed=False,
            )
        )

    for idx, doc in enumerate(missing_mandatory_docs[:3]):
        route = '/journey' if doc.requires_manual_confirmation_only else '/documents'
        method_note = (
            'Keep private ID/bank details off external AI; confirm availability directly in this checklist.'
            if doc.requires_manual_confirmation_only
            else f'Obtain from {doc.issuing_authority or "issuing authority"} and verify readable scan in Document Scanner.'
        )
        actions.append(
            PreparationActionItem(
                action_id=f'prepare-doc-{doc.document_code.lower()}',
                title=f'Prepare mandatory {doc.document_name}',
                explanation=method_note if not doc.notes else f'{method_note} Note: {doc.notes}',
                priority='high' if (idx == 0 and not missing_profile_fields) else 'medium',
                completion_criteria=f'{doc.document_name} confirmed ready in your preparation checklist.',
                destination_route=route,
                destination_label=_route_label(route, language, scheme_slug),
                dependencies=['complete-missing-profile'] if missing_profile_fields else [],
                linked_document_code=doc.document_code,
                is_completed=bool(checklist_state.get(doc.document_code, False)),
            )
        )

    if len(missing_mandatory_docs) > 3:
        actions.append(
            PreparationActionItem(
                action_id='prepare-remaining-mandatory',
                title=f'Gather {len(missing_mandatory_docs) - 3} remaining mandatory document(s)',
                explanation=', '.join(d.document_name for d in missing_mandatory_docs[3:]),
                priority='medium',
                completion_criteria='All mandatory scheme documents checked off in the preparation checklist.',
                destination_route='/documents',
                destination_label=_route_label('/documents', language, scheme_slug),
                dependencies=[a.action_id for a in actions[-1:]],
                is_completed=False,
            )
        )

    if missing_conditional_docs:
        actions.append(
            PreparationActionItem(
                action_id='check-conditional-docs',
                title='Check optional / category-specific supporting documents',
                explanation=', '.join(d.document_name for d in missing_conditional_docs[:3]),
                priority='advisory',
                completion_criteria='Prepare conditional certificates if applicable to your hostel, disability, or category claim.',
                destination_route='/documents',
                destination_label=_route_label('/documents', language, scheme_slug),
                dependencies=[],
                is_completed=False,
            )
        )

    deadline_note = (
        f'Published deadline note: {application_deadline}. Confirm active AY portal window before final submission.'
        if deadline_verified
        else f'Official timeline status: {application_deadline}. Check the official portal circular directly for open/close dates.'
    )
    submit_deps = [a.action_id for a in actions if a.priority == 'high'][:2]
    actions.append(
        PreparationActionItem(
            action_id='verify-portal-and-submit',
            title={
                'en': 'Confirm official portal dates & complete submission',
                'te': 'అధికారిక పోర్టల్ తేదీలను నిర్ధారించి దరఖాస్తు పూర్తి చేయండి',
                'hi': 'आधिकारिक पोर्टल तिथियों की पुष्टि कर आवेदन पूरा करें',
            }[language],
            explanation=deadline_note,
            priority='high' if (not actions or all(a.is_completed for a in actions)) else 'medium',
            completion_criteria='Application submitted on official portal and status updated to Submitted.',
            destination_route=scheme_detail_route,
            destination_label=_route_label(scheme_detail_route, language, scheme_slug),
            dependencies=submit_deps,
            is_completed=_compute_action_completed(
                route=scheme_detail_route,
                linked_doc_code=None,
                checklist_state=checklist_state,
                verdict=verdict,
                missing_info_count=len(missing_rules),
                not_satisfied_count=len(unmet_rules),
                missing_profile_fields=missing_profile_fields,
                documents_completed=documents_completed,
                documents_total=documents_total,
                mandatory_completed=mandatory_completed,
                mandatory_total=mandatory_total,
                application_status=application_status,
            ),
        )
    )

    if language == 'te':
        summary = (
            f'{scheme_title} కోసం మీరు {mandatory_completed}/{mandatory_total} తప్పనిసరి పత్రాలను సిద్ధం చేశారు '
            f'మరియు {len(missing_profile_fields)} ప్రొఫైల్ వివరాలు పెండింగ్‌లో ఉన్నాయి.'
        )
    elif language == 'hi':
        summary = (
            f'{scheme_title} के लिए आपने {mandatory_completed}/{mandatory_total} अनिवार्य दस्तावेज़ तैयार किए हैं '
            f'और {len(missing_profile_fields)} प्रोफ़ाइल विवरण लंबित हैं।'
        )
    else:
        summary = (
            f'For {scheme_title}, {mandatory_completed} of {mandatory_total} mandatory documents are confirmed ready, '
            f'with {len(missing_profile_fields)} eligibility field(s) still missing.'
        )

    return summary, actions


def _validate_ai_output(
    *,
    parsed: dict[str, Any],
    scheme_slug: str,
    verdict: str,
    language: SupportedLanguage,
    verified_text_corpus: str,
    allowed_urls: set[str],
    allowed_doc_codes: set[str],
    deadline_verified: bool,
    checklist_state: dict[str, bool],
    missing_info_count: int,
    not_satisfied_count: int,
    missing_profile_fields: list[str],
    documents_completed: int,
    documents_total: int,
    mandatory_completed: int,
    mandatory_total: int,
    application_status: ApplicationStatus,
) -> tuple[PreparationPlanAiOutput | None, str | None]:
    try:
        candidate = PreparationPlanAiOutput.model_validate(parsed)
    except Exception:
        return None, 'Adaption AI response did not match the required preparation plan schema.'

    allowed_hosts = {urlparse(u).netloc.lower() for u in allowed_urls if u}
    allowed_numbers = extract_preserved_tokens([verified_text_corpus])
    corpus_currency_nums = {
        m.replace(',', '').lstrip('0') or '0'
        for m in _CURRENCY_AMOUNT_PATTERN.findall(verified_text_corpus)
    }

    combined_texts = [
        candidate.preparation_summary,
        *candidate.important_limitations,
        *[a.title for a in candidate.priority_actions],
        *[a.explanation for a in candidate.priority_actions],
        *[a.completion_criteria for a in candidate.priority_actions],
    ]
    all_joined = '\n'.join(combined_texts)

    if any(p.search(all_joined) for p in _GUARANTEE_PATTERNS):
        return None, 'Adaption AI output rejected: included prohibited guarantee/approval language.'

    if verdict == 'not_eligible' and any(p.search(all_joined) for p in _OPTIMISTIC_INELIGIBLE_PATTERNS):
        return None, 'Adaption AI output rejected: contradicted deterministic Not Eligible verdict.'

    if verdict == 'needs_more_info' and re.search(r'\ball\s+eligibility\s+(?:conditions|rules)\s+(?:are\s+)?(?:satisfied|met)\b', all_joined, re.IGNORECASE):
        return None, 'Adaption AI output rejected: overstated eligibility despite missing required fields.'

    if not deadline_verified and _DATE_DEADLINE_PATTERN.search(all_joined):
        return None, 'Adaption AI output rejected: invented an unverified official deadline date.'

    for raw_url in _URL_PATTERN.findall(all_joined):
        host = urlparse(raw_url.rstrip('.,;:)')).netloc.lower()
        if not host or (allowed_hosts and host not in allowed_hosts):
            return None, f'Adaption AI output rejected: included unverified external URL host "{host}".'

    for amt in _CURRENCY_AMOUNT_PATTERN.findall(all_joined):
        norm_amt = amt.replace(',', '').lstrip('0') or '0'
        if norm_amt not in corpus_currency_nums and f'Rs. {amt}' not in allowed_numbers and f'INR {amt}' not in allowed_numbers:
            return None, f'Adaption AI output rejected: introduced unverified currency amount ({amt}).'

    normalized_actions: list[PreparationActionItem] = []
    seen_ids: set[str] = set()
    for idx, action in enumerate(candidate.priority_actions):
        norm_route = _normalize_workspace_route(action.destination_route, scheme_slug, verdict)
        if not norm_route:
            return None, f'Adaption AI output rejected: unsupported destination route "{action.destination_route}".'

        doc_code = action.linked_document_code if action.linked_document_code in allowed_doc_codes else None
        action_id = re.sub(r'[^a-z0-9_-]+', '-', action.action_id.lower()).strip('-') or f'step-{idx + 1}'
        if action_id in seen_ids:
            action_id = f'{action_id}-{idx + 1}'
        seen_ids.add(action_id)

        dest_label = action.destination_label.strip()
        if len(dest_label) < 2 or 'http' in dest_label.lower():
            dest_label = _route_label(norm_route, language, scheme_slug)

        is_done = _compute_action_completed(
            route=norm_route,
            linked_doc_code=doc_code,
            checklist_state=checklist_state,
            verdict=verdict,
            missing_info_count=missing_info_count,
            not_satisfied_count=not_satisfied_count,
            missing_profile_fields=missing_profile_fields,
            documents_completed=documents_completed,
            documents_total=documents_total,
            mandatory_completed=mandatory_completed,
            mandatory_total=mandatory_total,
            application_status=application_status,
        )

        normalized_actions.append(
            PreparationActionItem(
                action_id=action_id,
                title=strip_pii(sanitize_untrusted_text(action.title, max_length=160)),
                explanation=strip_pii(sanitize_untrusted_text(action.explanation, max_length=600)),
                priority=action.priority,
                completion_criteria=strip_pii(sanitize_untrusted_text(action.completion_criteria, max_length=280)),
                destination_route=norm_route,
                destination_label=strip_pii(sanitize_untrusted_text(dest_label, max_length=80)),
                dependencies=[
                    re.sub(r'[^a-z0-9_-]+', '-', dep.lower()).strip('-')
                    for dep in action.dependencies[:4]
                    if dep.strip()
                ],
                linked_document_code=doc_code,
                is_completed=is_done,
            )
        )

    cleaned_limits = [
        strip_pii(sanitize_untrusted_text(item, max_length=240))
        for item in candidate.important_limitations
        if item.strip()
    ]
    for base_limit in PREPARATION_LIMITATIONS[language]:
        if base_limit not in cleaned_limits and len(cleaned_limits) < 6:
            cleaned_limits.append(base_limit)

    return (
        PreparationPlanAiOutput(
            preparation_summary=strip_pii(sanitize_untrusted_text(candidate.preparation_summary, max_length=900)),
            priority_actions=normalized_actions,
            important_limitations=cleaned_limits,
        ),
        None,
    )


async def generate_preparation_plan(
    *,
    settings: Settings,
    request: PreparationPlanRequest,
    scheme: dict[str, Any],
    rules: list[dict[str, Any]],
    required_doc_rows: list[dict[str, Any]],
    sources_by_id: dict[str, dict[str, Any]],
    profile_row: dict[str, Any] | None,
    saved_slugs: set[str],
    progress_row: dict[str, Any] | None,
) -> PreparationPlanResponse:
    slug = str(scheme.get('slug') or request.scheme_slug).strip()
    scheme_id = str(scheme.get('id') or '')

    effective_profile, _profile_source = merge_citizen_profile_inputs(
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
        saved_slugs=saved_slugs,
        progress_by_slug={slug: progress_row} if progress_row else {},
    )

    stored_checklist: dict[str, bool] = {}
    if progress_row and isinstance(progress_row.get('checklist_state'), dict):
        for k, v in progress_row['checklist_state'].items():
            if isinstance(k, str):
                stored_checklist[k] = bool(v)

    # Apply explicit manual confirmations passed in the current client payload on top of stored state
    for code in request.manual_confirmations:
        if code.strip():
            stored_checklist[code.strip()] = True

    doc_items: list[PreparationDocumentCheckItem] = []
    allowed_doc_codes: set[str] = set()
    for doc_row in sorted(required_doc_rows, key=lambda r: int(r.get('sort_order') or 0)):
        code = str(doc_row.get('document_code') or doc_row.get('id') or 'DOC')
        allowed_doc_codes.add(code)
        _, is_manual_only = _infer_requirements(doc_row)
        doc_items.append(
            PreparationDocumentCheckItem(
                document_code=code,
                document_name=str(doc_row.get('document_name') or code),
                issuing_authority=doc_row.get('issuing_authority'),
                notes=str(doc_row.get('notes') or ''),
                is_mandatory=bool(doc_row.get('is_mandatory', True)),
                requires_manual_confirmation_only=is_manual_only,
                is_completed=bool(stored_checklist.get(code, False)),
            )
        )

    normalized_checklist = {d.document_code: d.is_completed for d in doc_items}
    documents_total = len(doc_items)
    documents_completed = sum(1 for d in doc_items if d.is_completed)
    mandatory_total = sum(1 for d in doc_items if d.is_mandatory)
    mandatory_completed = sum(1 for d in doc_items if d.is_mandatory and d.is_completed)
    readiness_percentage = (
        round((mandatory_completed / mandatory_total) * 100)
        if mandatory_total > 0
        else (round((documents_completed / documents_total) * 100) if documents_total > 0 else 0)
    )

    source_row = sources_by_id.get(str(scheme.get('source_id') or ''))
    official_sources = [OfficialSourceOut(**source_row)] if source_row else []

    raw_urls = [
        str(scheme.get('official_page_url') or '').strip(),
        *[str(src.portal_url or '').strip() for src in official_sources],
    ]
    application_links: list[str] = []
    for url in raw_urls:
        if url and url not in application_links:
            application_links.append(url)

    official_page_url = str(scheme.get('official_page_url') or (application_links[0] if application_links else ''))
    application_deadline = str(scheme.get('application_deadline') or 'Unknown — verify on official portal')
    deadline_verified = _is_deadline_verified(application_deadline)
    app_status: ApplicationStatus = match.preparation.status
    verdict = match.verdict
    matched_rules = list(match.satisfied_rule_labels)
    unmet_rules = list(match.unmet_rule_labels)
    missing_rules = list(match.missing_rule_labels)
    missing_fields = list(match.missing_rule_keys)
    region_display = str(match.state_or_ut or match.region_label or 'All India / Central')

    fingerprint = _compute_context_fingerprint(
        {
            'scheme_slug': slug,
            'language': request.language,
            'verdict': verdict,
            'satisfied_count': match.satisfied_count,
            'not_satisfied_count': match.not_satisfied_count,
            'missing_info_count': match.missing_info_count,
            'unmet_rules': sorted(unmet_rules),
            'missing_rules': sorted(missing_rules),
            'missing_profile_fields': sorted(missing_fields),
            'application_status': app_status,
            'checklist': sorted(normalized_checklist.items()),
            'readiness_percentage': readiness_percentage,
        }
    )
    material_change_detected = bool(
        request.previous_fingerprint and request.previous_fingerprint != fingerprint
    )

    det_summary, det_actions = _build_deterministic_actions(
        scheme_slug=slug,
        scheme_title=match.title,
        language=request.language,
        verdict=verdict,
        unmet_rules=unmet_rules,
        missing_rules=missing_rules,
        missing_profile_fields=missing_fields,
        required_documents=doc_items,
        checklist_state=normalized_checklist,
        application_status=app_status,
        deadline_verified=deadline_verified,
        application_deadline=application_deadline,
    )

    verified_corpus = '\n'.join(
        [
            match.title,
            str(scheme.get('summary') or ''),
            str(scheme.get('benefits_summary') or ''),
            application_deadline,
            official_page_url,
            *[str(r.get('description') or '') for r in rules],
            *[str(r.get('rule_value') or '') for r in rules],
            *[f'{d.document_name} {d.notes}' for d in doc_items],
        ]
    )

    provider_used: PreparationProvider = 'deterministic-fallback'
    model_used: str | None = None
    ai_status: PreparationAiStatus = 'deterministic_refresh'
    provider_notice: str | None = None
    final_summary = det_summary
    final_actions = det_actions
    final_limits = list(PREPARATION_LIMITATIONS[request.language])

    if request.mode == 'generate':
        if not settings.is_adaption_configured:
            ai_status = 'credential_required'
            provider_notice = (
                'Adaption AI credentials are not configured on the server; showing deterministic checklist.'
            )
        else:
            lang_name = {'en': 'English', 'te': 'Telugu', 'hi': 'Hindi'}[request.language]
            allowed_routes = [
                '/eligibility',
                '/documents',
                '/schemes',
                f'/schemes/{slug}',
                '/journey',
                '/dashboard',
                '/assistant',
                '/settings',
            ]
            # Strictly anonymized context: NO user_id, name, email, district, phone, Aadhaar, or notes.
            anonymized_context = {
                'response_language': lang_name,
                'scheme': {
                    'slug': slug,
                    'title': strip_pii(match.title),
                    'category': match.category,
                    'ministry_name': match.ministry_name,
                    'state_or_ut': region_display,
                    'benefits_summary': strip_pii(match.benefits_summary or 'Not specified'),
                    'official_page_url': official_page_url,
                    'application_deadline': application_deadline,
                    'deadline_verified': deadline_verified,
                    'official_sources': [
                        {'name': s.name, 'portal_url': s.portal_url} for s in official_sources
                    ],
                },
                'deterministic_eligibility': {
                    'verdict': verdict,
                    'satisfied_count': match.satisfied_count,
                    'not_satisfied_count': match.not_satisfied_count,
                    'missing_info_count': match.missing_info_count,
                    'matched_rules': [strip_pii(sanitize_untrusted_text(r, max_length=140)) for r in matched_rules],
                    'unmet_rules': [strip_pii(sanitize_untrusted_text(r, max_length=140)) for r in unmet_rules],
                    'missing_rules': [strip_pii(sanitize_untrusted_text(r, max_length=140)) for r in missing_rules],
                    'missing_profile_fields': [
                        _FIELD_LABELS.get(f, f) for f in missing_fields
                    ],
                },
                'preparation_progress': {
                    'application_status': app_status,
                    'readiness_percentage': readiness_percentage,
                    'documents_completed': documents_completed,
                    'documents_total': documents_total,
                    'mandatory_completed': mandatory_completed,
                    'mandatory_total': mandatory_total,
                    'documents': [
                        {
                            'document_code': d.document_code,
                            'document_name': strip_pii(d.document_name),
                            'issuing_authority': strip_pii(d.issuing_authority or ''),
                            'notes': strip_pii(sanitize_untrusted_text(d.notes, max_length=180)),
                            'is_mandatory': d.is_mandatory,
                            'requires_manual_confirmation_only': d.requires_manual_confirmation_only,
                            'is_completed': d.is_completed,
                        }
                        for d in doc_items
                    ],
                },
                'allowed_workspace_routes': allowed_routes,
                'allowed_document_codes': sorted(allowed_doc_codes),
            }

            if detect_prompt_injection(json.dumps(anonymized_context)):
                ai_status = 'validation_rejected'
                provider_notice = 'Context flagged by safety guard; showing verified deterministic preparation steps.'
            else:
                instructions = (
                    'You are the JANASATHI AI Personalized Preparation Agent. '
                    'Produce ONLY valid JSON matching this exact schema (no markdown commentary outside JSON):\n'
                    '{\n'
                    '  "preparation_summary": "concise evidence-grounded summary (<900 chars)",\n'
                    '  "priority_actions": [\n'
                    '    {\n'
                    '      "action_id": "kebab-case-id",\n'
                    '      "title": "concrete action step",\n'
                    '      "explanation": "specific actionable instruction grounded in supplied context",\n'
                    '      "priority": "high" | "medium" | "advisory",\n'
                    '      "completion_criteria": "clear condition defining completion",\n'
                    '      "destination_route": one of allowed_workspace_routes,\n'
                    '      "destination_label": "short action button label",\n'
                    '      "dependencies": ["prior-action-id"],\n'
                    '      "linked_document_code": exact document_code from allowed_document_codes or null,\n'
                    '      "is_completed": false\n'
                    '    }\n'
                    '  ],\n'
                    '  "important_limitations": ["clear advisory disclaimer string"]\n'
                    '}\n'
                    f'Write human-readable prose in {lang_name}. Keep JSON keys in English.\n'
                    'CRITICAL RULES:\n'
                    '1. NEVER invent deadlines, benefit amounts, or external URLs not in the context.\n'
                    '2. NEVER promise approval or override eligibility verdict (if not_eligible, do NOT advise submitting an ineligible application; recommend verifying unmet rules or exploring /schemes).\n'
                    '3. NEVER represent prep order/days as an official government deadline.\n'
                    '4. For sensitive ID/bank/declaration docs with requires_manual_confirmation_only=true, route to /journey and advise keeping private numbers off external AI.\n'
                    '5. Produce 3 to 6 practical, non-motivational, dependency-ordered priority_actions.'
                )
                outcome = await call_adaption_responses(
                    settings=settings,
                    instructions=instructions,
                    input_payload=json.dumps(anonymized_context, ensure_ascii=False),
                    max_output_tokens=1500,
                )
                if not outcome.ok or not outcome.text:
                    if outcome.error_code == 'timeout':
                        ai_status = 'timeout'
                    elif outcome.error_code == 'quota_exceeded':
                        ai_status = 'quota_exceeded'
                    elif outcome.error_code == 'missing_key':
                        ai_status = 'credential_required'
                    else:
                        ai_status = 'provider_error'
                    provider_notice = (
                        outcome.error_message
                        or 'Adaption AI could not generate a plan right now; displaying deterministic preparation checklist.'
                    )
                else:
                    parsed = _extract_json_object(outcome.text)
                    if parsed is None:
                        ai_status = 'invalid_response'
                        provider_notice = (
                            'Adaption AI returned an invalid non-JSON response; displaying deterministic checklist.'
                        )
                    else:
                        validated, rejection_reason = _validate_ai_output(
                            parsed=parsed,
                            scheme_slug=slug,
                            verdict=verdict,
                            language=request.language,
                            verified_text_corpus=verified_corpus,
                            allowed_urls=set(application_links),
                            allowed_doc_codes=allowed_doc_codes,
                            deadline_verified=deadline_verified,
                            checklist_state=normalized_checklist,
                            missing_info_count=match.missing_info_count,
                            not_satisfied_count=match.not_satisfied_count,
                            missing_profile_fields=missing_fields,
                            documents_completed=documents_completed,
                            documents_total=documents_total,
                            mandatory_completed=mandatory_completed,
                            mandatory_total=mandatory_total,
                            application_status=app_status,
                        )
                        if validated is None:
                            ai_status = 'validation_rejected'
                            provider_notice = rejection_reason
                        else:
                            provider_used = 'adaption'
                            model_used = outcome.model or settings.adaption_model
                            ai_status = 'active'
                            provider_notice = None
                            final_summary = validated.preparation_summary
                            final_actions = validated.priority_actions
                            final_limits = validated.important_limitations

    # Order high -> medium -> advisory while keeping unfinished actions ahead of finished ones
    priority_rank = {'high': 0, 'medium': 1, 'advisory': 2}
    incomplete_actions = [a for a in final_actions if not a.is_completed]
    next_action = (
        sorted(incomplete_actions, key=lambda a: priority_rank.get(a.priority, 9))[0]
        if incomplete_actions
        else (final_actions[0] if final_actions else None)
    )

    attestation_token = (
        sign_adaption_plan(
            settings=settings,
            scheme_slug=slug,
            model_used=model_used,
            context_fingerprint=fingerprint,
            preparation_summary=final_summary,
            priority_actions=final_actions,
        )
        if provider_used == 'adaption'
        else None
    )

    return PreparationPlanResponse(
        disclaimer=ELIGIBILITY_DISCLAIMER,
        scheme_slug=slug,
        scheme_title=match.title,
        category=match.category,
        ministry_name=match.ministry_name,
        state_or_ut=region_display,
        benefits_summary=match.benefits_summary,
        eligibility_verdict=verdict,
        eligibility_verdict_label=_VERDICT_LABELS[verdict][request.language],
        satisfied_count=match.satisfied_count,
        not_satisfied_count=match.not_satisfied_count,
        missing_info_count=match.missing_info_count,
        matched_rules=matched_rules,
        unmet_rules=unmet_rules,
        missing_rules=missing_rules,
        missing_profile_fields=missing_fields,
        application_status=app_status,
        documents_total=documents_total,
        documents_completed=documents_completed,
        mandatory_documents_total=mandatory_total,
        mandatory_documents_completed=mandatory_completed,
        readiness_percentage=readiness_percentage,
        required_documents=doc_items,
        checklist_state=normalized_checklist,
        preparation_summary=final_summary,
        high_priority_next_action=next_action,
        priority_actions=final_actions,
        official_sources=official_sources,
        application_links=application_links,
        official_page_url=official_page_url,
        application_deadline=application_deadline,
        deadline_verified=deadline_verified,
        important_limitations=final_limits,
        provider_used=provider_used,
        model_used=model_used,
        ai_status=ai_status,
        provider_notice=provider_notice,
        grounded_in_verified_data=True,
        context_fingerprint=fingerprint,
        material_change_detected=material_change_detected,
        attestation_token=attestation_token,
        generated_at=datetime.now(timezone.utc).isoformat(),
    )
