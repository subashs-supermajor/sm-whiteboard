import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/admin/adminAuth'

/**
 * Activity for Super Admins: admin actions (admin_audit_logs) and what every
 * user does in the app (user_activity_logs), newest first.
 *
 * Query: source=all|admin|user, action, targetType, actor (email contains),
 *        limit (max 500)
 */
export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { adminClient } = auth

  const searchParams = request.nextUrl.searchParams
  const source = searchParams.get('source') || 'all'
  const actionFilter = searchParams.get('action')
  const targetTypeFilter = searchParams.get('targetType')
  const actorFilter = (searchParams.get('actor') || '').trim()
  const limit = Math.min(Number(searchParams.get('limit')) || 50, 500)

  try {
    const logs: Record<string, unknown>[] = []
    let userLogAvailable = true

    if (source === 'all' || source === 'admin') {
      let query = adminClient
        .from('admin_audit_logs')
        .select('id, actor_id, actor_email, action, target_type, target_id, details, ip_address, created_at')
        .order('created_at', { ascending: false })
        .limit(limit)
      if (actionFilter) query = query.eq('action', actionFilter)
      if (targetTypeFilter) query = query.eq('target_type', targetTypeFilter)
      if (actorFilter) query = query.ilike('actor_email', `%${actorFilter}%`)
      const { data, error } = await query
      if (error) throw error
      for (const l of data || []) {
        logs.push({
          id: l.id,
          actorId: l.actor_id,
          actorEmail: l.actor_email || 'System Admin',
          action: l.action,
          targetType: l.target_type,
          targetId: l.target_id,
          targetTitle: null,
          details: l.details || {},
          ipAddress: l.ip_address,
          createdAt: l.created_at,
          source: 'admin',
        })
      }
    }

    if (source === 'all' || source === 'user') {
      let query = adminClient
        .from('user_activity_logs')
        .select('id, actor_id, actor_email, action, target_type, target_id, target_title, details, created_at')
        .order('created_at', { ascending: false })
        .limit(limit)
      if (actionFilter) query = query.eq('action', actionFilter)
      if (targetTypeFilter) query = query.eq('target_type', targetTypeFilter)
      if (actorFilter) query = query.ilike('actor_email', `%${actorFilter}%`)
      const { data, error } = await query
      if (error) {
        // Table not created yet (migration 20261125000000_user_activity_logs.sql)
        if (error.code === 'PGRST205' || error.code === '42P01') userLogAvailable = false
        else throw error
      }
      for (const l of data || []) {
        logs.push({
          id: l.id,
          actorId: l.actor_id,
          actorEmail: l.actor_email || 'Unknown user',
          action: l.action,
          targetType: l.target_type || 'app',
          targetId: l.target_id,
          targetTitle: l.target_title,
          details: l.details || {},
          ipAddress: null,
          createdAt: l.created_at,
          source: 'user',
        })
      }
    }

    logs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    return NextResponse.json({ logs: logs.slice(0, limit), userLogAvailable })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch activity' }, { status: 500 })
  }
}
