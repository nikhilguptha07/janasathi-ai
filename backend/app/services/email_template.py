from html import escape
from typing import Literal

SupportedLang = Literal['en', 'te', 'hi']

# Crisp inline geometric Iris mark rendered via table-safe SVG with text fallback
_IRIS_MARK_SVG = (
    '<svg width="28" height="28" viewBox="0 0 64 64" fill="none" '
    'xmlns="http://www.w3.org/2000/svg" role="img" aria-label="JANASATHI AI">'
    '<path d="M32 6C25.5 16 24 25.5 32 34C40 25.5 38.5 16 32 6Z" fill="#F8FAFC"/>'
    '<path d="M13 18.5C13.5 27.5 19.5 34 29 36C26 27 21 21 13 18.5Z" fill="#F8FAFC" fill-opacity="0.78"/>'
    '<path d="M51 18.5C50.5 27.5 44.5 34 35 36C38 27 43 21 51 18.5Z" fill="#F8FAFC" fill-opacity="0.78"/>'
    '<path d="M32 35.5C21.5 36.5 13 43.5 11.5 53C20.5 53 27.5 47 32 38.5C36.5 47 43.5 53 52.5 53C51 43.5 42.5 36.5 32 35.5Z" fill="#047857"/>'
    '<circle cx="32" cy="34.5" r="4.4" fill="#047857"/>'
    '<circle cx="32" cy="34.5" r="2" fill="#F8FAFC"/>'
    '</svg>'
)

_EMAIL_COPY: dict[SupportedLang, dict[str, str]] = {
    'en': {
        'subject': 'JANASATHI AI Security Code — Sign-In Verification',
        'preheader': 'Your one-time six-digit sign-in security code expires in {minutes} minutes.',
        'badge': 'SIGN-IN SECURITY VERIFICATION',
        'heading': 'Verify your sign-in.',
        'intro': (
            'Use this six-digit verification code to complete signing in to your '
            'JANASATHI AI scholarship workspace. This is a login verification code, '
            'not a new account confirmation link.'
        ),
        'code_label': 'SIX-DIGIT VERIFICATION CODE',
        'expiry_note': 'This single-use security code expires in {minutes} minutes.',
        'warning_title': 'Security Warning',
        'warning_body': (
            'Never share this code with anyone, including callers or messages claiming '
            'to be government officials or JANASATHI AI support. Our team will never ask '
            'for your password or verification code.'
        ),
        'unexpected_title': 'Did not try to sign in?',
        'unexpected_body': (
            'If you did not request this login code, ignore this email and change your '
            'account password immediately before signing in again.'
        ),
        'footer_tagline': 'JANASATHI AI · From Complexity to Clarity.',
    },
    'te': {
        'subject': 'JANASATHI AI భద్రతా కోడ్ — సైన్-ఇన్ ధృవీకరణ',
        'preheader': 'మీ 6-అంకెల సైన్-ఇన్ భద్రతా కోడ్ {minutes} నిమిషాల్లో గడువు ముగుస్తుంది.',
        'badge': 'సైన్-ఇన్ భద్రతా ధృవీకరణ',
        'heading': 'మీ గుర్తింపును ధృవీకరించండి.',
        'intro': (
            'మీ JANASATHI AI వర్క్‌స్పేస్‌లోకి సైన్ ఇన్ పూర్తి చేయడానికి కింది ఆరు అంకెల '
            'భద్రతా కోడ్‌ను నమోదు చేయండి. ఇది సైన్-ఇన్ ధృవీకరణ కోడ్ మాత్రమే, కొత్త ఖాతా నిర్ధారణ కాదు.'
        ),
        'code_label': 'ఆరు అంకెల ధృవీకరణ కోడ్',
        'expiry_note': 'ఈ ఒక్కసారి మాత్రమే ఉపయోగించే కోడ్ {minutes} నిమిషాల్లో గడువు ముగుస్తుంది.',
        'warning_title': 'భద్రతా హెచ్చరిక',
        'warning_body': (
            'ఈ కోడ్‌ను ఎవరితోనూ పంచుకోవద్దు. ప్రభుత్వ అధికారులు లేదా JANASATHI AI సిబ్బంది '
            'అని చెప్పుకునే వారికి కూడా మీ కోడ్ లేదా పాస్‌వర్డ్ ఎప్పుడూ చెప్పకండి.'
        ),
        'unexpected_title': 'మీరు సైన్ ఇన్ ప్రయత్నించలేదా?',
        'unexpected_body': (
            'మీరు ఈ లాగిన్ కోడ్‌ను అభ్యర్థించకపోతే, ఈ ఇమెయిల్‌ను విస్మరించి వెంటనే '
            'మీ ఖాతా పాస్‌వర్డ్‌ను మార్చండి.'
        ),
        'footer_tagline': 'JANASATHI AI · సంక్లిష్టత నుండి స్పష్టత వైపు (From Complexity to Clarity.)',
    },
    'hi': {
        'subject': 'JANASATHI AI सुरक्षा कोड — साइन-इन सत्यापन',
        'preheader': 'आपका छह अंकों का साइन-इन सुरक्षा कोड {minutes} मिनट में समाप्त हो जाएगा।',
        'badge': 'साइन-इन सुरक्षा सत्यापन',
        'heading': 'अपनी पहचान सत्यापित करें।',
        'intro': (
            'अपने JANASATHI AI छात्रवृत्ति कार्यक्षेत्र में साइन इन पूरा करने के लिए नीचे दिया गया '
            'छह अंकों का कोड दर्ज करें। यह केवल साइन-इन सत्यापन कोड है, नया खाता पुष्टि लिंक नहीं।'
        ),
        'code_label': 'छह अंकों का सत्यापन कोड',
        'expiry_note': 'यह एकल-उपयोग सुरक्षा कोड {minutes} मिनट में समाप्त हो जाएगा।',
        'warning_title': 'सुरक्षा चेतावनी',
        'warning_body': (
            'यह कोड किसी के साथ साझा न करें—सरकारी अधिकारी या JANASATHI AI सहायता टीम '
            'बताने वाले किसी भी व्यक्ति को भी नहीं। हमारी टीम कभी आपका पासवर्ड या कोड नहीं माँगती।'
        ),
        'unexpected_title': 'क्या आपने साइन इन करने का प्रयास नहीं किया?',
        'unexpected_body': (
            'यदि आपने यह लॉगिन कोड अनुरोधित नहीं किया है, तो इस ईमेल को अनदेखा करें और तुरंत '
            'अपना खाता पासवर्ड बदलें।'
        ),
        'footer_tagline': 'JANASATHI AI · जटिलता से स्पष्टता की ओर (From Complexity to Clarity.)',
    },
}


