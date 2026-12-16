from __future__ import annotations

from pathlib import Path
import re
from typing import Iterable

from fpdf import FPDF

from app.schemas.models import SupportedLanguage
from app.services.report_service import (
    ComparisonReportBundle,
    ScholarshipReportBundle,
)

# Locked Project Monolith 60:30:10 Brand Tokens + Derived Print-Safe Tones
PORCELAIN = (248, 250, 252)       # #F8FAFC
MIDNIGHT_NAVY = (11, 21, 40)      # #0B1528
RICH_EMERALD = (4, 120, 87)       # #047857
EMERALD_SOFT = (236, 253, 245)    # Light Emerald surface
SLATE_MIST = (241, 245, 249)      # Secondary table striping
BORDER_SUBTLE = (203, 213, 225)   # Crisp hairline dividers
TEXT_SECONDARY = (71, 85, 105)    # Muted caption text
CRIMSON_ALERT = (153, 27, 27)     # Accessible high-contrast red
CRIMSON_SOFT = (254, 242, 242)
AMBER_WARN = (146, 64, 14)        # Accessible high-contrast amber
AMBER_SOFT = (255, 251, 235)
WHITE = (255, 255, 255)

_FONTS_DIR = Path(__file__).resolve().parent.parent / 'assets' / 'fonts'

