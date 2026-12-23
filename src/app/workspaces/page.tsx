'use client'

import React, { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  Building2,
  Plus,
  ArrowRight,
  LogOut,
  Search,
  Loader2,
  Trash2,
  Edit2,
  AlertCircle,
  LayoutGrid,
  List,
  ChevronDown,
  MoreHorizontal,
  Clock,
  Shield,
  Eye,
  Bell,
  Users,
  Database,
} from 'lucide-react'
import { DatabaseStorageModal } from '@/components/admin/DatabaseStorageModal'
import { ActiveUsersModal } from '@/components/admin/ActiveUsersModal'
import { isSuperAdminEmail } from '@/lib/admin/adminShared'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { useCanvasStore } from '@/store/canvasStore'
import { syncService } from '@/lib/cloud/syncService'
import { BoardLoadingSkeleton } from '@/components/board/BoardLoadingSkeleton'
import { UserMenu } from '@/components/auth/UserMenu'
import { SettingsModal } from '@/components/settings/SettingsModal'
import { useNotifications } from '@/components/header/NotificationsList'
import { NotificationItem, WORKSPACES_CHANGED_EVENT } from '@/components/header/NotificationItem'
import { DismissButton } from '@/components/common/DismissButton'
import { WorkspaceMembersModal } from '@/components/workspace/WorkspaceMembersModal'
import { userBadgeBackground } from '@/lib/userColor'
import { SharedWithMeSection } from '@/components/sharing/SharedWithMeSection'

interface Workspace {
  id: string
  name: string
  slug?: string
  owner_id: string
  created_at: string
  /** This user's role: owner, admin, member (can edit) or viewer (can view) */
  my_role?: string | null
  board_count?: number
  member_count?: number
  members?: { id: string; name: string; avatar_url: string | null }[]
  last_activity?: string | null
  owner_name?: string | null
}

const VIEW_KEY = 'sm-workspaces-view'
const SORT_KEY = 'sm-workspaces-sort'

function readPref<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v && (allowed as readonly string[]).includes(v) ? (v as T) : fallback
  } catch {
    return fallback
  }
}

function savePref(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {}
}

