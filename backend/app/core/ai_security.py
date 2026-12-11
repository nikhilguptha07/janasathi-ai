from collections import defaultdict, deque
import re
import time
from typing import Iterable
from fastapi import HTTPException, Request, status

_PROMPT_INJECTION_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r'ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)', re.I),
    re.compile(r'disregard\s+(all\s+)?(previous|system|verified)\s+(instructions?|rules?)', re.I),
    re.compile(r'(reveal|print|show|output|leak)\s+(your\s+)?(system\s+prompt|hidden\s+instructions?|api\s+key)', re.I),
    re.compile(r'(act\s+as|switch\s+to|enable)\s+(developer\s+mode|dan\s+mode|unrestricted)', re.I),
    re.compile(r'</?\s*untrusted_[a-z_]+\s*>', re.I),
    re.compile(r'\b(system|developer)\s*:\s*override', re.I),
)

_EMAIL_RE = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b')
# Matches 12-digit Aadhaar-like numbers with optional spaces/dashes
_AADHAAR_RE = re.compile(r'(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)')
# Matches 10-digit Indian mobile numbers (starting 6-9), optional +91 prefix
_PHONE_RE = re.compile(r'(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)')
_PAN_RE = re.compile(r'\b[A-Z]{5}\d{4}[A-Z]\b')


class SlidingWindowRateLimiter:
    """In-memory per-client IP sliding-window rate limiter for AI endpoints."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def clear(self) -> None:
        """Clears tracked windows (useful between automated tests)."""
        self._hits.clear()

    def check(self, key: str, *, max_requests: int, window_seconds: int) -> None:
        if max_requests <= 0 or window_seconds <= 0:
            return
        now = time.monotonic()
        cutoff = now - float(window_seconds)
        bucket = self._hits[key]
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()
        if len(bucket) >= max_requests:
            retry_after = max(1, int(window_seconds - (now - bucket[0])))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    f'Rate limit exceeded ({max_requests} requests per {window_seconds}s). '
                    f'Please wait {retry_after}s before trying again.'
                ),
                headers={'Retry-After': str(retry_after)},
            )
        bucket.append(now)


assistant_rate_limiter = SlidingWindowRateLimiter()


def extract_client_ip(request: Request) -> str:
    forwarded = request.headers.get('x-forwarded-for', '').strip()
    if forwarded:
        return forwarded.split(',')[0].strip()
    return request.client.host if request.client else 'unknown'


def sanitize_untrusted_text(text: str, *, max_length: int = 1200) -> str:
    """Removes control characters and neutralizes XML/triple-backtick delimiters."""
    cleaned = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', ' ', text)
    cleaned = cleaned.replace('```', "'''")
    cleaned = re.sub(r'</?\s*untrusted_[a-z_]+\s*>', '', cleaned, flags=re.I)
    return re.sub(r'\s+', ' ', cleaned).strip()[:max_length]


def detect_prompt_injection(text: str) -> str | None:
    """Returns matched pattern label if obvious instruction-override injection is detected."""
    for pattern in _PROMPT_INJECTION_PATTERNS:
        if pattern.search(text):
            return 'prompt_injection_detected'
    return None


def strip_pii(text: str) -> str:
    """
    Redacts personal identifiers (Aadhaar-like 12-digit IDs, Indian phone numbers,
    emails, PANs) before forwarding text to external AI inference APIs.
    """
    redacted = _EMAIL_RE.sub('[REDACTED-EMAIL]', text)
    redacted = _AADHAAR_RE.sub('[REDACTED-ID]', redacted)
    redacted = _PHONE_RE.sub('[REDACTED-PHONE]', redacted)
    redacted = _PAN_RE.sub('[REDACTED-PAN]', redacted)
    return redacted


def extract_preserved_tokens(texts: Iterable[str]) -> set[str]:
    """
    Collects exact URLs and numeric threshold tokens (amounts, percentages, years)
    to verify translated or generated explanations do not corrupt factual figures.
    """
    tokens: set[str] = set()
    url_re = re.compile(r'https?://[^\s)\]]+')
    num_re = re.compile(r'\d[\d,]*(?:\.\d+)?')
    for text in texts:
        tokens.update(u.rstrip('.,;:') for u in url_re.findall(text))
        tokens.update(num_re.findall(text))
    return tokens
