from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import re
import secrets
from fastapi import HTTPException, status

from app.core.ai_security import assistant_rate_limiter
from app.core.config import Settings
from app.services.email_provider import email_provider
from app.services.email_template import SupportedLang, build_login_otp_email
from app.services.otp_store import (
    AtomicVerifyResult,
    OtpChallengeSummary,
    OtpStoreProtocol,
    VerifiedSessionRecord,
    new_challenge_id,
    select_otp_store,
)

# Per-process fallback strictly for local dev/offline unit tests when OTP_HMAC_SECRET is unset.
_DEV_FALLBACK_HMAC_KEY = secrets.token_hex(32)
_OTP_DIGIT_RE = re.compile(r'^\d{6}$')


def mask_email_address(raw_email: str) -> str:
    email = raw_email.strip()
    if '@' not in email:
        return '***'
    local, domain = email.split('@', 1)
    if len(local) <= 1:
        masked_local = f'{local}***'
    elif len(local) == 2:
        masked_local = f'{local[0]}***'
    else:
        masked_local = f'{local[:2]}***{local[-1]}'

    domain_parts = domain.split('.')
    if len(domain_parts) >= 2:
        root = domain_parts[0]
        tld = '.'.join(domain_parts[1:])
        masked_root = f'{root[:2]}***' if len(root) > 2 else f'{root[0]}***'
        return f'{masked_local}@{masked_root}.{tld}'
    return f'{masked_local}@***'


def _effective_hmac_secret(settings: Settings) -> str:
    configured = settings.otp_hmac_secret.strip()
    if configured:
        return configured
    if settings.environment.strip().lower() == 'production':
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='OTP_HMAC_SECRET must be configured on the production server.',
        )
    return _DEV_FALLBACK_HMAC_SECRET


def compute_otp_hmac(
    *,
    settings: Settings,
    user_id: str,
    session_id: str,
    challenge_id: str,
    otp_code: str,
) -> str:
    key = _effective_hmac_secret(settings).encode('utf-8')
    message = f'{user_id}:{session_id}:{challenge_id}:{otp_code}'.encode('utf-8')
    return hmac.new(key, message, hashlib.sha256).hexdigest()


def generate_csprng_six_digit_otp() -> str:
    return f'{secrets.randbelow(1_000_000):06d}'


def hash_client_ip(client_ip: str, settings: Settings) -> str:
    raw = (client_ip or 'unknown').strip()
    return hashlib.sha256(f'{raw}:{_effective_hmac_secret(settings)}'.encode('utf-8')).hexdigest()[:24]


@dataclass(frozen=True)
class CitizenOtpPolicyStatus:
    rollout_mode: str
    email_otp_required: bool
    email_otp_enabled_for_user: bool
    session_verified: bool
    provider_configured: bool
    durable_postgres_configured: bool
    masked_email: str
    email_confirmed: bool
    verified_session: VerifiedSessionRecord | None
    active_challenge: OtpChallengeSummary | None


async def evaluate_citizen_otp_status(
    *,
    settings: Settings,
    user_id: str,
    session_id: str,
    email: str,
    email_confirmed: bool,
    store: OtpStoreProtocol | None = None,
) -> CitizenOtpPolicyStatus:
    mode = settings.email_otp_mode
    masked = mask_email_address(email)

    if mode == 'off':
        return CitizenOtpPolicyStatus(
            rollout_mode='off',
            email_otp_required=False,
            email_otp_enabled_for_user=False,
            session_verified=True,
            provider_configured=settings.is_resend_configured,
            durable_postgres_configured=settings.is_otp_durable_postgres_configured,
            masked_email=masked,
            email_confirmed=email_confirmed,
            verified_session=None,
            active_challenge=None,
        )

    active_store = store or select_otp_store(settings)
    user_enabled = True if mode == 'required' else await active_store.get_user_opt_in(user_id=user_id)
    required = mode == 'required' or (mode == 'optional' and user_enabled)

    if not required:
        return CitizenOtpPolicyStatus(
            rollout_mode=mode,
            email_otp_required=False,
            email_otp_enabled_for_user=user_enabled,
            session_verified=True,
            provider_configured=settings.is_resend_configured,
            durable_postgres_configured=settings.is_otp_durable_postgres_configured,
            masked_email=masked,
            email_confirmed=email_confirmed,
            verified_session=None,
            active_challenge=None,
        )

    if not session_id.strip():
        return CitizenOtpPolicyStatus(
            rollout_mode=mode,
            email_otp_required=True,
            email_otp_enabled_for_user=user_enabled,
            session_verified=False,
            provider_configured=settings.is_resend_configured,
            durable_postgres_configured=settings.is_otp_durable_postgres_configured,
            masked_email=masked,
            email_confirmed=email_confirmed,
            verified_session=None,
            active_challenge=None,
        )

    verified_rec = await active_store.get_verified_session(user_id=user_id, session_id=session_id)
    active_challenge = (
        None
        if verified_rec
        else await active_store.get_active_pending_challenge(user_id=user_id, session_id=session_id)
    )

    return CitizenOtpPolicyStatus(
        rollout_mode=mode,
        email_otp_required=True,
        email_otp_enabled_for_user=user_enabled,
        session_verified=verified_rec is not None,
        provider_configured=settings.is_resend_configured,
        durable_postgres_configured=settings.is_otp_durable_postgres_configured,
        masked_email=masked,
        email_confirmed=email_confirmed,
        verified_session=verified_rec,
        active_challenge=active_challenge,
    )


