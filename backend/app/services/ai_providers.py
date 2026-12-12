import asyncio
from dataclasses import dataclass
import random
from typing import Any
import httpx
from app.core.config import Settings


@dataclass(frozen=True)
class AiProviderOutcome:
    ok: bool
    text: str
    provider: str
    model: str
    error_code: str | None = None
    error_message: str | None = None
    prompt_tokens: int | None = None
    output_tokens: int | None = None


def _extract_gemini_text(payload: dict[str, Any]) -> str:
    candidates = payload.get('candidates')
    if not isinstance(candidates, list) or not candidates:
        return ''
    first = candidates[0] if isinstance(candidates[0], dict) else {}
    content = first.get('content') if isinstance(first.get('content'), dict) else {}
    parts = content.get('parts') if isinstance(content.get('parts'), list) else []
    chunks = [
        str(p.get('text') or '')
        for p in parts
        if isinstance(p, dict) and p.get('text') and not p.get('thought')
    ]
    return '\n'.join(chunks).strip()


def _extract_adaption_text(payload: dict[str, Any]) -> str:
    direct = payload.get('output_text')
    if isinstance(direct, str) and direct.strip():
        return direct.strip()
    output_items = payload.get('output')
    if not isinstance(output_items, list):
        return ''
    chunks: list[str] = []
    for item in output_items:
        if not isinstance(item, dict) or item.get('type') not in {'message', None}:
            continue
        content = item.get('content')
        if isinstance(content, str) and content.strip():
            chunks.append(content.strip())
        elif isinstance(content, list):
            for part in content:
                if isinstance(part, dict) and part.get('text'):
                    chunks.append(str(part['text']).strip())
    return '\n'.join(c for c in chunks if c).strip()


async def call_gemini_generate(
    *,
    settings: Settings,
    system_instruction: str,
    contents: list[dict[str, Any]],
    temperature: float = 0.2,
    max_output_tokens: int | None = None,
    response_mime_type: str | None = None,
    timeout_seconds: float | None = None,
) -> AiProviderOutcome:
    """Calls Google Gemini generateContent REST API strictly server-side."""
    api_key = settings.gemini_api_key.strip()
    model = settings.gemini_model.strip() or 'gemini-4-hydrogen'
    if not api_key:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='gemini',
            model=model,
            error_code='missing_key',
            error_message='GEMINI_API_KEY is not configured on the FastAPI server.',
        )

    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
    generation_config: dict[str, Any] = {
        'temperature': temperature,
        'maxOutputTokens': max_output_tokens or settings.ai_max_output_tokens,
    }
    if model.startswith('gemini-3') or model.startswith('gemini-4'):
        generation_config['thinkingConfig'] = {
            'thinkingLevel': settings.gemini_thinking_level.strip().upper() or 'LOW',
            'includeThoughts': False,
        }
    if response_mime_type:
        generation_config['responseMimeType'] = response_mime_type

    body = {
        'system_instruction': {'parts': [{'text': system_instruction}]},
        'contents': contents,
        'generationConfig': generation_config,
    }

    total_attempts = 1 + max(0, settings.gemini_max_retries)
    base_delay = max(0.01, settings.gemini_retry_base_seconds)
    response: httpx.Response | None = None

    try:
        async with httpx.AsyncClient(
            timeout=timeout_seconds or settings.gemini_timeout_seconds
        ) as client:
            for attempt in range(total_attempts):
                response = await client.post(
                    url,
                    headers={
                        'Content-Type': 'application/json',
                        'x-goog-api-key': api_key,
                    },
                    json=body,
                )
                # Retry strictly transient 503 overload on the same pinned model;
                # never switch Gemini models or retry 4xx client/quota errors.
                if response.status_code != 503 or attempt == total_attempts - 1:
                    break
                delay_seconds = base_delay * (2 ** attempt) + random.uniform(0.0, 0.15)
                await asyncio.sleep(delay_seconds)
    except httpx.TimeoutException:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='gemini',
            model=model,
            error_code='timeout',
            error_message='Gemini API request timed out.',
        )
    except httpx.RequestError as exc:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='gemini',
            model=model,
            error_code='network_error',
            error_message=f'Unable to reach Gemini API: {type(exc).__name__}',
        )

    assert response is not None

    if response.status_code in {401, 403}:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='gemini',
            model=model,
            error_code='auth_error',
            error_message='Gemini API authentication failed (verify GEMINI_API_KEY).',
        )
    if response.status_code == 404:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='gemini',
            model=model,
            error_code='model_not_found',
            error_message=f'Gemini model "{model}" was not found. Update GEMINI_MODEL in backend/.env.',
        )
    if response.status_code == 429:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='gemini',
            model=model,
            error_code='quota_exceeded',
            error_message='Gemini API quota or rate limit exceeded.',
        )
    if response.status_code == 503:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='gemini',
            model=model,
            error_code='service_unavailable',
            error_message=(
                f'Gemini model "{model}" returned HTTP 503 (currently unavailable / high demand). '
                'No silent switch to another Gemini model was performed.'
            ),
        )
    if response.status_code >= 400:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='gemini',
            model=model,
            error_code='provider_error',
            error_message=f'Gemini API returned HTTP {response.status_code}.',
        )

    data = response.json()
    text = _extract_gemini_text(data)
    if not text:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='gemini',
            model=model,
            error_code='empty_response',
            error_message='Gemini returned an empty response candidate.',
        )

    usage = data.get('usageMetadata') if isinstance(data.get('usageMetadata'), dict) else {}
    return AiProviderOutcome(
        ok=True,
        text=text,
        provider='gemini',
        model=model,
        prompt_tokens=usage.get('promptTokenCount'),
        output_tokens=usage.get('candidatesTokenCount'),
    )