def build_login_otp_email(
    *,
    otp_code: str,
    ttl_seconds: int = 300,
    language: SupportedLang = 'en',
) -> tuple[str, str, str]:
    """
    Build responsive branded HTML + plain-text email verification payload.
    Contains strictly non-sensitive security guidance and the single-use OTP
    (never Aadhaar, full profile data, or unnecessary PII).
    """
    copy = _EMAIL_COPY.get(language, _EMAIL_COPY['en'])
    minutes = max(1, (ttl_seconds + 59) // 60)
    safe_code = escape(otp_code.strip())
    expiry_text = copy['expiry_note'].format(minutes=minutes)
    preheader = copy['preheader'].format(minutes=minutes)

    html_body = f"""<!DOCTYPE html>
<html lang="{language}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{escape(copy['subject'])}</title>
</head>
<body style="margin:0;padding:0;background-color:#F8FAFC;font-family:'Inter','Plus Jakarta Sans',Arial,sans-serif;color:#0B1528;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">{escape(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
          <!-- Midnight Navy Brand Header -->
          <tr>
            <td style="background-color:#0B1528;padding:22px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px;">{_IRIS_MARK_SVG}</td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:15px;font-weight:700;letter-spacing:0.1em;color:#F8FAFC;line-height:1.2;">JANASATHI AI</div>
                    <div style="font-size:11px;color:#A7F3D0;letter-spacing:0.06em;margin-top:2px;">From Complexity to Clarity.</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Verification Card -->
          <tr>
            <td style="padding:30px 28px 24px 28px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;color:#047857;margin-bottom:8px;">
                {escape(copy['badge'])}
              </div>
              <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.25;color:#0B1528;font-family:Georgia,'Times New Roman',serif;">
                {escape(copy['heading'])}
              </h1>
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.65;color:#334155;">
                {escape(copy['intro'])}
              </p>

              <!-- Six-Digit Code Display -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;border:1px solid #CBD5E1;border-left:4px solid #047857;border-radius:12px;margin-bottom:20px;">
                <tr>
                  <td align="center" style="padding:20px 16px;">
                    <div style="font-size:10px;font-weight:700;letter-spacing:0.16em;color:#047857;margin-bottom:8px;">
                      {escape(copy['code_label'])}
                    </div>
                    <div style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:700;letter-spacing:0.28em;color:#0B1528;line-height:1.15;">
                      {safe_code}
                    </div>
                    <div style="font-size:12px;font-weight:600;color:#475569;margin-top:10px;">
                      {escape(expiry_text)}
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Security Warning -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FEF2F2;border:1px solid #FECACA;border-radius:10px;margin-bottom:14px;">
                <tr>
                  <td style="padding:12px 14px;">
                    <div style="font-size:12px;font-weight:700;color:#991B1B;margin-bottom:4px;">
                      {escape(copy['warning_title'])}
                    </div>
                    <div style="font-size:12px;line-height:1.55;color:#7F1D1D;">
                      {escape(copy['warning_body'])}
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Unexpected Login Guidance -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
                <tr>
                  <td style="padding:12px 14px;">
                    <div style="font-size:12px;font-weight:700;color:#0B1528;margin-bottom:4px;">
                      {escape(copy['unexpected_title'])}
                    </div>
                    <div style="font-size:12px;line-height:1.55;color:#475569;">
                      {escape(copy['unexpected_body'])}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:14px 28px;text-align:center;">
              <div style="font-size:11px;font-weight:600;color:#64748B;">
                {escape(copy['footer_tagline'])}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

    plain_text = (
        f"JANASATHI AI — {copy['badge']}\n"
        f"{copy['heading']}\n\n"
        f"{copy['intro']}\n\n"
        f"{copy['code_label']}: {otp_code.strip()}\n"
        f"{expiry_text}\n\n"
        f"{copy['warning_title']}: {copy['warning_body']}\n\n"
        f"{copy['unexpected_title']} {copy['unexpected_body']}\n\n"
        f"{copy['footer_tagline']}\n"
    )

    return copy['subject'], html_body, plain_text
