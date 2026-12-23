/**
 * Cloud side of image cards.
 *
 * Images are always saved to IndexedDB first (fast, works offline). When a
 * cloud session is active they are also uploaded to the private
 * board-assets bucket under "<boardId>/<assetId>.<ext>", so other devices
 * and collaborators can load them through a short-lived signed URL.
 */

import { generateId } from '../persistence.ts'
import { uploadBoardAsset, getSignedAssetUrl, SIGNED_URL_SECONDS } from './assetRepository.ts'
import { cloudMimeType } from '../imageStorage.ts'
import { syncService } from './syncService.ts'

/** On a shared board opened through an editor link, uploads go to that board */
let sharedEditing = false
export function setSharedEditingUploads(on: boolean): void {
  sharedEditing = on
}

export type CloudImageUpload =
  | { uploaded: true; cloudAssetId: string; storagePath: string; signedUrl?: string }
  | { uploaded: false; error?: string }

export async function uploadImageToCloudIfActive(
  boardId: string,
  file: Blob,
  dims: { width?: number; height?: number } = {},
  /** Name and type of a document (its extension is kept when the type is not a known one) */
  meta: { fileName?: string; mimeType?: string } = {}
): Promise<CloudImageUpload> {
  if (!syncService.isActive() && !sharedEditing) return { uploaded: false }

  // Storage policies check the board, so it must exist in the cloud first
  // (a board created moments ago may still be waiting in the sync queue).
  if (syncService.isActive()) await syncService.flush()

  const cloudAssetId = generateId()
  const mimeType = cloudMimeType(file.type || meta.mimeType || '')
  const res = await uploadBoardAsset(boardId, cloudAssetId, file, mimeType, dims.width, dims.height, meta.fileName)
  if (!res.success || !res.asset) {
    return { uploaded: false, error: res.error || 'Upload failed' }
  }
  if (res.signedUrl) {
    signedUrlCache.set(res.asset.storage_path, {
      url: res.signedUrl,
      expiresAt: Date.now() + (SIGNED_URL_SECONDS - 60) * 1000,
    })
  }
  return { uploaded: true, cloudAssetId, storagePath: res.asset.storage_path, signedUrl: res.signedUrl }
}

export const uploadMediaToCloudIfActive = uploadImageToCloudIfActive

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>()
const pendingBatch = new Map<string, Array<(url: string | null) => void>>()
let batchTimer: ReturnType<typeof setTimeout> | null = null

async function flushSignBatch(): Promise<void> {
  batchTimer = null
  const entries = Array.from(pendingBatch.entries())
  pendingBatch.clear()
  if (entries.length === 0) return

  const paths = entries.map(([p]) => p)
  let urls: Record<string, string> = {}
  try {
    const res = await fetch('/api/assets/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storagePaths: paths }),
    })
    if (res.ok) {
      const data = (await res.json()) as { urls?: Record<string, string> }
      urls = data.urls ?? {}
    }
  } catch {
    // ignore network errors
  }

  for (const [path, resolvers] of entries) {
    const signed = urls[path] || null
    if (signed) {
      signedUrlCache.set(path, {
        url: signed,
        expiresAt: Date.now() + (SIGNED_URL_SECONDS - 60) * 1000,
      })
    }
    for (const resolve of resolvers) resolve(signed)
  }
}

function requestServerSignedUrl(storagePath: string): Promise<string | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    const list = pendingBatch.get(storagePath)
    if (list) list.push(resolve)
    else pendingBatch.set(storagePath, [resolve])
    if (!batchTimer) {
      batchTimer = setTimeout(() => void flushSignBatch(), 15)
    }
  })
}

/** Signed URL for a stored image, cached until shortly before it expires. */
export async function resolveCloudImageUrl(storagePath: string): Promise<string | null> {
  const cached = signedUrlCache.get(storagePath)
  if (cached && cached.expiresAt > Date.now()) return cached.url

  const url = (await getSignedAssetUrl(storagePath, SIGNED_URL_SECONDS)) ?? (await requestServerSignedUrl(storagePath))
  if (url) {
    signedUrlCache.set(storagePath, { url, expiresAt: Date.now() + (SIGNED_URL_SECONDS - 60) * 1000 })
  }
  return url
}
