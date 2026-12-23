'use client'

import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Command, Keyboard } from 'lucide-react'

interface KeyboardShortcutsModalProps {
  isOpen: boolean
  onClose: () => void
}

interface ShortcutItem {
  keys: string[]
  label: string
}

interface ShortcutCategory {
  title: string
  items: ShortcutItem[]
}

const SHORTCUT_CATEGORIES: ShortcutCategory[] = [
  {
    title: 'Creation & Tools',
    items: [
      { keys: ['N'], label: 'New Note card' },
      { keys: ['L'], label: 'New Link card' },
      { keys: ['T'], label: 'New To-do list' },
      { keys: ['B'], label: 'New Board / Template' },
      { keys: ['C'], label: 'New Column' },
      { keys: ['A'], label: 'Draw connector line' },
    ],
  },
  {
    title: 'Selection & Editing',
    items: [
      { keys: ['Click + Drag'], label: 'Lasso / Marquee select' },
      { keys: ['Shift', 'Click'], label: 'Multi-select cards' },
      { keys: ['Ctrl / ⌘', 'A'], label: 'Select all cards' },
      { keys: ['Ctrl / ⌘', 'C'], label: 'Copy selection' },
      { keys: ['Ctrl / ⌘', 'X'], label: 'Cut selection' },
      { keys: ['Ctrl / ⌘', 'V'], label: 'Paste cards' },
      { keys: ['Ctrl / ⌘', 'D'], label: 'Duplicate card' },
      { keys: ['Del / ⌫'], label: 'Delete card' },
      { keys: ['Ctrl / ⌘', 'Z'], label: 'Undo action' },
      { keys: ['Ctrl / ⌘', 'Shift', 'Z'], label: 'Redo action' },
      { keys: ['Ctrl / ⌘', 'Y'], label: 'Redo action' },
    ],
  },
  {
    title: 'Navigation & View',
    items: [
      { keys: ['Middle drag'], label: 'Pan canvas' },
      { keys: ['Space + Drag'], label: 'Pan canvas' },
      { keys: ['Two-finger swipe'], label: 'Trackpad pan' },
      { keys: ['Ctrl / ⌘', 'Scroll'], label: 'Zoom in / out (or pinch)' },
      { keys: ['Scroll'], label: 'Move the board up / down' },
      { keys: ['← ↑ → ↓'], label: 'Move the board (Shift: faster)' },
      { keys: ['Ctrl / ⌘', '0'], label: 'Reset zoom (100%)' },
      { keys: ['Ctrl / ⌘', 'K'], label: 'Search workspace' },
      { keys: ['?'], label: 'Keyboard shortcuts' },
      { keys: ['Esc'], label: 'Clear selection / Close' },
      { keys: ['Ctrl / ⌘', 'Shift', 'D'], label: 'Dark mode on / off' },
      { keys: ['Ctrl / ⌘', 'Shift', '< >'], label: 'Smaller / larger interface' },
    ],
  },
]

export function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  if (!isOpen || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-milanote-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-milanote-border bg-gray-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-milanote-blue/10 flex items-center justify-center text-milanote-blue">
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h2 id="shortcuts-title" className="text-[15px] font-semibold text-milanote-dark">
                Keyboard Shortcuts
              </h2>
              <p className="text-[11.5px] text-milanote-muted">
                Navigate and create faster with workspace shortcuts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="p-1.5 rounded-lg text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shortcuts Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 max-h-[70vh] overflow-y-auto">
          {SHORTCUT_CATEGORIES.map((cat) => (
            <div key={cat.title} className="space-y-3">
              <h3 className="text-[11.5px] font-bold uppercase tracking-wider text-milanote-muted px-1">
                {cat.title}
              </h3>
              <div className="space-y-1.5">
                {cat.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-gray-50 transition-colors text-[12px]"
                  >
                    <span className="text-milanote-dark text-[11.5px] leading-tight mr-2">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.keys.map((k, ki) => (
                        <kbd
                          key={ki}
                          className="px-1.5 py-0.5 rounded border border-gray-300 bg-gray-100 text-[10px] font-sans font-medium text-gray-700 shadow-2xs"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-milanote-border bg-gray-50/50 flex items-center justify-between text-[11.5px] text-milanote-muted">
          <span>Press <kbd className="px-1.5 py-0.5 rounded border border-gray-300 bg-white font-sans text-[10px]">?</kbd> anywhere on canvas to open this cheatsheet</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-md bg-milanote-dark text-white text-[12px] font-medium hover:bg-gray-800 cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
