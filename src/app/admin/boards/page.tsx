'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  Layers,
  Search,
  Filter,
  RefreshCw,
  Edit2,
  Trash2,
  FolderKanban,
  ExternalLink,
  Users,
  X,
  Sparkles,
} from 'lucide-react'
import type { AdminBoard } from '@/types/admin'

function AdminBoardsContent() {
  const searchParams = useSearchParams()
  const workspaceIdFromUrl = searchParams.get('workspaceId') || ''

  const [boards, setBoards] = useState<AdminBoard[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBoard, setSelectedBoard] = useState<AdminBoard | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editSlug, setEditSlug] = useState('')
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const fetchBoards = async () => {
    setIsLoading(true)
    setActionError(null)
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.set('query', searchQuery)
      if (workspaceIdFromUrl) params.set('workspaceId', workspaceIdFromUrl)

      const res = await fetch(`/api/admin/boards?${params.toString()}`)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to fetch boards')
      }
      const data = await res.json()
      setBoards(data.boards || [])
    } catch (err: any) {
      setActionError(err.message || 'Error fetching boards')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchBoards()
  }, [workspaceIdFromUrl])

  const handleEditClick = (b: AdminBoard) => {
    setSelectedBoard(b)
    setEditTitle(b.title)
    setEditSlug(b.slug)
    setIsEditing(true)
    setActionError(null)
  }

  const handleSaveEdit = async () => {
    if (!selectedBoard) return
    setIsSaving(true)
    setActionError(null)

    try {
      const res = await fetch('/api/admin/boards', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardId: selectedBoard.id,
          title: editTitle,
          slug: editSlug,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update board')

      setActionSuccess(`Board "${editTitle}" updated successfully.`)
      setIsEditing(false)
      fetchBoards()
    } catch (err: any) {
      setActionError(err.message || 'Update failed')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (boardId: string) => {
    setIsSaving(true)
    setActionError(null)

    try {
      const res = await fetch(`/api/admin/boards?boardId=${encodeURIComponent(boardId)}`, {
        method: 'DELETE',
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to delete board')

      setActionSuccess('Board deleted successfully.')
      setDeleteConfirmationId(null)
      fetchBoards()
    } catch (err: any) {
      setActionError(err.message || 'Delete failed')
    } finally {
      setIsSaving(false)
    }
  }

  const formatDate = (isoString?: string) => {
    if (!isoString) return ''
    return new Date(isoString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <Layers className="w-5 h-5 text-amber-600" />
            <span>Board Management</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Cross-tenant inspection of all visual workspace boards, templates, and collaborator access.
          </p>
        </div>

        <button
          onClick={fetchBoards}
          disabled={isLoading}
          className="flex items-center space-x-2 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition-colors shadow-xs cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Reload</span>
        </button>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {actionSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center justify-between">
          <span>{actionSuccess}</span>
          <button onClick={() => setActionSuccess(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            fetchBoards()
          }}
          className="flex-1 relative max-w-md"
        >
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search boards by title, slug, workspace or owner..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white transition-all"
          />
        </form>

        {workspaceIdFromUrl && (
          <div className="flex items-center space-x-2 bg-amber-50 text-amber-800 text-xs px-2.5 py-1 rounded-lg border border-amber-200">
            <span>Filtered by workspace</span>
            <Link href="/admin/boards" className="text-amber-600 hover:text-amber-900 font-bold">
              <X className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Boards Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="px-4 py-3">Board Title & Slug</th>
                <th className="px-4 py-3">Workspace</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Template</th>
                <th className="px-4 py-3">Elements</th>
                <th className="px-4 py-3">Collaborators</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    Loading boards...
                  </td>
                </tr>
              ) : boards.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    No boards found matching criteria.
                  </td>
                </tr>
              ) : (
                boards.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Title */}
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-7 h-7 rounded-md bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center font-bold text-xs shrink-0">
                          <Layers className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{b.title}</div>
                          <div className="text-[10px] text-slate-400 font-mono">/{b.slug}</div>
                        </div>
                      </div>
                    </td>

                    {/* Workspace */}
                    <td className="px-4 py-3 text-slate-700 font-medium">
                      {b.workspaceName}
                    </td>

                    {/* Owner */}
                    <td className="px-4 py-3 text-slate-500 font-mono truncate max-w-[140px]" title={b.ownerEmail}>
                      {b.ownerEmail}
                    </td>

                    {/* Template */}
                    <td className="px-4 py-3">
                      <span className="capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">
                        {b.templateId}
                      </span>
                    </td>

                    {/* Elements Count */}
                    <td className="px-4 py-3 font-mono font-medium text-slate-700">
                      {b.elementCount}
                    </td>

                    {/* Collaborators */}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[10px]">
                        <Users className="w-3 h-3 text-slate-500" />
                        <span>{b.collaboratorCount}</span>
                      </span>
                    </td>

                    {/* Created */}
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatDate(b.createdAt)}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => handleEditClick(b)}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 hover:text-amber-600 transition-colors cursor-pointer"
                          title="Edit Board Title"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmationId(b.id)}
                          className="p-1.5 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Delete Board"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Board Modal */}
      {isEditing && selectedBoard && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h2 className="text-sm font-bold text-slate-900">Edit Board Properties</h2>
              <button
                onClick={() => setIsEditing(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Board Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={editSlug}
                  onChange={(e) => setEditSlug(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 font-mono outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 mt-6 pt-4 border-t border-slate-100">
              <button
                onClick={() => setIsEditing(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={isSaving}
                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Board'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirmationId && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-6 text-center animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">Delete Board</h2>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Permanently delete this board and its contents (notes, todos, columns, connectors).
            </p>

            <div className="flex items-center justify-center space-x-2">
              <button
                onClick={() => setDeleteConfirmationId(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmationId)}
                disabled={isSaving}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminBoardsPage() {
  return (
    <React.Suspense fallback={<div className="py-20 text-center text-slate-400">Loading boards...</div>}>
      <AdminBoardsContent />
    </React.Suspense>
  )
}
