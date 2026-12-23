/**
 * Client-side IndexedDB image storage for Milanote clone.
 * 
 * Stores uploaded binary images in IndexedDB instead of localStorage
 * to prevent browser storage quota exhaustion.
 */

const DB_NAME = 'milanote_clone_media_v1'
const DB_VERSION = 1
const STORE_NAME = 'images'

export interface StoredImageRecord {
  id: string
  blob: Blob
  mimeType: string
  fileName?: string
  width?: number
  height?: number
  aspectRatio?: number
  createdAt: number
}

// In-memory cache of object URLs to avoid recreating them and memory leaks
const objectUrlCache = new Map<string, string>()

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment'))
      return
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/**
 * Validates an image file for type and maximum size (15MB)
 */
/**
 * Accepted media types. SVG is excluded: it can carry scripts, and the
 * cloud bucket rejects it until a sanitisation step exists.
 */
export const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'] as const

export const ALLOWED_MEDIA_TYPES = [
  'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-matroska', 'video/avi',
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/m4a', 'audio/webm',
] as const

export function isAllowedImageType(mimeType: string): boolean {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes((mimeType || '').toLowerCase())
}

/**
 * Types the board-assets bucket stores as themselves; keep in step with
 * supabase/storage_media_types_2026-11-26.sql. Anything else is stored as
 * a plain download (application/octet-stream), which browsers never run.
 */
const CLOUD_TYPES = new Set([
  'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif',
  'video/mp4', 'video/webm', 'video/quicktime', 'video/ogg', 'video/x-matroska', 'video/x-msvideo',
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp4', 'audio/x-m4a', 'audio/flac',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'text/csv', 'text/markdown', 'application/rtf',
  'application/zip', 'application/x-zip-compressed',
  'application/octet-stream',
])

/** The type a file is uploaded under: its own when the bucket accepts it, else a plain download */
export function cloudMimeType(mimeType: string): string {
  const lower = (mimeType || '').toLowerCase()
  return CLOUD_TYPES.has(lower) ? lower : 'application/octet-stream'
}

export function isAllowedAssetType(mimeType: string): boolean {
  return CLOUD_TYPES.has((mimeType || '').toLowerCase())
}

const ASSET_EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/ogg': 'ogv',
  'video/quicktime': 'mov',
  'video/x-matroska': 'mkv',
  'video/avi': 'avi',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/aac': 'aac',
  'audio/m4a': 'm4a',
  'audio/webm': 'weba',
}

/**
 * Object path of an asset in the board-assets bucket. Storage RLS reads the
 * board from the first segment, so this format is part of the security model.
 */
export function assetStoragePath(boardId: string, assetId: string, mimeType: string, fileName?: string): string {
  const lower = (mimeType || '').toLowerCase()
  // Known media types use their usual extension; anything else (documents,
  // plain downloads) keeps the file's own (.docx, .pdf, .ai …) when it is simple
  const nameExt = /\.([a-z0-9]{1,8})$/i.exec(fileName ?? '')?.[1]?.toLowerCase()
  const ext =
    ASSET_EXTENSIONS[lower] ||
    nameExt ||
    lower.split('/')[1]?.replace(/[^a-z0-9]/g, '').slice(0, 12) ||
    'bin'
  return `${boardId}/${assetId}.${ext}`
}

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const MAX_SIZE = 15 * 1024 * 1024 // 15MB

  if (!isAllowedImageType(file.type)) {
    return {
      valid: false,
      error:
        file.type.toLowerCase() === 'image/svg+xml'
          ? 'SVG images are not supported yet. Please upload PNG, JPG, WEBP, or GIF.'
          : 'Unsupported image format. Please upload PNG, JPG, WEBP, or GIF.',
    }
  }

  if (file.size > MAX_SIZE) {
    return {
      valid: false,
      error: 'Image is too large. Maximum file size is 15MB.',
    }
  }

  return { valid: true }
}

/**
 * Computes natural dimensions and aspect ratio from a Blob
 */
export function getImageDimensions(blob: Blob): Promise<{ width: number; height: number; aspectRatio: number }> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve({ width: 240, height: 180, aspectRatio: 240 / 180 })
      return
    }

    const url = URL.createObjectURL(blob)
    const img = new Image()

    img.onload = () => {
      const width = img.naturalWidth || 240
      const height = img.naturalHeight || 180
      const aspectRatio = width / (height || 1)
      URL.revokeObjectURL(url)
      resolve({ width, height, aspectRatio })
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve({ width: 240, height: 180, aspectRatio: 240 / 180 })
    }

    img.src = url
  })
}

/**
 * Stores an image blob in IndexedDB and returns metadata
 */
