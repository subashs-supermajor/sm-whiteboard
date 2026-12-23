import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin, recordAdminActivity } from '@/lib/admin/adminAuth'

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { adminClient } = auth

  const searchParams = request.nextUrl.searchParams
  const query = (searchParams.get('query') || '').trim().toLowerCase()
  const statusFilter = searchParams.get('status') || 'all' // all, active, suspended, super_admin

  try {
    // Fetch profiles
    let profilesQuery = adminClient
      .from('profiles')
      .select('id, display_name, avatar_url, app_role, is_suspended, must_change_password, suspended_at, suspension_reason, created_at')
      .order('created_at', { ascending: false })

    if (statusFilter === 'active') {
      profilesQuery = profilesQuery.eq('is_suspended', false)
    } else if (statusFilter === 'suspended') {
      profilesQuery = profilesQuery.eq('is_suspended', true)
    } else if (statusFilter === 'super_admin') {
      profilesQuery = profilesQuery.eq('app_role', 'super_admin')
    }

    const { data: profiles, error: pError } = await profilesQuery
    if (pError) throw pError

    // Fetch auth accounts for email & last sign-in
    const { data: authList } = await adminClient.auth.admin.listUsers({ perPage: 1000 })
    const authMap = new Map((authList?.users || []).map((u) => [u.id, u]))

    // Fetch workspace & board counts per owner
    const { data: wsData } = await adminClient.from('workspaces').select('owner_id')
    const { data: boardData } = await adminClient.from('boards').select('owner_id')

    const wsCountMap = new Map<string, number>()
    const boardCountMap = new Map<string, number>()

    wsData?.forEach((w) => {
      wsCountMap.set(w.owner_id, (wsCountMap.get(w.owner_id) || 0) + 1)
    })
    boardData?.forEach((b) => {
      boardCountMap.set(b.owner_id, (boardCountMap.get(b.owner_id) || 0) + 1)
    })

    let users = (profiles || []).map((p) => {
      const authUser = authMap.get(p.id)
      return {
        id: p.id,
        email: authUser?.email || 'unknown@user',
        displayName: p.display_name,
        avatarUrl: p.avatar_url,
        appRole: p.app_role,
        isSuspended: p.is_suspended,
        mustChangePassword: p.must_change_password,
        suspendedAt: p.suspended_at,
        suspensionReason: p.suspension_reason,
        createdAt: p.created_at,
        lastSignInAt: authUser?.last_sign_in_at || null,
        workspacesCount: wsCountMap.get(p.id) || 0,
        boardsCount: boardCountMap.get(p.id) || 0,
      }
    })

    if (query) {
      users = users.filter(
        (u) =>
          u.email.toLowerCase().includes(query) ||
          (u.displayName && u.displayName.toLowerCase().includes(query))
      )
    }

    return NextResponse.json({ users })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to list users' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const body = await request.json()
    const { userId, isSuspended, suspensionReason, appRole, displayName, mustChangePassword } = body

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId parameter' }, { status: 400 })
    }

    // Safety guard: prevent demoting or suspending oneself if only active super admin
    if (appRole && appRole !== 'super_admin') {
      const { data: superAdmins } = await adminClient
        .from('profiles')
        .select('id')
        .eq('app_role', 'super_admin')
        .eq('is_suspended', false)

      if (superAdmins && superAdmins.length <= 1 && superAdmins[0].id === userId) {
        return NextResponse.json(
          { error: 'Cannot demote the only active Super Administrator in the system.' },
          { status: 400 }
        )
      }
    }

    if (isSuspended === true && userId === admin.user.id) {
      return NextResponse.json(
        { error: 'Cannot suspend your own Super Administrator account.' },
        { status: 400 }
      )
    }

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    }

    if (typeof isSuspended === 'boolean') {
      updates.is_suspended = isSuspended
      updates.suspended_at = isSuspended ? new Date().toISOString() : null
      updates.suspension_reason = isSuspended ? (suspensionReason || 'Suspended by Super Administrator') : null
    }

    if (appRole) {
      updates.app_role = appRole
    }

    if (typeof displayName === 'string') {
      updates.display_name = displayName.trim()
    }

    if (typeof mustChangePassword === 'boolean') {
      updates.must_change_password = mustChangePassword
    }

    const { error: updateError } = await adminClient
      .from('profiles')
      .update(updates)
      .eq('id', userId)

    if (updateError) throw updateError

    // Record administrative activity
    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: isSuspended ? 'user_suspended' : isSuspended === false ? 'user_reactivated' : 'user_updated',
      targetType: 'user',
      targetId: userId,
      details: updates,
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update user' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId parameter' }, { status: 400 })
    }

    if (userId === admin.user.id) {
      return NextResponse.json({ error: 'Cannot delete your own administrator account.' }, { status: 400 })
    }

    // Check if target is last super_admin
    const { data: targetProfile } = await adminClient
      .from('profiles')
      .select('app_role')
      .eq('id', userId)
      .single()

    if (targetProfile?.app_role === 'super_admin') {
      const { data: allAdmins } = await adminClient
        .from('profiles')
        .select('id')
        .eq('app_role', 'super_admin')
        .eq('is_suspended', false)

      if (allAdmins && allAdmins.length <= 1) {
        return NextResponse.json(
          { error: 'Cannot delete the only Super Administrator in the system.' },
          { status: 400 }
        )
      }
    }

    // Delete user via auth admin API (cascades profiles and owned records)
    const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(userId)
    if (deleteAuthError) throw deleteAuthError

    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: 'user_deleted',
      targetType: 'user',
      targetId: userId,
      details: { deletedUserId: userId },
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete user' }, { status: 500 })
  }
}
