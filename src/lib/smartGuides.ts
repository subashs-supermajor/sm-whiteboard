import type { CanvasElement } from '@/types/elements'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface GuideLine {
  orientation: 'v' | 'h'
  pos: number
  start: number
  end: number
}

export interface DistanceIndicator {
  orientation: 'h' | 'v'
  /** Cross-axis coordinate where the dimension line is drawn */
  cross: number
  from: number
  to: number
  distance: number
  equal?: boolean
}

export interface SmartGuidesState {
  lines: GuideLine[]
  distances: DistanceIndicator[]
}

const SNAP_SCREEN_PX = 6
const MAX_GAP_SHOW = 360

function overlaps(aMin: number, aMax: number, bMin: number, bMax: number): boolean {
  return Math.min(aMax, bMax) - Math.max(aMin, bMin) > 2
}

/**
 * Computes alignment guide lines, magnetic snap offsets, and nearest
 * horizontal/vertical spacing (margin) badges while dragging.
 */
export function computeSmartGuides(
  rawRect: Rect,
  movingIds: Set<string>,
  boardElements: CanvasElement[],
  zoom: number,
  disableSnap = false
): { snappedX: number; snappedY: number; guides: SmartGuidesState } {
  const others = boardElements.filter(
    (el) => !movingIds.has(el.id) && el.parentId === null && el.type !== 'line'
  )

  if (others.length === 0) {
    return { snappedX: rawRect.x, snappedY: rawRect.y, guides: { lines: [], distances: [] } }
  }

  const threshold = Math.max(3, SNAP_SCREEN_PX / Math.max(0.25, zoom))
  let dxSnap = 0
  let dySnap = 0
  let bestDxDist = threshold + 0.001
  let bestDyDist = threshold + 0.001

  const rawCx = rawRect.x + rawRect.width / 2
  const rawR = rawRect.x + rawRect.width
  const rawCy = rawRect.y + rawRect.height / 2
  const rawB = rawRect.y + rawRect.height

  // 1. Edge & center alignment snap
  for (const el of others) {
    const oCx = el.x + el.width / 2
    const oR = el.x + el.width
    const oCy = el.y + el.height / 2
    const oB = el.y + el.height

    const xPairs: Array<[number, number]> = [
      [rawRect.x, el.x],
      [rawRect.x, oR],
      [rawR, el.x],
      [rawR, oR],
      [rawCx, oCx],
    ]
    for (const [a, b] of xPairs) {
      const d = Math.abs(b - a)
      if (d < bestDxDist) {
        bestDxDist = d
        dxSnap = b - a
      }
    }

    const yPairs: Array<[number, number]> = [
      [rawRect.y, el.y],
      [rawRect.y, oB],
      [rawB, el.y],
      [rawB, oB],
      [rawCy, oCy],
    ]
    for (const [a, b] of yPairs) {
      const d = Math.abs(b - a)
      if (d < bestDyDist) {
        bestDyDist = d
        dySnap = b - a
      }
    }
  }

  // 2. Equal-spacing snap (match gap between adjacent cards on same row/col)
  if (!disableSnap && bestDxDist > threshold) {
    const rowNeighbors = others.filter((el) => overlaps(rawRect.y, rawB, el.y, el.y + el.height))
    const leftNeighbor = rowNeighbors
      .filter((el) => el.x + el.width <= rawRect.x)
      .sort((a, b) => b.x + b.width - (a.x + a.width))[0]
    if (leftNeighbor) {
      const prevLeft = rowNeighbors
        .filter((el) => el.id !== leftNeighbor.id && el.x + el.width <= leftNeighbor.x)
        .sort((a, b) => b.x + b.width - (a.x + a.width))[0]
      if (prevLeft) {
        const targetGap = leftNeighbor.x - (prevLeft.x + prevLeft.width)
        const currentGap = rawRect.x - (leftNeighbor.x + leftNeighbor.width)
        if (targetGap > 0 && Math.abs(targetGap - currentGap) < threshold) {
          dxSnap = targetGap - currentGap
          bestDxDist = Math.abs(dxSnap)
        }
      }
    }
  }

  if (!disableSnap && bestDyDist > threshold) {
    const colNeighbors = others.filter((el) => overlaps(rawRect.x, rawR, el.x, el.x + el.width))
    const topNeighbor = colNeighbors
      .filter((el) => el.y + el.height <= rawRect.y)
      .sort((a, b) => b.y + b.height - (a.y + a.height))[0]
    if (topNeighbor) {
      const prevTop = colNeighbors
        .filter((el) => el.id !== topNeighbor.id && el.y + el.height <= topNeighbor.y)
        .sort((a, b) => b.y + b.height - (a.y + a.height))[0]
      if (prevTop) {
        const targetGap = topNeighbor.y - (prevTop.y + prevTop.height)
        const currentGap = rawRect.y - (topNeighbor.y + topNeighbor.height)
        if (targetGap > 0 && Math.abs(targetGap - currentGap) < threshold) {
          dySnap = targetGap - currentGap
          bestDyDist = Math.abs(dySnap)
        }
      }
    }
  }

  const x = disableSnap ? rawRect.x : rawRect.x + (bestDxDist <= threshold ? dxSnap : 0)
  const y = disableSnap ? rawRect.y : rawRect.y + (bestDyDist <= threshold ? dySnap : 0)
  const r = x + rawRect.width
  const b = y + rawRect.height
  const cx = x + rawRect.width / 2
  const cy = y + rawRect.height / 2

  // 3. Build visible alignment lines for the final position
  const lines: GuideLine[] = []
  const eps = 0.75
  const vLines = new Map<number, { start: number; end: number }>()
  const hLines = new Map<number, { start: number; end: number }>()

  const addV = (pos: number, s: number, e: number) => {
    const key = Math.round(pos)
    const cur = vLines.get(key)
    if (cur) {
      cur.start = Math.min(cur.start, s)
      cur.end = Math.max(cur.end, e)
    } else {
      vLines.set(key, { start: s, end: e })
    }
  }

  const addH = (pos: number, s: number, e: number) => {
    const key = Math.round(pos)
    const cur = hLines.get(key)
    if (cur) {
      cur.start = Math.min(cur.start, s)
      cur.end = Math.max(cur.end, e)
    } else {
      hLines.set(key, { start: s, end: e })
    }
  }

  for (const el of others) {
    const oCx = el.x + el.width / 2
    const oR = el.x + el.width
    const oCy = el.y + el.height / 2
    const oB = el.y + el.height

    for (const [a, pos] of [
      [x, el.x],
      [x, oR],
      [r, el.x],
      [r, oR],
      [cx, oCx],
    ]) {
      if (Math.abs(a - pos) <= eps) addV(pos, Math.min(y, el.y), Math.max(b, oB))
    }

    for (const [a, pos] of [
      [y, el.y],
      [y, oB],
      [b, el.y],
      [b, oB],
      [cy, oCy],
    ]) {
      if (Math.abs(a - pos) <= eps) addH(pos, Math.min(x, el.x), Math.max(r, oR))
    }
  }

  for (const [pos, span] of vLines) {
    lines.push({ orientation: 'v', pos, start: span.start - 12, end: span.end + 12 })
  }
  for (const [pos, span] of hLines) {
    lines.push({ orientation: 'h', pos, start: span.start - 12, end: span.end + 12 })
  }

  // 4. Nearest spacing / margin indicators (left, right, top, bottom)
  const distances: DistanceIndicator[] = []
  const hCandidates = others.filter((el) => overlaps(y, b, el.y, el.y + el.height))
  const leftEl = hCandidates
    .filter((el) => el.x + el.width <= x + 0.5)
    .sort((a, bEl) => bEl.x + bEl.width - (a.x + a.width))[0]
  const rightEl = hCandidates
    .filter((el) => el.x >= r - 0.5)
    .sort((a, bEl) => a.x - bEl.x)[0]

  const leftGap = leftEl ? Math.round(x - (leftEl.x + leftEl.width)) : null
  const rightGap = rightEl ? Math.round(rightEl.x - r) : null
  const hEqual = leftGap !== null && rightGap !== null && Math.abs(leftGap - rightGap) <= 1

  if (leftEl && leftGap !== null && leftGap > 0 && leftGap <= MAX_GAP_SHOW) {
    const cross = (Math.max(y, leftEl.y) + Math.min(b, leftEl.y + leftEl.height)) / 2
    distances.push({
      orientation: 'h',
      cross,
      from: leftEl.x + leftEl.width,
      to: x,
      distance: leftGap,
      equal: hEqual,
    })
  }
  if (rightEl && rightGap !== null && rightGap > 0 && rightGap <= MAX_GAP_SHOW) {
    const cross = (Math.max(y, rightEl.y) + Math.min(b, rightEl.y + rightEl.height)) / 2
    distances.push({
      orientation: 'h',
      cross,
      from: r,
      to: rightEl.x,
      distance: rightGap,
      equal: hEqual,
    })
  }

  const vCandidates = others.filter((el) => overlaps(x, r, el.x, el.x + el.width))
  const topEl = vCandidates
    .filter((el) => el.y + el.height <= y + 0.5)
    .sort((a, bEl) => bEl.y + bEl.height - (a.y + a.height))[0]
  const bottomEl = vCandidates
    .filter((el) => el.y >= b - 0.5)
    .sort((a, bEl) => a.y - bEl.y)[0]

  const topGap = topEl ? Math.round(y - (topEl.y + topEl.height)) : null
  const bottomGap = bottomEl ? Math.round(bottomEl.y - b) : null
  const vEqual = topGap !== null && bottomGap !== null && Math.abs(topGap - bottomGap) <= 1

  if (topEl && topGap !== null && topGap > 0 && topGap <= MAX_GAP_SHOW) {
    const cross = (Math.max(x, topEl.x) + Math.min(r, topEl.x + topEl.width)) / 2
    distances.push({
      orientation: 'v',
      cross,
      from: topEl.y + topEl.height,
      to: y,
      distance: topGap,
      equal: vEqual,
    })
  }
  if (bottomEl && bottomGap !== null && bottomGap > 0 && bottomGap <= MAX_GAP_SHOW) {
    const cross = (Math.max(x, bottomEl.x) + Math.min(r, bottomEl.x + bottomEl.width)) / 2
    distances.push({
      orientation: 'v',
      cross,
      from: b,
      to: bottomEl.y,
      distance: bottomGap,
      equal: vEqual,
    })
  }

  return {
    snappedX: x,
    snappedY: y,
    guides: { lines, distances },
  }
}
