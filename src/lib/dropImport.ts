/**
 * Turns things dropped on the board into cards:
 *   images → Image card, videos → Video card, audio → Audio card,
 *   PDF / Word / Excel / PowerPoint / text / anything else → File card,
 *   links → Video (YouTube/Vimeo), Image, Audio, File or Link card,
 *   plain text → Note.
 *
 * Files are stored in this browser's IndexedDB like the existing image and
 * media uploads; images also go to cloud storage when a cloud board is open.
 */

import type { CanvasElement, FilePreview } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { saveImageBlob, saveMediaBlob, validateImageFile } from '@/lib/imageStorage'
import { uploadImageToCloudIfActive } from '@/lib/cloud/imageAssets'
import { formatBytes } from '@/lib/export/zip'
import {
  classifyFile,
  classifyUrl,
  documentViewerUrl,
  googleFileLink,
  fileCardSize,
  fileKindInfo,
  fileNameFromUrl,
  isTextLike,
  maxBytesFor,
  orientedCardSize,
  previewFromText,
} from '@/lib/fileDrop'
import { officePreview } from '@/lib/officePreview'
import { isWorkspaceBackup } from '@/lib/import/workspaceBackup'

// ---- Card size from the picture or video itself ------------------------
/** Longest side of a dropped image or video on the board, in board pixels */
export const MEDIA_MAX_SIDE = 640
const IMAGE_CAPTION_H = 40 // caption strip under an image card
const VIDEO_HEADER_H = 58 // footer strip under a video card (icon, filename, download/size)

/** The real size, shrunk to fit MEDIA_MAX_SIDE (never enlarged) */
export function fitMediaSize(width: number, height: number, maxSide = MEDIA_MAX_SIDE) {
  if (!(width > 0) || !(height > 0)) return null
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return { width: Math.max(80, Math.round(width * scale)), height: Math.max(60, Math.round(height * scale)) }
}

/** Width and height of a video file or address, or null if it cannot be read */
export function readVideoSize(src: string, timeoutMs = 6000): Promise<{ width: number; height: number } | null> {
  if (typeof document === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    const v = document.createElement('video')
    let done = false
    const finish = (r: { width: number; height: number } | null) => {
      if (done) return
      done = true
      v.removeAttribute('src')
      v.load()
      resolve(r)
    }
    v.preload = 'metadata'
    v.muted = true
    v.onloadedmetadata = () => finish(v.videoWidth && v.videoHeight ? { width: v.videoWidth, height: v.videoHeight } : null)
    v.onerror = () => finish(null)
    setTimeout(() => finish(null), timeoutMs)
    v.src = src
  })
}

/** Width and height of a video file (its temporary address is released after) */
async function readVideoSizeOfFile(file: Blob) {
  const url = URL.createObjectURL(file)
  try {
    return await readVideoSize(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Width and height of an image address, or null if it cannot be loaded */
function readImageSize(src: string, timeoutMs = 8000): Promise<{ width: number; height: number } | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    const t = setTimeout(() => resolve(null), timeoutMs)
    img.onload = () => {
      clearTimeout(t)
      resolve(img.naturalWidth && img.naturalHeight ? { width: img.naturalWidth, height: img.naturalHeight } : null)
    }
    img.onerror = () => {
      clearTimeout(t)
      resolve(null)
    }
    img.src = src
  })
}

/** Card size for an image: the picture plus its caption strip */
export function imageCardSize(width: number, height: number) {
  const fit = fitMediaSize(width, height)
  return fit ? { width: fit.width, height: fit.height + IMAGE_CAPTION_H } : null
}

/** Card size for a video: the picture (no black bars) plus the title bar */
export function videoCardSize(width: number, height: number) {
  const fit = fitMediaSize(width, height)
  return fit ? { width: fit.width, height: fit.height + VIDEO_HEADER_H } : null
}

