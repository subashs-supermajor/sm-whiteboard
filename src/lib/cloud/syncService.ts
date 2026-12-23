/**
 * Cloud Synchronization Service
 *
 * Debounced, workspace-wide sync. On each flush it diffs the current
 * in-memory workspace against the last state the cloud confirmed (the
 * baseline) and writes, in dependency order:
 *   1. new boards (parents first)  2. board updates
 *   3. element upserts             4. element deletes
 *   5. board deletes (the database cascades descendants and their elements)
 *
 * Each confirmed write updates the baseline, so a retry only repeats what
 * failed. A failing operation does not block unrelated ones; it only
 * blocks work that depends on it (e.g. elements of a board that could not
 * be created).
 */

import type { CanvasElement } from '../../types/elements.ts'
import type { CloudSyncStatus, DbBoard, DbElement } from './cloudTypes.ts'
import { computeSyncPlan, createBaseline, isEmptyPlan } from './syncPlan.ts'
import type { SyncBaseline, SyncState } from './syncPlan.ts'
import { canvasElementToDbElement } from './elementMapping.ts'
import { createCloudBoard, updateCloudBoard, deleteCloudBoard } from './boardRepository.ts'
import { saveBoardElementsBatch, deleteBoardElements } from './elementRepository.ts'
import { createClient } from '../supabase/client.ts'
import { isSupabaseConfigured } from '../supabase/config.ts'

type Result = { success: boolean; error?: string }

/** The cloud operations the service needs; injectable for tests. */
export interface SyncExecutor {
  getUserId(): Promise<string | null>
  createBoard(board: Omit<DbBoard, 'created_at' | 'updated_at'>): Promise<Result>
  updateBoard(boardId: string, updates: Pick<DbBoard, 'title' | 'slug' | 'parent_id'>): Promise<Result>
  deleteBoard(boardId: string): Promise<Result>
  upsertElements(boardId: string, rows: DbElement[]): Promise<Result>
  deleteElements(elementIds: string[]): Promise<Result>
}

export const supabaseSyncExecutor: SyncExecutor = {
  async getUserId() {
    const supabase = createClient()
    if (!supabase) return null
    const { data } = await supabase.auth.getUser()
    return data.user?.id ?? null
  },
  createBoard: (board) => createCloudBoard(board),
  updateBoard: (boardId, updates) => updateCloudBoard(boardId, updates),
  deleteBoard: (boardId) => deleteCloudBoard(boardId),
  upsertElements: (boardId, rows) => saveBoardElementsBatch(boardId, rows),
  deleteElements: (ids) => deleteBoardElements(ids),
}

interface SyncSession {
  workspaceId: string
  getState: () => SyncState
}

export class SyncService {
  private session: SyncSession | null = null
  private baseline: SyncBaseline | null = null
  private debounceTimer: ReturnType<typeof setTimeout> | null = null
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private inFlight: Promise<boolean> | null = null
  private dirty = false
  private retryCount = 0
  private warnedSkips = new Set<string>()
  private statusListeners: Set<(status: CloudSyncStatus, error?: string) => void> = new Set()
  private currentStatus: CloudSyncStatus = 'local'
  private completedRuns = 0

  debounceDelay = 500
  maxRetries = 3
  retryDelay = 2500

  private executor: SyncExecutor
  private isEnabled: () => boolean

