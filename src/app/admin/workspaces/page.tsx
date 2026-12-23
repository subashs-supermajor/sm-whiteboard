'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  FolderKanban,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  Layers,
  Users,
  ExternalLink,
  X,
  Building,
} from 'lucide-react'
import type { AdminWorkspace } from '@/types/admin'

export default function AdminWorkspacesPage() {
  const [workspaces, setWorkspaces] = useState<AdminWorkspace[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedWs, setSelectedWs] = useState<AdminWorkspace | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editSlug, setEditSlug] = useState('')
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const fetchWorkspaces = async () => {
    setIsLoading(true)
    setActionError(null)
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.set('query', searchQuery)

      const res = await fetch(`/api/admin/workspaces?${params.toString()}`)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to fetch workspaces')
      }
      const data = await res.json()
      setWorkspaces(data.workspaces || [])
    } catch (err: any) {
      setActionError(err.message || 'Error fetching workspaces')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchWorkspaces()
  }, [])

  const handleEditClick = (ws: AdminWorkspace) => {
    setSelectedWs(ws)
    setEditName(ws.name)
    setEditSlug(ws.slug)
    setIsEditing(true)
    setActionError(null)
  }

  const handleSaveEdit = async () => {
    if (!selectedWs) return
    setIsSaving(true)
    setActionError(null)

    try {
      const res = await fetch('/api/admin/workspaces', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: selectedWs.id,
          name: editName,
          slug: editSlug,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update workspace')

      setActionSuccess(`Workspace "${editName}" updated successfully.`)
      setIsEditing(false)
      fetchWorkspaces()
    } catch (err: any) {
      setActionError(err.message || 'Update failed')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (wsId: string) => {
    setIsSaving(true)
    setActionError(null)

    try {
      const res = await fetch(`/api/admin/workspaces?workspaceId=${encodeURIComponent(wsId)}`, {
        method: 'DELETE',
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to delete workspace')

      setActionSuccess('Workspace deleted successfully.')
      setDeleteConfirmationId(null)
      fetchWorkspaces()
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
            <FolderKanban className="w-5 h-5 text-indigo-600" />
            <span>Workspace Management</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Overview of all workspaces, team organizations, member allocations, and root permissions.
          </p>
        </div>

        <button
          onClick={fetchWorkspaces}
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

      {/* Search Toolbar */}
      <div className="flex items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            fetchWorkspaces()
          }}
          className="flex-1 relative max-w-md"
        >
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search workspaces by name, slug or owner email..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
          />
        </form>
      </div>

      {/* Workspaces Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="px-4 py-3">Workspace Name & Slug</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Members</th>
                <th className="px-4 py-3">Boards</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    Loading workspaces...
                  </td>
                </tr>
              ) : workspaces.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    No workspaces found.
                  </td>
                </tr>
              ) : (
                workspaces.map((ws) => (
                  <tr key={ws.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Name & Slug */}
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0">
                          <Building className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{ws.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">/{ws.slug}</div>
                        </div>
                      </div>
                    </td>

                    {/* Owner */}
                    <td className="px-4 py-3">
                      <div className="text-slate-900 font-medium">{ws.ownerName}</div>
                      <div className="text-[11px] text-slate-400 font-mono truncate">{ws.ownerEmail}</div>
                    </td>

                    {/* Members */}
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[11px]">
                        <Users className="w-3 h-3 text-slate-500" />
                        <span>{ws.memberCount}</span>
                      </span>
                    </td>

                    {/* Boards */}
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/boards?workspaceId=${encodeURIComponent(ws.id)}`}
                        prefetch={false}
                        className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-mono text-[11px] transition-colors"
                        title="Filter boards for this workspace"
                      >
                        <Layers className="w-3 h-3 text-blue-600" />
                        <span>{ws.boardCount} boards</span>
                      </Link>
                    </td>

                    {/* Created */}
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatDate(ws.createdAt)}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => handleEditClick(ws)}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer"
                          title="Edit Workspace"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmationId(ws.id)}
                          className="p-1.5 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Delete Workspace"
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

      {/* Edit Workspace Modal */}
      {isEditing && selectedWs && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h2 className="text-sm font-bold text-slate-900">Edit Workspace Details</h2>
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
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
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
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 font-mono outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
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
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Workspace'}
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
            <h2 className="text-sm font-bold text-slate-900">Delete Workspace</h2>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Deleting this workspace will cascade-delete all boards, columns, and elements within it.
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
