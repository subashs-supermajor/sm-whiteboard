import type { Board } from '../../types/board.ts'
import type {
  CanvasElement,
  LineElement,
  ColumnElement,
  ImageElement,
  BoardElement,
  SketchElement,
  DrawElement,
  NoteElement,
  TodoElement,
  LinkElement,
  FileElement,
  ColorElement,
  HeadingElement,
  TableElement,
  DocumentElement,
  AudioElement,
  VideoElement,
  MapElement,
} from '../../types/elements.ts'
import type { PngExportOptions } from '../../types/export.ts'
import { calculateConnectorPath } from '../connectorGeometry.ts'
import { stripHtml } from '../searchEngine.ts'
import { sanitizeFilename } from './jsonExporter.ts'
import { getImageBlob } from '../imageStorage.ts'
import { resolveCloudImageUrl } from '../cloud/imageAssets.ts'

export interface BoardExportBounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
  width: number
  height: number
}

/**
 * Calculates the bounding box for all visible elements on a board,
 * accounting for column child heights, board icon labels, and drawings.
 */
export function calculateExportBounds(
  elements: CanvasElement[],
  defaultEmpty = { width: 640, height: 420 }
): BoardExportBounds {
  const topLevel = elements.filter((el) => el.parentId === null && el.type !== 'line')

  if (topLevel.length === 0) {
    return {
      minX: 0,
      minY: 0,
      maxX: defaultEmpty.width,
      maxY: defaultEmpty.height,
      width: defaultEmpty.width,
      height: defaultEmpty.height,
    }
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  topLevel.forEach((el) => {
    minX = Math.min(minX, el.x)
    minY = Math.min(minY, el.y)
    maxX = Math.max(maxX, el.x + el.width)

    let effectiveHeight = el.height
    // If column, compute expanded height based on children
    if (el.type === 'column') {
      const children = elements.filter((c) => c.parentId === el.id)
      if (children.length > 0) {
        const stackedHeight = children.reduce((sum, c) => sum + (c.height || 140) + 12, 56)
        effectiveHeight = Math.max(el.height, stackedHeight)
      }
    } else if (el.type === 'board') {
      const boardEl = el as BoardElement
      // Icon tiles have title and card count below them
      if (boardEl.content.appearance !== 'card') {
        effectiveHeight = Math.max(el.height, 142)
      }
    }

    maxY = Math.max(maxY, el.y + effectiveHeight)
  })

  // Ensure minimum reasonable canvas dimensions
  const width = Math.max(maxX - minX, 320)
  const height = Math.max(maxY - minY, 240)

  return { minX, minY, maxX, maxY, width, height }
}

/**
 * Safe rounded rectangle drawing helper
 */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 6
) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
  } else {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }
}

/**
 * Helper to wrap text into multiple lines given a max width
 */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let currentLine = words[0] || ''

  for (let i = 1; i < words.length; i++) {
    const word = words[i]
    const testLine = `${currentLine} ${word}`
    const width = ctx.measureText(testLine).width
    if (width < maxWidth) {
      currentLine = testLine
    } else {
      lines.push(currentLine)
      currentLine = word
    }
  }
  if (currentLine) {
    lines.push(currentLine)
  }
  return lines
}

/**
 * Resolves an image element's actual display source URL
 */
async function resolveImageSrc(el: ImageElement): Promise<{ src: string; isRevocable: boolean } | null> {
  const { content } = el
  if (content.assetId) {
    try {
      const blob = await getImageBlob(content.assetId)
      if (blob) {
        return { src: URL.createObjectURL(blob), isRevocable: true }
      }
    } catch {}
  }
  if (content.storagePath) {
    try {
      const signed = await resolveCloudImageUrl(content.storagePath)
      if (signed) {
        return { src: signed, isRevocable: false }
      }
    } catch {}
  }
  if (content.imageUrl && content.imageUrl.trim()) {
    return { src: content.imageUrl.trim(), isRevocable: false }
  }
  return null
}

/**
 * Pre-loads an image asynchronously
 */
