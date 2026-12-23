'use client'

const WEBHOOK_STORAGE_KEY = 'milanote_zapier_webhook_url'

export function getWebhookUrl(): string {
  if (typeof window === 'undefined') return ''
  return localStorage.getItem(WEBHOOK_STORAGE_KEY) || ''
}

export function setWebhookUrl(url: string): void {
  if (typeof window === 'undefined') return
  if (!url.trim()) {
    localStorage.removeItem(WEBHOOK_STORAGE_KEY)
  } else {
    localStorage.setItem(WEBHOOK_STORAGE_KEY, url.trim())
  }
}

export async function triggerWebhook(
  event: 'card_created' | 'card_updated' | 'card_deleted' | 'test',
  payload: Record<string, unknown>
): Promise<boolean> {
  const url = getWebhookUrl()
  if (!url) return false

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event,
        payload,
        source: 'milanote_clone',
        timestamp: new Date().toISOString(),
      }),
    })
    return res.ok
  } catch (err) {
    console.warn('[webhook] Failed to dispatch webhook:', err)
    return false
  }
}
