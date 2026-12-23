import { NextRequest, NextResponse } from 'next/server'
import {
  adminOrThrow,
  currentUser,
  loadBoardTree,
  loadSharedBoards,
  loadSettings,
  resolveLink,
  saveSettings,
  shareErrorResponse,
  ShareError,
  UUID_RE,
  verifySharePassword,
  withViewableImages,
  type Admin,
} from '@/lib/sharing/shareServer'
import { canvasElementToDbElement, dbElementToCanvasElement } from '@/lib/cloud/elementMapping'
import type { DbElement } from '@/lib/cloud/cloudTypes'
import type { CanvasElement } from '@/types/elements'

/**
 * A shared board link (/share/v/<token> read-only, /share/e/<token> edit).
 *   POST  { password?, countView?, embed? }   open the board
 *   GET   ?password=                          the board as it is now (refresh,
 *                                             not counted as a view)
 *   PUT   { boards, upserts, deletes }        save an editor's changes: only
 *                                             the cards they changed or removed
 */

const notFound = () => new ShareError('This link is no longer active. Ask the owner for a new one.', 404)

async function resolveShareLink(admin: Admin, token: string): Promise<{ boardId: string; role: 'viewer' | 'editor' } | null> {
  const direct = await resolveLink(admin, token)
  if (direct) return direct
  const { data: editRow } = await admin
    .from('board_share_settings')
    .select('board_id')
    .eq('edit_token', token)
    .maybeSingle()
  if (editRow?.board_id) return { boardId: editRow.board_id, role: 'editor' }
  const { data: readRow } = await admin
    .from('board_share_settings')
    .select('board_id')
    .eq('read_token', token)
    .maybeSingle()
  if (readRow?.board_id) return { boardId: readRow.board_id, role: 'viewer' }
  return null
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const admin = adminOrThrow()
    const link = await resolveShareLink(admin, token)
    if (!link) throw notFound()
    const settings = await loadSettings(admin, link.boardId)
    // A turned-off link may still have a row until the next change; settings decide
    const active = link.role === 'viewer' ? settings.read_token === token : settings.edit_token === token
    if (!active) throw notFound()

    const body = (await req.json().catch(() => ({}))) as {
      password?: unknown
      countView?: unknown
      embed?: unknown
      visitorName?: unknown
    }
    const { data: board } = await admin.from('boards').select('title, owner_id').eq('id', link.boardId).maybeSingle()
    const { data: owner } = board
      ? await admin.from('profiles').select('display_name').eq('id', board.owner_id).maybeSingle()
      : { data: null }
    const intro = { title: board?.title ?? 'Shared board', ownerName: owner?.display_name || 'The owner' }

    if (link.role === 'viewer') {
      if (body.embed === true && !settings.embed_enabled) {
        return NextResponse.json({ error: 'The owner has not allowed this board to be embedded.' }, { status: 403 })
      }
      if (settings.password_hash) {
        const password = typeof body.password === 'string' ? body.password : ''
        if (!password) return NextResponse.json({ passwordRequired: true, ...intro }, { status: 401 })
        if (!verifySharePassword(password, settings.password_hash)) {
          return NextResponse.json({ passwordRequired: true, wrongPassword: true, ...intro }, { status: 401 })
        }
      }
    }

    let viewer: { id: string; email?: string; name: string } | null = null
    const user = await currentUser()
    if (user) {
      const { data: viewerProf } = await admin.from('profiles').select('display_name').eq('id', user.id).maybeSingle()
      viewer = {
        id: user.id,
        email: user.email,
        name: viewerProf?.display_name || (user.user_metadata?.full_name as string) || user.email || 'You',
      }
    }

    const clientVisitorName = typeof body.visitorName === 'string' && body.visitorName.trim() ? body.visitorName.trim() : null
    const viewerDisplayName = viewer?.name || clientVisitorName || (user?.email ? user.email : 'Anonymous visitor')

    let effectiveRole: 'editor' | 'viewer' = link.role
    if (link.role === 'editor') {
      if (!user) return NextResponse.json({ signInRequired: true, ...intro }, { status: 401 })
      // The owner opening their own link is not a new editor
      if (board?.owner_id !== user.id) {
        effectiveRole = await recordEditor(admin, link.boardId, user.id, user.email)
      }
    }

    if (link.role === 'viewer' && body.countView === true && board?.owner_id !== user?.id) {
      settings.view_count += 1
      await saveSettings(admin, settings)
    }

    // Record view in activity logs so the owner can see who viewed this link
    if (board?.owner_id !== user?.id) {
      try {
        await admin.from('user_activity_logs').insert({
          actor_id: user?.id ?? null,
          actor_email: user?.email ?? null,
          action: 'board_link_viewed',
          target_type: 'board',
          target_id: link.boardId,
          target_title: viewerDisplayName,
          details: { username: viewerDisplayName, email: user?.email ?? null, role: link.role },
        })
      } catch {}

      // Notify owner when someone views their read-only link
      if (link.role === 'viewer' && board?.owner_id) {
        const since = new Date(Date.now() - 5 * 60 * 1000).toISOString()
        const { data: recent } = await admin
          .from('user_notifications')
          .select('id')
          .eq('user_id', board.owner_id)
          .eq('board_id', link.boardId)
          .eq('kind', 'board_edited')
          .ilike('title', `%${viewerDisplayName}%viewed%`)
          .gte('created_at', since)
          .limit(1)

        if (!recent || recent.length === 0) {
          try {
            await admin.from('user_notifications').insert({
              user_id: board.owner_id,
              kind: 'board_edited',
              board_id: link.boardId,
              title: `${viewerDisplayName} viewed ${board.title}`,
              body: '',
            })
          } catch {}
        }
      }
    }

    const { data } = await loadBoardTree(admin, link.boardId)
    data.elements = await withViewableImages(admin, data.elements)

    return NextResponse.json({
      role: effectiveRole,
      ...intro,
      board: data,
      viewer,
      options: {
        allowComments: settings.allow_comments,
        showDownloadLinks: settings.show_download_links,
        welcomeMessage: settings.welcome_enabled ? settings.welcome_message : '',
      },
    })
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const admin = adminOrThrow()
    const link = await resolveShareLink(admin, token)
    if (!link) throw notFound()
    const settings = await loadSettings(admin, link.boardId)
    const active = link.role === 'viewer' ? settings.read_token === token : settings.edit_token === token
    if (!active) throw notFound()

    if (link.role === 'editor') {
      if (!(await currentUser())) throw new ShareError('Sign in to keep editing.', 401)
    } else if (settings.password_hash) {
      const password = new URL(req.url).searchParams.get('password') ?? ''
      if (!password || !verifySharePassword(password, settings.password_hash)) {
        throw new ShareError('Password required.', 401)
      }
    }

    const url = new URL(req.url)
    const noStore = { headers: { 'Cache-Control': 'no-store' } }

    // ?versions=<boardId>: the shared boards, and each card on that board
    // with its save time. Small, so open pages can ask every few seconds.
    const versionsFor = url.searchParams.get('versions')
    if (versionsFor) {
      const { boards, ids } = await loadSharedBoards(admin, link.boardId)
      if (!ids.includes(versionsFor)) return NextResponse.json({ boards, versions: {} }, noStore)
      const versions: Record<string, number> = {}
      for (let from = 0; ; from += 1000) {
        const { data, error } = await admin
          .from('board_elements')
          .select('id, updated_at')
          .eq('board_id', versionsFor)
          .order('id', { ascending: true })
          .range(from, from + 999)
        if (error) throw new ShareError(error.message, 500)
        for (const r of data ?? []) versions[r.id as string] = Date.parse(r.updated_at as string)
        if (!data || data.length < 1000) break
      }
      return NextResponse.json({ boards, versions }, noStore)
    }

    // ?ids=a,b,c: those cards in full (only ones on the shared boards)
    const idsParam = url.searchParams.get('ids')
    if (idsParam) {
      const ids = idsParam.split(',').filter((id) => UUID_RE.test(id)).slice(0, 100)
      const { ids: boardIds } = await loadSharedBoards(admin, link.boardId)
      const allowed = new Set(boardIds)
      const { data, error } = ids.length
        ? await admin.from('board_elements').select('*').in('id', ids)
        : { data: [], error: null }
      if (error) throw new ShareError(error.message, 500)
      const elements = ((data ?? []) as DbElement[]).filter((r) => allowed.has(r.board_id)).map(dbElementToCanvasElement)
      return NextResponse.json({ elements: await withViewableImages(admin, elements) }, noStore)
    }

    const { data } = await loadBoardTree(admin, link.boardId)
    data.elements = await withViewableImages(admin, data.elements)
    return NextResponse.json({ board: data }, noStore)
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}

