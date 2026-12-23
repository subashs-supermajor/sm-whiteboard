/**
 * Answering a workspace invite.
 *  GET  /api/workspace-invite?token=...          — accept from the invite link
 *  POST /api/workspace-invite { inviteId, action } — accept or decline from a notification
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  acceptInvite,
  adminClient,
  checkInvite,
  declineInvite,
  getInviteBy,
  InviteSetupError,
} from '@/lib/server/workspaceInvites'

export const dynamic = 'force-dynamic'

async function signedInUser() {
  const supabase = await createClient()
  if (!supabase) return null
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

function setupReply(err: unknown) {
  if (err instanceof InviteSetupError) return NextResponse.json({ error: err.message }, { status: 503 })
  throw err
}

export async function GET(req: NextRequest) {
  const token = new URL(req.url).searchParams.get('token')
  if (!token) return NextResponse.json({ error: 'Invite link is broken.' }, { status: 400 })

  const user = await signedInUser()
  if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 })

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 })

  try {
    const check = checkInvite(await getInviteBy(admin, 'token', token), user.email)
    if (!check.ok) return NextResponse.json({ error: check.error, workspaceId: check.workspaceId }, { status: check.status })

    const result = await acceptInvite(admin, check.invite, user)
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 })

    return NextResponse.json({
      ok: true,
      workspaceId: check.invite.workspace_id,
      workspaceName: result.workspaceName,
      role: check.invite.role,
    })
  } catch (err) {
    return setupReply(err)
  }
}

export async function POST(req: NextRequest) {
  const user = await signedInUser()
  if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { inviteId?: string; action?: string }
  if (!body.inviteId || (body.action !== 'accept' && body.action !== 'decline')) {
    return NextResponse.json({ error: 'Invite not found.' }, { status: 400 })
  }

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 })

  try {
    const check = checkInvite(await getInviteBy(admin, 'id', body.inviteId), user.email)
    if (!check.ok) return NextResponse.json({ error: check.error, workspaceId: check.workspaceId }, { status: check.status })

    if (body.action === 'decline') {
      await declineInvite(admin, check.invite, user)
      return NextResponse.json({ ok: true, declined: true })
    }

    const result = await acceptInvite(admin, check.invite, user)
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 })
    return NextResponse.json({
      ok: true,
      workspaceId: check.invite.workspace_id,
      workspaceName: result.workspaceName,
      role: check.invite.role,
    })
  } catch (err) {
    return setupReply(err)
  }
}
