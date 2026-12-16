from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
import hmac
import sqlite3
import threading
import uuid
from typing import Any, Literal, Protocol

import httpx
from fastapi import HTTPException, status

from app.core.config import Settings

ChallengeStatus = Literal['pending', 'verified', 'invalidated', 'exhausted', 'expired']
VerifyOutcome = Literal[
    'verified',
    'invalid',
    'expired',
    'exhausted',
    'already_used',
    'invalidated',
    'not_found',
]
RolloutMode = Literal['off', 'optional', 'required']


@dataclass(frozen=True)
class OtpChallengeSummary:
    challenge_id: str
    email_masked: str
    status: ChallengeStatus
    expires_at: str
    resend_available_at: str
    attempts_used: int
    max_attempts: int
    attempts_remaining: int


@dataclass(frozen=True)
class AtomicVerifyResult:
    outcome: VerifyOutcome
    attempts_remaining: int
    session_expires_at: str | None = None


@dataclass(frozen=True)
class VerifiedSessionRecord:
    user_id: str
    session_id: str
    verified_at: str
    expires_at: str


class OtpStoreProtocol(Protocol):
    async def get_active_pending_challenge(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> OtpChallengeSummary | None: ...

    async def get_latest_challenge(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> OtpChallengeSummary | None: ...

    async def invalidate_pending_challenges(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> None: ...

    async def create_challenge(
        self,
        *,
        challenge_id: str,
        user_id: str,
        session_id: str,
        email_masked: str,
        otp_hmac: str,
        expires_at: datetime,
        resend_available_at: datetime,
        max_attempts: int,
        ip_hash: str,
    ) -> OtpChallengeSummary: ...

    async def mark_challenge_invalidated(self, *, challenge_id: str) -> None: ...

    async def verify_challenge_atomic(
        self,
        *,
        challenge_id: str,
        user_id: str,
        session_id: str,
        otp_hmac: str,
        session_ttl_seconds: int,
    ) -> AtomicVerifyResult: ...

    async def get_verified_session(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> VerifiedSessionRecord | None: ...

    async def revoke_session(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> None: ...

    async def get_user_opt_in(self, *, user_id: str) -> bool: ...

    async def set_user_opt_in(self, *, user_id: str, enabled: bool) -> bool: ...


def _parse_iso(raw: str) -> datetime:
    normalized = raw.strip().replace('Z', '+00:00')
    parsed = datetime.fromisoformat(normalized)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _to_iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat()


def _summary_from_row(row: dict[str, Any]) -> OtpChallengeSummary:
    attempts_used = int(row.get('attempts_used', 0))
    max_attempts = int(row.get('max_attempts', 5))
    return OtpChallengeSummary(
        challenge_id=str(row['id']),
        email_masked=str(row['email_masked']),
        status=row['status'],  # type: ignore[arg-type]
        expires_at=_to_iso(_parse_iso(str(row['expires_at']))),
        resend_available_at=_to_iso(_parse_iso(str(row['resend_available_at']))),
        attempts_used=attempts_used,
        max_attempts=max_attempts,
        attempts_remaining=max(0, max_attempts - attempts_used),
    )


class SqliteOtpStore:
    """
    Durable local SQLite WAL store using BEGIN IMMEDIATE write locks and
    keyed constant-time HMAC verification. Intended strictly for local dev
    and automated verification when PostgreSQL Migration 005/secret key
    are not active; production requires SupabasePostgresOtpStore.
    """

    def __init__(self, db_path: str) -> None:
        self._path = Path(db_path)
        self._path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self._path), timeout=10.0, isolation_level=None)
        conn.row_factory = sqlite3.Row
        conn.execute('PRAGMA journal_mode=WAL;')
        conn.execute('PRAGMA foreign_keys=ON;')
        return conn

    def _init_schema(self) -> None:
        with self._lock:
            conn = self._connect()
            try:
                conn.executescript(
                    """
                    CREATE TABLE IF NOT EXISTS citizen_security_settings (
                      user_id TEXT PRIMARY KEY,
                      email_otp_enabled INTEGER NOT NULL DEFAULT 0,
                      updated_at TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS email_otp_challenges (
                      id TEXT PRIMARY KEY,
                      user_id TEXT NOT NULL,
                      session_id TEXT NOT NULL,
                      email_masked TEXT NOT NULL,
                      otp_hmac TEXT NOT NULL,
                      expires_at TEXT NOT NULL,
                      resend_available_at TEXT NOT NULL,
                      attempts_used INTEGER NOT NULL DEFAULT 0,
                      max_attempts INTEGER NOT NULL DEFAULT 5,
                      status TEXT NOT NULL DEFAULT 'pending',
                      ip_hash TEXT NOT NULL DEFAULT '',
                      created_at TEXT NOT NULL,
                      verified_at TEXT
                    );
                    CREATE INDEX IF NOT EXISTS idx_sqlite_otp_user_session
                      ON email_otp_challenges (user_id, session_id, created_at DESC);
                    CREATE TABLE IF NOT EXISTS citizen_verified_sessions (
                      user_id TEXT NOT NULL,
                      session_id TEXT NOT NULL,
                      verified_at TEXT NOT NULL,
                      expires_at TEXT NOT NULL,
                      revoked_at TEXT,
                      PRIMARY KEY (user_id, session_id)
                    );
                    """
                )
            finally:
                conn.close()

    async def get_active_pending_challenge(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> OtpChallengeSummary | None:
        latest = await self.get_latest_challenge(user_id=user_id, session_id=session_id)
        if not latest or latest.status != 'pending':
            return None
        if _parse_iso(latest.expires_at) <= datetime.now(timezone.utc):
            return None
        return latest

    async def get_latest_challenge(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> OtpChallengeSummary | None:
        with self._lock:
            conn = self._connect()
            try:
                row = conn.execute(
                    """
                    SELECT * FROM email_otp_challenges
                    WHERE user_id = ? AND session_id = ?
                    ORDER BY created_at DESC
                    LIMIT 1
                    """,
                    (user_id, session_id),
                ).fetchone()
                return _summary_from_row(dict(row)) if row else None
            finally:
                conn.close()

    async def invalidate_pending_challenges(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> None:
        with self._lock:
            conn = self._connect()
            try:
                conn.execute('BEGIN IMMEDIATE;')
                conn.execute(
                    """
                    UPDATE email_otp_challenges
                    SET status = 'invalidated'
                    WHERE user_id = ? AND session_id = ? AND status = 'pending'
                    """,
                    (user_id, session_id),
                )
                conn.execute('COMMIT;')
            except Exception:
                conn.execute('ROLLBACK;')
                raise
            finally:
                conn.close()

    async def create_challenge(
        self,
        *,
        challenge_id: str,
        user_id: str,
        session_id: str,
        email_masked: str,
        otp_hmac: str,
        expires_at: datetime,
        resend_available_at: datetime,
        max_attempts: int,
        ip_hash: str,
    ) -> OtpChallengeSummary:
        now_iso = _to_iso(datetime.now(timezone.utc))
        exp_iso = _to_iso(expires_at)
        res_iso = _to_iso(resend_available_at)
        with self._lock:
            conn = self._connect()
            try:
                conn.execute('BEGIN IMMEDIATE;')
                conn.execute(
                    """
                    UPDATE email_otp_challenges
                    SET status = 'invalidated'
                    WHERE user_id = ? AND session_id = ? AND status = 'pending'
                    """,
                    (user_id, session_id),
                )
                conn.execute(
                    """
                    INSERT INTO email_otp_challenges (
                      id, user_id, session_id, email_masked, otp_hmac,
                      expires_at, resend_available_at, attempts_used, max_attempts,
                      status, ip_hash, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'pending', ?, ?)
                    """,
                    (
                        challenge_id,
                        user_id,
                        session_id,
                        email_masked,
                        otp_hmac,
                        exp_iso,
                        res_iso,
                        max_attempts,
                        ip_hash,
                        now_iso,
                    ),
                )
                conn.execute('COMMIT;')
            except Exception:
                conn.execute('ROLLBACK;')
                raise
            finally:
                conn.close()

        return OtpChallengeSummary(
            challenge_id=challenge_id,
            email_masked=email_masked,
            status='pending',
            expires_at=exp_iso,
            resend_available_at=res_iso,
            attempts_used=0,
            max_attempts=max_attempts,
            attempts_remaining=max_attempts,
        )

    async def mark_challenge_invalidated(self, *, challenge_id: str) -> None:
        with self._lock:
            conn = self._connect()
            try:
                conn.execute('BEGIN IMMEDIATE;')
                conn.execute(
                    "UPDATE email_otp_challenges SET status = 'invalidated' WHERE id = ? AND status = 'pending'",
                    (challenge_id,),
                )
                conn.execute('COMMIT;')
            except Exception:
                conn.execute('ROLLBACK;')
                raise
            finally:
                conn.close()

    async def verify_challenge_atomic(
        self,
        *,
        challenge_id: str,
        user_id: str,
        session_id: str,
        otp_hmac: str,
        session_ttl_seconds: int,
    ) -> AtomicVerifyResult:
        now = datetime.now(timezone.utc)
        now_iso = _to_iso(now)
        session_exp_iso = _to_iso(now + timedelta(seconds=max(300, session_ttl_seconds)))

        with self._lock:
            conn = self._connect()
            try:
                conn.execute('BEGIN IMMEDIATE;')
                row = conn.execute(
                    """
                    SELECT * FROM email_otp_challenges
                    WHERE id = ? AND user_id = ? AND session_id = ?
                    """,
                    (challenge_id, user_id, session_id),
                ).fetchone()

                if not row:
                    conn.execute('ROLLBACK;')
                    return AtomicVerifyResult(outcome='not_found', attempts_remaining=0)

                current_status = str(row['status'])
                attempts_used = int(row['attempts_used'])
                max_attempts = int(row['max_attempts'])

                if current_status == 'verified':
                    conn.execute('ROLLBACK;')
                    return AtomicVerifyResult(outcome='already_used', attempts_remaining=0)

                if current_status == 'invalidated':
                    conn.execute('ROLLBACK;')
                    return AtomicVerifyResult(outcome='invalidated', attempts_remaining=0)

                if current_status == 'exhausted' or attempts_used >= max_attempts:
                    if current_status != 'exhausted':
                        conn.execute(
                            "UPDATE email_otp_challenges SET status = 'exhausted' WHERE id = ?",
                            (challenge_id,),
                        )
                        conn.execute('COMMIT;')
                    else:
                        conn.execute('ROLLBACK;')
                    return AtomicVerifyResult(outcome='exhausted', attempts_remaining=0)

                if current_status == 'expired' or _parse_iso(str(row['expires_at'])) <= now:
                    if current_status != 'expired':
                        conn.execute(
                            "UPDATE email_otp_challenges SET status = 'expired' WHERE id = ?",
                            (challenge_id,),
                        )
                        conn.execute('COMMIT;')
                    else:
                        conn.execute('ROLLBACK;')
                    return AtomicVerifyResult(outcome='expired', attempts_remaining=0)

                if not hmac.compare_digest(str(row['otp_hmac']), otp_hmac):
                    next_attempts = attempts_used + 1
                    next_status = 'exhausted' if next_attempts >= max_attempts else 'pending'
                    conn.execute(
                        'UPDATE email_otp_challenges SET attempts_used = ?, status = ? WHERE id = ?',
                        (next_attempts, next_status, challenge_id),
                    )
                    conn.execute('COMMIT;')
                    return AtomicVerifyResult(
                        outcome='exhausted' if next_status == 'exhausted' else 'invalid',
                        attempts_remaining=max(0, max_attempts - next_attempts),
                    )

                updated = conn.execute(
                    """
                    UPDATE email_otp_challenges
                    SET status = 'verified', verified_at = ?
                    WHERE id = ? AND status = 'pending'
                    """,
                    (now_iso, challenge_id),
                )
                if updated.rowcount != 1:
                    conn.execute('ROLLBACK;')
                    return AtomicVerifyResult(outcome='already_used', attempts_remaining=0)

                conn.execute(
                    """
                    INSERT INTO citizen_verified_sessions (
                      user_id, session_id, verified_at, expires_at, revoked_at
                    ) VALUES (?, ?, ?, ?, NULL)
                    ON CONFLICT (user_id, session_id)
                    DO UPDATE SET
                      verified_at = excluded.verified_at,
                      expires_at = excluded.expires_at,
                      revoked_at = NULL
                    """,
                    (user_id, session_id, now_iso, session_exp_iso),
                )
                conn.execute('COMMIT;')
                return AtomicVerifyResult(
                    outcome='verified',
                    attempts_remaining=max(0, max_attempts - attempts_used),
                    session_expires_at=session_exp_iso,
                )
            except Exception:
                try:
                    conn.execute('ROLLBACK;')
                except sqlite3.Error:
                    pass
                raise
            finally:
                conn.close()

    async def get_verified_session(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> VerifiedSessionRecord | None:
        now = datetime.now(timezone.utc)
        with self._lock:
            conn = self._connect()
            try:
                row = conn.execute(
                    """
                    SELECT user_id, session_id, verified_at, expires_at, revoked_at
                    FROM citizen_verified_sessions
                    WHERE user_id = ? AND session_id = ?
                    """,
                    (user_id, session_id),
                ).fetchone()
                if not row or row['revoked_at'] is not None:
                    return None
                if _parse_iso(str(row['expires_at'])) <= now:
                    return None
                return VerifiedSessionRecord(
                    user_id=str(row['user_id']),
                    session_id=str(row['session_id']),
                    verified_at=_to_iso(_parse_iso(str(row['verified_at']))),
                    expires_at=_to_iso(_parse_iso(str(row['expires_at']))),
                )
            finally:
                conn.close()

    async def revoke_session(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> None:
        now_iso = _to_iso(datetime.now(timezone.utc))
        with self._lock:
            conn = self._connect()
            try:
                conn.execute('BEGIN IMMEDIATE;')
                conn.execute(
                    """
                    UPDATE citizen_verified_sessions
                    SET revoked_at = ?
                    WHERE user_id = ? AND session_id = ?
                    """,
                    (now_iso, user_id, session_id),
                )
                conn.execute('COMMIT;')
            except Exception:
                conn.execute('ROLLBACK;')
                raise
            finally:
                conn.close()

    async def get_user_opt_in(self, *, user_id: str) -> bool:
        with self._lock:
            conn = self._connect()
            try:
                row = conn.execute(
                    'SELECT email_otp_enabled FROM citizen_security_settings WHERE user_id = ?',
                    (user_id,),
                ).fetchone()
                return bool(row and row['email_otp_enabled'])
            finally:
                conn.close()

    async def set_user_opt_in(self, *, user_id: str, enabled: bool) -> bool:
        now_iso = _to_iso(datetime.now(timezone.utc))
        val = 1 if enabled else 0
        with self._lock:
            conn = self._connect()
            try:
                conn.execute('BEGIN IMMEDIATE;')
                conn.execute(
                    """
                    INSERT INTO citizen_security_settings (user_id, email_otp_enabled, updated_at)
                    VALUES (?, ?, ?)
                    ON CONFLICT (user_id)
                    DO UPDATE SET
                      email_otp_enabled = excluded.email_otp_enabled,
                      updated_at = excluded.updated_at
                    """,
                    (user_id, val, now_iso),
                )
                conn.execute('COMMIT;')
                return enabled
            except Exception:
                conn.execute('ROLLBACK;')
                raise
            finally:
                conn.close()


class SupabasePostgresOtpStore:
    """
    Production durable PostgreSQL OTP & verified session store via Supabase PostgREST.
    Scoped STRICTLY to internal OTP ledger tables and `verify_email_otp_challenge_atomic` RPC
    which disallow direct PostgREST access from `anon` or `authenticated` roles.
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def _headers(self, *, prefer: str | None = None) -> dict[str, str]:
        secret_key = self._settings.effective_supabase_secret_key
        headers = {
            'apikey': secret_key,
            'Authorization': f'Bearer {secret_key}',
            'Content-Type': 'application/json',
        }
        if prefer:
            headers['Prefer'] = prefer
        return headers

    def _rest(self, path: str) -> str:
        return f'{self._settings.normalized_supabase_url}/rest/v1/{path}'

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, str] | None = None,
        json_body: Any = None,
        prefer: str | None = None,
    ) -> Any:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.request(
                    method,
                    self._rest(path),
                    params=params,
                    json=json_body,
                    headers=self._headers(prefer=prefer),
                )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail='Security verification database is temporarily unreachable.',
            ) from exc

        if response.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f'Security ledger operation failed ({response.status_code}).',
            )
        if not response.text.strip():
            return None
        return response.json()

    async def get_active_pending_challenge(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> OtpChallengeSummary | None:
        latest = await self.get_latest_challenge(user_id=user_id, session_id=session_id)
        if not latest or latest.status != 'pending':
            return None
        if _parse_iso(latest.expires_at) <= datetime.now(timezone.utc):
            return None
        return latest

    async def get_latest_challenge(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> OtpChallengeSummary | None:
        rows = await self._request(
            'GET',
            'email_otp_challenges',
            params={
                'select': 'id,email_masked,status,expires_at,resend_available_at,attempts_used,max_attempts',
                'user_id': f'eq.{user_id}',
                'session_id': f'eq.{session_id}',
                'order': 'created_at.desc',
                'limit': '1',
            },
        )
        if not isinstance(rows, list) or not rows:
            return None
        return _summary_from_row(rows[0])

    async def invalidate_pending_challenges(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> None:
        await self._request(
            'PATCH',
            'email_otp_challenges',
            params={
                'user_id': f'eq.{user_id}',
                'session_id': f'eq.{session_id}',
                'status': 'eq.pending',
            },
            json_body={'status': 'invalidated'},
        )

    async def create_challenge(
        self,
        *,
        challenge_id: str,
        user_id: str,
        session_id: str,
        email_masked: str,
        otp_hmac: str,
        expires_at: datetime,
        resend_available_at: datetime,
        max_attempts: int,
        ip_hash: str,
    ) -> OtpChallengeSummary:
        await self.invalidate_pending_challenges(user_id=user_id, session_id=session_id)
        rows = await self._request(
            'POST',
            'email_otp_challenges',
            json_body={
                'id': challenge_id,
                'user_id': user_id,
                'session_id': session_id,
                'email_masked': email_masked,
                'otp_hmac': otp_hmac,
                'expires_at': _to_iso(expires_at),
                'resend_available_at': _to_iso(resend_available_at),
                'attempts_used': 0,
                'max_attempts': max_attempts,
                'status': 'pending',
                'ip_hash': ip_hash,
            },
            prefer='return=representation',
        )
        if isinstance(rows, list) and rows:
            return _summary_from_row(rows[0])
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Unable to persist verification challenge.',
        )

    async def mark_challenge_invalidated(self, *, challenge_id: str) -> None:
        await self._request(
            'PATCH',
            'email_otp_challenges',
            params={'id': f'eq.{challenge_id}', 'status': 'eq.pending'},
            json_body={'status': 'invalidated'},
        )

    async def verify_challenge_atomic(
        self,
        *,
        challenge_id: str,
        user_id: str,
        session_id: str,
        otp_hmac: str,
        session_ttl_seconds: int,
    ) -> AtomicVerifyResult:
        rows = await self._request(
            'POST',
            'rpc/verify_email_otp_challenge_atomic',
            json_body={
                'p_challenge_id': challenge_id,
                'p_user_id': user_id,
                'p_session_id': session_id,
                'p_otp_hmac': otp_hmac,
                'p_session_ttl_seconds': session_ttl_seconds,
            },
        )
        if isinstance(rows, list) and rows:
            row = rows[0]
            raw_exp = row.get('session_expires_at')
            return AtomicVerifyResult(
                outcome=str(row['outcome']),  # type: ignore[arg-type]
                attempts_remaining=int(row.get('attempts_remaining') or 0),
                session_expires_at=_to_iso(_parse_iso(str(raw_exp))) if raw_exp else None,
            )
        return AtomicVerifyResult(outcome='not_found', attempts_remaining=0)

    async def get_verified_session(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> VerifiedSessionRecord | None:
        now = datetime.now(timezone.utc)
        rows = await self._request(
            'GET',
            'citizen_verified_sessions',
            params={
                'select': 'user_id,session_id,verified_at,expires_at,revoked_at',
                'user_id': f'eq.{user_id}',
                'session_id': f'eq.{session_id}',
                'limit': '1',
            },
        )
        if not isinstance(rows, list) or not rows:
            return None
        row = rows[0]
        if row.get('revoked_at') is not None:
            return None
        if _parse_iso(str(row['expires_at'])) <= now:
            return None
        return VerifiedSessionRecord(
            user_id=str(row['user_id']),
            session_id=str(row['session_id']),
            verified_at=_to_iso(_parse_iso(str(row['verified_at']))),
            expires_at=_to_iso(_parse_iso(str(row['expires_at']))),
        )

    async def revoke_session(
        self,
        *,
        user_id: str,
        session_id: str,
    ) -> None:
        await self._request(
            'PATCH',
            'citizen_verified_sessions',
            params={'user_id': f'eq.{user_id}', 'session_id': f'eq.{session_id}'},
            json_body={'revoked_at': _to_iso(datetime.now(timezone.utc))},
        )

    async def get_user_opt_in(self, *, user_id: str) -> bool:
        rows = await self._request(
            'GET',
            'citizen_security_settings',
            params={'select': 'email_otp_enabled', 'user_id': f'eq.{user_id}', 'limit': '1'},
        )
        return bool(isinstance(rows, list) and rows and rows[0].get('email_otp_enabled'))

    async def set_user_opt_in(self, *, user_id: str, enabled: bool) -> bool:
        rows = await self._request(
            'POST',
            'citizen_security_settings',
            params={'on_conflict': 'user_id'},
            json_body={'user_id': user_id, 'email_otp_enabled': enabled},
            prefer='resolution=merge-duplicates,return=representation',
        )
        if isinstance(rows, list) and rows:
            return bool(rows[0].get('email_otp_enabled'))
        return enabled


_SQLITE_STORES: dict[str, SqliteOtpStore] = {}
_SQLITE_LOCK = threading.Lock()


def select_otp_store(settings: Settings) -> OtpStoreProtocol:
    if settings.is_otp_durable_postgres_configured:
        return SupabasePostgresOtpStore(settings)

    if settings.environment.strip().lower() == 'production':
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                'Email two-step verification requires durable Supabase PostgreSQL ledger '
                'configuration (SUPABASE_SECRET_KEY and Migration 005) in production.'
            ),
        )

    path_key = str(Path(settings.otp_sqlite_path).resolve())
    with _SQLITE_LOCK:
        store = _SQLITE_STORES.get(path_key)
        if store is None:
            store = SqliteOtpStore(path_key)
            _SQLITE_STORES[path_key] = store
        return store


def new_challenge_id() -> str:
    return str(uuid.uuid4())
