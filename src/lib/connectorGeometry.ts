import type { CanvasElement, ConnectorAnchor } from '../types/elements.ts'

export interface Point {
  x: number
  y: number
}

export interface Vector {
  x: number
  y: number
}

export interface AnchorPoint extends Point {
  anchor: 'top' | 'right' | 'bottom' | 'left'
  normal: Vector
}

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Returns the 4 cardinal connection anchor positions with their outward normals for an element bounding box
 */
export function getElementAnchors(box: BoundingBox): Record<'top' | 'right' | 'bottom' | 'left', AnchorPoint> {
  const { x, y, width, height } = box
  return {
    top: {
      x: x + width / 2,
      y,
      anchor: 'top',
      normal: { x: 0, y: -1 },
    },
    right: {
      x: x + width,
      y: y + height / 2,
      anchor: 'right',
      normal: { x: 1, y: 0 },
    },
    bottom: {
      x: x + width / 2,
      y: y + height,
      anchor: 'bottom',
      normal: { x: 0, y: 1 },
    },
    left: {
      x,
      y: y + height / 2,
      anchor: 'left',
      normal: { x: -1, y: 0 },
    },
  }
}

/**
 * Automatically calculates the best anchor pair between two bounding boxes
 * based on relative centers and distance
 */
export function getOptimalAnchorPair(
  sourceBox: BoundingBox,
  targetBox: BoundingBox
): { sourceAnchor: 'top' | 'right' | 'bottom' | 'left'; targetAnchor: 'top' | 'right' | 'bottom' | 'left' } {
  const sourceCenter = { x: sourceBox.x + sourceBox.width / 2, y: sourceBox.y + sourceBox.height / 2 }
  const targetCenter = { x: targetBox.x + targetBox.width / 2, y: targetBox.y + targetBox.height / 2 }

  const dx = targetCenter.x - sourceCenter.x
  const dy = targetCenter.y - sourceCenter.y

  if (Math.abs(dx) >= Math.abs(dy)) {
    // Dominantly horizontal layout
    if (dx >= 0) {
      return { sourceAnchor: 'right', targetAnchor: 'left' }
    } else {
      return { sourceAnchor: 'left', targetAnchor: 'right' }
    }
  } else {
    // Dominantly vertical layout
    if (dy >= 0) {
      return { sourceAnchor: 'bottom', targetAnchor: 'top' }
    } else {
      return { sourceAnchor: 'top', targetAnchor: 'bottom' }
    }
  }
}

export interface ConnectorGeometryResult {
  start: AnchorPoint
  end: AnchorPoint
  cp1: Point
  cp2: Point
  pathD: string
  midPoint: Point
  length: number
}

/**
 * Calculates straight or cubic Bézier connector path geometry between two elements
 */
