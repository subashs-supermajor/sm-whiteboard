import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin, recordAdminActivity } from '@/lib/admin/adminAuth'

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { adminClient } = auth

  try {
    const { data: rows, error } = await adminClient
      .from('app_settings')
      .select('key, value, description, updated_at')

    if (error) throw error

    const settingsMap: Record<string, any> = {
      allow_registration: true,
      maintenance_mode: false,
      allowed_domains: [],
      max_upload_size_mb: 25,
      session_timeout_hours: 72,
    }

    rows?.forEach((r) => {
      settingsMap[r.key] = r.value
    })

    return NextResponse.json({ settings: settingsMap, raw: rows || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch settings' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin(request)
  if (!auth.authorized) return auth.response
  const { admin, adminClient } = auth

  try {
    const body = await request.json()
    const { settings } = body

    if (!settings || typeof settings !== 'object') {
      return NextResponse.json({ error: 'Invalid settings payload' }, { status: 400 })
    }

    const updates = Object.entries(settings).map(([key, value]) => ({
      key,
      value,
      updated_at: new Date().toISOString(),
      updated_by: admin.user.id,
    }))

    for (const item of updates) {
      await adminClient.from('app_settings').upsert(item, { onConflict: 'key' })
    }

    await recordAdminActivity({
      actorId: admin.user.id,
      actorEmail: admin.user.email,
      action: 'app_settings_updated',
      targetType: 'system_settings',
      details: settings,
    })

    return NextResponse.json({ success: true, settings })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update settings' }, { status: 500 })
  }
}
