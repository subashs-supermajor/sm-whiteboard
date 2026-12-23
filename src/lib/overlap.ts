/**
 * Settings → Preferences → "Prevent cards from overlapping": when a card
 * grows taller (typing into a note, adding tasks), the cards below it move
 * down so they stay clear, and so do the cards below those.
 */

export interface Box {
  id: string
  x: number
  y: number
  width: number
  height: number
}

export const OVERLAP_GAP = 20

/**
 * New top positions for cards pushed down by `grown`, which was `oldHeight`
 * tall and is now `grown.height`. Only cards that were below the card's old
 * bottom edge and share some of its width are moved.
 */
export function pushDownForGrowth(grown: Box, oldHeight: number, others: Box[], gap = OVERLAP_GAP): Map<string, number> {
  const moved = new Map<string, number>()
  if (grown.height <= oldHeight) return moved
  const boxes = others.filter((b) => b.id !== grown.id).map((b) => ({ ...b }))
  const sharesWidth = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width
  const oldBottom = grown.y + oldHeight

  // Cards resting under the grown card, nearest first
  let queue: { box: Box; floor: number }[] = [{ box: grown, floor: grown.y + grown.height + gap }]
  const below = (b: Box) => b.y >= oldBottom - 4
  for (let guard = 0; queue.length > 0 && guard < 500; guard++) {
    const { box, floor } = queue.shift()!
    const next: { box: Box; floor: number }[] = []
    for (const other of boxes) {
      if (other.id === box.id || !sharesWidth(box, other) || !below(other)) continue
      if (other.y >= box.y && other.y < floor) {
        other.y = floor
        moved.set(other.id, floor)
        next.push({ box: other, floor: other.y + other.height + gap })
      }
    }
    queue = queue.concat(next.sort((a, b) => a.box.y - b.box.y))
  }
  return moved
}
