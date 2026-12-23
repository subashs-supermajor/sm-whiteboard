import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import {
  INVITE_SETUP_HINT,
  InviteSetupError,
  isInviteSetupMissing,
  notifyInvitee,
  type InviteRow,
} from '@/lib/server/workspaceInvites'

export const dynamic = 'force-dynamic'

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createAdminClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

async function authedUser() {
  const supabase = await createClient()
  if (!supabase) return { supabase: null, user: null }
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

/** GET /api/workspaces/[id]/members — list all members + pending invites */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: workspaceId } = await params
  const { supabase, user } = await authedUser()
  if (!supabase || !user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  // Must be a member of this workspace
  const { data: myMembership } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single()

  if (!myMembership) return NextResponse.json({ error: 'You are not in this workspace.' }, { status: 403 })

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 })

  // Fetch members with profile info
  const { data: members, error: membersErr } = await admin
    .from('workspace_members')
    .select('id, user_id, role, created_at, profiles(display_name, avatar_url)')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true })

  if (membersErr) return NextResponse.json({ error: membersErr.message }, { status: 500 })

  // Fetch workspace to get owner_id
  const { data: ws } = await admin
    .from('workspaces')
    .select('owner_id')
    .eq('id', workspaceId)
    .single()

  // Get emails from auth.users for each member
  const memberList = []
  for (const m of members ?? []) {
    let email = ''
    try {
      const { data: authUser } = await admin.auth.admin.getUserById(m.user_id as string)
      email = authUser?.user?.email ?? ''
    } catch { /* ignore */ }
    const profile = m.profiles as { display_name?: string; avatar_url?: string } | null
    memberList.push({
      id: m.id,
      userId: m.user_id,
      role: m.role,
      displayName: profile?.display_name ?? email.split('@')[0] ?? 'User',
      avatarUrl: profile?.avatar_url ?? null,
      email,
      isOwner: m.user_id === ws?.owner_id,
      isCurrentUser: m.user_id === user.id,
      joinedAt: m.created_at,
    })
  }

  // Fetch pending invites (only for owner/admin)
  let pendingInvites: Array<{
    id: string
    email: string
    role: string
    invitedAt: string
    expiresAt: string
  }> = []
  if (myMembership.role === 'owner' || myMembership.role === 'admin') {
    const { data: invites } = await admin
      .from('workspace_invites')
      .select('id, invited_email, role, created_at, expires_at')
      .eq('workspace_id', workspaceId)
      .is('accepted_at', null)
      .is('revoked_at', null)
      .is('declined_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })

    pendingInvites = (invites ?? []).map((inv) => ({
      id: inv.id,
      email: inv.invited_email,
      role: inv.role,
      invitedAt: inv.created_at,
      expiresAt: inv.expires_at,
    }))
  }

  return NextResponse.json({
    members: memberList,
    pendingInvites,
    myRole: myMembership.role,
  })
}

/** POST /api/workspaces/[id]/members — invite a user by email */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: workspaceId } = await params
  const { supabase, user } = await authedUser()
  if (!supabase || !user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  // Must be owner or admin
  const { data: myMembership } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single()

  if (!myMembership || !['owner', 'admin'].includes(myMembership.role)) {
    return NextResponse.json({ error: 'Only the owner or an admin can invite.' }, { status: 403 })
  }

  const body = (await req.json().catch(() => ({}))) as { email?: string; role?: string }
  const email = (body.email ?? '').trim().toLowerCase()
  const role = body.role ?? 'member'

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email.' }, { status: 400 })
  }
  if (!['member', 'viewer'].includes(role)) {
    return NextResponse.json({ error: 'Pick Can edit or Can view.' }, { status: 400 })
  }

  // Cannot invite yourself
  const { data: { user: authUser } } = await supabase.auth.getUser()
  if (authUser?.email?.toLowerCase() === email) {
    return NextResponse.json({ error: 'You are already in this workspace.' }, { status: 400 })
  }

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 })

  // Invites cannot be answered until the invite database update is installed
  const { error: setupErr } = await admin.from('user_notifications').select('workspace_id, invite_id').limit(1)
  const { error: setupErr2 } = await admin.from('workspace_invites').select('declined_at').limit(1)
  if (isInviteSetupMissing(setupErr) || isInviteSetupMissing(setupErr2)) {
    return NextResponse.json({ error: INVITE_SETUP_HINT }, { status: 503 })
  }

  // Look up the user by email
  const { data: inviteeId } = await admin.rpc('get_user_id_by_email', { p_email: email })

  if (inviteeId) {
    const { data: existing } = await admin
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', inviteeId as string)
      .maybeSingle()
    if (existing) {
      return NextResponse.json({ error: 'Already a member.' }, { status: 409 })
    }
  }

  // One invite per (workspace, email): a new one replaces any earlier one
  await admin
    .from('workspace_invites')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('invited_email', email)

  const { data: invite, error: inviteErr } = await admin
    .from('workspace_invites')
    .insert({ workspace_id: workspaceId, invited_email: email, role, invited_by: user.id })
    .select('id, workspace_id, invited_email, role, invited_by, expires_at, accepted_at, revoked_at, token')
    .single()

  if (inviteErr || !invite) {
    return NextResponse.json({ error: 'Could not send the invite. Try again.' }, { status: 500 })
  }

  const inviteLink = `${new URL(req.url).origin}/workspace-invite?token=${invite.token}`

  // Already has an account: the invite shows in their notifications right away
  if (inviteeId) {
    try {
      await notifyInvitee(admin, invite as InviteRow, inviteeId as string)
    } catch (err) {
      if (!(err instanceof InviteSetupError)) throw err
      await admin.from('workspace_invites').delete().eq('id', (invite as InviteRow).id)
      return NextResponse.json({ error: err.message }, { status: 503 })
    }
    return NextResponse.json({
      status: 'invited',
      message: `Invite sent to ${email}.`,
      inviteLink,
    })
  }

  return NextResponse.json({
    status: 'invited',
    message: `${email} has no account yet. Send them this link.`,
    inviteLink,
  })
}

/** DELETE /api/workspaces/[id]/members — revoke a pending invite by id (passed as ?inviteId=) */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: workspaceId } = await params
  const { supabase, user } = await authedUser()
  if (!supabase || !user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const inviteId = new URL(req.url).searchParams.get('inviteId')
  if (!inviteId) return NextResponse.json({ error: 'Invite not found.' }, { status: 400 })

  const { data: myMembership } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single()

  if (!myMembership || !['owner', 'admin'].includes(myMembership.role)) {
    return NextResponse.json({ error: 'Only the owner or an admin can cancel invites.' }, { status: 403 })
  }

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 })

  await admin
    .from('workspace_invites')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', inviteId)
    .eq('workspace_id', workspaceId)

  return NextResponse.json({ ok: true })
}
