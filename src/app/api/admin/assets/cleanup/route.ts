/**
 * Uploaded files no card uses any more (super admins only).
 *  GET  — how many there are and their total size
 *  POST — removes them
 * Files uploaded in the last hour are left alone: a new upload exists for a
 * moment before its card is saved.
 */
import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin, recordAdminActivity } from '@/lib/admin/adminAuth'
import { allReferencedPaths, listAllAssets, removeAssets, type AssetRow } from '@/lib/server/assetCleanup'
import type { SupabaseClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

const GRACE_MS = 60 * 60 * 1000

async function findUnused(admin: SupabaseClient): Promise<AssetRow[]> {
  const [assets, used] = await Promise.all([listAllAssets(admin), allReferencedPaths(admin)])
  const cutoff = Date.now() - GRACE_MS
  return assets.filter((a) => a.storage_path && !used.has(a.storage_path) && new Date(a.created_at).getTime() < cutoff)
}

const totalBytes = (assets: AssetRow[]) => assets.reduce((s, a) => s + (Number(a.file_size) || 0), 0)

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  try {
    const unused = await findUnused(auth.adminClient)
    return NextResponse.json({ count: unused.length, bytes: totalBytes(unused) })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to check files' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth
  try {
    const unused = await findUnused(adminClient)
    const removed = await removeAssets(adminClient, unused)
    const removedSet = new Set(removed)
    const bytes = totalBytes(unused.filter((a) => removedSet.has(a.id)))
    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: 'unused_assets_removed',
      targetType: 'asset',
      targetId: null,
      details: { count: removed.length, bytes },
    })
    return NextResponse.json({ removed: removed.length, bytes, failed: unused.length - removed.length })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to remove files' }, { status: 500 })
  }
}
