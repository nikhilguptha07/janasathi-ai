from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.ai_security import extract_client_ip
from app.core.config import Settings, get_settings
from app.core.security import (
    AuthenticatedCitizen,
    fetch_supabase_auth_user,
    get_current_citizen,
    require_otp_verified_citizen,
)
from app.schemas.models import (
    EmailOtpChallengeIssueResponse,
    EmailOtpChallengeMeta,
    EmailOtpChallengeRequest,
    EmailOtpPreferenceUpdate,
    EmailOtpStatusResponse,
    EmailOtpVerifyRequest,
    EmailOtpVerifyResponse,
)
from app.services.otp_service import (
    evaluate_citizen_otp_status,
    issue_login_otp_challenge,
    issue_opt_in_enrollment_challenge,
    verify_login_otp_submission,
    verify_opt_in_enrollment,
)
from app.services.otp_store import OtpChallengeSummary, select_otp_store

router = APIRouter(prefix='/auth/otp', tags=['Email Two-Step Verification'])


def _to_challenge_meta(summary: OtpChallengeSummary | None) -> EmailOtpChallengeMeta | None:
    if summary is None:
        return None
    return EmailOtpChallengeMeta(
        challenge_id=summary.challenge_id,
        email_masked=summary.email_masked,
        status=summary.status,
        expires_at=summary.expires_at,
        resend_available_at=summary.resend_available_at,
        attempts_used=summary.attempts_used,
        max_attempts=summary.max_attempts,
        attempts_remaining=summary.attempts_remaining,
    )


async def _resolve_authoritative_email_identity(
    citizen: AuthenticatedCitizen,
    settings: Settings,
) -> tuple[str, bool]:
    """
    Reads authoritative server-verified email & `email_confirmed_at` directly from
    Supabase Auth `/auth/v1/user` when Email OTP is active, ignoring user-editable metadata.
    """
    user_payload = await fetch_supabase_auth_user(citizen.access_token, settings)
    confirmed = bool(user_payload.get('email_confirmed_at') or user_payload.get('confirmed_at'))
    auth_email = str(user_payload.get('email') or citizen.email or '').strip()
    return auth_email, confirmed


@router.get('/status', response_model=EmailOtpStatusResponse)
async def get_email_otp_status(
    citizen: AuthenticatedCitizen = Depends(get_current_citizen),
    settings: Settings = Depends(get_settings),
) -> EmailOtpStatusResponse:
    if settings.email_otp_mode != 'off':
        email, confirmed = await _resolve_authoritative_email_identity(citizen, settings)
    else:
        # When rollout is off, inspect confirmation safely if already populated or fetch best-effort
        try:
            email, confirmed = await _resolve_authoritative_email_identity(citizen, settings)
        except HTTPException:
            email, confirmed = citizen.email, citizen.email_confirmed

    state = await evaluate_citizen_otp_status(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        email=email,
        email_confirmed=confirmed,
    )
    return EmailOtpStatusResponse(
        two_factor_method='email_otp' if state.email_otp_required else 'none',
        rollout_mode=settings.email_otp_mode,
        email_otp_required=state.email_otp_required,
        email_otp_enabled_for_user=state.email_otp_enabled_for_user,
        session_verified=state.session_verified,
        provider_configured=state.provider_configured,
        durable_postgres_configured=state.durable_postgres_configured,
        masked_email=state.masked_email,
        email_confirmed=state.email_confirmed,
        session_verified_at=state.verified_session.verified_at if state.verified_session else None,
        session_expires_at=state.verified_session.expires_at if state.verified_session else None,
        active_challenge=_to_challenge_meta(state.active_challenge),
    )


@router.post('/enroll/challenge', response_model=EmailOtpChallengeIssueResponse)
async def start_opt_in_enrollment(
    http_request: Request,
    payload: EmailOtpChallengeRequest,
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> EmailOtpChallengeIssueResponse:
    email, confirmed = await _resolve_authoritative_email_identity(citizen, settings)
    summary, dispatched = await issue_opt_in_enrollment_challenge(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        email=email,
        email_confirmed=confirmed,
        client_ip=extract_client_ip(http_request),
        language=payload.language,
        force_resend=payload.force_resend,
    )
    meta = _to_challenge_meta(summary)
    assert meta is not None
    return EmailOtpChallengeIssueResponse(
        dispatched=dispatched,
        message=(
            'Six-digit confirmation code sent to your registered email. Enter it below to enable protection.'
            if dispatched
            else 'Active confirmation code already issued for this session.'
        ),
        challenge=meta,
    )


@router.post('/enroll/verify', response_model=EmailOtpVerifyResponse)
async def complete_opt_in_enrollment(
    http_request: Request,
    payload: EmailOtpVerifyRequest,
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> EmailOtpVerifyResponse:
    result = await verify_opt_in_enrollment(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        challenge_id=payload.challenge_id,
        code=payload.code,
        client_ip=extract_client_ip(http_request),
    )
    return EmailOtpVerifyResponse(
        verified=True,
        session_expires_at=result.session_expires_at or '',
        message='Email two-step verification is now active for your future sign-ins.',
    )


@router.post('/challenge', response_model=EmailOtpChallengeIssueResponse)
async def request_email_otp_challenge(
    http_request: Request,
    payload: EmailOtpChallengeRequest,
    citizen: AuthenticatedCitizen = Depends(get_current_citizen),
    settings: Settings = Depends(get_settings),
) -> EmailOtpChallengeIssueResponse:
    email, confirmed = await _resolve_authoritative_email_identity(citizen, settings)
    state = await evaluate_citizen_otp_status(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        email=email,
        email_confirmed=confirmed,
    )
    if not state.email_otp_required:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Two-step email verification is not required for this account.',
        )
    if state.session_verified:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail='This session has already completed email two-step verification.',
        )

    summary, dispatched = await issue_login_otp_challenge(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        email=email,
        email_confirmed=confirmed,
        client_ip=extract_client_ip(http_request),
        language=payload.language,
        force_resend=payload.force_resend,
    )
    meta = _to_challenge_meta(summary)
    assert meta is not None
    return EmailOtpChallengeIssueResponse(
        dispatched=dispatched,
        message=(
            'Six-digit security verification code sent to your registered email.'
            if dispatched
            else 'Active verification code already issued for this session.'
        ),
        challenge=meta,
    )


