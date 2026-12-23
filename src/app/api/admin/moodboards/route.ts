import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin, recordAdminActivity } from '@/lib/admin/adminAuth'
import { selectAllRows } from '@/lib/server/selectAllRows'

function extractElementSummary(type: string, content: any): string {
  if (!content || typeof content !== 'object') return ''
  if (type === 'note' || type === 'heading') {
    const raw = content.title || content.text || content.html || ''
    return String(raw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140)
  }
  if (type === 'todo') {
    const title = content.title || 'Checklist'
    const count = Array.isArray(content.items) ? content.items.length : 0
    return `${title} (${count} item${count === 1 ? '' : 's'})`
  }
  if (type === 'link') {
    return content.title || content.url || 'Link'
  }
  if (type === 'image') {
    return content.caption || content.fileName || content.alt || 'Image'
  }
  if (type === 'video' || type === 'audio' || type === 'file' || type === 'document') {
    return content.title || content.fileName || content.url || type
  }
  if (type === 'column') {
    return content.title || 'Column'
  }
  if (type === 'board') {
    return content.title || 'Sub-board'
  }
  if (type === 'color') {
    return content.name || content.hex || 'Color Swatch'
  }
  if (type === 'table') {
    return content.title || 'Table'
  }
  return content.title || content.text || content.label || ''
}

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { adminClient } = auth

  const query = (request.nextUrl.searchParams.get('query') || '').trim().toLowerCase()

  try {
    const [boards, workspaces, elements, { data: authList }, profiles] = await Promise.all([
      selectAllRows<any>((from, to) =>
        adminClient
          .from('boards')
          .select('*')
          .order('updated_at', { ascending: false })
          .range(from, to)
      ),
      selectAllRows<{ id: string; name: string; owner_id: string | null }>((from, to) =>
        adminClient.from('workspaces').select('id, name, owner_id').range(from, to)
      ),
      selectAllRows<any>((from, to) =>
        adminClient
          .from('board_elements')
          .select('id, board_id, type, content, created_at, updated_at')
          .order('created_at', { ascending: false })
          .range(from, to)
      ),
      adminClient.auth.admin.listUsers({ perPage: 1000 }),
      selectAllRows<{ id: string; display_name: string | null }>((from, to) =>
        adminClient.from('profiles').select('id, display_name').range(from, to)
      ),
    ])

    const wsMap = new Map(workspaces.map((w) => [w.id, w]))
    const emailMap = new Map((authList?.users || []).map((u) => [u.id, u.email || '']))
    const metaNameMap = new Map(
      (authList?.users || []).map((u) => [
        u.id,
        (u.user_metadata?.display_name as string) || (u.user_metadata?.full_name as string) || '',
      ])
    )
    const profileNameMap = new Map(profiles.map((p) => [p.id, p.display_name || '']))

    const resolveUser = (uid: string | null | undefined) => {
      if (!uid) return { name: 'Unknown User', email: '' }
      const email = emailMap.get(uid) || ''
      const name =
        profileNameMap.get(uid) ||
        metaNameMap.get(uid) ||
        (email ? email.split('@')[0] : '') ||
        'Workspace Member'
      return { name, email }
    }

    const elementsByBoard = new Map<string, any[]>()
    const boardStyleMap = new Map<string, { headerColor?: string; icon?: string }>()
    for (const el of elements) {
      if (el.type === 'board' && el.content?.childBoardId) {
        boardStyleMap.set(el.content.childBoardId, {
          headerColor: el.content.headerColor || undefined,
          icon: el.content.icon || undefined,
        })
      }
      if (el.type === 'line') continue
      const list = elementsByBoard.get(el.board_id) || []
      list.push(el)
      elementsByBoard.set(el.board_id, list)
    }

    let moodboards = boards.map((b) => {
      const ws = wsMap.get(b.workspace_id)
      const creator = resolveUser(b.owner_id)
      const wsCreator = resolveUser(ws?.owner_id)
      const boardElements = elementsByBoard.get(b.id) || []
      const style = boardStyleMap.get(b.id)

      const typeCounts: Record<string, number> = {}
      const items = boardElements.map((el) => {
        typeCounts[el.type] = (typeCounts[el.type] || 0) + 1
        return {
          id: el.id,
          type: el.type,
          summary: extractElementSummary(el.type, el.content),
          content: el.content || {},
          updatedAt: el.updated_at || el.created_at,
        }
      })

      return {
        id: b.id,
        title: b.title || 'Untitled Moodboard',
        slug: b.slug || '',
        templateId: b.template_id || 'empty',
        headerColor: style?.headerColor || b.header_color || b.theme_color || '#bcc0c6',
        icon: style?.icon || b.icon || null,
        workspaceId: b.workspace_id,
        workspaceName: ws?.name || 'Personal Workspace',
        workspaceCreatorName: wsCreator.name,
        creatorId: b.owner_id,
        creatorName: creator.name,
        creatorEmail: creator.email,
        elementCount: boardElements.length,
        typeCounts,
        items,
        createdAt: b.created_at,
        updatedAt: b.updated_at,
      }
    })

    if (query) {
      moodboards = moodboards.filter(
        (m) =>
          m.title.toLowerCase().includes(query) ||
          m.creatorName.toLowerCase().includes(query) ||
          m.creatorEmail.toLowerCase().includes(query) ||
          m.workspaceName.toLowerCase().includes(query) ||
          m.items.some((it) => it.summary.toLowerCase().includes(query) || it.type.toLowerCase().includes(query))
      )
    }

    return NextResponse.json({ moodboards })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to load moodboards' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const body = await request.json()
    const { boardId, title, slug, elementId, elementContent } = body

    // Edit an item inside a moodboard
    if (elementId && elementContent) {
      const { error } = await adminClient
        .from('board_elements')
        .update({ content: elementContent, updated_at: new Date().toISOString() })
        .eq('id', elementId)

      if (error) throw error

      await recordAdminActivity({
        actorId: admin.user.id,
        actorEmail: admin.user.email,
        action: 'moodboard_item_updated',
        targetType: 'element',
        targetId: elementId,
        details: { boardId },
      })

      return NextResponse.json({ success: true })
    }

    // Edit moodboard title / slug
    if (!boardId) {
      return NextResponse.json({ error: 'Missing boardId or elementId' }, { status: 400 })
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() }
    if (typeof title === 'string' && title.trim()) updates.title = title.trim()
    if (typeof slug === 'string' && slug.trim()) {
      updates.slug = slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')
    }

    const { error: updateError } = await adminClient
      .from('boards')
      .update(updates)
      .eq('id', boardId)

    if (updateError) throw updateError

    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: 'moodboard_updated',
      targetType: 'board',
      targetId: boardId,
      details: updates,
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update moodboard' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const { searchParams } = new URL(request.url)
    const elementId = searchParams.get('elementId')
    const boardId = searchParams.get('boardId')

    if (elementId) {
      const { error } = await adminClient.from('board_elements').delete().eq('id', elementId)
      if (error) throw error

      await recordAdminActivity({
        actorId: admin.user.id,
        actorEmail: admin.user.email,
        action: 'moodboard_item_deleted',
        targetType: 'element',
        targetId: elementId,
      })

      return NextResponse.json({ success: true })
    }

    if (boardId) {
      const { error } = await adminClient.from('boards').delete().eq('id', boardId)
      if (error) throw error

      await recordAdminActivity({
        actorId: admin.user.id,
        actorEmail: admin.user.email,
        action: 'moodboard_deleted',
        targetType: 'board',
        targetId: boardId,
      })

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Missing boardId or elementId' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete' }, { status: 500 })
  }
}
