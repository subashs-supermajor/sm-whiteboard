/**
 * Image editor maths (crop / rotate / flip, background removal, the
 * diagonal reveal). Pure: no browser APIs, so it runs in Node tests.
 */

/** Crop box in the displayed (rotated and flipped) image, as fractions 0..1 */
export interface CropRect {
  x: number
  y: number
  w: number
  h: number
}

export interface EditState {
  /** Clockwise degrees applied after the flips: 0, 90, 180 or 270 */
  rotation: number
  flipH: boolean
  flipV: boolean
  crop: CropRect
}

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 }
export const INITIAL_EDIT: EditState = { rotation: 0, flipH: false, flipV: false, crop: FULL_CROP }

export const MIN_CROP = 0.05

export function isUnchanged(s: EditState): boolean {
  const c = s.crop
  return s.rotation === 0 && !s.flipH && !s.flipV && c.x <= 1e-6 && c.y <= 1e-6 && c.w >= 1 - 1e-6 && c.h >= 1 - 1e-6
}

/** Mirror the picture as it is shown, left to right */
export function flipDisplayedHorizontally(s: EditState): EditState {
  const crop = { ...s.crop, x: 1 - s.crop.x - s.crop.w }
  // Flips are applied before the rotation, so a sideways picture flips the other axis
  return s.rotation % 180 === 0 ? { ...s, flipH: !s.flipH, crop } : { ...s, flipV: !s.flipV, crop }
}

/** Mirror the picture as it is shown, top to bottom */
export function flipDisplayedVertically(s: EditState): EditState {
  const crop = { ...s.crop, y: 1 - s.crop.y - s.crop.h }
  return s.rotation % 180 === 0 ? { ...s, flipV: !s.flipV, crop } : { ...s, flipH: !s.flipH, crop }
}

/** Turn the picture a quarter turn to the left; the crop box turns with it */
export function rotateLeft(s: EditState): EditState {
  const c = s.crop
  return {
    ...s,
    rotation: (s.rotation + 270) % 360,
    crop: { x: c.y, y: 1 - (c.x + c.w), w: c.h, h: c.w },
  }
}

/** Size of the picture after rotation (before cropping) */
export function rotatedSize(width: number, height: number, rotation: number): { width: number; height: number } {
  return rotation % 180 === 0 ? { width, height } : { width: height, height: width }
}

/** Size of the saved picture */
export function outputSize(width: number, height: number, s: EditState): { width: number; height: number } {
  const r = rotatedSize(width, height, s.rotation)
  return { width: Math.max(1, Math.round(r.width * s.crop.w)), height: Math.max(1, Math.round(r.height * s.crop.h)) }
}

/** Keeps a crop box inside the picture and no smaller than MIN_CROP */
export function clampCrop(c: CropRect): CropRect {
  const w = Math.min(1, Math.max(MIN_CROP, c.w))
  const h = Math.min(1, Math.max(MIN_CROP, c.h))
  return { x: Math.min(Math.max(0, c.x), 1 - w), y: Math.min(Math.max(0, c.y), 1 - h), w, h }
}

export type CropHandle = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

/** Crop box after dragging one of its handles by (dx, dy) fractions */
export function dragCrop(start: CropRect, handle: CropHandle, dx: number, dy: number): CropRect {
  if (handle === 'move') {
    return {
      ...start,
      x: Math.min(Math.max(0, start.x + dx), 1 - start.w),
      y: Math.min(Math.max(0, start.y + dy), 1 - start.h),
    }
  }
  let left = start.x
  let top = start.y
  let right = start.x + start.w
  let bottom = start.y + start.h
  if (handle.includes('w')) left = Math.min(Math.max(0, left + dx), right - MIN_CROP)
  if (handle.includes('e')) right = Math.max(Math.min(1, right + dx), left + MIN_CROP)
  if (handle.includes('n')) top = Math.min(Math.max(0, top + dy), bottom - MIN_CROP)
  if (handle.includes('s')) bottom = Math.max(Math.min(1, bottom + dy), top + MIN_CROP)
  return { x: left, y: top, w: right - left, h: bottom - top }
}