/** Records acceptance and returns the invitee's effective role ('editor' | 'viewer') */
async function recordEditor(admin: Admin, boardId: string, userId: string, email?: string | null): Promise<'editor' | 'viewer'> {
  const now = new Date().toISOString()
  if (email) {
    const cleanEmail = email.toLowerCase()
    await admin
      .from('board_shares')
      .update({ accepted_at: now, user_id: userId })
      .eq('board_id', boardId)
      .eq('access_type', 'invite')
      .eq('invited_email', cleanEmail)
      .is('revoked_at', null)
      .is('accepted_at', null)

    const { data: emailShare } = await admin
      .from('board_shares')
      .select('role')
      .eq('board_id', boardId)
      .eq('access_type', 'invite')
      .eq('invited_email', cleanEmail)
      .is('revoked_at', null)
      .maybeSingle()
    if (emailShare?.role === 'viewer') return 'viewer'
    if (emailShare?.role === 'editor') return 'editor'
  }
  const { data: existing } = await admin
    .from('board_shares')
    .select('id, role')
    .eq('board_id', boardId)
    .eq('access_type', 'invite')
    .eq('user_id', userId)
    .is('revoked_at', null)
    .maybeSingle()
  if (existing) {
    return existing.role === 'viewer' ? 'viewer' : 'editor'
  }
  await admin
    .from('board_shares')
    .insert({ board_id: boardId, user_id: userId, role: 'editor', access_type: 'invite', accepted_at: now })
  return 'editor'
}

