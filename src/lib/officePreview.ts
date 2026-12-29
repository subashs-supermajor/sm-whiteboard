/**
 * Read-only previews of Office files (.docx, .xlsx, .pptx).
 *
 * These formats are ZIP archives of XML. Entries are inflated with the
 * built-in DecompressionStream('deflate-raw') (browsers and Node 18+), so
 * no extra library is needed. Only the first part of each document is read.
 */

import type { FilePreview } from '../types/elements.ts'
import { fileExtension, tablePreview, PREVIEW_MAX_COLS, PREVIEW_MAX_LINES, PREVIEW_MAX_ROWS } from './fileDrop.ts'

/** Never inflate more than this per entry (guards against zip bombs) */
const MAX_ENTRY_BYTES = 8 * 1024 * 1024

interface ZipEntry {
  name: string
  method: number
  compressedSize: number
  size: number
  localOffset: number
}

function readEntries(buf: Uint8Array): ZipEntry[] {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  // End of central directory: scan back over a possible comment (max 64 KB)
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) return []
  const count = view.getUint16(eocd + 10, true)
  let p = view.getUint32(eocd + 16, true)
  const entries: ZipEntry[] = []
  const decoder = new TextDecoder()
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) break
    const method = view.getUint16(p + 10, true)
    const compressedSize = view.getUint32(p + 20, true)
    const size = view.getUint32(p + 24, true)
    const nameLen = view.getUint16(p + 28, true)
    const extraLen = view.getUint16(p + 30, true)
    const commentLen = view.getUint16(p + 32, true)
    const localOffset = view.getUint32(p + 42, true)
    const name = decoder.decode(buf.subarray(p + 46, p + 46 + nameLen))
    entries.push({ name, method, compressedSize, size, localOffset })
    p += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    total += value.length
    if (total > MAX_ENTRY_BYTES) {
      await reader.cancel()
      break
    }
  }
  const out = new Uint8Array(Math.min(total, MAX_ENTRY_BYTES))
  let o = 0
  for (const c of chunks) {
    const take = Math.min(c.length, out.length - o)
    out.set(c.subarray(0, take), o)
    o += take
    if (o >= out.length) break
  }
  return out
}

/** List all ZIP entries in an Office archive */
export function listZipEntries(buf: Uint8Array): string[] {
  return readEntries(buf).map((e) => e.name)
}

/** Raw bytes of one archive entry, or null when missing/unreadable */
export async function readZipBytes(buf: Uint8Array, entryName: string): Promise<Uint8Array | null> {
  const entry = readEntries(buf).find((e) => e.name === entryName)
  if (!entry) return null
  return readEntryBytes(buf, entry)
}

async function readEntryBytes(buf: Uint8Array, entry: ZipEntry): Promise<Uint8Array | null> {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  const lp = entry.localOffset
  if (lp + 30 > buf.length || view.getUint32(lp, true) !== 0x04034b50) return null
  const start = lp + 30 + view.getUint16(lp + 26, true) + view.getUint16(lp + 28, true)
  const raw = buf.subarray(start, start + entry.compressedSize)
  if (entry.method === 0) return raw.subarray(0, MAX_ENTRY_BYTES)
  if (entry.method === 8) return inflateRaw(raw)
  return null
}

/** Text of one archive entry, or null when it is missing or unreadable */
export async function readZipText(buf: Uint8Array, entryName: string): Promise<string | null> {
  const bytes = await readZipBytes(buf, entryName)
  return bytes ? new TextDecoder().decode(bytes) : null
}

async function readEntryText(buf: Uint8Array, entry: ZipEntry): Promise<string | null> {
  const bytes = await readEntryBytes(buf, entry)
  return bytes ? new TextDecoder().decode(bytes) : null
}

// ---------------------------------------------------------------- XML helpers
function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&')
}

/** Concatenated text of every <tag>…</tag> (e.g. w:t, a:t, t) inside a chunk */
function textOf(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g')
  let out = ''
  let m: RegExpExecArray | null
  while ((m = re.exec(xml))) out += decodeXml(m[1])
  return out
}

/** Paragraph texts: split on </w:p> or </a:p>, keep non-empty ones */
function paragraphs(xml: string, paraTag: string, textTag: string, limit: number): string[] {
  const out: string[] = []
  for (const chunk of xml.split(`</${paraTag}>`)) {
    const t = textOf(chunk.replace(/<w:tab\/>/g, '<w:t>\t</w:t>'), textTag).replace(/\s+/g, ' ').trim()
    if (t) out.push(t.length > 500 ? `${t.slice(0, 499)}…` : t)
    if (out.length >= limit) break
  }
  return out
}

function detectDocxPageInfo(xml: string): { orientation: 'portrait' | 'landscape'; aspectRatio: number } {
  const m = xml.match(/<w:pgSz\b([^>]*)/)
  if (!m) return { orientation: 'portrait', aspectRatio: 595 / 842 }
  const attrs = m[1]
  const wMatch = attrs.match(/w:w="(\d+)"/)
  const hMatch = attrs.match(/w:h="(\d+)"/)
  const orientLandscape = /w:orient="landscape"/i.test(attrs)
  let w = wMatch ? Number(wMatch[1]) : 11906
  let h = hMatch ? Number(hMatch[1]) : 16838
  if (orientLandscape && w < h) [w, h] = [h, w]
  const orientation = orientLandscape || w > h ? 'landscape' : 'portrait'
  const aspectRatio = w > 0 && h > 0 ? w / h : orientation === 'landscape' ? 842 / 595 : 595 / 842
  return { orientation, aspectRatio }
}