// ---------------------------------------------------------------- background removal

export interface MaskOptions {
  /** Largest colour step between neighbouring background pixels (sum of |ΔR|+|ΔG|+|ΔB|) */
  neighbourTolerance?: number
  /** Largest difference from the edge colour the fill started from */
  seedTolerance?: number
}

const diff = (d: Uint8ClampedArray | Uint8Array, a: number, b: number) =>
  Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2])

/**
 * Finds the background: everything reachable from the picture's edges
 * through smooth colour changes (so gradients count as background, while
 * the outline of the subject stops the fill).
 * Returns one value per pixel: 0 = background, 255 = keep.
 */
export function computeBackgroundMask(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  opts: MaskOptions = {}
): Uint8Array {
  // Strict on purpose: light parts of the subject (white pots, silver
  // laptops, glass) must not be mistaken for a light background
  const near = opts.neighbourTolerance ?? 14
  const far = opts.seedTolerance ?? 80
  const n = width * height
  const mask = new Uint8Array(n).fill(255)
  const seed = new Int32Array(n).fill(-1)
  const queue = new Int32Array(n)
  let head = 0
  let tail = 0
  const push = (i: number, from: number) => {
    mask[i] = 0
    seed[i] = from
    queue[tail++] = i
  }
  const edge: number[] = []
  for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x)
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1)
  // The usual edge colour (median per channel). A subject that touches the
  // edge (a different colour) is not where the background search starts.
  const median = [0, 1, 2].map((c) => {
    const values = edge.map((i) => rgba[i * 4 + c]).sort((a, b) => a - b)
    return values[values.length >> 1] ?? 0
  })
  const fromMedian = (i: number) =>
    Math.abs(rgba[i * 4] - median[0]) + Math.abs(rgba[i * 4 + 1] - median[1]) + Math.abs(rgba[i * 4 + 2] - median[2])
  for (const i of edge) {
    if (mask[i] && (rgba[i * 4 + 3] < 16 || fromMedian(i) <= far)) push(i, i)
  }
  while (head < tail) {
    const p = queue[head++]
    const px = p % width
    const py = (p - px) / width
    const s = seed[p] * 4
    for (let k = 0; k < 4; k++) {
      const qx = k === 0 ? px - 1 : k === 1 ? px + 1 : px
      const qy = k === 2 ? py - 1 : k === 3 ? py + 1 : py
      if (qx < 0 || qy < 0 || qx >= width || qy >= height) continue
      const q = qy * width + qx
      if (!mask[q]) continue
      const qi = q * 4
      // Already see-through pixels are background
      if (rgba[qi + 3] < 16 || (diff(rgba, p * 4, qi) <= near && diff(rgba, s, qi) <= far)) push(q, seed[p])
    }
  }
  if (tail === 0) return mask // no background colour at the edges: keep everything
  cleanUpMask(mask, width, height, fromMedian)
  return mask
}

/** Background-like colour: closer to the edge colour than this (sum of channel differences) */
const LIGHT_LEFTOVER = 170
/** Decoration touching the edge (waves, corner shapes) may be a little stronger */
const EDGE_DECORATION = 360

/**
 * Tidies the cut after the fill:
 *  1. pale fringes around the subject (anti-aliasing towards the
 *     background colour) are trimmed;
 *  2. small light specks (dot patterns, grain) are removed;
 *  3. light decoration touching the picture's edge (waves, corner
 *     shapes) is removed when it is no more than a small part of it.
 * Dark or strongly coloured parts (text, icons, the subject) always stay.
 */
