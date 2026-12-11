from fastapi import APIRouter, Depends, Request
from app.core.ai_security import assistant_rate_limiter, extract_client_ip
from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedCitizen, get_optional_citizen
from app.schemas.models import (
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantStatusResponse,
    TranslateBatchRequest,
    TranslateBatchResponse,
)
from app.services.rag_assistant import generate_grounded_assistant_response
from app.services.translator import translate_batch_texts

router = APIRouter(prefix='/assistant', tags=['AI Assistant & Multilingual'])


@router.get('/status', response_model=AssistantStatusResponse)
async def get_assistant_status(
    settings: Settings = Depends(get_settings),
) -> AssistantStatusResponse:
    return AssistantStatusResponse(
        gemini_configured=settings.is_gemini_configured,
        gemini_model=settings.gemini_model,
        adaption_configured=settings.is_adaption_configured,
        adaption_model=settings.adaption_model,
        supported_languages=['en', 'te', 'hi'],
        pii_redaction_active=True,
        rate_limit_requests=settings.ai_rate_limit_requests,
        rate_limit_window_seconds=settings.ai_rate_limit_window_seconds,
    )


@router.post('/chat', response_model=AssistantChatResponse)
async def chat_with_assistant(
    http_request: Request,
    payload: AssistantChatRequest,
    _citizen: AuthenticatedCitizen | None = Depends(get_optional_citizen),
    settings: Settings = Depends(get_settings),
) -> AssistantChatResponse:
    """
    Guest and authenticated citizen grounded knowledge assistant.
    Auth is optional, and personal identifiers (name, email, Aadhaar, JWT, user_id)
    are never transmitted to Gemini or Adaption AI.
    """
    client_ip = extract_client_ip(http_request)
    assistant_rate_limiter.check(
        f'chat:{client_ip}',
        max_requests=settings.ai_rate_limit_requests,
        window_seconds=settings.ai_rate_limit_window_seconds,
    )
    return await generate_grounded_assistant_response(settings=settings, request=payload)


@router.post('/translate', response_model=TranslateBatchResponse)
async def translate_scheme_texts(
    http_request: Request,
    payload: TranslateBatchRequest,
    settings: Settings = Depends(get_settings),
) -> TranslateBatchResponse:
    client_ip = extract_client_ip(http_request)
    assistant_rate_limiter.check(
        f'translate:{client_ip}',
        max_requests=settings.ai_rate_limit_requests * 2,
        window_seconds=settings.ai_rate_limit_window_seconds,
    )
    return await translate_batch_texts(
        settings=settings,
        target_language=payload.target_language,
        texts=payload.texts,
        context_hint=payload.context_hint,
    )
