import type {
  ApiEnvelope,
  AssistantChatPayload,
  AssistantChatResponse,
} from '../types'
import { sendAssistantMessage } from './apiClient'

/**
 * Orchestrates multilingual RAG & explanation queries via Python FastAPI.
 * AI provider keys never exist in frontend code.
 */
export async function requestMultilingualGuidance(
  payload: AssistantChatPayload,
  accessToken?: string,
  signal?: AbortSignal,
): Promise<ApiEnvelope<AssistantChatResponse>> {
  return sendAssistantMessage(payload, accessToken, signal)
}
