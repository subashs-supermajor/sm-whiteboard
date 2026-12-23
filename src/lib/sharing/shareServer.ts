/**
 * Server-only helpers for the Share dialog and the /share/... pages.
 * Every function runs with the service-role client, so each caller must
 * check permission first (canManageBoard / resolveLink).
 */

import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { createAdminClient, createClient as createUserClient } from '@/lib/supabase/server'
import { dbElementToCanvasElement } from '@/lib/cloud/elementMapping'
import type { DbBoard, DbElement } from '@/lib/cloud/cloudTypes'
import type { CanvasElement } from '@/types/elements'

export type Admin = NonNullable<ReturnType<typeof createAdminClient>>

export interface ShareSettingsRow {
  board_id: string
  read_token: string | null
  edit_token: string | null
  allow_comments: boolean
  show_download_links: boolean
  welcome_enabled: boolean
  welcome_message: string
  password_hash: string | null
  embed_enabled: boolean
  notify_on_edit: boolean
  view_count: number
}

export const DEFAULT_SETTINGS: Omit<ShareSettingsRow, 'board_id'> = {
  read_token: null,
  edit_token: null,
  allow_comments: true,
  show_download_links: true,
  welcome_enabled: false,
  welcome_message: '',
  password_hash: null,
  embed_enabled: false,
  notify_on_edit: false,
  view_count: 0,
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const TOKEN_RE = /^[0-9a-f]{64}$/

export class ShareError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export function adminOrThrow(): Admin {
  const admin = createAdminClient()
  if (!admin) throw new ShareError('Sharing is not available: the server is missing its Supabase service key.', 503)
  return admin
}

/** The signed-in user making this request, or null */
export async function currentUser() {
  const supabase = await createUserClient()
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data?.user ?? null
}

/** Board owner, workspace owner or workspace admin */
export async function canManageBoard(admin: Admin, userId: string, boardId: string): Promise<boolean> {
  if (!UUID_RE.test(boardId)) return false
  const { data: board } = await admin.from('boards').select('id, owner_id, workspace_id').eq('id', boardId).maybeSingle()
  if (!board) return false
  if (board.owner_id === userId) return true
  const { data: ws } = await admin.from('workspaces').select('owner_id').eq('id', board.workspace_id).maybeSingle()
  if (ws?.owner_id === userId) return true
  const { data: member } = await admin
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', board.workspace_id)
    .eq('user_id', userId)
    .maybeSingle()
  return member?.role === 'owner' || member?.role === 'admin'
}

export async function loadSettings(admin: Admin, boardId: string): Promise<ShareSettingsRow> {
  const { data, error } = await admin.from('board_share_settings').select('*').eq('board_id', boardId).maybeSingle()
  if (error) {
    if (/board_share_settings/.test(error.message)) {
      throw new ShareError('Sharing needs a database update: run supabase/share_update_2026-11-24.sql in the Supabase SQL Editor.', 503)
    }
    throw new ShareError(error.message, 500)
  }
  return data ? (data as ShareSettingsRow) : { board_id: boardId, ...DEFAULT_SETTINGS }
}

export async function saveSettings(admin: Admin, row: ShareSettingsRow): Promise<void> {
  const { error } = await admin
    .from('board_share_settings')
    .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: 'board_id' })
  if (error) throw new ShareError(error.message, 500)
}

const hashToken = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex')

/** A new link for the board; any older link of the same kind stops working */
export async function createLink(admin: Admin, boardId: string, role: 'viewer' | 'editor', userId: string): Promise<string> {
  await revokeLinks(admin, boardId, role)
  const token = randomBytes(32).toString('hex')
  const { error } = await admin.from('board_shares').insert({
    board_id: boardId,
    role,
    access_type: 'link',
    token_hash: hashToken(token),
    invited_by: userId,
  })
  if (error) throw new ShareError(error.message, 500)
  return token
}

export async function revokeLinks(admin: Admin, boardId: string, role: 'viewer' | 'editor'): Promise<void> {
  const { error } = await admin
    .from('board_shares')
    .update({ revoked_at: new Date().toISOString() })
    .eq('board_id', boardId)
    .eq('access_type', 'link')
    .eq('role', role)
    .is('revoked_at', null)
  if (error) throw new ShareError(error.message, 500)
}

/** Board and role for a link, or null when it is unknown, revoked or expired */
export async function resolveLink(admin: Admin, token: string): Promise<{ boardId: string; role: 'viewer' | 'editor' } | null> {
  if (!TOKEN_RE.test(token)) return null
  const { data, error } = await admin.rpc('resolve_share_token', { p_token: token })
  if (error) throw new ShareError(error.message, 500)
  const row = Array.isArray(data) ? data[0] : data
  if (!row?.board_id || (row.role !== 'viewer' && row.role !== 'editor')) return null
  return { boardId: row.board_id, role: row.role }
}

