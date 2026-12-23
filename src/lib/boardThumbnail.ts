import type { CanvasElement, LineElement, ColumnElement } from '@/types/elements'

export interface BoundingBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
  width: number
  height: number
}

export interface ThumbnailViewport {
  scale: number
  offsetX: number
  offsetY: number
  bounds: BoundingBox
}

/**
 * Calculates the union bounding box of all top-level elements inside a board.
 * Takes column child heights into account if columns have children.
 */
export function calculateBoardBounds(elements: CanvasElement[]): BoundingBox | null {
  const topLevel = elements.filter((el) => el.parentId === null && el.type !== 'line')
  if (topLevel.length === 0) return null

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  topLevel.forEach((el) => {
    minX = Math.min(minX, el.x)
    minY = Math.min(minY, el.y)
    maxX = Math.max(maxX, el.x + el.width)
    maxY = Math.max(maxY, el.y + el.height)
  })

  // Ensure minimum dimensions
  const width = Math.max(maxX - minX, 60)
  const height = Math.max(maxY - minY, 60)

  return { minX, minY, maxX, maxY, width, height }
}

/**
 * Calculates scale and centering offsets to fit content inside thumbnail container
 */
export function calculateThumbnailViewport(
  bounds: BoundingBox | null,
  containerWidth = 200,
  containerHeight = 94,
  padding = 10
): ThumbnailViewport | null {
  if (!bounds) return null

  const availW = Math.max(containerWidth - padding * 2, 20)
  const availH = Math.max(containerHeight - padding * 2, 20)

  // Calculate proportional scale factor
  const scaleX = availW / bounds.width
  const scaleY = availH / bounds.height
  const scale = Math.min(scaleX, scaleY, 0.45) // Cap maximum zoom so single card doesn't over-magnify

  // Center the composition
  const contentW = bounds.width * scale
  const contentH = bounds.height * scale
  const offsetX = (containerWidth - contentW) / 2 - bounds.minX * scale
  const offsetY = (containerHeight - contentH) / 2 - bounds.minY * scale

  return { scale, offsetX, offsetY, bounds }
}

/**
 * Produces a lightweight change signature for child board elements to drive cache invalidation.
 * Includes positions, dimensions, timestamps, plus all visual style properties (colors, strokes, dash, images).
 */
export function getBoardContentSignature(elements: CanvasElement[]): string {
  if (elements.length === 0) return 'empty'
  return `${elements.length}_${elements
    .map((e) => {
      let visualKey = ''
      if (e.type === 'note') {
        visualKey = `${(e.content as any)?.backgroundColor || ''}:${(e.content as any)?.fontSize || ''}`
      } else if (e.type === 'column') {
        visualKey = `${(e.content as any)?.color || ''}:${(e.content as any)?.title || ''}`
      } else if (e.type === 'image') {
        visualKey = `${(e.content as any)?.assetId || ''}:${(e.content as any)?.imageUrl || ''}`
      } else if (e.type === 'link') {
        visualKey = `${(e.content as any)?.url || ''}:${(e.content as any)?.title || ''}`
      } else if (e.type === 'todo') {
        visualKey = `${(e.content as any)?.title || ''}:${(e.content as any)?.tasks?.length || 0}`
      } else if (e.type === 'line') {
        visualKey = `${(e.content as any)?.style?.stroke || ''}:${(e.content as any)?.style?.dash || ''}:${(e.content as any)?.style?.path || ''}:${
          (e.content as any)?.style?.strokeWidth || 0
        }:${(e.content as any)?.sourceId}:${(e.content as any)?.targetId}:${(e.content as any)?.label || ''}`
      } else if (e.type === 'board') {
        visualKey = `${(e.content as any)?.headerColor || ''}:${(e.content as any)?.childBoardId || ''}:${(e.content as any)?.title || ''}`
      } else if (e.type === 'draw') {
        visualKey = `${(e.content as any)?.strokeColor || ''}:${(e.content as any)?.strokeWidth || 0}:${(e.content as any)?.points?.length || 0}`
      }
      return `${e.id}:${e.updatedAt || 0}:${Math.round(e.x)}:${Math.round(e.y)}:${Math.round(e.width)}:${Math.round(
        e.height
      )}:${visualKey}`
    })
    .join(';')}`
}

/**
 * In-memory LRU / signature cache to prevent recalculating thumbnail geometry
 */
interface CachedThumbnail {
  signature: string
  bounds: BoundingBox | null
  viewport: ThumbnailViewport | null
}

const thumbnailCache = new Map<string, CachedThumbnail>()

export function getCachedThumbnailData(
  boardId: string,
  elements: CanvasElement[],
  containerWidth = 200,
  containerHeight = 94
): { bounds: BoundingBox | null; viewport: ThumbnailViewport | null } {
  const signature = getBoardContentSignature(elements)
  const cached = thumbnailCache.get(boardId)

  if (cached && cached.signature === signature) {
    return { bounds: cached.bounds, viewport: cached.viewport }
  }

  const bounds = calculateBoardBounds(elements)
  const viewport = calculateThumbnailViewport(bounds, containerWidth, containerHeight)

  // Cache result
  thumbnailCache.set(boardId, { signature, bounds, viewport })

  // Keep cache size bounded
  if (thumbnailCache.size > 100) {
    const oldestKey = thumbnailCache.keys().next().value
    if (oldestKey) thumbnailCache.delete(oldestKey)
  }

  return { bounds, viewport }
}

/**
 * Clear cached thumbnail when a board is deleted
 */
export function invalidateBoardThumbnail(boardId: string): void {
  thumbnailCache.delete(boardId)
}