async def call_adaption_responses(
    *,
    settings: Settings,
    instructions: str,
    input_payload: str | list[dict[str, str]],
    max_output_tokens: int | None = None,
) -> AiProviderOutcome:
    """
    Calls Adaption Labs Responses API (`POST /api/v1/responses` on api.prod.adaptionlabs.ai)
    strictly when ADAPTION_API_KEY is configured on the server.
    """
    api_key = settings.adaption_api_key.strip()
    model = settings.adaption_model.strip() or 'qwen3.5-397b'
    base_url = settings.adaption_base_url.strip().rstrip('/') or 'https://api.prod.adaptionlabs.ai/api/v1'
    if not api_key:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='adaption',
            model=model,
            error_code='missing_key',
            error_message='ADAPTION_API_KEY is not configured on the FastAPI server.',
        )

    url = f'{base_url}/responses'
    body: dict[str, Any] = {
        'model': model,
        'instructions': instructions,
        'input': input_payload,
        'reasoning': {'effort': 'none'},
        'max_output_tokens': max_output_tokens or max(1400, settings.ai_max_output_tokens),
    }

    try:
        async with httpx.AsyncClient(timeout=settings.adaption_timeout_seconds) as client:
            response = await client.post(
                url,
                headers={
                    'Content-Type': 'application/json',
                    'Authorization': f'Bearer {api_key}',
                },
                json=body,
            )
    except httpx.TimeoutException:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='adaption',
            model=model,
            error_code='timeout',
            error_message='Adaption AI API request timed out.',
        )
    except httpx.RequestError as exc:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='adaption',
            model=model,
            error_code='network_error',
            error_message=f'Unable to reach Adaption AI API: {type(exc).__name__}',
        )

    if response.status_code in {401, 403}:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='adaption',
            model=model,
            error_code='auth_error',
            error_message='Adaption AI authentication failed (verify ADAPTION_API_KEY).',
        )
    if response.status_code == 429:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='adaption',
            model=model,
            error_code='quota_exceeded',
            error_message='Adaption AI quota or rate limit exceeded.',
        )
    if response.status_code >= 400:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='adaption',
            model=model,
            error_code='provider_error',
            error_message=f'Adaption AI returned HTTP {response.status_code}.',
        )

    data = response.json()
    text = _extract_adaption_text(data)
    if not text:
        return AiProviderOutcome(
            ok=False,
            text='',
            provider='adaption',
            model=model,
            error_code='empty_response',
            error_message='Adaption AI returned an empty response payload.',
        )

    usage = data.get('usage') if isinstance(data.get('usage'), dict) else {}
    return AiProviderOutcome(
        ok=True,
        text=text,
        provider='adaption',
        model=model,
        prompt_tokens=usage.get('input_tokens'),
        output_tokens=usage.get('output_tokens'),
    )