/** Once a linked image or video has loaded, the card takes its shape */
async function sizeLinkedMedia(id: string, kind: 'image' | 'video', url: string) {
  const size = kind === 'image' ? await readImageSize(url) : await readVideoSize(url)
  if (!size) return
  const card = kind === 'image' ? imageCardSize(size.width, size.height) : videoCardSize(size.width, size.height)
  const store = useCanvasStore.getState()
  const el = store.elements[id]
  if (!card || !el) return
  store.updateElement(
    id,
    kind === 'image'
      ? ({
          ...card,
          content: { ...el.content, originalWidth: size.width, originalHeight: size.height, aspectRatio: size.width / size.height },
        } as Partial<CanvasElement>)
      : card,
    false
  )
}

export interface DropResult {
  added: string[]
  errors: string[]
}

/** Office previews read the whole file; skip it for very large ones */
const OFFICE_PREVIEW_MAX_BYTES = 30 * 1024 * 1024
const TEXT_PREVIEW_BYTES = 64 * 1024

async function buildPreview(file: File): Promise<FilePreview | undefined> {
  try {
    if (isTextLike(file.name, file.type)) {
      return previewFromText(file.name, await file.slice(0, TEXT_PREVIEW_BYTES).text())
    }
    if (file.size <= OFFICE_PREVIEW_MAX_BYTES && /\.(docx|xlsx|xlsm|pptx)$/i.test(file.name)) {
      return await officePreview(file.name, new Uint8Array(await file.arrayBuffer()))
    }
  } catch {
    // No preview: the card still shows the file's type, name and size
  }
  return undefined
}

const stripExt = (name: string) => name.replace(/\.[^/.]+$/, '') || name

/** Largest backup file read into memory for import */
const MAX_BACKUP_BYTES = 300 * 1024 * 1024

/**
 * A dropped workspace or board backup (.json exported from this app) is
 * imported into the current user's account instead of becoming a file card.
 * Returns the id of the tile that opens the import, '' when the file is not
 * a backup, or throws when it is a backup that cannot be imported.
 */
async function importBackupFile(file: File, x: number, y: number): Promise<string> {
  if (!/\.json$/i.test(file.name) || file.size > MAX_BACKUP_BYTES) return ''
  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    return '' // ordinary (or broken) JSON: keep it as a file card
  }
  const store = useCanvasStore.getState()
  const tileFor = (boardId?: string) =>
    Object.values(useCanvasStore.getState().elements).find(
      (e) => e.type === 'board' && e.content.childBoardId === boardId
    )?.id ?? ''

  if (isWorkspaceBackup(parsed)) {
    const res = await store.importWorkspaceBackup(parsed, { x, y })
    if (!res.success) throw new Error(`${file.name}: ${res.error}`)
    return tileFor(res.boardId)
  }
  if ((parsed as { format?: unknown })?.format === 'milanote_board_backup') {
    const here = store.activeBoardId
    const res = await store.importBoardPackage(parsed, here)
    if (!res.success) throw new Error(`${file.name}: ${res.error}`)
    // The single-board import opens the new board; stay where the file was dropped
    useCanvasStore.getState().setActiveBoard(here)
    const tile = tileFor(res.boardId)
    if (tile) useCanvasStore.getState().moveElement(tile, x, y, true)
    return tile
  }
  return ''
}

/** Read Page 1 aspect ratio of a PDF file so landscape PDFs get landscape cards */
async function readPdfAspectRatio(file: Blob): Promise<number | null> {
  if (typeof window === 'undefined') return null
  try {
    const pdfjs = await import('pdfjs-dist')
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
    const data = new Uint8Array(await file.arrayBuffer())
    const loadingTask = pdfjs.getDocument({ data })
    const pdf = await loadingTask.promise
    const page = await pdf.getPage(1)
    const vp = page.getViewport({ scale: 1 })
    void loadingTask.destroy()
    return vp.width > 0 && vp.height > 0 ? vp.width / vp.height : null
  } catch {
    return null
  }
}

