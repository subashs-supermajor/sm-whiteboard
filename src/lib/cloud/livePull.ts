/**
 * Keeps an open board up to date with changes other people save.
 *
 * Every few seconds (while the tab is visible) it asks for the board's card
 * ids and their save times only, downloads just the cards whose save time
 * changed, and merges them in with mergeRemoteChanges, which never touches
 * cards changed on this device and not saved yet.
 *
 * The workspace (signed-in owner/members) and share links use it with
 * different sources.
 */

import type { CanvasElement } from '../../types/elements.ts'
import type { Board } from '../../types/board.ts'
import { mergeRemoteChanges, type MergeResult } from './remoteMerge.ts'

export interface PullSource {
  /** Every board the viewer can see, and each card on `boardId` with its save time (ms) */
  versions(boardId: string): Promise<{ boards: Record<string, Board>; versions: Record<string, number> } | null>
  /** Full cards by id */
  rows(ids: string[]): Promise<CanvasElement[] | null>
}

export interface Baseline {
  boards: Map<string, Board>
  elements: Map<string, CanvasElement>
}

export interface LivePullOptions {
  source: PullSource
  getLocal: () => { boards: Record<string, Board>; elements: Record<string, CanvasElement>; activeBoardId: string }
  /** The baseline the saving side uses; null while nothing is open */
  getBaseline: () => Baseline | null
  /** False while this device is writing, so a half-saved state is never merged */
  canApply: () => boolean
  /** Goes up after each save, so a reply that started before a save is not used */
  saveCount: () => number
  apply: (merged: MergeResult) => void
  intervalMs?: number
}

export function createLivePull(opts: LivePullOptions) {
  const interval = opts.intervalMs ?? 4000
  // Save time of each card as the server last reported it
  let seen = new Map<string, number>()
  let seenFor: Baseline | null = null
  let timer: ReturnType<typeof setInterval> | null = null
  let running = false

  const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'

  async function pull(): Promise<void> {
    if (running || !visible() || !opts.canApply()) return
    const baseline = opts.getBaseline()
    if (!baseline) return
    // A new workspace or a reloaded board starts a fresh record
    if (seenFor !== baseline) {
      seen = new Map()
      seenFor = baseline
    }
    const { activeBoardId } = opts.getLocal()
    if (!activeBoardId) return
    running = true
    const saves = opts.saveCount()
    // Unchanged since the request went out: no save landed meanwhile
    const stillValid = () => opts.canApply() && opts.getBaseline() === baseline && opts.saveCount() === saves
    try {
      const v = await opts.source.versions(activeBoardId)
      if (!v || !stillValid()) return

      // Cards whose save time is new to this device
      const changed = Object.entries(v.versions)
        .filter(([id, at]) => seen.get(id) !== at && baseline.elements.get(id)?.updatedAt !== at)
        .map(([id]) => id)

      const fetched = new Map<string, CanvasElement>()
      for (let i = 0; i < changed.length; i += 100) {
        const rows = await opts.source.rows(changed.slice(i, i + 100))
        if (!rows) return
        for (const r of rows) fetched.set(r.id, r)
      }
      if (!stillValid() || opts.getLocal().activeBoardId !== activeBoardId) return

      // The board as the cloud holds it: fresh cards, else the last known copy
      const local = opts.getLocal()
      const remoteElements: Record<string, CanvasElement> = {}
      for (const id of Object.keys(v.versions)) {
        const el = fetched.get(id) ?? baseline.elements.get(id) ?? local.elements[id]
        if (el) remoteElements[id] = el
      }
      // Other boards' cards are not compared this round: keep them as they are
      for (const [id, el] of baseline.elements) {
        if (el.boardId !== activeBoardId && !remoteElements[id]) remoteElements[id] = el
      }

      const merged = mergeRemoteChanges({
        local: { boards: local.boards, elements: local.elements },
        baseline,
        remote: { boards: v.boards, elements: remoteElements },
      })

      // Remember what the server reported for this board
      for (const [id, at] of Object.entries(v.versions)) seen.set(id, at)
      for (const [id] of seen) {
        const el = baseline.elements.get(id) ?? local.elements[id]
        if (el?.boardId === activeBoardId && !(id in v.versions)) seen.delete(id)
      }

      if (merged.changed) opts.apply(merged)
    } catch {
      // offline for a moment: the next round tries again
    } finally {
      running = false
    }
  }

  const onVisible = () => {
    if (visible()) void pull()
  }

  return {
    start() {
      if (timer) return
      timer = setInterval(() => void pull(), interval)
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible)
      void pull()
    },
    stop() {
      if (timer) clearInterval(timer)
      timer = null
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible)
    },
    pullNow: pull,
  }
}
