import { NextRequest, NextResponse } from 'next/server'
import { adminOrThrow, currentUser, UUID_RE } from '@/lib/sharing/shareServer'
import { SIGNED_URL_SECONDS } from '@/lib/cloud/assetRepository'
import { isSuperAdminEmail } from '@/lib/admin/adminShared'

const MAX_PATHS = 200

/**
 * POST { storagePaths: string[] }
 * Signs private board-assets URLs on the server for authorized users
 * (workspace owners/members, board invitees, and Super Admins).
 */
export async function POST(req: NextRequest) {
  try {
    const user = await currentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = (await req.json().catch(() => ({}))) as { storagePaths?: unknown }
    const rawPaths = Array.isArray(body.storagePaths) ? body.storagePaths : []
    const paths = Array.from(
      new Set(
        rawPaths
          .filter((p): p is string => typeof p === 'string' && p.length > 0 && p.length < 500 && !p.includes('..'))
      )
    ).slice(0, MAX_PATHS)

    if (paths.length === 0) {
      return NextResponse.json({ urls: {} })
    }

    const admin = adminOrThrow()
    const email = (user.email || '').trim().toLowerCase()
    const envAdmin = (process.env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase()

    const { data: profile } = await admin
      .from('profiles')
      .select('app_role')
      .eq('id', user.id)
      .maybeSingle()

    const isSuperAdmin =
      (profile as { app_role?: string } | null)?.app_role === 'super_admin' ||
      user.app_metadata?.app_role === 'super_admin' ||
      isSuperAdminEmail(email) ||
      (envAdmin !== '' && email === envAdmin)

    let allowedPaths = paths

    if (!isSuperAdmin) {
      const boardIds = Array.from(
        new Set(
          paths
            .map((p) => p.split('/')[0])
            .filter((id) => UUID_RE.test(id))
        )
      )

      const allowedBoards = new Set<string>()
      if (boardIds.length > 0) {
        const [{ data: boards }, { data: memberships }, { data: ownedWs }, { data: shares }] = await Promise.all([
          admin.from('boards').select('id, owner_id, workspace_id').in('id', boardIds),
          admin.from('workspace_members').select('workspace_id').eq('user_id', user.id),
          admin.from('workspaces').select('id').eq('owner_id', user.id),
          admin
            .from('board_shares')
            .select('board_id, user_id, invited_email')
            .in('board_id', boardIds)
            .is('revoked_at', null),
        ])

        const myWorkspaces = new Set<string>([
          ...(memberships ?? []).map((m) => m.workspace_id as string),
          ...(ownedWs ?? []).map((w) => w.id as string),
        ])

        for (const s of shares ?? []) {
          if (
            s.user_id === user.id ||
            (email && typeof s.invited_email === 'string' && s.invited_email.toLowerCase() === email)
          ) {
            allowedBoards.add(s.board_id as string)
          }
        }

        for (const b of boards ?? []) {
          if (b.owner_id === user.id || (b.workspace_id && myWorkspaces.has(b.workspace_id as string))) {
            allowedBoards.add(b.id as string)
          }
        }
      }

      allowedPaths = paths.filter((p) => allowedBoards.has(p.split('/')[0]))
    }

    if (allowedPaths.length === 0) {
      return NextResponse.json({ urls: {} })
    }

    const { data, error } = await admin.storage
      .from('board-assets')
      .createSignedUrls(allowedPaths, SIGNED_URL_SECONDS)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const urls: Record<string, string> = {}
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) {
        urls[item.path] = item.signedUrl
      }
    }

    return NextResponse.json({ urls })
  } catch (err) {
    console.error('[assets/sign]', err)
    return NextResponse.json({ error: 'Failed to sign asset URLs' }, { status: 500 })
  }
}
