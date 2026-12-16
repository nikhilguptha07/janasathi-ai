from dataclasses import dataclass
from typing import Any
import httpx
import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.core.config import Settings, get_settings

bearer_scheme = HTTPBearer(auto_error=False)

_jwks_clients: dict[str, PyJWKClient] = {}


@dataclass(frozen=True)
class AuthenticatedCitizen:
    user_id: str
    email: str
    access_token: str
    session_id: str = ''
    email_confirmed: bool = False


def _get_jwks_client(supabase_url: str) -> PyJWKClient:
    jwks_url = f'{supabase_url}/auth/v1/.well-known/jwks.json'
    if jwks_url not in _jwks_clients:
        _jwks_clients[jwks_url] = PyJWKClient(jwks_url, cache_keys=True)
    return _jwks_clients[jwks_url]


def _extract_unverified_session_id(token: str) -> str:
    """
    Safely read `session_id` ONLY after Supabase Auth `/auth/v1/user` or cryptographic
    signature verification has validated the token itself.
    """
    try:
        claims = jwt.decode(token, options={'verify_signature': False})
        return str(claims.get('session_id') or '').strip()
    except jwt.PyJWTError:
        return ''


async def fetch_supabase_auth_user(token: str, settings: Settings) -> dict[str, Any]:
    """
    Authoritatively query Supabase Auth `/auth/v1/user` using the citizen Bearer JWT
    and publishable `apikey` to obtain server-verified email & `email_confirmed_at`.
    Never trusts client-editable `user_metadata` or client headers.
    """
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.get(
                f'{settings.normalized_supabase_url}/auth/v1/user',
                headers={
                    'apikey': settings.effective_supabase_key,
                    'Authorization': f'Bearer {token}',
                },
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Authentication server could not be reached to confirm user email status.',
        ) from exc

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid or expired Supabase access token.',
        )
    return response.json()


async def _verify_via_auth_api(
    token: str,
    settings: Settings,
) -> AuthenticatedCitizen:
    payload = await fetch_supabase_auth_user(token, settings)
    user_id = payload.get('id')
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Token payload missing user identifier.',
        )
    email_confirmed = bool(payload.get('email_confirmed_at') or payload.get('confirmed_at'))
    return AuthenticatedCitizen(
        user_id=str(user_id),
        email=str(payload.get('email') or ''),
        access_token=token,
        session_id=_extract_unverified_session_id(token),
        email_confirmed=email_confirmed,
    )


async def get_current_citizen(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedCitizen:
    if credentials is None or credentials.scheme.lower() != 'bearer':
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Authentication credentials were not provided.',
            headers={'WWW-Authenticate': 'Bearer'},
        )

    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Supabase authentication is not configured on the backend server.',
        )

    token = credentials.credentials
    try:
        header = jwt.get_unverified_header(token)
        alg = str(header.get('alg', ''))

        if alg.startswith('HS') and settings.supabase_jwt_secret.strip():
            decoded = jwt.decode(
                token,
                settings.supabase_jwt_secret.strip(),
                algorithms=[alg],
                audience='authenticated',
            )
        elif alg in {'ES256', 'RS256'}:
            signing_key = _get_jwks_client(settings.normalized_supabase_url).get_signing_key_from_jwt(token)
            decoded = jwt.decode(
                token,
                signing_key.key,
                algorithms=[alg],
                audience='authenticated',
            )
        else:
            return await _verify_via_auth_api(token, settings)

        user_id = decoded.get('sub')
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail='JWT missing subject claim.',
            )
        return AuthenticatedCitizen(
            user_id=str(user_id),
            email=str(decoded.get('email') or ''),
            access_token=token,
            session_id=str(decoded.get('session_id') or '').strip(),
            email_confirmed=False,
        )
    except HTTPException:
        raise
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f'Token verification failed: {exc}',
            headers={'WWW-Authenticate': 'Bearer'},
        ) from exc
    except Exception:
        return await _verify_via_auth_api(token, settings)


async def require_otp_verified_citizen(
    citizen: AuthenticatedCitizen = Depends(get_current_citizen),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedCitizen:
    """
    Session-bound server authorization gate.
    When Email Two-Step Verification is active for this account/rollout mode,
    a valid password JWT alone is rejected (`403`) until the matching
    `(user_id, session_id)` has verified a single-use Email OTP server-side.
    Never trusts client-supplied verification headers, metadata, or flags.
    """
    if settings.email_otp_mode == 'off':
        return citizen

    from app.services.otp_service import evaluate_citizen_otp_status

    otp_status = await evaluate_citizen_otp_status(
        settings=settings,
        user_id=citizen.user_id,
        session_id=citizen.session_id,
        email=citizen.email,
        email_confirmed=citizen.email_confirmed,
    )
    if otp_status.email_otp_required and not otp_status.session_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='EMAIL_OTP_REQUIRED: Verify your six-digit email security code to access private citizen resources.',
        )
    return citizen


async def get_optional_citizen(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedCitizen | None:
    """
    Allows anonymous guest access when no Authorization header is present, while
    enforcing JWT validity and Email Two-Step Verification if Bearer auth is supplied.
    """
    if credentials is None:
        return None
    citizen = await get_current_citizen(credentials=credentials, settings=settings)
    return await require_otp_verified_citizen(citizen=citizen, settings=settings)
