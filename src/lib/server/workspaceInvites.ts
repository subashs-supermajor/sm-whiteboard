/**
 * Server-only helpers for workspace invites and their notifications.
 * Uses the service role, so call these only from API routes after
 * checking who the signed-in user is.
 */
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'

export function adminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createAdminClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

export interface InviteRow {
  id: string
  workspace_id: string
  invited_email: string
  role: string
  invited_by: string
  expires_at: string
  accepted_at: string | null
  revoked_at: string | null
  declined_at?: string | null
}

const INVITE_COLUMNS = 'id, workspace_id, invited_email, role, invited_by, expires_at, accepted_at, revoked_at, declined_at'

const ROLE_TEXT: Record<string, string> = { member: 'Can edit', viewer: 'Can view', admin: 'Admin' }

async function displayName(admin: SupabaseClient, userId: string, fallbackEmail?: string | null) {
  const { data } = await admin.from('profiles').select('display_name').eq('id', userId).maybeSingle()
  const name = (data as { display_name?: string | null } | null)?.display_name
  return name || fallbackEmail?.split('@')[0] || 'Someone'
}

async function workspaceName(admin: SupabaseClient, workspaceId: string) {
  const { data } = await admin.from('workspaces').select('name').eq('id', workspaceId).maybeSingle()
  return (data as { name?: string } | null)?.name || 'a workspace'
}

/** Puts "X invited you to Y" in the invited person's notification list (once per invite) */
export async function notifyInvitee(admin: SupabaseClient, invite: InviteRow, inviteeId: string) {
  const { data: existing } = await admin
    .from('user_notifications')
    .select('id')
    .eq('user_id', inviteeId)
    .eq('invite_id', invite.id)
    .limit(1)
  if (existing && existing.length > 0) return

  const [inviter, wsName] = await Promise.all([
    displayName(admin, invite.invited_by),
    workspaceName(admin, invite.workspace_id),
  ])
  const { error } = await admin.from('user_notifications').insert({
    user_id: inviteeId,
    kind: 'workspace_invite',
    workspace_id: invite.workspace_id,
    invite_id: invite.id,
    title: `${inviter} invited you to ${wsName}`.slice(0, 200),
    body: ROLE_TEXT[invite.role] ?? invite.role,
  })
  if (isInviteSetupMissing(error)) throw new InviteSetupError()
}

/** Invites sent to this email (also before the account existed) appear in the notification list */
export async function notifyPendingInvitesFor(admin: SupabaseClient, userId: string, email: string) {
  const { data } = await admin
    .from('workspace_invites')
    .select(INVITE_COLUMNS)
    .eq('invited_email', email.toLowerCase())
    .is('accepted_at', null)
    .is('revoked_at', null)
    .is('declined_at', null)
    .gt('expires_at', new Date().toISOString())
  for (const inv of (data ?? []) as InviteRow[]) {
    await notifyInvitee(admin, inv, userId)
  }
}

export type InviteCheck =
  | { ok: true; invite: InviteRow }
  | { ok: false; status: number; error: string; workspaceId?: string }

/** Is this invite still open, and is it for this signed-in person? */
export function checkInvite(invite: InviteRow | null, userEmail: string | null | undefined): InviteCheck {
  if (!invite) return { ok: false, status: 404, error: 'Invite no longer exists.' }
  if (invite.accepted_at) {
    return { ok: false, status: 409, error: 'Already accepted.', workspaceId: invite.workspace_id }
  }
  if (invite.revoked_at) return { ok: false, status: 410, error: 'Invite was cancelled.' }
  if (invite.declined_at) return { ok: false, status: 410, error: 'Invite was declined.' }
  if (new Date(invite.expires_at) < new Date()) return { ok: false, status: 410, error: 'Invite has expired.' }
  if ((userEmail ?? '').toLowerCase() !== invite.invited_email) {
    return { ok: false, status: 403, error: `This invite was sent to ${invite.invited_email}. Sign in with that account to accept it.` }
  }
  return { ok: true, invite }
}

export const INVITE_SETUP_HINT =
  'Invites are not set up yet. Run supabase/workspace_invite_notifications_2026-11-26.sql in Supabase.'

/** The database is missing a column or value the invite feature adds */
export function isInviteSetupMissing(error: { message?: string; code?: string } | null | undefined): boolean {
  if (!error) return false
  return error.code === '42703' || error.code === '23514' || /declined_at|workspace_id|invite_id|kind_check/i.test(error.message ?? '')
}

export class InviteSetupError extends Error {
  constructor() {
    super(INVITE_SETUP_HINT)
  }
}

export async function getInviteBy(admin: SupabaseClient, column: 'id' | 'token', value: string) {
  const { data, error } = await admin.from('workspace_invites').select(INVITE_COLUMNS).eq(column, value).maybeSingle()
  if (isInviteSetupMissing(error)) throw new InviteSetupError()
  return (data as InviteRow | null) ?? null
}

/** The invite's own notification is answered: mark it read */
async function closeInviteNotification(admin: SupabaseClient, inviteId: string, userId: string) {
  await admin
    .from('user_notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('invite_id', inviteId)
    .eq('user_id', userId)
    .eq('kind', 'workspace_invite')
    .is('read_at', null)
}

/** Joins the workspace and tells the person who sent the invite */
export async function acceptInvite(
  admin: SupabaseClient,
  invite: InviteRow,
  user: { id: string; email?: string | null }
): Promise<{ ok: true; workspaceName: string } | { ok: false; error: string }> {
  const { data: existing } = await admin
    .from('workspace_members')
    .select('id')
    .eq('workspace_id', invite.workspace_id)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!existing) {
    const { error } = await admin
      .from('workspace_members')
      .insert({ workspace_id: invite.workspace_id, user_id: user.id, role: invite.role })
    if (error) return { ok: false, error: error.message }
  }

  await admin.from('workspace_invites').update({ accepted_at: new Date().toISOString() }).eq('id', invite.id)
  await closeInviteNotification(admin, invite.id, user.id)

  const [who, wsName] = await Promise.all([
    displayName(admin, user.id, user.email),
    workspaceName(admin, invite.workspace_id),
  ])
  await admin.from('user_notifications').insert({
    user_id: invite.invited_by,
    kind: 'workspace_invite_accepted',
    workspace_id: invite.workspace_id,
    invite_id: invite.id,
    title: `${who} joined ${wsName}`.slice(0, 200),
    body: ROLE_TEXT[invite.role] ?? invite.role,
  })
  return { ok: true, workspaceName: wsName }
}

/** Turns the invite down and tells the person who sent it */
export async function declineInvite(admin: SupabaseClient, invite: InviteRow, user: { id: string; email?: string | null }) {
  await admin.from('workspace_invites').update({ declined_at: new Date().toISOString() }).eq('id', invite.id)
  await closeInviteNotification(admin, invite.id, user.id)

  const [who, wsName] = await Promise.all([
    displayName(admin, user.id, user.email),
    workspaceName(admin, invite.workspace_id),
  ])
  await admin.from('user_notifications').insert({
    user_id: invite.invited_by,
    kind: 'workspace_invite_declined',
    workspace_id: invite.workspace_id,
    invite_id: invite.id,
    title: `${who} declined your invite to ${wsName}`.slice(0, 200),
    body: '',
  })
}