function loadImageAsync(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') return resolve(null)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/**
 * Renders the board elements onto an offscreen canvas surface
 */
export async function renderBoardToCanvas(
  board: Board,
  allElements: CanvasElement[],
  options: PngExportOptions
): Promise<{
  canvas: HTMLCanvasElement
  dataUrl: string
  bounds: BoardExportBounds
  pixelWidth: number
  pixelHeight: number
}> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas rendering is only supported in browser environments')
  }

  const boardElements = allElements.filter((el) => el.boardId === board.id)
  const bounds = calculateExportBounds(boardElements)
  const padding = options.padding ?? 60
  const scale = options.scale ?? 2 // Retina high DPI by default

  const contentW = bounds.width + padding * 2
  const contentH = bounds.height + padding * 2
  const pixelWidth = Math.ceil(contentW * scale)
  const pixelHeight = Math.ceil(contentH * scale)

  const canvas = document.createElement('canvas')
  canvas.width = pixelWidth
  canvas.height = pixelHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not obtain 2D canvas context')

  // Apply scale
  ctx.scale(scale, scale)

  // Pre-load all images on this board (both canvas cards and column children)
  const imageElements = boardElements.filter((el) => el.type === 'image') as ImageElement[]
  const loadedImages: Record<string, HTMLImageElement> = {}
  const revocableUrls: string[] = []

  await Promise.all(
    imageElements.map(async (imgEl) => {
      const resolved = await resolveImageSrc(imgEl)
      if (!resolved) return
      if (resolved.isRevocable) revocableUrls.push(resolved.src)
      const img = await loadImageAsync(resolved.src)
      if (img && img.naturalWidth > 0) {
        loadedImages[imgEl.id] = img
      }
    })
  )

  // 1. Draw Background
  if (options.background === 'white') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, contentW, contentH)
  } else if (options.background === 'grid') {
    ctx.fillStyle = '#f5f6f8'
    ctx.fillRect(0, 0, contentW, contentH)

    // Draw dot grid
    ctx.fillStyle = '#d1d5db'
    const gridSize = 24
    for (let x = 0; x < contentW; x += gridSize) {
      for (let y = 0; y < contentH; y += gridSize) {
        ctx.beginPath()
        ctx.arc(x, y, 1, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  // Offset origin so content is padded and centered
  const originX = padding - bounds.minX
  const originY = padding - bounds.minY

  // Elements map for quick lookup
  const elementsMap: Record<string, CanvasElement> = {}
  boardElements.forEach((el) => {
    elementsMap[el.id] = el
  })

  // Separate connectors, top-level cards, and column children
  const connectors = boardElements.filter((e) => e.type === 'line') as LineElement[]
  const topLevelCards = boardElements.filter((e) => e.parentId === null && e.type !== 'line')
  const columnChildrenMap: Record<string, CanvasElement[]> = {}

  boardElements.forEach((e) => {
    if (e.parentId) {
      if (!columnChildrenMap[e.parentId]) columnChildrenMap[e.parentId] = []
      columnChildrenMap[e.parentId].push(e)
    }
  })

  // Sort children by order
  Object.values(columnChildrenMap).forEach((children) => {
    children.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  })

  // 2. Render Connectors (behind cards)
  connectors.forEach((conn) => {
    const src = elementsMap[conn.content.sourceId]
    const tgt = elementsMap[conn.content.targetId]
    if (!src || !tgt) return

    const geom = calculateConnectorPath(
      src,
      tgt,
      conn.content.sourceAnchor,
      conn.content.targetAnchor,
      conn.content.style?.path
    )

    const sx = geom.start.x + originX
    const sy = geom.start.y + originY
    const tx = geom.end.x + originX
    const ty = geom.end.y + originY

    ctx.save()
    ctx.strokeStyle = conn.content.style?.stroke || '#2563eb'
    ctx.lineWidth = conn.content.style?.strokeWidth || 2

    if (conn.content.style?.dash === 'dashed') {
      ctx.setLineDash([8, 6])
    } else if (conn.content.style?.dash === 'dotted') {
      ctx.setLineDash([3, 4])
    } else {
      ctx.setLineDash([])
    }

    ctx.beginPath()
    ctx.moveTo(sx, sy)

    if (conn.content.style?.path === 'straight') {
      ctx.lineTo(tx, ty)
    } else {
      const cp1x = geom.cp1.x + originX
      const cp1y = geom.cp1.y + originY
      const cp2x = geom.cp2.x + originX
      const cp2y = geom.cp2.y + originY
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, tx, ty)
    }
    ctx.stroke()

    // Draw Arrowhead at target
    const angle = Math.atan2(ty - (geom.cp2 ? geom.cp2.y + originY : sy), tx - (geom.cp2 ? geom.cp2.x + originX : sx))
    ctx.fillStyle = conn.content.style?.stroke || '#2563eb'
    ctx.beginPath()
    ctx.moveTo(tx, ty)
    ctx.lineTo(tx - 10 * Math.cos(angle - Math.PI / 6), ty - 10 * Math.sin(angle - Math.PI / 6))
    ctx.lineTo(tx - 10 * Math.cos(angle + Math.PI / 6), ty - 10 * Math.sin(angle + Math.PI / 6))
    ctx.closePath()
    ctx.fill()

    // Connector label if present
    if (conn.content.label) {
      const midX = (sx + tx) / 2
      const midY = (sy + ty) / 2
      ctx.font = '500 11px system-ui, sans-serif'
      const textW = ctx.measureText(conn.content.label).width
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
      roundRect(ctx, midX - textW / 2 - 6, midY - 10, textW + 12, 20, 4)
      ctx.fill()
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.fillStyle = '#1e293b'
      ctx.fillText(conn.content.label, midX - textW / 2, midY + 4)
    }

    ctx.restore()
  })

  // 3. Helper to draw single card content
  const drawCard = (el: CanvasElement, cardX: number, cardY: number, cardW: number, cardH: number) => {
    ctx.save()

    if (el.type === 'note') {
      const noteContent = (el as NoteElement).content
      const bg = noteContent.backgroundColor || '#ffffff'
      ctx.fillStyle = bg
      roundRect(ctx, cardX, cardY, cardW, cardH, 8)
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1
      ctx.stroke()

      // Plaintext extracted from HTML
      const plainText = stripHtml(noteContent.text || '')
      ctx.fillStyle = noteContent.textColor || (bg === '#1e293b' ? '#ffffff' : '#1e293b')
      const fontSize = noteContent.fontSize === 'large' ? 15 : noteContent.fontSize === 'small' ? 12 : 13
      ctx.font = `normal ${fontSize}px system-ui, sans-serif`

      const lines = plainText.split('\n').flatMap((line) => wrapText(ctx, line, cardW - 28))
      let lineY = cardY + 24
      lines.slice(0, Math.floor((cardH - 28) / (fontSize * 1.4))).forEach((l) => {
        ctx.fillText(l, cardX + 14, lineY)
        lineY += fontSize * 1.4
      })
    } else if (el.type === 'todo') {
      const todoContent = (el as TodoElement).content
      ctx.fillStyle = '#ffffff'
      roundRect(ctx, cardX, cardY, cardW, cardH, 8)
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1
      ctx.stroke()

      // Title
      ctx.fillStyle = '#0f172a'
      ctx.font = '600 13px system-ui, sans-serif'
      ctx.fillText(todoContent.title || 'To-do List', cardX + 14, cardY + 22)

      // Tasks
      let taskY = cardY + 42
      ;(todoContent.tasks || []).slice(0, 8).forEach((task) => {
        // Checkbox
        ctx.strokeStyle = task.done ? '#10b981' : '#cbd5e1'
        ctx.fillStyle = task.done ? '#10b981' : '#ffffff'
        ctx.lineWidth = 1.5
        roundRect(ctx, cardX + 14, taskY - 11, 14, 14, 3)
        ctx.fill()
        ctx.stroke()

        if (task.done) {
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(cardX + 17, taskY - 4)
          ctx.lineTo(cardX + 20, taskY - 1)
          ctx.lineTo(cardX + 25, taskY - 7)
          ctx.stroke()
        }

        // Text
        ctx.font = 'normal 12px system-ui, sans-serif'
        ctx.fillStyle = task.done ? '#94a3b8' : '#334155'
        ctx.fillText(task.text, cardX + 36, taskY)

        if (task.done) {
          const textW = ctx.measureText(task.text).width
          ctx.strokeStyle = '#94a3b8'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(cardX + 36, taskY - 4)
          ctx.lineTo(cardX + 36 + textW, taskY - 4)
          ctx.stroke()
        }

        taskY += 24
      })
    } else if (el.type === 'link') {
      const linkContent = (el as LinkElement).content
      ctx.fillStyle = '#ffffff'
      roundRect(ctx, cardX, cardY, cardW, cardH, 8)
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1
      ctx.stroke()

      // Domain pill
      ctx.fillStyle = '#eff6ff'
      roundRect(ctx, cardX + 14, cardY + 14, Math.min(ctx.measureText(linkContent.domain || 'LINK').width + 16, cardW - 28), 18, 4)
      ctx.fill()
      ctx.fillStyle = '#2563eb'
      ctx.font = '600 10px system-ui, sans-serif'
      ctx.fillText((linkContent.domain || 'LINK').toUpperCase(), cardX + 22, cardY + 27)

      // Title
      ctx.fillStyle = '#0f172a'
      ctx.font = '600 13px system-ui, sans-serif'
      ctx.fillText(linkContent.title || 'Web Link', cardX + 14, cardY + 54)

      // Description
      if (linkContent.description) {
        ctx.fillStyle = '#64748b'
        ctx.font = 'normal 11px system-ui, sans-serif'
        const lines = wrapText(ctx, linkContent.description, cardW - 28)
        lines.slice(0, 2).forEach((l, idx) => {
          ctx.fillText(l, cardX + 14, cardY + 74 + idx * 16)
        })
      }
    } else if (el.type === 'image') {
      const imgEl = el as ImageElement
      const img = loadedImages[el.id]
      const caption = imgEl.content.caption?.trim()

      ctx.fillStyle = '#ffffff'
      roundRect(ctx, cardX, cardY, cardW, cardH, 8)
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1
      ctx.stroke()

      const captionH = caption ? 32 : 0
      const imgDrawH = cardH - captionH

      if (img) {
        ctx.save()
        // Clip to rounded top corners
        roundRect(ctx, cardX, cardY, cardW, caption ? imgDrawH : cardH, 8)
        ctx.clip()

        // Draw image covering the box preserving aspect ratio
        const imgAspect = img.naturalWidth / img.naturalHeight
        const boxAspect = cardW / imgDrawH
        let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight

        if (imgAspect > boxAspect) {
          sw = img.naturalHeight * boxAspect
          sx = (img.naturalWidth - sw) / 2
        } else {
          sh = img.naturalWidth / boxAspect
          sy = (img.naturalHeight - sh) / 2
        }

        ctx.drawImage(img, sx, sy, sw, sh, cardX, cardY, cardW, imgDrawH)
        ctx.restore()
      } else {
        // Fallback placeholder
        ctx.fillStyle = '#f8fafc'
        roundRect(ctx, cardX, cardY, cardW, imgDrawH, 8)
        ctx.fill()
        ctx.fillStyle = '#94a3b8'
        ctx.font = '500 12px system-ui, sans-serif'
        ctx.fillText('Image', cardX + cardW / 2 - 16, cardY + imgDrawH / 2)
      }

      // Draw caption at bottom if provided
      if (caption) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(cardX, cardY + imgDrawH, cardW, captionH)
        ctx.strokeStyle = '#f1f5f9'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(cardX, cardY + imgDrawH)
        ctx.lineTo(cardX + cardW, cardY + imgDrawH)
        ctx.stroke()

        ctx.fillStyle = '#475569'
        ctx.font = '500 12px system-ui, sans-serif'
        const truncCaption = ctx.measureText(caption).width > cardW - 24
          ? caption.slice(0, 32) + '…'
          : caption
        ctx.fillText(truncCaption, cardX + 12, cardY + imgDrawH + 20)
      }
    } else if (el.type === 'board') {
      const boardEl = el as BoardElement
      const title = boardEl.content.title || 'Board'
      const headerColor = boardEl.content.headerColor || '#d3abb4'

      // Calculate accurate sub-board card count
      const childCount = allElements.filter(
        (e) => e.boardId === boardEl.content.childBoardId && e.type !== 'line'
      ).length || boardEl.content.cardCount || 0
      const countLabel = `${childCount} ${childCount === 1 ? 'card' : 'cards'}`

      if (boardEl.content.appearance === 'card') {
        // Card format
        ctx.fillStyle = '#ffffff'
        roundRect(ctx, cardX, cardY, cardW, cardH, 8)
        ctx.fill()
        ctx.strokeStyle = '#e2e8f0'
        ctx.lineWidth = 1
        ctx.stroke()

        // Header band
        ctx.fillStyle = headerColor
        roundRect(ctx, cardX, cardY, cardW, 26, 8)
        ctx.fill()

        // Board Title
        ctx.fillStyle = '#0f172a'
        ctx.font = '600 13px system-ui, sans-serif'
        ctx.fillText(title, cardX + 14, cardY + 46)

        // Subtitle
        ctx.fillStyle = '#64748b'
        ctx.font = 'normal 11px system-ui, sans-serif'
        ctx.fillText(countLabel, cardX + 14, cardY + 64)
      } else {
        // Milanote Icon Tile Appearance (Default)
        const tileW = Math.min(cardW, 96)
        const tileH = Math.min(cardH, 96)
        const tileX = cardX + (cardW - tileW) / 2
        const tileY = cardY

        // 1. Coloured Icon Tile
        ctx.fillStyle = headerColor
        roundRect(ctx, tileX, tileY, tileW, tileH, 22)
        ctx.fill()

        // Center badge with initial letter
        const badgeSize = 34
        const badgeX = tileX + (tileW - badgeSize) / 2
        const badgeY = tileY + (tileH - badgeSize) / 2
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
        roundRect(ctx, badgeX, badgeY, badgeSize, badgeSize, 10)
        ctx.fill()
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
        ctx.lineWidth = 1
        ctx.stroke()

        // White monogram letter
        ctx.fillStyle = '#ffffff'
        ctx.font = 'bold 15px system-ui, sans-serif'
        ctx.textAlign = 'center'
        const initial = title.charAt(0).toUpperCase() || 'M'
        ctx.fillText(initial, badgeX + badgeSize / 2, badgeY + badgeSize / 2 + 5)
        ctx.textAlign = 'left' // reset

        // 2. Title Below Tile
        ctx.fillStyle = '#1e293b'
        ctx.font = '600 14.5px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(title, cardX + cardW / 2, tileY + tileH + 20)

        // 3. Subtitle (Cards Count)
        ctx.fillStyle = '#64748b'
        ctx.font = 'normal 12px system-ui, sans-serif'
        ctx.fillText(countLabel, cardX + cardW / 2, tileY + tileH + 36)
        ctx.textAlign = 'left' // reset
      }
    } else if (el.type === 'sketch') {
      const sketchEl = el as SketchElement
      const { strokes = [], viewWidth = 300, viewHeight = 200 } = sketchEl.content

      // Card Container
      ctx.fillStyle = '#ffffff'
      roundRect(ctx, cardX, cardY, cardW, cardH, 8)
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1
      ctx.stroke()

      // Header Bar
      const headerH = 30
      ctx.fillStyle = '#f8fafc'
      roundRect(ctx, cardX, cardY, cardW, headerH, 8)
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(cardX, cardY + headerH)
      ctx.lineTo(cardX + cardW, cardY + headerH)
      ctx.stroke()

      // "Sketch" label
      ctx.fillStyle = '#64748b'
      ctx.font = '500 11px system-ui, sans-serif'
      ctx.fillText('Sketch', cardX + 10, cardY + 19)

      // Color dots in header
      const dots = ['#1b2536', '#e5483b', '#2f80ed', '#27ae60', '#f2994a']
      let dotX = cardX + cardW - 74
      dots.forEach((dotColor) => {
        ctx.fillStyle = dotColor
        ctx.beginPath()
        ctx.arc(dotX, cardY + 15, 3.5, 0, Math.PI * 2)
        ctx.fill()
        dotX += 11
      })

      // Undo icon hint
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(cardX + cardW - 14, cardY + 15, 4, Math.PI * 0.3, Math.PI * 1.8)
      ctx.stroke()

      // Drawing strokes inside the pad
      const padX = cardX
      const padY = cardY + headerH
      const padW = cardW
      const padH = cardH - headerH

      ctx.save()
      roundRect(ctx, padX, padY, padW, padH, 6)
      ctx.clip()

      strokes.forEach((stroke) => {
        const pts = stroke.points || []
        if (pts.length < 2) return

        ctx.strokeStyle = stroke.color || '#1b2536'
        ctx.lineWidth = stroke.width || 2
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'

        ctx.beginPath()
        const startX = padX + (pts[0] / viewWidth) * padW
        const startY = padY + (pts[1] / viewHeight) * padH
        ctx.moveTo(startX, startY)

        for (let i = 2; i < pts.length; i += 2) {
          const px = padX + (pts[i] / viewWidth) * padW
          const py = padY + (pts[i + 1] / viewHeight) * padH
          ctx.lineTo(px, py)
        }
        ctx.stroke()
      })
      ctx.restore()
    } else if (el.type === 'draw') {
      const drawEl = el as DrawElement
      const strokes =
        drawEl.content.strokes && drawEl.content.strokes.length > 0
          ? drawEl.content.strokes
          : drawEl.content.points && drawEl.content.points.length > 0
          ? [
              {
                points: drawEl.content.points,
                strokeColor: drawEl.content.strokeColor || '#2b3442',
                strokeWidth: drawEl.content.strokeWidth || 4,
              },
            ]
          : []

      strokes.forEach((stroke) => {
        const pts = stroke.points || []
        if (pts.length === 0) return

        ctx.save()
        ctx.strokeStyle = stroke.strokeColor || '#2b3442'
        ctx.fillStyle = stroke.strokeColor || '#2b3442'
        const w = stroke.strokeWidth || 4
        ctx.lineWidth = w
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'

        if (pts.length === 1) {
          ctx.beginPath()
          ctx.arc(cardX + pts[0].x, cardY + pts[0].y, w / 2, 0, Math.PI * 2)
          ctx.fill()
        } else if (pts.length === 2) {
          ctx.beginPath()
          ctx.moveTo(cardX + pts[0].x, cardY + pts[0].y)
          ctx.lineTo(cardX + pts[1].x, cardY + pts[1].y)
          ctx.stroke()
        } else {
          // Smooth curve using midpoint quadratic beziers
          ctx.beginPath()
          ctx.moveTo(cardX + pts[0].x, cardY + pts[0].y)
          for (let i = 1; i < pts.length - 1; i++) {
            const midX = cardX + (pts[i].x + pts[i + 1].x) / 2
            const midY = cardY + (pts[i].y + pts[i + 1].y) / 2
            ctx.quadraticCurveTo(cardX + pts[i].x, cardY + pts[i].y, midX, midY)
          }
          ctx.lineTo(cardX + pts[pts.length - 1].x, cardY + pts[pts.length - 1].y)
          ctx.stroke()
        }
        ctx.restore()
      })
    } else if (el.type === 'file') {
      const fileEl = el as FileElement
      const fileName = fileEl.content.fileName || 'Document.pdf'
      const ext = fileName.split('.').pop()?.toUpperCase() || 'FILE'

      ctx.fillStyle = '#ffffff'
      roundRect(ctx, cardX, cardY, cardW, cardH, 8)
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1
      ctx.stroke()

      // Extension badge
      ctx.fillStyle = '#fef2f2'
      roundRect(ctx, cardX + 14, cardY + 16, 36, 40, 6)
      ctx.fill()
      ctx.strokeStyle = '#fecaca'
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.fillStyle = '#dc2626'
      ctx.font = 'bold 10px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(ext.slice(0, 4), cardX + 32, cardY + 39)
      ctx.textAlign = 'left'

      // File name & info
      ctx.fillStyle = '#0f172a'
      ctx.font = '600 13px system-ui, sans-serif'
      ctx.fillText(fileName.length > 20 ? fileName.slice(0, 18) + '…' : fileName, cardX + 60, cardY + 32)

      ctx.fillStyle = '#64748b'
      ctx.font = 'normal 11px system-ui, sans-serif'
      ctx.fillText(fileEl.content.mimeType || 'Document file', cardX + 60, cardY + 48)
    } else if (el.type === 'color') {
      const colorEl = el as ColorElement
      const hex = colorEl.content.hex || '#3b82f6'
      const name = colorEl.content.name || 'Color Swatch'

      ctx.fillStyle = '#ffffff'
      roundRect(ctx, cardX, cardY, cardW, cardH, 8)
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1
      ctx.stroke()

      // Swatch color block
      ctx.fillStyle = hex
      roundRect(ctx, cardX, cardY, cardW, cardH - 36, 8)
      ctx.fill()

      // Color info below
      ctx.fillStyle = '#0f172a'
      ctx.font = '600 12px system-ui, sans-serif'
      ctx.fillText(name, cardX + 12, cardY + cardH - 18)

      ctx.fillStyle = '#64748b'
      ctx.font = 'normal 11px monospace'
      ctx.fillText(hex.toUpperCase(), cardX + 12, cardY + cardH - 6)
    } else if (el.type === 'heading') {
      const headingEl = el as HeadingElement
      const text = headingEl.content.text || 'Heading'
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 22px system-ui, sans-serif'
      ctx.fillText(text, cardX + 4, cardY + 28)
    }

    ctx.restore()
  }

  // 4. Render Columns and top-level cards
  topLevelCards.forEach((el) => {
    const cardX = el.x + originX
    const cardY = el.y + originY

    if (el.type === 'column') {
      const children = columnChildrenMap[el.id] || []
      const colW = el.width
      const colH = Math.max(
        el.height,
        children.reduce((sum, c) => sum + (c.height || 140) + 12, 56)
      )

      ctx.save()
      // Column background container
      ctx.fillStyle = (el as ColumnElement).content.color || '#f8fafc'
      roundRect(ctx, cardX, cardY, colW, colH, 10)
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // Column Header Title
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 14px system-ui, sans-serif'
      ctx.fillText((el as ColumnElement).content.title || 'Column', cardX + 14, cardY + 28)

      // Subtitle with count
      const count = children.length
      ctx.fillStyle = '#64748b'
      ctx.font = 'normal 11px system-ui, sans-serif'
      ctx.fillText(`${count} ${count === 1 ? 'card' : 'cards'}`, cardX + 14, cardY + 44)

      // Render stacked children inside column
      let childY = cardY + 54
      children.forEach((child) => {
        const childH = child.height || 140
        drawCard(child, cardX + 10, childY, colW - 20, childH)
        childY += childH + 12
      })

      ctx.restore()
    } else {
      drawCard(el, cardX, cardY, el.width, el.height)
    }
  })

  // 5. Empty board watermark if zero elements
  if (topLevelCards.length === 0) {
    ctx.save()
    ctx.fillStyle = '#94a3b8'
    ctx.font = '500 16px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`Empty Board — "${board.title}"`, contentW / 2, contentH / 2)
    ctx.restore()
  }

  // Revoke any temporary object URLs
  revocableUrls.forEach((u) => {
    try {
      URL.revokeObjectURL(u)
    } catch {}
  })

  const dataUrl = canvas.toDataURL('image/png')
  return {
    canvas,
    dataUrl,
    bounds,
    pixelWidth,
    pixelHeight,
  }
}

/**
 * Triggers a browser download of the active board as a high-resolution PNG image
 */
export async function exportBoardAsPng(
  board: Board,
  elements: CanvasElement[],
  options: PngExportOptions
): Promise<string> {
  const result = await renderBoardToCanvas(board, elements, options)
  const filename = options.filename || sanitizeFilename(board.title, 'png')

  if (typeof document !== 'undefined') {
    const anchor = document.createElement('a')
    anchor.href = result.dataUrl
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
  }

  return result.dataUrl
}
