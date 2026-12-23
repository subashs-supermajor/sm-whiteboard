'use client'

import React, { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { BoardComment } from '@/types/comments'
import { useCanvasStore } from '@/store/canvasStore'
import { CommentReply } from './CommentReply'
import { CommentEditor } from './CommentEditor'

interface CommentThreadProps {
  comment: BoardComment
  isReplying: boolean
  onReplyDone: () => void
}

/** Replies (chronological), collapse toggle and the reply box */
export function CommentThread({ comment, isReplying, onReplyDone }: CommentThreadProps) {
  const addReply = useCanvasStore((s) => s.addReply)
  const [expanded, setExpanded] = useState(true)
  const count = comment.replies.length
  const showReplies = expanded || isReplying

  if (count === 0 && !isReplying) return null

  return (
    <div className="mt-2 border-t border-milanote-border/70 pt-1.5">
      {count > 0 && (
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            setExpanded((v) => !v)
          }}
          aria-expanded={showReplies}
          className="flex items-center gap-1 text-[11px] font-medium text-milanote-muted hover:text-milanote-dark py-1 cursor-pointer"
        >
          {showReplies ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          {showReplies ? 'Hide' : 'Show'} {count} {count === 1 ? 'reply' : 'replies'}
        </button>
      )}

      {showReplies && count > 0 && (
        <ul className="divide-y divide-milanote-border/50 max-h-64 overflow-y-auto overflow-x-hidden pr-0.5">
          {comment.replies.map((r) => (
            <CommentReply key={r.id} reply={r} />
          ))}
        </ul>
      )}

      {isReplying && (
        <div className="pt-1.5">
          <CommentEditor
            submitLabel="Reply"
            placeholder="Write a reply…"
            compact
            onCancel={onReplyDone}
            onSubmit={(text) => {
              const res = addReply(comment.id, text)
              if (!res.ok) return res.error
              setExpanded(true)
              onReplyDone()
              return null
            }}
          />
        </div>
      )}
    </div>
  )
}