// ---------------------------------------------------------------- passwords
export function hashSharePassword(password: string): string {
  const salt = randomBytes(16)
  const key = scryptSync(password, salt, 32)
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

export function verifySharePassword(password: string, stored: string | null): boolean {
  if (!stored) return true
  const [scheme, saltHex, keyHex] = stored.split('$')
  if (scheme !== 'scrypt' || !saltHex || !keyHex) return false
  const expected = Buffer.from(keyHex, 'hex')
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

// ---------------------------------------------------------------- board data
export interface SharedBoardData {
  rootBoardId: string
  boards: { id: string; title: string; parentId: string | null; createdAt: number; updatedAt: number }[]
  elements: CanvasElement[]
}

const MAX_SHARED_BOARDS = 200

/** The shared board and every board inside it */
/** The shared board and every board inside it (no cards) */
export async function loadSharedBoards(admin: Admin, rootId: string) {
  const { data: root } = await admin.from('boards').select('*').eq('id', rootId).maybeSingle()
  if (!root) throw new ShareError('This board no longer exists.', 404)
  const { data: all } = await admin
    .from('boards')
    .select('id, parent_id, title, created_at, updated_at')
    .eq('workspace_id', root.workspace_id)
  const children = new Map<string, string[]>()
  for (const b of all ?? []) {
    if (!b.parent_id) continue
    children.set(b.parent_id, [...(children.get(b.parent_id) ?? []), b.id])
  }
  const ids: string[] = []
  const queue = [rootId]
  while (queue.length && ids.length < MAX_SHARED_BOARDS) {
    const id = queue.shift()!
    if (ids.includes(id)) continue
    ids.push(id)
    queue.push(...(children.get(id) ?? []))
  }
  const byId = new Map((all ?? []).map((b) => [b.id, b]))
  const boards = ids.map((id) => {
    const b = byId.get(id)!
    return {
      id,
      title: b.title,
      parentId: id === rootId ? null : b.parent_id,
      createdAt: Date.parse(b.created_at),
      updatedAt: Date.parse(b.updated_at),
    }
  })
  return { root: root as DbBoard, ids, boards }
}

export async function loadBoardTree(admin: Admin, rootId: string): Promise<{ data: SharedBoardData; root: DbBoard }> {
  const { root, ids, boards } = await loadSharedBoards(admin, rootId)
  // Supabase returns at most 1000 rows per request: read every card in
  // pages, a few boards at a time, so large boards are never cut short
  const rows: DbElement[] = []
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100)
    for (let from = 0; ; from += 1000) {
      const { data, error } = await admin
        .from('board_elements')
        .select('*')
        .in('board_id', chunk)
        .order('id', { ascending: true })
        .range(from, from + 999)
      if (error) throw new ShareError(error.message, 500)
      rows.push(...((data ?? []) as DbElement[]))
      if (!data || data.length < 1000) break
    }
  }
  const elements = rows.map(dbElementToCanvasElement)
  return { data: { rootBoardId: rootId, boards, elements }, root }
}

/**
 * Images uploaded to cloud storage get a temporary address the visitor can
 * load (storage is otherwise private). Files kept only on the owner's
 * device cannot be shown.
 */
export async function withViewableImages(admin: Admin, elements: CanvasElement[]): Promise<CanvasElement[]> {
  const paths = elements
    .map((e) => {
      const c = e.content as unknown as { storagePath?: string }
      return typeof c?.storagePath === 'string' ? c.storagePath : undefined
    })
    .filter((p): p is string => !!p)
  const signed = new Map<string, string>()
  if (paths.length) {
    const { data } = await admin.storage.from('board-assets').createSignedUrls(paths, 60 * 60)
    for (const item of data ?? []) if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl)
  }
  return elements.map((e) => {
    const c = e.content as unknown as Record<string, unknown>
    const path = typeof c?.storagePath === 'string' ? c.storagePath : ''
    const signedUrl = path ? signed.get(path) : undefined

    if (e.type === 'image') {
      const url = signedUrl || (typeof c.imageUrl === 'string' && /^https?:/i.test(c.imageUrl) ? c.imageUrl : '')
      const { storagePath: _s, cloudAssetId: _c, assetId: _a, ...rest } = c
      return { ...e, content: { ...rest, imageUrl: url, storagePath: path } } as unknown as CanvasElement
    }
    if (e.type === 'video' || e.type === 'audio' || e.type === 'file') {
      const url = signedUrl || (typeof c.url === 'string' && /^https?:/i.test(c.url) ? c.url : '')
      return { ...e, content: { ...c, url: url || c.url, storagePath: path } } as unknown as CanvasElement
    }
    return e
  })
}

export function shareErrorResponse(err: unknown): { body: { error: string }; status: number } {
  if (err instanceof ShareError) return { body: { error: err.message }, status: err.status }
  console.error('[share]', err)
  return { body: { error: 'Something went wrong. Please try again.' }, status: 500 }
}
