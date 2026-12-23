import { NextRequest, NextResponse } from 'next/server'
import { adminOrThrow, currentUser, shareErrorResponse, ShareError, UUID_RE } from '@/lib/sharing/shareServer'

/**
 * POST { ids: string[] } → { badges: { id, name, avatarUrl }[] }
 *
 * Names and profile photos of comment authors, so comments show each
 * person's current badge. Profiles are private in the database, so only
 * people who commented or replied on a board the caller can open are
 * returned (plus the caller); any other id is left out.
 */

const MAX_IDS = 100

export async function POST(req: NextRequest) {
  try {
    const user = await currentUser()
    if (!user) throw new ShareError('Sign in to see profile photos.', 401)
    const body = (await req.json().catch(() => ({}))) as { ids?: unknown }
    const ids = Array.from(
      new Set((Array.isArray(body.ids) ? body.ids : []).filter((x): x is string => typeof x === 'string' && UUID_RE.test(x)))
    ).slice(0, MAX_IDS)
    if (ids.length === 0) return NextResponse.json({ badges: [] })
    const admin = adminOrThrow()

    // Boards the caller can open: their workspaces' boards, and boards shared with them
    const [{ data: owned }, { data: memberships }, { data: invites }] = await Promise.all([
      admin.from('workspaces').select('id').eq('owner_id', user.id),
      admin.from('workspace_members').select('workspace_id').eq('user_id', user.id),
      admin.from('board_shares').select('board_id').eq('user_id', user.id).eq('access_type', 'invite').is('revoked_at', null),
    ])
    const workspaceIds = Array.from(new Set([...(owned ?? []).map((w) => w.id), ...(memberships ?? []).map((m) => m.workspace_id)]))
    const { data: wsBoards } = workspaceIds.length
      ? await admin.from('boards').select('id').in('workspace_id', workspaceIds)
      : { data: [] as { id: string }[] }
    const boardIds = Array.from(new Set([...(wsBoards ?? []).map((b) => b.id), ...(invites ?? []).map((i) => i.board_id)]))

    // Of the requested people, those who wrote on one of those boards
    const allowed = new Set<string>(ids.includes(user.id) ? [user.id] : [])
    const others = ids.filter((id) => id !== user.id)
    if (others.length && boardIds.length) {
      for (let i = 0; i < boardIds.length; i += 300) {
        const chunk = boardIds.slice(i, i + 300)
        const [{ data: c }, { data: r }] = await Promise.all([
          admin.from('board_comments').select('author_id').in('board_id', chunk).in('author_id', others),
          admin.from('board_comment_replies').select('author_id').in('board_id', chunk).in('author_id', others),
        ])
        for (const row of [...(c ?? []), ...(r ?? [])]) allowed.add(row.author_id)
      }
    }
    if (allowed.size === 0) return NextResponse.json({ badges: [] })

    const { data: profiles, error } = await admin.from('profiles').select('id, display_name, avatar_url').in('id', [...allowed])
    if (error) throw new ShareError(error.message, 500)
    return NextResponse.json({
      badges: (profiles ?? []).map((p) => ({ id: p.id, name: p.display_name || '', avatarUrl: p.avatar_url || null })),
    })
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}
