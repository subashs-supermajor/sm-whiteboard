import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServerSupabase, createAdminClient } from '@/lib/supabase/server'
import { hasTrustedSuperAdminClaim } from '@/lib/admin/adminAuth'

/** Profile photos are small square JPEG/PNG data URLs made in the browser */
const AVATAR_DATA_URL = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/
const MAX_AVATAR_CHARS = 200_000

/**
 * User Account Settings & Management API
 * Supports updating profile name, email, password, and account deletion.
 */

export async function GET() {
  try {
    const supabase = await createServerSupabase()
    if (!supabase) {
      return NextResponse.json({ authenticated: false, local: true })
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return NextResponse.json({ authenticated: false })
    }

    // Fetch user profile from database
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url, app_role')
      .eq('id', user.id)
      .single()

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        displayName:
          profile?.display_name ||
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split('@')[0] ||
          '',
        appRole: profile?.app_role || user.user_metadata?.app_role || 'user',
        avatarUrl: profile?.avatar_url || user.user_metadata?.avatar_url || null,
      },
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch user' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerSupabase()
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase is not configured' }, { status: 503 })
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { displayName, password, email, avatarUrl } = body

    const adminClient = createAdminClient()

    // 1. Display name
    if (typeof displayName === 'string') {
      const trimmed = displayName.trim().slice(0, 80)
      if (!trimmed) {
        return NextResponse.json({ error: 'Your name cannot be empty.' }, { status: 400 })
      }
      const { error: nameError } = await supabase.auth.updateUser({
        data: { full_name: trimmed, name: trimmed, display_name: trimmed },
      })
      if (nameError) return NextResponse.json({ error: nameError.message }, { status: 400 })
      if (adminClient) {
        await adminClient
          .from('profiles')
          .update({ display_name: trimmed, updated_at: new Date().toISOString() })
          .eq('id', user.id)
      }
    }

    // 2. Profile photo (null removes it). Kept in the profile only: the
    // sign-in token carries user_metadata, and a picture there would make
    // the login cookie too large.
    if (avatarUrl === null || typeof avatarUrl === 'string') {
      const next = avatarUrl === null || avatarUrl === '' ? null : avatarUrl
      if (next !== null) {
        const isHttps = /^https:\/\/[^\s"'<>]+$/i.test(next) && next.length <= 2000
        if (!isHttps && (!AVATAR_DATA_URL.test(next) || next.length > MAX_AVATAR_CHARS)) {
          return NextResponse.json({ error: 'That profile photo is not supported. Choose a JPG or PNG image.' }, { status: 400 })
        }
      }
      if (!adminClient) {
        return NextResponse.json({ error: 'Profile photos cannot be saved: the server is missing its Supabase service key.' }, { status: 503 })
      }
      const { error: avatarError } = await adminClient
        .from('profiles')
        .update({ avatar_url: next, updated_at: new Date().toISOString() })
        .eq('id', user.id)
      if (avatarError) return NextResponse.json({ error: avatarError.message }, { status: 400 })
      const meta = user.user_metadata ?? {}
      if (meta.avatar_url || meta.picture) {
        await supabase.auth.updateUser({ data: { avatar_url: null, picture: null } })
      }
    }

    // 3. Email (Supabase sends a confirmation link to the new address)
    let emailChangePending = false
    if (typeof email === 'string' && email.trim() && email.trim().toLowerCase() !== (user.email || '').toLowerCase()) {
      const nextEmail = email.trim().toLowerCase()
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(nextEmail)) {
        return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
      }
      const { error: emailError } = await supabase.auth.updateUser({ email: nextEmail })
      if (emailError) {
        return NextResponse.json({ error: emailError.message }, { status: 400 })
      }
      emailChangePending = true
    }

    // 4. Password
    if (typeof password === 'string' && password.length > 0) {
      if (password.length < 8) {
        return NextResponse.json({ error: 'Password must be at least 8 characters long.' }, { status: 400 })
      }
      const { error: pwdError } = await supabase.auth.updateUser({ password })
      if (pwdError) {
        return NextResponse.json({ error: pwdError.message }, { status: 400 })
      }
    }

    return NextResponse.json({ success: true, emailChangePending })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update account' }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    const supabase = await createServerSupabase()
    if (!supabase) {
      return NextResponse.json({ success: true, localOnly: true })
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // A Super Admin account is removed by another Super Admin from the
    // Admin portal, so the app is never left without one by accident
    if (hasTrustedSuperAdminClaim(user)) {
      return NextResponse.json(
        { error: 'Super Admin accounts cannot be deleted here. Ask another Super Admin to remove it from the Admin portal.' },
        { status: 403 }
      )
    }

    const adminClient = createAdminClient()
    if (!adminClient) {
      return NextResponse.json({ error: 'Account deletion is not available: the server is missing its Supabase service key.' }, { status: 503 })
    }

    // Uploaded images of the user's boards (the database rows go with the
    // account: workspaces, boards, cards and comments are deleted by cascade)
    try {
      const { data: spaces } = await adminClient.from('workspaces').select('id').eq('owner_id', user.id)
      const ids = (spaces ?? []).map((w: { id: string }) => w.id)
      if (ids.length > 0) {
        const { data: assets } = await adminClient
          .from('board_assets')
          .select('storage_path, boards!inner(workspace_id)')
          .in('boards.workspace_id', ids)
        const paths = (assets ?? []).map((a: { storage_path: string }) => a.storage_path).filter(Boolean)
        for (let i = 0; i < paths.length; i += 100) {
          await adminClient.storage.from('board-assets').remove(paths.slice(i, i + 100))
        }
      }
    } catch (e) {
      console.warn('Could not remove uploaded files during account deletion:', e)
    }

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id)
    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 })
    }

    // Sign out & clear cookies
    await supabase.auth.signOut()

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete account' }, { status: 500 })
  }
}
