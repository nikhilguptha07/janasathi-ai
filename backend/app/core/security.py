from dataclasses import dataclass
import hashlib
import time
from typing import Any
import httpx
import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.core.config import Settings, get_settings

bearer_scheme = HTTPBearer(auto_error=False)

_jwks_clients: dict[str, PyJWKClient] = {}
# Bounded short-TTL cache solely for positive email-confirmed Auth `/auth/v1/user` lookups.
# Unconfirmed tokens are NEVER cached so email verification unlocks immediately.
_confirmed_token_cache: dict[str, tuple[float, bool]] = {}
_CONFIRMED_CACHE_TTL_SECONDS = 45.0
_CONFIRMED_CACHE_MAX_ENTRIES = 512


@dataclass(frozen=True)
class AuthenticatedCitizen:
    user_id: str
    email: str
    access_token: str
    session_id: str = ''
    email_confirmed: bool = False


def clear_auth_verification_cache() -> None:
    """Clear in-memory positive email verification cache (used in tests or logout)."""
    _confirmed_token_cache.clear()


def _get_jwks_client(supabase_url: str) -> PyJWKClient:
    jwks_url = f'{supabase_url}/auth/v1/.well-known/jwks.json'
    if jwks_url not in _jwks_clients:
        _jwks_clients[jwks_url] = PyJWKClient(jwks_url, cache_keys=True)
    return _jwks_clients[jwks_url]


def _token_cache_key(token: str) -> str:
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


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
            detail='Authentication server could not be reached to confirm user email verification status.',
        ) from exc

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid or expired Supabase access token.',
            headers={'WWW-Authenticate': 'Bearer'},
        )
    return response.json()


async def _resolve_confirmed_status(
    *,
    token: str,
    decoded: dict[str, Any],
    settings: Settings,
) -> bool:
    """
    Determine whether the citizen's email address is confirmed cleanly:
    1. If a server-signed top-level claim (`email_confirmed_at`, `confirmed_at`, or `email_confirmed`)
       is explicitly present on the verified token, honor it directly (NEVER read `user_metadata`).
    2. Otherwise query Supabase Auth `/auth/v1/user` authoritatively (caching positive results briefly).
    """
    for claim in ('email_confirmed_at', 'confirmed_at', 'email_confirmed'):
        if claim in decoded:
            return bool(decoded.get(claim))

    cache_key = _token_cache_key(token)
    now = time.monotonic()
    cached = _confirmed_token_cache.get(cache_key)
    if cached and cached[0] > now and cached[1]:
        return True

    user_payload = await fetch_supabase_auth_user(token, settings)
    confirmed = bool(user_payload.get('email_confirmed_at') or user_payload.get('confirmed_at'))
    if confirmed:
        if len(_confirmed_token_cache) >= _CONFIRMED_CACHE_MAX_ENTRIES:
            _confirmed_token_cache.clear()
        _confirmed_token_cache[cache_key] = (now + _CONFIRMED_CACHE_TTL_SECONDS, True)
    else:
        _confirmed_token_cache.pop(cache_key, None)
    return confirmed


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
            headers={'WWW-Authenticate': 'Bearer'},
        )
    email_confirmed = bool(payload.get('email_confirmed_at') or payload.get('confirmed_at'))
    session_id = ''
    try:
        unverified_claims = jwt.decode(token, options={'verify_signature': False})
        session_id = str(unverified_claims.get('session_id') or '').strip()
    except jwt.PyJWTError:
        session_id = ''

    return AuthenticatedCitizen(
        user_id=str(user_id),
        email=str(payload.get('email') or ''),
        access_token=token,
        session_id=session_id,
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
                headers={'WWW-Authenticate': 'Bearer'},
            )
        email_confirmed = await _resolve_confirmed_status(
            token=token,
            decoded=decoded,
            settings=settings,
        )
        return AuthenticatedCitizen(
            user_id=str(user_id),
            email=str(decoded.get('email') or ''),
            access_token=token,
            session_id=str(decoded.get('session_id') or '').strip(),
            email_confirmed=email_confirmed,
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


async def require_verified_citizen(
    citizen: AuthenticatedCitizen = Depends(get_current_citizen),
) -> AuthenticatedCitizen:
    """
    Enforces standard Supabase email confirmation on all protected API routes.
    Unverified citizen accounts (where `email_confirmed_at` / `confirmed_at` is absent)
    are blocked with HTTP 403 `EMAIL_NOT_CONFIRMED`.
    """
    if not citizen.email_confirmed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                'EMAIL_NOT_CONFIRMED: Verify your email address via the confirmation link '
                'sent to your inbox before accessing protected citizen resources.'
            ),
        )
    return citizen


async def get_optional_citizen(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedCitizen | None:
    """
    Preserves anonymous guest access when no Authorization header is supplied,
    while rejecting invalid tokens (401) and unverified email accounts (403)
    if Bearer credentials are provided.
    """
    if credentials is None:
        return None
    citizen = await get_current_citizen(credentials=credentials, settings=settings)
    return await require_verified_citizen(citizen=citizen)
