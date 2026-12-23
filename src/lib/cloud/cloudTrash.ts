/**
 * The shared Trash (board_trash table): deleted cards for the whole
 * workspace, on every computer. Until supabase/cloud_trash_2026-11-27.sql
 * is run the table is missing; then `available` stays false and the store
 * keeps using the Trash saved in this browser.
 */
import { createClient } from '@/lib/supabase/client'
import type { CanvasElement } from '@/types/elements'

export interface CloudTrashItem {
  id: string
  element: CanvasElement
  deletedAt: number
  boardId: string
  boardTitle?: string
  deletedByName?: string
}

interface Row {
  element_id: string
  workspace_id: string
  board_id: string | null
  board_title: string | null
  element: CanvasElement
  deleted_by: string | null
  deleted_by_name: string | null
  deleted_at: string
}

let available: boolean | null = null

/** The table exists (null: not checked yet) */
export function cloudTrashAvailable() {
  return available
}

function missingTable(error: { code?: string; message?: string } | null) {
  return !!error && (error.code === 'PGRST205' || error.code === '42P01' || /board_trash/.test(error.message ?? ''))
}

/** Every Trash item of the workspace, newest first; null when the shared Trash is not set up */
export async function fetchCloudTrash(workspaceId: string): Promise<CloudTrashItem[] | null> {
  const supabase = createClient()
  if (!supabase) return null
  const { data, error } = await supabase
    .from('board_trash')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('deleted_at', { ascending: false })
    .limit(1000)
  if (missingTable(error)) {
    available = false
    return null
  }
  if (error) return null
  available = true
  return ((data ?? []) as Row[]).map((r) => ({
    id: r.element_id,
    element: r.element,
    deletedAt: new Date(r.deleted_at).getTime(),
    boardId: r.board_id ?? r.element?.boardId ?? '',
    boardTitle: r.board_title ?? undefined,
    deletedByName: r.deleted_by_name ?? undefined,
  }))
}

export async function addToCloudTrash(
  workspaceId: string,
  items: { id: string; element: CanvasElement; deletedAt: number; boardId: string; boardTitle?: string }[],
  user: { id: string; name: string }
): Promise<boolean> {
  if (available === false || items.length === 0) return false
  const supabase = createClient()
  if (!supabase || !user.id) return false
  const { error } = await supabase.from('board_trash').upsert(
    items.map((i) => ({
      element_id: i.id,
      workspace_id: workspaceId,
      board_id: i.boardId || null,
      board_title: i.boardTitle ?? null,
      element: i.element,
      deleted_by: user.id,
      deleted_by_name: user.name || null,
      deleted_at: new Date(i.deletedAt).toISOString(),
    })),
    { onConflict: 'element_id' }
  )
  if (missingTable(error)) available = false
  if (error) console.warn('[trash] not saved to the shared Trash:', error.message)
  return !error
}

export async function removeFromCloudTrash(ids: string[]): Promise<boolean> {
  if (available === false || ids.length === 0) return false
  const supabase = createClient()
  if (!supabase) return false
  const { error } = await supabase.from('board_trash').delete().in('element_id', ids)
  if (error) console.warn('[trash] not removed from the shared Trash:', error.message)
  return !error
}
