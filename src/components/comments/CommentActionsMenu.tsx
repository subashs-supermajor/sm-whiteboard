'use client'

import React, { useEffect, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'

export interface CommentMenuItem {
  label: string
  onSelect: () => void
  danger?: boolean
}

export function CommentActionsMenu({ items, label }: { items: CommentMenuItem[]; label: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', close, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (items.length === 0) return null

  return (
    <div ref={ref} className="relative" onMouseDown={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        className="w-7 h-7 sm:w-6 sm:h-6 inline-flex items-center justify-center rounded-md text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-7 z-50 min-w-[140px] bg-white rounded-lg shadow-dropdown border border-milanote-border py-1 text-xs"
        >
          {items.map((item) => (
            <button
              key={item.label}
              role="menuitem"
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setOpen(false)
                item.onSelect()
              }}
              className={`w-full text-left px-3 py-2 sm:py-1.5 transition-colors cursor-pointer ${
                item.danger ? 'text-red-600 hover:bg-red-50' : 'text-milanote-dark hover:bg-gray-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