function cleanUpMask(mask: Uint8Array, width: number, height: number, fromMedian: (i: number) => number) {
  const n = width * height
  const neighbours = (p: number, visit: (q: number) => void) => {
    const x = p % width
    if (x > 0) visit(p - 1)
    if (x < width - 1) visit(p + 1)
    if (p >= width) visit(p - width)
    if (p < n - width) visit(p + width)
  }

  // 1. Fringe: peel one layer of near-background pixels (keeps thin text intact)
  for (let pass = 0; pass < 1; pass++) {
    const peel: number[] = []
    for (let p = 0; p < n; p++) {
      if (!mask[p] || fromMedian(p) > 70) continue
      let touches = false
      neighbours(p, (q) => {
        if (!mask[q]) touches = true
      })
      if (touches) peel.push(p)
    }
    for (const p of peel) mask[p] = 0
  }

  // 2 and 3. Look at each separate kept piece
  const label = new Int32Array(n).fill(-1)
  const queue = new Int32Array(n)
  const smallSpeck = Math.max(12, Math.round(n * 0.0006))
  const edgeDecoration = Math.round(n * 0.06)
  let id = 0
  for (let start = 0; start < n; start++) {
    if (!mask[start] || label[start] !== -1) continue
    let head = 0
    let tail = 0
    queue[tail++] = start
    label[start] = id
    let sum = 0
    let onEdge = false
    while (head < tail) {
      const p = queue[head++]
      sum += fromMedian(p)
      const x = p % width
      if (x === 0 || x === width - 1 || p < width || p >= n - width) onEdge = true
      neighbours(p, (q) => {
        if (mask[q] && label[q] === -1) {
          label[q] = id
          queue[tail++] = q
        }
      })
    }
    const area = tail
    const meanDiff = sum / area
    const speck = area <= smallSpeck && meanDiff < LIGHT_LEFTOVER
    const decoration = onEdge && area <= edgeDecoration && meanDiff < EDGE_DECORATION
    if (speck || decoration) {
      for (let k = 0; k < area; k++) mask[queue[k]] = 0
    }
    id++
  }
}

/** Softens the cut edge with a small box blur (radius in pixels) */
export function featherMask(mask: Uint8Array, width: number, height: number, radius = 1): Uint8Array {
  if (radius <= 0) return mask
  const tmp = new Uint8Array(mask.length)
  const out = new Uint8Array(mask.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      let count = 0
      for (let k = -radius; k <= radius; k++) {
        const xx = x + k
        if (xx >= 0 && xx < width) {
          sum += mask[y * width + xx]
          count++
        }
      }
      tmp[y * width + x] = Math.round(sum / count)
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      let count = 0
      for (let k = -radius; k <= radius; k++) {
        const yy = y + k
        if (yy >= 0 && yy < height) {
          sum += tmp[yy * width + x]
          count++
        }
      }
      out[y * width + x] = Math.round(sum / count)
    }
  }
  return out
}

/** Share of the picture kept (0..1); near 0 or 1 means nothing useful was found */
export function keptShare(mask: Uint8Array): number {
  let kept = 0
  for (let i = 0; i < mask.length; i++) if (mask[i] > 127) kept++
  return mask.length ? kept / mask.length : 0
}

// ---------------------------------------------------------------- diagonal reveal

/** Width of the soft edge of the diagonal wipe, in percent */
export const WIPE_BAND = 14

/**
 * CSS mask for the layer holding the picture WITH its background.
 * Removing (progress 0→1): the background disappears from the top-left
 * corner to the bottom-right. Restoring: it comes back from the
 * bottom-right corner to the top-left.
 */
export function wipeMask(direction: 'remove' | 'restore', progress: number): string {
  const p = Math.min(1, Math.max(0, progress))
  const edge = p * (100 + WIPE_BAND) - WIPE_BAND
  const a = edge.toFixed(2)
  const b = (edge + WIPE_BAND).toFixed(2)
  return direction === 'remove'
    ? `linear-gradient(135deg, transparent ${a}%, #000 ${b}%)`
    : `linear-gradient(315deg, #000 ${a}%, transparent ${b}%)`
}

/** Smooth start and end for the wipe */
export function easeInOut(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
}

/** The first wipe in each direction is slow and deliberate; later ones are quick */
export const WIPE_TIMING = {
  firstRemoveProcessingMs: 1600,
  firstRemoveMs: 2400,
  firstRestoreMs: 2600,
  repeatMs: 700,
}