export async function saveImageBlob(
  file: Blob | File,
  fileName?: string
): Promise<{
  assetId: string
  objectUrl: string
  width: number
  height: number
  aspectRatio: number
}> {
  const db = await openDB()
  const assetId = `img_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  const { width, height, aspectRatio } = await getImageDimensions(file)

  const record: StoredImageRecord = {
    id: assetId,
    blob: file,
    mimeType: file.type || 'image/png',
    fileName: fileName || (file as File).name || 'image',
    width,
    height,
    aspectRatio,
    createdAt: Date.now(),
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.put(record)

    request.onsuccess = () => {
      const objectUrl = URL.createObjectURL(file)
      objectUrlCache.set(assetId, objectUrl)
      resolve({
        assetId,
        objectUrl,
        width,
        height,
        aspectRatio,
      })
    }

    request.onerror = () => reject(request.error)
  })
}

/**
 * Retrieves an image Blob from IndexedDB
 */
export async function getImageBlob(assetId: string): Promise<Blob | null> {
  const db = await openDB()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get(assetId)

    request.onsuccess = () => {
      const record = request.result as StoredImageRecord | undefined
      resolve(record ? record.blob : null)
    }

    request.onerror = () => reject(request.error)
  })
}

/**
 * Retrieves or creates a safe Object URL for an asset ID
 */
export async function getImageUrlForAsset(assetId: string): Promise<string | null> {
  if (objectUrlCache.has(assetId)) {
    return objectUrlCache.get(assetId)!
  }

  const blob = await getImageBlob(assetId)
  if (!blob) return null

  const url = URL.createObjectURL(blob)
  objectUrlCache.set(assetId, url)
  return url
}

/**
 * Converts a Blob to a base64 encoded string
 */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      // Node.js test environment fallback
      blob.arrayBuffer().then((buf) => {
        resolve(Buffer.from(buf).toString('base64'))
      }).catch(reject)
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      const dataUrl = reader.result as string
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

/**
 * Converts a base64 encoded string to a Blob
 */
export function base64ToBlob(base64: string, mimeType: string): Blob {
  const rawBase64 = base64.includes(',') ? base64.split(',')[1] : base64
  if (typeof atob === 'undefined') {
    // Node.js environment fallback
    const buf = Buffer.from(rawBase64, 'base64')
    return new Blob([buf], { type: mimeType })
  }

  const byteCharacters = atob(rawBase64)
  const byteNumbers = new Array(byteCharacters.length)
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i)
  }
  const byteArray = new Uint8Array(byteNumbers)
  return new Blob([byteArray], { type: mimeType })
}

/**
 * Restores an image blob into IndexedDB with a new unique asset ID
 */
export async function restoreImageBlob(
  blob: Blob,
  mimeType: string,
  fileName?: string
): Promise<{ assetId: string; objectUrl: string }> {
  const db = await openDB()
  const assetId = `img_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  const { width, height, aspectRatio } = await getImageDimensions(blob)

  const record: StoredImageRecord = {
    id: assetId,
    blob,
    mimeType: mimeType || blob.type || 'image/png',
    fileName: fileName || 'restored-image',
    width,
    height,
    aspectRatio,
    createdAt: Date.now(),
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.put(record)

    request.onsuccess = () => {
      let objectUrl = ''
      if (typeof URL !== 'undefined' && URL.createObjectURL) {
        objectUrl = URL.createObjectURL(blob)
        objectUrlCache.set(assetId, objectUrl)
      }
      resolve({ assetId, objectUrl })
    }

    request.onerror = () => reject(request.error)
  })
}

/**
 * Retrieves all stored image records from IndexedDB for migration or backup
 */
export async function getAllStoredImages(): Promise<StoredImageRecord[]> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return []
  }

  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const store = tx.objectStore(STORE_NAME)
      const request = store.getAll()

      request.onsuccess = () => resolve(request.result || [])
      request.onerror = () => reject(request.error)
    })
  } catch (err) {
    console.warn('[imageStorage] Error reading all images from IndexedDB:', err)
    return []
  }
}

// ---------------------------------------------------------------- audio / video
const MEDIA_LIMITS: Record<'audio' | 'video', number> = {
  audio: 50 * 1024 * 1024,
  video: 200 * 1024 * 1024,
}

/** Validates an audio or video file for the Audio / Video cards */
export function validateMediaFile(file: File, kind: 'audio' | 'video'): { valid: boolean; error?: string } {
  if (!(file.type || '').toLowerCase().startsWith(`${kind}/`)) {
    return { valid: false, error: `Please choose ${kind === 'audio' ? 'an audio' : 'a video'} file.` }
  }
  if (file.size > MEDIA_LIMITS[kind]) {
    return { valid: false, error: `File is too large (max ${MEDIA_LIMITS[kind] / 1024 / 1024}MB).` }
  }
  return { valid: true }
}

/**
 * Stores an audio/video file in the same IndexedDB store as images and
 * returns its id and a blob: URL for this tab. Read it back later with
 * getImageUrlForAsset(assetId), which works for any stored blob.
 */
export async function saveMediaBlob(file: Blob, fileName?: string): Promise<{ assetId: string; objectUrl: string }> {
  const db = await openDB()
  const assetId = `media_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  const record: StoredImageRecord = {
    id: assetId,
    blob: file,
    mimeType: file.type || 'application/octet-stream',
    fileName: fileName || (file as File).name || 'media',
    createdAt: Date.now(),
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const request = tx.objectStore(STORE_NAME).put(record)
    request.onsuccess = () => {
      const objectUrl = URL.createObjectURL(file)
      objectUrlCache.set(assetId, objectUrl)
      resolve({ assetId, objectUrl })
    }
    request.onerror = () => reject(request.error)
  })
}
