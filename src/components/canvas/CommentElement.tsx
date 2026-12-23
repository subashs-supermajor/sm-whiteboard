'use client'

import React, { useRef, useState } from 'react'
import { Link2, Link2Off, Minimize2, MessageSquare, Reply } from 'lucide-react'
import type { BoardComment, AttachmentState } from '@/types/comments'
import { COMMENT_CARD_WIDTH } from '@/types/comments'
import { useCanvasStore } from '@/store/canvasStore'
import {
  canDeleteComment,
  canEditComment,
  canMoveComment,
  canReply,
} from '@/lib/comments/commentService'
import { CommentAvatar, formatCommentTime } from '@/components/comments/CommentAvatar'
import { CommentEditor } from '@/components/comments/CommentEditor'
import { CommentActionsMenu, type CommentMenuItem } from '@/components/comments/CommentActionsMenu'
import { CommentDeleteDialog } from '@/components/comments/CommentDeleteDialog'
import { CommentThread } from '@/components/comments/CommentThread'

interface CommentElementProps {
  comment: BoardComment
  x: number
  y: number
  attachment: AttachmentState
  attachedLabel?: string
  zoom: number
}

/** Pixels a pointer must travel before a press on the header becomes a drag */
const DRAG_THRESHOLD = 4

/**
 * Keeps comment cards at the same natural 1:1 scale as all other canvas elements
 * so they don't enlarge or balloon when zooming out.
 */
export function readableScale(_zoom?: number): number {
  return 1
}

