import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/admin/adminAuth'

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) {
    return auth.response
  }

  const { adminClient } = auth

  try {
    // Check if profiles table exists
    const { error: testError } = await adminClient
      .from('profiles')
      .select('id', { count: 'exact', head: true })

    const schemaReady = !testError || testError.code !== 'PGRST205'

    let totalUsers = 0
    let activeUsers = 0
    let suspendedUsers = 0
    let totalWorkspaces = 0
    let totalBoards = 0
    let totalAssets = 0
    let totalStorageBytes = 0
    let recentUsers: any[] = []
    let recentActivity: any[] = []

    // Fetch auth users from GoTrue admin API directly (always available)
    const { data: authUsers } = await adminClient.auth.admin.listUsers({ perPage: 50 })
    const userList = authUsers?.users || []

    if (schemaReady) {
      // 1. User metrics
      const { count: uCount } = await adminClient
        .from('profiles')
        .select('*', { count: 'exact', head: true })
      totalUsers = uCount || userList.length

      const { count: aCount } = await adminClient
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('is_suspended', false)
      activeUsers = aCount || userList.length

      const { count: sCount } = await adminClient
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('is_suspended', true)
      suspendedUsers = sCount || 0

      // 2. Workspaces count
      const { count: wsCount } = await adminClient
        .from('workspaces')
        .select('*', { count: 'exact', head: true })
      totalWorkspaces = wsCount || 0

      // 3. Boards count
      const { count: bCount } = await adminClient
        .from('boards')
        .select('*', { count: 'exact', head: true })
      totalBoards = bCount || 0

      // 4. Assets count & storage bytes
      const { data: assetData } = await adminClient
        .from('board_assets')
        .select('file_size')

      totalAssets = assetData?.length || 0
      totalStorageBytes =
        assetData?.reduce((acc, a) => acc + (Number(a.file_size) || 0), 0) || 0

      // 5. Recent registered profiles
      const { data: recentProfiles } = await adminClient
        .from('profiles')
        .select('id, display_name, avatar_url, app_role, is_suspended, must_change_password, created_at')
        .order('created_at', { ascending: false })
        .limit(6)

      const emailMap = new Map(userList.map((u) => [u.id, u.email || '']))
      const lastSignInMap = new Map(userList.map((u) => [u.id, u.last_sign_in_at || null]))

      recentUsers = (recentProfiles || []).map((p) => ({
        id: p.id,
        email: emailMap.get(p.id) || 'unknown@user',
        displayName: p.display_name,
        avatarUrl: p.avatar_url,
        appRole: p.app_role,
        isSuspended: p.is_suspended,
        mustChangePassword: p.must_change_password,
        suspendedAt: null,
        suspensionReason: null,
        createdAt: p.created_at,
        lastSignInAt: lastSignInMap.get(p.id) || null,
        workspacesCount: 0,
        boardsCount: 0,
      }))

      // 6. Recent admin activity
      const { data: act } = await adminClient
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(8)
      recentActivity = act || []
    } else {
      // Fallback when tables haven't been run yet: populate from auth.users
      totalUsers = userList.length
      activeUsers = userList.length
      recentUsers = userList.slice(0, 6).map((u) => ({
        id: u.id,
        email: u.email || 'unknown@user',
        displayName: u.user_metadata?.full_name || 'Administrator',
        avatarUrl: null,
        appRole: (u.user_metadata?.app_role as any) || 'super_admin',
        isSuspended: false,
        mustChangePassword: false,
        suspendedAt: null,
        suspensionReason: null,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at || null,
        workspacesCount: 0,
        boardsCount: 0,
      }))
    }

    return NextResponse.json({
      schemaReady,
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalWorkspaces,
      totalBoards,
      totalAssets,
      totalStorageBytes,
      recentUsers,
      recentActivity,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch admin stats' }, { status: 500 })
  }
}
