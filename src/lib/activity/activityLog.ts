/**
 * Records what signed-in users do (board created, card deleted, …) in the
 * user_activity_logs table, for Super Admins to review.
 *
 * - Nothing is sent until a signed-in user is set (local-only use is never logged).
 * - Records are batched and written in the background; failures never
 *   affect the app.
 * - Who and when are filled in by the database from the session
 *   (migration 20261125000000_user_activity_logs.sql), so they cannot be faked.
 */

import { createClient } from '../supabase/client.ts'
import { isSupabaseConfigured } from '../supabase/config.ts'

export type ActivityAction =
  | 'signed_in'
  | 'board_created'
  | 'board_renamed'
  | 'board_deleted'
  | 'board_duplicated'
  | 'template_applied'
  | 'card_added'
  | 'card_deleted'
  | 'board_imported'
  | 'workspace_imported'
  | 'board_exported'
  | 'workspace_exported'

export interface ActivityRecord {
  action: ActivityAction
  target_type?: string
  target_id?: string
  target_title?: string
  details?: Record<string, unknown>
}

const FLUSH_DELAY_MS = 1500
const MAX_BATCH = 25

let activeUserId: string | null = null
let queue: ActivityRecord[] = []
let timer: ReturnType<typeof setTimeout> | null = null

/** Called when a user signs in (id) or out (null) */
export function setActivityUser(userId: string | null): void {
  if (activeUserId && activeUserId !== userId) {
    void flushActivity() // send what belongs to the previous user first
  }
  activeUserId = userId
}

const clip = (s: string | undefined, n: number) => (s && s.length > n ? s.slice(0, n) : s)

export function logActivity(action: ActivityAction, record: Omit<ActivityRecord, 'action'> = {}): void {
  if (!activeUserId || !isSupabaseConfigured()) return
  queue.push({
    action,
    target_type: clip(record.target_type, 32),
    target_id: clip(record.target_id, 64),
    target_title: clip(record.target_title, 200),
    details: record.details ?? {},
  })
  if (queue.length >= MAX_BATCH) {
    void flushActivity()
  } else if (!timer) {
    timer = setTimeout(() => void flushActivity(), FLUSH_DELAY_MS)
  }
}

export async function flushActivity(): Promise<void> {
  if (timer) clearTimeout(timer)
  timer = null
  if (queue.length === 0) return
  const batch = queue
  queue = []
  try {
    const supabase = createClient()
    if (!supabase) return
    const { error } = await supabase.from('user_activity_logs').insert(batch)
    if (error) console.warn('[activity] could not record activity:', error.message)
  } catch (err) {
    console.warn('[activity] could not record activity:', err)
  }
}

// Send pending records when the tab is hidden or closed
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('pagehide', () => void flushActivity())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushActivity()
  })
}
