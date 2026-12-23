'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Bell, Building2 } from 'lucide-react'
import { useNotifications } from '@/components/header/NotificationsList'
import { NotificationItem } from '@/components/header/NotificationItem'
import { userBadgeBackground } from '@/lib/userColor'

/*
 * A signed-in person opening someone's share link sees it inside their own
 * app: their workspace name (back to it), their notifications and their badge.
 */

const RECENT_KEY = (userId: string) => `sm-shared-with-me:${userId}`

export interface RecentShared {
  url: string
  boardId: string
  title: string
  ownerName: string
  role: 'viewer' | 'editor'
  openedAt: number
}

/** Boards this person opened from a share link, newest first (kept in this browser) */
export function readRecentShared(userId: string): RecentShared[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY(userId)) || '[]') as RecentShared[]
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function rememberRecentShared(userId: string, item: RecentShared) {
  try {
    const rest = readRecentShared(userId).filter((r) => r.url !== item.url && r.boardId !== item.boardId)
    localStorage.setItem(RECENT_KEY(userId), JSON.stringify([item, ...rest].slice(0, 30)))
  } catch {
    // storage unavailable: the board is still listed when it was an invitation
  }
}

/** "‹their workspace›" crumb that leads back to it */
export function VisitorWorkspaceCrumb() {
  const [name, setName] = useState<string | null>(null)
  useEffect(() => {
    let wanted: string | null = null
    try {
      wanted = localStorage.getItem('milanote_active_workspace')
    } catch {}
    fetch('/api/workspaces', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { workspaces?: { id: string; name: string }[] } | null) => {
        const list = d?.workspaces ?? []
        setName((list.find((w) => w.id === wanted) ?? list[0])?.name ?? 'Your workspace')
      })
      .catch(() => setName('Your workspace'))
  }, [])
  return (
    <a
      href="/"
      title="Back to your workspace"
      className="hidden sm:inline-flex items-center gap-1.5 max-w-[180px] px-2 py-1 rounded-md text-[13px] font-medium text-milanote-dark hover:bg-gray-100"
    >
      <Building2 className="w-3.5 h-3.5 text-gray-500 shrink-0" />
      <span className="truncate">{name ?? '…'}</span>
    </a>
  )
}

/** Notifications bell and profile badge, as in the rest of the app */
export function VisitorHeaderActions({ userId, name }: { userId: string; name: string }) {
  const notifications = useNotifications(true)
  const [open, setOpen] = useState(false)
  const [avatar, setAvatar] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/user/account')
      .then((r) => r.json())
      .then((d) => setAvatar(d?.authenticated ? d.user?.avatarUrl ?? null : null))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <>
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title="Notifications"
          className="relative flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 cursor-pointer"
        >
          <Bell className="w-4 h-4 text-gray-700" />
          {notifications.unread > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-[#f4511e] text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
              {notifications.unread > 99 ? '99+' : notifications.unread}
            </span>
          )}
        </button>
        {open && (
          <div className="absolute right-0 top-10 w-80 bg-white rounded-xl shadow-dropdown border border-gray-200 p-3 z-50 text-xs">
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
              <div className="text-gray-400 py-4 text-center">You are all caught up.</div>
            ) : (
              <ul className="max-h-80 overflow-y-auto -mx-1 space-y-1">
                {notifications.items.map((n) => (
                  <li key={n.id}>
                    <NotificationItem
                      n={n}
                      variant="hub"
                      markRead={notifications.markRead}
                      refresh={notifications.refresh}
                      close={() => setOpen(false)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <a
        href="/workspaces"
        title={`${name} · Your workspaces`}
        style={avatar ? undefined : { background: userBadgeBackground(userId) }}
        className="flex items-center justify-center w-8 h-8 rounded-full text-white font-semibold text-xs ring-1 ring-gray-200 overflow-hidden shrink-0"
      >
        {avatar ? <img src={avatar} alt={name} className="w-full h-full object-cover" /> : (name || '?').charAt(0).toUpperCase()}
      </a>
    </>
  )
}
