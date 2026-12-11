import re
from fastapi import HTTPException, status
from app.core.ai_security import detect_prompt_injection, strip_pii

MAX_DOCUMENT_BYTES = 10 * 1024 * 1024  # 10 MB strict ceiling per file
MAX_BATCH_FILES = 8

ALLOWED_MIME_BY_EXTENSION: dict[str, set[str]] = {
    '.pdf': {'application/pdf'},
    '.jpg': {'image/jpeg'},
    '.jpeg': {'image/jpeg'},
    '.png': {'image/png'},
}

SUPPORTED_DOCUMENT_MIME_TYPES: frozenset[str] = frozenset(
    {'application/pdf', 'image/jpeg', 'image/png'}
)


def validate_document_signature(
    *,
    filename: str,
    declared_content_type: str | None,
    raw_bytes: bytes,
) -> str:
    """
    Validates upload size (<= 10 MB), file extension, declared MIME type,
    and binary magic signature without trusting client headers alone.
    Returns canonical MIME type ('application/pdf' | 'image/jpeg' | 'image/png').
    """
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'Uploaded file "{filename}" is empty.',
        )

    if len(raw_bytes) > MAX_DOCUMENT_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f'File "{filename}" exceeds the 10 MB size limit.',
        )

    lower_name = (filename or '').strip().lower()
    ext = ''
    for candidate_ext in ALLOWED_MIME_BY_EXTENSION:
        if lower_name.endswith(candidate_ext):
            ext = candidate_ext
            break

    if not ext:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f'Unsupported file extension for "{filename}". '
                'Only PDF, JPG, JPEG, and PNG documents are accepted.'
            ),
        )

    allowed_mimes = ALLOWED_MIME_BY_EXTENSION[ext]
    if declared_content_type:
        norm_mime = declared_content_type.split(';', 1)[0].strip().lower()
        if norm_mime and norm_mime != 'application/octet-stream' and norm_mime not in allowed_mimes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'Declared content type "{norm_mime}" does not match "{ext}" extension for "{filename}".',
            )

    if ext == '.pdf':
        header = raw_bytes[:16].lstrip()
        if not header.startswith(b'%PDF-') or b'%%EOF' not in raw_bytes[-2048:]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'File "{filename}" does not carry a valid PDF signature (%PDF- / %%EOF).',
            )
        return 'application/pdf'

    if ext == '.png':
        if not raw_bytes.startswith(b'\x89PNG\r\n\x1a\n') or b'IHDR' not in raw_bytes[:64] or b'IEND' not in raw_bytes[-64:]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f'File "{filename}" does not carry a valid PNG file signature.',
            )
        return 'image/png'

    # JPG / JPEG
    if not raw_bytes.startswith(b'\xff\xd8\xff') or b'\xff\xd9' not in raw_bytes[4:]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f'File "{filename}" does not carry a valid JPEG file signature.',
        )
    return 'image/jpeg'


def sanitize_extracted_metadata_text(text: str | None, *, max_length: int = 180) -> str | None:
    """
    Sanitizes extracted document field text to prevent stored prompt injection
    and strips accidental PII (Aadhaar/phone/email/PAN).
    """
    if text is None:
        return None
    cleaned = re.sub(r'[\x00-\x1f\x7f]', ' ', str(text)).strip()
    if not cleaned:
        return None
    if detect_prompt_injection(cleaned):
        return 'Flagged for manual verification (suspicious embedded text).'
    redacted = strip_pii(cleaned)
    return re.sub(r'\s+', ' ', redacted).strip()[:max_length]