const MAX_SAVE_ELEMENTS = 5000
const SIGNED_STORAGE_URL = /\/storage\/v1\/object\/sign\//

export async function PUT(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const admin = adminOrThrow()
    const link = await resolveShareLink(admin, token)
    if (!link || link.role !== 'editor') throw notFound()
    const settings = await loadSettings(admin, link.boardId)
    if (settings.edit_token !== token) throw notFound()
    const user = await currentUser()
    if (!user) throw new ShareError('Sign in to save your changes.', 401)
    const { data: tree, root } = await loadBoardTree(admin, link.boardId)
    if (root.owner_id !== user.id) {
      const inviteRole = await recordEditor(admin, link.boardId, user.id, user.email)
      if (inviteRole === 'viewer') {
        throw new ShareError('Your access on this board is Viewer (read-only).', 403)
      }
    }
    const known = new Set(tree.boards.map((b) => b.id))
    const body = (await req.json().catch(() => ({}))) as {
      boards?: { id?: unknown; title?: unknown; parentId?: unknown }[]
      upserts?: CanvasElement[]
      deletes?: unknown[]
    }

    // Boards: rename shared ones, add new ones inside the shared board
    const incomingBoards = (Array.isArray(body.boards) ? body.boards : []).filter(
      (b): b is { id: string; title: string; parentId: string } =>
        typeof b.id === 'string' && UUID_RE.test(b.id) && typeof b.title === 'string'
    )
    const ordered: typeof incomingBoards = []
    const pending = [...incomingBoards]
    for (let pass = 0; pass < 20 && pending.length; pass++) {
      for (let i = pending.length - 1; i >= 0; i--) {
        const b = pending[i]
        if (known.has(b.id) || (typeof b.parentId === 'string' && known.has(b.parentId))) {
          ordered.push(b)
          known.add(b.id)
          pending.splice(i, 1)
        }
      }
    }
    const existingIds = new Set(tree.boards.map((b) => b.id))
    for (const b of ordered) {
      const title = b.title.trim().slice(0, 200) || 'Untitled board'
      if (existingIds.has(b.id)) {
        const before = tree.boards.find((x) => x.id === b.id)
        if (before && before.title !== title) await admin.from('boards').update({ title }).eq('id', b.id)
      } else {
        const { error } = await admin.from('boards').insert({
          id: b.id,
          workspace_id: root.workspace_id,
          owner_id: root.owner_id,
          parent_id: b.parentId,
          title,
          slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'board',
        })
        if (error) throw new ShareError(`Could not add the board "${title}": ${error.message}`, 400)
      }
    }

    // Cards the editor added or changed. Cards they did not touch are left
    // alone, so the owner's newer changes to them are never overwritten.
    const incoming = (Array.isArray(body.upserts) ? body.upserts : [])
      .filter((e) => e && typeof e.id === 'string' && UUID_RE.test(e.id) && known.has(e.boardId))
      .slice(0, MAX_SAVE_ELEMENTS)
    const before = new Map(tree.elements.map((e) => [e.id, e]))
    const rows = incoming.map((el) => {
      const row = canvasElementToDbElement(el)
      if (el.type === 'image' || el.type === 'video' || el.type === 'audio' || el.type === 'file') {
        // The editor only had a temporary address: keep the stored upload
        const prev = before.get(el.id)?.content as Record<string, unknown> | undefined
        const c = row.content as Record<string, unknown>
        for (const key of ['storagePath', 'cloudAssetId', 'assetId']) {
          if (prev && prev[key] && !c[key]) c[key] = prev[key]
        }
        if (typeof c.imageUrl === 'string' && SIGNED_STORAGE_URL.test(c.imageUrl)) c.imageUrl = ''
        if (typeof c.url === 'string' && SIGNED_STORAGE_URL.test(c.url)) c.url = ''
      }
      // A fresh save time on every save: open pages notice the change
      return { ...row, updated_at: new Date().toISOString() }
    })
    // Columns before the cards inside them
    rows.sort((a, b) => (a.parent_id ? 1 : 0) - (b.parent_id ? 1 : 0))
    if (rows.length) {
      const { error } = await admin.from('board_elements').upsert(rows, { onConflict: 'id' })
      if (error) throw new ShareError(error.message, 400)
    }

    // Only cards the editor removed, and only on the shared boards
    const onShared = new Set(tree.elements.map((e) => e.id))
    const removed = (Array.isArray(body.deletes) ? body.deletes : []).filter(
      (id): id is string => typeof id === 'string' && onShared.has(id)
    )
    for (let i = 0; i < removed.length; i += 200) {
      const { error } = await admin.from('board_elements').delete().in('id', removed.slice(i, i + 200))
      if (error) throw new ShareError(error.message, 400)
    }

    if (user.id !== root.owner_id) await notifyOwner(admin, root.owner_id, link.boardId, root.title, user)
    return NextResponse.json({ ok: true, saved: rows.length, removed: removed.length })
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}

