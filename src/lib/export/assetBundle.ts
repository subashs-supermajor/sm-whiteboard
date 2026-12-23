/**
 * "Download all images and files": collects the image, audio, video and document files
 * used on a board (optionally its sub-boards) and zips them.
 *
 * Files stored on this device (IndexedDB) are always included. Images that
 * only exist as web links are fetched; servers that block cross-site
 * downloads are skipped and reported.
 */

import type { Board } from '../../types/board.ts'
import type { CanvasElement } from '../../types/elements.ts'
import { getImageBlob } from '../imageStorage.ts'
import { resolveCloudImageUrl } from '../cloud/imageAssets.ts'
import { createZip, type ZipEntry } from './zip.ts'

export interface BundleItem {
  elementId: string
  boardId: string
  kind: 'image' | 'audio' | 'video' | 'file'
  name: string
  /** IndexedDB asset id (device copy) */
  assetId?: string
  /** Cloud storage path */
  storagePath?: string
  /** Remote or data URL */
  url?: string
}

const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
}

function boardIdsIn(rootId: string, boards: Record<string, Board>, includeSubBoards: boolean): Set<string> {
  const ids = new Set([rootId])
  if (!includeSubBoards) return ids
  let grew = true
  while (grew) {
    grew = false
    for (const b of Object.values(boards)) {
      if (b.parentId && ids.has(b.parentId) && !ids.has(b.id)) {
        ids.add(b.id)
        grew = true
      }
    }
  }
  return ids
}

/** Pure: which files a board's bundle would contain */
export function listBundleItems(
  boardId: string,
  boards: Record<string, Board>,
  elements: Record<string, CanvasElement>,
  includeSubBoards: boolean
): BundleItem[] {
  const ids = boardIdsIn(boardId, boards, includeSubBoards)
  const items: BundleItem[] = []
  for (const el of Object.values(elements)) {
    if (!ids.has(el.boardId)) continue
    const c = el.content as unknown as Record<string, unknown>
    const str = (v: unknown) => (typeof v === 'string' ? v : '')
    const remote = (u: string) => (/^https?:\/\//i.test(u) ? u : undefined)
    const folder = includeSubBoards && el.boardId !== boardId ? `${boards[el.boardId]?.title || 'Board'}/` : ''
    if (el.type === 'image') {
      const assetId = str(c.assetId) || undefined
      const storagePath = str(c.storagePath) || undefined
      const url = str(c.imageUrl) || undefined
      if (assetId || storagePath || url) {
        items.push({
          elementId: el.id,
          boardId: el.boardId,
          kind: 'image',
          name: `${folder}${str(c.caption) || 'image'}`,
          assetId,
          storagePath,
          url,
        })
      }
    } else if (el.type === 'audio' || el.type === 'video') {
      const assetId = str(c.assetId) || undefined
      const storagePath = str(c.storagePath) || undefined
      const url = str(c.url) || undefined
      const isEmbed = url && /youtu\.?be|vimeo\.com/i.test(url)
      if (assetId || storagePath || (url && !isEmbed)) {
        items.push({
          elementId: el.id,
          boardId: el.boardId,
          kind: el.type,
          name: `${folder}${str(c.title) || el.type}`,
          assetId,
          storagePath,
          url,
        })
      }
    } else if (el.type === 'file') {
      const assetId = str(c.assetId) || undefined
      const storagePath = str(c.storagePath) || undefined
      const url = str(c.url) || undefined
      if (assetId || storagePath || url) {
        items.push({
          elementId: el.id,
          boardId: el.boardId,
          kind: 'file',
          name: `${folder}${str(c.fileName) || 'file'}`,
          assetId,
          storagePath,
          url,
        })
      }
    }
  }
  return items
}

/** Total size of the files already stored on this device (exact) */
export async function measureLocalBundle(items: BundleItem[]): Promise<{ bytes: number; remote: number }> {
  let bytes = 0
  let remote = 0
  for (const it of items) {
    if (it.assetId) {
      const blob = await getImageBlob(it.assetId).catch(() => null)
      if (blob) {
        bytes += blob.size
        continue
      }
    }
    if (it.url) remote++
  }
  return { bytes, remote }
}

export async function buildAssetZip(
  items: BundleItem[]
): Promise<{ zip: Uint8Array; included: number; skipped: string[] }> {
  const entries: ZipEntry[] = []
  const skipped: string[] = []
  for (const it of items) {
    let blob: Blob | null = null
    if (it.assetId) {
      blob = await getImageBlob(it.assetId).catch(() => null)
    }
    if (!blob && it.storagePath) {
      try {
        const cloudUrl = await resolveCloudImageUrl(it.storagePath)
        if (cloudUrl) {
          const res = await fetch(cloudUrl)
          if (res.ok) blob = await res.blob()
        }
      } catch {}
    }
    if (!blob && it.url) {
      if (it.url.startsWith('data:')) {
        try {
          const commaIdx = it.url.indexOf(',')
          const header = it.url.slice(0, commaIdx)
          const base64 = it.url.slice(commaIdx + 1)
          const mime = header.match(/:(.*?);/)?.[1] || 'application/octet-stream'
          const raw = atob(base64)
          const bytes = new Uint8Array(raw.length)
          for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
          blob = new Blob([bytes], { type: mime })
        } catch {
          blob = null
        }
      } else {
        try {
          const res = await fetch(it.url, { mode: 'cors', credentials: 'omit' })
          if (res.ok) blob = await res.blob()
        } catch {
          blob = null
        }
      }
    }
    if (!blob) {
      skipped.push(it.name)
      continue
    }
    // Documents keep their own name and extension ("Budget.xlsx")
    if (it.kind === 'file' && /\.[a-z0-9]{1,8}$/i.test(it.name)) {
      entries.push({ name: it.name, data: new Uint8Array(await blob.arrayBuffer()) })
      continue
    }
    const type = (blob.type || '').toLowerCase().split(';')[0]
    const ext = EXT[type] || (it.url?.split('?')[0].match(/\.([a-z0-9]{2,5})$/i)?.[1] ?? 'bin')
    const base = it.name.replace(/\.[a-z0-9]{2,5}$/i, '')
    entries.push({ name: `${base}.${ext}`, data: new Uint8Array(await blob.arrayBuffer()) })
  }
  return { zip: createZip(entries), included: entries.length, skipped }
}

/** Saves bytes as a file download in the browser */
export function downloadBytes(data: Uint8Array | string, filename: string, mime: string) {
  const blob = new Blob([typeof data === 'string' ? data : (data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer)], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
