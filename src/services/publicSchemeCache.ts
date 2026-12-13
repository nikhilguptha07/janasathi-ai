import type { SchemeListApiResponse, VerifiedSchemeDetail } from '../types'

interface CacheEntry<T> {
  data: T
  storedAt: number
}

const TTL_MS = 5 * 60 * 1000
const listCache = new Map<string, CacheEntry<SchemeListApiResponse>>()
const detailCache = new Map<string, CacheEntry<VerifiedSchemeDetail>>()

/**
 * In-memory short-lived cache strictly for public, curated Supabase scheme catalog records.
 * Private citizen data (profiles, bookmarks, progress, documents) is never cached here.
 */
export function getCachedPublicSchemeList(key: string): SchemeListApiResponse | null {
  const hit = listCache.get(key)
  if (!hit) return null
  if (Date.now() - hit.storedAt > TTL_MS) {
    listCache.delete(key)
    return null
  }
  return hit.data
}

export function setCachedPublicSchemeList(key: string, data: SchemeListApiResponse) {
  listCache.set(key, { data, storedAt: Date.now() })
}

export function getCachedPublicSchemeDetail(slug: string): VerifiedSchemeDetail | null {
  const hit = detailCache.get(slug)
  if (!hit) return null
  if (Date.now() - hit.storedAt > TTL_MS) {
    detailCache.delete(slug)
    return null
  }
  return hit.data
}

export function setCachedPublicSchemeDetail(slug: string, data: VerifiedSchemeDetail) {
  detailCache.set(slug, { data, storedAt: Date.now() })
}
