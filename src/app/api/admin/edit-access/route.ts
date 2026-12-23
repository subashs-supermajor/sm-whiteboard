/**
 * POST /api/admin/edit-access { workspaceId, on }: a super admin switched
 * "Edit as admin" on or off in a workspace they do not belong to. Recorded
 * in the audit log, so changes made to other people's work can be traced.
 */
import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin, recordAdminActivity } from '@/lib/admin/adminAuth'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  const body = (await request.json().catch(() => null)) as { workspaceId?: unknown; on?: unknown } | null
  const workspaceId = typeof body?.workspaceId === 'string' ? body.workspaceId : ''
  if (!/^[0-9a-f-]{36}$/i.test(workspaceId) || typeof body?.on !== 'boolean') {
    return NextResponse.json({ error: 'workspaceId and on are required' }, { status: 400 })
  }

  const { data: ws } = await adminClient.from('workspaces').select('name, owner_id').eq('id', workspaceId).maybeSingle()
  if (!ws) return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })

  await recordAdminActivity({
    actorId: admin.user.id,
    actorEmail: admin.user.email,
    action: body.on ? 'admin_edit_access_on' : 'admin_edit_access_off',
    targetType: 'workspace',
    targetId: workspaceId,
    details: { workspaceName: (ws as { name?: string }).name, ownerId: (ws as { owner_id?: string }).owner_id },
    ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null,
  })
  return NextResponse.json({ ok: true })
}