_LABELS: dict[SupportedLanguage, dict[str, str]] = {
    'en': {
        'brand_tagline': 'FROM COMPLEXITY TO CLARITY',
        'readiness_doc_type': 'PERSONALIZED SCHOLARSHIP READINESS REPORT',
        'compare_doc_type': 'SCHOLARSHIP COMPARISON DOSSIER',
        'generated_label': 'Generated',
        'citizen_label': 'Prepared For',
        'citizen_omitted': 'Omitted (Citizen Privacy Default)',
        'footer_notice': 'JANASATHI AI · Independent Guidance Platform (Not an Official Portal Approval)',
        'page_label': 'Page',
        'of_label': 'of',
        'exec_summary': '01 · Executive Summary',
        'verdict_head': 'DETERMINISTIC ELIGIBILITY',
        'readiness_head': 'DOCUMENT READINESS',
        'stage_head': 'PREPARATION & ROADMAP SOURCE',
        'scheme_overview': '02 · Verified Scholarship Overview',
        'eligibility_section': '03 · Explainable Eligibility Assessment',
        'docs_section': '04 · Document Readiness & Checklist',
        'roadmap_section': '05 · Personalized Preparation Roadmap',
        'sources_section': '06 · Official Sources & Governance Boundaries',
        'field_col': 'Attribute',
        'value_col': 'Verified Official Record',
        'benefits': 'Verified Financial Benefits',
        'department': 'Government Department / Ministry',
        'region': 'Applicable Region',
        'academics': 'Academic & Entry Criteria',
        'income': 'Income & Asset Ceiling',
        'deadline': 'Application Deadline',
        'portal_link': 'Official Application Portal',
        'rule_status': 'Status',
        'rule_name': 'Criterion & Group',
        'rule_exp': 'Deterministic Evaluation',
        'status_satisfied': 'Satisfied',
        'status_unmet': 'Unmet',
        'status_missing': 'Info Required',
        'doc_status': 'Status',
        'doc_name': 'Document & Issuing Authority',
        'doc_notes': 'Notes & Handling',
        'doc_confirmed': 'Confirmed',
        'doc_missing_req': 'Missing Mandatory',
        'doc_conditional': 'Conditional',
        'doc_private': 'Private manual verification only (never sent to external AI).',
        'formula_prefix': 'Formula:',
        'formula_text': '(Confirmed Mandatory Docs / Total Mandatory Docs) x 100. Does not certify government authenticity.',
        'privacy_note': 'Privacy Guarantee: Raw uploads, Aadhaar/ID numbers, passwords, tokens, and bank details are excluded.',
        'high_next': 'HIGH-PRIORITY NEXT ACTION',
        'stale_warn': 'STALE AI ROADMAP NOTICE:',
        'task_step': 'Step',
        'task_priority': 'Priority',
        'task_detail': 'Action & Completion Criteria',
        'task_status': 'Progress',
        'completed': 'Completed',
        'pending': 'Pending',
        'unverified_deadline': 'Unconfirmed portal date — verify circular directly on official portal.',
        'compare_title': 'Side-by-Side Verified Scholarship Comparison',
        'compare_subtitle': 'Neutral deterministic evaluation up to 3 scholarships. JANASATHI AI never fabricates rankings or recommends ineligible awards.',
        'compare_diff_title': 'Deterministic Comparison Differences',
        'compare_shared_docs': 'Mandatory Documents Shared Across All Compared Schemes',
        'dim_col': 'Dimension',
        'dim_verdict': 'Personal Eligibility Classification',
        'dim_benefits': 'Verified Financial Benefits',
        'dim_dept': 'Ministry / Department',
        'dim_region': 'Applicable Region',
        'dim_academics': 'Academic Requirements',
        'dim_income': 'Income & Asset Conditions',
        'dim_docs': 'Mandatory Document Differences',
        'dim_readiness': 'Current Document Readiness',
        'dim_deadline': 'Verified Application Deadline',
        'dim_portal': 'Official Application Portal',
    },
    'te': {
        'brand_tagline': 'సంక్లిష్టత నుండి స్పష్టత వైపు',
        'readiness_doc_type': 'వ్యక్తిగత స్కాలర్‌షిప్ సన్నద్ధత నివేదిక',
        'compare_doc_type': 'స్కాలర్‌షిప్ పోలిక నివేదిక',
        'generated_label': 'రూపొందించిన తేదీ',
        'citizen_label': 'సిటిజన్ పేరు',
        'citizen_omitted': 'దాచబడింది (గోప్యత రక్షణ)',
        'footer_notice': 'JANASATHI AI · స్వతంత్ర పౌర మార్గదర్శక వేదిక (ప్రభుత్వ ఆమోదం హామీ కాదు)',
        'page_label': 'పేజీ',
        'of_label': '/',
        'exec_summary': '01 · ప్రధాన సారాంశం',
        'verdict_head': 'అర్హత నిర్ధారణ',
        'readiness_head': 'పత్రాల సన్నద్ధత',
        'stage_head': 'దశ & ప్రణాళిక వనరు',
        'scheme_overview': '02 · ధృవీకరించబడిన పథక వివరాలు',
        'eligibility_section': '03 · వివరణాత్మక అర్హత అంచనా',
        'docs_section': '04 · పత్రాల సిద్ధత & జాబితా',
        'roadmap_section': '05 · వ్యక్తిగత తయారీ ప్రణాళిక',
        'sources_section': '06 · అధికారిక వనరులు & ముఖ్య పరిమితులు',
        'field_col': 'అంశం',
        'value_col': 'ధృవీకరించబడిన వివరాలు',
        'benefits': 'ఆర్థిక ప్రయోజనాలు',
        'department': 'ప్రభుత్వ శాఖ / మంత్రిత్వ శాఖ',
        'region': 'వర్తించే ప్రాంతం',
        'academics': 'విద్యా అర్హత నియమాలు',
        'income': 'ఆదాయం & ఆస్తి పరిమితులు',
        'deadline': 'దరఖాస్తు గడువు',
        'portal_link': 'అధికారిక పోర్టల్ లింక్',
        'rule_status': 'స్థితి',
        'rule_name': 'నియమం',
        'rule_exp': 'నిర్దిష్ట వివరణ',
        'status_satisfied': 'సరిపోలింది',
        'status_unmet': 'నెరవేరలేదు',
        'status_missing': 'సమాచారం అవసరం',
        'doc_status': 'స్థితి',
        'doc_name': 'పత్రం & జారీ అధికారి',
        'doc_notes': 'సూచనలు',
        'doc_confirmed': 'సిద్ధంగా ఉంది',
        'doc_missing_req': 'తప్పనిసరి లోపం',
        'doc_conditional': 'షరతులతో కూడినది',
        'doc_private': 'ప్రైవేట్ మాన్యువల్ తనిఖీ మాత్రమే (AI కి పంపబడదు).',
        'formula_prefix': 'లెక్కింపు:',
        'formula_text': '(ధృవీకరించిన తప్పనిసరి పత్రాలు / మొత్తం తప్పనిసరి పత్రాలు) x 100.',
        'privacy_note': 'గోప్యత: ఆధార్, బ్యాంక్ వివరాలు, పాస్‌వర్డ్‌లు మరియు అసలు పత్రాలు జతచేయబడవు.',
        'high_next': 'తక్షణ ముఖ్యమైన తదుపరి చర్య',
        'stale_warn': 'పాత ప్రణాళిక గమనిక:',
        'task_step': '#',
        'task_priority': 'ప్రాధాన్యత',
        'task_detail': 'చర్య & పూర్తి షరతు',
        'task_status': 'స్థితి',
        'completed': 'పూర్తయింది',
        'pending': 'పెండింగ్',
        'unverified_deadline': 'అధికారిక తేదీలు ఇంకా నిర్ధారించబడలేదు — పోర్టల్‌లో తనిఖీ చేయండి.',
        'compare_title': 'ధృవీకరించిన స్కాలర్‌షిప్‌ల తులనాత్మక నివేదిక',
        'compare_subtitle': '3 పథకాల వరకు నిష్పక్షపాత తులనాత్మక విశ్లేషణ. ర్యాంకింగ్ లేదా అనర్హ సిఫార్సు చేయబడదు.',
        'compare_diff_title': 'ప్రధాన తేడాలు & గమనికలు',
        'compare_shared_docs': 'అన్ని పథకాలకు అవసరమైన ఉమ్మడి పత్రాలు',
        'dim_col': 'పోలిక అంశం',
        'dim_verdict': 'వ్యక్తిగత అర్హత స్థితి',
        'dim_benefits': 'ఆర్థిక ప్రయోజనాలు',
        'dim_dept': 'ప్రభుత్వ శాఖ',
        'dim_region': 'ప్రాంతం',
        'dim_academics': 'విద్యా అర్హతలు',
        'dim_income': 'ఆదాయ పరిమితి',
        'dim_docs': 'ప్రత్యేక తప్పనిసరి పత్రాలు',
        'dim_readiness': 'పత్రాల సిద్ధత శాతం',
        'dim_deadline': 'దరఖాస్తు గడువు',
        'dim_portal': 'అధికారిక పోర్టల్',
    },
    'hi': {
        'brand_tagline': 'जटिलता से स्पष्टता की ओर',
        'readiness_doc_type': 'व्यक्तिगत छात्रवृत्ति तैयारी रिपोर्ट',
        'compare_doc_type': 'छात्रवृत्ति तुलनात्मक रिपोर्ट',
        'generated_label': 'निर्मित तिथि',
        'citizen_label': 'नागरिक नाम',
        'citizen_omitted': 'गोपनीयता हेतु शामिल नहीं',
        'footer_notice': 'JANASATHI AI · स्वतंत्र सहायता मंच (सरकारी स्वीकृति की गारंटी नहीं)',
        'page_label': 'पृष्ठ',
        'of_label': '/',
        'exec_summary': '01 · कार्यकारी सारांश',
        'verdict_head': 'निर्धारित पात्रता वर्ग',
        'readiness_head': 'दस्तावेज़ तैयारी',
        'stage_head': 'चरण और योजना स्रोत',
        'scheme_overview': '02 · सत्यापित योजना विवरण',
        'eligibility_section': '03 · व्याख्यात्मक पात्रता मूल्यांकन',
        'docs_section': '04 · दस्तावेज़ तैयारी और चेकलिस्ट',
        'roadmap_section': '05 · व्यक्तिगत तैयारी रोडमैप',
        'sources_section': '06 · आधिकारिक स्रोत और महत्वपूर्ण सीमाएँ',
        'field_col': 'विवरण बिंदु',
        'value_col': 'सत्यापित आधिकारिक जानकारी',
        'benefits': 'सत्यापित वित्तीय लाभ',
        'department': 'सरकारी विभाग / मंत्रालय',
        'region': 'लागू क्षेत्र',
        'academics': 'शैक्षणिक आवश्यकताएँ',
        'income': 'आय और संपत्ति सीमा',
        'deadline': 'आवेदन अंतिम तिथि',
        'portal_link': 'आधिकारिक आवेदन पोर्टल',
        'rule_status': 'स्थिति',
        'rule_name': 'मानदंड और समूह',
        'rule_exp': 'निर्धारित मूल्यांकन',
        'status_satisfied': 'पूर्ण',
        'status_unmet': 'अधूरा',
        'status_missing': 'जानकारी आवश्यक',
        'doc_status': 'स्थिति',
        'doc_name': 'दस्तावेज़ और जारीकर्ता',
        'doc_notes': 'नोट्स व गोपनीयता',
        'doc_confirmed': 'तैयार',
        'doc_missing_req': 'अनिवार्य लंबित',
        'doc_conditional': 'शर्त के अनुसार',
        'doc_private': 'केवल निजी मैनुअल पुष्टि (बाहरी AI को नहीं भेजा जाता)।',
        'formula_prefix': 'गणना:',
        'formula_text': '(पुष्ट अनिवार्य दस्तावेज़ / कुल अनिवार्य दस्तावेज़) x 100।',
        'privacy_note': 'गोपनीयता: आधार, बैंक खाते, पासवर्ड, टोकन और कच्ची फ़ाइलें शामिल नहीं हैं।',
        'high_next': 'उच्च-प्राथमिकता अगला कदम',
        'stale_warn': 'पुरानी AI योजना सूचना:',
        'task_step': '#',
        'task_priority': 'प्राथमिकता',
        'task_detail': 'कार्य और पूर्ण होने की शर्त',
        'task_status': 'स्थिति',
        'completed': 'पूर्ण',
        'pending': 'लंबित',
        'unverified_deadline': 'अपुष्ट अंतिम तिथि — आधिकारिक पोर्टल पर जांचें।',
        'compare_title': 'सत्यापित छात्रवृत्तियों की आमने-सामने तुलना',
        'compare_subtitle': '3 योजनाओं तक निष्पक्ष तुलना। किसी अपात्र योजना को सर्वोत्तम नहीं बताया जाता।',
        'compare_diff_title': 'मुख्य अंतर और पात्रता बिंदु',
        'compare_shared_docs': 'सभी चयनित योजनाओं में साझा अनिवार्य दस्तावेज़',
        'dim_col': 'तुलना आयाम',
        'dim_verdict': 'व्यक्तिगत पात्रता स्थिति',
        'dim_benefits': 'वित्तीय लाभ',
        'dim_dept': 'विभाग / मंत्रालय',
        'dim_region': 'लागू क्षेत्र',
        'dim_academics': 'शैक्षणिक शर्तें',
        'dim_income': 'आय सीमा',
        'dim_docs': 'विशिष्ट अनिवार्य दस्तावेज़',
        'dim_readiness': 'दस्तावेज़ तैयारी स्तर',
        'dim_deadline': 'अंतिम तिथि',
        'dim_portal': 'आधिकारिक पोर्टल',
    },
}

