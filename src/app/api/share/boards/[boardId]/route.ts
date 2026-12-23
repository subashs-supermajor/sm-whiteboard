import { NextRequest, NextResponse } from 'next/server'
import {
  adminOrThrow,
  canManageBoard,
  createLink,
  currentUser,
  hashSharePassword,
  loadSettings,
  revokeLinks,
  saveSettings,
  shareErrorResponse,
  ShareError,
  type Admin,
  type ShareSettingsRow,
} from '@/lib/sharing/shareServer'
import type { ShareState, ShareStatePatch } from '@/lib/sharing/shareState'

/**
 * The Share dialog's settings for one board (board owner, workspace owner
 * or workspace admin only).
 *   GET   current links, options and invited editors
 *   PATCH turn links on/off and change options
 */

async function authorise(boardId: string): Promise<{ admin: Admin; userId: string }> {
  const user = await currentUser()
  if (!user) throw new ShareError('Sign in to share this board.', 401)
  const admin = adminOrThrow()
  if (!(await canManageBoard(admin, user.id, boardId))) {
    throw new ShareError('Only the board owner can change how it is shared. If you just created it, wait until it shows Synced.', 403)
  }
  return { admin, userId: user.id }
}

async function stateFor(admin: Admin, row: ShareSettingsRow): Promise<ShareState> {
  const [{ data: invites }, { data: viewerLogs }] = await Promise.all([
    admin
      .from('board_shares')
      .select('invited_email, role, created_at, accepted_at')
      .eq('board_id', row.board_id)
      .eq('access_type', 'invite')
      .is('revoked_at', null)
      .not('invited_email', 'is', null)
      .order('created_at'),
    admin
      .from('user_activity_logs')
      .select('actor_email, target_title, details, created_at')
      .eq('target_id', row.board_id)
      .eq('action', 'board_link_viewed')
      .order('created_at', { ascending: false })
      .limit(100),
  ])

  const seen = new Set<string>()
  const viewers: { name: string; email?: string; viewedAt: string }[] = []
  for (const log of viewerLogs ?? []) {
    const details = (log.details && typeof log.details === 'object' ? log.details : {}) as Record<string, unknown>
    const name = (typeof details.username === 'string' && details.username) || log.target_title || log.actor_email || 'Anonymous visitor'
    const key = name.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      viewers.push({
        name,
        email: typeof details.email === 'string' ? details.email : log.actor_email || undefined,
        viewedAt: log.created_at,
      })
    }
  }

  return {
    boardId: row.board_id,
    readOnly: {
      enabled: !!row.read_token,
      token: row.read_token,
      allowComments: row.allow_comments,
      showDownloadLinks: row.show_download_links,
      welcomeEnabled: row.welcome_enabled,
      welcomeMessage: row.welcome_message,
      passwordSet: !!row.password_hash,
      embedEnabled: row.embed_enabled,
      views: row.view_count,
      viewers,
    },
    editorLink: { enabled: !!row.edit_token, token: row.edit_token },
    notifyOnEdit: row.notify_on_edit,
    invites: (invites ?? []).map((i) => ({
      email: i.invited_email as string,
      role: i.role === 'viewer' ? 'viewer' : 'editor',
      invitedAt: i.created_at,
      accepted: !!i.accepted_at,
    })),
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ boardId: string }> }) {
  try {
    const { boardId } = await params
    const { admin } = await authorise(boardId)
    return NextResponse.json(await stateFor(admin, await loadSettings(admin, boardId)))
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ boardId: string }> }) {
  try {
    const { boardId } = await params
    const { admin, userId } = await authorise(boardId)
    const patch = (await req.json().catch(() => ({}))) as ShareStatePatch
    const row = await loadSettings(admin, boardId)

    if (typeof patch.readOnlyEnabled === 'boolean' && patch.readOnlyEnabled !== !!row.read_token) {
      if (patch.readOnlyEnabled) {
        row.read_token = await createLink(admin, boardId, 'viewer', userId)
      } else {
        await revokeLinks(admin, boardId, 'viewer')
        row.read_token = null
      }
    }
    if (typeof patch.editorLinkEnabled === 'boolean' && patch.editorLinkEnabled !== !!row.edit_token) {
      if (patch.editorLinkEnabled) {
        row.edit_token = await createLink(admin, boardId, 'editor', userId)
      } else {
        await revokeLinks(admin, boardId, 'editor')
        row.edit_token = null
      }
    }
    if (typeof patch.allowComments === 'boolean') row.allow_comments = patch.allowComments
    if (typeof patch.showDownloadLinks === 'boolean') row.show_download_links = patch.showDownloadLinks
    if (typeof patch.welcomeEnabled === 'boolean') row.welcome_enabled = patch.welcomeEnabled
    if (typeof patch.welcomeMessage === 'string') row.welcome_message = patch.welcomeMessage.slice(0, 500)
    if (typeof patch.embedEnabled === 'boolean') row.embed_enabled = patch.embedEnabled
    if (typeof patch.notifyOnEdit === 'boolean') row.notify_on_edit = patch.notifyOnEdit
    if (patch.password === null) row.password_hash = null
    if (typeof patch.password === 'string') {
      if (patch.password.length < 4 || patch.password.length > 200) {
        throw new ShareError('The link password needs at least 4 characters.', 400)
      }
      row.password_hash = hashSharePassword(patch.password)
    }

    await saveSettings(admin, row)
    return NextResponse.json(await stateFor(admin, row))
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}
