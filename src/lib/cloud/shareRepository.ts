/**
 * Cloud Board Share Repository
 *
 * Invitations only. Share links are created server-side
 * (create_board_share_link) and are not enabled yet.
 *
 * board_shares has column-level privileges: token_hash is not readable by
 * clients, so every query selects BOARD_SHARE_COLUMNS, never '*'.
 * RLS: board owners, workspace owners and admins see all of a board's
 * shares; everyone else sees only their own invitation.
 */

import { createClient } from '../supabase/client.ts'
import { BOARD_SHARE_COLUMNS } from './cloudTypes.ts'
import type { DbBoardShare } from './cloudTypes.ts'
import { buildInviteRow } from '../sharing/shareMapping.ts'
import type { InviteInput } from '../sharing/shareMapping.ts'

export async function listBoardShares(
  boardId: string
): Promise<{ success: boolean; shares: DbBoardShare[]; error?: string }> {
  const supabase = createClient()
  if (!supabase) return { success: false, shares: [], error: 'Supabase client is not configured.' }

  const { data, error } = await supabase
    .from('board_shares')
    .select(BOARD_SHARE_COLUMNS)
    .eq('board_id', boardId)
    .order('created_at', { ascending: true })

  if (error) return { success: false, shares: [], error: error.message }
  return { success: true, shares: (data || []) as unknown as DbBoardShare[] }
}

export async function inviteToBoard(
  input: InviteInput
): Promise<{ success: boolean; share?: DbBoardShare; error?: string }> {
  const built = buildInviteRow(input)
  if (!built.ok) return { success: false, error: built.error }

  const supabase = createClient()
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' }

  const { data, error } = await supabase
    .from('board_shares')
    .insert(built.row)
    .select(BOARD_SHARE_COLUMNS)
    .single()

  if (error || !data) return { success: false, error: error?.message || 'Failed to create invitation.' }
  return { success: true, share: data as unknown as DbBoardShare }
}

async function updateShare(
  shareId: string,
  updates: { role?: 'editor' | 'viewer'; revoked_at?: string | null; expires_at?: string | null }
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient()
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' }

  const { data, error } = await supabase
    .from('board_shares')
    .update(updates)
    .eq('id', shareId)
    .select('id')

  if (error) return { success: false, error: error.message }
  // RLS turns an unauthorised update into "0 rows" without an error
  if (!data || data.length === 0) {
    return { success: false, error: 'Share not found, or you cannot manage sharing for this board.' }
  }
  return { success: true }
}

export function changeShareRole(shareId: string, role: 'editor' | 'viewer') {
  return updateShare(shareId, { role })
}

/** Revocation keeps the row (for audit) and takes effect immediately. */
export function revokeShare(shareId: string) {
  return updateShare(shareId, { revoked_at: new Date().toISOString() })
}
