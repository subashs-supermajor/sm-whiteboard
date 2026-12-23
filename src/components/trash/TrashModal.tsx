'use client'

import React, { useEffect, useState, useMemo } from 'react'
import {
  Trash2,
  RotateCcw,
  X,
  Clock,
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  Video,
  Layout,
  Columns,
  CheckSquare,
  Link as LinkIcon,
  HelpCircle,
  Search,
} from 'lucide-react'
import { useCanvasStore, type TrashItem } from '@/store/canvasStore'

interface TrashModalProps {
  isOpen: boolean
  onClose: () => void
}

function getItemIcon(type: string) {
  switch (type) {
    case 'note':
      return <FileText className="w-4 h-4 text-amber-500" />
    case 'image':
      return <ImageIcon className="w-4 h-4 text-blue-500" />
    case 'video':
      return <Video className="w-4 h-4 text-purple-500" />
    case 'board':
      return <Layout className="w-4 h-4 text-indigo-500" />
    case 'column':
      return <Columns className="w-4 h-4 text-emerald-500" />
    case 'todo':
      return <CheckSquare className="w-4 h-4 text-rose-500" />
    case 'link':
      return <LinkIcon className="w-4 h-4 text-cyan-500" />
    default:
      return <HelpCircle className="w-4 h-4 text-gray-400" />
  }
}