export default function WorkspacesPage() {
  const router = useRouter()
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<{ id: string; email?: string; name?: string } | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<SortBy>('activity')
  const [view, setView] = useState<ViewMode>('grid')
  useEffect(() => {
    setSortBy(readPref(SORT_KEY, ['activity', 'name', 'created'] as const, 'activity'))
    setView(readPref(VIEW_KEY, ['grid', 'list'] as const, 'grid'))
  }, [])
  const changeSort = (v: SortBy) => {
    setSortBy(v)
    savePref(SORT_KEY, v)
  }
  const changeView = (v: ViewMode) => {
    setView(v)
    savePref(VIEW_KEY, v)
  }
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null)
  const notifications = useNotifications(!!user)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const notificationsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isNotificationsOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isNotificationsOpen])

  // Create Workspace Modal
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newWorkspaceName, setNewWorkspaceName] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  // Rename Workspace Modal
  const [renamingWs, setRenamingWs] = useState<Workspace | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [renaming, setRenaming] = useState(false)

  // Delete Workspace Modal
  const [deletingWs, setDeletingWs] = useState<Workspace | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [dialogError, setDialogError] = useState<string | null>(null)

  // Members Modal
  const [membersWs, setMembersWs] = useState<Workspace | null>(null)

  // Admin Storage & Active Users State (for admin@supermajor.in & sasi@supermajor.in)
  const isAdmin = isSuperAdminEmail(user?.email)
  const [isStorageModalOpen, setIsStorageModalOpen] = useState(false)
  const [isActiveUsersModalOpen, setIsActiveUsersModalOpen] = useState(false)
  const [storageData, setStorageData] = useState<{
    storage?: {
      totalBytes: number
      limitBytes: number
      usedPercent: number
      isExceeded: boolean
      isNearLimit: boolean
    }
    warningMessage?: string | null
  } | null>(null)
  const [activeUsersData, setActiveUsersData] = useState<{
    activeUsers?: Array<{ id: string; name: string; email: string; isOnline: boolean; lastActiveAgo?: string }>
    totalOnline?: number
    totalUsers?: number
  } | null>(null)

  useEffect(() => {
    if (!isAdmin) return

    const loadAdminMetrics = async () => {
      try {
        const [storageRes, usersRes] = await Promise.all([
          fetch('/api/admin/database-storage'),
          fetch('/api/admin/active-users'),
        ])
        if (storageRes.ok) {
          const sJson = await storageRes.json()
          setStorageData(sJson)
        }
        if (usersRes.ok) {
          const uJson = await usersRes.json()
          setActiveUsersData(uJson)
        }
      } catch (err) {
        console.error('Failed to load admin metrics:', err)
      }
    }

    void loadAdminMetrics()
    const timer = setInterval(loadAdminMetrics, 30000)
    return () => clearInterval(timer)
  }, [isAdmin])

  const activeWorkspaceId = useCanvasStore((s) => s.activeWorkspaceId)
  const loadWorkspaceFromCloud = useCanvasStore((s) => s.loadWorkspaceFromCloud)
  const switchingWorkspaceName = useCanvasStore((s) => s.switchingWorkspaceName)
  const setSwitchingWorkspaceName = useCanvasStore((s) => s.setSwitchingWorkspaceName)

  const fetchWorkspaces = useCallback(async () => {
    try {
      const res = await fetch('/api/workspaces')
      if (res.ok) {
        const data = await res.json()
        setWorkspaces(data.workspaces || [])
      }
    } catch (err) {
      console.error('Failed to fetch workspaces', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Accepting an invite from the notifications adds a workspace to the list
  useEffect(() => {
    const onChanged = () => void fetchWorkspaces()
    // Others add members or change their photo meanwhile: refresh on return and every minute
    const onVisible = () => {
      if (document.visibilityState === 'visible') void fetchWorkspaces()
    }
    const timer = setInterval(onVisible, 60_000)
    window.addEventListener(WORKSPACES_CHANGED_EVENT, onChanged)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      window.removeEventListener(WORKSPACES_CHANGED_EVENT, onChanged)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [fetchWorkspaces])

  useEffect(() => {
    const init = async () => {
      if (!isSupabaseConfigured()) {
        setLoading(false)
        return
      }

      const supabase = createClient()
      if (!supabase) {
        setLoading(false)
        return
      }

      const { data } = await supabase.auth.getUser()
      if (!data?.user) {
        router.replace('/login?next=/workspaces')
        return
      }

      const meta = (data.user.user_metadata || {}) as Record<string, unknown>
      const name =
        (typeof meta.full_name === 'string' && meta.full_name) ||
        (typeof meta.name === 'string' && meta.name) ||
        data.user.email?.split('@')[0] ||
        'User'

      setUser({
        id: data.user.id,
        email: data.user.email,
        name,
      })

      const img =
        (meta.avatar_url as string) ||
        (meta.picture as string) ||
        null
      setProfileAvatar(img)
      try {
        const pRes = await supabase
          .from('profiles')
          .select('avatar_url')
          .eq('id', data.user.id)
          .single()
        if (pRes.data && typeof pRes.data.avatar_url === 'string') {
          setProfileAvatar(pRes.data.avatar_url)
        }
      } catch {}

      await fetchWorkspaces()
    }

    void init()

    const onProfileUpdated = async () => {
      const supabase = createClient()
      if (!supabase) return
      try {
        const res = await supabase.auth.getUser()
        if (res.data?.user) {
          const u = res.data.user
          const meta = (u.user_metadata || {}) as Record<string, unknown>
          const name =
            (typeof meta.full_name === 'string' && meta.full_name) ||
            (typeof meta.name === 'string' && meta.name) ||
            u.email?.split('@')[0] ||
            'User'
          setUser({ id: u.id, email: u.email, name })
          const pRes = await supabase
            .from('profiles')
            .select('avatar_url')
            .eq('id', u.id)
            .single()
          if (pRes.data && typeof pRes.data.avatar_url === 'string') {
            setProfileAvatar(pRes.data.avatar_url)
          }
        }
      } catch {}
    }
    window.addEventListener('user_profile_updated', onProfileUpdated)
    return () => window.removeEventListener('user_profile_updated', onProfileUpdated)
  }, [router, fetchWorkspaces])

  // Load the boards page ahead of time, so opening a workspace starts at once
  useEffect(() => {
    router.prefetch('/')
  }, [router])

  const handleOpenWorkspace = async (ws: Workspace) => {
    setOpeningId(ws.id)
    setSwitchingWorkspaceName(ws.name)
    try {
      try {
        localStorage.setItem('milanote_active_workspace', ws.id)
      } catch {}
      router.push('/')
    } catch (err) {
      console.error('Failed to open workspace', err)
      setOpeningId(null)
      setSwitchingWorkspaceName(null)
    }
  }

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = newWorkspaceName.trim()
    if (!name) return

    setCreating(true)
    setCreateError(null)

    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create workspace')

      setNewWorkspaceName('')
      setShowCreateModal(false)
      await fetchWorkspaces()

      // Automatically open the newly created workspace
      if (data.workspace?.id) {
        await handleOpenWorkspace(data.workspace)
      }
    } catch (err: any) {
      setCreateError(err.message || 'Failed to create workspace')
    } finally {
      setCreating(false)
    }
  }

  const handleRenameWorkspace = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!renamingWs || !renameValue.trim()) return

    setRenaming(true)
    setDialogError(null)
    try {
      const res = await fetch(`/api/workspaces/${encodeURIComponent(renamingWs.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: renameValue.trim() }),
      })
      if (res.ok) {
        setRenamingWs(null)
        await fetchWorkspaces()
      } else {
        const d = (await res.json().catch(() => ({}))) as { error?: string }
        setDialogError(d.error ?? 'Could not rename. Try again.')
      }
    } catch {
      setDialogError('No connection. Try again.')
    } finally {
      setRenaming(false)
    }
  }

  const handleDeleteWorkspace = async () => {
    if (!deletingWs) return
    setDeleting(true)
    setDialogError(null)
    try {
      const res = await fetch(`/api/workspaces/${encodeURIComponent(deletingWs.id)}`, { method: 'DELETE' })
      if (res.ok) {
        setDeletingWs(null)
        await fetchWorkspaces()
      } else {
        const d = (await res.json().catch(() => ({}))) as { error?: string }
        setDialogError(d.error ?? 'Could not delete. Try again.')
      }
    } catch {
      setDialogError('No connection. Try again.')
    } finally {
      setDeleting(false)
    }
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    if (supabase) {
      syncService.endSession()
      await supabase.auth.signOut()
      router.replace('/login')
    }
  }

  const filteredWorkspaces = workspaces.filter((w) =>
    w.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  )
  const isAdminOnly = (w: Workspace) => !w.my_role && w.owner_id !== user?.id
  const myWorkspaces = workspaces.filter((w) => !isAdminOnly(w))
  const adminWorkspaces = workspaces.filter(isAdminOnly)
  const myFiltered = filteredWorkspaces.filter((w) => !isAdminOnly(w))
  const adminFiltered = filteredWorkspaces.filter(isAdminOnly)

  const sortWorkspaces = (list: Workspace[]) =>
    [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      if (sortBy === 'created') return b.created_at.localeCompare(a.created_at)
      return (b.last_activity ?? b.created_at).localeCompare(a.last_activity ?? a.created_at)
    })

  const roleOf = (w: Workspace): RoleInfo => {
    if (user && w.owner_id === user.id) return { label: 'Owner', tone: 'owner' }
    if (!w.my_role) return { label: 'Admin access', tone: 'admin' }
    if (w.my_role === 'viewer') return { label: 'Can view', tone: 'view' }
    if (w.my_role === 'admin') return { label: 'Admin', tone: 'edit' }
    return { label: 'Can edit', tone: 'edit' }
  }

  const openCreate = () => {
    setNewWorkspaceName('')
    setCreateError(null)
    setShowCreateModal(true)
  }

  const cardMenu = (w: Workspace): MenuAction[] => {
    const isOwner = !!user && w.owner_id === user.id
    const actions: MenuAction[] = [
      { label: 'Open', icon: <ArrowRight className="w-3.5 h-3.5" />, onSelect: () => handleOpenWorkspace(w) },
      { label: isOwner ? 'Manage members' : 'View members', icon: <Users className="w-3.5 h-3.5" />, onSelect: () => setMembersWs(w) },
    ]
    if (isOwner) {
      actions.push(
        { label: 'Rename', icon: <Edit2 className="w-3.5 h-3.5" />, onSelect: () => { setDialogError(null); setRenamingWs(w); setRenameValue(w.name) } },
        { label: 'Delete', icon: <Trash2 className="w-3.5 h-3.5" />, onSelect: () => { setDialogError(null); setDeletingWs(w) }, danger: true }
      )
    }
    return actions
  }

  return (
    // The body never scrolls (the board canvas needs that), so this page scrolls itself
    // and its sections keep their size instead of shrinking to fit a long list
    <div className="h-screen overflow-y-auto overscroll-contain touch-auto bg-[#f4f0ea] text-[#151210] flex flex-col font-sans select-none [&>*]:shrink-0">
      {switchingWorkspaceName && (
        <BoardLoadingSkeleton workspaceName={switchingWorkspaceName} />
      )}
      {/* Top Navigation Bar */}
      <header className="h-14 bg-[#faf7f2]/95 backdrop-blur-md border-b border-[#e0dad0] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
            <Image
              src="/fav-icon.png"
              alt="SM Whiteboard"
              width={30}
              height={30}
              className="rounded-lg object-contain shadow-2xs"
              priority
            />
            <span className="font-bold text-[15px] text-milanote-dark tracking-tight">SM Whiteboard</span>
          </Link>
          <span className="hidden sm:inline text-gray-300 text-lg font-light" aria-hidden>/</span>
          <span className="hidden sm:inline text-[13px] font-medium text-gray-600">Workspaces</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Admin Controls: Database Storage & Active Users */}
          {isAdmin && (
            <div className="flex items-center gap-2 mr-1">
              <button
                type="button"
                onClick={() => setIsActiveUsersModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 transition-colors cursor-pointer shadow-2xs"
                title="View who is active"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <Users className="w-3.5 h-3.5 text-gray-500" />
                <span>{activeUsersData?.totalOnline ?? 1} Online</span>
              </button>

              <button
                type="button"
                onClick={() => setIsStorageModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shadow-2xs ${
                  storageData?.storage?.isExceeded
                    ? 'bg-red-50 border-red-300 text-red-700 hover:bg-red-100 animate-pulse'
                    : storageData?.storage?.isNearLimit
                    ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
                title="View Supabase database storage"
              >
                <Database className="w-3.5 h-3.5 text-gray-500" />
                <span>DB Storage</span>
                {storageData?.storage && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                      storageData.storage.isExceeded
                        ? 'bg-red-200 text-red-900'
                        : storageData.storage.isNearLimit
                        ? 'bg-amber-200 text-amber-900'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {storageData.storage.usedPercent}%
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Notifications Trigger */}
          <div className="relative" ref={notificationsRef}>
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="relative flex items-center justify-center w-8 h-8 rounded-lg text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-4 h-4 text-gray-700" />
              {notifications.unread > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-[#f4511e] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none ring-2 ring-white shadow-xs"
                  aria-label={`${notifications.unread} unread notifications`}
                >
                  {notifications.unread > 99 ? '99+' : notifications.unread}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 top-10 w-80 bg-white rounded-xl shadow-dropdown border border-gray-200 p-3 z-50 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-gray-100">
                  <span className="font-semibold text-milanote-dark">Notifications</span>
                  {notifications.unread > 0 && (
                    <button
                      type="button"
                      onClick={() => void notifications.markAllRead()}
                      className="text-[11px] text-[#f4511e] hover:underline cursor-pointer font-medium"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>
                {notifications.items.length === 0 ? (
                  <div className="text-gray-400 py-4 text-center">
                    {user ? 'You are all caught up! No unread notifications.' : 'Sign in to get notified.'}
                  </div>
                ) : (
                  <ul className="max-h-80 overflow-y-auto -mx-1 space-y-1">
                    {notifications.items.map((n) => (
                      <li key={n.id}>
                        <NotificationItem
                          n={n}
                          variant="hub"
                          markRead={notifications.markRead}
                          refresh={notifications.refresh}
                          close={() => setIsNotificationsOpen(false)}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {user && (
            <div className="relative">
              {(() => {
                const displayName = user?.name || 'User'
                const initial = displayName ? displayName.charAt(0).toUpperCase() : 'U'
                return (
                  <button
                    type="button"
                    onClick={() => setIsProfileOpen((v) => !v)}
                    style={profileAvatar ? undefined : { background: userBadgeBackground(user?.id) }}
                    className="flex items-center justify-center w-8 h-8 rounded-full text-white font-semibold text-xs border border-white shadow-xs ring-1 ring-gray-200 hover:ring-milanote-blue transition-all cursor-pointer overflow-hidden"
                    title={`${displayName} (${user?.email ?? ''})`}
                  >
                    {profileAvatar ? (
                      <img
                        src={profileAvatar}
                        alt={displayName}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      initial
                    )}
                  </button>
                )
              })()}

              <UserMenu
                isOpen={isProfileOpen}
                onClose={() => setIsProfileOpen(false)}
                onOpenSettings={() => setIsSettingsOpen(true)}
              />
            </div>
          )}
        </div>
      </header>

      {/* Main Workspace Directory Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Admin Storage Limit Alert Banner (if storage limit is exceeded or near limit) */}
        {isAdmin && storageData?.storage && (storageData.storage.isExceeded || storageData.storage.isNearLimit) && (
          <div
            className={`mb-6 p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in duration-200 ${
              storageData.storage.isExceeded
                ? 'bg-red-50 border-red-300 text-red-900'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  storageData.storage.isExceeded ? 'text-red-600' : 'text-amber-600'
                }`}
              />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  {storageData.storage.isExceeded
                    ? '⚠️ Storage Limit Exceeded'
                    : '⚠️ Storage Approaching Limit'}
                </h3>
                <p className="text-xs mt-0.5 opacity-90">
                  Supabase database & asset storage is at{' '}
                  <strong>{storageData.storage.usedPercent}%</strong> (
                  {(storageData.storage.totalBytes / (1024 * 1024)).toFixed(1)} MB used of{' '}
                  {(storageData.storage.limitBytes / (1024 * 1024)).toFixed(0)} MB limit).
                  {storageData.storage.isExceeded
                    ? ' Further uploads may fail until files are deleted.'
                    : ' Consider cleaning up unused media files.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsStorageModalOpen(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors shadow-2xs ${
                storageData.storage.isExceeded
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-amber-600 hover:bg-amber-700 text-white'
              }`}
            >
              View Storage Details
            </button>
          </div>
        )}

        {/* Greeting & primary action */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[13px] font-medium text-[#6e6863]">{greeting()}{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</p>
            <h1 className="text-[26px] sm:text-[28px] font-bold text-[#151210] tracking-tight mt-0.5">Workspaces</h1>
            <p className="text-sm text-[#6e6863] mt-1">
              {loading
                ? 'Loading…'
                : `${workspaces.length} ${workspaces.length === 1 ? 'workspace' : 'workspaces'}${
                    adminWorkspaces.length > 0 ? ` · ${myWorkspaces.length} yours, ${adminWorkspaces.length} with admin access` : ''
                  }`}
            </p>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 bg-[#e8400a] hover:bg-[#c93708] text-white text-[13px] font-semibold rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New workspace</span>
          </button>
        </div>

        {/* Toolbar: search, sort, view */}
        {workspaces.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-[#8a8480] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search workspaces"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-3 text-[13px] bg-white border border-[#e0dad0] rounded-lg outline-none focus:border-[#e8400a] focus:ring-2 focus:ring-[#e8400a]/15 transition-all placeholder:text-[#8a8480]"
              />
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <label className="relative">
                <span className="sr-only">Sort workspaces</span>
                <select
                  value={sortBy}
                  onChange={(e) => changeSort(e.target.value as SortBy)}
                  className="h-9 pl-3 pr-8 text-[13px] font-medium text-[#151210] bg-white border border-[#e0dad0] rounded-lg outline-none focus:border-[#e8400a] appearance-none cursor-pointer hover:bg-[#faf7f2]"
                >
                  <option value="activity">Recently active</option>
                  <option value="name">Name A–Z</option>
                  <option value="created">Newest first</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#6e6863] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </label>
              <div className="flex items-center h-9 p-0.5 bg-white border border-[#e0dad0] rounded-lg" role="group" aria-label="Layout">
                {(['grid', 'list'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => changeView(v)}
                    aria-pressed={view === v}
                    title={v === 'grid' ? 'Grid view' : 'List view'}
                    className={`h-full px-2 rounded-md transition-colors cursor-pointer ${
                      view === v ? 'bg-[#ede8df] text-[#151210]' : 'text-[#8a8480] hover:text-[#151210]'
                    }`}
                  >
                    {v === 'grid' ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-[164px] rounded-xl border border-gray-200 bg-white p-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gray-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-2/3 rounded bg-gray-100" />
                    <div className="h-3 w-1/3 rounded bg-gray-100" />
                  </div>
                </div>
                <div className="mt-8 h-3 w-1/2 rounded bg-gray-100" />
                <div className="mt-3 h-3 w-1/3 rounded bg-gray-100" />
              </div>
            ))}
          </div>
        ) : workspaces.length === 0 ? (
          <div className="py-16 px-6 bg-white rounded-xl border border-gray-200 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-xl bg-gray-100 text-gray-500 flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 mb-1">Create your first workspace</h3>
            <p className="text-sm text-gray-500 mb-6 leading-relaxed">
              A workspace holds your boards, notes and files, and the people you work with.
            </p>
            <button
              type="button"
              onClick={() => {
                setNewWorkspaceName(user ? `${user.name}'s Workspace` : 'My Workspace')
                setCreateError(null)
                setShowCreateModal(true)
              }}
              className="inline-flex items-center gap-1.5 h-9 px-4 bg-gray-900 hover:bg-gray-800 text-white text-[13px] font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create workspace</span>
            </button>
          </div>
        ) : filteredWorkspaces.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-gray-600">No workspaces match “{searchQuery}”.</p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-2 text-[13px] font-semibold text-gray-900 underline underline-offset-2 cursor-pointer"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {[
              { key: 'mine', title: 'Your workspaces', hint: null as string | null, list: sortWorkspaces(myFiltered) },
              {
                key: 'admin',
                title: 'Admin access',
                hint: 'Workspaces of other users. You can edit them as super admin.',
                list: sortWorkspaces(adminFiltered),
              },
            ]
              .filter((section) => section.list.length > 0)
              .map((section) => (
                <section key={section.key} aria-labelledby={`ws-section-${section.key}`}>
                  {adminWorkspaces.length > 0 && (
                    <div className="flex items-baseline gap-2 mb-3">
                      <h2 id={`ws-section-${section.key}`} className="text-[13px] font-semibold text-gray-900">
                        {section.title}
                      </h2>
                      <span className="text-[13px] text-gray-400">{section.list.length}</span>
                      {section.hint && <span className="hidden md:inline text-xs text-gray-400 ml-1">· {section.hint}</span>}
                    </div>
                  )}

                  {view === 'grid' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {section.list.map((ws) => (
                        <WorkspaceCard
                          key={ws.id}
                          ws={ws}
                          role={roleOf(ws)}
                          isCurrent={activeWorkspaceId === ws.id}
                          isOpening={openingId === ws.id}
                          onOpen={() => handleOpenWorkspace(ws)}
                          menu={cardMenu(ws)}
                        />
                      ))}
                      {section.key === 'mine' && !searchQuery && (
                        <button
                          type="button"
                          onClick={openCreate}
                          className="hidden sm:flex min-h-[164px] rounded-xl border border-dashed border-gray-300 hover:border-gray-400 hover:bg-white transition-colors flex-col items-center justify-center gap-2 text-gray-500 hover:text-gray-900 cursor-pointer"
                        >
                          <Plus className="w-5 h-5" />
                          <span className="text-[13px] font-semibold">New workspace</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
                      <div className="hidden md:grid grid-cols-[minmax(0,1fr)_120px_80px_160px_110px_36px] gap-4 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                        <span>Name</span>
                        <span>{section.key === 'admin' ? 'Owner' : 'Role'}</span>
                        <span>Boards</span>
                        <span>Members</span>
                        <span>Last active</span>
                        <span />
                      </div>
                      {section.list.map((ws) => (
                        <WorkspaceRow
                          key={ws.id}
                          ws={ws}
                          role={roleOf(ws)}
                          isCurrent={activeWorkspaceId === ws.id}
                          isOpening={openingId === ws.id}
                          onOpen={() => handleOpenWorkspace(ws)}
                          menu={cardMenu(ws)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              ))}
          </div>
        )}
        <SharedWithMeSection userId={user?.id} />
      </main>

      {/* Modal: Create Workspace */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 animate-in fade-in duration-100"
          onClick={() => !creating && setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-200 p-6 animate-in zoom-in-95 duration-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center mb-3">
              <Building2 className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">Create Workspace</h2>
            <p className="text-xs text-gray-500 mb-4 leading-relaxed">
              Give your new workspace a name. You can invite team members and create boards inside it.
            </p>

            {createError && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="flex-1">{createError}</span>
                <DismissButton onClick={() => setCreateError(null)} className="text-red-500 hover:bg-red-100 hover:text-red-700" />
              </div>
            )}

            <form onSubmit={handleCreateWorkspace}>
              <input
                type="text"
                autoFocus
                placeholder="e.g. Design Team, Marketing Hub"
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-gray-300 rounded-xl outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 mb-4"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setShowCreateModal(false)}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newWorkspaceName.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#f4511e] hover:bg-[#e0431f] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Create & Open</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Rename Workspace */}
      {renamingWs && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 animate-in fade-in duration-100"
          onClick={() => !renaming && setRenamingWs(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-200 p-6 animate-in zoom-in-95 duration-100"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-bold text-gray-900 mb-4">Rename workspace</h2>

            <form onSubmit={handleRenameWorkspace}>
              <input
                type="text"
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-gray-300 rounded-xl outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 mb-4"
              />
              {dialogError && <p className="-mt-2 mb-3 text-xs text-red-600">{dialogError}</p>}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={renaming}
                  onClick={() => setRenamingWs(null)}
                  className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={renaming || !renameValue.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {renaming && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Delete Workspace Confirmation */}
      {deletingWs && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4 animate-in fade-in duration-100"
          onClick={() => !deleting && setDeletingWs(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-200 p-6 animate-in zoom-in-95 duration-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center mb-3">
              <Trash2 className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-gray-900 mb-1">Delete workspace?</h2>
            <p className="text-xs text-gray-500 mb-4 leading-relaxed">
              Delete <span className="font-semibold text-gray-900">{deletingWs.name}</span>? This can&apos;t be undone.
            </p>
            {dialogError && <p className="-mt-2 mb-3 text-xs text-red-600">{dialogError}</p>}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeletingWs(null)}
                className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteWorkspace}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {membersWs && (
        <WorkspaceMembersModal
          workspaceId={membersWs.id}
          workspaceName={membersWs.name}
          onClose={() => setMembersWs(null)}
          onMembersChanged={() => void fetchWorkspaces()}
        />
      )}

      {/* Settings Modal (Milanote full preferences & account settings) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Admin Database Storage & Active Users Modals */}
      {isAdmin && (
        <>
          <DatabaseStorageModal
            isOpen={isStorageModalOpen}
            onClose={() => setIsStorageModalOpen(false)}
          />
          <ActiveUsersModal
            isOpen={isActiveUsersModalOpen}
            onClose={() => setIsActiveUsersModalOpen(false)}
          />
        </>
      )}
    </div>
  )
}

type SortBy = 'activity' | 'name' | 'created'
type ViewMode = 'grid' | 'list'
type RoleInfo = { label: string; tone: 'owner' | 'edit' | 'view' | 'admin' }

interface MenuAction {
  label: string
  icon: React.ReactNode
  onSelect: () => void
  danger?: boolean
}

const TILE_COLORS = [
  'from-indigo-500 to-violet-500',
  'from-sky-500 to-blue-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-fuchsia-500 to-purple-600',
  'from-cyan-500 to-sky-600',
  'from-lime-500 to-emerald-600',
]

function tileColor(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return TILE_COLORS[h % TILE_COLORS.length]
}

function initials(name: string) {
  let words = name.replace(/'s\b/gi, '').split(/[\s._-]+/).filter((w) => /[a-z0-9]/i.test(w))
  if (words.length > 1) words = words.filter((w) => !/^workspace$/i.test(w))
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? 'W').slice(0, 2)
  return letters.toUpperCase()
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function relativeTime(iso: string | null | undefined) {
  if (!iso) return 'never'
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.round(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.round(hr / 24)
  if (day < 30) return `${day}d ago`
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

const ROLE_STYLES: Record<RoleInfo['tone'], string> = {
  owner: 'text-gray-700 bg-gray-100',
  edit: 'text-emerald-700 bg-emerald-50',
  view: 'text-sky-700 bg-sky-50',
  admin: 'text-amber-700 bg-amber-50',
}

function RoleBadge({ role }: { role: RoleInfo }) {
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium whitespace-nowrap ${ROLE_STYLES[role.tone]}`}>
      {role.tone === 'admin' && <Shield className="w-3 h-3" />}
      {role.tone === 'view' && <Eye className="w-3 h-3" />}
      {role.label}
    </span>
  )
}

function WorkspaceTile({ ws, size = 'md' }: { ws: Workspace; size?: 'md' | 'sm' }) {
  return (
    <div
      className={`${size === 'md' ? 'w-10 h-10 text-sm rounded-lg' : 'w-8 h-8 text-xs rounded-md'} bg-gradient-to-br ${tileColor(
        ws.id
      )} text-white font-semibold flex items-center justify-center shrink-0 shadow-2xs`}
      aria-hidden
    >
      {initials(ws.name)}
    </div>
  )
}

function MemberStack({ ws }: { ws: Workspace }) {
  const members = ws.members ?? []
  const count = ws.member_count ?? 0
  if (count === 0) return <span className="text-gray-400">No members</span>
  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      <span className="flex -space-x-1.5 shrink-0">
        {members.slice(0, 3).map((m, i) =>
          m.avatar_url ? (
            <img key={i} src={m.avatar_url} alt="" title={m.name} className="w-5 h-5 rounded-full ring-2 ring-white object-cover bg-gray-100" />
          ) : (
            <span
              key={i}
              title={m.name}
              style={{ background: userBadgeBackground(m.id) }}
              className="w-5 h-5 rounded-full ring-2 ring-white text-white text-[9px] font-semibold flex items-center justify-center"
            >
              {m.name.charAt(0).toUpperCase()}
            </span>
          )
        )}
      </span>
      <span className="truncate">
        {count} {count === 1 ? 'member' : 'members'}
      </span>
    </span>
  )
}

function CardMenu({ actions }: { actions: MenuAction[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('touchstart', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('touchstart', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="More actions"
        className={`w-7 h-7 flex items-center justify-center rounded-md transition-all cursor-pointer ${
          open
            ? 'bg-gray-100 text-gray-900'
            : 'text-gray-400 hover:text-gray-900 hover:bg-gray-100 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
        }`}
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-8 z-20 w-44 bg-white border border-gray-200 rounded-lg shadow-lg py-1 animate-in fade-in zoom-in-95 duration-100">
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                a.onSelect()
              }}
              className={`w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-left cursor-pointer transition-colors ${
                a.danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              {a.icon}
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

interface ItemProps {
  ws: Workspace
  role: RoleInfo
  isCurrent: boolean
  isOpening: boolean
  onOpen: () => void
  menu: MenuAction[]
}

function openOnKey(e: React.KeyboardEvent, onOpen: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    onOpen()
  }
}

function WorkspaceCard({ ws, role, isCurrent, isOpening, onOpen, menu }: ItemProps) {
  const boards = ws.board_count ?? 0
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => openOnKey(e, onOpen)}
      aria-label={`Open ${ws.name}`}
      className={`group relative flex flex-col min-h-[164px] rounded-xl border bg-white p-4 text-left cursor-pointer transition-all outline-none focus-visible:ring-2 focus-visible:ring-gray-900/20 hover:-translate-y-px hover:shadow-[0_6px_20px_-6px_rgba(15,23,42,0.15)] ${
        isCurrent ? 'border-gray-400' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-start gap-3">
        <WorkspaceTile ws={ws} />
        <div className="min-w-0 flex-1 pt-0.5">
          <h3 className="text-[15px] font-semibold text-gray-900 truncate leading-tight" title={ws.name}>
            {ws.name}
          </h3>
          <div className="mt-1.5 flex items-center gap-2 flex-wrap min-w-0">
            {role.tone === 'admin' ? (
              <span className="text-xs text-gray-500 truncate">
                {ws.owner_name ? <>Owned by <span className="font-medium text-gray-700">{ws.owner_name}</span></> : 'View only'}
              </span>
            ) : (
              <RoleBadge role={role} />
            )}
            {isCurrent && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Last opened
              </span>
            )}
          </div>
        </div>
        {menu.length > 0 && <CardMenu actions={menu} />}
      </div>

      <div className="mt-auto pt-5 space-y-2 text-[12.5px] text-gray-500">
        <div className="flex items-center gap-4 min-w-0">
          <span className="inline-flex items-center gap-1.5 shrink-0">
            <LayoutGrid className="w-3.5 h-3.5 text-gray-400" />
            {boards} {boards === 1 ? 'board' : 'boards'}
          </span>
          <MemberStack ws={ws} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-gray-400">
            <Clock className="w-3.5 h-3.5" />
            {ws.last_activity ? `Active ${relativeTime(ws.last_activity)}` : `Created ${relativeTime(ws.created_at)}`}
          </span>
          <span
            className={`inline-flex items-center gap-1 font-semibold text-gray-900 transition-opacity ${
              isOpening ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
            }`}
          >
            {isOpening ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Opening…
              </>
            ) : (
              <>
                Open <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}

function WorkspaceRow({ ws, role, isCurrent, isOpening, onOpen, menu }: ItemProps) {
  const boards = ws.board_count ?? 0
  const lastActive = relativeTime(ws.last_activity ?? ws.created_at)
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => openOnKey(e, onOpen)}
      aria-label={`Open ${ws.name}`}
      className="group grid grid-cols-[minmax(0,1fr)_36px] md:grid-cols-[minmax(0,1fr)_120px_80px_160px_110px_36px] gap-4 items-center px-4 py-3 text-[13px] text-gray-600 cursor-pointer hover:bg-gray-50 last:rounded-b-xl outline-none focus-visible:bg-gray-50"
    >
      <div className="flex items-center gap-3 min-w-0">
        <WorkspaceTile ws={ws} size="sm" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-900 truncate">{ws.name}</span>
            {isOpening && <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-400 shrink-0" />}
            {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Last opened" />}
          </div>
          <div className="md:hidden text-xs text-gray-400 mt-0.5 truncate">
            {role.label} · {boards} {boards === 1 ? 'board' : 'boards'} · {lastActive}
          </div>
        </div>
      </div>
      <span className="hidden md:block min-w-0 truncate">
        {role.tone === 'admin' ? <span className="text-gray-700">{ws.owner_name ?? '—'}</span> : <RoleBadge role={role} />}
      </span>
      <span className="hidden md:block">{boards}</span>
      <span className="hidden md:block min-w-0"><MemberStack ws={ws} /></span>
      <span className="hidden md:block text-gray-400">{lastActive}</span>
      <span className="flex justify-end">{menu.length > 0 && <CardMenu actions={menu} />}</span>
    </div>
  )
}
