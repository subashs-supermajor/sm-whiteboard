'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePreferences } from '@/lib/preferences'

export interface AppNotification {
  id: string
  kind:
    | 'board_edited'
    | 'board_invite'
    | 'board_comment'
    | 'workspace_invite'
    | 'workspace_invite_accepted'
    | 'workspace_invite_declined'
  board_id: string | null
  workspace_id?: string | null
  invite_id?: string | null
  title: string
  body: string
  created_at: string
  read_at: string | null
}

/** Fallback check; new notifications normally arrive at once through the live subscription */
const POLL_MS = 15_000

const OLD_COLUMNS_KEY = 'notifications-old-columns'
function readOldColumnsFlag(): boolean {
  try {
    return typeof window !== 'undefined' && sessionStorage.getItem(OLD_COLUMNS_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * The signed-in person's notifications (someone edited or commented on a
 * board they shared). Checks every minute; new ones also show as desktop
 * notifications when switched on in Settings → Emails & notifications.
 */
export function useNotifications(signedIn: boolean) {
  const [items, setItems] = useState<AppNotification[]>([])
  const [available, setAvailable] = useState(true)
  // The notifications table is missing until the share update SQL is run: stop asking
  const missingRef = useRef(false)
  // Set once the workspace-invite columns turn out to be missing (SQL not run yet);
  // remembered for this browser session so each page does not ask again
  const oldColumnsRef = useRef(readOldColumnsFlag())

  const refresh = useCallback(async () => {
    const supabase = createClient()
    if (!supabase || !signedIn || missingRef.current) return
    const query = (columns: string) =>
      supabase.from('user_notifications').select(columns).order('created_at', { ascending: false }).limit(30)
    const OLD_COLUMNS = 'id, kind, board_id, title, body, created_at, read_at'
    let { data, error } = await query(
      oldColumnsRef.current ? OLD_COLUMNS : 'id, kind, board_id, workspace_id, invite_id, title, body, created_at, read_at'
    )
    // Before the workspace-invite SQL is run those two columns do not exist yet
    if (error && !oldColumnsRef.current && /workspace_id|invite_id|column/i.test(error.message)) {
      oldColumnsRef.current = true
      try {
        sessionStorage.setItem(OLD_COLUMNS_KEY, '1')
      } catch {
        // storage blocked: ask again next page
      }
      ;({ data, error } = await query(OLD_COLUMNS))
    }
    if (error) {
      if (/user_notifications|schema cache|does not exist/i.test(error.message) || (error as { code?: string }).code === 'PGRST205') {
        missingRef.current = true
      }
      setAvailable(false)
      return
    }
    setAvailable(true)
    setItems((prev) => {
      const known = new Set(prev.map((n) => n.id))
      const fresh = (data as unknown as AppNotification[]).filter((n) => !n.read_at && !known.has(n.id))
      if (prev.length > 0) showDesktop(fresh)
      return data as unknown as AppNotification[]
    })
  }, [signedIn])

  useEffect(() => {
    if (!signedIn) {
      setItems([])
      return
    }
    void refresh()
    const id = setInterval(() => void refresh(), POLL_MS)

    // Coming back to the tab: catch up straight away
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)

    // Live: the database tells this tab the moment a notification for this person
    // is added or changed (needs supabase/realtime_notifications_2026-12-04.sql)
    const supabase = createClient()
    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null
    let cancelled = false
    let soon: ReturnType<typeof setTimeout> | null = null
    const refreshSoon = () => {
      if (soon) return
      soon = setTimeout(() => {
        soon = null
        void refresh()
      }, 200)
    }
    void supabase?.auth.getUser().then(({ data }: { data: { user: { id: string } | null } }) => {
      const userId = data.user?.id
      if (!userId || cancelled || !supabase) return
      // Unique name: several bells can be on one page, and Supabase reuses channels by name
      channel = supabase
        .channel(`notifications-${userId}-${Math.random().toString(36).slice(2, 8)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'user_notifications', filter: `user_id=eq.${userId}` }, refreshSoon)
        .subscribe()
    })

    return () => {
      cancelled = true
      clearInterval(id)
      if (soon) clearTimeout(soon)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      if (channel && supabase) void supabase.removeChannel(channel)
    }
  }, [signedIn, refresh])

  const markAllRead = useCallback(async () => {
    const unread = items.filter((n) => !n.read_at).map((n) => n.id)
    if (unread.length === 0) return
    const now = new Date().toISOString()
    setItems((prev) => prev.map((n) => (n.read_at ? n : { ...n, read_at: now })))
    await createClient()?.from('user_notifications').update({ read_at: now }).in('id', unread)
  }, [items])

  const markRead = useCallback(async (id: string) => {
    const now = new Date().toISOString()
    setItems((prev) => prev.map((n) => (n.id === id && !n.read_at ? { ...n, read_at: now } : n)))
    await createClient()?.from('user_notifications').update({ read_at: now }).eq('id', id).is('read_at', null)
  }, [])

  return { items, unread: items.filter((n) => !n.read_at).length, available, markAllRead, markRead, refresh }
}

function showDesktop(fresh: AppNotification[]) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  const n = usePreferences.getState().prefs.notifications
  for (const item of fresh) {
    const wanted = item.kind === 'board_comment' ? n.comments.desktop : item.kind === 'board_invite' || item.kind.startsWith('workspace_invite') ? n.invites.desktop : true
    if (wanted) {
      try {
        new Notification(item.title, { body: item.body })
      } catch {
        // some browsers only allow notifications from a service worker
      }
    }
  }
}
