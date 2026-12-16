from dataclasses import dataclass
import httpx
from app.core.config import Settings


@dataclass(frozen=True)
class EmailDispatchResult:
    ok: bool
    provider: str
    message_id: str | None = None
    error: str | None = None
    status_code: int = 200


class ResendEmailProvider:
    """
    Transactional email dispatch strictly through the official Resend HTTPS API.
    Requires server-side RESEND_API_KEY and a verified sender domain in RESEND_FROM_EMAIL.
    Never simulates delivery or logs verification codes.
    """

    async def send_email(
        self,
        *,
        settings: Settings,
        to_email: str,
        subject: str,
        html_body: str,
        text_body: str,
        idempotency_key: str | None = None,
    ) -> EmailDispatchResult:
        api_key = settings.resend_api_key.strip()
        from_email = settings.resend_from_email.strip()

        if not api_key or not from_email:
            return EmailDispatchResult(
                ok=False,
                provider='resend',
                status_code=503,
                error=(
                    'Email verification delivery is not configured on the server '
                    '(RESEND_API_KEY and verified RESEND_FROM_EMAIL are required).'
                ),
            )

        endpoint = f"{settings.resend_base_url.rstrip('/')}/emails"
        headers = {
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json',
        }
        if idempotency_key:
            headers['Idempotency-Key'] = idempotency_key

        payload: dict[str, object] = {
            'from': from_email,
            'to': [to_email],
            'subject': subject,
            'html': html_body,
            'text': text_body,
        }
        if settings.resend_reply_to.strip():
            payload['reply_to'] = settings.resend_reply_to.strip()

        try:
            async with httpx.AsyncClient(timeout=settings.resend_timeout_seconds) as client:
                response = await client.post(endpoint, headers=headers, json=payload)
        except httpx.TimeoutException:
            return EmailDispatchResult(
                ok=False,
                provider='resend',
                status_code=504,
                error='Email delivery provider timed out. Please retry shortly.',
            )
        except httpx.HTTPError:
            return EmailDispatchResult(
                ok=False,
                provider='resend',
                status_code=502,
                error='Unable to reach transactional email provider. Please retry shortly.',
            )

        if response.status_code in (200, 201):
            try:
                body = response.json()
            except ValueError:
                body = {}
            return EmailDispatchResult(
                ok=True,
                provider='resend',
                message_id=str(body.get('id') or ''),
                status_code=200,
            )

        detail_msg = 'Email provider rejected verification delivery.'
        try:
            err_json = response.json()
            raw_msg = str(err_json.get('message') or err_json.get('error') or '').strip()
            if response.status_code in (401, 403):
                detail_msg = (
                    'Email provider rejected server credentials or sender domain verification.'
                )
            elif response.status_code == 429:
                detail_msg = 'Email provider rate limit reached. Please wait briefly before retrying.'
            elif response.status_code == 422 and 'domain' in raw_msg.lower():
                detail_msg = 'Sending domain is not yet verified with Resend.'
        except ValueError:
            pass

        return EmailDispatchResult(
            ok=False,
            provider='resend',
            status_code=502 if response.status_code >= 500 else 503,
            error=detail_msg,
        )


email_provider = ResendEmailProvider()
