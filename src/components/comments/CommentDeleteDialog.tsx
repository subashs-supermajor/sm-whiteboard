'use client'

import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Trash2 } from 'lucide-react'

interface CommentDeleteDialogProps {
  title: string
  message: string
  onConfirm: () => void
  onCancel: () => void
}

/** Rendered into document.body so the canvas zoom does not scale it */
export function CommentDeleteDialog({ title, message, onConfirm, onCancel }: CommentDeleteDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCancel()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onCancel])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/25 backdrop-blur-xs px-4"
      onMouseDown={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) onCancel()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="comment-delete-title"
        className="bg-white rounded-xl shadow-dropdown border border-milanote-border p-5 w-full max-w-sm"
      >
        <div id="comment-delete-title" className="flex items-center gap-2 text-milanote-dark font-semibold text-sm mb-1.5">
          <Trash2 className="w-4 h-4 text-red-500" />
          {title}
        </div>
        <p className="text-xs text-milanote-muted mb-4">{message}</p>
        <div className="flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="px-3 py-2 sm:py-1.5 rounded-md text-xs font-medium bg-gray-100 hover:bg-gray-200 text-milanote-dark cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-3 py-2 sm:py-1.5 rounded-md text-xs font-semibold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
