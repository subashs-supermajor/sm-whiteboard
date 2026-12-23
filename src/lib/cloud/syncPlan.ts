/**
 * Computes what must be written to the cloud to bring it from the last
 * synced state (baseline) to the current in-memory state.
 * Pure: no Supabase or browser dependencies.
 *
 * Store updates replace objects immutably, so a changed board or element
 * is detected by reference.
 */

import type { Board } from '../../types/board.ts'
import type { CanvasElement } from '../../types/elements.ts'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface SyncState {
  boards: Record<string, Board>
  elements: Record<string, CanvasElement>
}

export interface SyncBaseline {
  boards: Map<string, Board>
  elements: Map<string, CanvasElement>
}

export interface SyncPlan {
  /** New boards, parents before children */
  boardCreates: Board[]
  /** Boards whose title, slug or parent changed */
  boardUpdates: Board[]
  /** Deleted boards whose parent survives; the database cascades the rest */
  boardDeletes: string[]
  /** Every board removed (including cascaded descendants), for the baseline */
  boardsRemoved: string[]
  elementUpserts: CanvasElement[]
  /** Removed elements that are not covered by a board cascade */
  elementDeletes: string[]
  /** Removed elements covered by a board cascade, for the baseline */
  elementsCascaded: string[]
  /** Entities that cannot be synced, with the reason */
  skipped: { id: string; reason: string }[]
}

export function createBaseline(state: SyncState): SyncBaseline {
  return {
    boards: new Map(Object.entries(state.boards)),
    elements: new Map(Object.entries(state.elements)),
  }
}

export function isEmptyPlan(plan: SyncPlan): boolean {
  return (
    plan.boardCreates.length === 0 &&
    plan.boardUpdates.length === 0 &&
    plan.boardDeletes.length === 0 &&
    plan.elementUpserts.length === 0 &&
    plan.elementDeletes.length === 0
  )
}

function boardFieldsChanged(a: Board, b: Board): boolean {
  return a.title !== b.title || a.slug !== b.slug || (a.parentId ?? null) !== (b.parentId ?? null)
}

/** Orders boards so that every parent comes before its children. */
export function sortBoardsParentsFirst(boards: Board[]): Board[] {
  const byId = new Map(boards.map((b) => [b.id, b]))
  const result: Board[] = []
  const state = new Map<string, 'visiting' | 'done'>()

  const visit = (board: Board) => {
    const s = state.get(board.id)
    if (s === 'done' || s === 'visiting') return // 'visiting' = cycle; break it here
    state.set(board.id, 'visiting')
    const parent = board.parentId ? byId.get(board.parentId) : undefined
    if (parent) visit(parent)
    state.set(board.id, 'done')
    result.push(board)
  }

  boards.forEach(visit)
  return result
}

export function computeSyncPlan(baseline: SyncBaseline, current: SyncState): SyncPlan {
  const plan: SyncPlan = {
    boardCreates: [],
    boardUpdates: [],
    boardDeletes: [],
    boardsRemoved: [],
    elementUpserts: [],
    elementDeletes: [],
    elementsCascaded: [],
    skipped: [],
  }

  // ---- Boards -------------------------------------------------------
  const created: Board[] = []
  for (const board of Object.values(current.boards)) {
    if (!UUID_RE.test(board.id)) {
      if (!baseline.boards.has(board.id)) {
        plan.skipped.push({ id: board.id, reason: 'Board ID is not a UUID' })
      }
      continue
    }
    const before = baseline.boards.get(board.id)
    if (!before) {
      created.push(board)
    } else if (before !== board && boardFieldsChanged(before, board)) {
      plan.boardUpdates.push(board)
    }
  }
  plan.boardCreates = sortBoardsParentsFirst(created)

  const removed = new Set<string>()
  for (const id of baseline.boards.keys()) {
    if (!current.boards[id]) removed.add(id)
  }
  plan.boardsRemoved = [...removed]
  plan.boardDeletes = plan.boardsRemoved.filter((id) => {
    const parentId = baseline.boards.get(id)?.parentId
    return !parentId || !removed.has(parentId)
  })

  // ---- Elements -----------------------------------------------------
  for (const el of Object.values(current.elements)) {
    if (!UUID_RE.test(el.id)) {
      if (!baseline.elements.has(el.id)) {
        plan.skipped.push({ id: el.id, reason: 'Element ID is not a UUID' })
      }
      continue
    }
    if (!current.boards[el.boardId] || !UUID_RE.test(el.boardId)) {
      plan.skipped.push({ id: el.id, reason: `Element belongs to unknown board ${el.boardId}` })
      continue
    }
    if (baseline.elements.get(el.id) !== el) {
      plan.elementUpserts.push(el)
    }
  }

  for (const [id, el] of baseline.elements) {
    if (current.elements[id]) continue
    if (removed.has(el.boardId)) {
      plan.elementsCascaded.push(id)
    } else {
      plan.elementDeletes.push(id)
    }
  }

  return plan
}
