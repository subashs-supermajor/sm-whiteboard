/**
 * Drag-and-drop onto the board: decides which card a dropped file or link
 * becomes, how a group of drops is laid out, and small text/CSV previews.
 * Pure: no browser APIs, so it runs in Node tests.
 */

import type { FilePreview } from '../types/elements.ts'
import { parseVideoUrl } from './embeds.ts'

export type DropCardType = 'image' | 'video' | 'audio' | 'file'
export type UrlCardType = 'image' | 'video' | 'audio' | 'file' | 'link'

/** Largest file accepted as a File card (stored in this browser's IndexedDB) */
export const MAX_FILE_BYTES = 100 * 1024 * 1024
/** Video / audio limits match the Video and Audio cards */
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024
export const MAX_AUDIO_BYTES = 50 * 1024 * 1024
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024

/** Images the Image card shows directly. SVG is deliberately absent (it can carry scripts). */
const IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'])
const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif'])
const VIDEO_EXT = new Set(['mp4', 'webm', 'ogv', 'mov', 'm4v'])
const AUDIO_EXT = new Set(['mp3', 'wav', 'ogg', 'oga', 'm4a', 'aac', 'flac', 'opus'])

/** Lower-case extension without the dot ("" when there is none) */
export function fileExtension(name: string): string {
  const base = (name || '').split(/[?#]/)[0].split('/').pop() || ''
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : ''
}

/** Which card a dropped file becomes */
export function classifyFile(file: { name: string; type: string }): DropCardType {
  const mime = (file.type || '').toLowerCase()
  const ext = fileExtension(file.name)
  if (IMAGE_MIME.has(mime) || (!mime && IMAGE_EXT.has(ext))) return 'image'
  // .mov is often "video/quicktime"; Chrome cannot play every codec but the card still offers download
  if (mime.startsWith('video/') || (!mime && VIDEO_EXT.has(ext))) return 'video'
  if (mime.startsWith('audio/') || (!mime && AUDIO_EXT.has(ext))) return 'audio'
  return 'file'
}

/** Size limit for a dropped file, by the card it becomes */
export function maxBytesFor(kind: DropCardType): number {
  return kind === 'image'
    ? MAX_IMAGE_BYTES
    : kind === 'video'
    ? MAX_VIDEO_BYTES
    : kind === 'audio'
    ? MAX_AUDIO_BYTES
    : MAX_FILE_BYTES
}

// ---------------------------------------------------------------- file kinds
export type FileFamily =
  | 'pdf'
  | 'word'
  | 'excel'
  | 'powerpoint'
  | 'csv'
  | 'text'
  | 'code'
  | 'archive'
  | 'image'
  | 'design'
  | 'other'

export interface FileKindInfo {
  family: FileFamily
  /** Short label for the badge: "PDF", "DOCX", "XLSX"… */
  label: string
  /** Human name: "PDF document", "Word document"… */
  name: string
  /** Badge colour */
  color: string
}

const FAMILY_BY_EXT: Record<string, FileFamily> = {
  pdf: 'pdf',
  doc: 'word', docx: 'word', odt: 'word', rtf: 'word', pages: 'word',
  xls: 'excel', xlsx: 'excel', xlsm: 'excel', ods: 'excel', numbers: 'excel',
  ppt: 'powerpoint', pptx: 'powerpoint', odp: 'powerpoint', key: 'powerpoint',
  csv: 'csv', tsv: 'csv',
  txt: 'text', md: 'text', markdown: 'text', log: 'text',
  json: 'code', xml: 'code', yml: 'code', yaml: 'code', html: 'code', css: 'code', js: 'code', ts: 'code', py: 'code', sql: 'code',
  zip: 'archive', rar: 'archive', '7z': 'archive', tar: 'archive', gz: 'archive',
  svg: 'image', heic: 'image', tif: 'image', tiff: 'image', bmp: 'image', ico: 'image',
  psd: 'design', ai: 'design', fig: 'design', sketch: 'design', xd: 'design',
}

const FAMILY_META: Record<FileFamily, { name: string; color: string }> = {
  pdf: { name: 'PDF document', color: '#e5383b' },
  word: { name: 'Word document', color: '#2b579a' },
  excel: { name: 'Excel spreadsheet', color: '#217346' },
  powerpoint: { name: 'PowerPoint presentation', color: '#d24726' },
  csv: { name: 'CSV spreadsheet', color: '#1e8e5a' },
  text: { name: 'Text file', color: '#5b6472' },
  code: { name: 'Code file', color: '#475569' },
  archive: { name: 'Archive', color: '#7c5cd6' },
  image: { name: 'Image file', color: '#0f8fa6' },
  design: { name: 'Design file', color: '#ef7d1a' },
  other: { name: 'File', color: '#6b7280' },
}

export function fileKindInfo(fileName: string, mimeType = ''): FileKindInfo {
  const ext = fileExtension(fileName)
  const mime = mimeType.toLowerCase()
  let family: FileFamily = FAMILY_BY_EXT[ext] ?? 'other'
  if (family === 'other') {
    if (mime === 'application/pdf') family = 'pdf'
    else if (mime.startsWith('text/')) family = 'text'
  }
  const meta = FAMILY_META[family]
  return {
    family,
    label: (ext || (family === 'pdf' ? 'pdf' : 'file')).toUpperCase().slice(0, 5),
    name: meta.name,
    color: meta.color,
  }
}

/** Files whose first bytes are read as plain text for the preview */
export function isTextLike(fileName: string, mimeType = ''): boolean {
  const fam = fileKindInfo(fileName, mimeType).family
  return fam === 'text' || fam === 'code' || fam === 'csv'
}

// ---------------------------------------------------------------- drag source
const INTERNAL_TYPES = ['application/milanote-element-id', 'application/milanote-tool']
const EXTERNAL_TYPES = ['Files', 'text/uri-list', 'text/plain', 'text/html']

/**
 * True for drags that come from outside the board (files from the computer,
 * links or text from another tab or app), false for moving cards and
 * dragging toolbar tools.
 */
export function isExternalDrag(types: readonly string[] | DOMStringList | null | undefined): boolean {
  const list = Array.from((types ?? []) as ArrayLike<string>)
  if (list.some((t) => INTERNAL_TYPES.includes(t))) return false
  return list.some((t) => EXTERNAL_TYPES.includes(t))
}

// ---------------------------------------------------------------- links
const SAFE_URL = /^https?:\/\//i

/** http(s) URLs from a drop: text/uri-list first, then a plain-text URL */
export function extractDroppedUrls(uriList: string, plainText: string): string[] {
  const fromList = (uriList || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && SAFE_URL.test(l))
  if (fromList.length) return dedupe(fromList)

  const text = (plainText || '').trim()
  if (!text || /\s/.test(text)) {
    // Several links, one per line
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    if (lines.length > 1 && lines.every((l) => SAFE_URL.test(l) || /^www\./i.test(l))) {
      return dedupe(lines.map(withScheme))
    }
    return []
  }
  if (SAFE_URL.test(text) || /^www\.[^\s]+\.[a-z]{2,}/i.test(text)) return [withScheme(text)]
  return []
}

function withScheme(u: string): string {
  return SAFE_URL.test(u) ? u : `https://${u}`
}

function dedupe(list: string[]): string[] {
  return Array.from(new Set(list))
}

/** Which card a dropped link becomes */
export function classifyUrl(raw: string): UrlCardType {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return 'link'
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return 'link'
  if (parseVideoUrl(raw).kind !== 'invalid') return 'video'
  if (googleFileLink(raw)) return 'file'
  const ext = fileExtension(u.pathname)
  if (IMAGE_EXT.has(ext)) return 'image'
  if (AUDIO_EXT.has(ext)) return 'audio'
  if (ext && FAMILY_BY_EXT[ext] && !['code', 'image', 'text'].includes(FAMILY_BY_EXT[ext])) return 'file'
  if (ext === 'pdf') return 'file'
  return 'link'
}

/**
 * The image address when an <img> was dragged from another web page
 * (browsers put the page HTML in text/html). Only http(s) sources count.
 */
export function imageSrcFromHtml(html: string): string | null {
  const m = (html || '').match(/<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i)
  const src = (m?.[1] ?? m?.[2] ?? '').replace(/&amp;/g, '&').trim()
  return SAFE_URL.test(src) ? src : null
}

export interface GoogleFileLink {
  /** Name for the card, with an extension that picks the right icon */
  fileName: string
  /** Google's own preview page, which can be shown inside the card */
  embedUrl: string
}

const GOOGLE_KINDS: Record<string, { ext: string; name: string }> = {
  document: { ext: 'docx', name: 'Google Doc' },
  spreadsheets: { ext: 'xlsx', name: 'Google Sheet' },
  presentation: { ext: 'pptx', name: 'Google Slides' },
}

/**
 * Google Docs, Sheets, Slides and Drive file links. Shared files show their
 * pages inside the card; private ones show Google's sign-in prompt.
 */
export function googleFileLink(raw: string): GoogleFileLink | null {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  if (u.protocol !== 'https:') return null
  const id = (m: RegExpMatchArray | null) => (m && /^[\w-]{10,}$/.test(m[2] ?? m[1]) ? m : null)
  if (u.hostname === 'docs.google.com') {
    const m = id(u.pathname.match(/^\/(document|spreadsheets|presentation)\/d\/([\w-]+)/))
    if (!m) return null
    const kind = GOOGLE_KINDS[m[1]]
    return { fileName: `${kind.name}.${kind.ext}`, embedUrl: `https://docs.google.com/${m[1]}/d/${m[2]}/preview` }
  }
  if (u.hostname === 'drive.google.com') {
    const m = id(u.pathname.match(/^\/file\/d\/([\w-]+)/))
    const fileId = m?.[1] ?? (u.pathname === '/open' ? u.searchParams.get('id') : null)
    if (!fileId || !/^[\w-]{10,}$/.test(fileId)) return null
    return { fileName: 'Google Drive file', embedUrl: `https://drive.google.com/file/d/${fileId}/preview` }
  }
  return null
}

/** Families that the online document viewer can show from a web address */
const VIEWABLE_FAMILIES = new Set<FileFamily>(['pdf', 'word', 'excel', 'powerpoint'])

/**
 * Viewer page for a linked PDF / Word / Excel / PowerPoint file, used when the
 * file itself cannot be downloaded into the browser (most sites block that).
 */
export function documentViewerUrl(raw: string, fileName: string): string | null {
  if (!SAFE_URL.test(raw) || !VIEWABLE_FAMILIES.has(fileKindInfo(fileName).family)) return null
  return `https://docs.google.com/viewer?url=${encodeURIComponent(raw)}&embedded=true`
}

/** File name shown for a link to a file: last path segment, decoded */
export function fileNameFromUrl(raw: string): string {
  try {
    const seg = new URL(raw).pathname.split('/').filter(Boolean).pop() || ''
    return decodeURIComponent(seg) || raw
  } catch {
    return raw
  }
}

// ---------------------------------------------------------------- layout
/**
 * Positions for several dropped items: a grid that starts at the drop point
 * and wraps every `perRow` items, so nothing lands on top of anything else.
 */
export function dropGridPositions(
  count: number,
  x: number,
  y: number,
  opts: { cellWidth?: number; cellHeight?: number; perRow?: number } = {}
): { x: number; y: number }[] {
  const cellWidth = opts.cellWidth ?? 300
  const cellHeight = opts.cellHeight ?? 280
  const perRow = Math.max(1, opts.perRow ?? 4)
  return Array.from({ length: Math.max(0, count) }, (_, i) => ({
    x: x + (i % perRow) * cellWidth,
    y: y + Math.floor(i / perRow) * cellHeight,
  }))
}

// ---------------------------------------------------------------- previews
export const PREVIEW_MAX_ROWS = 8
export const PREVIEW_MAX_COLS = 6
export const PREVIEW_MAX_LINES = 60
const PREVIEW_MAX_CHARS = 160

const clip = (s: string) => (s.length > PREVIEW_MAX_CHARS ? `${s.slice(0, PREVIEW_MAX_CHARS - 1)}…` : s)

/** First non-empty lines of a text file */
export function textPreview(text: string): FilePreview | undefined {
  const lines = (text || '')
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .map((l) => l.replace(/\t/g, '  ').trimEnd())
    .filter((l) => l.trim().length > 0)
    .slice(0, PREVIEW_MAX_LINES)
    .map(clip)
  return lines.length ? { kind: 'text', lines } : undefined
}

/** CSV/TSV parser for the preview: quoted fields, escaped quotes, CRLF */
export function parseDelimited(text: string, delimiter = ','): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const src = (text || '').replace(/^﻿/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i++
        } else quoted = false
      } else field += ch
    } else if (ch === '"' && field === '') quoted = true
    else if (ch === delimiter) {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      if (rows.length > PREVIEW_MAX_ROWS) break
    } else field += ch
  }
  if (field !== '' || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

/** A table preview limited to the first rows/columns, with trimmed cells */
export function tablePreview(rows: string[][], sheetName?: string): FilePreview | undefined {
  const cut = rows
    .slice(0, PREVIEW_MAX_ROWS)
    .map((r) => r.slice(0, PREVIEW_MAX_COLS).map((c) => clip((c ?? '').trim())))
    .filter((r) => r.some(Boolean))
  if (!cut.length) return undefined
  const width = Math.max(...cut.map((r) => r.length))
  const padded = cut.map((r) => [...r, ...Array(width - r.length).fill('')])
  return sheetName ? { kind: 'table', rows: padded, sheetName } : { kind: 'table', rows: padded }
}

/** Preview for a text-like file's contents */
export function previewFromText(fileName: string, text: string): FilePreview | undefined {
  const ext = fileExtension(fileName)
  if (ext === 'csv' || ext === 'tsv') {
    return tablePreview(parseDelimited(text, ext === 'tsv' ? '\t' : ','))
  }
  return textPreview(text)
}

/** Compute landscape or portrait card size from a page/slide aspect ratio */
export function orientedCardSize(aspectRatio: number, footerHeight = 58): { width: number; height: number } {
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    return { width: 340, height: 480 }
  }
  if (aspectRatio > 1.05) {
    // Landscape
    const width = 480
    const bodyH = Math.round(width / aspectRatio)
    const height = Math.min(Math.max(bodyH + footerHeight, 240), 440)
    return { width, height }
  }
  // Portrait (or near-square)
  const width = 340
  const bodyH = Math.round(width / aspectRatio)
  const height = Math.min(Math.max(bodyH + footerHeight, 360), 560)
  return { width, height }
}

/** Card size for a File card, by what it shows */
export function fileCardSize(family: FileFamily, preview: FilePreview | undefined): { width: number; height: number } {
  if (preview?.aspectRatio) {
    return orientedCardSize(preview.aspectRatio)
  }
  if (preview?.orientation === 'landscape') {
    return { width: 480, height: 340 }
  }
  if (preview?.orientation === 'portrait') {
    return { width: 340, height: 480 }
  }
  if (family === 'pdf') return { width: 340, height: 480 }
  if (family === 'word') return { width: 360, height: 540 }
  if (family === 'powerpoint') return { width: 480, height: 340 }
  if (preview?.kind === 'table') return { width: 320, height: 250 }
  if (preview?.kind === 'text') return { width: 280, height: 280 }
  return { width: 240, height: 150 }
}