async def _create_and_send_otp_challenge(
    *,
    settings: Settings,
    active_store: OtpStoreProtocol,
    user_id: str,
    session_id: str,
    email: str,
    client_ip: str,
    language: SupportedLang,
    force_resend: bool,
    enforce_session_bucket: bool,
    idempotency_prefix: str,
) -> tuple[OtpChallengeSummary, bool]:
    existing = await active_store.get_active_pending_challenge(
        user_id=user_id,
        session_id=session_id,
    )
    if existing and not force_resend:
        return existing, False

    now = datetime.now(timezone.utc)
    if existing and force_resend:
        resend_at = datetime.fromisoformat(existing.resend_available_at)
        if resend_at > now:
            wait_sec = max(1, int((resend_at - now).total_seconds() + 0.99))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f'Please wait {wait_sec}s before requesting a new verification code.',
                headers={'Retry-After': str(wait_sec)},
            )

    assistant_rate_limiter.check(f'otp-send:ip:{client_ip}', max_requests=10, window_seconds=300)
    assistant_rate_limiter.check(f'otp-send:user:{user_id}', max_requests=6, window_seconds=300)
    if enforce_session_bucket:
        assistant_rate_limiter.check(f'otp-send:sess:{session_id}', max_requests=5, window_seconds=300)

    otp_code = generate_csprng_six_digit_otp()
    challenge_id = new_challenge_id()
    otp_hmac = compute_otp_hmac(
        settings=settings,
        user_id=user_id,
        session_id=session_id,
        challenge_id=challenge_id,
        otp_code=otp_code,
    )

    summary = await active_store.create_challenge(
        challenge_id=challenge_id,
        user_id=user_id,
        session_id=session_id,
        email_masked=mask_email_address(email),
        otp_hmac=otp_hmac,
        expires_at=now + timedelta(seconds=settings.email_otp_ttl_seconds),
        resend_available_at=now + timedelta(seconds=settings.email_otp_resend_cooldown_seconds),
        max_attempts=settings.email_otp_max_attempts,
        ip_hash=hash_client_ip(client_ip, settings),
    )

    subject, html_body, text_body = build_login_otp_email(
        otp_code=otp_code,
        ttl_seconds=settings.email_otp_ttl_seconds,
        language=language,
    )
    dispatch = await email_provider.send_email(
        settings=settings,
        to_email=email.strip(),
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        idempotency_key=f'{idempotency_prefix}-{challenge_id}',
    )
    if not dispatch.ok:
        await active_store.mark_challenge_invalidated(challenge_id=challenge_id)
        raise HTTPException(
            status_code=dispatch.status_code,
            detail=dispatch.error or 'Verification email could not be delivered.',
        )

    return summary, True


async def issue_login_otp_challenge(
    *,
    settings: Settings,
    user_id: str,
    session_id: str,
    email: str,
    email_confirmed: bool,
    client_ip: str,
    language: SupportedLang = 'en',
    force_resend: bool = False,
    store: OtpStoreProtocol | None = None,
) -> tuple[OtpChallengeSummary, bool]:
    """
    Issues a cryptographically random 6-digit single-use challenge bound to (user_id, session_id),
    stores only the keyed HMAC digest, and dispatches via Resend.
    Returns `(summary, newly_dispatched)`.
    """
    if settings.email_otp_mode == 'off':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Email two-step verification rollout is currently disabled on the server.',
        )

    if not email.strip() or not email_confirmed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='A confirmed registered email address is required for two-step verification.',
        )

    if not session_id.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Authenticated Supabase session identifier missing. Sign in again.',
        )

    return await _create_and_send_otp_challenge(
        settings=settings,
        active_store=store or select_otp_store(settings),
        user_id=user_id,
        session_id=session_id,
        email=email,
        client_ip=client_ip,
        language=language,
        force_resend=force_resend,
        enforce_session_bucket=True,
        idempotency_prefix='otp',
    )


