/**
 * Board search panel logic: board summaries, "last viewed" tracking,
 * sorting and the "Shared with" filter. Pure apart from the small
 * localStorage helpers for view times.
 */

import type { Board } from '../types/board.ts'
import type { CanvasElement } from '../types/elements.ts'

export type BoardSort = 'last-viewed' | 'last-modified' | 'relevance'

export const SORT_LABELS: Record<BoardSort, string> = {
  'last-viewed': 'Last viewed',
  'last-modified': 'Last modified',
  relevance: 'Relevance',
}

export const SECTION_LABELS: Record<BoardSort, string> = {
  'last-viewed': 'Recently viewed',
  'last-modified': 'Recently modified',
  relevance: 'Best matches',
}

// ---------------------------------------------------------------- view tracking
export const BOARD_VIEWS_KEY = 'milanote_clone_board_views_v1'

export function getBoardViews(): Record<string, number> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(BOARD_VIEWS_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function recordBoardView(boardId: string, at = Date.now()): void {
  if (typeof window === 'undefined' || !boardId) return
  try {
    const views = getBoardViews()
    views[boardId] = at
    window.localStorage.setItem(BOARD_VIEWS_KEY, JSON.stringify(views))
  } catch {
    // storage unavailable
  }
}

// ---------------------------------------------------------------- summaries
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** "3 boards, 2 cards and 1 doc", or "0 cards" for an empty board */
export function boardSummary(boardId: string, elements: CanvasElement[]): string {
  let boards = 0
  let docs = 0
  let cards = 0
  for (const el of elements) {
    if (el.boardId !== boardId || el.type === 'line') continue
    if (el.type === 'board') boards++
    else if (el.type === 'document') docs++
    else cards++
  }
  const parts = [boards && plural(boards, 'board'), cards && plural(cards, 'card'), docs && plural(docs, 'doc')].filter(
    Boolean
  ) as string[]
  if (parts.length === 0) return '0 cards'
  if (parts.length === 1) return parts[0]
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

/** Parent path shown above a result, e.g. "Home / Projects"; empty for the root */
export function parentPath(boardId: string, boards: Record<string, Board>): string {
  const names: string[] = []
  const seen = new Set<string>()
  let cur = boards[boardId]?.parentId ? boards[boards[boardId].parentId as string] : undefined
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id)
    names.unshift(cur.parentId ? cur.title : 'Home')
    cur = cur.parentId ? boards[cur.parentId] : undefined
  }
  return names.join(' / ')
}

// ---------------------------------------------------------------- ranking
export interface BoardRow {
  id: string
  title: string
  path: string
  summary: string
  isRoot: boolean
  headerColor: string | null
  lastViewed: number | null
  updatedAt: number
  score: number
}

function matchScore(title: string, query: string): number {
  const t = title.toLowerCase()
  const q = query.toLowerCase().trim()
  if (!q) return 0
  if (t === q) return 100
  if (t.startsWith(q)) return 80
  if (t.split(/\s+/).some((w) => w.startsWith(q))) return 60
  if (t.includes(q)) return 40
  return 0
}

export function listBoards(opts: {
  boards: Record<string, Board>
  elements: Record<string, CanvasElement> | CanvasElement[]
  views: Record<string, number>
  query: string
  sort: BoardSort
  /** Only boards shared with this person (from the share dialog) */
  sharedWithBoardIds?: string[] | null
}): BoardRow[] {
  const list = Array.isArray(opts.elements) ? opts.elements : Object.values(opts.elements)
  const q = opts.query.trim()
  const allowed = opts.sharedWithBoardIds ? new Set(opts.sharedWithBoardIds) : null

  // Board card colours: the card that opens each board carries its colour
  const colorOf = new Map<string, string>()
  for (const el of list) {
    if (el.type === 'board' && !el.content.pendingTemplate && el.content.headerColor) {
      colorOf.set(el.content.childBoardId, el.content.headerColor)
    }
  }

  // "Last modified" = newest change to the board or anything on it
  const modified = new Map<string, number>()
  for (const el of list) {
    const t = el.updatedAt ?? 0
    if (t > (modified.get(el.boardId) ?? 0)) modified.set(el.boardId, t)
  }

  const rows: BoardRow[] = []
  for (const b of Object.values(opts.boards)) {
    if (allowed && !allowed.has(b.id)) continue
    const score = q ? matchScore(b.title, q) : 0
    if (q && score === 0) continue
    rows.push({
      id: b.id,
      title: b.parentId ? b.title : 'Home',
      path: parentPath(b.id, opts.boards),
      summary: boardSummary(b.id, list),
      isRoot: !b.parentId,
      headerColor: colorOf.get(b.id) ?? null,
      lastViewed: opts.views[b.id] ?? null,
      updatedAt: Math.max(b.updatedAt ?? 0, modified.get(b.id) ?? 0),
      score,
    })
  }

  const byViewed = (a: BoardRow, b: BoardRow) =>
    (b.lastViewed ?? -1) - (a.lastViewed ?? -1) || b.updatedAt - a.updatedAt
  const byModified = (a: BoardRow, b: BoardRow) => b.updatedAt - a.updatedAt
  rows.sort(
    opts.sort === 'relevance'
      ? (a, b) => b.score - a.score || byViewed(a, b)
      : opts.sort === 'last-modified'
      ? byModified
      : byViewed
  )
  return rows
}
