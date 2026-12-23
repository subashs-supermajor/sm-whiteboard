/**
 * Cloud Asset Repository (Storage & Metadata)
 * Phase 2.11 — Authentication & Cloud Database Foundation
 */

import { createClient } from '../supabase/client.ts'
import type { DbBoardAsset } from './cloudTypes.ts'
import { isAllowedAssetType, assetStoragePath } from '../imageStorage.ts'

const BUCKET_NAME = 'board-assets'
const MAX_ASSET_BYTES = 100 * 1024 * 1024
/** Signed URLs are bearer links; keep them short-lived. */
export const SIGNED_URL_SECONDS = 3600

export async function uploadBoardAsset(
  boardId: string,
  assetId: string,
  file: Blob,
  mimeType: string,
  width?: number,
  height?: number,
  fileName?: string
): Promise<{ success: boolean; asset?: DbBoardAsset; signedUrl?: string; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }

  if (!isAllowedAssetType(mimeType)) {
    return { success: false, error: `Asset type ${mimeType || 'unknown'} is not allowed.` }
  }
  if (file.size <= 0 || file.size > MAX_ASSET_BYTES) {
    return { success: false, error: 'File must be between 1 byte and 100MB.' }
  }

  const storagePath = assetStoragePath(boardId, assetId, mimeType, fileName)

  try {
    // 1. Upload to the private board-assets bucket
    // The upload sends the file's own type, so a file stored under another
    // type (a plain download) is re-labelled first
    const body = file.type === mimeType ? file : new Blob([file], { type: mimeType })
    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, body, {
        contentType: mimeType,
        upsert: true,
      })

    if (uploadError) {
      return { success: false, error: uploadError.message }
    }

    // 2. Metadata row. If it is rejected, remove the uploaded object so the
    //    bucket never holds files without a metadata record.
    const { data: assetData, error: dbError } = await supabase
      .from('board_assets')
      .insert({
        id: assetId,
        board_id: boardId,
        storage_path: storagePath,
        mime_type: mimeType.toLowerCase(),
        file_size: file.size,
        width: width || null,
        height: height || null,
      })
      .select('*')
      .single()

    if (dbError || !assetData) {
      await supabase.storage.from(BUCKET_NAME).remove([storagePath])
      return { success: false, error: dbError?.message || 'Failed to record asset metadata.' }
    }

    // 3. Short-lived signed URL for immediate display
    const { data: signedData } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(storagePath, SIGNED_URL_SECONDS)

    return {
      success: true,
      asset: assetData as DbBoardAsset,
      signedUrl: signedData?.signedUrl || undefined,
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown asset upload error'
    return { success: false, error: message }
  }
}

export async function getSignedAssetUrl(
  storagePath: string,
  expiresIn = SIGNED_URL_SECONDS
): Promise<string | null> {
  const supabase = createClient()
  if (!supabase) return null

  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(storagePath, expiresIn)

    if (error || !data) return null
    return data.signedUrl
  } catch {
    return null
  }
}

export async function deleteBoardAsset(
  boardId: string,
  assetId: string,
  storagePath: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }

  try {
    // Delete from storage
    await supabase.storage.from(BUCKET_NAME).remove([storagePath])

    // Delete metadata
    await supabase.from('board_assets').delete().eq('id', assetId)

    return { success: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown asset delete error'
    return { success: false, error: message }
  }
}
