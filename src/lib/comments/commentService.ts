/**
 * Comment rules and state transitions.
 *
 * Pure functions over a CommentsMap: every store action delegates here, so
 * permissions and validation are enforced in the data layer, not only by
 * hiding buttons. The same rules are enforced by RLS in the cloud schema
 * (supabase/migrations/20261122000000_board_comments.sql).
 *
 * Rules
 *   create          owner, editor
 *   edit text       the author (owner or editor); nobody edits others' words
 *   move            the author (editor) or a board owner
 *   delete          the author (editor) or a board owner
 *   viewer          read only
 */

import type {
  AttachmentState,
  BoardComment,
  CommentAuthor,
  CommentDraft,
  CommentPermissionContext,
  CommentReply,
  CommentsMap,
} from '../../types/comments.ts'
import { COMMENT_MAX_LENGTH } from '../../types/comments.ts'

export type CommentResult = { ok: true; comments: CommentsMap; id?: string } | { ok: false; error: string }

/** The minimal element shape comments need (position and size) */
export interface AttachableElement {
  id: string
  boardId: string
  type: string
  parentId: string | null
  x: number
  y: number
  width: number
  height: number
}

// ---------------------------------------------------------------- permissions
export function canCreateComments(ctx: CommentPermissionContext): boolean {
  return ctx.role === 'owner' || ctx.role === 'editor'
}

export function canEditComment(ctx: CommentPermissionContext, c: Pick<BoardComment, 'authorId'>): boolean {
  return ctx.role !== 'viewer' && c.authorId === ctx.userId
}

export function canDeleteComment(ctx: CommentPermissionContext, c: Pick<BoardComment, 'authorId'>): boolean {
  if (ctx.role === 'owner') return true
  return ctx.role === 'editor' && c.authorId === ctx.userId
}

export const canMoveComment = canDeleteComment

export function canReply(ctx: CommentPermissionContext): boolean {
  return canCreateComments(ctx)
}

export function canEditReply(ctx: CommentPermissionContext, r: Pick<CommentReply, 'authorId'>): boolean {
  return ctx.role !== 'viewer' && r.authorId === ctx.userId
}

export function canDeleteReply(ctx: CommentPermissionContext, r: Pick<CommentReply, 'authorId'>): boolean {
  if (ctx.role === 'owner') return true
  return ctx.role === 'editor' && r.authorId === ctx.userId
}

// ---------------------------------------------------------------- validation
export function normalizeCommentText(text: string): { ok: true; text: string } | { ok: false; error: string } {
  const trimmed = (text ?? '').replace(/\r\n/g, '\n').trim()
  if (!trimmed) return { ok: false, error: 'Comment cannot be empty.' }
  if (trimmed.length > COMMENT_MAX_LENGTH) {
    return { ok: false, error: `Comment is too long (max ${COMMENT_MAX_LENGTH} characters).` }
  }
  return { ok: true, text: trimmed }
}

/** Only top-level, non-connector cards can carry a comment */
export function isAttachable(el: AttachableElement | undefined | null): el is AttachableElement {
  return !!el && el.parentId === null && el.type !== 'line'
}

// ---------------------------------------------------------------- positions
export function resolveCommentPosition(
  comment: BoardComment,
  elements: Record<string, AttachableElement>
): { x: number; y: number; attachment: AttachmentState } {
  if (!comment.attachedElementId) return { x: comment.x, y: comment.y, attachment: 'none' }
  const el = elements[comment.attachedElementId]
  if (!isAttachable(el) || el.boardId !== comment.boardId || !comment.attachOffset) {
    // Attached card was deleted (or moved away): keep the last known position
    return { x: comment.x, y: comment.y, attachment: 'missing' }
  }
  return { x: el.x + comment.attachOffset.x, y: el.y + comment.attachOffset.y, attachment: 'attached' }
}

/** Where a comment attached to `el` goes when created at world point (px, py) */
export function attachOffsetFor(el: AttachableElement, py: number): { x: number; y: number } {
  return { x: el.width + 16, y: Math.max(0, Math.min(py - el.y, Math.max(0, el.height - 24))) }
}

/**
 * Keeps stored data consistent after any workspace change:
 *  - drops comments whose board no longer exists (the board was deleted;
 *    undo restores both from the same history snapshot)
 *  - refreshes the stored x/y of attached comments, so a comment keeps its
 *    last real position if its card is deleted later
 * Returns the same object when nothing changed.
 */
export function reconcileComments(
  comments: CommentsMap,
  boards: Record<string, unknown>,
  elements: Record<string, AttachableElement>
): CommentsMap {
  let next: CommentsMap | null = null
  for (const [id, c] of Object.entries(comments)) {
    if (!boards[c.boardId]) {
      next ??= { ...comments }
      delete next[id]
      continue
    }
    const pos = resolveCommentPosition(c, elements)
    if (pos.attachment === 'attached' && (pos.x !== c.x || pos.y !== c.y)) {
      next ??= { ...comments }
      next[id] = { ...c, x: pos.x, y: pos.y }
    }
  }
  return next ?? comments
}

