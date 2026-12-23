import type { Board } from '../../types/board.ts'
import type { CanvasElement } from '../../types/elements.ts'
import type { PdfExportOptions } from '../../types/export.ts'
import { renderBoardToCanvas } from './pngExporter.ts'
import { sanitizeFilename } from './jsonExporter.ts'

/**
 * Converts a base64 string to a Uint8Array
 */
function base64ToUint8Array(base64: string): Uint8Array {
  const raw = base64.includes(',') ? base64.split(',')[1] : base64
  if (typeof atob !== 'undefined') {
    const binary = atob(raw)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return bytes
  } else {
    // Node.js test environment fallback
    const buf = Buffer.from(raw, 'base64')
    return new Uint8Array(buf)
  }
}

/**
 * Escapes special characters for PDF text strings
 */
function escapePdfText(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

/**
 * Low-level PDF 1.4 Builder that generates valid PDF binary blobs
 */
class SimplePdfDoc {
  private objects: Array<{ id: number; data: string | Uint8Array }> = []
  private pages: number[] = []
  private nextId = 1

  allocateId(): number {
    return this.nextId++
  }

  addObject(data: string | Uint8Array, customId?: number): number {
    const id = customId || this.allocateId()
    this.objects.push({ id, data })
    return id
  }

  addPage(pageObjId: number) {
    this.pages.push(pageObjId)
  }

  build(): Uint8Array {
    const catalogId = this.allocateId()
    const pagesRootId = this.allocateId()

    // 1. Pages Root Object
    const pagesStr = `${pagesRootId} 0 obj\n<< /Type /Pages /Kids [${this.pages
      .map((p) => `${p} 0 R`)
      .join(' ')}] /Count ${this.pages.length} >>\nendobj\n`
    this.addObject(pagesStr, pagesRootId)

    // 2. Catalog Object
    const catalogStr = `${catalogId} 0 obj\n<< /Type /Catalog /Pages ${pagesRootId} 0 R >>\nendobj\n`
    this.addObject(catalogStr, catalogId)

    // Sort objects by ID
    this.objects.sort((a, b) => a.id - b.id)

    // Calculate offsets for xref table
    const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'
    const encoder = new TextEncoder()
    const chunks: Uint8Array[] = [encoder.encode(header)]
    let currentOffset = header.length

    const offsets: number[] = []

    for (const obj of this.objects) {
      offsets[obj.id] = currentOffset
      let bytes: Uint8Array

      if (typeof obj.data === 'string') {
        bytes = encoder.encode(obj.data)
      } else {
        bytes = obj.data
      }

      chunks.push(bytes)
      currentOffset += bytes.length
    }

    // XRef Table
    const startXref = currentOffset
    let xref = `xref\n0 ${this.nextId}\n0000000000 65535 f \n`
    for (let i = 1; i < this.nextId; i++) {
      const off = (offsets[i] || 0).toString().padStart(10, '0')
      xref += `${off} 00000 n \n`
    }

    // Trailer
    const trailer = `trailer\n<< /Size ${this.nextId} /Root ${catalogId} 0 R >>\nstartxref\n${startXref}\n%%EOF\n`
    chunks.push(encoder.encode(xref))
    chunks.push(encoder.encode(trailer))

    // Merge into single byte array
    const totalLength = chunks.reduce((acc, c) => acc + c.length, 0)
    const result = new Uint8Array(totalLength)
    let pos = 0
    for (const chunk of chunks) {
      result.set(chunk, pos)
      pos += chunk.length
    }

    return result
  }
}

/**
 * Creates a PDF document embedding the rendered board
 */
export function createBoardPdf(
  boardTitle: string,
  jpegDataUrl: string,
  pixelWidth: number,
  pixelHeight: number,
  options: PdfExportOptions = { orientation: 'landscape' }
): Uint8Array {
  const isLandscape = options.orientation !== 'portrait'
  // Standard A4 dimensions in points (72 points = 1 inch)
  const pageWidth = isLandscape ? 841.89 : 595.28
  const pageHeight = isLandscape ? 595.28 : 841.89

  const margin = options.margin ?? 36 // 0.5 in
  const includeHeader = options.includeHeader ?? true
  const headerHeight = includeHeader ? 36 : 0

  const availW = pageWidth - margin * 2
  const availH = pageHeight - margin * 2 - headerHeight

  // Aspect ratio scaling
  const scale = Math.min(availW / pixelWidth, availH / pixelHeight)
  const drawW = pixelWidth * scale
  const drawH = pixelHeight * scale

  // Centered position
  const drawX = margin + (availW - drawW) / 2
  const drawY = margin + (availH - drawH) / 2

  const doc = new SimplePdfDoc()

  // 1. Image XObject
  const imageObjId = doc.allocateId()
  const jpegBytes = base64ToUint8Array(jpegDataUrl)

  const encoder = new TextEncoder()
  const imgHeader = `${imageObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  const imgFooter = '\nendstream\nendobj\n'

  const imgHeaderBytes = encoder.encode(imgHeader)
  const imgFooterBytes = encoder.encode(imgFooter)
  const fullImgBytes = new Uint8Array(imgHeaderBytes.length + jpegBytes.length + imgFooterBytes.length)
  fullImgBytes.set(imgHeaderBytes, 0)
  fullImgBytes.set(jpegBytes, imgHeaderBytes.length)
  fullImgBytes.set(imgFooterBytes, imgHeaderBytes.length + jpegBytes.length)

  doc.addObject(fullImgBytes, imageObjId)

  // 2. Standard Font Objects (Helvetica & Helvetica-Bold)
  const fontRegularId = doc.allocateId()
  doc.addObject(`${fontRegularId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`, fontRegularId)

  const fontBoldId = doc.allocateId()
  doc.addObject(`${fontBoldId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`, fontBoldId)

  // 3. Content Stream
  let contentStream = ''

  // Optional Header (Board Title + Date)
  if (includeHeader) {
    const titleY = pageHeight - margin - 12
    const safeTitle = escapePdfText(boardTitle)
    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })

    contentStream += `BT\n`
    contentStream += `/F2 14 Tf\n`
    contentStream += `${margin} ${titleY} Td\n`
    contentStream += `(${safeTitle}) Tj\n`
    contentStream += `/F1 9 Tf\n`
    contentStream += `0 -14 Td\n`
    contentStream += `(Exported from SM Whiteboard • ${dateStr}) Tj\n`
    contentStream += `ET\n`

    // Subtle header divider line
    contentStream += `0.85 0.85 0.85 RG\n`
    contentStream += `0.75 w\n`
    contentStream += `${margin} ${titleY - 18} m ${pageWidth - margin} ${titleY - 18} l S\n`
  }

  // Draw Image
  contentStream += `q\n`
  contentStream += `${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${drawX.toFixed(2)} ${drawY.toFixed(2)} cm\n`
  contentStream += `/Im1 Do\n`
  contentStream += `Q\n`

  const contentStreamBytes = encoder.encode(contentStream)
  const contentObjId = doc.allocateId()
  const contentWrapper = `${contentObjId} 0 obj\n<< /Length ${contentStreamBytes.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`
  doc.addObject(contentWrapper, contentObjId)

  // 4. Page Object
  const pageObjId = doc.allocateId()
  const pageStr = `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(
    2
  )} ${pageHeight.toFixed(
    2
  )}] /Resources << /XObject << /Im1 ${imageObjId} 0 R >> /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
  doc.addObject(pageStr, pageObjId)
  doc.addPage(pageObjId)

  return doc.build()
}

/**
 * High-level export function: renders board to canvas, converts to PDF and triggers download
 */
export async function exportBoardAsPdf(
  board: Board,
  elements: CanvasElement[],
  options: PdfExportOptions = { orientation: 'landscape' }
): Promise<Blob> {
  // Render board to canvas with white background for print quality
  const renderResult = await renderBoardToCanvas(board, elements, {
    background: options.background || 'white',
    padding: 40,
    scale: options.renderScale ?? 2,
  })

  // Convert canvas to JPEG data URL
  const jpegDataUrl = renderResult.canvas.toDataURL('image/jpeg', options.jpegQuality ?? 0.95)
  const pdfBytes = createBoardPdf(
    board.title,
    jpegDataUrl,
    renderResult.pixelWidth,
    renderResult.pixelHeight,
    options
  )

  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' })
  const filename = options.filename || sanitizeFilename(board.title, 'pdf')

  if (typeof document !== 'undefined') {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
  }

  return blob
}
