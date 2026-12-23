/**
 * Super Admin Server-Side Authentication & Authorization Helpers
 * Super Major Milanote Clone
 */

import { createClient as createServerSupabase, createAdminClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import type { User } from '@supabase/supabase-js'

/**
 * Super Admin claims that can be trusted when no profile row is readable.
 * user_metadata is NOT trusted: any signed-in user can change their own
 * user_metadata from the browser (supabase.auth.updateUser). app_metadata
 * can only be set with the service role, and the configured admin email
 * only counts once the address is confirmed.
 */
import { SUPER_ADMIN_EMAILS, isSuperAdminEmail } from './adminShared'
export { SUPER_ADMIN_EMAILS, isSuperAdminEmail }

export function hasTrustedSuperAdminClaim(user: Pick<User, 'email' | 'email_confirmed_at' | 'app_metadata'>): boolean {
  if (user.app_metadata?.app_role === 'super_admin') return true
  const email = (user.email || '').toLowerCase().trim()
  return isSuperAdminEmail(email)
}

/** 8+ characters with upper and lower case letters, a digit and a symbol */
export function isStrongAdminPassword(password: string): boolean {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  )
}

export interface AuthenticatedSuperAdmin {
  user: User
  profile: {
    id: string
    display_name: string | null
    avatar_url: string | null
    app_role: string
    is_suspended: boolean
    must_change_password: boolean
  }
}

/**
 * Validates that the current request has an active session with verified super_admin role.
 * Throws a formatted response or returns the admin session context.
 */
export async function requireSuperAdmin(request?: NextRequest): Promise<
  | { authorized: true; admin: AuthenticatedSuperAdmin; adminClient: NonNullable<ReturnType<typeof createAdminClient>> }
  | { authorized: false; response: NextResponse }
> {
  const supabase = await createServerSupabase()
  if (!supabase) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'Database service is not configured.' },
        { status: 503 }
      ),
    }
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'Unauthorized: Authentication required.' },
        { status: 401 }
      ),
    }
  }

  const adminClient = createAdminClient()
  if (!adminClient) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'Server configuration error: Service role key missing.' },
        { status: 500 }
      ),
    }
  }

  // Query profile directly using privileged client to prevent RLS recursion
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('id, display_name, avatar_url, app_role, is_suspended, must_change_password')
    .eq('id', user.id)
    .single()

  let activeProfile = profile

  if (profileError || !activeProfile) {
    if (hasTrustedSuperAdminClaim(user)) {
      activeProfile = {
        id: user.id,
        display_name: (user.user_metadata?.full_name as string) || 'Super Administrator',
        avatar_url: null,
        app_role: 'super_admin',
        is_suspended: false,
        must_change_password: false,
      }
    } else {
      return {
        authorized: false,
        response: NextResponse.json(
          { error: 'Unauthorized: User profile not found.' },
          { status: 403 }
        ),
      }
    }
  }

  if (activeProfile.is_suspended) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'Account suspended. Access denied.' },
        { status: 403 }
      ),
    }
  }

  if (activeProfile.app_role !== 'super_admin') {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'Forbidden: Super Administrator privileges required.' },
        { status: 403 }
      ),
    }
  }

  return {
    authorized: true,
    admin: {
      user,
      profile: activeProfile,
    },
    adminClient,
  }
}

/**
 * Appends an immutable administrative action record to the audit log.
 */
export async function recordAdminActivity(params: {
  actorId?: string | null
  actorEmail?: string | null
  action: string
  targetType: string
  targetId?: string | null
  details?: Record<string, any>
  ipAddress?: string | null
}): Promise<void> {
  try {
    const adminClient = createAdminClient()
    if (!adminClient) return

    await adminClient.from('admin_audit_logs').insert({
      actor_id: params.actorId || null,
      actor_email: params.actorEmail || null,
      action: params.action,
      target_type: params.targetType,
      target_id: params.targetId || null,
      details: params.details || {},
      ip_address: params.ipAddress || null,
    })
  } catch (err) {
    console.error('Failed to record administrative audit log:', err)
  }
}

/**
 * Idempotently initializes the initial Super Admin account.
 */
export async function initSuperAdminAccount(options?: {
  email?: string
  password?: string
}): Promise<{ success: boolean; user?: User; created: boolean; error?: string }> {
  const adminEmail = (options?.email || process.env.SUPER_ADMIN_EMAIL || 'admin@supermajor.in').trim().toLowerCase()
  // No built-in default: a password written in the code is a password everyone knows
  const adminPassword = options?.password || ''

  const adminClient = createAdminClient()
  if (!adminClient) {
    return { success: false, created: false, error: 'Supabase admin client is unconfigured.' }
  }

  try {
    // 1. Check if user already exists in auth.users (all pages, not just the first 50)
    let existingUser: User | undefined
    for (let page = 1; page <= 100 && !existingUser; page++) {
      const { data: userList, error: listError } = await adminClient.auth.admin.listUsers({ page, perPage: 200 })
      if (listError) {
        return { success: false, created: false, error: listError.message }
      }
      existingUser = userList.users.find((u) => u.email?.toLowerCase() === adminEmail)
      if (userList.users.length < 200) break
    }

    let userId: string
    let created = false

    if (existingUser) {
      // Existing account: its password is never changed here
      userId = existingUser.id
      await adminClient.auth.admin.updateUserById(userId, {
        app_metadata: { ...(existingUser.app_metadata || {}), app_role: 'super_admin' },
      })
    } else {
      if (!isStrongAdminPassword(adminPassword)) {
        return {
          success: false,
          created: false,
          error: 'A strong password is required (8+ characters with upper and lower case letters, a digit and a symbol).',
        }
      }
      // Create new Super Admin account
      const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
        email: adminEmail,
        password: adminPassword,
        email_confirm: true,
        // app_metadata is server-controlled; user_metadata is only a display hint
        app_metadata: { app_role: 'super_admin' },
        user_metadata: {
          full_name: 'Super Administrator',
          app_role: 'super_admin',
        },
      })

      if (createError || !newUser.user) {
        return { success: false, created: false, error: createError?.message || 'Failed to create user.' }
      }

      userId = newUser.user.id
      created = true
    }

    // 2. Ensure profile has super_admin role and forces password change on first login
    //    (an existing account keeps its display name)
    const { error: profileError } = await adminClient
      .from('profiles')
      .upsert(
        {
          id: userId,
          ...(created ? { display_name: 'Super Administrator' } : {}),
          app_role: 'super_admin',
          is_suspended: false,
          ...(created ? { must_change_password: true } : {}), // force password change if newly created
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )

    if (profileError) {
      return { success: false, created, error: profileError.message }
    }

    // 3. Record audit event
    await recordAdminActivity({
      actorId: userId,
      actorEmail: adminEmail,
      action: created ? 'super_admin_account_created' : 'super_admin_account_verified',
      targetType: 'user',
      targetId: userId,
      details: { email: adminEmail, role: 'super_admin', created },
    })

    const { data: finalUser } = await adminClient.auth.admin.getUserById(userId)

    return {
      success: true,
      created,
      user: finalUser?.user || undefined,
    }
  } catch (err: any) {
    return { success: false, created: false, error: err.message || 'Unknown error during super admin initialization.' }
  }
}

/** True when at least one Super Admin profile exists (setup is then closed) */
export async function superAdminExists(
  adminClient: NonNullable<ReturnType<typeof createAdminClient>>
): Promise<boolean> {
  const { count, error } = await adminClient
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('app_role', 'super_admin')
  // If the check itself fails, behave as if setup is closed
  if (error) return true
  return (count ?? 0) > 0
}
