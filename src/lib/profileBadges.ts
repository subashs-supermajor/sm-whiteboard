/**
 * Current names and profile photos of comment authors (other people's
 * profiles are only readable through /api/profiles/badges). Ids requested
 * in the same moment go in one request; answers are kept for a few minutes.
 */

import { useEffect, useState } from 'react'
import { isSupabaseConfigured } from './supabase/config.ts'

export interface ProfileBadge {
  id: string
  name: string
  avatarUrl: string | null
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const FRESH_MS = 5 * 60 * 1000
const BATCH_DELAY_MS = 40

/** null = asked, but not available to this person */
const cache = new Map<string, { badge: ProfileBadge | null; at: number }>()
const listeners = new Set<() => void>()
let pending = new Set<string>()
let timer: ReturnType<typeof setTimeout> | null = null
let disabled = false

function notify() {
  for (const l of listeners) l()
}

async function flush() {
  timer = null
  const ids = [...pending]
  pending = new Set()
  if (ids.length === 0) return
  try {
    const res = await fetch('/api/profiles/badges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    })
    if (res.status === 401 || res.status === 503) {
      disabled = true // signed out or no server key: stop asking
      return
    }
    const data = (await res.json().catch(() => ({}))) as { badges?: ProfileBadge[] }
    const now = Date.now()
    const found = new Map((data.badges ?? []).map((b) => [b.id, b]))
    for (const id of ids) cache.set(id, { badge: found.get(id) ?? null, at: now })
    notify()
  } catch {
    // offline: keep the badges saved with the comments
  }
}

function request(id: string) {
  if (disabled || !UUID_RE.test(id) || !isSupabaseConfigured()) return
  const hit = cache.get(id)
  if (hit && Date.now() - hit.at < FRESH_MS) return
  if (pending.has(id)) return
  pending.add(id)
  if (!timer) timer = setTimeout(() => void flush(), BATCH_DELAY_MS)
}

/** The person's current badge, or null until known (or when not available) */
export function useProfileBadge(id: string | null | undefined, skip = false): ProfileBadge | null {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!id || skip) return
    const l = () => setTick((t) => t + 1)
    listeners.add(l)
    request(id)
    return () => {
      listeners.delete(l)
    }
  }, [id, skip])
  return id && !skip ? cache.get(id)?.badge ?? null : null
}

/** Forget a cached badge (e.g. after someone changes their own photo) */
export function forgetProfileBadge(id: string) {
  cache.delete(id)
}
