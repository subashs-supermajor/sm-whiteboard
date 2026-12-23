import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const { email, password, fullName } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters long.' }, { status: 400 })
    }

    const adminClient = createAdminClient()
    if (!adminClient) {
      return NextResponse.json({ error: 'Server database is unconfigured.' }, { status: 503 })
    }

    // 1. Check system settings (allow_registration, allowed_domains)
    try {
      const { data: settings } = await adminClient
        .from('app_settings')
        .select('key, value')
        .in('key', ['allow_registration', 'allowed_domains'])

      const settingsMap = new Map((settings || []).map((s) => [s.key, s.value]))
      if (settingsMap.get('allow_registration') === false) {
        return NextResponse.json(
          { error: 'User registration is currently disabled by administrator.' },
          { status: 403 }
        )
      }

      const allowedDomains = settingsMap.get('allowed_domains') as string[] | undefined
      if (Array.isArray(allowedDomains) && allowedDomains.length > 0) {
        const userDomain = email.split('@')[1]?.toLowerCase()
        const isDomainAllowed = allowedDomains.some((d) => d.toLowerCase() === userDomain)
        if (!isDomainAllowed) {
          return NextResponse.json(
            { error: `Registration is restricted to permitted email domains: ${allowedDomains.join(', ')}` },
            { status: 403 }
          )
        }
      }
    } catch {
      // If settings table check is pending, proceed with normal registration
    }

    // 2. Create user with email_confirm = true via admin API (bypasses SMTP rate limits)
    const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName?.trim() || undefined,
        app_role: 'user',
      },
    })

    if (createError) {
      return NextResponse.json({ error: createError.message }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      user: newUser.user,
      message: 'Account created successfully.',
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Registration failed unexpectedly.' }, { status: 500 })
  }
}