async function addOneFile(file: File, x: number, y: number, boardId: string): Promise<string> {
  const store = useCanvasStore.getState()
  const imported = await importBackupFile(file, x, y)
  if (imported) return imported
  const kind = classifyFile(file)
  const limit = maxBytesFor(kind)
  if (file.size > limit) {
    throw new Error(`${file.name} is too large (${formatBytes(file.size)}; max ${formatBytes(limit)}).`)
  }

  if (kind === 'image') {
    const check = validateImageFile(file)
    if (!check.valid) throw new Error(`${file.name}: ${check.error}`)
    const { assetId, objectUrl, width, height, aspectRatio } = await saveImageBlob(file)
    const cloud = await uploadImageToCloudIfActive(boardId, file, { width, height })
    if (!cloud.uploaded && cloud.error) {
      console.warn('Image saved on this device only; cloud upload failed:', cloud.error)
    }
    const id = store.addElement('image', x, y, {
      assetId,
      imageUrl: objectUrl,
      ...(cloud.uploaded ? { cloudAssetId: cloud.cloudAssetId, storagePath: cloud.storagePath } : {}),
      originalWidth: width,
      originalHeight: height,
      aspectRatio,
      caption: '',
    })
    const size = imageCardSize(width, height)
    if (id && size) useCanvasStore.getState().updateElement(id, size, false)
    return id
  }

  if (kind === 'video' || kind === 'audio') {
    // Kept on this device and in cloud storage, so everyone the board is
    // shared with can play it (not just the computer it was dropped on)
    const [saved, cloud, size] = await Promise.all([
      saveMediaBlob(file, file.name),
      uploadImageToCloudIfActive(boardId, file, {}, { fileName: file.name }),
      kind === 'video' ? readVideoSizeOfFile(file) : Promise.resolve(null),
    ])
    if (!cloud.uploaded && cloud.error) {
      console.warn(`${kind} saved on this device only; cloud upload failed:`, cloud.error)
    }
    const id = store.addElement(kind, x, y, {
      title: kind === 'video' ? '' : stripExt(file.name),
      ...(kind === 'video' ? { fileName: file.name, size: file.size } : {}),
      url: saved.objectUrl,
      assetId: saved.assetId,
      ...(cloud.uploaded ? { cloudAssetId: cloud.cloudAssetId, storagePath: cloud.storagePath } : {}),
    })
    const card = size ? videoCardSize(size.width, size.height) : null
    if (id && card) useCanvasStore.getState().updateElement(id, card, false)
    return id
  }

  // Documents and everything else
  const info = fileKindInfo(file.name, file.type)
  const [saved, preview, cloud, pdfAspect] = await Promise.all([
    saveMediaBlob(file, file.name),
    buildPreview(file),
    uploadImageToCloudIfActive(boardId, file, {}, { fileName: file.name, mimeType: file.type }),
    info.family === 'pdf' ? readPdfAspectRatio(file) : Promise.resolve(null),
  ])
  if (!cloud.uploaded && cloud.error) console.warn('File saved on this device only; cloud upload failed:', cloud.error)
  const id = store.addElement('file', x, y, {
    fileName: file.name,
    mimeType: file.type || '',
    size: file.size,
    assetId: saved.assetId,
    url: saved.objectUrl,
    ...(cloud.uploaded ? { cloudAssetId: cloud.cloudAssetId, storagePath: cloud.storagePath } : {}),
    ...(preview ? { preview } : {}),
  })
  if (id) {
    const cardSize = pdfAspect ? orientedCardSize(pdfAspect) : fileCardSize(info.family, preview)
    useCanvasStore.getState().updateElement(id, cardSize, false)
  }
  return id
}

/**
 * Adds dropped files as cards in rows of 4 from the drop point. Cards differ
 * in size (a PDF is taller than a ZIP), so each one is placed after the
 * previous card's real width, and a new row starts below the tallest card.
 */
