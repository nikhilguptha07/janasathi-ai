import json
from typing import Any
from app.core.config import Settings
from app.schemas.models import (
    DocumentCategory,
    ExtractedDocumentResult,
    ReadinessDocumentItem,
    SchemeReadinessResult,
    SupportedLanguage,
)
from app.services.ai_providers import call_adaption_responses

READINESS_DISCLAIMER = (
    'Application Readiness Notice: Tracks non-sensitive document checklist completeness only. '
    'Document readiness does NOT establish scheme eligibility, verify document authenticity, '
    'or guarantee government approval.'
)

# Maps Supabase required_documents document_code to required uploaded document categories.
# Sensitive identity/bank codes default to manual confirmation so citizens never upload raw IDs.
_DOC_CODE_REQUIREMENTS: dict[str, tuple[tuple[DocumentCategory, ...], bool]] = {
    'INCOME_CERT': (('income_certificate',), False),
    'CASTE_CERT': (('caste_certificate',), False),
    'SC_CASTE_CERT': (('caste_certificate',), False),
    'INCOME_CASTE': (('income_certificate', 'caste_certificate'), False),
    'INCOME_DOMICILE': (('income_certificate', 'residence_certificate'), False),
    'AADHAAR_DOMICILE': (('residence_certificate',), False),
    'RICE_CARD': (('residence_certificate',), True),
    'CLASS12_MARKS': (('academic_marksheet',), False),
    'QUALIFYING_MARKS': (('academic_marksheet',), False),
    'SCHOOL_MARKS': (('academic_marksheet',), False),
    'DEGREE_MARKS': (('academic_marksheet',), False),
    'RENEWAL_RECORDS': (('academic_marksheet',), False),
    'BONAFIDE_HOSTEL': (('bonafide_certificate',), False),
    'MARKS_BONAFIDE': (('academic_marksheet', 'bonafide_certificate'), False),
    'MARKS_ADMISSION': (('academic_marksheet', 'admission_letter'), False),
    'MARKS_FEE': (('academic_marksheet', 'fee_receipt'), False),
    'ADMISSION_FEE': (('admission_letter', 'fee_receipt'), False),
    'DISABILITY_CERT': (('disability_certificate',), False),
    'UDID_DISABILITY_CERT': (('disability_certificate',), False),
    'BANK_ADMISSION': (('admission_letter',), False),
    'QHEI_ADMISSION_FEE': (('admission_letter', 'fee_receipt'), False),
    'GATE_CEED_GPAT_SCORECARD': (('academic_marksheet',), False),
    'INSPIRE_RANK_ENDORSEMENT': (('academic_marksheet', 'bonafide_certificate'), False),
    'ST_CASTE_CERT': (('caste_certificate',), False),
    'PHD_ENROLLMENT_DEGREE': (('bonafide_certificate', 'academic_marksheet'), False),
    'OVERSEAS_OFFER_PROFICIENCY': (('admission_letter', 'academic_marksheet'), False),
    'RICE_CARD_SCHOOL_BONAFIDE': (('bonafide_certificate',), True),
    'BANK_CAT': (('caste_certificate',), True),
    # Sensitive personal IDs / bank passbooks / legal affidavits: confirm possession manually without uploading
    'AADHAAR': ((), True),
    'NSP_OTR_AADHAAR': ((), True),
    'BANK_PASSBOOK': ((), True),
    'AADHAAR_BANK': ((), True),
    'BANK_PHOTO': ((), True),
    'TC_DECL': ((), True),
    'PARENTS_DECL': ((), True),
    'SWANATH_STATUS_PROOF': ((), True),
    'SINGLE_GIRL_AFFIDAVIT': ((), True),
}

_LANGUAGE_LABELS: dict[SupportedLanguage, str] = {
    'en': 'English',
    'te': 'Telugu (తెలుగు)',
    'hi': 'Hindi (हिन्दी)',
}

