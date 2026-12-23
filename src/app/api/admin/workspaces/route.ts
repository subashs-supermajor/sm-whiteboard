import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin, recordAdminActivity } from '@/lib/admin/adminAuth'

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { adminClient } = auth

  const query = (request.nextUrl.searchParams.get('query') || '').trim().toLowerCase()

  try {
    const { data: workspaces, error: wError } = await adminClient
      .from('workspaces')
      .select('id, name, slug, owner_id, created_at, updated_at')
      .order('created_at', { ascending: false })

    if (wError) throw wError

    // Fetch owner profiles
    const { data: profiles } = await adminClient
      .from('profiles')
      .select('id, display_name')
    const profileMap = new Map((profiles || []).map((p) => [p.id, p.display_name]))

    // Fetch auth emails
    const { data: authList } = await adminClient.auth.admin.listUsers({ perPage: 1000 })
    const emailMap = new Map((authList?.users || []).map((u) => [u.id, u.email || '']))

    // Count members per workspace
    const { data: members } = await adminClient
      .from('workspace_members')
      .select('workspace_id')
    const memberCountMap = new Map<string, number>()
    members?.forEach((m) => {
      memberCountMap.set(m.workspace_id, (memberCountMap.get(m.workspace_id) || 0) + 1)
    })

    // Count boards per workspace
    const { data: boards } = await adminClient
      .from('boards')
      .select('workspace_id')
    const boardCountMap = new Map<string, number>()
    boards?.forEach((b) => {
      boardCountMap.set(b.workspace_id, (boardCountMap.get(b.workspace_id) || 0) + 1)
    })

    let results = (workspaces || []).map((w) => ({
      id: w.id,
      name: w.name,
      slug: w.slug,
      ownerId: w.owner_id,
      ownerName: profileMap.get(w.owner_id) || 'Unknown',
      ownerEmail: emailMap.get(w.owner_id) || 'unknown@user',
      memberCount: memberCountMap.get(w.id) || 1,
      boardCount: boardCountMap.get(w.id) || 0,
      createdAt: w.created_at,
      updatedAt: w.updated_at,
    }))

    if (query) {
      results = results.filter(
        (w) =>
          w.name.toLowerCase().includes(query) ||
          w.slug.toLowerCase().includes(query) ||
          w.ownerEmail.toLowerCase().includes(query)
      )
    }

    return NextResponse.json({ workspaces: results })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to list workspaces' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const { workspaceId, name, slug } = await request.json()
    if (!workspaceId) {
      return NextResponse.json({ error: 'Missing workspaceId parameter' }, { status: 400 })
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() }
    if (name) updates.name = name.trim()
    if (slug) updates.slug = slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')

    const { error: updateError } = await adminClient
      .from('workspaces')
      .update(updates)
      .eq('id', workspaceId)

    if (updateError) throw updateError

    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: 'workspace_updated',
      targetType: 'workspace',
      targetId: workspaceId,
      details: updates,
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update workspace' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const { searchParams } = new URL(request.url)
    const workspaceId = searchParams.get('workspaceId')

    if (!workspaceId) {
      return NextResponse.json({ error: 'Missing workspaceId parameter' }, { status: 400 })
    }

    const { error: deleteError } = await adminClient
      .from('workspaces')
      .delete()
      .eq('id', workspaceId)

    if (deleteError) throw deleteError

    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: 'workspace_deleted',
      targetType: 'workspace',
      targetId: workspaceId,
      details: { deletedWorkspaceId: workspaceId },
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete workspace' }, { status: 500 })
  }
}
