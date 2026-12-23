import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/admin/adminAuth'
import { selectAllRows } from '@/lib/server/selectAllRows'
import { extraCostUsd, planFromEnv } from '@/lib/supabasePlans'

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) {
    return auth.response
  }

  const { adminClient } = auth

  try {
    // 1. Storage Assets breakdown & total bytes
    let assetRows: { mime_type: string | null; file_size: number | string | null }[] | null = null
    let assetError: unknown = null
    try {
      assetRows = await selectAllRows((from, to) =>
        adminClient.from('board_assets').select('id, mime_type, file_size, created_at').order('id').range(from, to)
      )
    } catch (err) {
      assetError = err
    }

    let totalStorageBytes = 0
    let totalAssets = 0
    const mediaBreakdown = {
      images: { count: 0, bytes: 0 },
      videos: { count: 0, bytes: 0 },
      audio: { count: 0, bytes: 0 },
      documents: { count: 0, bytes: 0 },
      other: { count: 0, bytes: 0 },
    }

    if (!assetError && assetRows) {
      totalAssets = assetRows.length
      for (const a of assetRows) {
        const size = Number(a.file_size) || 0
        totalStorageBytes += size
        const mime = (a.mime_type || '').toLowerCase()
        if (mime.startsWith('image/')) {
          mediaBreakdown.images.count += 1
          mediaBreakdown.images.bytes += size
        } else if (mime.startsWith('video/')) {
          mediaBreakdown.videos.count += 1
          mediaBreakdown.videos.bytes += size
        } else if (mime.startsWith('audio/')) {
          mediaBreakdown.audio.count += 1
          mediaBreakdown.audio.bytes += size
        } else if (mime.includes('pdf') || mime.includes('document') || mime.includes('word') || mime.includes('sheet') || mime.includes('text')) {
          mediaBreakdown.documents.count += 1
          mediaBreakdown.documents.bytes += size
        } else {
          mediaBreakdown.other.count += 1
          mediaBreakdown.other.bytes += size
        }
      }
    }

    // 2. Table row counts for database storage
    const [
      { count: workspacesCount },
      { count: boardsCount },
      { count: elementsCount },
      { count: profilesCount },
      { count: activityCount },
      { count: commentsCount },
    ] = await Promise.all([
      adminClient.from('workspaces').select('*', { count: 'exact', head: true }),
      adminClient.from('boards').select('*', { count: 'exact', head: true }),
      adminClient.from('board_elements').select('*', { count: 'exact', head: true }),
      adminClient.from('profiles').select('*', { count: 'exact', head: true }),
      adminClient.from('user_activity_logs').select('*', { count: 'exact', head: true }),
      adminClient.from('board_comments').select('*', { count: 'exact', head: true }),
    ])

    const totalRows =
      (workspacesCount || 0) +
      (boardsCount || 0) +
      (elementsCount || 0) +
      (profilesCount || 0) +
      (activityCount || 0) +
      (commentsCount || 0) +
      totalAssets

    // Average row size estimate ~2.5 KB (elements with JSON content)
    const estimatedDatabaseBytes = Math.round(totalRows * 2500)

    // Limits of the plan this project is on (SUPABASE_PLAN in .env.local)
    const plan = planFromEnv(process.env.SUPABASE_PLAN)
    const STORAGE_LIMIT_BYTES = plan.fileStorageBytes
    const DATABASE_LIMIT_BYTES = plan.databaseBytes
    const fmt = (b: number) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(1)} GB` : `${Math.round(b / 1024 ** 2)} MB`)

    // What is set on the bucket in Supabase itself
    const { data: bucket } = await adminClient.storage.getBucket('board-assets')
    const bucketSettings = bucket
      ? {
          maxFileBytes: bucket.file_size_limit ?? null,
          allowedTypes: bucket.allowed_mime_types?.length ?? null,
          isPublic: bucket.public,
        }
      : null

    const extra = extraCostUsd(plan, totalStorageBytes, estimatedDatabaseBytes)

    const storageUsedPercent = Number(((totalStorageBytes / STORAGE_LIMIT_BYTES) * 100).toFixed(1))
    const databaseUsedPercent = Number(((estimatedDatabaseBytes / DATABASE_LIMIT_BYTES) * 100).toFixed(1))

    const isStorageExceeded = totalStorageBytes >= STORAGE_LIMIT_BYTES
    const isDatabaseExceeded = estimatedDatabaseBytes >= DATABASE_LIMIT_BYTES
    const isNearStorageLimit = storageUsedPercent >= 80
    const isNearDatabaseLimit = databaseUsedPercent >= 80

    let status: 'normal' | 'warning' | 'exceeded' = 'normal'
    let alertMessage: string | null = null

    if (isStorageExceeded || isDatabaseExceeded) {
      status = 'exceeded'
      const over = plan.extraStoragePerGb === null ? 'Upgrade the plan or clean up files.' : 'The extra usage is billed at the rates below.'
      alertMessage = isStorageExceeded
        ? `File storage is over the ${plan.name} plan's ${fmt(STORAGE_LIMIT_BYTES)} (${fmt(totalStorageBytes)} used). ${over}`
        : `The database is over the ${plan.name} plan's ${fmt(DATABASE_LIMIT_BYTES)}. ${over}`
    } else if (isNearStorageLimit || isNearDatabaseLimit) {
      status = 'warning'
      alertMessage = isNearStorageLimit
        ? `File storage is at ${storageUsedPercent}% of the ${plan.name} plan (${fmt(totalStorageBytes)} of ${fmt(STORAGE_LIMIT_BYTES)}).`
        : `The database is at ${databaseUsedPercent}% of the ${plan.name} plan (${fmt(DATABASE_LIMIT_BYTES)}).`
    }

    return NextResponse.json({
      success: true,
      planId: plan.id,
      bucket: bucketSettings,
      billing: {
        baseUsd: plan.monthlyUsd,
        /** null: the plan has hard limits and cannot go over */
        extraUsd: extra === null ? null : Math.round(extra * 100) / 100,
      },
      status,
      alertMessage,
      isExceeded: isStorageExceeded || isDatabaseExceeded,
      isNearLimit: isNearStorageLimit || isNearDatabaseLimit,
      storage: {
        usedBytes: totalStorageBytes,
        limitBytes: STORAGE_LIMIT_BYTES,
        usedPercent: storageUsedPercent,
        isExceeded: isStorageExceeded,
        isNearLimit: isNearStorageLimit,
        totalAssets,
        breakdown: mediaBreakdown,
      },
      database: {
        estimatedBytes: estimatedDatabaseBytes,
        limitBytes: DATABASE_LIMIT_BYTES,
        usedPercent: databaseUsedPercent,
        isExceeded: isDatabaseExceeded,
        isNearLimit: isNearDatabaseLimit,
        totalRows,
        tables: {
          workspaces: workspacesCount || 0,
          boards: boardsCount || 0,
          board_elements: elementsCount || 0,
          board_assets: totalAssets,
          profiles: profilesCount || 0,
          activity_logs: activityCount || 0,
          comments: commentsCount || 0,
        },
      },
    })
  } catch (error: any) {
    console.error('[admin/database-storage] Error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to query database storage metrics.' },
      { status: 500 }
    )
  }
}
