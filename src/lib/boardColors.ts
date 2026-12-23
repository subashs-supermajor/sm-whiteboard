/**
 * Colours for board tiles. Every board in the workspace gets its own colour:
 * a new board takes the first palette colour no other board uses yet, and
 * once the palette is used up, further colours are generated so they still
 * do not repeat.
 */

export const BOARD_COLOR_PALETTE = [
  '#d3abb4', // mauve
  '#5882f8', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // violet
  '#ef4444', // red
  '#06b6d4', // cyan
  '#ec4899', // pink
  '#84cc16', // lime
  '#f97316', // orange
  '#14b8a6', // teal
  '#6366f1', // indigo
  '#a16207', // ochre
  '#0f766e', // deep teal
  '#be185d', // berry
  '#1b2536', // charcoal
]

interface ElementLike {
  id: string
  type: string
  content?: unknown
}

function hslToHex(h: number, s: number, l: number) {
  const a = (s * Math.min(l, 1 - l))
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(c * 255).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

/** Colours already used by board tiles, optionally ignoring some tiles */
export function usedBoardColors(elements: Record<string, ElementLike> | ElementLike[], ignoreIds: string[] = []) {
  const list = Array.isArray(elements) ? elements : Object.values(elements)
  const used = new Set<string>()
  for (const el of list) {
    if (el.type !== 'board' || ignoreIds.includes(el.id)) continue
    const c = (el.content as { headerColor?: string } | undefined)?.headerColor
    if (c) used.add(c.toLowerCase())
  }
  return used
}

/**
 * A colour no other board tile uses. `preferred` (e.g. the template's colour)
 * is kept when it is still free.
 */
export function pickBoardColor(
  elements: Record<string, ElementLike> | ElementLike[],
  preferred?: string | null,
  ignoreIds: string[] = []
): string {
  const used = usedBoardColors(elements, ignoreIds)
  if (preferred && !used.has(preferred.toLowerCase())) return preferred
  const free = BOARD_COLOR_PALETTE.find((c) => !used.has(c.toLowerCase()))
  if (free) return free
  // Palette used up: step round the colour wheel by the golden angle
  for (let i = 0; i < 720; i++) {
    const hue = (i * 137.508) % 360
    const light = i % 2 === 0 ? 0.55 : 0.42
    const c = hslToHex(hue, 0.6, light)
    if (!used.has(c)) return c
  }
  return preferred || BOARD_COLOR_PALETTE[0]
}

/**
 * Icon names for board tiles, in the order new boards take them. They match
 * the keys of BOARD_ICON_MAP (components/sidebar/BoardContextSidebar).
 */
export const BOARD_ICON_KEYS = [
  'image', 'palette', 'star', 'rocket', 'lightbulb', 'heart', 'camera', 'sparkles',
  'brush', 'book', 'music', 'globe', 'coffee', 'code', 'layout', 'pen',
  'smile', 'home', 'check', 'list', 'clock', 'user', 'file', 'type',
  'mobile', 'phone', 'search', 'settings', 'info', 'hand', 'folder',
]

/**
 * An icon no other board tile uses yet. When all are taken, the least used
 * one, so icons still spread out evenly.
 */
export function pickBoardIcon(
  elements: Record<string, ElementLike> | ElementLike[],
  ignoreIds: string[] = []
): string {
  const list = Array.isArray(elements) ? elements : Object.values(elements)
  const counts = new Map<string, number>(BOARD_ICON_KEYS.map((k) => [k, 0]))
  for (const el of list) {
    if (el.type !== 'board' || ignoreIds.includes(el.id)) continue
    const icon = (el.content as { icon?: string } | undefined)?.icon
    if (icon && counts.has(icon)) counts.set(icon, (counts.get(icon) ?? 0) + 1)
  }
  let best = BOARD_ICON_KEYS[0]
  for (const k of BOARD_ICON_KEYS) if ((counts.get(k) ?? 0) < (counts.get(best) ?? 0)) best = k
  return best
}