export function calculateConnectorPath(
  sourceBox: BoundingBox,
  targetBox: BoundingBox,
  requestedSourceAnchor?: ConnectorAnchor,
  requestedTargetAnchor?: ConnectorAnchor,
  pathType: 'straight' | 'curved' = 'curved',
  bendOffset?: { dx: number; dy: number } | null
): ConnectorGeometryResult {
  const sourceAnchors = getElementAnchors(sourceBox)
  const targetAnchors = getElementAnchors(targetBox)

  const optimal = getOptimalAnchorPair(sourceBox, targetBox)

  const sourceAnchorKey: 'top' | 'right' | 'bottom' | 'left' =
    requestedSourceAnchor && requestedSourceAnchor !== 'auto' ? requestedSourceAnchor : optimal.sourceAnchor

  const targetAnchorKey: 'top' | 'right' | 'bottom' | 'left' =
    requestedTargetAnchor && requestedTargetAnchor !== 'auto' ? requestedTargetAnchor : optimal.targetAnchor

  const start = sourceAnchors[sourceAnchorKey]
  const end = targetAnchors[targetAnchorKey]

  const distance = Math.hypot(end.x - start.x, end.y - start.y)

  // If the user bent the connector manually, build a quadratic Bézier passing
  // directly through the dragged handle point H = defaultMid + bendOffset.
  if (bendOffset && (Math.abs(bendOffset.dx) > 0.5 || Math.abs(bendOffset.dy) > 0.5)) {
    const baseMid = {
      x: (start.x + end.x) / 2,
      y: (start.y + end.y) / 2,
    }
    const handle = {
      x: baseMid.x + bendOffset.dx,
      y: baseMid.y + bendOffset.dy,
    }
    const ctrl = {
      x: 2 * handle.x - 0.5 * (start.x + end.x),
      y: 2 * handle.y - 0.5 * (start.y + end.y),
    }
    const pathD = `M ${start.x} ${start.y} Q ${ctrl.x} ${ctrl.y}, ${end.x} ${end.y}`
    return {
      start,
      end,
      cp1: ctrl,
      cp2: ctrl,
      pathD,
      midPoint: handle,
      length: distance,
    }
  }

  if (pathType === 'straight') {
    const pathD = `M ${start.x} ${start.y} L ${end.x} ${end.y}`
    const midPoint = {
      x: (start.x + end.x) / 2,
      y: (start.y + end.y) / 2,
    }
    return {
      start,
      end,
      cp1: start,
      cp2: end,
      pathD,
      midPoint,
      length: distance,
    }
  }

  // Curved Cubic Bézier
  const offset = Math.max(distance * 0.45, 36)
  const cp1: Point = {
    x: start.x + start.normal.x * offset,
    y: start.y + start.normal.y * offset,
  }
  const cp2: Point = {
    x: end.x + end.normal.x * offset,
    y: end.y + end.normal.y * offset,
  }

  const pathD = `M ${start.x} ${start.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${end.x} ${end.y}`

  // Cubic Bézier midpoint at t = 0.5
  // B(0.5) = 0.125*P0 + 0.375*P1 + 0.375*P2 + 0.125*P3
  const midPoint: Point = {
    x: 0.125 * start.x + 0.375 * cp1.x + 0.375 * cp2.x + 0.125 * end.x,
    y: 0.125 * start.y + 0.375 * cp1.y + 0.375 * cp2.y + 0.125 * end.y,
  }

  return {
    start,
    end,
    cp1,
    cp2,
    pathD,
    midPoint,
    length: distance,
  }
}

/**
 * Calculates draft path following pointer for connector in progress
 */
export function calculateDraftConnectorPath(
  startPoint: Point,
  sourceNormal: Vector,
  currentPoint: Point,
  pathType: 'straight' | 'curved' = 'curved'
): { pathD: string; midPoint: Point } {
  const distance = Math.hypot(currentPoint.x - startPoint.x, currentPoint.y - startPoint.y)

  if (pathType === 'straight') {
    return {
      pathD: `M ${startPoint.x} ${startPoint.y} L ${currentPoint.x} ${currentPoint.y}`,
      midPoint: {
        x: (startPoint.x + currentPoint.x) / 2,
        y: (startPoint.y + currentPoint.y) / 2,
      },
    }
  }

  const offset = Math.max(distance * 0.45, 30)
  const cp1: Point = {
    x: startPoint.x + sourceNormal.x * offset,
    y: startPoint.y + sourceNormal.y * offset,
  }
  const cp2: Point = {
    x: currentPoint.x - sourceNormal.x * (offset * 0.5),
    y: currentPoint.y - sourceNormal.y * (offset * 0.5),
  }

  return {
    pathD: `M ${startPoint.x} ${startPoint.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${currentPoint.x} ${currentPoint.y}`,
    midPoint: {
      x: 0.125 * startPoint.x + 0.375 * cp1.x + 0.375 * cp2.x + 0.125 * currentPoint.x,
      y: 0.125 * startPoint.y + 0.375 * cp1.y + 0.375 * cp2.y + 0.125 * currentPoint.y,
    },
  }
}
