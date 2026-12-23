'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { MoodboardCard } from '@/components/admin/MoodboardCard'
import {
  Palette,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  Eye,
  ExternalLink,
  X,
  Check,
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Video,
  Link2,
  CheckSquare,
  Columns3,
  FolderKanban,
  User as UserIcon,
} from 'lucide-react'

interface MoodboardItem {
  id: string
  type: string
  summary: string
  content: Record<string, any>
  updatedAt: string
}

interface AdminMoodboard {
  id: string
  title: string
  slug: string
  templateId: string
  workspaceId: string
  workspaceName: string
  workspaceCreatorName: string
  creatorId: string
  creatorName: string
  creatorEmail: string
  elementCount: number
  typeCounts: Record<string, number>
  items: MoodboardItem[]
  createdAt: string
  updatedAt: string
}

const TYPE_META: Record<string, { label: string; color: string }> = {
  note: { label: 'Notes', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  heading: { label: 'Headings', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  image: { label: 'Images', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  video: { label: 'Videos', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  audio: { label: 'Audio', color: 'bg-pink-50 text-pink-700 border-pink-200' },
  file: { label: 'Files/PDF', color: 'bg-red-50 text-red-700 border-red-200' },
  document: { label: 'Documents', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  todo: { label: 'To-dos', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  link: { label: 'Links', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  column: { label: 'Columns', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  board: { label: 'Sub-boards', color: 'bg-violet-50 text-violet-700 border-violet-200' },
  color: { label: 'Colors', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  sketch: { label: 'Sketches', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  table: { label: 'Tables', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
}

function getItemPrimaryText(item: MoodboardItem): string {
  const c = item.content || {}
  if (item.type === 'note') return String(c.text || c.html || '').replace(/<[^>]+>/g, ' ').trim()
  if (item.type === 'heading' || item.type === 'column' || item.type === 'board' || item.type === 'todo' || item.type === 'document') {
    return String(c.title || '')
  }
  if (item.type === 'link') return String(c.title || c.url || '')
  if (item.type === 'image') return String(c.caption || c.fileName || '')
  if (item.type === 'file' || item.type === 'video' || item.type === 'audio') return String(c.title || c.fileName || '')
  if (item.type === 'color') return String(c.name || c.hex || '')
  return item.summary || ''
}

export default function AdminMoodboardsPage() {
  const [moodboards, setMoodboards] = useState<AdminMoodboard[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [creatorFilter, setCreatorFilter] = useState<string>('all')
  const [workspaceFilter, setWorkspaceFilter] = useState<string>('all')
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  // View & Edit Modal state
  const [activeBoard, setActiveBoard] = useState<AdminMoodboard | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editSlug, setEditSlug] = useState('')
  const [isSavingBoard, setIsSavingBoard] = useState(false)

  // Inline item editor inside modal
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editingItemText, setEditingItemText] = useState('')
  const [isSavingItem, setIsSavingItem] = useState(false)

  const fetchMoodboards = async () => {
    setIsLoading(true)
    setActionError(null)
    try {
      const res = await fetch('/api/admin/moodboards', { cache: 'no-store' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load moodboards')
      const list: AdminMoodboard[] = data.moodboards || []
      setMoodboards(list)
      if (activeBoard) {
        const refreshed = list.find((m) => m.id === activeBoard.id) || null
        setActiveBoard(refreshed)
      }
    } catch (err: any) {
      setActionError(err.message || 'Error loading moodboards')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchMoodboards()
  }, [])

  const uniqueCreators = Array.from(
    new Map(
      moodboards
        .filter((m) => m.creatorId)
        .map((m) => [
          m.creatorId,
          {
            id: m.creatorId,
            label: m.creatorEmail && m.creatorEmail !== m.creatorName
              ? `${m.creatorName} (${m.creatorEmail})`
              : m.creatorName,
          },
        ])
    ).values()
  ).sort((a, b) => a.label.localeCompare(b.label))

  const uniqueWorkspaces = Array.from(
    new Map(moodboards.map((m) => [m.workspaceId, { id: m.workspaceId, name: m.workspaceName }])).values()
  ).sort((a, b) => a.name.localeCompare(b.name))

  const filtered = moodboards.filter((m) => {
    if (creatorFilter !== 'all' && m.creatorId !== creatorFilter) return false
    if (workspaceFilter !== 'all' && m.workspaceId !== workspaceFilter) return false
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      const matchBoard = m.title.toLowerCase().includes(q) || m.slug.toLowerCase().includes(q)
      const matchCreator = m.creatorName.toLowerCase().includes(q) || m.creatorEmail.toLowerCase().includes(q)
      const matchWs = m.workspaceName.toLowerCase().includes(q)
      const matchItems = m.items.some(
        (it) => it.summary.toLowerCase().includes(q) || it.type.toLowerCase().includes(q)
      )
      if (!matchBoard && !matchCreator && !matchWs && !matchItems) return false
    }
    return true
  })

  const totalItems = moodboards.reduce((acc, m) => acc + m.elementCount, 0)

  const openInspector = (m: AdminMoodboard) => {
    setActiveBoard(m)
    setEditTitle(m.title)
    setEditSlug(m.slug)
    setEditingItemId(null)
    setEditingItemText('')
  }

  const handleSaveBoardMeta = async () => {
    if (!activeBoard) return
    setIsSavingBoard(true)
    setActionError(null)
    try {
      const res = await fetch('/api/admin/moodboards', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardId: activeBoard.id,
          title: editTitle,
          slug: editSlug,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update moodboard')
      setActionSuccess(`Moodboard "${editTitle}" updated.`)
      await fetchMoodboards()
    } catch (err: any) {
      setActionError(err.message || 'Update failed')
    } finally {
      setIsSavingBoard(false)
    }
  }

  const startEditItem = (item: MoodboardItem) => {
    setEditingItemId(item.id)
    setEditingItemText(getItemPrimaryText(item))
  }

  const handleSaveItem = async (item: MoodboardItem) => {
    if (!activeBoard) return
    setIsSavingItem(true)
    setActionError(null)
    try {
      const nextContent = { ...(item.content || {}) }
      if (item.type === 'note') {
        nextContent.text = editingItemText
        nextContent.html = `<p>${editingItemText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`
      } else if (item.type === 'image') {
        nextContent.caption = editingItemText
      } else if (item.type === 'color') {
        nextContent.name = editingItemText
      } else {
        nextContent.title = editingItemText
      }

      const res = await fetch('/api/admin/moodboards', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardId: activeBoard.id,
          elementId: item.id,
          elementContent: nextContent,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update item')
      setEditingItemId(null)
      setActionSuccess('Moodboard item updated.')
      await fetchMoodboards()
    } catch (err: any) {
      setActionError(err.message || 'Item update failed')
    } finally {
      setIsSavingItem(false)
    }
  }

  const handleDeleteItem = async (elementId: string) => {
    setActionError(null)
    try {
      const res = await fetch(`/api/admin/moodboards?elementId=${encodeURIComponent(elementId)}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to delete item')
      setActionSuccess('Item removed from moodboard.')
      await fetchMoodboards()
    } catch (err: any) {
      setActionError(err.message || 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1b2536] flex items-center gap-2">
            <Palette className="w-7 h-7 text-[#5882f8]" />
            Moodboards & Created Content
          </h1>
          <p className="text-sm text-[#64748b] mt-1">
            See who created each moodboard, inspect what they created, and view or edit items directly.
          </p>
        </div>
        <button
          onClick={fetchMoodboards}
          disabled={isLoading}
          className="px-3 py-2 bg-white hover:bg-[#f4f5f7] border border-[#dfe1e2] text-[#334155] rounded-lg text-sm flex items-center gap-2 transition self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-4">
          <div className="text-xs font-medium text-[#64748b] uppercase tracking-wider">Total Moodboards</div>
          <div className="text-2xl font-bold text-[#1b2536] mt-1">{moodboards.length}</div>
          <div className="text-xs text-[#64748b] mt-1">Across all workspaces</div>
        </div>
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-4">
          <div className="text-xs font-medium text-[#64748b] uppercase tracking-wider">Moodboard Creators</div>
          <div className="text-2xl font-bold text-[#5882f8] mt-1">{uniqueCreators.length}</div>
          <div className="text-xs text-[#64748b] mt-1">Active team members</div>
        </div>
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-4">
          <div className="text-xs font-medium text-[#64748b] uppercase tracking-wider">Created Items</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{totalItems}</div>
          <div className="text-xs text-[#64748b] mt-1">Notes, images, videos, docs & more</div>
        </div>
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-4">
          <div className="text-xs font-medium text-[#64748b] uppercase tracking-wider">Workspaces</div>
          <div className="text-2xl font-bold text-[#1b2536] mt-1">{uniqueWorkspaces.length}</div>
          <div className="text-xs text-[#64748b] mt-1">With moodboards</div>
        </div>
      </div>

      {/* Alerts */}
      {actionSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-red-600 hover:text-red-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by moodboard title, creator name, workspace, or created item..."
            className="w-full bg-white border border-[#dfe1e2] rounded-lg pl-9 pr-4 py-2 text-sm text-[#1b2536] placeholder-[#94a3b8] focus:outline-none focus:border-[#5882f8]"
          />
        </div>
        <select
          value={creatorFilter}
          onChange={(e) => setCreatorFilter(e.target.value)}
          aria-label="Filter by creator"
          className="bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#334155] focus:outline-none focus:border-[#5882f8] max-w-[240px]"
        >
          <option value="all">All Creators</option>
          {uniqueCreators.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          value={workspaceFilter}
          onChange={(e) => setWorkspaceFilter(e.target.value)}
          aria-label="Filter by workspace"
          className="bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#334155] focus:outline-none focus:border-[#5882f8] max-w-[220px]"
        >
          <option value="all">All Workspaces</option>
          {uniqueWorkspaces.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>

      {/* Moodboards List */}
      {isLoading ? (
        <div className="py-20 text-center text-[#64748b]">Loading moodboards...</div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center bg-white border border-[#dfe1e2] rounded-xl">
          <Palette className="w-12 h-12 text-[#94a3b8] mx-auto mb-3" />
          <p className="text-[#334155] font-medium">No moodboards found</p>
          <p className="text-xs text-[#64748b] mt-1">Try adjusting your search or creator filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <MoodboardCard key={m.id} moodboard={m} onInspect={() => openInspector(m)} />
          ))}
        </div>
      )}

      {/* View & Edit Moodboard Modal */}
      {activeBoard && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setActiveBoard(null)}
        >
          <div
            className="bg-white border border-[#dfe1e2] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-[#dfe1e2] flex items-center justify-between gap-4 bg-[#f8fafc]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-[#5882f8] shrink-0" />
                  <h2 className="text-lg font-bold text-[#1b2536] truncate">{activeBoard.title}</h2>
                </div>
                <p className="text-xs text-[#64748b] mt-0.5">
                  Created by <strong className="text-[#1b2536]">{activeBoard.creatorName}</strong>
                  {activeBoard.creatorEmail ? ` (${activeBoard.creatorEmail})` : ''} • Workspace:{' '}
                  <strong className="text-[#1b2536]">{activeBoard.workspaceName}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={`/?boardId=${encodeURIComponent(activeBoard.id)}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#dfe1e2] bg-white hover:bg-[#f4f5f7] text-xs font-semibold text-[#1b2536]"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#5882f8]" />
                  Open in Canvas
                </Link>
                <button
                  onClick={() => setActiveBoard(null)}
                  className="p-1.5 rounded-lg text-[#64748b] hover:bg-gray-200/60 hover:text-[#1b2536]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-6 flex-1">
              {/* Edit Moodboard Details */}
              <div className="p-4 rounded-xl bg-[#f8fafc] border border-[#dfe1e2]">
                <div className="text-xs font-bold uppercase tracking-wider text-[#64748b] mb-3">
                  Edit Moodboard Details
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">Title</label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] focus:outline-none focus:border-[#5882f8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">URL Slug</label>
                    <input
                      type="text"
                      value={editSlug}
                      onChange={(e) => setEditSlug(e.target.value)}
                      className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] focus:outline-none focus:border-[#5882f8]"
                    />
                  </div>
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={handleSaveBoardMeta}
                    disabled={isSavingBoard}
                    className="px-4 py-1.5 rounded-lg bg-[#5882f8] hover:opacity-90 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {isSavingBoard ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>

              {/* Created Items List */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-[#1b2536]">
                    Items Created ({activeBoard.items.length})
                  </h3>
                </div>

                {activeBoard.items.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-[#dfe1e2] rounded-xl text-xs text-[#64748b]">
                    No cards or items have been added to this moodboard yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeBoard.items.map((item) => {
                      const meta = TYPE_META[item.type] || {
                        label: item.type,
                        color: 'bg-slate-100 text-slate-700 border-slate-200',
                      }
                      const isEditingThis = editingItemId === item.id
                      return (
                        <div
                          key={item.id}
                          className="p-3 rounded-xl border border-[#dfe1e2] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border shrink-0 mt-0.5 ${meta.color}`}
                            >
                              {item.type}
                            </span>
                            {isEditingThis ? (
                              <input
                                type="text"
                                value={editingItemText}
                                onChange={(e) => setEditingItemText(e.target.value)}
                                className="flex-1 bg-white border border-[#5882f8] rounded-lg px-2.5 py-1 text-sm text-[#1b2536] focus:outline-none"
                                autoFocus
                              />
                            ) : (
                              <div className="min-w-0 flex-1">
                                <p className="text-sm text-[#1b2536] break-words">
                                  {item.summary || <span className="text-[#94a3b8] italic">Untitled {item.type}</span>}
                                </p>
                                <span className="text-[11px] text-[#94a3b8]">
                                  Updated {new Date(item.updatedAt).toLocaleString()}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                            {isEditingThis ? (
                              <>
                                <button
                                  onClick={() => handleSaveItem(item)}
                                  disabled={isSavingItem}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 hover:bg-emerald-700 cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingItemId(null)}
                                  className="px-2.5 py-1 rounded-lg border border-[#dfe1e2] text-xs text-[#64748b] hover:bg-[#f4f5f7] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={() => startEditItem(item)}
                                  className="p-1.5 rounded-lg text-[#64748b] hover:text-[#5882f8] hover:bg-blue-50 transition cursor-pointer"
                                  title="Edit item"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteItem(item.id)}
                                  className="p-1.5 rounded-lg text-[#64748b] hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                                  title="Delete item"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
