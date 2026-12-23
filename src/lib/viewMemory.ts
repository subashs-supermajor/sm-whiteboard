/** Each board's zoom and scroll position, kept in this browser so a reload shows the same view */
export interface SavedView {
  panX: number
  panY: number
  zoom: number
}

const KEY = 'sm-board-views'
const MAX_BOARDS = 300

function readAll(): Record<string, SavedView & { at: number }> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

export function savedViews(): Record<string, SavedView> {
  const all = readAll()
  const out: Record<string, SavedView> = {}
  for (const [id, v] of Object.entries(all)) {
    if (Number.isFinite(v.panX) && Number.isFinite(v.panY) && Number.isFinite(v.zoom) && v.zoom > 0) {
      out[id] = { panX: v.panX, panY: v.panY, zoom: v.zoom }
    }
  }
  return out
}

export function saveView(boardId: string, view: SavedView) {
  try {
    const all = readAll()
    all[boardId] = { ...view, at: Date.now() }
    const ids = Object.keys(all)
    if (ids.length > MAX_BOARDS) {
      ids.sort((a, b) => (all[a].at ?? 0) - (all[b].at ?? 0))
      for (const id of ids.slice(0, ids.length - MAX_BOARDS)) delete all[id]
    }
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // storage unavailable: the view starts at 100% after a reload
  }
}