// ---------------------------------------------------------------- drafts
export function createDraft(
  boardId: string,
  x: number,
  y: number,
  target: AttachableElement | null
): CommentDraft {
  if (isAttachable(target) && target.boardId === boardId) {
    const attachOffset = attachOffsetFor(target, y)
    return {
      boardId,
      x: target.x + attachOffset.x,
      y: target.y + attachOffset.y,
      attachedElementId: target.id,
      attachOffset,
    }
  }
  return { boardId, x, y, attachedElementId: null, attachOffset: null }
}

// ---------------------------------------------------------------- comments
export function createComment(
  comments: CommentsMap,
  draft: CommentDraft,
  text: string,
  author: CommentAuthor,
  ctx: CommentPermissionContext,
  opts: { now: number; newId: () => string }
): CommentResult {
  if (!canCreateComments(ctx)) return { ok: false, error: 'You do not have permission to comment on this board.' }
  const norm = normalizeCommentText(text)
  if (!norm.ok) return norm
  const id = opts.newId()
  if (comments[id]) return { ok: false, error: 'Duplicate comment id.' }
  const comment: BoardComment = {
    id,
    boardId: draft.boardId,
    authorId: author.id,
    authorName: author.name,
    authorAvatar: author.avatarUrl,
    text: norm.text,
    x: draft.x,
    y: draft.y,
    attachedElementId: draft.attachedElementId,
    attachOffset: draft.attachOffset,
    createdAt: opts.now,
    updatedAt: opts.now,
    edited: false,
    resolved: false,
    replies: [],
  }
  return { ok: true, comments: { ...comments, [id]: comment }, id }
}

export function editComment(
  comments: CommentsMap,
  id: string,
  text: string,
  ctx: CommentPermissionContext,
  now: number
): CommentResult {
  const c = comments[id]
  if (!c) return { ok: false, error: 'Comment not found.' }
  if (!canEditComment(ctx, c)) return { ok: false, error: 'Only the author can edit this comment.' }
  const norm = normalizeCommentText(text)
  if (!norm.ok) return norm
  if (norm.text === c.text) return { ok: true, comments } // nothing changed: not "edited"
  return { ok: true, comments: { ...comments, [id]: { ...c, text: norm.text, updatedAt: now, edited: true } } }
}

export function deleteComment(comments: CommentsMap, id: string, ctx: CommentPermissionContext): CommentResult {
  const c = comments[id]
  if (!c) return { ok: false, error: 'Comment not found.' }
  if (!canDeleteComment(ctx, c)) return { ok: false, error: 'You cannot delete this comment.' }
  const next = { ...comments }
  delete next[id] // replies live inside the comment and go with it
  return { ok: true, comments: next }
}

export function moveComment(
  comments: CommentsMap,
  id: string,
  x: number,
  y: number,
  elements: Record<string, AttachableElement>,
  ctx: CommentPermissionContext
): CommentResult {
  const c = comments[id]
  if (!c) return { ok: false, error: 'Comment not found.' }
  if (!canMoveComment(ctx, c)) return { ok: false, error: 'You cannot move this comment.' }
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { ok: false, error: 'Invalid position.' }
  const pos = resolveCommentPosition(c, elements)
  let attachOffset = c.attachOffset
  if (pos.attachment === 'attached') {
    // Stays pinned to its card; only the offset changes
    const el = elements[c.attachedElementId as string]
    attachOffset = { x: x - el.x, y: y - el.y }
  }
  return { ok: true, comments: { ...comments, [id]: { ...c, x, y, attachOffset } } }
}

// ---------------------------------------------------------------- replies
export function addReply(
  comments: CommentsMap,
  commentId: string,
  text: string,
  author: CommentAuthor,
  ctx: CommentPermissionContext,
  opts: { now: number; newId: () => string }
): CommentResult {
  const c = comments[commentId]
  if (!c) return { ok: false, error: 'Comment not found.' }
  if (!canReply(ctx)) return { ok: false, error: 'You do not have permission to reply.' }
  const norm = normalizeCommentText(text)
  if (!norm.ok) return norm
  const id = opts.newId()
  if (c.replies.some((r) => r.id === id)) return { ok: false, error: 'Duplicate reply id.' }
  const reply: CommentReply = {
    id,
    commentId,
    authorId: author.id,
    authorName: author.name,
    authorAvatar: author.avatarUrl,
    text: norm.text,
    createdAt: opts.now,
    updatedAt: opts.now,
    edited: false,
  }
  return { ok: true, comments: { ...comments, [commentId]: { ...c, replies: [...c.replies, reply] } }, id }
}

