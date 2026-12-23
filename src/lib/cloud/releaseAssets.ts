/**
 * Cards that left the Trash for good give up their uploaded files. The
 * server removes a file only once no card anywhere uses it, so shared files
 * (duplicates, a picture's original) are safe. It waits a little first, so
 * the cards' deletion has reached the cloud before the check.
 */
import type { CanvasElement } from '@/types/elements'

const WAIT_MS = 20_000

/** Every cloud file id in the cards' content, wherever it sits */
function cloudAssetIds(elements: CanvasElement[]): string[] {
  const ids = new Set<string>()
  const walk = (v: unknown) => {
    if (!v || typeof v !== 'object') return
    if (Array.isArray(v)) return v.forEach(walk)
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (k === 'cloudAssetId' && typeof val === 'string') ids.add(val)
      else walk(val)
    }
  }
  elements.forEach((el) => walk(el.content))
  return [...ids]
}

export function releaseCardFiles(elements: CanvasElement[]) {
  if (typeof window === 'undefined') return
  const assetIds = cloudAssetIds(elements)
  if (assetIds.length === 0) return
  setTimeout(() => {
    void fetch('/api/assets/release', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assetIds }),
      keepalive: true,
    }).catch(() => {
      // offline: the admin's "Clean up unused files" catches what is left
    })
  }, WAIT_MS)
}
