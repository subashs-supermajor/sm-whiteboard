'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, Plus, Check, Pencil, Trash2, Loader2, Building2, LayoutGrid } from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import { syncService } from '@/lib/cloud/syncService'
import { getUserWorkspaces } from '@/lib/cloud/workspaceRepository'
import { BoardLoadingSkeleton } from '@/components/board/BoardLoadingSkeleton'

interface Workspace {
  id: string
  name: string
  owner_id: string
  created_at: string
}

interface WorkspaceSwitcherProps {
  userId: string
}

export function WorkspaceSwitcher({ userId }: WorkspaceSwitcherProps) {
  const activeWorkspaceId = useCanvasStore((s) => s.activeWorkspaceId)
  const loadWorkspaceFromCloud = useCanvasStore((s) => s.loadWorkspaceFromCloud)
  const switchingWorkspaceName = useCanvasStore((s) => s.switchingWorkspaceName)
  const setSwitchingWorkspaceName = useCanvasStore((s) => s.setSwitchingWorkspaceName)

  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [switching, setSwitching] = useState<string | null>(null)

  // Create new workspace
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [createLoading, setCreateLoading] = useState(false)

  // Rename
  const [renaming, setRenaming] = useState<string | null>(null)
  const [renameName, setRenameName] = useState('')

  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const active = workspaces.find((w) => w.id === activeWorkspaceId)

  const fetchWorkspaces = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/workspaces', { cache: 'no-store' })
      let list: Workspace[] = []
      if (res.ok) {
        const data = (await res.json()) as { workspaces?: Workspace[] }
        list = data.workspaces ?? []
      }
      if (userId) {
        const direct = await getUserWorkspaces(userId)
        if (direct.success && direct.workspaces && direct.workspaces.length > 0) {
          const map = new Map<string, Workspace>()
          list.forEach((w) => map.set(w.id, w))
          direct.workspaces.forEach((w) => map.set(w.id, w as unknown as Workspace))
          list = Array.from(map.values())
        }
      }
      if (list.length > 0) {
        setWorkspaces(list)
      }
    } catch {
      if (userId) {
        try {
          const direct = await getUserWorkspaces(userId)
          if (direct.success && direct.workspaces) {
            setWorkspaces(direct.workspaces as unknown as Workspace[])
          }
        } catch {}
      }
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchWorkspaces()
  }, [fetchWorkspaces])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
        setCreating(false)
        setRenaming(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  // Focus input when creating
  useEffect(() => {
    if (creating && inputRef.current) inputRef.current.focus()
  }, [creating])

  const switchTo = async (ws: Workspace) => {
    if (ws.id === activeWorkspaceId) {
      setOpen(false)
      return
    }
    setOpen(false)
    setSwitching(ws.id)
    setSwitchingWorkspaceName(ws.name)

    const startTime = Date.now()
    try {
      try {
        localStorage.setItem('milanote_active_workspace', ws.id)
      } catch {}
      syncService.endSession()
      await loadWorkspaceFromCloud(ws.id)

      // Smooth transition without stalling the user
      const elapsed = Date.now() - startTime
      const waitMs = Math.max(0, 600 - elapsed)
      if (waitMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, waitMs))
      }
    } finally {
      setSwitching(null)
      setSwitchingWorkspaceName(null)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    setCreateLoading(true)
    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const data = (await res.json()) as { workspace?: Workspace }
      if (data.workspace) {
        setWorkspaces((prev) => [...prev, data.workspace!])
        setNewName('')
        setCreating(false)
        // Auto-switch to the new workspace
        await switchTo(data.workspace)
      }
    } finally {
      setCreateLoading(false)
    }
  }

  const handleRename = async (e: React.FormEvent, id: string) => {
    e.preventDefault()
    const name = renameName.trim()
    if (!name) return
    try {
      const res = await fetch(`/api/workspaces/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const data = (await res.json()) as { workspace?: Workspace }
      if (data.workspace) {
        setWorkspaces((prev) => prev.map((w) => (w.id === id ? data.workspace! : w)))
      }
    } finally {
      setRenaming(null)
    }
  }

  const handleDelete = async (ws: Workspace) => {
    if (!confirm(`Delete workspace "${ws.name}"? All boards inside will be permanently deleted.`)) return
    try {
      await fetch(`/api/workspaces/${ws.id}`, { method: 'DELETE' })
      setWorkspaces((prev) => prev.filter((w) => w.id !== ws.id))
      // If we just deleted the active one, switch to the first remaining
      if (ws.id === activeWorkspaceId) {
        const remaining = workspaces.filter((w) => w.id !== ws.id)
        if (remaining[0]) await switchTo(remaining[0])
      }
    } catch {
      // ignore
    }
  }

  const isOwner = (ws: Workspace) => ws.owner_id === userId

  const handleToggleOpen = () => {
    setOpen((prev) => {
      const next = !prev
      if (next) void fetchWorkspaces()
      return next
    })
  }

  return (
    <>
      {switchingWorkspaceName && (
        <BoardLoadingSkeleton workspaceName={switchingWorkspaceName} />
      )}
      <div ref={ref} className="relative shrink-0">
        {/* Trigger button */}
        <button
          type="button"
          onClick={handleToggleOpen}
          className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[12px] font-semibold text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer max-w-[160px]"
          title="Switch workspace"
        >
          <Building2 className="w-3.5 h-3.5 text-milanote-muted shrink-0" />
          <span className="truncate">{active?.name ?? 'Workspace'}</span>
          <ChevronDown className={`w-3 h-3 text-milanote-muted shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

      {/* Dropdown panel */}
      {open && (
        <div className="absolute top-full left-0 mt-1.5 w-64 bg-white rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.13)] border border-milanote-border z-50 overflow-hidden">
          {/* Header */}
          <div className="px-3 py-2 border-b border-gray-100">
            <div className="text-[10.5px] font-semibold text-milanote-muted uppercase tracking-wider">Workspaces</div>
          </div>

          {/* List */}
          <div className="max-h-64 overflow-y-auto py-1">
            {loading && workspaces.length === 0 ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-4 h-4 animate-spin text-milanote-muted" />
              </div>
            ) : (
              workspaces.map((ws) => (
                <div key={ws.id} className="group flex items-center gap-1 px-2 py-0.5">
                  {renaming === ws.id ? (
                    <form onSubmit={(e) => handleRename(e, ws.id)} className="flex-1 flex gap-1">
                      <input
                        autoFocus
                        value={renameName}
                        onChange={(e) => setRenameName(e.target.value)}
                        onBlur={() => setRenaming(null)}
                        onKeyDown={(e) => e.key === 'Escape' && setRenaming(null)}
                        className="flex-1 text-[12.5px] px-2 py-1 rounded border border-milanote-blue outline-none"
                      />
                      <button type="submit" className="text-[11px] px-2 py-1 rounded bg-[#f4511e] text-white font-semibold cursor-pointer">
                        Save
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => switchTo(ws)}
                        className="flex-1 flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12.5px] hover:bg-gray-50 transition-colors text-left cursor-pointer"
                      >
                        {switching === ws.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-milanote-muted shrink-0" />
                        ) : ws.id === activeWorkspaceId ? (
                          <Check className="w-3.5 h-3.5 text-[#f4511e] shrink-0" />
                        ) : (
                          <Building2 className="w-3.5 h-3.5 text-milanote-muted shrink-0" />
                        )}
                        <span className={`truncate ${ws.id === activeWorkspaceId ? 'font-semibold text-milanote-dark' : 'text-milanote-dark'}`}>
                          {ws.name}
                        </span>
                      </button>

                      {/* Actions (owner only) */}
                      {isOwner(ws) && (
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => { setRenaming(ws.id); setRenameName(ws.name) }}
                            className="p-1 rounded hover:bg-gray-100 text-milanote-muted hover:text-milanote-dark cursor-pointer"
                            title="Rename"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          {workspaces.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDelete(ws)}
                              className="p-1 rounded hover:bg-red-50 text-milanote-muted hover:text-red-500 cursor-pointer"
                              title="Delete workspace"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Create new workspace & View all */}
          <div className="border-t border-gray-100 px-2 py-2 space-y-1">
            {creating ? (
              <form onSubmit={handleCreate} className="flex gap-1.5">
                <input
                  ref={inputRef}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Escape' && setCreating(false)}
                  placeholder="Workspace name"
                  className="flex-1 text-[12px] px-2.5 py-1.5 rounded-lg border border-milanote-border outline-none focus:border-milanote-blue"
                />
                <button
                  type="submit"
                  disabled={createLoading || !newName.trim()}
                  className="px-3 py-1.5 rounded-lg bg-[#f4511e] text-white text-[12px] font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {createLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Create'}
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12.5px] text-milanote-muted hover:bg-gray-50 hover:text-milanote-dark transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New workspace
              </button>
            )}

            <Link
              href="/workspaces"
              onClick={() => setOpen(false)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12px] text-blue-600 hover:bg-blue-50 transition-colors font-semibold"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              All Workspaces
            </Link>
          </div>
        </div>
      )}
    </div>
    </>
  )
}
