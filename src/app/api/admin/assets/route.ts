import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin, recordAdminActivity } from '@/lib/admin/adminAuth'
import { selectAllRows } from '@/lib/server/selectAllRows'

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { adminClient } = auth

  const query = (request.nextUrl.searchParams.get('query') || '').trim().toLowerCase()

  try {
    const assets = await selectAllRows<any>((from, to) =>
      adminClient.from('board_assets').select('*').order('created_at', { ascending: false }).range(from, to)
    )

    // Board titles, owners & workspaces
    const [boards, workspaces] = await Promise.all([
      selectAllRows<{ id: string; title: string; owner_id: string | null; workspace_id: string | null }>((from, to) =>
        adminClient.from('boards').select('id, title, owner_id, workspace_id').range(from, to)
      ),
      selectAllRows<{ id: string; name: string; owner_id: string | null }>((from, to) =>
        adminClient.from('workspaces').select('id, name, owner_id').range(from, to)
      ),
    ])
    const boardMap = new Map(boards.map((b) => [b.id, b]))
    const workspaceMap = new Map(workspaces.map((w) => [w.id, w]))

    // Uploaders' emails & display names (usernames)
    const [{ data: authList }, profiles] = await Promise.all([
      adminClient.auth.admin.listUsers({ perPage: 1000 }),
      selectAllRows<{ id: string; display_name: string | null }>((from, to) =>
        adminClient.from('profiles').select('id, display_name').range(from, to)
      ),
    ])
    const emailMap = new Map((authList?.users || []).map((u) => [u.id, u.email || '']))
    const metaNameMap = new Map(
      (authList?.users || []).map((u) => [
        u.id,
        (u.user_metadata?.display_name as string) || (u.user_metadata?.full_name as string) || '',
      ])
    )
    const profileNameMap = new Map(profiles.map((p) => [p.id, p.display_name || '']))

    // Preview links for all stored assets (images, PDFs, videos, documents — valid for 1 hour), batched on the server
    const assetPaths = assets
      .filter((a) => Boolean(a.storage_path))
      .map((a) => a.storage_path as string)
    const signedByPath = new Map<string, string>()
    for (let i = 0; i < assetPaths.length; i += 100) {
      const { data: signed } = await adminClient.storage
        .from('board-assets')
        .createSignedUrls(assetPaths.slice(i, i + 100), 3600)
      for (const s of signed ?? []) if (s.path && s.signedUrl) signedByPath.set(s.path, s.signedUrl)
    }

    const results = await Promise.all(
      assets.map(async (a: any) => {
        const signedUrl: string | null = a.storage_path ? signedByPath.get(a.storage_path) ?? null : null

        const derivedName =
          a.file_name ||
          (a.storage_path ? a.storage_path.split('/').pop() : null) ||
          'asset'

        const board = boardMap.get(a.board_id)
        const workspace = board?.workspace_id ? workspaceMap.get(board.workspace_id) : undefined
        const uploader = a.uploaded_by || board?.owner_id || null
        const uploaderEmail = uploader ? emailMap.get(uploader) || '' : ''
        const uploaderName = uploader
          ? profileNameMap.get(uploader) ||
            metaNameMap.get(uploader) ||
            (uploaderEmail ? uploaderEmail.split('@')[0] : '') ||
            'Workspace Member'
          : 'Workspace Member'

        const wsOwner = workspace?.owner_id || null
        const wsOwnerEmail = wsOwner ? emailMap.get(wsOwner) || '' : ''
        const wsOwnerName = wsOwner
          ? profileNameMap.get(wsOwner) ||
            metaNameMap.get(wsOwner) ||
            (wsOwnerEmail ? wsOwnerEmail.split('@')[0] : '') ||
            'Workspace Creator'
          : 'Workspace Creator'

        return {
          id: a.id,
          boardId: a.board_id,
          boardTitle: board?.title || 'Untitled Board',
          workspaceId: workspace?.id || null,
          workspaceName: workspace?.name || 'Personal Workspace',
          workspaceOwnerId: wsOwner,
          workspaceOwnerName: wsOwnerName,
          workspaceOwnerEmail: wsOwnerEmail || wsOwnerName,
          storagePath: a.storage_path,
          fileName: derivedName,
          fileSize: Number(a.file_size) || 0,
          mimeType: a.mime_type || 'application/octet-stream',
          uploadedBy: uploader,
          uploaderName,
          uploaderEmail: uploaderEmail || uploaderName,
          signedUrl,
          createdAt: a.created_at,
        }
      })
    )

    let filtered = results
    if (query) {
      filtered = results.filter(
        (a) =>
          a.fileName.toLowerCase().includes(query) ||
          a.boardTitle.toLowerCase().includes(query) ||
          a.uploaderName.toLowerCase().includes(query) ||
          a.uploaderEmail.toLowerCase().includes(query) ||
          a.mimeType.toLowerCase().includes(query)
      )
    }

    const totalStorageBytes = filtered.reduce((acc, a) => acc + a.fileSize, 0)

    const workspaceSummaries = workspaces.map((w) => {
      const ownerEmail = w.owner_id ? emailMap.get(w.owner_id) || '' : ''
      const ownerName = w.owner_id
        ? profileNameMap.get(w.owner_id) ||
          metaNameMap.get(w.owner_id) ||
          (ownerEmail ? ownerEmail.split('@')[0] : '') ||
          'Workspace Creator'
        : 'Workspace Creator'
      return {
        id: w.id,
        name: w.name,
        ownerId: w.owner_id,
        ownerName,
        ownerEmail: ownerEmail || ownerName,
      }
    })

    return NextResponse.json({
      assets: filtered,
      workspaces: workspaceSummaries,
      totalCount: filtered.length,
      totalStorageBytes,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to list assets' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const { searchParams } = new URL(request.url)
    const assetId = searchParams.get('assetId')

    if (!assetId) {
      return NextResponse.json({ error: 'Missing assetId parameter' }, { status: 400 })
    }

    // Lookup asset storage path
    const { data: asset } = await adminClient
      .from('board_assets')
      .select('*')
      .eq('id', assetId)
      .single()

    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
    }

    const assetName =
      (asset as any).file_name ||
      (asset.storage_path ? asset.storage_path.split('/').pop() : 'asset')

    // Delete from storage bucket and database using adminClient for service role bypass
    if (asset.storage_path) {
      await adminClient.storage.from('board-assets').remove([asset.storage_path])
    }
    await adminClient.from('board_assets').delete().eq('id', assetId)

    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: 'asset_deleted',
      targetType: 'asset',
      targetId: assetId,
      details: { fileName: assetName, storagePath: asset.storage_path },
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete asset' }, { status: 500 })
  }
}
