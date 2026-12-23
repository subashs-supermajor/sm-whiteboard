/**
 * Copy and paste of cards (Ctrl+C / Ctrl+X / Ctrl+V, the card menu).
 *
 * The copied cards are kept in this browser; the system clipboard gets a
 * plain-text version of them, so they can be pasted into other apps too.
 * Pasting on a board puts the cards back when the clipboard still holds that
 * same text (nothing newer was copied elsewhere).
 */
import type { CanvasElement, ImageElement } from '@/types/elements'
import type { Board } from '@/types/board'
import { describeCards } from '@/lib/ai/boardContext'
import { getImageBlob } from '@/lib/imageStorage'
import { resolveCloudImageUrl } from '@/lib/cloud/imageAssets'

const KEY = 'sm_whiteboard_card_clipboard'

interface Stored {
  text: string
  cards: CanvasElement[]
}

/** The cards, with a column's cards and the lines that join two of them */
export function collectCards(ids: string[], elements: Record<string, CanvasElement>): CanvasElement[] {
  const chosen = new Set(ids.filter((id) => elements[id] && elements[id].type !== 'line'))
  for (const el of Object.values(elements)) {
    if (el.parentId && chosen.has(el.parentId)) chosen.add(el.id)
  }
  for (const el of Object.values(elements)) {
    if (el.type !== 'line') continue
    const c = el.content as { sourceId?: string; targetId?: string }
    if (c.sourceId && c.targetId && chosen.has(c.sourceId) && chosen.has(c.targetId)) chosen.add(el.id)
  }
  return [...chosen].map((id) => JSON.parse(JSON.stringify(elements[id])) as CanvasElement)
}

/** Text for other apps, and the marker that recognises our own copy */
function clipboardText(cards: CanvasElement[], elements: Record<string, CanvasElement>, boards: Record<string, Board>) {
  const top = cards.filter((c) => c.type !== 'line' && !cards.some((p) => p.id === c.parentId)).map((c) => c.id)
  const text = describeCards(top, elements, boards).trim()
  return text || `SM Whiteboard: ${top.length} card${top.length === 1 ? '' : 's'}`
}

/** Keeps the cards for pasting; returns the text to put on the system clipboard */
export function storeCopiedCards(
  ids: string[],
  elements: Record<string, CanvasElement>,
  boards: Record<string, Board>
): string | null {
  const cards = collectCards(ids, elements)
  if (cards.length === 0) return null
  const text = clipboardText(cards, elements, boards)
  try {
    localStorage.setItem(KEY, JSON.stringify({ text, cards } satisfies Stored))
  } catch {
    return null
  }
  return text
}

/** Convert any image Blob to a PNG Blob (Windows/Chromium ClipboardItem requires image/png) */
async function blobToPng(blob: Blob): Promise<Blob | null> {
  if (blob.type === 'image/png') return blob
  if (typeof document === 'undefined') return null
  try {
    if (typeof createImageBitmap === 'function') {
      const bmp = await createImageBitmap(blob)
      const canvas = document.createElement('canvas')
      canvas.width = bmp.width
      canvas.height = bmp.height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        bmp.close()
        return null
      }
      ctx.drawImage(bmp, 0, 0)
      bmp.close()
      return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    }
  } catch {
    // Fall back to HTMLImageElement decoding below
  }
  const url = URL.createObjectURL(blob)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Image decode failed'))
      el.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth || img.width
    canvas.height = img.naturalHeight || img.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(img, 0, 0)
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function imageElementToPngBlob(el: ImageElement): Promise<Blob | null> {
  try {
    let blob: Blob | null = null
    if (el.content.assetId) {
      blob = await getImageBlob(el.content.assetId).catch(() => null)
    }
    if (!blob) {
      let src = el.content.imageUrl || ''
      if (el.content.storagePath && (!src || src.startsWith('blob:'))) {
        src = (await resolveCloudImageUrl(el.content.storagePath).catch(() => null)) || src
      }
      if (src) {
        const res = await fetch(src, { mode: 'cors' }).catch(() => null)
        if (res && res.ok) blob = await res.blob()
      }
    }
    if (blob) {
      const png = await blobToPng(blob)
      if (png) return png
    }
    // Last resort: draw from the currently rendered <img> element if CORS-clean
    if (typeof document !== 'undefined') {
      const imgEl = document.querySelector(`#canvas-element-${el.id} img`) as HTMLImageElement | null
      if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
        const canvas = document.createElement('canvas')
        canvas.width = imgEl.naturalWidth
        canvas.height = imgEl.naturalHeight
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(imgEl, 0, 0)
          return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
        }
      }
    }
  } catch {
    // Ignore taint/network errors
  }
  return null
}

/** Writes an image card's PNG pixels to the OS clipboard (Windows/macOS/Linux) */
export async function writeImageToSystemClipboard(el: ImageElement, fallbackText?: string): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    return false
  }
  const pngBlob = await imageElementToPngBlob(el)
  if (!pngBlob) return false
  try {
    const items: Record<string, Blob> = { 'image/png': pngBlob }
    if (fallbackText) items['text/plain'] = new Blob([fallbackText], { type: 'text/plain' })
    await navigator.clipboard.write([new ClipboardItem(items)])
    return true
  } catch {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })])
      return true
    } catch {
      return false
    }
  }
}

/** Copies from a menu (no keyboard copy event): writes the system clipboard itself */
export function copyCardsToClipboard(
  ids: string[],
  elements: Record<string, CanvasElement>,
  boards: Record<string, Board>
): boolean {
  const text = storeCopiedCards(ids, elements, boards)
  if (text === null) return false
  if (ids.length === 1 && elements[ids[0]]?.type === 'image') {
    const imgEl = elements[ids[0]] as ImageElement
    void writeImageToSystemClipboard(imgEl, text).then((ok) => {
      if (!ok) void navigator.clipboard?.writeText(text).catch(() => {})
    })
    return true
  }
  void navigator.clipboard?.writeText(text).catch(() => {})
  return true
}

/** The copied cards, if the clipboard text is still ours */
export function copiedCardsFor(clipboardText: string): CanvasElement[] | null {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || 'null') as Stored | null
    if (!stored?.cards?.length) return null
    return clipboardText.trim() === stored.text.trim() ? stored.cards : null
  } catch {
    return null
  }
}
