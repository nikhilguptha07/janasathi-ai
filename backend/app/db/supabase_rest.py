from typing import Any
import httpx
from fastapi import HTTPException, status
from app.core.config import Settings


class SupabaseRestClient:
    """
    Lightweight async PostgREST client for Supabase.
    Never uses service_role keys; forwards the citizen's Bearer JWT so
    PostgreSQL Row Level Security (RLS) is enforced on every user query.
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    @property
    def is_configured(self) -> bool:
        return self._settings.is_supabase_configured

    def _rest_url(self, table: str) -> str:
        return f'{self._settings.normalized_supabase_url}/rest/v1/{table}'

    def _headers(
        self,
        *,
        user_token: str | None = None,
        prefer: str | None = None,
    ) -> dict[str, str]:
        anon_key = self._settings.supabase_anon_key.strip()
        bearer = user_token or anon_key
        headers = {
            'apikey': anon_key,
            'Authorization': f'Bearer {bearer}',
            'Content-Type': 'application/json',
        }
        if prefer:
            headers['Prefer'] = prefer
        return headers

    async def ping_database(self) -> bool:
        if not self.is_configured:
            return False
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(
                    self._rest_url('official_sources'),
                    params={'select': 'id', 'limit': '1'},
                    headers=self._headers(),
                )
            return response.status_code == 200
        except httpx.HTTPError:
            return False

    async def select(
        self,
        table: str,
        *,
        params: dict[str, str],
        user_token: str | None = None,
    ) -> list[dict[str, Any]]:
        if not self.is_configured:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail='Supabase is not configured on the backend server.',
            )
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                self._rest_url(table),
                params=params,
                headers=self._headers(user_token=user_token),
            )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=response.status_code,
                detail=f'Supabase query failed ({response.status_code}).',
            )
        data = response.json()
        return data if isinstance(data, list) else []

    async def upsert(
        self,
        table: str,
        *,
        payload: dict[str, Any],
        user_token: str,
        on_conflict: str,
    ) -> dict[str, Any]:
        if not self.is_configured:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail='Supabase is not configured on the backend server.',
            )
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                self._rest_url(table),
                params={'on_conflict': on_conflict},
                json=payload,
                headers=self._headers(
                    user_token=user_token,
                    prefer='resolution=merge-duplicates,return=representation',
                ),
            )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=response.status_code,
                detail=f'Supabase upsert failed ({response.status_code}).',
            )
        rows = response.json()
        if isinstance(rows, list) and rows:
            return rows[0]
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail='Supabase upsert returned an empty response.',
        )

    async def delete(
        self,
        table: str,
        *,
        params: dict[str, str],
        user_token: str,
    ) -> int:
        if not self.is_configured:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail='Supabase is not configured on the backend server.',
            )
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.delete(
                self._rest_url(table),
                params=params,
                headers=self._headers(
                    user_token=user_token,
                    prefer='return=representation',
                ),
            )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=response.status_code,
                detail=f'Supabase delete failed ({response.status_code}).',
            )
        rows = response.json()
        return len(rows) if isinstance(rows, list) else 0
