/**
 * Cloud Board Element Repository
 * Phase 2.11 — Authentication & Cloud Database Foundation
 */

import { createClient } from '../supabase/client.ts'
import type { DbElement } from './cloudTypes.ts'

export async function getBoardElements(
  boardId: string
): Promise<{ success: boolean; elements: DbElement[]; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, elements: [], error: 'Supabase client is not configured.' }
  }

  try {
    const { data, error } = await supabase
      .from('board_elements')
      .select('*')
      .eq('board_id', boardId)
      .order('z_index', { ascending: true })

    if (error) {
      return { success: false, elements: [], error: error.message }
    }

    return { success: true, elements: (data || []) as DbElement[] }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown element fetch error'
    return { success: false, elements: [], error: message }
  }
}

const IDS_PER_QUERY = 100
const ROWS_PER_PAGE = 1000

/** Cards of many boards in a few requests (instead of one request per board) */
export async function getElementsForBoards(
  boardIds: string[]
): Promise<{ success: boolean; elements: DbElement[]; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, elements: [], error: 'Supabase client is not configured.' }
  }
  if (boardIds.length === 0) return { success: true, elements: [] }

  const chunks: string[][] = []
  for (let i = 0; i < boardIds.length; i += IDS_PER_QUERY) chunks.push(boardIds.slice(i, i + IDS_PER_QUERY))

  try {
    const results = await Promise.all(
      chunks.map(async (ids) => {
        const rows: DbElement[] = []
        // A response holds at most 1000 rows, so page through bigger boards
        for (let from = 0; ; from += ROWS_PER_PAGE) {
          const { data, error } = await supabase
            .from('board_elements')
            .select('*')
            .in('board_id', ids)
            .order('board_id', { ascending: true })
            .order('z_index', { ascending: true })
            .order('id', { ascending: true })
            .range(from, from + ROWS_PER_PAGE - 1)
          if (error) throw new Error(error.message)
          rows.push(...((data || []) as DbElement[]))
          if (!data || data.length < ROWS_PER_PAGE) return rows
        }
      })
    )
    return { success: true, elements: results.flat() }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown element fetch error'
    return { success: false, elements: [], error: message }
  }
}

export async function saveBoardElementsBatch(
  boardId: string,
  elements: Omit<DbElement, 'created_at' | 'updated_at'>[]
): Promise<{ success: boolean; count?: number; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }

  if (elements.length === 0) {
    return { success: true, count: 0 }
  }

  try {
    const now = new Date().toISOString()
    const payload = elements.map((el) => ({
      ...el,
      board_id: boardId,
      updated_at: now,
    }))

    const { error } = await supabase
      .from('board_elements')
      .upsert(payload, { onConflict: 'id' })

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, count: elements.length }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown element batch save error'
    return { success: false, error: message }
  }
}

export async function deleteBoardElements(
  elementIds: string[]
): Promise<{ success: boolean; count?: number; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }
  if (elementIds.length === 0) {
    return { success: true, count: 0 }
  }

  try {
    const { data, error } = await supabase
      .from('board_elements')
      .delete()
      .in('id', elementIds)
      .select('id')
    if (error) {
      return { success: false, error: error.message }
    }
    return { success: true, count: data?.length ?? 0 }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown element delete error'
    return { success: false, error: message }
  }
}

export async function deleteBoardElement(
  elementId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }

  try {
    const { error } = await supabase.from('board_elements').delete().eq('id', elementId)
    if (error) {
      return { success: false, error: error.message }
    }
    return { success: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown element delete error'
    return { success: false, error: message }
  }
}