_LOCALIZED_READINESS_STEPS: dict[SupportedLanguage, dict[str, str]] = {
    'en': {
        'missing': 'Collect missing mandatory documents: {items}.',
        'unreadable': 'Replace or manually inspect {count} unreadable/low-confidence document(s) before applying.',
        'validity': 'Review potential validity or academic-year issues noted above.',
        'manual': 'Keep original Aadhaar, bank passbook, and signed declarations ready privately without uploading them to AI tools.',
        'all_ready': 'Mandatory non-sensitive documents are accounted for. Verify official portal dates at {url}.',
    },
    'te': {
        'missing': 'తప్పనిసరిగా కావలసిన పత్రాలను సిద్ధం చేయండి: {items}.',
        'unreadable': 'దరఖాస్తు చేసే ముందు చదవలేని/సమీక్ష అవసరమైన {count} పత్రాలను మళ్ళీ తనిఖీ చేయండి.',
        'validity': 'పైన సూచించిన చెల్లుబాటు లేదా విద్యా సంవత్సరం హెచ్చరికలను సరిచూసుకోండి.',
        'manual': 'ఆధార్ మరియు బ్యాంక్ పాస్‌బుక్ వంటి వ్యక్తిగత పత్రాలను AI లో అప్‌లోడ్ చేయకుండా సురక్షితంగా దగ్గర ఉంచుకోండి.',
        'all_ready': 'తప్పనిసరి పత్రాలన్నీ సిద్ధంగా ఉన్నాయి. అధికారిక పోర్టల్ {url} లో తేదీలను నిర్ధారించండి.',
    },
    'hi': {
        'missing': 'अनिवार्य अनुपलब्ध दस्तावेज़ तैयार करें: {items}.',
        'unreadable': 'आवेदन से पहले {count} अपठनीय/समीक्षा-आवश्यक दस्तावेज़ों को पुनः जाँचें।',
        'validity': 'ऊपर दिखाई गई वैधता या शैक्षणिक वर्ष संबंधी चेतावनियों की पुष्टि करें।',
        'manual': 'आधार और बैंक पासबुक जैसे संवेदनशील दस्तावेज़ AI पर अपलोड न करें—उन्हें सुरक्षित पास रखें।',
        'all_ready': 'सभी अनिवार्य दस्तावेज़ तैयार हैं। आधिकारिक पोर्टल {url} पर अंतिम तिथि की पुष्टि करें।',
    },
}


def _infer_requirements(doc_row: dict[str, Any]) -> tuple[tuple[DocumentCategory, ...], bool]:
    code = str(doc_row.get('document_code') or '').strip().upper()
    if code in _DOC_CODE_REQUIREMENTS:
        return _DOC_CODE_REQUIREMENTS[code]

    name = str(doc_row.get('document_name') or '').lower()
    inferred: list[DocumentCategory] = []
    if 'income' in name:
        inferred.append('income_certificate')
    if 'caste' in name or 'community' in name:
        inferred.append('caste_certificate')
    if 'bonafide' in name or 'study' in name:
        inferred.append('bonafide_certificate')
    if 'domicile' in name or 'residence' in name or 'ration' in name or 'rice card' in name:
        inferred.append('residence_certificate')
    if 'marksheet' in name or 'marks' in name or 'degree' in name:
        inferred.append('academic_marksheet')
    if 'disability' in name:
        inferred.append('disability_certificate')
    if 'admission' in name or 'allotment' in name:
        inferred.append('admission_letter')
    if 'fee' in name:
        inferred.append('fee_receipt')
    manual_only = not inferred and ('aadhaar' in name or 'bank' in name or 'declaration' in name)
    return tuple(inferred), manual_only