_STATUS_LABELS: dict[SupportedLanguage, dict[str, str]] = {
    'en': {
        'not_started': 'Not Started',
        'preparing_documents': 'Preparing Documents',
        'ready_to_apply': 'Ready to Apply',
        'submitted_externally': 'Submitted on Portal',
    },
    'te': {
        'not_started': 'ప్రారంభించలేదు',
        'preparing_documents': 'పత్రాలు సిద్ధం చేస్తున్నారు',
        'ready_to_apply': 'దరఖాస్తుకు సిద్ధంగా ఉంది',
        'submitted_externally': 'పోర్టల్‌లో సమర్పించబడింది',
    },
    'hi': {
        'not_started': 'शुरू नहीं हुआ',
        'preparing_documents': 'दस्तावेज़ तैयार किए जा रहे हैं',
        'ready_to_apply': 'आवेदन के लिए तैयार',
        'submitted_externally': 'पोर्टल पर जमा किया गया',
    },
}


def _cubic_bezier_pts(
    p0: tuple[float, float],
    p1: tuple[float, float],
    p2: tuple[float, float],
    p3: tuple[float, float],
    steps: int = 10,
) -> list[tuple[float, float]]:
    pts: list[tuple[float, float]] = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = (mt**3) * p0[0] + 3 * (mt**2) * t * p1[0] + 3 * mt * (t**2) * p2[0] + (t**3) * p3[0]
        y = (mt**3) * p0[1] + 3 * (mt**2) * t * p1[1] + 3 * mt * (t**2) * p2[1] + (t**3) * p3[1]
        pts.append((x, y))
    return pts


def _scale_pts(pts: Iterable[tuple[float, float]], ox: float, oy: float, size: float) -> list[tuple[float, float]]:
    factor = size / 64.0
    return [(ox + px * factor, oy + py * factor) for px, py in pts]


def _draw_iris_emblem(pdf: FPDF, x: float, y: float, size: float = 12.0, on_dark: bool = True) -> None:
    """Render the exact JANASATHI AI Iris logo paths in clean scalable PDF vector graphics."""
    primary = PORCELAIN if on_dark else MIDNIGHT_NAVY
    wing_color = (182, 194, 210) if on_dark else (65, 76, 96)

    # Central upright standard petal: M32 6 C25.5 16 24 25.5 32 34 C40 25.5 38.5 16 32 6 Z
    center_petal = _cubic_bezier_pts((32, 6), (25.5, 16), (24, 25.5), (32, 34)) + _cubic_bezier_pts(
        (32, 34), (40, 25.5), (38.5, 16), (32, 6)
    )
    pdf.set_fill_color(*primary)
    pdf.polygon(_scale_pts(center_petal, x, y, size), style='F')

    # Left lateral wing petal: M13 18.5 C13.5 27.5 19.5 34 29 36 C26 27 21 21 13 18.5 Z
    left_wing = _cubic_bezier_pts((13, 18.5), (13.5, 27.5), (19.5, 34), (29, 36)) + _cubic_bezier_pts(
        (29, 36), (26, 27), (21, 21), (13, 18.5)
    )
    pdf.set_fill_color(*wing_color)
    pdf.polygon(_scale_pts(left_wing, x, y, size), style='F')

    # Right lateral wing petal
    right_wing = _cubic_bezier_pts((51, 18.5), (50.5, 27.5), (44.5, 34), (35, 36)) + _cubic_bezier_pts(
        (35, 36), (38, 27), (43, 21), (51, 18.5)
    )
    pdf.polygon(_scale_pts(right_wing, x, y, size), style='F')

    # Paired lower Rich Emerald falls
    falls = (
        _cubic_bezier_pts((32, 35.5), (21.5, 36.5), (13, 43.5), (11.5, 53))
        + _cubic_bezier_pts((11.5, 53), (20.5, 53), (27.5, 47), (32, 38.5))
        + _cubic_bezier_pts((32, 38.5), (36.5, 47), (43.5, 53), (52.5, 53))
        + _cubic_bezier_pts((52.5, 53), (51, 43.5), (42.5, 36.5), (32, 35.5))
    )
    pdf.set_fill_color(*RICH_EMERALD)
    pdf.polygon(_scale_pts(falls, x, y, size), style='F')

    # Stem
    f = size / 64.0
    pdf.set_draw_color(*primary)
    pdf.set_line_width(max(0.35, 2.2 * f))
    pdf.line(x + 32 * f, y + 38 * f, x + 32 * f, y + 58 * f)

    # Focal core ring + dot
    pdf.set_fill_color(*RICH_EMERALD)
    r_outer = 4.4 * f
    pdf.ellipse(x + 32 * f - r_outer, y + 34.5 * f - r_outer, r_outer * 2, r_outer * 2, style='F')
    pdf.set_fill_color(*PORCELAIN)
    r_inner = 2.0 * f
    pdf.ellipse(x + 32 * f - r_inner, y + 34.5 * f - r_inner, r_inner * 2, r_inner * 2, style='F')


def _wrap_friendly(text: str) -> str:
    """Normalize whitespace cleanly without injecting zero-width chars that disturb HarfBuzz CMaps."""
    return re.sub(r'\s+', ' ', text or '').strip().replace('—', ' — ')