export function CommentElement({ comment, x, y, attachment, attachedLabel, zoom }: CommentElementProps) {
  const role = useCanvasStore((s) => s.activeRole)
  const userId = useCanvasStore((s) => s.currentUser.id)
  const isSelected = useCanvasStore((s) => s.selectedCommentId === comment.id)
  const isHighlighted = useCanvasStore((s) => s.highlightedCommentId === comment.id)
  const isCollapsed = useCanvasStore((s) => s.collapsedCommentIds.includes(comment.id))
  const selectComment = useCanvasStore((s) => s.selectComment)
  const editComment = useCanvasStore((s) => s.editComment)
  const deleteComment = useCanvasStore((s) => s.deleteComment)
  const moveComment = useCanvasStore((s) => s.moveComment)
  const commitCommentMove = useCanvasStore((s) => s.commitCommentMove)
  const toggleCommentCollapsed = useCanvasStore((s) => s.toggleCommentCollapsed)

  const ctx = { role, userId }
  const mayEdit = canEditComment(ctx, comment)
  const mayDelete = canDeleteComment(ctx, comment)
  const mayMove = canMoveComment(ctx, comment)
  const mayReply = canReply(ctx)

  const [isEditing, setIsEditing] = useState(false)
  const [isReplying, setIsReplying] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
    before: BoardComment
    moved: boolean
  } | null>(null)

  const scale = readableScale(zoom)
  const time = formatCommentTime(comment.createdAt)
  const replyCount = comment.replies.length

  // ---- Dragging (header only, so text selection and editing never drag) ----
  const onHeaderPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    if ((e.target as HTMLElement).closest('button, textarea, input, a')) return
    e.stopPropagation()
    selectComment(comment.id)
    if (!mayMove || isEditing) return
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: x,
      originY: y,
      before: comment,
      moved: false,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  const onHeaderPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const dxScreen = e.clientX - drag.startX
    const dyScreen = e.clientY - drag.startY
    if (!drag.moved && Math.hypot(dxScreen, dyScreen) < DRAG_THRESHOLD) return
    if (!drag.moved) {
      drag.moved = true
      setIsDragging(true)
    }
    moveComment(comment.id, drag.originX + dxScreen / zoom, drag.originY + dyScreen / zoom)
  }

  const endDrag = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    dragRef.current = null
    setIsDragging(false)
    if (drag.moved) commitCommentMove(comment.id, drag.before)
  }

  const menuItems: CommentMenuItem[] = []
  if (mayEdit) {
    menuItems.push({
      label: 'Edit comment',
      onSelect: () => {
        setIsReplying(false)
        setIsEditing(true)
      },
    })
  }
  if (mayReply) {
    menuItems.push({
      label: 'Reply',
      onSelect: () => {
        setIsEditing(false)
        setIsReplying(true)
      },
    })
  }
  if (mayDelete) menuItems.push({ label: 'Delete comment', danger: true, onSelect: () => setConfirmDelete(true) })

  const ring = isHighlighted
    ? 'ring-4 ring-milanote-blue/60 ring-offset-2 animate-pulse'
    : isSelected
    ? 'ring-2 ring-milanote-blue ring-offset-1'
    : ''

  // ---- Minimised bubble ----
  if (isCollapsed) {
    return (
      <div
        data-comment-card={comment.id}
        className="absolute"
        style={{ left: x, top: y, transform: `scale(${scale})`, transformOrigin: 'top left', zIndex: isSelected ? 61 : 60 }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            toggleCommentCollapsed(comment.id, false)
            selectComment(comment.id)
          }}
          title={`${comment.authorName}: ${comment.text.slice(0, 80)}`}
          aria-label={`Expand comment by ${comment.authorName}`}
          className={`relative flex items-center gap-1 rounded-full rounded-bl-sm bg-white border border-milanote-border shadow-card pl-1 pr-2 py-1 hover:shadow-lg transition-shadow cursor-pointer ${ring}`}
        >
          <CommentAvatar name={comment.authorName} seed={comment.authorId} avatarUrl={comment.authorAvatar} size={22} />
          <MessageSquare className="w-3.5 h-3.5 text-milanote-muted" />
          {replyCount > 0 && <span className="text-[11px] font-semibold text-milanote-dark">{replyCount + 1}</span>}
        </button>
      </div>
    )
  }

  // ---- Full card ----
  return (
    <div
      data-comment-card={comment.id}
      role="article"
      aria-label={`Comment by ${comment.authorName}`}
      className={`absolute bg-white rounded-xl border border-milanote-border shadow-card text-milanote-dark ${ring} ${
        isDragging ? 'shadow-2xl opacity-95' : 'hover:shadow-lg'
      } transition-shadow`}
      style={{
        left: x,
        top: y,
        width: COMMENT_CARD_WIDTH,
        transform: `scale(${scale})`,
        transformOrigin: 'top left',
        zIndex: isSelected || isDragging ? 61 : 60,
      }}
      // The canvas pans and clears selection on background presses only;
      // keep presses on the card from reaching any canvas handlers.
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.stopPropagation()
        if (!isSelected) selectComment(comment.id)
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* Speech-bubble tail: distinguishes comments from note cards */}
      <span
        aria-hidden="true"
        className="absolute -left-[7px] top-4 w-3 h-3 bg-white border-l border-b border-milanote-border rotate-45"
      />

      {/* Header (drag handle) */}
      <div
        className={`flex items-center gap-2 px-3 pt-2.5 pb-1 select-none touch-none ${
          mayMove && !isEditing ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <CommentAvatar name={comment.authorName} seed={comment.authorId} avatarUrl={comment.authorAvatar} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[12.5px] font-semibold truncate">{comment.authorName}</div>
          <div className="text-[10.5px] text-milanote-muted truncate">
            <span title={time.full}>{time.short}</span>
            {comment.edited && (
              <span title={`Edited ${formatCommentTime(comment.updatedAt).full}`}> · Edited</span>
            )}
          </div>
        </div>
        <button
          type="button"
          aria-label="Minimise comment"
          title="Minimise"
          onClick={(e) => {
            e.stopPropagation()
            toggleCommentCollapsed(comment.id, true)
          }}
          className="w-7 h-7 sm:w-6 sm:h-6 inline-flex items-center justify-center rounded-md text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
        <CommentActionsMenu items={menuItems} label="Comment options" />
      </div>

      <div className="px-3 pb-2.5">
        {attachment !== 'none' && (
          <div
            className={`mb-1 inline-flex items-center gap-1 text-[10.5px] ${
              attachment === 'missing' ? 'text-amber-700' : 'text-milanote-muted'
            }`}
          >
            {attachment === 'missing' ? <Link2Off className="w-3 h-3" /> : <Link2 className="w-3 h-3" />}
            {attachment === 'missing' ? 'Attached card was deleted' : `On ${attachedLabel || 'card'}`}
          </div>
        )}

        {isEditing ? (
          <CommentEditor
            initialText={comment.text}
            submitLabel="Save"
            placeholder="Edit comment…"
            onCancel={() => setIsEditing(false)}
            onSubmit={(text) => {
              const res = editComment(comment.id, text)
              if (!res.ok) return res.error
              setIsEditing(false)
              return null
            }}
          />
        ) : (
          <p className="text-[13px] leading-snug whitespace-pre-wrap break-words select-text">{comment.text}</p>
        )}

        {!isEditing && !isReplying && (mayReply || replyCount > 0) && (
          <div className="mt-2 flex items-center gap-3">
            {mayReply && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation()
                  setIsReplying(true)
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-milanote-muted hover:text-milanote-blue py-1 cursor-pointer"
              >
                <Reply className="w-3 h-3" />
                Reply
              </button>
            )}
            {replyCount > 0 && (
              <span className="text-[11px] text-milanote-muted">
                {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
              </span>
            )}
          </div>
        )}

        <CommentThread comment={comment} isReplying={isReplying} onReplyDone={() => setIsReplying(false)} />

        {error && <p className="text-[11px] text-red-600 mt-1">{error}</p>}
      </div>

      {confirmDelete && (
        <CommentDeleteDialog
          title="Delete comment?"
          message={
            replyCount > 0
              ? `This comment and its ${replyCount} ${replyCount === 1 ? 'reply' : 'replies'} will be permanently removed.`
              : 'This comment will be permanently removed.'
          }
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            const res = deleteComment(comment.id)
            setConfirmDelete(false)
            setError(res.ok ? null : res.error)
          }}
        />
      )}
    </div>
  )
}
