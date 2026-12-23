/**
 * POST /api/assets/release { assetIds: string[] }: cards permanently
 * deleted from the Trash give up their uploaded files. Each file is removed
 * only when no card on any board still uses it, and only if the signed-in
 * person may delete files on that board (storage and table policies).
 */
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { adminClient } from '@/lib/server/workspaceInvites'
import { getAssets, removeAssets, unusedAssets } from '@/lib/server/assetCleanup'

export const dynamic = 'force-dynamic'

const MAX_IDS = 200
const UUID = /^[0-9a-f-]{36}$/i

export async function POST(req: Request) {
  const supabase = await createClient()
  if (!supabase) return NextResponse.json({ error: 'Server error' }, { status: 500 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await req.json().catch(() => null)) as { assetIds?: unknown } | null
  const ids = Array.isArray(body?.assetIds)
    ? [...new Set(body!.assetIds.filter((v): v is string => typeof v === 'string' && UUID.test(v)))].slice(0, MAX_IDS)
    : []
  if (ids.length === 0) return NextResponse.json({ removed: [] })

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })

  try {
    const unused = await unusedAssets(admin, await getAssets(admin, ids))
    const removed = await removeAssets(supabase, unused)
    return NextResponse.json({ removed, kept: ids.filter((id) => !removed.includes(id)) })
  } catch (err) {
    console.warn('[assets/release]', err)
    return NextResponse.json({ error: 'Could not remove the files' }, { status: 500 })
  }
}