function detectPptxPageInfo(xml: string | null): { orientation: 'portrait' | 'landscape'; aspectRatio: number } {
  if (!xml) return { orientation: 'landscape', aspectRatio: 16 / 9 }
  const m = xml.match(/<p:sldSz\b([^>]*)/)
  if (!m) return { orientation: 'landscape', aspectRatio: 16 / 9 }
  const attrs = m[1]
  const cx = Number(attrs.match(/\bcx="(\d+)"/)?.[1] || 0)
  const cy = Number(attrs.match(/\bcy="(\d+)"/)?.[1] || 0)
  if (cx > 0 && cy > 0) {
    return {
      orientation: cx >= cy ? 'landscape' : 'portrait',
      aspectRatio: cx / cy,
    }
  }
  return { orientation: 'landscape', aspectRatio: 16 / 9 }
}

// ---------------------------------------------------------------- formats
export async function docxPreview(buf: Uint8Array): Promise<FilePreview | undefined> {
  const xml = await readZipText(buf, 'word/document.xml')
  if (!xml) return undefined
  const lines = paragraphs(xml, 'w:p', 'w:t', 500)
  if (!lines.length) return undefined
  const { orientation, aspectRatio } = detectDocxPageInfo(xml)
  return { kind: 'text', lines, orientation, aspectRatio }
}

export async function pptxPreview(buf: Uint8Array): Promise<FilePreview | undefined> {
  const entries = readEntries(buf)
  const slideEntries = entries
    .filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e.name))
    .sort((a, b) => Number(a.name.match(/\d+/)![0]) - Number(b.name.match(/\d+/)![0]))
    .slice(0, 50)
  if (slideEntries.length === 0) return undefined

  const pages: string[][] = []
  for (const entry of slideEntries) {
    const xml = await readEntryText(buf, entry)
    if (!xml) {
      pages.push([])
      continue
    }
    pages.push(paragraphs(xml, 'a:p', 'a:t', PREVIEW_MAX_LINES))
  }
  const hasAnyText = pages.some((p) => p.length > 0)
  if (!hasAnyText) return undefined

  const presXml = await readZipText(buf, 'ppt/presentation.xml')
  const { orientation, aspectRatio } = detectPptxPageInfo(presXml)
  return {
    kind: 'text',
    lines: pages[0] || [],
    pages,
    orientation,
    aspectRatio,
  }
}

/** "C12" -> 2 (zero-based column index) */
function columnIndex(ref: string): number {
  const letters = (ref.match(/^[A-Z]+/i)?.[0] || 'A').toUpperCase()
  let n = 0
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

export async function xlsxPreview(buf: Uint8Array): Promise<FilePreview | undefined> {
  const entries = readEntries(buf)
  // First sheet in workbook order: sheet1.xml in practice; fall back to the lowest-numbered sheet
  const sheets = entries
    .filter((e) => /^xl\/worksheets\/sheet\d+\.xml$/.test(e.name))
    .sort((a, b) => Number(a.name.match(/\d+/)![0]) - Number(b.name.match(/\d+/)![0]))
  if (!sheets.length) return undefined
  const sheetXml = await readEntryText(buf, sheets[0])
  if (!sheetXml) return undefined

  const sharedEntry = entries.find((e) => e.name === 'xl/sharedStrings.xml')
  const sharedXml = sharedEntry ? await readEntryText(buf, sharedEntry) : null
  const shared: string[] = []
  if (sharedXml) {
    const siRe = /<si>([\s\S]*?)<\/si>/g
    let m: RegExpExecArray | null
    while ((m = siRe.exec(sharedXml))) shared.push(textOf(m[1], 't'))
  }

  const workbookEntry = entries.find((e) => e.name === 'xl/workbook.xml')
  const workbookXml = workbookEntry ? await readEntryText(buf, workbookEntry) : null
  const sheetName = workbookXml ? decodeXml(workbookXml.match(/<sheet\b[^>]*\bname="([^"]*)"/)?.[1] ?? '') : ''

  const rows: string[][] = []
  const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g
  let rm: RegExpExecArray | null
  while ((rm = rowRe.exec(sheetXml)) && rows.length < PREVIEW_MAX_ROWS) {
    const cells: string[] = []
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g
    let cm: RegExpExecArray | null
    let next = 0
    while ((cm = cellRe.exec(rm[1]))) {
      const attrs = cm[1]
      const body = cm[2] ?? ''
      const ref = attrs.match(/\br="([A-Z]+)\d+"/i)?.[1]
      const col = ref ? columnIndex(ref) : next
      next = col + 1
      if (col >= PREVIEW_MAX_COLS) continue
      const type = attrs.match(/\bt="([^"]+)"/)?.[1]
      const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1]
      let value = ''
      if (type === 's' && v !== undefined) value = shared[Number(v)] ?? ''
      else if (type === 'inlineStr') value = textOf(body, 't')
      else if (type === 'b' && v !== undefined) value = v === '1' ? 'TRUE' : 'FALSE'
      else if (v !== undefined) value = decodeXml(v)
      while (cells.length < col) cells.push('')
      cells[col] = value
    }
    rows.push(cells)
  }
  return tablePreview(rows, sheetName || undefined)
}

/** Preview for an Office file, or undefined for other types / unreadable files */
export async function officePreview(fileName: string, buf: Uint8Array): Promise<FilePreview | undefined> {
  if (typeof DecompressionStream === 'undefined') return undefined
  const ext = fileExtension(fileName)
  try {
    if (ext === 'docx') return await docxPreview(buf)
    if (ext === 'xlsx' || ext === 'xlsm') return await xlsxPreview(buf)
    if (ext === 'pptx') return await pptxPreview(buf)
  } catch {
    // Corrupt or password-protected file: show the plain File card
  }
  return undefined
}
