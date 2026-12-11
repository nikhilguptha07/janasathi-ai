import type { ApiEnvelope, SupportedLanguage } from '../types'

export interface AiGuidanceRequest {
  prompt: string
  language: SupportedLanguage
  contextRoute: string
}

export interface AiGuidanceResponse {
  reply: string
  engine: 'gemini-via-fastapi' | 'adaption-ai-via-fastapi' | 'phase1-local-preview'
  disclaimer: string
}

/**
 * Reserved orchestration boundary for future Phase 3 Gemini API & Adaption AI
 * integration via Python FastAPI. Intentionally inactive during Phase 2.
 */
export async function requestMultilingualGuidance(
  _payload: AiGuidanceRequest,
): Promise<ApiEnvelope<AiGuidanceResponse>> {
  return {
    ok: false,
    data: null,
    error: 'Gemini API and Adaption AI integration are deferred until after Phase 2.',
    mode: 'phase1-preview',
  }
}
