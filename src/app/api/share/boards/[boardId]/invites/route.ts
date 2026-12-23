import { NextRequest, NextResponse } from 'next/server'
import { createClient as createPlainClient } from '@supabase/supabase-js'
import { getSupabaseConfig } from '@/lib/supabase/config'
import {
  adminOrThrow,
  canManageBoard,
  createLink,
  currentUser,
  loadSettings,
  saveSettings,
  shareErrorResponse,
  ShareError,
} from '@/lib/sharing/shareServer'
import { appEmailConfigured, sendBoardInviteEmail } from '@/lib/server/inviteEmail'

/**
 * POST   { emails: string[] }  invite editors: records the invitation and
 *        emails each person a sign-in link that opens the board for editing
 * DELETE ?email=...            removes an invitation
 *
 * Emails are sent by Supabase Auth (an invite for new people, a magic link
 * for existing accounts). Supabase's built-in mailer only delivers to the
 * project's team members and a few emails per hour; connect your own SMTP
 * server in Supabase (Authentication → Emails) to invite anyone.
 */

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const MAX_INVITES = 20

type Result = { email: string; status: 'sent' | 'notified' | 'recorded' | 'failed'; message?: string }

async function authorise(boardId: string) {
  const user = await currentUser()
  if (!user) throw new ShareError('Sign in to invite editors.', 401)
  const admin = adminOrThrow()
  if (!(await canManageBoard(admin, user.id, boardId))) {
    throw new ShareError('Only the board owner can invite editors.', 403)
  }
  return { admin, user }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ boardId: string }> }) {
  try {
    const { boardId } = await params
    const { admin, user } = await authorise(boardId)
    const body = (await req.json().catch(() => ({}))) as { emails?: unknown; message?: unknown; role?: unknown }
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 500) : ''
    const inviteRole: 'editor' | 'viewer' = body.role === 'viewer' ? 'viewer' : 'editor'
    const emails = Array.from(
      new Set((Array.isArray(body.emails) ? body.emails : []).filter((e): e is string => typeof e === 'string').map((e) => e.trim().toLowerCase()))
    )
    if (emails.length === 0) throw new ShareError('Enter one or more email addresses.', 400)
    if (emails.length > MAX_INVITES) throw new ShareError(`Invite up to ${MAX_INVITES} people at a time.`, 400)
    const invalid = emails.filter((e) => !EMAIL_RE.test(e))
    if (invalid.length) throw new ShareError(`Not a valid email address: ${invalid.join(', ')}`, 400)
    if (emails.includes((user.email || '').toLowerCase())) throw new ShareError('You already own this board.', 400)

    // Invitations open the board through its editor link
    const settings = await loadSettings(admin, boardId)
    if (!settings.edit_token) {
      settings.edit_token = await createLink(admin, boardId, 'editor', user.id)
      await saveSettings(admin, settings)
    }
    const origin = req.nextUrl.origin
    const redirectTo = `${origin}/share/e/${settings.edit_token}`
    const { data: board } = await admin.from('boards').select('title').eq('id', boardId).maybeSingle()
    const { data: profile } = await admin.from('profiles').select('display_name').eq('id', user.id).maybeSingle()
    const inviter =
      (profile as { display_name?: string | null } | null)?.display_name ||
      (user.user_metadata?.full_name as string) ||
      user.email?.split('@')[0] ||
      'Someone'
    const boardTitle = board?.title || 'a board'
    const ownEmail = appEmailConfigured()

    const config = getSupabaseConfig()
    const mailer =
      config.url && config.anonKey
        ? createPlainClient(config.url, config.anonKey, { auth: { flowType: 'implicit', persistSession: false, autoRefreshToken: false } })
        : null

    const results: Result[] = []
    for (const email of emails) {
      const { data: existing } = await admin
        .from('board_shares')
        .select('id')
        .eq('board_id', boardId)
        .eq('access_type', 'invite')
        .eq('invited_email', email)
        .is('revoked_at', null)
        .maybeSingle()
      if (!existing) {
        const { error } = await admin
          .from('board_shares')
          .insert({ board_id: boardId, role: inviteRole, access_type: 'invite', invited_email: email, invited_by: user.id })
        if (error) {
          results.push({ email, status: 'failed', message: error.message })
          continue
        }
      } else {
        await admin
          .from('board_shares')
          .update({ role: inviteRole })
          .eq('id', existing.id)
      }

      // Someone with an account also sees it at once in their notifications
      const { data: inviteeId } = await admin.rpc('get_user_id_by_email', { p_email: email })
      let notified = false
      if (inviteeId) {
        const row = {
          user_id: inviteeId as string,
          kind: 'board_invite',
          board_id: boardId,
          title: `${inviter} invited you to ${inviteRole === 'viewer' ? 'view' : 'edit'} ${boardTitle}`.slice(0, 200),
          body: message.slice(0, 300),
        }
        const { error: nErr } = await admin.from('user_notifications').insert(row)
        notified = !nErr
      }

      let sendError: string | null = null
      if (ownEmail) {
        // The app's own email: inviter's message and a direct link to the board
        const sent = await sendBoardInviteEmail({
          to: email,
          inviterName: inviter,
          inviterEmail: user.email,
          boardTitle,
          boardUrl: redirectTo,
          message,
        })
        if (!sent.ok) sendError = sent.error
      } else {
        // Not set up yet: Supabase's emails (an invite for new people, a sign-in link otherwise)
        const invite = await admin.auth.admin.inviteUserByEmail(email, {
          redirectTo,
          data: { invited_to_board: board?.title ?? '', invited_by: inviter },
        })
        if (invite.error) {
          const alreadyRegistered = /already|registered|exists/i.test(invite.error.message)
          if (alreadyRegistered && mailer) {
            const otp = await mailer.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo, shouldCreateUser: false } })
            sendError = otp.error?.message ?? null
          } else {
            sendError = invite.error.message
          }
        }
      }
      results.push(
        sendError
          ? {
              email,
              status: notified ? 'notified' : 'recorded',
              message: notified ? `Email not sent (${sendError}), but they got a notification in the app.` : `Email not sent: ${sendError}`,
            }
          : { email, status: 'sent', ...(notified ? { message: 'notified' } : {}) }
      )
    }
    return NextResponse.json({ results, editorLink: settings.edit_token, boardUrl: redirectTo })
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ boardId: string }> }) {
  try {
    const { boardId } = await params
    const { admin } = await authorise(boardId)
    const body = (await req.json().catch(() => ({}))) as { email?: unknown; role?: unknown }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const role = body.role === 'viewer' || body.role === 'editor' ? body.role : null
    if (!EMAIL_RE.test(email)) throw new ShareError('Unknown invitation.', 400)
    if (!role) throw new ShareError('Role must be editor or viewer.', 400)

    const { error } = await admin
      .from('board_shares')
      .update({ role })
      .eq('board_id', boardId)
      .eq('access_type', 'invite')
      .eq('invited_email', email)
      .is('revoked_at', null)
    if (error) throw new ShareError(error.message, 500)
    return NextResponse.json({ ok: true, email, role })
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ boardId: string }> }) {
  try {
    const { boardId } = await params
    const { admin } = await authorise(boardId)
    const email = (req.nextUrl.searchParams.get('email') || '').trim().toLowerCase()
    if (!EMAIL_RE.test(email)) throw new ShareError('Unknown invitation.', 400)
    const { error } = await admin
      .from('board_shares')
      .update({ revoked_at: new Date().toISOString() })
      .eq('board_id', boardId)
      .eq('access_type', 'invite')
      .eq('invited_email', email)
      .is('revoked_at', null)
    if (error) throw new ShareError(error.message, 500)
    return NextResponse.json({ ok: true })
  } catch (err) {
    const { body, status } = shareErrorResponse(err)
    return NextResponse.json(body, { status })
  }
}
