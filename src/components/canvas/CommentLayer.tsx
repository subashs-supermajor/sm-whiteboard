'use client'

import React, { useMemo } from 'react'
import { useCanvasStore } from '@/store/canvasStore'
import { COMMENT_CARD_WIDTH } from '@/types/comments'
import { commentsForBoard, resolveCommentPosition, type AttachableElement } from '@/lib/comments/commentService'
import type { CanvasElement } from '@/types/elements'
import { CommentElement, readableScale } from './CommentElement'
import { CommentAvatar } from '@/components/comments/CommentAvatar'
import { CommentEditor } from '@/components/comments/CommentEditor'

/** Short human label for the card a comment is attached to */
export function elementLabel(el: CanvasElement | undefined): string {
  if (!el) return 'card'
  const c = el.content as unknown as Record<string, unknown>
  const raw =
    (typeof c.title === 'string' && c.title) ||
    (typeof c.caption === 'string' && c.caption) ||
    (typeof c.text === 'string' && c.text.replace(/<[^>]+>/g, ' ')) ||
    ''
  const text = raw.replace(/\s+/g, ' ').trim()
  const kind = el.type === 'todo' ? 'To-do' : el.type.charAt(0).toUpperCase() + el.type.slice(1)
  return text ? `${kind}: ${text.length > 24 ? `${text.slice(0, 24)}…` : text}` : kind
}

/**
 * Renders the active board's comments (and the unsaved draft) inside the
 * canvas world transform, so they pan and zoom with the board.
 */
export function CommentLayer() {
  const commentsMap = useCanvasStore((s) => s.comments)
  const elements = useCanvasStore((s) => s.elements)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const zoom = useCanvasStore((s) => s.zoom)
  const draft = useCanvasStore((s) => s.commentDraft)

  const comments = useMemo(() => commentsForBoard(commentsMap, activeBoardId), [commentsMap, activeBoardId])
  const lookup = elements as unknown as Record<string, AttachableElement>

  return (
    <>
      {comments.map((c) => {
        const pos = resolveCommentPosition(c, lookup)
        return (
          <div key={c.id} className="pointer-events-auto">
            <CommentElement
              comment={c}
              x={pos.x}
              y={pos.y}
              attachment={pos.attachment}
              attachedLabel={c.attachedElementId ? elementLabel(elements[c.attachedElementId]) : undefined}
              zoom={zoom}
            />
          </div>
        )
      })}

      {draft && draft.boardId === activeBoardId && (
        <div className="pointer-events-auto">
          <CommentDraftCard
            x={draft.x}
            y={draft.y}
            zoom={zoom}
            attachedLabel={draft.attachedElementId ? elementLabel(elements[draft.attachedElementId]) : undefined}
          />
        </div>
      )}
    </>
  )
}

function CommentDraftCard({ x, y, zoom, attachedLabel }: { x: number; y: number; zoom: number; attachedLabel?: string }) {
  const user = useCanvasStore((s) => s.currentUser)
  const postCommentDraft = useCanvasStore((s) => s.postCommentDraft)
  const cancelCommentDraft = useCanvasStore((s) => s.cancelCommentDraft)

  return (
    <div
      data-comment-card="draft"
      role="dialog"
      aria-label="New comment"
      className="absolute bg-white rounded-xl border border-milanote-blue/60 shadow-2xl ring-2 ring-milanote-blue/20 text-milanote-dark"
      style={{
        left: x,
        top: y,
        width: COMMENT_CARD_WIDTH,
        transform: `scale(${readableScale(zoom)})`,
        transformOrigin: 'top left',
        zIndex: 70,
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <span
        aria-hidden="true"
        className="absolute -left-[7px] top-4 w-3 h-3 bg-white border-l border-b border-milanote-blue/60 rotate-45"
      />
      <div className="flex items-center gap-2 px-3 pt-2.5 pb-1.5">
        <CommentAvatar name={user.name} seed={user.id} avatarUrl={user.avatarUrl} />
        <div className="min-w-0 leading-tight">
          <div className="text-[12.5px] font-semibold truncate">{user.name}</div>
          <div className="text-[10.5px] text-milanote-muted truncate">
            {attachedLabel ? `Commenting on ${attachedLabel}` : 'New comment'}
          </div>
        </div>
      </div>
      <div className="px-3 pb-3">
        <CommentEditor
          submitLabel="Post"
          placeholder="Add a comment…"
          onCancel={cancelCommentDraft}
          onSubmit={(text) => {
            const res = postCommentDraft(text)
            return res.ok ? null : res.error
          }}
        />
      </div>
    </div>
  )
}
