import { translateBatch } from './apiClient'
import type { SupportedLanguage } from '../types'

const STORAGE_KEY = 'janasathi_translation_cache_v1'
const memoryCache = new Map<string, string>()

function loadStorageCache(): void {
  if (typeof window === 'undefined' || memoryCache.size > 0) return
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw) as Record<string, string>
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') memoryCache.set(k, v)
    }
  } catch {
    // Ignore storage read errors cleanly
  }
}

function persistStorageCache(): void {
  if (typeof window === 'undefined') return
  try {
    const entries = Array.from(memoryCache.entries()).slice(-300)
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)))
  } catch {
    // Ignore storage quota issues cleanly
  }
}

function cacheKey(language: SupportedLanguage, text: string): string {
  return `${language}::${text}`
}

export interface BatchTranslationResult {
  map: Record<string, string>
  notice: string | null
  providerUsed: string | null
}

/**
 * Translates dynamic scheme descriptions and eligibility explanations into
 * Telugu or Hindi with client + server caching, preserving originals if unavailable.
 */
export async function translateWithCache(
  targetLanguage: SupportedLanguage,
  texts: string[],
  contextHint: string,
  signal?: AbortSignal,
): Promise<BatchTranslationResult> {
  const uniqueTexts = Array.from(new Set(texts.map((t) => t.trim()).filter(Boolean)))
  if (targetLanguage === 'en' || uniqueTexts.length === 0) {
    return {
      map: Object.fromEntries(uniqueTexts.map((t) => [t, t])),
      notice: null,
      providerUsed: null,
    }
  }

  loadStorageCache()
  const resolved: Record<string, string> = {}
  const missing: string[] = []

  for (const text of uniqueTexts) {
    const hit = memoryCache.get(cacheKey(targetLanguage, text))
    if (hit) {
      resolved[text] = hit
    } else {
      missing.push(text)
    }
  }

  if (missing.length === 0) {
    return { map: resolved, notice: null, providerUsed: 'session-cache' }
  }

  let latestNotice: string | null = null
  let providerUsed: string | null = null

  // Process in chunks of 20 matching backend validation caps
  for (let i = 0; i < missing.length; i += 20) {
    if (signal?.aborted) break
    const chunk = missing.slice(i, i + 20)
    const res = await translateBatch(
      { target_language: targetLanguage, texts: chunk, context_hint: contextHint },
      signal,
    )
    if (!res.ok || !res.data) {
      latestNotice = res.error ?? 'Live translation backend unavailable; showing verified source text.'
      for (const item of chunk) {
        resolved[item] = item
      }
      continue
    }
    providerUsed = res.data.provider_used
    if (res.data.notice) latestNotice = res.data.notice
    chunk.forEach((srcText, idx) => {
      const tr = res.data?.translations[idx] || srcText
      resolved[srcText] = tr
      if (tr !== srcText && !res.data?.notice) {
        memoryCache.set(cacheKey(targetLanguage, srcText), tr)
      }
    })
  }

  persistStorageCache()
  return {
    map: resolved,
    notice: latestNotice,
    providerUsed,
  }
}
