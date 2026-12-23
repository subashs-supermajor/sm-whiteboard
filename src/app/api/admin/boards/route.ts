import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin, recordAdminActivity } from '@/lib/admin/adminAuth'

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { adminClient } = auth

  const query = (request.nextUrl.searchParams.get('query') || '').trim().toLowerCase()
  const workspaceIdFilter = request.nextUrl.searchParams.get('workspaceId')

  try {
    let boardQuery = adminClient
      .from('boards')
      .select('id, workspace_id, owner_id, parent_id, title, slug, template_id, created_at, updated_at')
      .order('created_at', { ascending: false })

    if (workspaceIdFilter) {
      boardQuery = boardQuery.eq('workspace_id', workspaceIdFilter)
    }

    const { data: boards, error: bError } = await boardQuery
    if (bError) throw bError

    // Fetch workspaces for names
    const { data: workspaces } = await adminClient.from('workspaces').select('id, name')
    const wsMap = new Map((workspaces || []).map((w) => [w.id, w.name]))

    // Fetch auth emails
    const { data: authList } = await adminClient.auth.admin.listUsers({ perPage: 1000 })
    const emailMap = new Map((authList?.users || []).map((u) => [u.id, u.email || '']))

    // Count elements per board
    const { data: elements } = await adminClient.from('board_elements').select('board_id')
    const elementCountMap = new Map<string, number>()
    elements?.forEach((el) => {
      elementCountMap.set(el.board_id, (elementCountMap.get(el.board_id) || 0) + 1)
    })

    // Count collaborators per board
    const { data: shares } = await adminClient.from('board_shares').select('board_id')
    const shareCountMap = new Map<string, number>()
    shares?.forEach((s) => {
      shareCountMap.set(s.board_id, (shareCountMap.get(s.board_id) || 0) + 1)
    })

    let results = (boards || []).map((b) => ({
      id: b.id,
      workspaceId: b.workspace_id,
      workspaceName: wsMap.get(b.workspace_id) || 'Workspace',
      ownerId: b.owner_id,
      ownerEmail: emailMap.get(b.owner_id) || 'unknown@user',
      parentId: b.parent_id,
      title: b.title,
      slug: b.slug,
      templateId: b.template_id || 'empty',
      elementCount: elementCountMap.get(b.id) || 0,
      collaboratorCount: shareCountMap.get(b.id) || 0,
      createdAt: b.created_at,
      updatedAt: b.updated_at,
    }))

    if (query) {
      results = results.filter(
        (b) =>
          b.title.toLowerCase().includes(query) ||
          b.slug.toLowerCase().includes(query) ||
          b.ownerEmail.toLowerCase().includes(query) ||
          (b.workspaceName && b.workspaceName.toLowerCase().includes(query))
      )
    }

    return NextResponse.json({ boards: results })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to list boards' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const { boardId, title, slug } = await request.json()
    if (!boardId) {
      return NextResponse.json({ error: 'Missing boardId parameter' }, { status: 400 })
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() }
    if (title) updates.title = title.trim()
    if (slug) updates.slug = slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')

    const { error: updateError } = await adminClient
      .from('boards')
      .update(updates)
      .eq('id', boardId)

    if (updateError) throw updateError

    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: 'board_updated',
      targetType: 'board',
      targetId: boardId,
      details: updates,
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update board' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const { searchParams } = new URL(request.url)
    const boardId = searchParams.get('boardId')

    if (!boardId) {
      return NextResponse.json({ error: 'Missing boardId parameter' }, { status: 400 })
    }

    const { error: deleteError } = await adminClient
      .from('boards')
      .delete()
      .eq('id', boardId)

    if (deleteError) throw deleteError

    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: 'board_deleted',
      targetType: 'board',
      targetId: boardId,
      details: { deletedBoardId: boardId },
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete board' }, { status: 500 })
  }
}
