'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { useCanvasStore } from '@/store/canvasStore'
import { userColor } from '@/lib/userColor'

/**
 * Who else has this board open, live: a row of avatars at the top right,
 * and each person's cursor with their name while they move it. Works the
 * same in the workspace and on share links, since both join the board's
 * Supabase Realtime channel.
 *
 *  - Presence says who is here. It is sent once when joining: Supabase
 *    closes channels that update presence many times a second.
 *  - Cursor positions go as broadcast messages, a few per second.
 */

interface Person {
  /** One per browser tab */
  tab: string
  userId: string
  name: string
  avatarUrl: string | null
  color: string
}

interface Pointer {
  x: number
  y: number
  at: number
}

// This tab's own id, so a second tab of the same person still counts
const TAB_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)

/**
 * Channels still closing, by board. Supabase hands back an existing channel
 * with the same name, so a new one must wait until the old one is gone, or
 * it would be the closing one and stay silent.
 */
const closing = new Map<string, Promise<unknown>>()

/** Pointer messages at most this often (ms) */
const POINTER_EVERY_MS = 120
/** A pointer that has not moved for this long is hidden (the avatar stays) */
const CURSOR_IDLE_MS = 20000

export function CollaboratorCursors({ containerRef }: { containerRef: React.RefObject<HTMLDivElement | null> }) {
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const panX = useCanvasStore((s) => s.panX)
  const panY = useCanvasStore((s) => s.panY)
  const zoom = useCanvasStore((s) => s.zoom)
  const userId = useCanvasStore((s) => s.currentUser.id)
  const userName = useCanvasStore((s) => s.currentUser.name)
  const userAvatar = useCanvasStore((s) => s.currentUser.avatarUrl)

  const [people, setPeople] = useState<Record<string, Person>>({})
  const [pointers, setPointers] = useState<Record<string, Pointer>>({})
  const [now, setNow] = useState(() => Date.now())
  const myColor = useMemo(() => userColor(userId || TAB_ID), [userId])

  // Join the board's channel. Only the board or who you are rejoins it;
  // panning and zooming do not.
  useEffect(() => {
    if (!isSupabaseConfigured() || !activeBoardId) return
    const supabase = createClient()
    if (!supabase) return
    const topic = `presence-board-${activeBoardId}`
    const me: Person = {
      tab: TAB_ID,
      userId: userId || `guest-${TAB_ID.slice(0, 6)}`,
      name: userName || 'Guest',
      avatarUrl: userAvatar ?? null,
      color: myColor,
    }
    let cancelled = false
    let channel: ReturnType<typeof supabase.channel> | null = null
    let joined = false
    let retry: ReturnType<typeof setTimeout> | null = null

    const readPresence = () => {
      if (!channel) return
      const state = (channel.presenceState() ?? {}) as Record<string, Person[]>
      const next: Record<string, Person> = {}
      for (const key of Object.keys(state)) {
        if (key === TAB_ID) continue
        const p = state[key]?.[0]
        if (p && p.tab) next[key] = { ...p, color: userColor(p.userId) }
      }
      setPeople(next)
      // Forget pointers of people who left
      setPointers((prev) => {
        const kept: Record<string, Pointer> = {}
        for (const [tab, pt] of Object.entries(prev)) if (next[tab]) kept[tab] = pt
        return kept
      })
    }

    const join = async () => {
      await closing.get(topic)?.catch(() => {})
      if (cancelled) return
      const ch = supabase.channel(topic, { config: { presence: { key: TAB_ID }, broadcast: { self: false } } })
      channel = ch
      ch.on('presence', { event: 'sync' }, readPresence)
        .on('broadcast', { event: 'pointer' }, ({ payload }: { payload: { tab: string; x: number | null; y: number | null } }) => {
          if (!payload?.tab || payload.tab === TAB_ID) return
          setPointers((prev) => {
            const next = { ...prev }
            if (payload.x === null || payload.y === null) delete next[payload.tab]
            else next[payload.tab] = { x: payload.x, y: payload.y, at: Date.now() }
            return next
          })
        })
        .subscribe((status: string) => {
          if (status === 'SUBSCRIBED') {
            joined = true
            void ch.track(me).catch(() => {})
          } else if ((status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !cancelled && channel === ch) {
            // Dropped (network, server, sign-in refresh): join again shortly
            joined = false
            channel = null
            const done = supabase.removeChannel(ch).catch(() => {})
            closing.set(topic, done)
            if (retry) clearTimeout(retry)
            retry = setTimeout(() => void join(), 2000)
          }
        })
    }
    void join()

    // Pointer messages, a few per second
    let lastSent = 0
    let pending: ReturnType<typeof setTimeout> | null = null
    let latest: { x: number | null; y: number | null } = { x: null, y: null }
    const send = () => {
      lastSent = Date.now()
      pending = null
      if (joined && channel) {
        void channel.send({ type: 'broadcast', event: 'pointer', payload: { tab: TAB_ID, ...latest } }).catch(() => {})
      }
    }
    const queue = () => {
      const wait = POINTER_EVERY_MS - (Date.now() - lastSent)
      if (wait <= 0) send()
      else if (!pending) pending = setTimeout(send, wait)
    }
    const onMove = (e: PointerEvent) => {
      const el = containerRef.current
      if (!el) return
      const { panX: px, panY: py, zoom: z } = useCanvasStore.getState()
      const rect = el.getBoundingClientRect()
      latest = {
        x: Math.round((e.clientX - rect.left - px) / z),
        y: Math.round((e.clientY - rect.top - py) / z),
      }
      queue()
    }
    const onLeave = () => {
      latest = { x: null, y: null }
      queue()
    }

    const container = containerRef.current
    container?.addEventListener('pointermove', onMove, { passive: true })
    container?.addEventListener('pointerleave', onLeave)
    return () => {
      container?.removeEventListener('pointermove', onMove)
      container?.removeEventListener('pointerleave', onLeave)
      if (pending) clearTimeout(pending)
      if (retry) clearTimeout(retry)
      cancelled = true
      if (channel) {
        const ch = channel
        const done = ch
          .untrack()
          .catch(() => {})
          .then(() => supabase.removeChannel(ch))
          .finally(() => {
            if (closing.get(topic) === done) closing.delete(topic)
          })
        closing.set(topic, done)
      }
      setPeople({})
      setPointers({})
    }
  }, [activeBoardId, userId, userName, userAvatar, myColor, containerRef])

  // Re-check now and then so idle pointers fade away
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(id)
  }, [])

  const tabs = Object.values(people)
  if (tabs.length === 0) return null

  // One avatar per person, even with several tabs open
  const byUser = new Map<string, Person>()
  for (const p of tabs) if (!byUser.has(p.userId)) byUser.set(p.userId, p)

  return (
    <>
      {/* Who is here */}
      <div
        data-canvas-hud
        className="absolute top-3 right-4 z-[46] flex items-center gap-2 rounded-full bg-white/95 border border-milanote-border shadow-card pl-3 pr-1.5 py-1 select-none"
      >
        <span className="text-[11px] font-medium text-milanote-muted whitespace-nowrap">
          {byUser.size === 1 ? '1 other here' : `${byUser.size} others here`}
        </span>
        <div className="flex -space-x-1.5">
          {[...byUser.values()].slice(0, 6).map((p) => (
            <span
              key={p.userId}
              title={p.userId === userId ? `${p.name} (you, another tab)` : p.name}
              style={{ borderColor: p.color }}
              className="w-6 h-6 rounded-full border-2 bg-white overflow-hidden flex items-center justify-center text-[10px] font-bold text-white shrink-0"
            >
              {p.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <span style={{ backgroundColor: p.color }} className="w-full h-full flex items-center justify-center">
                  {(p.name || '?').charAt(0).toUpperCase()}
                </span>
              )}
            </span>
          ))}
          {byUser.size > 6 && (
            <span className="w-6 h-6 rounded-full border-2 border-white bg-gray-200 text-[10px] font-bold text-gray-600 flex items-center justify-center">
              +{byUser.size - 6}
            </span>
          )}
        </div>
      </div>

      {/* Their cursors */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-[45]">
        {tabs
          .filter((p) => pointers[p.tab] && now - pointers[p.tab].at < CURSOR_IDLE_MS)
          .map((p) => {
            const pt = pointers[p.tab]
            return (
              <div
                key={p.tab}
                style={{
                  transform: `translate(${pt.x * zoom + panX}px, ${pt.y * zoom + panY}px)`,
                  transition: 'transform 120ms linear',
                }}
                className="absolute left-0 top-0 will-change-transform"
              >
                <svg
                  className="w-4 h-4 drop-shadow-sm -translate-x-0.5 -translate-y-0.5"
                  viewBox="0 0 24 24"
                  fill={p.color}
                  stroke="white"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z" />
                </svg>
                <div
                  style={{ backgroundColor: p.color }}
                  className="mt-0.5 ml-3 px-2 py-0.5 rounded-full text-white text-[10px] font-semibold tracking-tight shadow-md whitespace-nowrap select-none"
                >
                  {p.userId === userId ? `${p.name} (other tab)` : p.name}
                </div>
              </div>
            )
          })}
      </div>
    </>
  )
}
