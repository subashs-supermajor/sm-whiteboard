'use client'

import React, { useState } from 'react'
import type { CommentReply as Reply } from '@/types/comments'
import { useCanvasStore } from '@/store/canvasStore'
import { canDeleteReply, canEditReply } from '@/lib/comments/commentService'
import { CommentAvatar, formatCommentTime } from './CommentAvatar'
import { CommentEditor } from './CommentEditor'
import { CommentActionsMenu, type CommentMenuItem } from './CommentActionsMenu'
import { CommentDeleteDialog } from './CommentDeleteDialog'

export function CommentReply({ reply }: { reply: Reply }) {
  const editReply = useCanvasStore((s) => s.editReply)
  const deleteReply = useCanvasStore((s) => s.deleteReply)
  // Subscribe to the inputs of the permission check so it re-evaluates
  const role = useCanvasStore((s) => s.activeRole)
  const userId = useCanvasStore((s) => s.currentUser.id)
  const ctx = { role, userId }

  const [isEditing, setIsEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const time = formatCommentTime(reply.createdAt)

  const items: CommentMenuItem[] = []
  if (canEditReply(ctx, reply)) items.push({ label: 'Edit reply', onSelect: () => setIsEditing(true) })
  if (canDeleteReply(ctx, reply)) items.push({ label: 'Delete reply', danger: true, onSelect: () => setConfirmDelete(true) })

  return (
    <li className="flex gap-2 py-1.5" data-reply-id={reply.id}>
      <CommentAvatar name={reply.authorName} seed={reply.authorId} avatarUrl={reply.authorAvatar} size={20} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <span className="text-[12px] font-semibold text-milanote-dark truncate">{reply.authorName}</span>
          <span className="text-[10.5px] text-milanote-muted shrink-0" title={time.full}>
            {time.short}
          </span>
          {reply.edited && (
            <span
              className="text-[10.5px] text-milanote-muted shrink-0"
              title={`Edited ${formatCommentTime(reply.updatedAt).full}`}
            >
              · Edited
            </span>
          )}
          <div className="ml-auto -mr-1">
            <CommentActionsMenu items={items} label="Reply options" />
          </div>
        </div>
        {isEditing ? (
          <div className="mt-1">
            <CommentEditor
              initialText={reply.text}
              submitLabel="Save"
              placeholder="Edit reply…"
              compact
              onCancel={() => setIsEditing(false)}
              onSubmit={(text) => {
                const res = editReply(reply.commentId, reply.id, text)
                if (!res.ok) return res.error
                setIsEditing(false)
                return null
              }}
            />
          </div>
        ) : (
          <p className="text-[12.5px] leading-snug text-milanote-dark whitespace-pre-wrap break-words">{reply.text}</p>
        )}
        {error && <p className="text-[11px] text-red-600 mt-0.5">{error}</p>}
      </div>
      {confirmDelete && (
        <CommentDeleteDialog
          title="Delete reply?"
          message="This reply will be permanently removed."
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            const res = deleteReply(reply.commentId, reply.id)
            setConfirmDelete(false)
            setError(res.ok ? null : res.error)
          }}
        />
      )}
    </li>
  )
}
