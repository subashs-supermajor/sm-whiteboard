/**
 * Cloud Board Repository
 * Phase 2.11 — Authentication & Cloud Database Foundation
 */

import { createClient } from '../supabase/client.ts'
import type { DbBoard } from './cloudTypes.ts'

export async function createCloudBoard(
  board: Omit<DbBoard, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<{ success: boolean; board?: DbBoard; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }

  try {
    const payload: Record<string, unknown> = {
      workspace_id: board.workspace_id,
      owner_id: board.owner_id,
      parent_id: board.parent_id,
      title: board.title,
      slug: board.slug,
      template_id: board.template_id || 'empty',
    }
    if (board.id) {
      payload.id = board.id
    }

    const { data, error } = await supabase
      .from('boards')
      .insert(payload)
      .select('*')
      .single()

    if (error || !data) {
      return { success: false, error: error?.message || 'Failed to create board.' }
    }

    return { success: true, board: data as DbBoard }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown board error'
    return { success: false, error: message }
  }
}

export async function getWorkspaceBoards(
  workspaceId: string
): Promise<{ success: boolean; boards: DbBoard[]; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, boards: [], error: 'Supabase client is not configured.' }
  }

  try {
    const { data, error } = await supabase
      .from('boards')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: true })

    if (error) {
      return { success: false, boards: [], error: error.message }
    }

    return { success: true, boards: (data || []) as DbBoard[] }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown board error'
    return { success: false, boards: [], error: message }
  }
}

export async function updateCloudBoard(
  boardId: string,
  updates: Partial<Pick<DbBoard, 'title' | 'slug' | 'parent_id' | 'template_id'>>
): Promise<{ success: boolean; board?: DbBoard; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }

  try {
    const { data, error } = await supabase
      .from('boards')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', boardId)
      .select('*')
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, board: data as DbBoard }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown board error'
    return { success: false, error: message }
  }
}

export async function deleteCloudBoard(
  boardId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }

  try {
    // RLS turns an unauthorised delete into "0 rows deleted" without an
    // error, so ask for the deleted id back and treat 0 rows as a refusal.
    const { data, error } = await supabase.from('boards').delete().eq('id', boardId).select('id')
    if (error) {
      return { success: false, error: error.message }
    }
    if (!data || data.length === 0) {
      return { success: false, error: 'Board was not deleted: it no longer exists or only its owner can delete it.' }
    }
    return { success: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown board error'
    return { success: false, error: message }
  }
}
