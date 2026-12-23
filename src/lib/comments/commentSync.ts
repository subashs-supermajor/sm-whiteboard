/**
 * Keeps the open workspace's comments in step with the cloud, so comments
 * left through a share link appear on the owner's board, and the owner's
 * and teammates' comments reach everyone else.
 *
 *  - Sending: shortly after a comment or reply is added, edited, moved,
 *    resolved or deleted here, that change is written to board_comments /
 *    board_comment_replies (RLS decides who may change what).
 *  - Receiving: every few seconds the comments of the board on screen are
 *    read and merged in. As with cards, a comment changed here and not sent
 *    yet is never overwritten, and the undo history is patched so undo never
 *    removes someone else's comment.
 */

import { useCanvasStore } from '@/store/canvasStore'
import { syncService } from '@/lib/cloud/syncService'
import type { BoardComment, CommentsMap } from '@/types/comments'
import {
  createCloudComment,
  createCloudReply,
  deleteCloudComment,
  deleteCloudReply,
  listBoardComments,
  moveCloudComment,
  updateCloudCommentResolved,
  updateCloudCommentText,
  updateCloudReplyText,
} from './commentRepository'

/** What a comment shows: ignores who/when, which the database fills in */
function fingerprint(c: BoardComment | undefined): string {
  if (!c) return ''
  return JSON.stringify([
    c.boardId,
    c.text,
    Math.round(c.x),
    Math.round(c.y),
    c.attachedElementId ?? null,
    c.attachOffset ? [Math.round(c.attachOffset.x), Math.round(c.attachOffset.y)] : null,
    !!c.resolved,
    (c.replies ?? []).map((r) => [r.id, r.text]),
  ])
}

let baseline = new Map<string, BoardComment>()
// The workspace sync session the record belongs to
let sessionKey: object | null = null
let pushTimer: ReturnType<typeof setTimeout> | null = null
let pushing = false
let pullTimer: ReturnType<typeof setInterval> | null = null
let pulling = false
let applying = false
let pushes = 0
let unsub: (() => void) | null = null

/**
 * True while a workspace is open. Opening another workspace (a new sync
 * session) starts a fresh record, so its empty start is never read as
 * "every comment was deleted".
 */
function inSession(): boolean {
  const key = syncService.getBaseline()
  if (!key) return false
  if (key !== sessionKey) {
    sessionKey = key
    baseline = new Map()
  }
  return true
}

async function push(): Promise<void> {
  if (pushing || !inSession()) return
  pushing = true
  try {
    const local = useCanvasStore.getState().comments
    // Changed or new here
    for (const c of Object.values(local)) {
      const before = baseline.get(c.id)
      if (before === c) continue
      if (before && fingerprint(before) === fingerprint(c)) {
        baseline.set(c.id, c)
        continue
      }
      if (!before) {
        const res = await createCloudComment(c)
        if (res.success) {
          for (const r of c.replies ?? []) await createCloudReply(r, c.boardId)
        } else if (!/duplicate|already exists/i.test(res.error)) {
          console.warn('[comments] not saved:', res.error)
        }
      } else {
        if (before.text !== c.text) await updateCloudCommentText(c.id, c.text)
        if (
          before.x !== c.x ||
          before.y !== c.y ||
          before.attachedElementId !== c.attachedElementId ||
          JSON.stringify(before.attachOffset) !== JSON.stringify(c.attachOffset)
        ) {
          await moveCloudComment(c)
        }
        if (!!before.resolved !== !!c.resolved) await updateCloudCommentResolved(c.id, !!c.resolved)
        const oldReplies = new Map((before.replies ?? []).map((r) => [r.id, r]))
        const newIds = new Set((c.replies ?? []).map((r) => r.id))
        for (const r of c.replies ?? []) {
          const old = oldReplies.get(r.id)
          if (!old) await createCloudReply(r, c.boardId)
          else if (old.text !== r.text) await updateCloudReplyText(r.id, r.text)
        }
        for (const id of oldReplies.keys()) if (!newIds.has(id)) await deleteCloudReply(id)
      }
      // Sent (or refused by the database, in which case the next read puts
      // the cloud's version back): this is now the known state
      baseline.set(c.id, c)
    }
    // Deleted here
    for (const [id] of baseline) {
      if (!local[id]) {
        await deleteCloudComment(id)
        baseline.delete(id)
      }
    }
  } catch (err) {
    console.warn('[comments] sync failed:', err)
  } finally {
    pushing = false
    pushes++
  }
}

async function pull(): Promise<void> {
  if (pulling || pushing || pushTimer || !inSession()) return
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
  const boardId = useCanvasStore.getState().activeBoardId
  if (!boardId) return
  pulling = true
  const pushesBefore = pushes
  const session = sessionKey
  try {
    const res = await listBoardComments(boardId)
    if (!res.success || pushing || pushTimer || pushes !== pushesBefore || syncService.getBaseline() !== session) return
    if (useCanvasStore.getState().activeBoardId !== boardId) return

    const remote = new Map(res.data.map((c) => [c.id, c]))
    const state = useCanvasStore.getState()
    const local = state.comments
    const next: CommentsMap = { ...local }
    const changedIds: string[] = []

    const ids = new Set<string>(remote.keys())
    for (const [id, c] of baseline) if (c.boardId === boardId) ids.add(id)
    for (const id of ids) {
      const base = baseline.get(id)
      const here = local[id]
      const there = remote.get(id)
      if (fingerprint(there) === fingerprint(base)) continue // nobody else changed it
      if (here !== base) {
        // Changed here too: ours is being sent. Same result both sides: settled.
        if (here && there && fingerprint(here) === fingerprint(there)) baseline.set(id, here)
        continue
      }
      if (there) {
        next[id] = there
        baseline.set(id, there)
      } else {
        delete next[id]
        baseline.delete(id)
      }
      changedIds.push(id)
    }
    if (changedIds.length === 0) return

    // Undo keeps others' comments: patch them into every snapshot
    const patch = <T extends { comments?: CommentsMap }>(snap: T): T => {
      if (!snap.comments) return snap
      const comments = { ...snap.comments }
      for (const id of changedIds) {
        if (next[id]) comments[id] = next[id]
        else delete comments[id]
      }
      return { ...snap, comments }
    }
    applying = true
    useCanvasStore.setState({
      comments: next,
      past: state.past.map(patch),
      future: state.future.map(patch),
    })
    applying = false
  } catch {
    // offline for a moment: the next round tries again
  } finally {
    pulling = false
  }
}

export function startCommentSync() {
  if (pullTimer) return
  unsub = useCanvasStore.subscribe((state, prev) => {
    if (applying || state.comments === prev.comments) return
    if (pushTimer) clearTimeout(pushTimer)
    pushTimer = setTimeout(() => {
      pushTimer = null
      void push()
    }, 800)
  })
  // Opening another board reads its comments straight away
  let lastBoard = useCanvasStore.getState().activeBoardId
  const unsubBoard = useCanvasStore.subscribe((state) => {
    if (state.activeBoardId !== lastBoard) {
      lastBoard = state.activeBoardId
      void pull()
    }
  })
  const prevUnsub = unsub
  unsub = () => {
    prevUnsub()
    unsubBoard()
  }
  pullTimer = setInterval(() => void pull(), 5000)
  void pull()
}

export function stopCommentSync() {
  if (pullTimer) clearInterval(pullTimer)
  pullTimer = null
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = null
  unsub?.()
  unsub = null
}
