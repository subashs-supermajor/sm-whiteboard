/**
 * Bringing other people's saved changes into an open board.
 *
 * Three copies of each card are compared:
 *   baseline: what this device last read from or wrote to the cloud
 *   local:    what is on screen now
 *   remote:   what the cloud holds now
 *
 * A card someone else changed (remote differs from baseline) replaces the
 * local copy only when this device has not changed it too (local is still
 * the baseline object). Cards this device changed are kept and saved by the
 * normal sync, so nothing typed here is lost. Pure functions: no Supabase,
 * no store, so both the workspace sync and share links use them.
 */

import type { CanvasElement } from '../../types/elements.ts'
import type { Board } from '../../types/board.ts'

/** JSON with object keys sorted (the database reorders them) */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  const obj = value as Record<string, unknown>
  return `{${Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
    .join(',')}}`
}

/**
 * What a card looks like, ignoring when it was saved and addresses that
 * differ per device or per request (temporary file links, this tab's
 * blob: URLs). Two copies with the same fingerprint show the same thing.
 */
export function elementFingerprint(el: CanvasElement): string {
  const c: Record<string, unknown> = { ...((el.content as unknown as Record<string, unknown>) || {}) }
  if (c.storagePath) {
    delete c.imageUrl
    delete c.url
  }
  for (const k of ['imageUrl', 'url']) {
    if (typeof c[k] === 'string' && (c[k] as string).startsWith('blob:')) delete c[k]
  }
  delete c.order
  delete c.cloudAssetId
  delete c.assetId
  return stableStringify([
    el.boardId,
    el.parentId ?? null,
    el.type,
    el.x,
    el.y,
    el.width,
    el.height,
    el.zIndex,
    el.order ?? null,
    c,
  ])
}

/** Same card content: both missing, the same object, or the same fingerprint */
function sameElementVersion(a: CanvasElement | undefined, b: CanvasElement | undefined) {
  if (!a || !b) return a === b
  return a === b || elementFingerprint(a) === elementFingerprint(b)
}

function sameBoardVersion(a: Board | undefined, b: Board | undefined) {
  if (!a || !b) return a === b
  return a.title === b.title && (a.parentId ?? null) === (b.parentId ?? null)
}

export interface MergeInput {
  local: { boards: Record<string, Board>; elements: Record<string, CanvasElement> }
  baseline: { boards: Map<string, Board>; elements: Map<string, CanvasElement> }
  remote: { boards: Record<string, Board>; elements: Record<string, CanvasElement> }
  /** Only these boards are compared (a share link sees part of a workspace) */
  boardScope?: Set<string>
}

export interface MergeResult {
  changed: boolean
  boards: Record<string, Board>
  elements: Record<string, CanvasElement>
  /** Element ids that came from the cloud (added, changed or removed) */
  applied: string[]
}

export function mergeRemoteChanges({ local, baseline, remote, boardScope }: MergeInput): MergeResult {
  const boards = { ...local.boards }
  const elements = { ...local.elements }
  const applied: string[] = []
  let changed = false
  const removedBoards = new Set<string>()
  const inScope = (boardId: string | undefined) => !boardScope || (!!boardId && boardScope.has(boardId))

  // ---- Boards -------------------------------------------------------
  const boardIds = new Set([...Object.keys(remote.boards), ...baseline.boards.keys()])
  for (const id of boardIds) {
    if (boardScope && !boardScope.has(id) && !remote.boards[id]) continue
    const base = baseline.boards.get(id)
    const here = local.boards[id]
    const there = remote.boards[id]
    if (sameBoardVersion(there, base)) continue // nobody else changed it
    const editedHere = here !== base
    if (editedHere && here) continue // ours wins; the sync saves it
    if (there) {
      // Keep this device's slug/timestamps for a board it already has
      boards[id] = here ? { ...here, title: there.title, parentId: there.parentId } : there
      baseline.boards.set(id, boards[id])
    } else if (!editedHere) {
      delete boards[id]
      baseline.boards.delete(id)
      removedBoards.add(id)
    }
    changed = true
  }

  // ---- Elements -----------------------------------------------------
  const ids = new Set<string>([...Object.keys(remote.elements)])
  for (const [id, el] of baseline.elements) if (inScope(el.boardId)) ids.add(id)
  for (const id of ids) {
    const base = baseline.elements.get(id)
    const here = local.elements[id]
    const there = remote.elements[id]
    if (sameElementVersion(there, base)) continue // nobody else changed it
    if (here !== base) {
      // Changed here as well: keep this device's version (it is being saved).
      // A card that was saved identically by both just becomes the baseline.
      if (here && there && sameElementVersion(here, there)) baseline.elements.set(id, here)
      continue
    }
    if (there) {
      // A card from a board this device does not have (yet) waits
      if (!boards[there.boardId]) continue
      elements[id] = there
      baseline.elements.set(id, there)
    } else {
      delete elements[id]
      baseline.elements.delete(id)
    }
    applied.push(id)
    changed = true
  }

  // Cards on a board someone else deleted go with it
  if (removedBoards.size > 0) {
    for (const [id, el] of Object.entries(elements)) {
      if (removedBoards.has(el.boardId)) {
        delete elements[id]
        baseline.elements.delete(id)
        changed = true
      }
    }
  }

  return { changed, boards, elements, applied }
}
