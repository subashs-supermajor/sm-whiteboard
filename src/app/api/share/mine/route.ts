import { NextResponse } from 'next/server'
import { adminOrThrow, currentUser, shareErrorResponse, ShareError } from '@/lib/sharing/shareServer'
import type { SharedBoardsList } from '@/lib/sharing/shareState'

/**
 * Boards involved in sharing for the signed-in person (Search → Shared with):
 *   sharedByMe   their boards with invited editors or an active link
 *   sharedWithMe other people's boards they were invited to
 * Each comes with the address that opens it.
 */
export async function GET() {
  try {
    const user = await currentUser()
    if (!user) throw new ShareError('Sign in to see shared boards.', 401)
    const admin = adminOrThrow()
    const email = (user.email || '').toLowerCase()

    // Workspaces this person runs (owner or admin)
    const [{ data: owned }, { data: managed }] = await Promise.all([
      admin.from('workspaces').select('id').eq('owner_id', user.id),
      admin.from('workspace_members').select('workspace_id').eq('user_id', user.id).in('role', ['owner', 'admin']),
    ])
    const workspaceIds = Array.from(new Set([...(owned ?? []).map((w) => w.id), ...(managed ?? []).map((m) => m.workspace_id)]))
    const { data: myBoards } = workspaceIds.length
      ? await admin.from('boards').select('id, title').in('workspace_id', workspaceIds)
      : { data: [] as { id: string; title: string }[] }
    const myIds = (myBoards ?? []).map((b) => b.id)
    const titleOf = new Map((myBoards ?? []).map((b) => [b.id, b.title]))

    const sharedByMe: SharedBoardsList['sharedByMe'] = []
    if (myIds.length) {
      const [{ data: invites }, settingsRes] = await Promise.all([
        admin
          .from('board_shares')
          .select('board_id, invited_email, user_id, accepted_at')
          .in('board_id', myIds)
          .eq('access_type', 'invite')
          .is('revoked_at', null),
        admin.from('board_share_settings').select('board_id, read_token, edit_token').in('board_id', myIds),
      ])
      // Names of people who joined through the editor link
      const userIds = Array.from(new Set((invites ?? []).map((i) => i.user_id).filter((x): x is string => !!x)))
      const { data: profiles } = userIds.length
        ? await admin.from('profiles').select('id, display_name').in('id', userIds)
        : { data: [] as { id: string; display_name: string | null }[] }
      const nameOf = new Map((profiles ?? []).map((p) => [p.id, p.display_name || 'Editor']))

      const byBoard = new Map<string, SharedBoardsList['sharedByMe'][number]>()
      const entry = (boardId: string) => {
        let e = byBoard.get(boardId)
        if (!e) {
          e = { boardId, title: titleOf.get(boardId) || 'Untitled board', people: [], readOnlyLink: false, editorLink: false, url: `/?board=${boardId}` }
          byBoard.set(boardId, e)
        }
        return e
      }
      for (const s of settingsRes.data ?? []) {
        if (!s.read_token && !s.edit_token) continue
        const e = entry(s.board_id)
        e.readOnlyLink = !!s.read_token
        e.editorLink = !!s.edit_token
      }
      for (const i of invites ?? []) {
        const label = i.invited_email || (i.user_id ? nameOf.get(i.user_id) : null)
        if (!label) continue
        const e = entry(i.board_id)
        if (!e.people.some((p) => p.label === label)) e.people.push({ label, email: i.invited_email ?? undefined, joined: !!i.accepted_at })
      }
      sharedByMe.push(...byBoard.values())
    }

    // Other people's boards this person was invited to
    const filters = [`user_id.eq.${user.id}`]
    if (email && /^[^,()\s]+@[^,()\s]+$/.test(email)) filters.push(`invited_email.eq.${email}`)
    const { data: mine } = await admin
      .from('board_shares')
      .select('board_id')
      .eq('access_type', 'invite')
      .is('revoked_at', null)
      .or(filters.join(','))
    const otherIds = Array.from(new Set((mine ?? []).map((r) => r.board_id))).filter((id) => !titleOf.has(id))
    const sharedWithMe: SharedBoardsList['sharedWithMe'] = []
    if (otherIds.length) {
      const [{ data: boards }, settingsRes] = await Promise.all([
        admin.from('boards').select('id, title, owner_id').in('id', otherIds),
        admin.from('board_share_settings').select('board_id, read_token, edit_token').in('board_id', otherIds),
      ])
      const ownerIds = Array.from(new Set((boards ?? []).map((b) => b.owner_id)))
      const { data: owners } = ownerIds.length
        ? await admin.from('profiles').select('id, display_name').in('id', ownerIds)
        : { data: [] as { id: string; display_name: string | null }[] }
      const ownerName = new Map((owners ?? []).map((o) => [o.id, o.display_name || 'Someone']))
      const tokens = new Map((settingsRes.data ?? []).map((s) => [s.board_id, s]))
      for (const b of boards ?? []) {
        const t = tokens.get(b.id)
        sharedWithMe.push({
          boardId: b.id,
          title: b.title,
          ownerName: ownerName.get(b.owner_id) || 'Someone',
          // Invitations open through the editor link; without one, the read-only link
          url: t?.edit_token ? `/share/e/${t.edit_token}` : t?.read_token ? `/share/v/${t.read_token}` : null,
        })
      }
    }

    sharedByMe.sort((a, b) => a.title.localeCompare(b.title))
    sharedWithMe.sort((a, b) => a.title.localeCompare(b.title))
    return NextResponse.json({ sharedByMe, sharedWithMe } satisfies SharedBoardsList)
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}
