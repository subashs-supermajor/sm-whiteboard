/**
 * The open workspace's members (name, photo, role), shared by every card that
 * shows a person's badge. Refreshed every minute and when the tab comes back,
 * so a changed photo or name shows up without reloading.
 */
import { useEffect, useState } from 'react'
import { useCanvasStore } from '@/store/canvasStore'
import { memberCache, type WorkspaceMember } from './memberCache'

export type { WorkspaceMember }

const REFRESH_MS = 60_000

let workspaceId: string | null = null
let members: WorkspaceMember[] = []
let loadedAt = 0
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()

async function load(id: string) {
  try {
    const res = await fetch(`/api/workspaces/${encodeURIComponent(id)}/members`, { cache: 'no-store' })
    if (!res.ok) return
    const data = (await res.json()) as {
      members?: { userId: string; displayName: string; avatarUrl: string | null; role: string; isOwner: boolean }[]
    }
    if (workspaceId !== id) return
    members = (data.members ?? []).map((m) => ({
      userId: m.userId,
      name: m.displayName,
      avatarUrl: m.avatarUrl,
      role: m.role,
      isOwner: m.isOwner,
    }))
    loadedAt = Date.now()
    memberCache.workspaceId = id
    memberCache.members = members
    for (const l of listeners) l()
  } catch {
    // offline: keep what we have
  }
}

/** Loads (or refreshes) the members of the open workspace */
export function ensureWorkspaceMembers(force = false) {
  const id = useCanvasStore.getState().activeWorkspaceId
  if (!id) return
  if (id !== workspaceId) {
    workspaceId = id
    members = []
    loadedAt = 0
    memberCache.workspaceId = id
    memberCache.members = []
  }
  if (loading || (!force && Date.now() - loadedAt < REFRESH_MS)) return
  loading = load(id).finally(() => {
    loading = null
  })
}

/** Members known right now for the open workspace (empty until loaded) */
export function getWorkspaceMembers(): WorkspaceMember[] {
  return workspaceId === useCanvasStore.getState().activeWorkspaceId ? members : []
}

/** A member's current name and photo; re-renders when they change */
export function useWorkspaceMember(userId: string | null | undefined): WorkspaceMember | null {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!userId) return
    const l = () => setTick((t) => t + 1)
    listeners.add(l)
    ensureWorkspaceMembers()
    const timer = setInterval(() => ensureWorkspaceMembers(), REFRESH_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') ensureWorkspaceMembers()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      listeners.delete(l)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [userId])
  if (!userId) return null
  return getWorkspaceMembers().find((m) => m.userId === userId) ?? null
}
