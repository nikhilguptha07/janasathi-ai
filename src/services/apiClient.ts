import { appEnv } from '../config/env'
import type { ApiEnvelope } from '../types'

export interface FastApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  accessToken?: string
}

/**
 * Phase 1 HTTP client boundary prepared for the Phase 2 Python FastAPI backend.
 * In Phase 1, calls gracefully report `phase1-preview` when no backend URL is wired.
 */
export async function requestFastApi<T>(
  path: string,
  options: FastApiRequestOptions = {},
): Promise<ApiEnvelope<T>> {
  if (!appEnv.isPhase2BackendConfigured) {
    return {
      ok: false,
      data: null,
      error: 'FastAPI gateway integration is scheduled for Phase 2.',
      mode: 'phase1-preview',
    }
  }

  const normalizedBase = appEnv.apiBaseUrl.replace(/\/$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  try {
    const response = await fetch(`${normalizedBase}${normalizedPath}`, {
      method: options.method ?? 'GET',
      signal: options.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })

    if (!response.ok) {
      return {
        ok: false,
        data: null,
        error: `Backend responded with status ${response.status}`,
        mode: 'connected',
      }
    }

    const payload = (await response.json()) as T
    return {
      ok: true,
      data: payload,
      mode: 'connected',
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: err instanceof Error ? err.message : 'Network error',
      mode: 'offline',
    }
  }
}
