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

/** Signed URL for a stored image, cached until shortly before it expires. */
export async function resolveCloudImageUrl(storagePath: string): Promise<string | null> {
  const cached = signedUrlCache.get(storagePath)
  if (cached && cached.expiresAt > Date.now()) return cached.url

  const url = await getSignedAssetUrl(storagePath, SIGNED_URL_SECONDS)
  if (url) {
    signedUrlCache.set(storagePath, { url, expiresAt: Date.now() + (SIGNED_URL_SECONDS - 60) * 1000 })
  }
  return url
}
