import { NextRequest, NextResponse } from 'next/server'
import {
  adminOrThrow,
  currentUser,
  loadSettings,
  resolveLink,
  shareErrorResponse,
  ShareError,
  verifySharePassword,
} from '@/lib/sharing/shareServer'

/**
 * Comments on a shared board ("Allow comments, reactions & drawing").
 *   GET  ?password=...           comments on the shared boards
 *   POST { boardId, body, password? }  add one (signed-in visitors)
 */

async function openFast(token: string, password: string) {
  const admin = adminOrThrow()
  const link = await resolveLink(admin, token)
  if (!link) throw new ShareError('This link is no longer active.', 404)
  const settings = await loadSettings(admin, link.boardId)
  const active = link.role === 'viewer' ? settings.read_token === token : settings.edit_token === token
  if (!active) throw new ShareError('This link is no longer active.', 404)
  if (link.role === 'viewer' && !verifySharePassword(password, settings.password_hash)) {
    throw new ShareError('Wrong password.', 401)
  }
  if (link.role === 'viewer' && !settings.allow_comments) throw new ShareError('Comments are turned off for this link.', 403)
  return { admin, link, settings }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const { admin, link } = await openFast(token, req.nextUrl.searchParams.get('password') || '')
    const { data: relatedBoards } = await admin
      .from('boards')
      .select('id')
      .or(`id.eq.${link.boardId},parent_id.eq.${link.boardId}`)
    const boardIds = (relatedBoards ?? []).map((b) => b.id)
    if (!boardIds.includes(link.boardId)) boardIds.push(link.boardId)

    const { data, error } = await admin
      .from('board_comments')
      .select('id, board_id, author_id, author_name, author_avatar, body, created_at, resolved')
      .in('board_id', boardIds)
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) throw new ShareError(error.message, 500)
    return NextResponse.json({ comments: await withCurrentBadges(admin, data ?? []) })
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const input = (await req.json().catch(() => ({}))) as { boardId?: unknown; body?: unknown; password?: unknown }
    const { admin, link } = await openFast(token, typeof input.password === 'string' ? input.password : '')
    const user = await currentUser()
    if (!user) throw new ShareError('Sign in to comment.', 401)
    const text = typeof input.body === 'string' ? input.body.trim() : ''
    if (!text || text.length > 5000) throw new ShareError('Write a comment (up to 5000 characters).', 400)
    const targetBoardId = typeof input.boardId === 'string' ? input.boardId : link.boardId

    const [{ data: board }, { data: profile }, { data: rootElements }] = await Promise.all([
      admin.from('boards').select('id, owner_id, title, workspace_id').eq('id', targetBoardId).maybeSingle(),
      admin.from('profiles').select('display_name, avatar_url').eq('id', user.id).maybeSingle(),
      admin
        .from('board_elements')
        .select('x, width, y')
        .eq('board_id', targetBoardId)
        .is('parent_id', null)
        .limit(50),
    ])

    if (!board) throw new ShareError('Unknown board.', 400)

    const right = rootElements && rootElements.length
      ? Math.max(...rootElements.map((e) => (Number(e.x) || 0) + (Number(e.width) || 200))) + 40
      : 120
    const top = rootElements && rootElements.length
      ? Math.min(...rootElements.map((e) => Number(e.y) || 120))
      : 120

    const authorName = profile?.display_name || (user.user_metadata?.full_name as string) || user.email || 'Visitor'

    const { data, error } = await admin
      .from('board_comments')
      .insert({
        board_id: targetBoardId,
        author_id: user.id,
        author_name: authorName,
        author_avatar: profile?.avatar_url ?? null,
        body: text,
        position_x: right,
        position_y: top,
      })
      .select('id, board_id, author_id, author_name, author_avatar, body, created_at, resolved')
      .single()
    if (error) throw new ShareError(error.message, 400)

    if (board.owner_id !== user.id) {
      // Say which workspace and board, so the owner can go straight to it
      const { data: ws } = await admin.from('workspaces').select('name').eq('id', board.workspace_id).maybeSingle()
      const row = {
        user_id: board.owner_id,
        kind: 'board_comment',
        board_id: targetBoardId,
        title: `${authorName} commented on ${board.title}${ws?.name ? ` (${ws.name})` : ''}`.slice(0, 200),
        body: text.slice(0, 300),
      }
      // workspace_id exists once the workspace-invite SQL has been run
      const first = await admin.from('user_notifications').insert({ ...row, workspace_id: board.workspace_id })
      if (first.error) await admin.from('user_notifications').insert(row)
    }

    const [comment] = await withCurrentBadges(admin, data ? [data] : [])
    return NextResponse.json({ comment })
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}

type CommentRow = { author_id: string; author_name: string; author_avatar: string | null } & Record<string, unknown>

/**
 * Each author's current name and profile photo (people may have changed
 * them since commenting); the ones saved with the comment otherwise.
 */
async function withCurrentBadges<T extends CommentRow>(admin: ReturnType<typeof adminOrThrow>, rows: T[]): Promise<T[]> {
  const ids = Array.from(new Set(rows.map((r) => r.author_id).filter(Boolean)))
  if (ids.length === 0) return rows
  const { data } = await admin.from('profiles').select('id, display_name, avatar_url').in('id', ids)
  const byId = new Map((data ?? []).map((p) => [p.id, p]))
  return rows.map((r) => {
    const p = byId.get(r.author_id)
    return { ...r, author_name: p?.display_name || r.author_name, author_avatar: p?.avatar_url || r.author_avatar || null }
  })
}