  constructor(executor: SyncExecutor = supabaseSyncExecutor, isEnabled: () => boolean = isSupabaseConfigured) {
    this.executor = executor
    this.isEnabled = isEnabled
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleNetworkChange(true))
      window.addEventListener('offline', () => this.handleNetworkChange(false))
    }
  }

  // ---- Status ---------------------------------------------------------
  public getStatus(): CloudSyncStatus {
    return this.currentStatus
  }

  private savedListeners = new Set<() => void>()

  /** Called after changes were written to the cloud (not for a check that found nothing to save) */
  public subscribeSaved(listener: () => void) {
    this.savedListeners.add(listener)
    return () => {
      this.savedListeners.delete(listener)
    }
  }

  public subscribeStatus(listener: (status: CloudSyncStatus, error?: string) => void) {
    this.statusListeners.add(listener)
    listener(this.currentStatus)
    return () => {
      this.statusListeners.delete(listener)
    }
  }

  private setStatus(status: CloudSyncStatus, error?: string) {
    this.currentStatus = status
    this.statusListeners.forEach((fn) => fn(status, error))
  }

  // ---- Session --------------------------------------------------------
  /**
   * Starts syncing a workspace. `confirmed` must be exactly what was just
   * loaded from the cloud; it becomes the baseline.
   */
  public startSession(workspaceId: string, confirmed: SyncState, getState: () => SyncState) {
    this.clearTimers()
    this.session = { workspaceId, getState }
    this.baseline = createBaseline(confirmed)
    this.retryCount = 0
    this.dirty = false
    this.warnedSkips.clear()
    this.setStatus('synced')
  }

  public endSession() {
    this.clearTimers()
    this.session = null
    this.baseline = null
    this.setStatus('local')
  }

  // ---- Live updates (see livePull) -----------------------------------
  /** What the cloud last confirmed; other people's changes merge against it */
  public getBaseline(): SyncBaseline | null {
    return this.isActive() ? this.baseline : null
  }

  /** Writing, or about to: other people's changes wait until it is done */
  public isBusy(): boolean {
    return this.inFlight !== null || this.debounceTimer !== null || this.retryTimer !== null || this.dirty
  }

  /** Goes up after every write attempt */
  public writeCount(): number {
    return this.completedRuns
  }

  public isActive(): boolean {
    return this.session !== null && this.isEnabled()
  }

  // ---- Scheduling -----------------------------------------------------
  /** Schedules a debounced sync of the whole workspace. */
  public scheduleSync() {
    if (!this.isActive()) return

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.dirty = true
      this.setStatus('offline')
      return
    }

    this.setStatus('syncing')
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null
      void this.flush()
    }, this.debounceDelay)
  }

  /** @deprecated Kept for older callers; syncs the whole workspace. */
  public queueElementsSave(_boardId: string, _elements: DbElement[]) {
    this.scheduleSync()
  }

  /** @deprecated Use flush(). */
  public flushQueue() {
    return this.flush()
  }

  /** Writes pending changes now. Resolves true when everything was confirmed. */
  public flush(): Promise<boolean> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
      this.debounceTimer = null
    }
    if (!this.isActive()) return Promise.resolve(true)

    if (this.inFlight) {
      // Changes made during a flush are picked up by a follow-up flush
      this.dirty = true
      return this.inFlight
    }

    this.inFlight = this.runOnce().finally(() => {
      this.inFlight = null
      this.completedRuns++
      if (this.dirty) {
        this.dirty = false
        this.scheduleSync()
      }
    })
    return this.inFlight
  }

  private handleNetworkChange(online: boolean) {
    if (!this.isActive()) return
    if (!online) {
      this.setStatus('offline')
    } else {
      void this.flush()
    }
  }

  private clearTimers() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    if (this.retryTimer) clearTimeout(this.retryTimer)
    this.debounceTimer = null
    this.retryTimer = null
  }

  // ---- Execution ------------------------------------------------------
  private async runOnce(): Promise<boolean> {
    const session = this.session
    const baseline = this.baseline
    if (!session || !baseline) return true

    const state = session.getState()
    const plan = computeSyncPlan(baseline, state)

    for (const skip of plan.skipped) {
      if (!this.warnedSkips.has(skip.id)) {
        this.warnedSkips.add(skip.id)
        console.warn(`[SyncService] Not syncing ${skip.id}: ${skip.reason}`)
      }
    }

    if (isEmptyPlan(plan)) {
      this.retryCount = 0
      this.setStatus('synced')
      return true
    }

    this.setStatus('syncing')
    const errors: string[] = []
    const failedBoards = new Set<string>()

    // 1. Board creates (parents first)
    if (plan.boardCreates.length > 0) {
      const userId = await this.executor.getUserId()
      for (const board of plan.boardCreates) {
        if (!userId) {
          errors.push('Not signed in: cannot create boards in the cloud.')
          failedBoards.add(board.id)
          continue
        }
        if (board.parentId && failedBoards.has(board.parentId)) {
          failedBoards.add(board.id)
          continue
        }
        const res = await this.executor.createBoard({
          id: board.id,
          workspace_id: session.workspaceId,
          owner_id: userId,
          parent_id: board.parentId ?? null,
          title: board.title,
          slug: board.slug,
          template_id: 'empty',
        })
        if (res.success) {
          baseline.boards.set(board.id, board)
        } else {
          failedBoards.add(board.id)
          errors.push(`Create board "${board.title}": ${res.error}`)
        }
      }
    }

    // 2. Board updates
    for (const board of plan.boardUpdates) {
      if (board.parentId && failedBoards.has(board.parentId)) continue
      const res = await this.executor.updateBoard(board.id, {
        title: board.title,
        slug: board.slug,
        parent_id: board.parentId ?? null,
      })
      if (res.success) {
        baseline.boards.set(board.id, board)
      } else {
        errors.push(`Update board "${board.title}": ${res.error}`)
      }
    }

    // 3. Element upserts, one batch per board
    const byBoard = new Map<string, CanvasElement[]>()
    for (const el of plan.elementUpserts) {
      if (failedBoards.has(el.boardId)) continue
      const list = byBoard.get(el.boardId) ?? []
      list.push(el)
      byBoard.set(el.boardId, list)
    }
    for (const [boardId, els] of byBoard) {
      const res = await this.executor.upsertElements(boardId, els.map(canvasElementToDbElement))
      if (res.success) {
        els.forEach((el) => baseline.elements.set(el.id, el))
      } else {
        errors.push(`Save elements on board ${boardId}: ${res.error}`)
      }
    }

    // 4. Element deletes
    if (plan.elementDeletes.length > 0) {
      const res = await this.executor.deleteElements(plan.elementDeletes)
      if (res.success) {
        plan.elementDeletes.forEach((id) => baseline.elements.delete(id))
      } else {
        errors.push(`Delete elements: ${res.error}`)
      }
    }

    // 5. Board deletes (top-most only; the database cascades the rest)
    for (const boardId of plan.boardDeletes) {
      const res = await this.executor.deleteBoard(boardId)
      if (res.success) {
        this.forgetBoardSubtree(baseline, boardId, new Set(plan.boardsRemoved))
      } else {
        errors.push(`Delete board ${boardId}: ${res.error}`)
      }
    }

    if (errors.length === 0) {
      this.retryCount = 0
      this.setStatus('synced')
      for (const l of this.savedListeners) l()
      return true
    }

    const message = errors.join('; ')
    this.retryCount += 1
    if (this.retryCount <= this.maxRetries) {
      console.warn(`[SyncService] Retry ${this.retryCount}/${this.maxRetries}: ${message}`)
      this.setStatus('syncing')
      if (this.retryTimer) clearTimeout(this.retryTimer)
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null
        void this.flush()
      }, this.retryDelay * this.retryCount)
    } else {
      console.error(`[SyncService] Sync failed after ${this.maxRetries} retries: ${message}`)
      this.retryCount = 0
      this.setStatus('error', message)
    }
    return false
  }

  /** Removes a deleted board, its removed descendants and their elements from the baseline. */
  private forgetBoardSubtree(baseline: SyncBaseline, rootId: string, removed: Set<string>) {
    const subtree = new Set<string>([rootId])
    let grew = true
    while (grew) {
      grew = false
      for (const id of removed) {
        const parentId = baseline.boards.get(id)?.parentId
        if (!subtree.has(id) && parentId && subtree.has(parentId)) {
          subtree.add(id)
          grew = true
        }
      }
    }
    for (const [elId, el] of baseline.elements) {
      if (subtree.has(el.boardId)) baseline.elements.delete(elId)
    }
    subtree.forEach((id) => baseline.boards.delete(id))
  }
}

export const syncService = new SyncService()

export type { SyncState } from './syncPlan.ts'
