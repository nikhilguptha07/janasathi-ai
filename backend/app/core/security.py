from dataclasses import dataclass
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


def _get_jwks_client(supabase_url: str) -> PyJWKClient:
    jwks_url = f'{supabase_url}/auth/v1/.well-known/jwks.json'
    if jwks_url not in _jwks_clients:
        _jwks_clients[jwks_url] = PyJWKClient(jwks_url, cache_keys=True)
    return _jwks_clients[jwks_url]


async def _verify_via_auth_api(
    token: str,
    settings: Settings,
) -> AuthenticatedCitizen:
    async with httpx.AsyncClient(timeout=8.0) as client:
        response = await client.get(
            f'{settings.normalized_supabase_url}/auth/v1/user',
            headers={
                'apikey': settings.effective_supabase_key,
                'Authorization': f'Bearer {token}',
            },
        )
    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid or expired Supabase access token.',
        )
    payload = response.json()
    user_id = payload.get('id')
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Token payload missing user identifier.',
        )
    return AuthenticatedCitizen(
        user_id=str(user_id),
        email=str(payload.get('email') or ''),
        access_token=token,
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


async def get_optional_citizen(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedCitizen | None:
    """
    Allows guest access when no Authorization header is present, while strictly
    validating Bearer tokens if provided.
    """
    if credentials is None:
        return None
    return await get_current_citizen(credentials=credentials, settings=settings)
