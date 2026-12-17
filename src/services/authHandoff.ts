import type { Session } from '@supabase/supabase-js'

export const AUTH_HANDOFF_CHANNEL = 'janasathi_auth_handoff_v1'
export const AUTH_HANDOFF_STORAGE_KEY = 'janasathi_auth_confirmed_signal'

export type AuthHandoffMessage =
  | {
      type: 'EMAIL_CONFIRMED_PING'
      requestId: string
      senderTabId: string
      session?: Session | null
    }
  | {
      type: 'ORIGINAL_TAB_ACK'
      requestId: string
      responderTabId: string
    }

export function createHandoffChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof window.BroadcastChannel === 'undefined') {
    return null
  }
  try {
    return new window.BroadcastChannel(AUTH_HANDOFF_CHANNEL)
  } catch {
    return null
  }
}

/**
 * Notify any already-open JANASATHI AI tab (e.g. `/login` or `/register`) that email confirmation
 * succeeded, and wait briefly to see whether an original tab took over navigation to `/dashboard`.
 */
export function notifyOriginalTabAndAwaitHandoff(
  senderTabId: string,
  session: Session | null,
  timeoutMs = 260,
): Promise<boolean> {
  if (typeof window === 'undefined') {
    return Promise.resolve(false)
  }

  try {
    window.localStorage.setItem(AUTH_HANDOFF_STORAGE_KEY, String(Date.now()))
  } catch {
    // Ignore storage quota restrictions
  }

  const channel = createHandoffChannel()
  if (!channel) {
    return Promise.resolve(false)
  }

  const requestId = `${senderTabId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  return new Promise<boolean>((resolve) => {
    let settled = false
    const finish = (acked: boolean) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      try {
        channel.close()
      } catch {
        // Ignore close errors
      }
      resolve(acked)
    }

    const timer = window.setTimeout(() => finish(false), timeoutMs)

    channel.onmessage = (event: MessageEvent<AuthHandoffMessage>) => {
      const msg = event.data
      if (msg?.type === 'ORIGINAL_TAB_ACK' && msg.requestId === requestId) {
        finish(true)
      }
    }

    try {
      channel.postMessage({
        type: 'EMAIL_CONFIRMED_PING',
        requestId,
        senderTabId,
        session,
      } satisfies AuthHandoffMessage)
    } catch {
      finish(false)
    }
  })
}