export async function importDroppedFiles(files: File[], x: number, y: number): Promise<DropResult> {
  const boardId = useCanvasStore.getState().activeBoardId
  const result: DropResult = { added: [], errors: [] }
  const flow = new DropFlow(x, y)
  // One at a time: each addElement reads the latest store state
  for (const file of files) {
    try {
      const at = flow.next()
      const id = await addOneFile(file, at.x, at.y, boardId)
      if (id) {
        result.added.push(id)
        flow.placed(id)
      }
    } catch (err) {
      result.errors.push(err instanceof Error ? err.message : `Could not add ${file.name}.`)
    }
  }
  selectAll(result.added)
  return result
}

const DROP_GAP = 30
const DROP_PER_ROW = 4

/** Row-by-row placement that uses each placed card's actual size */
class DropFlow {
  private cx: number
  private cy: number
  private rowHeight = 0
  private inRow = 0
  constructor(private readonly x: number, y: number) {
    this.cx = x
    this.cy = y
  }
  next() {
    return { x: this.cx, y: this.cy }
  }
  placed(id: string) {
    const el = useCanvasStore.getState().elements[id]
    const width = el?.width ?? 280
    const height = el?.height ?? 240
    this.cx = (el?.x ?? this.cx) + width + DROP_GAP
    this.rowHeight = Math.max(this.rowHeight, height)
    this.inRow += 1
    if (this.inRow >= DROP_PER_ROW) {
      this.cx = this.x
      this.cy += this.rowHeight + DROP_GAP
      this.rowHeight = 0
      this.inRow = 0
    }
  }
}

/** Fills in a Link card's title, description and preview image */
async function fetchLinkMetadata(id: string, url: string, host: string): Promise<void> {
  try {
    const res = await fetch(`/api/metadata?url=${encodeURIComponent(url)}`)
    const data = await res.json()
    const el = useCanvasStore.getState().elements[id]
    if (!el || el.type !== 'link') return
    const ok = !(data.error && !data.title)
    useCanvasStore.getState().updateElement(
      id,
      {
        content: {
          ...el.content,
          url: (ok && data.url) || url,
          title: (ok && data.title) || host,
          description: (ok && data.description) || `Link to ${host}`,
          imageUrl: (ok && data.imageUrl) || undefined,
          faviconUrl: (ok && data.faviconUrl) || undefined,
          domain: (ok && data.domain) || host,
          status: ok ? 'success' : 'error',
        },
      },
      false
    )
  } catch {
    const el = useCanvasStore.getState().elements[id]
    if (el && el.type === 'link') {
      useCanvasStore.getState().updateElement(id, { content: { ...el.content, status: 'error' } }, false)
    }
  }
}

/** Adds dropped links: videos, images, audio and files get their own cards */
export function importDroppedUrls(urls: string[], x: number, y: number, imageHint?: string | null): DropResult {
  const store = useCanvasStore.getState()
  const result: DropResult = { added: [], errors: [] }
  const flow = new DropFlow(x, y)

  urls.forEach((url) => {
    const { x: px, y: py } = flow.next()
    // An <img> dragged from another page: its src is an image even without an extension
    const kind = imageHint && imageHint === url ? 'image' : classifyUrl(url)
    let host = url
    try {
      host = new URL(url).hostname.replace(/^www\./i, '')
    } catch {
      // keep the raw text
    }
    let id = ''
    if (kind === 'video') {
      id = store.addElement('video', px, py, { title: host, url })
      // A video file address takes the video's shape; YouTube/Vimeo stay 16:9
      if (id && !/youtu\.?be|vimeo\.com/i.test(url)) void sizeLinkedMedia(id, 'video', url)
    } else if (kind === 'image') {
      // Caption from a real file name ("cat.jpg" → "cat"); addresses like /300/200 get none
      const name = fileNameFromUrl(url)
      const caption = /\.[a-z0-9]{2,5}$/i.test(name) ? stripExt(name) : ''
      id = store.addElement('image', px, py, { imageUrl: url, caption })
      if (id) void sizeLinkedMedia(id, 'image', url)
    } else if (kind === 'audio') {
      id = store.addElement('audio', px, py, { title: stripExt(fileNameFromUrl(url)), url })
    } else if (kind === 'file') {
      id = addLinkedFile(url, px, py)
    } else {
      id = store.addElement('link', px, py, { url, title: host, domain: host, description: '', status: 'loading' })
      if (id) void fetchLinkMetadata(id, url, host)
    }
    if (id) {
      result.added.push(id)
      flow.placed(id)
    }
  })
  selectAll(result.added)
  return result
}

