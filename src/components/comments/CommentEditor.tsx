'use client'

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { COMMENT_MAX_LENGTH } from '@/types/comments'

interface CommentEditorProps {
  initialText?: string
  placeholder?: string
  submitLabel: string
  /** Return an error message to keep the editor open, or null on success */
  onSubmit: (text: string) => string | null
  onCancel: () => void
  autoFocus?: boolean
  compact?: boolean
}

/**
 * Text box used to post, edit and reply.
 * Ctrl/Cmd + Enter submits, Escape cancels. Empty text cannot be submitted.
 */
export function CommentEditor({
  initialText = '',
  placeholder = 'Add a comment…',
  submitLabel,
  onSubmit,
  onCancel,
  autoFocus = true,
  compact = false,
}: CommentEditorProps) {
  const [text, setText] = useState(initialText)
  const [error, setError] = useState<string | null>(null)
  const submittingRef = useRef(false)
  const ref = useRef<HTMLTextAreaElement>(null)

  // Focus synchronously, before paint: a deferred focus loses the first
  // keystrokes of someone who starts typing right after clicking Reply/Edit.
  useLayoutEffect(() => {
    if (!autoFocus || !ref.current) return
    const el = ref.current
    el.focus({ preventScroll: true })
    el.setSelectionRange(el.value.length, el.value.length)
  }, [autoFocus])

  // Grow with content
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [text])

  const canSubmit = text.trim().length > 0 && text.trim() !== initialText.trim()

  const submit = () => {
    if (!canSubmit || submittingRef.current) return
    submittingRef.current = true
    const err = onSubmit(text)
    submittingRef.current = false
    setError(err)
  }

  return (
    <div
      className="space-y-1.5"
      // Keep typing and clicks inside the editor from reaching the canvas
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <textarea
        ref={ref}
        value={text}
        maxLength={COMMENT_MAX_LENGTH}
        rows={compact ? 1 : 2}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => {
          setText(e.target.value)
          if (error) setError(null)
        }}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            submit()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            onCancel()
          }
        }}
        className="w-full resize-none rounded-md border border-milanote-border bg-white px-2 py-1.5 text-[13px] leading-snug text-milanote-dark placeholder:text-milanote-muted focus:outline-none focus:ring-2 focus:ring-milanote-blue/40 focus:border-milanote-blue"
      />
      {error && <p className="text-[11px] text-red-600">{error}</p>}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-milanote-muted hidden sm:inline">Enter to {submitLabel.toLowerCase()}</span>
        <div className="flex items-center gap-1.5 ml-auto">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 min-h-[40px] sm:min-h-0 sm:px-2.5 sm:py-1 rounded-md text-xs font-medium text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="px-3 min-h-[40px] sm:min-h-0 sm:px-2.5 sm:py-1 rounded-md text-xs font-semibold text-white bg-milanote-blue hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