async def compute_scheme_readiness(
    *,
    settings: Settings,
    scheme: dict[str, Any],
    required_docs: list[dict[str, Any]],
    analyzed_documents: list[ExtractedDocumentResult],
    manual_confirmations: list[str],
    language: SupportedLanguage,
    include_adaption_plan: bool,
) -> SchemeReadinessResult:
    confirmed_set = {c.strip() for c in manual_confirmations if c.strip()}
    usable_docs = [
        d
        for d in analyzed_documents
        if d.document_type != 'unreadable' and d.confidence != 'unreadable' and not d.sensitive_document_warning
    ]
    unreadable_docs = [
        d
        for d in analyzed_documents
        if d.document_type == 'unreadable' or d.confidence == 'unreadable' or bool(d.sensitive_document_warning)
    ]

    docs_by_type: dict[DocumentCategory, list[ExtractedDocumentResult]] = {}
    for d in usable_docs:
        docs_by_type.setdefault(d.document_type, []).append(d)

    present_items: list[ReadinessDocumentItem] = []
    missing_mandatory_items: list[ReadinessDocumentItem] = []
    conditional_items: list[ReadinessDocumentItem] = []
    validity_issues: list[str] = []
    checklist_state: dict[str, bool] = {}

    for doc in analyzed_documents:
        if doc.validity_warning:
            validity_issues.append(f'{doc.file_name}: {doc.validity_warning}')

    sorted_reqs = sorted(required_docs, key=lambda r: int(r.get('sort_order', 0)))
    mandatory_total = 0
    mandatory_satisfied = 0
    conditional_total = 0
    conditional_satisfied = 0

    for req in sorted_reqs:
        req_code = str(req.get('document_code') or req.get('id') or '')
        req_name = str(req.get('document_name') or '')
        is_mandatory = bool(req.get('is_mandatory', True))
        needed_types, manual_only = _infer_requirements(req)

        matched_files: list[str] = []
        matched_validity: list[str] = []
        satisfied = False

        if req_code in confirmed_set:
            satisfied = True
        elif needed_types:
            partial_matches: list[str] = []
            missing_subtypes: list[str] = []
            for needed in needed_types:
                hits = docs_by_type.get(needed, [])
                if hits:
                    partial_matches.extend(h.file_name for h in hits)
                    for h in hits:
                        if h.validity_warning:
                            matched_validity.append(h.validity_warning)
                else:
                    missing_subtypes.append(needed.replace('_', ' '))
            matched_files = sorted(set(partial_matches))
            if not missing_subtypes:
                satisfied = True
            elif manual_only and req_code in confirmed_set:
                satisfied = True

        checklist_state[req_code] = satisfied

        status_value: Any
        if satisfied and req_code in confirmed_set and not matched_files:
            status_value = 'manual_confirmed'
        elif satisfied:
            status_value = 'present'
        elif is_mandatory:
            status_value = 'missing_mandatory'
        else:
            status_value = 'conditional_pending'

        item = ReadinessDocumentItem(
            document_code=req_code,
            document_name=req_name,
            issuing_authority=req.get('issuing_authority'),
            notes=str(req.get('notes') or ''),
            is_mandatory=is_mandatory,
            requires_manual_confirmation_only=manual_only,
            status=status_value,
            matched_files=matched_files,
            validity_issue='; '.join(sorted(set(matched_validity))) if matched_validity else None,
        )

        if is_mandatory:
            mandatory_total += 1
            if satisfied:
                mandatory_satisfied += 1
                present_items.append(item)
            else:
                missing_mandatory_items.append(item)
        else:
            conditional_total += 1
            if satisfied:
                conditional_satisfied += 1
                present_items.append(item)
            else:
                conditional_items.append(item)

    readiness_pct = round((mandatory_satisfied / mandatory_total) * 100) if mandatory_total > 0 else 100
    readiness_pct = max(0, min(100, readiness_pct))

    # Deterministic action plan (works cleanly even when external Adaption AI is unavailable)
    tpl = _LOCALIZED_READINESS_STEPS[language]
    steps: list[str] = []
    if missing_mandatory_items:
        missing_names = ', '.join(m.document_name for m in missing_mandatory_items[:4])
        steps.append(tpl['missing'].format(items=missing_names))
    if unreadable_docs:
        steps.append(tpl['unreadable'].format(count=len(unreadable_docs)))
    if validity_issues:
        steps.append(tpl['validity'])
    if any(m.requires_manual_confirmation_only for m in missing_mandatory_items):
        steps.append(tpl['manual'])
    if not missing_mandatory_items and not unreadable_docs:
        steps.append(tpl['all_ready'].format(url=scheme.get('official_page_url') or 'official portal'))

    # Optional Adaption AI Personalized Preparation Plan (NEVER receives raw documents or PII)
    adaption_plan: str | None = None
    adaption_status: Any = 'not_requested'
    if include_adaption_plan:
        if not settings.is_adaption_configured:
            adaption_status = 'credential_required'
        else:
            non_sensitive_summary = {
                'scheme_title': scheme.get('title'),
                'application_deadline': scheme.get('application_deadline'),
                'official_page_url': scheme.get('official_page_url'),
                'readiness_percentage': readiness_pct,
                'mandatory_satisfied': mandatory_satisfied,
                'mandatory_total': mandatory_total,
                'present_documents': [p.document_name for p in present_items],
                'missing_mandatory_documents': [
                    {
                        'name': m.document_name,
                        'authority': m.issuing_authority,
                        'manual_private_only': m.requires_manual_confirmation_only,
                    }
                    for m in missing_mandatory_items
                ],
                'conditional_documents': [c.document_name for c in conditional_items],
                'unreadable_count': len(unreadable_docs),
                'validity_issues': validity_issues,
            }
            instructions = (
                f'Respond cleanly in {_LANGUAGE_LABELS[language]}. Generate a practical, empathetic 4-to-5 bullet '
                'scholarship document preparation plan using ONLY the anonymized readiness JSON below.\n'
                'STRICT RULES:\n'
                '1. Never invent deadlines, rules, or approval guarantees.\n'
                '2. Remind the citizen not to share raw Aadhaar/PAN/bank account numbers externally.\n'
                '3. Preserve the exact official portal URL and deadline verbatim.\n'
                '4. Explicitly distinguish document readiness from scheme eligibility.'
            )
            outcome = await call_adaption_responses(
                settings=settings,
                instructions=instructions,
                input_payload=json.dumps(non_sensitive_summary, ensure_ascii=False),
                max_output_tokens=1500,
            )
            if outcome.ok:
                adaption_status = 'active'
                adaption_plan = outcome.text
            else:
                adaption_status = 'provider_error'

    return SchemeReadinessResult(
        scheme_id=str(scheme['id']),
        scheme_slug=str(scheme['slug']),
        scheme_title=str(scheme['title']),
        official_page_url=str(scheme.get('official_page_url') or ''),
        application_deadline=str(scheme.get('application_deadline') or 'Unknown'),
        readiness_percentage=readiness_pct,
        mandatory_total=mandatory_total,
        mandatory_satisfied=mandatory_satisfied,
        conditional_total=conditional_total,
        conditional_satisfied=conditional_satisfied,
        present_documents=present_items,
        missing_mandatory_documents=missing_mandatory_items,
        conditional_documents=conditional_items,
        unreadable_documents=unreadable_docs,
        validity_issues=sorted(set(validity_issues)),
        checklist_state=checklist_state,
        personalized_next_steps=steps,
        adaption_plan=adaption_plan,
        adaption_status=adaption_status,
    )