/** Largest linked file copied into the board */
const MAX_LINKED_FILE_BYTES = 30 * 1024 * 1024

/**
 * A link to a PDF, Word, Excel, PowerPoint or Google file becomes a File card
 * that shows the document. Google files show their own preview page. Other
 * files are copied into the board when the site allows it (full preview, and
 * it keeps working offline); otherwise the card shows them in a viewer.
 */
function addLinkedFile(url: string, x: number, y: number): string {
  const store = useCanvasStore.getState()
  const google = googleFileLink(url)
  const fileName = google?.fileName ?? fileNameFromUrl(url)
  const info = fileKindInfo(fileName)
  const id = store.addElement('file', x, y, {
    fileName,
    mimeType: '',
    size: 0,
    url,
    sourceUrl: url,
    ...(google ? { embedUrl: google.embedUrl } : {}),
  })
  if (!id) return ''
  const viewable = google || info.family === 'pdf' || ['word', 'excel', 'powerpoint'].includes(info.family)
  useCanvasStore.getState().updateElement(id, viewable ? { width: 320, height: 400 } : fileCardSize(info.family, undefined), false)
  if (!google) void copyLinkedFile(id, url, fileName)
  return id
}

async function copyLinkedFile(id: string, url: string, fileName: string): Promise<void> {
  const fallBack = () => {
    const el = useCanvasStore.getState().elements[id]
    const viewer = documentViewerUrl(url, fileName)
    if (el?.type === 'file' && viewer) {
      useCanvasStore.getState().updateElement(id, { content: { ...el.content, embedUrl: viewer } }, false)
    }
  }
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' })
    const declared = Number(res.headers.get('content-length') || 0)
    if (!res.ok || declared > MAX_LINKED_FILE_BYTES) return fallBack()
    const blob = await res.blob()
    if (blob.size === 0 || blob.size > MAX_LINKED_FILE_BYTES) return fallBack()
    const file = new File([blob], fileName, { type: blob.type || '' })
    const [saved, preview] = await Promise.all([saveMediaBlob(file, fileName), buildPreview(file)])
    const el = useCanvasStore.getState().elements[id]
    if (el?.type !== 'file') return
    const info = fileKindInfo(fileName, file.type)
    useCanvasStore.getState().updateElement(
      id,
      {
        content: {
          ...el.content,
          mimeType: file.type,
          size: file.size,
          assetId: saved.assetId,
          url: saved.objectUrl,
          embedUrl: undefined,
          ...(preview ? { preview } : {}),
        },
        ...(info.family === 'pdf' ? {} : fileCardSize(info.family, preview)),
      },
      false
    )
  } catch {
    // The site does not allow the browser to download it (CORS)
    fallBack()
  }
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Dropped plain text becomes a note, one paragraph per line */
export function importDroppedText(text: string, x: number, y: number): DropResult {
  const body = text
    .trim()
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('')
  const id = useCanvasStore.getState().addElement('note', x, y, { text: body })
  return { added: id ? [id] : [], errors: [] }
}

function selectAll(ids: string[]) {
  if (ids.length > 1) useCanvasStore.setState({ selectedElementIds: ids })
}