async def issue_opt_in_enrollment_challenge(
    *,
    settings: Settings,
    user_id: str,
    session_id: str,
    email: str,
    email_confirmed: bool,
    client_ip: str,
    language: SupportedLang = 'en',
    force_resend: bool = False,
    store: OtpStoreProtocol | None = None,
) -> tuple[OtpChallengeSummary, bool]:
    """
    Sends a verification OTP to confirm inbox delivery BEFORE enabling optional
    email two-step verification on a citizen account, preventing accidental lockout.
    """
    if settings.email_otp_mode != 'optional':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Self-service two-step enrollment is available only in optional rollout mode.',
        )
    if not email.strip() or not email_confirmed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Please confirm your email address first before enabling two-step verification.',
        )
    if not session_id.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Authenticated session identifier missing. Sign in again.',
        )

    return await _create_and_send_otp_challenge(
        settings=settings,
        active_store=store or select_otp_store(settings),
        user_id=user_id,
        session_id=session_id,
        email=email,
        client_ip=client_ip,
        language=language,
        force_resend=force_resend,
        enforce_session_bucket=False,
        idempotency_prefix='otp-enroll',
    )


async def verify_opt_in_enrollment(
    *,
    settings: Settings,
    user_id: str,
    session_id: str,
    challenge_id: str,
    code: str,
    client_ip: str,
    store: OtpStoreProtocol | None = None,
) -> AtomicVerifyResult:
    if settings.email_otp_mode != 'optional':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Self-service enrollment verification requires optional rollout mode.',
        )
    active_store = store or select_otp_store(settings)
    res = await verify_login_otp_submission(
        settings=settings,
        user_id=user_id,
        session_id=session_id,
        challenge_id=challenge_id,
        code=code,
        client_ip=client_ip,
        store=active_store,
    )
    await active_store.set_user_opt_in(user_id=user_id, enabled=True)
    return res


async def verify_login_otp_submission(
    *,
    settings: Settings,
    user_id: str,
    session_id: str,
    challenge_id: str,
    code: str,
    client_ip: str,
    store: OtpStoreProtocol | None = None,
) -> AtomicVerifyResult:
    if not session_id.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Session identifier missing. Please sign in again.',
        )

    cleaned = re.sub(r'\s+', '', code)
    if not _OTP_DIGIT_RE.match(cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Enter the exact 6-digit numeric verification code.',
        )

    # Server-side rate limiting on verification attempts per IP, account, and session
    assistant_rate_limiter.check(f'otp-verify:ip:{client_ip}', max_requests=20, window_seconds=300)
    assistant_rate_limiter.check(f'otp-verify:user:{user_id}', max_requests=15, window_seconds=300)
    assistant_rate_limiter.check(f'otp-verify:sess:{session_id}', max_requests=10, window_seconds=300)

    active_store = store or select_otp_store(settings)
    digest = compute_otp_hmac(
        settings=settings,
        user_id=user_id,
        session_id=session_id,
        challenge_id=challenge_id.strip(),
        otp_code=cleaned,
    )
    result = await active_store.verify_challenge_atomic(
        challenge_id=challenge_id.strip(),
        user_id=user_id,
        session_id=session_id,
        otp_hmac=digest,
        session_ttl_seconds=settings.email_otp_session_ttl_seconds,
    )

    if result.outcome == 'verified':
        return result

    if result.outcome == 'invalid':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f'Incorrect security code. {result.attempts_remaining} '
                f'attempt{"s" if result.attempts_remaining != 1 else ""} remaining.'
            ),
        )
    if result.outcome == 'expired':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='This security code has expired. Request a fresh six-digit code.',
        )
    if result.outcome == 'exhausted':
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail='Maximum verification attempts exceeded for this code. Request a new code.',
        )
    if result.outcome == 'already_used':
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail='This verification code has already been used.',
        )
    if result.outcome == 'invalidated':
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail='A newer verification code replaced this one. Check your latest email.',
        )
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail='Verification challenge was not found for this active session.',
    )