class _MonolithReportPdf(FPDF):
    def __init__(
        self,
        *,
        orientation: str,
        doc_title: str,
        running_header_left: str,
        language: SupportedLanguage,
    ) -> None:
        super().__init__(orientation=orientation, unit='mm', format='A4')
        self.doc_title = doc_title
        self.running_header_left = running_header_left
        self.lang = language
        self.lbl = _LABELS[language]
        self.set_auto_page_break(auto=True, margin=17)
        self.set_margins(15, 16, 15)
        self.alias_nb_pages()

        if (_FONTS_DIR / 'NotoSans-Regular.ttf').exists():
            self.add_font('NotoSans', '', str(_FONTS_DIR / 'NotoSans-Regular.ttf'))
            self.add_font('NotoSans', 'B', str(_FONTS_DIR / 'NotoSans-Bold.ttf'))
            self.add_font('NotoSans', 'I', str(_FONTS_DIR / 'NotoSans-Italic.ttf'))
        if (_FONTS_DIR / 'NotoSansTelugu-Regular.ttf').exists():
            self.add_font('NotoTelugu', '', str(_FONTS_DIR / 'NotoSansTelugu-Regular.ttf'))
            self.add_font('NotoTelugu', 'B', str(_FONTS_DIR / 'NotoSansTelugu-Bold.ttf'))
        if (_FONTS_DIR / 'NotoSansDevanagari-Regular.ttf').exists():
            self.add_font('NotoDeva', '', str(_FONTS_DIR / 'NotoSansDevanagari-Regular.ttf'))
            self.add_font('NotoDeva', 'B', str(_FONTS_DIR / 'NotoSansDevanagari-Bold.ttf'))

        fallbacks = [f for f in ('NotoTelugu', 'NotoDeva') if f in self.fonts or (_FONTS_DIR / ('NotoSansTelugu-Regular.ttf' if f == 'NotoTelugu' else 'NotoSansDevanagari-Regular.ttf')).exists()]
        if fallbacks:
            self.set_fallback_fonts(fallbacks)
        try:
            self.set_text_shaping(use_shaping_engine=True)
        except Exception:
            # Proceed gracefully with basic layout if shaping unavailable
            pass

    @property
    def usable_width(self) -> float:
        return self.w - self.l_margin - self.r_margin

    def header(self) -> None:
        if self.page_no() == 1:
            return
        self.set_y(8)
        self.reset_font('B', 7.5)
        self.set_text_color(*MIDNIGHT_NAVY)
        self.cell(self.usable_width * 0.65, 5, self.running_header_left, align='L')
        self.reset_font('', 7.5)
        self.set_text_color(*TEXT_SECONDARY)
        self.cell(self.usable_width * 0.35, 5, self.doc_title[:58], align='R', new_x='LMARGIN', new_y='NEXT')
        self.set_draw_color(*BORDER_SUBTLE)
        self.set_line_width(0.25)
        self.line(self.l_margin, 14, self.w - self.r_margin, 14)
        self.set_y(17)

    def footer(self) -> None:
        self.set_y(-13)
        self.set_draw_color(*BORDER_SUBTLE)
        self.set_line_width(0.25)
        self.line(self.l_margin, self.h - 14.5, self.w - self.r_margin, self.h - 14.5)
        self.reset_font('', 7.2)
        self.set_text_color(*TEXT_SECONDARY)
        left_w = self.usable_width * 0.78
        right_w = self.usable_width * 0.22
        self.cell(left_w, 5, self.lbl['footer_notice'], align='L')
        page_txt = f"{self.lbl['page_label']} {self.page_no()} {self.lbl['of_label']} {{nb}}"
        self.cell(right_w, 5, page_txt, align='R')

    def ensure_space(self, needed_mm: float) -> bool:
        if self.get_y() + needed_mm > self.page_break_trigger:
            self.add_page()
            return True
        return False

    def draw_section_heading(
        self,
        title: str,
        subtitle: str | None = None,
        *,
        min_content_h: float = 20.0,
    ) -> None:
        heading_h = 15.0
        if subtitle:
            self.reset_font('', 8.3)
            sub_h = float(self.multi_cell(self.usable_width - 4.5, 4.3, subtitle, dry_run=True, output='HEIGHT'))
            heading_h += sub_h + 2.0
        self.ensure_space(heading_h + min_content_h)
        self.ln(2.5)
        y = self.get_y()
        self.set_fill_color(*RICH_EMERALD)
        self.rect(self.l_margin, y + 1.2, 2.2, 5.2, style='F')
        self.set_xy(self.l_margin + 4.5, y)
        self.reset_font('B', 11.5)
        self.set_text_color(*MIDNIGHT_NAVY)
        self.cell(self.usable_width - 4.5, 7, title, new_x='LMARGIN', new_y='NEXT')
        if subtitle:
            self.set_x(self.l_margin + 4.5)
            self.reset_font('', 8.3)
            self.set_text_color(*TEXT_SECONDARY)
            self.multi_cell(self.usable_width - 4.5, 4.3, subtitle)
        self.set_draw_color(*BORDER_SUBTLE)
        self.set_line_width(0.25)
        line_y = self.get_y() + 1.2
        self.line(self.l_margin, line_y, self.w - self.r_margin, line_y)
        self.set_y(line_y + 2.8)

    def reset_font(self, style: str = '', size: float = 8.2) -> None:
        # Bypass fpdf2's identical-(family, style, size) early return after fallback font runs
        self.font_family = ''
        self.set_font('NotoSans', style, size)

    def _split_paragraphs(self, text: str) -> list[str]:
        parts = [p.strip() for p in (text or '').split('\n') if p.strip()]
        return parts if parts else ['—']

    def measure_row_height(
        self,
        cells: list[tuple[str, float, str, float]],
        *,
        line_h: float = 4.2,
        para_gap: float = 0.8,
    ) -> tuple[list[list[tuple[str, float]]], list[float]]:
        """
        Measure wrapped height per paragraph individually using `output='HEIGHT'` cleanly,
        ensuring Noto fallback font state resets between lines cleanly.
        """
        cell_paras: list[list[tuple[str, float]]] = []
        cell_heights: list[float] = []
        for text, width, style, font_size in cells:
            safe_w = max(8.0, width - 4.4)
            paragraphs = self._split_paragraphs(text)
            measured: list[tuple[str, float]] = []
            total_h = 0.0
            for idx_p, para in enumerate(paragraphs):
                self.reset_font(style, font_size)
                h = float(self.multi_cell(safe_w, line_h, para, dry_run=True, output='HEIGHT'))
                h = max(line_h, h)
                measured.append((para, h))
                total_h += h + (para_gap if idx_p < len(paragraphs) - 1 else 0.0)
            cell_paras.append(measured)
            cell_heights.append(total_h)
        return cell_paras, cell_heights

    def draw_table_header(
        self,
        cols: list[tuple[str, float]],
        *,
        min_first_row_h: float = 16.0,
    ) -> None:
        h = 7.5
        if min_first_row_h > 0:
            self.ensure_space(h + min_first_row_h)
        y = self.get_y()
        x = self.l_margin
        self.set_fill_color(*MIDNIGHT_NAVY)
        self.rect(x, y, self.usable_width, h, style='F')
        self.set_font('NotoSans', 'B', 8.0)
        self.set_text_color(*PORCELAIN)
        for label, w in cols:
            self.set_xy(x + 2.0, y + 1.6)
            self.cell(max(4.0, w - 4.0), 4.4, label, align='L')
            x += w
        self.set_y(y + h)

    def draw_table_row(
        self,
        *,
        cells: list[dict[str, Any]],
        repeat_header_cols: list[tuple[str, float]] | None = None,
        striped: bool = False,
        line_h: float = 4.2,
        pad_y: float = 2.4,
        para_gap: float = 0.8,
        left_accent: tuple[int, int, int] | None = None,
    ) -> None:
        measure_spec = [
            (str(c.get('text') or '—'), float(c['width']), str(c.get('style', '')), float(c.get('size', 8.3)))
            for c in cells
        ]
        cell_paras, cell_heights = self.measure_row_height(
            measure_spec,
            line_h=line_h,
            para_gap=para_gap,
        )
        max_content_h = max(cell_heights) if cell_heights else line_h
        row_h = max(8.0, max_content_h + 2 * pad_y)

        if self.get_y() + row_h > self.page_break_trigger:
            self.add_page()
            if repeat_header_cols:
                self.draw_table_header(repeat_header_cols, min_first_row_h=0.0)

        y = self.get_y()
        x = self.l_margin

        fill_rgb = SLATE_MIST if striped else PORCELAIN
        self.set_fill_color(*fill_rgb)
        self.rect(x, y, self.usable_width, row_h, style='F')

        if left_accent:
            self.set_fill_color(*left_accent)
            self.rect(x, y, 1.4, row_h, style='F')

        for idx, c in enumerate(cells):
            w = float(c['width'])
            style = str(c.get('style', ''))
            size = float(c.get('size', 8.3))
            color = c.get('color', MIDNIGHT_NAVY)
            link_url = c.get('link')
            safe_w = max(4.0, w - 4.4)
            cur_y = y + pad_y
            for para_txt, para_h in cell_paras[idx]:
                # Reset font state cleanly per paragraph so fallback runs never bleed across paragraphs/cells
                self.reset_font(style, size)
                self.set_text_color(*color)
                self.set_xy(x + 2.2, cur_y)
                self.multi_cell(safe_w, line_h, para_txt)
                if link_url:
                    self.link(x + 2.2, cur_y, safe_w, para_h, str(link_url))
                cur_y += para_h + para_gap
            x += w

        self.set_draw_color(*BORDER_SUBTLE)
        self.set_line_width(0.2)
        self.line(self.l_margin, y + row_h, self.l_margin + self.usable_width, y + row_h)
        self.set_y(y + row_h)