function getItemPreview(item: TrashItem): { title: string; subtitle?: string } {
  const el = item.element
  if (!el) return { title: 'Deleted element' }

  switch (el.type) {
    case 'note': {
      const content = el.content as any
      const text = content?.text || content?.title || ''
      const clean = text.replace(/<[^>]*>/g, '').trim()
      return {
        title: clean.slice(0, 50) || 'Empty Note',
        subtitle: clean.length > 50 ? clean.slice(50, 100) + '...' : undefined,
      }
    }
    case 'board': {
      const content = el.content as any
      return {
        title: content?.title || 'Board',
        subtitle: 'Sub-board card',
      }
    }
    case 'column': {
      const content = el.content as any
      return {
        title: content?.title || 'Column',
        subtitle: 'Container column',
      }
    }
    case 'image': {
      const content = el.content as any
      return {
        title: content?.caption || content?.fileName || 'Image',
        subtitle: content?.url ? 'Image card' : undefined,
      }
    }
    case 'video': {
      const content = el.content as any
      return {
        title: content?.caption || content?.fileName || 'Video',
        subtitle: 'Video file',
      }
    }
    case 'todo': {
      const content = el.content as any
      return {
        title: content?.title || 'To-do List',
        subtitle: Array.isArray(content?.items) ? `${content.items.length} checklist items` : undefined,
      }
    }
    case 'link': {
      const content = el.content as any
      return {
        title: content?.title || content?.url || 'Web Link',
        subtitle: content?.url || undefined,
      }
    }
    case 'file': {
      const content = el.content as any
      return { title: content?.fileName || 'File', subtitle: 'File' }
    }
    case 'audio': {
      const content = el.content as any
      return { title: content?.title || 'Audio', subtitle: 'Audio file' }
    }
    default:
      return {
        title: `${el.type.charAt(0).toUpperCase() + el.type.slice(1)} card`,
      }
  }
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

export function TrashModal({ isOpen, onClose }: TrashModalProps) {
  const trash = useCanvasStore((s) => s.trash)
  const restoreFromTrash = useCanvasStore((s) => s.restoreFromTrash)
  const permanentlyDeleteFromTrash = useCanvasStore((s) => s.permanentlyDeleteFromTrash)
  const emptyTrash = useCanvasStore((s) => s.emptyTrash)
  const refreshTrash = useCanvasStore((s) => s.refreshTrash)

  // Teammates may have deleted or restored cards meanwhile (shared Trash)
  useEffect(() => {
    if (isOpen) void refreshTrash()
  }, [isOpen, refreshTrash])

  const [search, setSearch] = useState('')
  const [showConfirmEmpty, setShowConfirmEmpty] = useState(false)
  const [restoredId, setRestoredId] = useState<string | null>(null)

  const items = useMemo(() => {
    const list = Object.values(trash || {})
    list.sort((a, b) => b.deletedAt - a.deletedAt)
    if (!search.trim()) return list

    const q = search.toLowerCase().trim()
    return list.filter((item) => {
      const preview = getItemPreview(item)
      return (
        preview.title.toLowerCase().includes(q) ||
        (preview.subtitle && preview.subtitle.toLowerCase().includes(q)) ||
        (item.boardTitle && item.boardTitle.toLowerCase().includes(q)) ||
        item.element.type.toLowerCase().includes(q)
      )
    })
  }, [trash, search])

  if (!isOpen) return null

  const totalCount = Object.keys(trash || {}).length

  const handleRestore = (id: string) => {
    restoreFromTrash(id)
    setRestoredId(id)
    setTimeout(() => {
      setRestoredId((cur) => (cur === id ? null : cur))
    }, 2000)
  }

  const handleEmptyAll = () => {
    emptyTrash()
    setShowConfirmEmpty(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200/80 max-w-2xl w-full flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center text-red-500 shadow-xs">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-gray-900">Trash</h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Deleted items are retained for 30 days before being permanently removed.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {totalCount > 0 && (
              <button
                type="button"
                onClick={() => setShowConfirmEmpty(true)}
                className="text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg border border-red-200 transition-colors cursor-pointer"
              >
                Empty Trash
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search filter if items exist */}
        {totalCount > 4 && (
          <div className="px-6 py-2.5 border-b border-gray-100 bg-white">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search trash by title, text, or type..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-milanote-blue text-gray-800"
              />
            </div>
          </div>
        )}

        {/* Confirmation overlay for Empty Trash */}
        {showConfirmEmpty && (
          <div className="p-4 bg-red-50 border-b border-red-100 flex items-center justify-between gap-4 animate-in fade-in duration-150">
            <div className="flex items-center gap-2 text-xs text-red-700 font-medium">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
              <span>Are you sure you want to permanently delete all {totalCount} items? This cannot be undone.</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowConfirmEmpty(false)}
                className="px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-white rounded border border-gray-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEmptyAll}
                className="px-3 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded shadow-xs cursor-pointer"
              >
                Yes, Empty All
              </button>
            </div>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2.5 min-h-[220px]">
          {totalCount === 0 ? (
            <div className="h-full py-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-3">
                <Trash2 className="w-8 h-8 opacity-60" />
              </div>
              <h3 className="text-sm font-bold text-gray-700 mb-1">Your trash is empty</h3>
              <p className="text-xs text-gray-400 max-w-sm">
                Elements and boards deleted from the canvas will be kept here for 30 days before being permanently deleted.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-500">
              No trash items matching &quot;{search}&quot;.
            </div>
          ) : (
            items.map((item) => {
              const preview = getItemPreview(item)
              const now = Date.now()
              const elapsedMs = Math.max(0, now - item.deletedAt)
              const remainingMs = Math.max(0, THIRTY_DAYS_MS - elapsedMs)
              const daysRemaining = Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)))
              const daysAgo = Math.floor(elapsedMs / (24 * 60 * 60 * 1000))
              const deletedText = daysAgo === 0 ? 'Today' : `${daysAgo}d ago`

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3.5 bg-gray-50/70 hover:bg-gray-50 rounded-xl border border-gray-200/80 transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-3">
                    <div className="w-9 h-9 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0 shadow-2xs">
                      {getItemIcon(item.element.type)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-gray-800 truncate">{preview.title}</h4>
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-gray-200/70 text-gray-600 capitalize shrink-0">
                          {item.element.type}
                        </span>
                      </div>
                      {preview.subtitle && (
                        <p className="text-[11px] text-gray-500 truncate max-w-md mt-0.5">
                          {preview.subtitle}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-400">
                        {item.boardTitle && (
                          <span>From: <strong className="text-gray-600 font-semibold">{item.boardTitle}</strong></span>
                        )}
                        <span>•</span>
                        <span>
                          Deleted {deletedText}
                          {item.deletedByName && <> by <strong className="text-gray-600 font-semibold">{item.deletedByName}</strong></>}
                        </span>
                        <span>•</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold px-1.5 py-0.2 rounded text-[10px] ${
                            daysRemaining <= 3
                              ? 'bg-red-100 text-red-700'
                              : daysRemaining <= 7
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          <Clock className="w-2.5 h-2.5" />
                          {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'} left
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRestore(item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-milanote-blue hover:text-white text-gray-700 rounded-lg border border-gray-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                      title="Restore to board"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => permanentlyDeleteFromTrash(item.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete permanently"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1.5 text-[11px]">
            <Clock className="w-3.5 h-3.5 text-gray-400" />
            <span>Items are permanently purged after 30 days automatically.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
