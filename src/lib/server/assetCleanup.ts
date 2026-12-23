/**
 * Server-only: finding and removing uploaded files that no card uses any
 * more. A file can be shared (a duplicated card, a picture's uncropped
 * original or its version before background removal), so it is removed
 * only once no card on any board refers to its storage path.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { selectAllRows } from './selectAllRows'

export interface AssetRow {
  id: string
  board_id: string
  storage_path: string
  file_size: number | string | null
  mime_type: string | null
  created_at: string
}

const ASSET_COLUMNS = 'id, board_id, storage_path, file_size, mime_type, created_at'
const BUCKET = 'board-assets'

/** Where card content can hold a file's storage path */
const PATH_FIELDS = [
  'content->>storagePath',
  'content->editSource->>storagePath',
  'content->bgOriginal->>storagePath',
  'content->bgOriginal->editSource->>storagePath',
]

/** Cards in the shared Trash (empty until its SQL is run) */
async function trashedCards(admin: SupabaseClient): Promise<{ content: unknown }[]> {
  try {
    const rows = await selectAllRows<{ element: { content?: unknown } | null }>((from, to) =>
      admin.from('board_trash').select('element').order('element_id').range(from, to)
    )
    return rows.map((r) => ({ content: r.element?.content }))
  } catch {
    return []
  }
}

/**
 * Every storage path any card refers to, wherever it sits in the content.
 * Cards in the Trash count too: restoring one must bring its file back.
 */
export async function allReferencedPaths(admin: SupabaseClient): Promise<Set<string>> {
  const rows = [
    ...(await selectAllRows<{ content: unknown }>((from, to) =>
      admin.from('board_elements').select('content').order('id').range(from, to)
    )),
    ...(await trashedCards(admin)),
  ]
  const paths = new Set<string>()
  const walk = (v: unknown) => {
    if (!v || typeof v !== 'object') return
    if (Array.isArray(v)) return v.forEach(walk)
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (k === 'storagePath' && typeof val === 'string') paths.add(val)
      else walk(val)
    }
  }
  rows.forEach((r) => walk(r.content))
  return paths
}

/** Is this one file still used by a card? (One small query, for a few files) */
async function isReferenced(admin: SupabaseClient, path: string): Promise<boolean> {
  // Paths are "<uuid>/<uuid>.<ext>": no commas or brackets to escape
  const { data, error } = await admin
    .from('board_elements')
    .select('id')
    .or(PATH_FIELDS.map((f) => `${f}.eq.${path}`).join(','))
    .limit(1)
  if (error) throw new Error(error.message)
  if ((data ?? []).length > 0) return true
  // A card in the shared Trash still needs its file (missing table: no Trash yet)
  const { data: trashed, error: trashErr } = await admin
    .from('board_trash')
    .select('element_id')
    .or(PATH_FIELDS.map((f) => `${f.replace(/^content/, 'element->content')}.eq.${path}`).join(','))
    .limit(1)
  return !trashErr && (trashed ?? []).length > 0
}

export async function getAssets(admin: SupabaseClient, ids: string[]): Promise<AssetRow[]> {
  if (ids.length === 0) return []
  const { data, error } = await admin.from('board_assets').select(ASSET_COLUMNS).in('id', ids)
  if (error) throw new Error(error.message)
  return (data ?? []) as AssetRow[]
}

export async function listAllAssets(admin: SupabaseClient): Promise<AssetRow[]> {
  return selectAllRows<AssetRow>((from, to) => admin.from('board_assets').select(ASSET_COLUMNS).order('id').range(from, to))
}

/** The given files that no card uses */
export async function unusedAssets(admin: SupabaseClient, assets: AssetRow[]): Promise<AssetRow[]> {
  const unused: AssetRow[] = []
  for (const a of assets) {
    if (a.storage_path && !(await isReferenced(admin, a.storage_path))) unused.push(a)
  }
  return unused
}

/**
 * Removes files and their records with the given client. With a signed-in
 * user's client, storage and table policies decide what they may remove.
 */
export async function removeAssets(client: SupabaseClient, assets: AssetRow[]): Promise<string[]> {
  const removed: string[] = []
  for (let i = 0; i < assets.length; i += 100) {
    const batch = assets.slice(i, i + 100)
    const { data: gone, error } = await client.storage.from(BUCKET).remove(batch.map((a) => a.storage_path))
    if (error) continue
    const goneNames = new Set((gone ?? []).map((o) => o.name))
    const ids = batch.filter((a) => goneNames.has(a.storage_path)).map((a) => a.id)
    if (ids.length === 0) continue
    const { error: rowErr } = await client.from('board_assets').delete().in('id', ids)
    if (!rowErr) removed.push(...ids)
  }
  return removed
}