def _verdict_palette(verdict: str) -> tuple[tuple[int, int, int], tuple[int, int, int]]:
    if verdict == 'potentially_eligible':
        return RICH_EMERALD, EMERALD_SOFT
    if verdict == 'not_eligible':
        return CRIMSON_ALERT, CRIMSON_SOFT
    return AMBER_WARN, AMBER_SOFT


def render_scholarship_readiness_pdf(bundle: ScholarshipReportBundle) -> bytes:
    lbl = _LABELS[bundle.language]
    pdf = _MonolithReportPdf(
        orientation='P',
        doc_title=bundle.scheme_title,
        running_header_left=f'JANASATHI AI · {lbl["readiness_doc_type"]}',
        language=bundle.language,
    )
    pdf.add_page()
    uw = pdf.usable_width

    # ── Cover Masthead Band (Midnight Navy) ──
    band_top = 12.0
    band_h = 37.0
    pdf.set_fill_color(*MIDNIGHT_NAVY)
    pdf.rect(pdf.l_margin, band_top, uw, band_h, style='F')
    # Bottom emerald rule along cover masthead
    pdf.set_fill_color(*RICH_EMERALD)
    pdf.rect(pdf.l_margin, band_top + band_h, uw, 1.3, style='F')

    _draw_iris_emblem(pdf, pdf.l_margin + 5.5, band_top + 6.5, size=13.5, on_dark=True)
    pdf.set_xy(pdf.l_margin + 22.0, band_top + 6.0)
    pdf.set_font('NotoSans', 'B', 13.5)
    pdf.set_text_color(*PORCELAIN)
    pdf.cell(90, 6, 'JANASATHI AI', align='L')
    pdf.set_xy(pdf.l_margin + 22.0, band_top + 12.2)
    pdf.set_font('NotoSans', '', 7.6)
    pdf.set_text_color(110, 231, 183)
    pdf.cell(100, 4.5, lbl['brand_tagline'], align='L')

    # Report Type Pill + Date Metadata on Right
    pdf.set_xy(pdf.l_margin + uw - 82, band_top + 6.0)
    pdf.set_font('NotoSans', 'B', 7.3)
    pdf.set_text_color(167, 243, 208)
    pdf.multi_cell(77, 3.8, lbl['readiness_doc_type'], align='R')

    pdf.set_xy(pdf.l_margin + uw - 82, band_top + 14.5)
    pdf.set_font('NotoSans', '', 7.5)
    pdf.set_text_color(203, 213, 225)
    pdf.cell(77, 4, f"{lbl['generated_label']}: {bundle.generated_date_display}", align='R')

    # Selected Scholarship Headline in Masthead
    pdf.set_xy(pdf.l_margin + 5.5, band_top + 22.0)
    pdf.set_font('NotoSans', 'B', 13.0)
    pdf.set_text_color(*WHITE)
    title_clip = bundle.scheme_title if len(bundle.scheme_title) <= 84 else f'{bundle.scheme_title[:81]}...'
    pdf.multi_cell(uw - 11.0, 5.4, title_clip)

    # Prepared-For privacy line directly below masthead
    pdf.set_y(band_top + band_h + 4.5)
    citizen_val = bundle.citizen_display_name or lbl['citizen_omitted']
    pdf.set_font('NotoSans', 'B', 8.2)
    pdf.set_text_color(*MIDNIGHT_NAVY)
    pdf.cell(28, 5, f"{lbl['citizen_label']}:", align='L')
    pdf.set_font('NotoSans', '', 8.2)
    pdf.set_text_color(*TEXT_SECONDARY)
    pdf.cell(uw - 28, 5, citizen_val, new_x='LMARGIN', new_y='NEXT')

    # ── 01 · Executive Summary (3-Column Structural Grid) ──
    pdf.draw_section_heading(lbl['exec_summary'])
    gap = 4.0
    col_w = (uw - 2 * gap) / 3.0
    box_y = pdf.get_y()
    box_h = 31.0

    # Card A: Eligibility Verdict
    v_fg, v_bg = _verdict_palette(bundle.eligibility_verdict)
    x0 = pdf.l_margin
    pdf.set_fill_color(*v_bg)
    pdf.rect(x0, box_y, col_w, box_h, style='F')
    pdf.set_draw_color(*BORDER_SUBTLE)
    pdf.rect(x0, box_y, col_w, box_h, style='D')
    pdf.set_fill_color(*v_fg)
    pdf.rect(x0, box_y, 1.5, box_h, style='F')
    pdf.set_xy(x0 + 3.8, box_y + 3.0)
    pdf.set_font('NotoSans', 'B', 7.2)
    pdf.set_text_color(*TEXT_SECONDARY)
    pdf.cell(col_w - 6.0, 4, lbl['verdict_head'])
    pdf.set_xy(x0 + 3.8, box_y + 8.5)
    pdf.set_font('NotoSans', 'B', 9.6)
    pdf.set_text_color(*v_fg)
    pdf.multi_cell(col_w - 6.0, 4.4, bundle.eligibility_verdict_label)
    pdf.set_xy(x0 + 3.8, box_y + 21.5)
    pdf.reset_font('', 7.1)
    pdf.set_text_color(*MIDNIGHT_NAVY)
    pdf.multi_cell(
        col_w - 6.0,
        3.6,
        f"{bundle.satisfied_count} {lbl['status_satisfied']} · {bundle.not_satisfied_count} {lbl['status_unmet']} · {bundle.missing_info_count} {lbl['status_missing']}",
        new_x='LMARGIN',
        new_y='NEXT',
    )

    # Card B: Document Readiness Gauge Bar
    x1 = pdf.l_margin + col_w + gap
    pdf.set_fill_color(*PORCELAIN)
    pdf.rect(x1, box_y, col_w, box_h, style='F')
    pdf.set_draw_color(*BORDER_SUBTLE)
    pdf.rect(x1, box_y, col_w, box_h, style='D')
    pdf.set_fill_color(*RICH_EMERALD)
    pdf.rect(x1, box_y, 1.5, box_h, style='F')
    pdf.set_xy(x1 + 3.8, box_y + 3.0)
    pdf.set_font('NotoSans', 'B', 7.2)
    pdf.set_text_color(*TEXT_SECONDARY)
    pdf.cell(col_w - 6.0, 4, lbl['readiness_head'])
    pdf.set_xy(x1 + 3.8, box_y + 8.5)
    pdf.set_font('NotoSans', 'B', 15.0)
    pdf.set_text_color(*RICH_EMERALD)
    pdf.cell(col_w - 6.0, 6.5, f'{bundle.readiness_percentage}%')
    # Drawn progress bar
    bar_x = x1 + 3.8
    bar_y = box_y + 17.5
    bar_w = col_w - 8.0
    pdf.set_fill_color(226, 232, 240)
    pdf.rect(bar_x, bar_y, bar_w, 2.8, style='F')
    fill_w = max(0.0, min(bar_w, bar_w * (bundle.readiness_percentage / 100.0)))
    if fill_w > 0:
        pdf.set_fill_color(*RICH_EMERALD)
        pdf.rect(bar_x, bar_y, fill_w, 2.8, style='F')
    pdf.set_xy(x1 + 3.8, box_y + 22.5)
    pdf.set_font('NotoSans', '', 7.6)
    pdf.set_text_color(*MIDNIGHT_NAVY)
    pdf.cell(col_w - 6.0, 4.2, f'{bundle.mandatory_documents_completed}/{bundle.mandatory_documents_total} Mandatory Ready')

    # Card C: Stage & Attribution
    x2 = pdf.l_margin + 2 * (col_w + gap)
    pdf.set_fill_color(*SLATE_MIST)
    pdf.rect(x2, box_y, col_w, box_h, style='F')
    pdf.set_draw_color(*BORDER_SUBTLE)
    pdf.rect(x2, box_y, col_w, box_h, style='D')
    pdf.set_fill_color(*MIDNIGHT_NAVY)
    pdf.rect(x2, box_y, 1.5, box_h, style='F')
    pdf.set_xy(x2 + 3.8, box_y + 3.0)
    pdf.set_font('NotoSans', 'B', 7.2)
    pdf.set_text_color(*TEXT_SECONDARY)
    pdf.cell(col_w - 6.0, 4, lbl['stage_head'])
    stage_txt = _STATUS_LABELS[bundle.language].get(bundle.application_status, bundle.application_status)
    pdf.set_xy(x2 + 3.8, box_y + 8.5)
    pdf.set_font('NotoSans', 'B', 9.2)
    pdf.set_text_color(*MIDNIGHT_NAVY)
    pdf.multi_cell(col_w - 6.0, 4.2, stage_txt)
    provider_label = (
        f'Adaption AI · {bundle.roadmap_model}'
        if bundle.roadmap_provider == 'adaption'
        else 'Deterministic Checklist (Non-AI)'
    )
    pdf.set_xy(x2 + 3.8, box_y + 22.0)
    pdf.set_font('NotoSans', '', 7.3)
    pdf.set_text_color(*(AMBER_WARN if bundle.roadmap_stale else RICH_EMERALD))
    pdf.multi_cell(col_w - 6.0, 3.6, f'{provider_label}{" [STALE]" if bundle.roadmap_stale else ""}')

    pdf.set_y(box_y + box_h + 4.0)

    # ── 02 · Scholarship Overview Table ──
    pdf.draw_section_heading(lbl['scheme_overview'], min_content_h=30.0)
    ov_cols = [(lbl['field_col'], uw * 0.30), (lbl['value_col'], uw * 0.70)]
    pdf.draw_table_header(ov_cols, min_first_row_h=18.0)
    deadline_display = (
        bundle.application_deadline
        if bundle.deadline_verified
        else f"{bundle.application_deadline} ({lbl['unverified_deadline']})"
    )
    overview_rows = [
        (lbl['benefits'], bundle.benefits_summary, None, RICH_EMERALD),
        (lbl['department'], bundle.ministry_name, None, MIDNIGHT_NAVY),
        (lbl['region'], bundle.region_label, None, MIDNIGHT_NAVY),
        (lbl['academics'], bundle.academic_requirement_summary, None, MIDNIGHT_NAVY),
        (lbl['income'], bundle.income_limit_summary, None, MIDNIGHT_NAVY),
        (lbl['deadline'], deadline_display, None, MIDNIGHT_NAVY if bundle.deadline_verified else AMBER_WARN),
        (lbl['portal_link'], _wrap_friendly(bundle.official_page_url), bundle.official_page_url, RICH_EMERALD),
    ]
    for i, (k, v, link_target, v_col) in enumerate(overview_rows):
        pdf.draw_table_row(
            cells=[
                {'text': k, 'width': uw * 0.30, 'style': 'B', 'size': 8.2, 'color': MIDNIGHT_NAVY},
                {'text': v or '—', 'width': uw * 0.70, 'style': 'B' if link_target else '', 'size': 8.2, 'color': v_col, 'link': link_target},
            ],
            repeat_header_cols=ov_cols,
            striped=(i % 2 == 1),
        )

    # ── 03 · Explainable Eligibility Assessment ──
    pdf.draw_section_heading(
        lbl['eligibility_section'],
        subtitle='Deterministic evaluation compares your inputs against verified rules only; matching criteria indicates potential eligibility, never government approval.',
        min_content_h=32.0,
    )
    rule_cols = [
        (lbl['rule_status'], uw * 0.18),
        (lbl['rule_name'], uw * 0.28),
        (lbl['rule_exp'], uw * 0.54),
    ]
    pdf.draw_table_header(rule_cols, min_first_row_h=18.0)
    for i, crit in enumerate(bundle.criteria):
        if crit.status == 'satisfied':
            st_lbl, st_col = lbl['status_satisfied'], RICH_EMERALD
        elif crit.status == 'not_satisfied':
            st_lbl, st_col = lbl['status_unmet'], CRIMSON_ALERT
        else:
            st_lbl, st_col = lbl['status_missing'], AMBER_WARN
        pdf.draw_table_row(
            cells=[
                {'text': st_lbl, 'width': uw * 0.18, 'style': 'B', 'size': 7.9, 'color': st_col},
                {'text': f'{crit.rule_label}\n[{crit.criterion_group.replace("_", " ")}]', 'width': uw * 0.28, 'style': 'B', 'size': 8.0},
                {'text': crit.explanation, 'width': uw * 0.54, 'style': '', 'size': 8.0, 'color': TEXT_SECONDARY},
            ],
            repeat_header_cols=rule_cols,
            striped=(i % 2 == 1),
            left_accent=st_col,
        )

    # ── 04 · Document Readiness & Checklist ──
    pdf.draw_section_heading(
        lbl['docs_section'],
        subtitle=f"{lbl['formula_prefix']} {bundle.mandatory_documents_completed}/{bundle.mandatory_documents_total} = {bundle.readiness_percentage}%. {lbl['formula_text']}",
        min_content_h=32.0,
    )
    doc_cols = [
        (lbl['doc_status'], uw * 0.21),
        (lbl['doc_name'], uw * 0.37),
        (lbl['doc_notes'], uw * 0.42),
    ]
    pdf.draw_table_header(doc_cols, min_first_row_h=18.0)
    for i, doc in enumerate(bundle.required_documents):
        if doc.is_completed:
            dst, dcol = lbl['doc_confirmed'], RICH_EMERALD
        elif doc.is_mandatory:
            dst, dcol = lbl['doc_missing_req'], CRIMSON_ALERT
        else:
            dst, dcol = lbl['doc_conditional'], AMBER_WARN

        notes_txt = doc.notes or 'Refer to official portal specifications.'
        if doc.requires_manual_confirmation_only:
            notes_txt = f"{notes_txt} [{lbl['doc_private']}]"
        auth_line = f'\n({doc.issuing_authority})' if doc.issuing_authority else ''
        pdf.draw_table_row(
            cells=[
                {'text': dst, 'width': uw * 0.21, 'style': 'B', 'size': 7.9, 'color': dcol},
                {'text': f'{doc.document_name}{auth_line}', 'width': uw * 0.37, 'style': 'B', 'size': 8.0},
                {'text': notes_txt, 'width': uw * 0.42, 'style': '', 'size': 7.9, 'color': TEXT_SECONDARY},
            ],
            repeat_header_cols=doc_cols,
            striped=(i % 2 == 1),
            left_accent=dcol,
        )

    pdf.ln(2.0)
    pdf.set_font('NotoSans', 'B', 7.8)
    pdf.set_text_color(*RICH_EMERALD)
    pdf.multi_cell(uw, 4.2, lbl['privacy_note'])

    # ── 05 · Personalized Preparation Roadmap ──
    prov_subtitle = (
        f'Source: Adaption AI ({bundle.roadmap_model}) grounded in deterministic state.'
        if bundle.roadmap_provider == 'adaption'
        else 'Source: Deterministic Preparation Checklist (Adaption AI plan not attached; generated authoritatively without AI).'
    )
    pdf.draw_section_heading(lbl['roadmap_section'], subtitle=prov_subtitle, min_content_h=34.0)

    if bundle.roadmap_stale or bundle.roadmap_notice:
        pdf.ensure_space(16)
        wy = pdf.get_y()
        notice_txt = f"{lbl['stale_warn']} {bundle.roadmap_notice}" if bundle.roadmap_notice else lbl['stale_warn']
        pdf.set_font('NotoSans', '', 8.0)
        lines = pdf.multi_cell(uw - 8.0, 4.1, notice_txt, dry_run=True, output='LINES')
        nh = max(10.0, len(lines) * 4.1 + 4.5)
        pdf.set_fill_color(*AMBER_SOFT)
        pdf.rect(pdf.l_margin, wy, uw, nh, style='F')
        pdf.set_fill_color(*AMBER_WARN)
        pdf.rect(pdf.l_margin, wy, 1.5, nh, style='F')
        pdf.set_xy(pdf.l_margin + 4.0, wy + 2.2)
        pdf.set_text_color(*AMBER_WARN)
        pdf.multi_cell(uw - 7.0, 4.1, notice_txt)
        pdf.set_y(wy + nh + 2.5)

    if bundle.high_priority_next_action:
        act = bundle.high_priority_next_action
        pdf.ensure_space(22)
        ny = pdf.get_y()
        pdf.set_font('NotoSans', '', 8.2)
        exp_lines = pdf.multi_cell(uw - 8.0, 4.2, act.explanation, dry_run=True, output='LINES')
        box_nh = max(18.0, 12.0 + len(exp_lines) * 4.2)
        pdf.set_fill_color(*MIDNIGHT_NAVY)
        pdf.rect(pdf.l_margin, ny, uw, box_nh, style='F')
        pdf.set_xy(pdf.l_margin + 4.0, ny + 2.5)
        pdf.set_font('NotoSans', 'B', 7.2)
        pdf.set_text_color(110, 231, 183)
        pdf.cell(uw - 8.0, 3.8, lbl['high_next'])
        pdf.set_xy(pdf.l_margin + 4.0, ny + 6.5)
        pdf.set_font('NotoSans', 'B', 9.8)
        pdf.set_text_color(*WHITE)
        pdf.cell(uw - 8.0, 4.8, act.title[:95])
        pdf.set_xy(pdf.l_margin + 4.0, ny + 11.8)
        pdf.set_font('NotoSans', '', 8.0)
        pdf.set_text_color(226, 232, 240)
        pdf.multi_cell(uw - 8.0, 4.1, act.explanation)
        pdf.set_y(ny + box_nh + 3.0)

    pdf.reset_font('', 8.6)
    pdf.set_text_color(*MIDNIGHT_NAVY)
    pdf.set_x(pdf.l_margin)
    pdf.multi_cell(uw, 4.4, bundle.preparation_summary, new_x='LMARGIN', new_y='NEXT')
    pdf.ln(2.5)

    task_cols = [
        (lbl['task_step'], uw * 0.08),
        (lbl['task_priority'], uw * 0.14),
        (lbl['task_detail'], uw * 0.62),
        (lbl['task_status'], uw * 0.16),
    ]
    pdf.draw_table_header(task_cols, min_first_row_h=20.0)
    for idx, step in enumerate(bundle.priority_actions):
        deps = f" | {lbl['task_step']} deps: {', '.join(step.dependencies)}" if step.dependencies else ''
        detail_txt = f"{step.title}\n{step.explanation}\nDone when: {step.completion_criteria}{deps}"
        prio_col = RICH_EMERALD if step.priority == 'high' else (MIDNIGHT_NAVY if step.priority == 'medium' else TEXT_SECONDARY)
        st_txt = lbl['completed'] if step.is_completed else lbl['pending']
        st_col = RICH_EMERALD if step.is_completed else TEXT_SECONDARY
        pdf.draw_table_row(
            cells=[
                {'text': f'0{idx + 1}', 'width': uw * 0.08, 'style': 'B', 'size': 8.2},
                {'text': step.priority.upper(), 'width': uw * 0.14, 'style': 'B', 'size': 7.6, 'color': prio_col},
                {'text': detail_txt, 'width': uw * 0.62, 'style': '', 'size': 7.9},
                {'text': st_txt, 'width': uw * 0.16, 'style': 'B', 'size': 7.9, 'color': st_col},
            ],
            repeat_header_cols=task_cols,
            striped=(idx % 2 == 1),
        )

    # ── 06 · Official Sources & Limitations ──
    pdf.draw_section_heading(lbl['sources_section'], min_content_h=22.0)
    for link_url in bundle.application_links:
        pdf.ensure_space(8)
        pdf.set_font('NotoSans', 'B', 8.3)
        pdf.set_text_color(*RICH_EMERALD)
        pdf.cell(uw, 5.2, f'Official Portal -> {_wrap_friendly(link_url)}', link=link_url, new_x='LMARGIN', new_y='NEXT')

    pdf.ln(1.5)
    for src in bundle.official_sources:
        pdf.ensure_space(10)
        pdf.set_font('NotoSans', '', 8.0)
        pdf.set_text_color(*MIDNIGHT_NAVY)
        pdf.multi_cell(uw, 4.1, f'• {src.name} — {src.ministry_or_authority} ({src.portal_url})')

    pdf.ln(2.0)
    all_lims = [f'• {item}' for item in [bundle.disclaimer, *bundle.important_limitations]]
    lim_heights = []
    for lim_item in all_lims:
        pdf.reset_font('', 7.7)
        lim_heights.append(max(3.9, float(pdf.multi_cell(uw - 8.0, 3.9, lim_item, dry_run=True, output='HEIGHT'))))
    lh = sum(lim_heights) + max(0, len(all_lims) - 1) * 0.8 + 5.0
    pdf.ensure_space(lh + 2.0)
    ly = pdf.get_y()
    pdf.set_fill_color(*SLATE_MIST)
    pdf.rect(pdf.l_margin, ly, uw, lh, style='F')
    pdf.set_draw_color(*BORDER_SUBTLE)
    pdf.rect(pdf.l_margin, ly, uw, lh, style='D')
    cur_ly = ly + 2.5
    for lim_item, ih in zip(all_lims, lim_heights):
        pdf.reset_font('', 7.7)
        pdf.set_text_color(*TEXT_SECONDARY)
        pdf.set_xy(pdf.l_margin + 4.0, cur_ly)
        pdf.multi_cell(uw - 8.0, 3.9, lim_item)
        cur_ly += ih + 0.8

    return bytes(pdf.output())


