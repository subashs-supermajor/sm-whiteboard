import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/admin/adminAuth'

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) {
    return auth.response
  }

  const { adminClient } = auth

  try {
    // 1. Fetch auth users
    const { data: authList, error: authError } = await adminClient.auth.admin.listUsers({ perPage: 200 })
    if (authError) throw authError

    const authUsers = authList?.users || []
    const authMap = new Map(authUsers.map((u) => [u.id, u]))

    // 2. Fetch profiles
    const { data: profiles, error: profError } = await adminClient
      .from('profiles')
      .select('id, display_name, avatar_url, app_role, is_suspended, updated_at, created_at')
    if (profError) throw profError

    const profMap = new Map((profiles || []).map((p) => [p.id, p]))

    // 3. Fetch recent activity from user_activity_logs (last 48 hours)
    const since48h = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
    const { data: recentLogs } = await adminClient
      .from('user_activity_logs')
      .select('actor_id, actor_email, action, target_title, target_type, created_at')
      .gte('created_at', since48h)
      .order('created_at', { ascending: false })

    const lastActivityMap = new Map<string, { action: string; target: string; time: number }>()
    if (recentLogs) {
      for (const log of recentLogs) {
        const userId = log.actor_id
        if (userId && !lastActivityMap.has(userId)) {
          lastActivityMap.set(userId, {
            action: formatActionName(log.action, log.target_type),
            target: log.target_title || '',
            time: new Date(log.created_at).getTime(),
          })
        }
      }
    }

    const now = Date.now()
    const activeList = authUsers.map((u) => {
      const p = profMap.get(u.id)
      const lastAct = lastActivityMap.get(u.id)
      const signInTime = u.last_sign_in_at ? new Date(u.last_sign_in_at).getTime() : 0
      const profUpdateTime = p?.updated_at ? new Date(p.updated_at).getTime() : 0
      const activityTime = lastAct?.time || 0

      // Most recent activity across logs, sign-in, and profile
      const mostRecentTime = Math.max(signInTime, profUpdateTime, activityTime)
      const diffMs = now - mostRecentTime
      const isOnline = diffMs >= 0 && diffMs <= 15 * 60 * 1000 // Within 15 minutes
      const isActiveToday = diffMs >= 0 && diffMs <= 24 * 60 * 60 * 1000

      let status: 'online' | 'active_today' | 'offline' = 'offline'
      if (isOnline) status = 'online'
      else if (isActiveToday) status = 'active_today'

      const displayName =
        p?.display_name ||
        (u.user_metadata?.full_name as string) ||
        (u.user_metadata?.name as string) ||
        u.email?.split('@')[0] ||
        'User'

      return {
        id: u.id,
        email: u.email || 'unknown',
        displayName,
        avatarUrl: p?.avatar_url || (u.user_metadata?.avatar_url as string) || null,
        appRole: p?.app_role || 'member',
        isSuspended: p?.is_suspended || false,
        lastActiveAt: mostRecentTime > 0 ? new Date(mostRecentTime).toISOString() : null,
        lastActiveDiffMs: mostRecentTime > 0 ? diffMs : Infinity,
        lastAction: lastAct ? `${lastAct.action} ${lastAct.target ? `"${lastAct.target}"` : ''}`.trim() : (signInTime > 0 ? 'Signed in' : 'Joined'),
        status,
        relativeTime: mostRecentTime > 0 ? formatRelative(diffMs) : 'Never',
      }
    })

    // Sort: Online first, then recently active, then alphabetical
    activeList.sort((a, b) => {
      if (a.status === 'online' && b.status !== 'online') return -1
      if (b.status === 'online' && a.status !== 'online') return 1
      return a.lastActiveDiffMs - b.lastActiveDiffMs
    })

    const onlineCount = activeList.filter((u) => u.status === 'online').length
    const activeTodayCount = activeList.filter((u) => u.status === 'active_today' || u.status === 'online').length

    return NextResponse.json({
      success: true,
      onlineCount,
      activeTodayCount,
      totalUsers: activeList.length,
      users: activeList,
    })
  } catch (error: any) {
    console.error('[admin/active-users] Error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to query active users.' },
      { status: 500 }
    )
  }
}

function formatActionName(action: string, targetType?: string): string {
  switch (action) {
    case 'signed_in':
      return 'Active session'
    case 'board_created':
      return 'Created board'
    case 'board_renamed':
      return 'Renamed board'
    case 'board_deleted':
      return 'Deleted board'
    case 'card_added':
      return 'Added card'
    case 'card_deleted':
      return 'Deleted card'
    case 'workspace_exported':
      return 'Exported workspace'
    default:
      return targetType ? `Updated ${targetType}` : 'Active on board'
  }
}

function formatRelative(diffMs: number): string {
  const seconds = Math.floor(diffMs / 1000)
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}
