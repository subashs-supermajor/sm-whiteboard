import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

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

/** PATCH /api/workspaces/[id]/members/[memberId] — change a member's role */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  const { id: workspaceId, memberId } = await params
  const { supabase, user } = await authedUser()
  if (!supabase || !user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { role?: string }
  const newRole = body.role

  if (!newRole || !['member', 'viewer', 'admin'].includes(newRole)) {
    return NextResponse.json({ error: 'Pick Can edit or Can view.' }, { status: 400 })
  }

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 })

  // Check the caller's role
  const { data: myMembership } = await admin
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single()

  if (!myMembership || !['owner', 'admin'].includes(myMembership.role)) {
    return NextResponse.json({ error: 'Only the owner or an admin can change access.' }, { status: 403 })
  }

  // Get the target member
  const { data: target } = await admin
    .from('workspace_members')
    .select('id, user_id, role')
    .eq('id', memberId)
    .eq('workspace_id', workspaceId)
    .single()

  if (!target) return NextResponse.json({ error: 'Member not found.' }, { status: 404 })

  // Cannot change the owner's role
  const { data: ws } = await admin.from('workspaces').select('owner_id').eq('id', workspaceId).single()
  if (target.user_id === ws?.owner_id) {
    return NextResponse.json({ error: 'The owner\'s access can\'t be changed.' }, { status: 400 })
  }

  // Admin can only manage member/viewer; only owner can grant/revoke admin
  if (newRole === 'admin' && myMembership.role !== 'owner') {
    return NextResponse.json({ error: 'Only the owner can make someone admin.' }, { status: 403 })
  }
  if (target.role === 'admin' && myMembership.role !== 'owner') {
    return NextResponse.json({ error: 'Only the owner can change an admin.' }, { status: 403 })
  }

  const { error } = await admin
    .from('workspace_members')
    .update({ role: newRole })
    .eq('id', memberId)
    .eq('workspace_id', workspaceId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, role: newRole })
}

/** DELETE /api/workspaces/[id]/members/[memberId] — remove a member */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  const { id: workspaceId, memberId } = await params
  const { supabase, user } = await authedUser()
  if (!supabase || !user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 })

  // Check caller's role
  const { data: myMembership } = await admin
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single()

  // Get the target member
  const { data: target } = await admin
    .from('workspace_members')
    .select('id, user_id, role')
    .eq('id', memberId)
    .eq('workspace_id', workspaceId)
    .single()

  if (!target) return NextResponse.json({ error: 'Member not found.' }, { status: 404 })

  const isSelf = target.user_id === user.id

  // Allow removing yourself (leave workspace), or owner/admin removing others
  if (!isSelf) {
    if (!myMembership || !['owner', 'admin'].includes(myMembership.role)) {
      return NextResponse.json({ error: 'Only the owner or an admin can remove people.' }, { status: 403 })
    }
  }

  // Cannot remove the owner
  const { data: ws } = await admin.from('workspaces').select('owner_id').eq('id', workspaceId).single()
  if (target.user_id === ws?.owner_id) {
    return NextResponse.json({ error: 'The owner can\'t be removed.' }, { status: 400 })
  }

  // Admin cannot remove another admin (owner only)
  if (target.role === 'admin' && myMembership?.role !== 'owner' && !isSelf) {
    return NextResponse.json({ error: 'Only the owner can remove an admin.' }, { status: 403 })
  }

  const { error } = await admin
    .from('workspace_members')
    .delete()
    .eq('id', memberId)
    .eq('workspace_id', workspaceId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