@router.post('/verify', response_model=EmailOtpVerifyResponse)
async def verify_email_otp_code(
    http_request: Request,
    payload: EmailOtpVerifyRequest,
    citizen: AuthenticatedCitizen = Depends(get_current_citizen),
    settings: Settings = Depends(get_settings),
) -> EmailOtpVerifyResponse:
    result = await verify_login_otp_submission(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        challenge_id=payload.challenge_id,
        code=payload.code,
        client_ip=extract_client_ip(http_request),
    )
    return EmailOtpVerifyResponse(
        verified=True,
        session_expires_at=result.session_expires_at or '',
        message='Identity verified. Citizen workspace access unlocked for this session.',
    )


@router.post('/logout-session', status_code=status.HTTP_204_NO_CONTENT)
async def revoke_current_verified_session(
    citizen: AuthenticatedCitizen = Depends(get_current_citizen),
    settings: Settings = Depends(get_settings),
) -> None:
    if settings.email_otp_mode == 'off' or not citizen.session_id.strip():
        return
    store = select_otp_store(settings)
    await store.invalidate_pending_challenges(
        user_id=citizen.user_id,
        session_id=citizen.session_id,
    )
    await store.revoke_session(
        user_id=citizen.user_id,
        session_id=citizen.session_id,
    )


@router.put('/preference', response_model=EmailOtpStatusResponse)
async def update_user_otp_preference(
    payload: EmailOtpPreferenceUpdate,
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> EmailOtpStatusResponse:
    if settings.email_otp_mode == 'off':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Email two-step verification rollout is not enabled yet.',
        )
    if settings.email_otp_mode == 'required' and not payload.enabled:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Two-step verification is mandatory under current security policy and cannot be disabled.',
        )

    email, confirmed = await _resolve_authoritative_email_identity(citizen, settings)
    if payload.enabled and not confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Confirm your email address before enabling two-step verification.',
        )
    if payload.enabled and not settings.is_resend_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Transactional email delivery (Resend) is not yet configured on the server.',
        )

    store = select_otp_store(settings)
    await store.set_user_opt_in(user_id=citizen.user_id, enabled=payload.enabled)
    state = await evaluate_citizen_otp_status(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        email=email,
        email_confirmed=confirmed,
        store=store,
    )
    return EmailOtpStatusResponse(
        two_factor_method='email_otp' if state.email_otp_required else 'none',
        rollout_mode=settings.email_otp_mode,
        email_otp_required=state.email_otp_required,
        email_otp_enabled_for_user=state.email_otp_enabled_for_user,
        session_verified=state.session_verified,
        provider_configured=state.provider_configured,
        durable_postgres_configured=state.durable_postgres_configured,
        masked_email=state.masked_email,
        email_confirmed=state.email_confirmed,
        session_verified_at=state.verified_session.verified_at if state.verified_session else None,
        session_expires_at=state.verified_session.expires_at if state.verified_session else None,
        active_challenge=_to_challenge_meta(state.active_challenge),
    )


@router.post('/enroll/challenge', response_model=EmailOtpChallengeIssueResponse)
async def start_opt_in_enrollment(
    http_request: Request,
    payload: EmailOtpChallengeRequest,
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> EmailOtpChallengeIssueResponse:
    email, confirmed = await _resolve_authoritative_email_identity(citizen, settings)
    summary, dispatched = await issue_opt_in_enrollment_challenge(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        email=email,
        email_confirmed=confirmed,
        client_ip=extract_client_ip(http_request),
        language=payload.language,
        force_resend=payload.force_resend,
    )
    meta = _to_challenge_meta(summary)
    assert meta is not None
    return EmailOtpChallengeIssueResponse(
        dispatched=dispatched,
        message=(
            'Six-digit confirmation code sent to your registered email. Enter it below to enable protection.'
            if dispatched
            else 'Active confirmation code already issued for this session.'
        ),
        challenge=meta,
    )


@router.post('/enroll/verify', response_model=EmailOtpVerifyResponse)
async def complete_opt_in_enrollment(
    http_request: Request,
    payload: EmailOtpVerifyRequest,
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> EmailOtpVerifyResponse:
    result = await verify_opt_in_enrollment(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        challenge_id=payload.challenge_id,
        code=payload.code,
        client_ip=extract_client_ip(http_request),
    )
    return EmailOtpVerifyResponse(
        verified=True,
        session_expires_at=result.session_expires_at or '',
        message='Email two-step verification is now active for your future sign-ins.',
    )
