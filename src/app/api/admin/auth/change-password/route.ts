import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServerSupabase, createAdminClient } from '@/lib/supabase/server'
import { recordAdminActivity } from '@/lib/admin/adminAuth'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabase()
    if (!supabase) {
      return NextResponse.json({ error: 'Database service is unconfigured.' }, { status: 503 })
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { newPassword, confirmPassword } = await request.json()

    if (!newPassword || newPassword.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters long.' },
        { status: 400 }
      )
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: 'Passwords do not match.' }, { status: 400 })
    }

    const adminClient = createAdminClient()
    if (!adminClient) {
      return NextResponse.json({ error: 'Admin client unconfigured.' }, { status: 500 })
    }

    // 1. Update user password in auth.users
    const { error: updateAuthError } = await adminClient.auth.admin.updateUserById(user.id, {
      password: newPassword,
    })

    if (updateAuthError) {
      return NextResponse.json({ error: updateAuthError.message }, { status: 400 })
    }

    // 2. Clear must_change_password flag
    await adminClient
      .from('profiles')
      .update({
        must_change_password: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)

    // 3. Log audit event
    await recordAdminActivity({
      actorId: user.id,
      actorEmail: user.email,
      action: 'super_admin_password_changed',
      targetType: 'user',
      targetId: user.id,
      details: { forcedChangeCompleted: true },
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update password' }, { status: 500 })
  }
}