/** At most one "edited your board" notification per board every 5 minutes */
async function notifyOwner(
  admin: Admin,
  ownerId: string,
  boardId: string,
  title: string,
  editor: { id?: string; email?: string | null; user_metadata?: Record<string, unknown> }
) {
  const since = new Date(Date.now() - 5 * 60 * 1000).toISOString()
  const { data: recent } = await admin
    .from('user_notifications')
    .select('id')
    .eq('user_id', ownerId)
    .eq('board_id', boardId)
    .eq('kind', 'board_edited')
    .gte('created_at', since)
    .limit(1)
  if (recent && recent.length) return
  let who = (editor.user_metadata?.full_name as string) || editor.email || 'Someone'
  if (editor.id) {
    const { data: profile } = await admin.from('profiles').select('display_name').eq('id', editor.id).maybeSingle()
    if (profile?.display_name) who = profile.display_name
  }
  try {
    const { data: b } = await admin.from('boards').select('workspace_id').eq('id', boardId).maybeSingle()
    const { data: ws } = b ? await admin.from('workspaces').select('name').eq('id', b.workspace_id).maybeSingle() : { data: null }
    const row = {
      user_id: ownerId,
      kind: 'board_edited',
      board_id: boardId,
      title: `${who} edited ${title}${ws?.name ? ` (${ws.name})` : ''}`.slice(0, 200),
      body: '',
    }
    const first = await admin.from('user_notifications').insert({ ...row, workspace_id: b?.workspace_id })
    if (first.error) await admin.from('user_notifications').insert(row)
  } catch {}
}