def render_comparison_pdf(bundle: ComparisonReportBundle) -> bytes:
    lbl = _LABELS[bundle.language]
    pdf = _MonolithReportPdf(
        orientation='L',
        doc_title=lbl['compare_doc_type'],
        running_header_left=f'JANASATHI AI · {lbl["compare_doc_type"]}',
        language=bundle.language,
    )
    pdf.add_page()
    uw = pdf.usable_width

    # Cover Masthead Band (Midnight Navy, A4 Landscape)
    band_top = 11.0
    band_h = 31.0
    pdf.set_fill_color(*MIDNIGHT_NAVY)
    pdf.rect(pdf.l_margin, band_top, uw, band_h, style='F')
    pdf.set_fill_color(*RICH_EMERALD)
    pdf.rect(pdf.l_margin, band_top + band_h, uw, 1.3, style='F')

    _draw_iris_emblem(pdf, pdf.l_margin + 5.5, band_top + 5.0, size=12.0, on_dark=True)
    pdf.set_xy(pdf.l_margin + 20.5, band_top + 5.0)
    pdf.set_font('NotoSans', 'B', 13.0)
    pdf.set_text_color(*PORCELAIN)
    pdf.cell(110, 5.5, 'JANASATHI AI', align='L')
    pdf.set_xy(pdf.l_margin + 20.5, band_top + 10.6)
    pdf.set_font('NotoSans', '', 7.4)
    pdf.set_text_color(110, 231, 183)
    pdf.cell(110, 4.2, lbl['brand_tagline'], align='L')

    pdf.set_xy(pdf.l_margin + uw - 105, band_top + 5.0)
    pdf.set_font('NotoSans', 'B', 7.4)
    pdf.set_text_color(167, 243, 208)
    pdf.cell(100, 4.2, lbl['compare_doc_type'], align='R')
    pdf.set_xy(pdf.l_margin + uw - 105, band_top + 9.8)
    pdf.set_font('NotoSans', '', 7.5)
    pdf.set_text_color(203, 213, 225)
    pdf.cell(100, 4.2, f"{lbl['generated_label']}: {bundle.generated_date_display}", align='R')

    pdf.set_xy(pdf.l_margin + 5.5, band_top + 18.5)
    pdf.set_font('NotoSans', 'B', 12.5)
    pdf.set_text_color(*WHITE)
    pdf.cell(uw - 11.0, 5.2, lbl['compare_title'])
    pdf.set_xy(pdf.l_margin + 5.5, band_top + 24.0)
    pdf.set_font('NotoSans', '', 7.8)
    pdf.set_text_color(203, 213, 225)
    pdf.cell(uw - 11.0, 4.2, lbl['compare_subtitle'])

    pdf.set_y(band_top + band_h + 4.0)
    citizen_val = bundle.citizen_display_name or lbl['citizen_omitted']
    pdf.set_font('NotoSans', 'B', 8.0)
    pdf.set_text_color(*MIDNIGHT_NAVY)
    pdf.cell(28, 4.8, f"{lbl['citizen_label']}:")
    pdf.set_font('NotoSans', '', 8.0)
    pdf.set_text_color(*TEXT_SECONDARY)
    pdf.cell(uw - 28, 4.8, citizen_val, new_x='LMARGIN', new_y='NEXT')
    pdf.ln(1.5)

    # Dynamic 1 + N Comparison Table
    n = max(1, len(bundle.schemes))
    dim_w = uw * 0.21
    scheme_w = (uw - dim_w) / n
    hdr_cols: list[tuple[str, float]] = [(lbl['dim_col'], dim_w)] + [
        (r.item.title[:44] + ('...' if len(r.item.title) > 44 else ''), scheme_w) for r in bundle.schemes
    ]
    pdf.draw_table_header(hdr_cols, min_first_row_h=18.0)

    def _row_vals(dim_lbl: str, extractor, *, bold: bool = False, link_mode: bool = False, striped: bool = False):
        row_cells = [{'text': dim_lbl, 'width': dim_w, 'style': 'B', 'size': 8.0, 'color': MIDNIGHT_NAVY}]
        for r in bundle.schemes:
            txt, col, link = extractor(r)
            row_cells.append(
                {
                    'text': txt,
                    'width': scheme_w,
                    'style': 'B' if (bold or link) else '',
                    'size': 7.9,
                    'color': col,
                    'link': link if link_mode else None,
                }
            )
        pdf.draw_table_row(cells=row_cells, repeat_header_cols=hdr_cols, striped=striped)

    _row_vals(
        lbl['dim_verdict'],
        lambda r: (
            f"{r.verdict_label}\n({r.item.satisfied_count} met / {r.item.not_satisfied_count} unmet / {r.item.missing_info_count} info)",
            _verdict_palette(r.item.verdict)[0],
            None,
        ),
        bold=True,
        striped=False,
    )
    _row_vals(
        lbl['dim_benefits'],
        lambda r: (r.item.benefits_summary or 'Refer to portal', RICH_EMERALD, None),
        bold=True,
        striped=True,
    )
    _row_vals(lbl['dim_dept'], lambda r: (r.item.ministry_name, MIDNIGHT_NAVY, None), striped=False)
    _row_vals(lbl['dim_region'], lambda r: (r.item.region_label, MIDNIGHT_NAVY, None), striped=True)
    _row_vals(lbl['dim_academics'], lambda r: (r.item.academic_requirement_summary, TEXT_SECONDARY, None), striped=False)
    _row_vals(lbl['dim_income'], lambda r: (r.item.income_limit_summary, TEXT_SECONDARY, None), striped=True)
    _row_vals(
        lbl['dim_docs'],
        lambda r: (
            f"Mandatory ({r.mandatory_total}): "
            + (', '.join(d.document_name for d in r.required_documents if d.is_mandatory) or 'See portal')
            + (f"\nUnique vs peers: {', '.join(r.unique_mandatory_docs)}" if r.unique_mandatory_docs else ''),
            MIDNIGHT_NAVY,
            None,
        ),
        striped=False,
    )
    _row_vals(
        lbl['dim_readiness'],
        lambda r: (
            f"{r.readiness_percentage}% ({r.mandatory_completed}/{r.mandatory_total} mandatory ready) · {_STATUS_LABELS[bundle.language].get(r.application_status, r.application_status)}",
            RICH_EMERALD if r.readiness_percentage == 100 else MIDNIGHT_NAVY,
            None,
        ),
        bold=True,
        striped=True,
    )
    _row_vals(
        lbl['dim_deadline'],
        lambda r: (
            r.item.application_deadline if r.item.deadline_verified else f"{r.item.application_deadline} ({lbl['unverified_deadline']})",
            MIDNIGHT_NAVY if r.item.deadline_verified else AMBER_WARN,
            None,
        ),
        striped=False,
    )
    _row_vals(
        lbl['dim_portal'],
        lambda r: (_wrap_friendly(r.item.official_page_url), RICH_EMERALD, r.item.official_page_url),
        link_mode=True,
        striped=True,
    )

    if bundle.shared_mandatory_docs or bundle.differences:
        pdf.draw_section_heading(lbl['compare_diff_title'], min_content_h=20.0)
        if bundle.shared_mandatory_docs:
            pdf.ensure_space(10)
            pdf.reset_font('B', 8.1)
            pdf.set_text_color(*RICH_EMERALD)
            pdf.set_x(pdf.l_margin)
            pdf.multi_cell(
                uw,
                4.2,
                f"{lbl['compare_shared_docs']}: {', '.join(bundle.shared_mandatory_docs)}",
                new_x='LMARGIN',
                new_y='NEXT',
            )
            pdf.ln(1.5)
        for diff in bundle.differences:
            pdf.ensure_space(10)
            pdf.reset_font('B', 8.1)
            pdf.set_text_color(*MIDNIGHT_NAVY)
            pdf.set_x(pdf.l_margin)
            pdf.multi_cell(uw, 4.2, f'• {diff.title}: {diff.detail}', new_x='LMARGIN', new_y='NEXT')
            pdf.ln(0.8)

    pdf.ln(2.0)
    pdf.ensure_space(14)
    pdf.reset_font('', 7.6)
    pdf.set_text_color(*TEXT_SECONDARY)
    pdf.set_x(pdf.l_margin)
    pdf.multi_cell(uw, 3.9, f"{bundle.disclaimer} {lbl['privacy_note']}", new_x='LMARGIN', new_y='NEXT')

    return bytes(pdf.output())
