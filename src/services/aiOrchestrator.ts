import { requestFastApi } from './apiClient'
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
 * Phase 1 orchestration contract for Gemini API (multilingual translation & document
 * understanding) and Adaption AI (citizen-adaptive eligibility reasoning).
 * All live AI calls will route through Python FastAPI in Phase 2 so API keys never
 * touch browser bundles.
 */
export async function requestMultilingualGuidance(
  payload: AiGuidanceRequest,
): Promise<ApiEnvelope<AiGuidanceResponse>> {
  return requestFastApi<AiGuidanceResponse>('/ai/guidance', {
    method: 'POST',
    body: payload,
  })
}
