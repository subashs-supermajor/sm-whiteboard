'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { MessageSquare, Link2Off, X } from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import { commentsForBoard, resolveCommentPosition, type AttachableElement } from '@/lib/comments/commentService'
import { CommentAvatar, formatCommentTime } from './CommentAvatar'

/**
 * Comment count for the active board, and a list that locates each
 * comment on the canvas (pans to it, selects and highlights it).
 */
export function CommentsPanel() {
  const commentsMap = useCanvasStore((s) => s.comments)
  const elements = useCanvasStore((s) => s.elements)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const collapsed = useCanvasStore((s) => s.collapsedCommentIds)
  const focusComment = useCanvasStore((s) => s.focusComment)
  const toggleCommentCollapsed = useCanvasStore((s) => s.toggleCommentCollapsed)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const comments = useMemo(() => commentsForBoard(commentsMap, activeBoardId), [commentsMap, activeBoardId])
  const lookup = elements as unknown as Record<string, AttachableElement>
  const allCollapsed = comments.length > 0 && comments.every((c) => collapsed.includes(c.id))

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', close, true)
    return () => window.removeEventListener('pointerdown', close, true)
  }, [open])

  return (
    <div ref={ref} className="absolute right-3 sm:right-4 top-[60px] sm:top-3 z-40 select-none" onMouseDown={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${comments.length} comments on this board`}
        title="Comments on this board"
        className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-card backdrop-blur-md transition-colors cursor-pointer ${
          open
            ? 'bg-milanote-blue text-white border-milanote-blue'
            : 'bg-white/95 text-milanote-dark border-milanote-border hover:border-milanote-blue'
        }`}
      >
        <MessageSquare className="w-3.5 h-3.5" />
        <span>{comments.length}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-10 w-[min(20rem,calc(100vw-6rem))] bg-white rounded-xl shadow-dropdown border border-milanote-border overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-milanote-border">
            <span className="text-xs font-semibold text-milanote-dark">
              Comments on this board ({comments.length})
            </span>
            <div className="flex items-center gap-1">
              {comments.length > 0 && (
                <button
                  type="button"
                  onClick={() => comments.forEach((c) => toggleCommentCollapsed(c.id, !allCollapsed))}
                  className="text-[11px] text-milanote-blue hover:underline px-1 cursor-pointer"
                >
                  {allCollapsed ? 'Expand all' : 'Minimise all'}
                </button>
              )}
              <button
                type="button"
                aria-label="Close comments"
                onClick={() => setOpen(false)}
                className="p-1 rounded text-milanote-muted hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {comments.length === 0 ? (
            <p className="px-3 py-5 text-center text-xs text-milanote-muted">
              No comments yet. Use the Comment tool to add one.
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto divide-y divide-milanote-border/60">
              {comments.map((c) => {
                const missing = resolveCommentPosition(c, lookup).attachment === 'missing'
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        focusComment(c.id)
                        setOpen(false)
                      }}
                      className="w-full text-left flex gap-2 px-3 py-2.5 hover:bg-gray-50 cursor-pointer"
                    >
                      <CommentAvatar name={c.authorName} seed={c.authorId} avatarUrl={c.authorAvatar} size={22} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 text-[11.5px]">
                          <span className="font-semibold text-milanote-dark truncate">{c.authorName}</span>
                          <span className="text-milanote-muted shrink-0">{formatCommentTime(c.createdAt).short}</span>
                        </span>
                        <span className="block text-[12px] text-milanote-dark line-clamp-2 break-words">{c.text}</span>
                        <span className="flex items-center gap-2 mt-0.5 text-[10.5px] text-milanote-muted">
                          {c.replies.length > 0 && (
                            <span>
                              {c.replies.length} {c.replies.length === 1 ? 'reply' : 'replies'}
                            </span>
                          )}
                          {missing && (
                            <span className="inline-flex items-center gap-0.5 text-amber-700">
                              <Link2Off className="w-3 h-3" /> card deleted
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