export function editReply(
  comments: CommentsMap,
  commentId: string,
  replyId: string,
  text: string,
  ctx: CommentPermissionContext,
  now: number
): CommentResult {
  const c = comments[commentId]
  const r = c?.replies.find((x) => x.id === replyId)
  if (!c || !r) return { ok: false, error: 'Reply not found.' }
  if (!canEditReply(ctx, r)) return { ok: false, error: 'Only the author can edit this reply.' }
  const norm = normalizeCommentText(text)
  if (!norm.ok) return norm
  if (norm.text === r.text) return { ok: true, comments }
  const replies = c.replies.map((x) => (x.id === replyId ? { ...x, text: norm.text, updatedAt: now, edited: true } : x))
  return { ok: true, comments: { ...comments, [commentId]: { ...c, replies } } }
}

export function deleteReply(
  comments: CommentsMap,
  commentId: string,
  replyId: string,
  ctx: CommentPermissionContext
): CommentResult {
  const c = comments[commentId]
  const r = c?.replies.find((x) => x.id === replyId)
  if (!c || !r) return { ok: false, error: 'Reply not found.' }
  if (!canDeleteReply(ctx, r)) return { ok: false, error: 'You cannot delete this reply.' }
  const replies = c.replies.filter((x) => x.id !== replyId)
  return { ok: true, comments: { ...comments, [commentId]: { ...c, replies } } }
}

// ---------------------------------------------------------------- queries
export function commentsForBoard(comments: CommentsMap, boardId: string): BoardComment[] {
  return Object.values(comments)
    .filter((c) => c.boardId === boardId)
    .sort((a, b) => a.createdAt - b.createdAt)
}

/** Comments re-authored when a local, offline identity signs in */
export function claimLocalComments(comments: CommentsMap, localUserId: string, user: CommentAuthor): CommentsMap {
  let next: CommentsMap | null = null
  for (const [id, c] of Object.entries(comments)) {
    const ownsComment = c.authorId === localUserId
    const ownsReply = c.replies.some((r) => r.authorId === localUserId)
    if (!ownsComment && !ownsReply) continue
    next ??= { ...comments }
    next[id] = {
      ...c,
      ...(ownsComment ? { authorId: user.id, authorName: user.name, authorAvatar: user.avatarUrl } : {}),
      replies: c.replies.map((r) =>
        r.authorId === localUserId ? { ...r, authorId: user.id, authorName: user.name, authorAvatar: user.avatarUrl } : r
      ),
    }
  }
  return next ?? comments
}

// ---------------------------------------------------------------- storage
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/**
 * Validates comments read from storage. Malformed entries are dropped
 * individually so one bad record cannot wipe or corrupt the rest.
 */
export function sanitizeStoredComments(raw: unknown): CommentsMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out: CommentsMap = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const c = value as Partial<BoardComment> | null
    if (!c || typeof c !== 'object') continue
    if (!isStr(c.id) || c.id !== key || !isStr(c.boardId) || !isStr(c.authorId) || !isStr(c.text)) continue
    if (!isNum(c.x) || !isNum(c.y) || !isNum(c.createdAt)) continue
    const offset =
      c.attachOffset && isNum(c.attachOffset.x) && isNum(c.attachOffset.y)
        ? { x: c.attachOffset.x, y: c.attachOffset.y }
        : null
    const replies = Array.isArray(c.replies)
      ? c.replies.filter(
          (r): r is CommentReply =>
            !!r && isStr(r.id) && isStr(r.authorId) && isStr(r.text) && isNum(r.createdAt)
        ).map((r) => ({
          id: r.id,
          commentId: c.id as string,
          authorId: r.authorId,
          authorName: isStr(r.authorName) ? r.authorName : 'Unknown',
          authorAvatar: isStr(r.authorAvatar) ? r.authorAvatar : null,
          text: r.text,
          createdAt: r.createdAt,
          updatedAt: isNum(r.updatedAt) ? r.updatedAt : r.createdAt,
          edited: r.edited === true,
        }))
      : []
    out[key] = {
      id: c.id,
      boardId: c.boardId,
      authorId: c.authorId,
      authorName: isStr(c.authorName) ? c.authorName : 'Unknown',
      authorAvatar: isStr(c.authorAvatar) ? c.authorAvatar : null,
      text: c.text,
      x: c.x,
      y: c.y,
      attachedElementId: isStr(c.attachedElementId) && offset ? c.attachedElementId : null,
      attachOffset: isStr(c.attachedElementId) ? offset : null,
      createdAt: c.createdAt,
      updatedAt: isNum(c.updatedAt) ? c.updatedAt : c.createdAt,
      edited: c.edited === true,
      resolved: c.resolved === true,
      replies,
    }
  }
  return out
}
