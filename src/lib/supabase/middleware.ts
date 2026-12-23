import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseConfig } from './config'

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const config = getSupabaseConfig()

  // If Supabase is not configured, pass through gracefully (local standalone mode)
  if (!config.isConfigured || !config.url || !config.anonKey) {
    return response
  }

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({
          request,
        })
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        )
      },
    },
  })

  // Allow Next.js client-side route prefetches to resolve without redundant
  // Supabase roundtrips; actual navigations and /api/admin/* always verify auth.
  if (
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch'
  ) {
    return response
  }

  // IMPORTANT: Do not run code between createServerClient and
  // supabase.auth.getUser(). A simple mistake could compromise authentication.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  // When Supabase does not accept the link's return address it sends people
  // to the home page with the sign-in code: finish signing in properly there
  if (pathname === '/' && request.nextUrl.searchParams.has('code')) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/callback'
    return NextResponse.redirect(url)
  }

  // Choosing a new password: signed in through a reset link, or shown how
  // to get a new link
  if (pathname === '/reset-password') return response

  // -------------------------------------------------------------
  // Administrative Route Guards (/admin/*)
  // -------------------------------------------------------------
  if (pathname.startsWith('/admin')) {
    const isAdminAuthRoute =
      pathname === '/admin/login' ||
      pathname === '/admin/forgot-password'

    if (!user) {
      // Unauthenticated visitor trying to access protected admin route
      if (!isAdminAuthRoute) {
        const url = request.nextUrl.clone()
        url.pathname = '/admin/login'
        url.searchParams.set('next', pathname)
        return NextResponse.redirect(url)
      }
      return response
    }

    // Authenticated user: check profile app_role & status
    const { data: profile } = await supabase
      .from('profiles')
      .select('app_role, is_suspended, must_change_password')
      .eq('id', user.id)
      .single()

    // Without a readable profile, trust only claims users cannot set
    // themselves: app_metadata (service role only) or the confirmed admin
    // email. user_metadata is editable by any signed-in user.
    const isSuperAdminEmail =
      !!user.email_confirmed_at &&
      user.email?.toLowerCase() === (process.env.SUPER_ADMIN_EMAIL || 'admin@supermajor.in').toLowerCase()
    const isSuperAdminClaim = user.app_metadata?.app_role === 'super_admin'
    const isEffectiveSuperAdmin = profile
      ? profile.app_role === 'super_admin'
      : isSuperAdminEmail || isSuperAdminClaim
    const isEffectiveSuspended = profile ? profile.is_suspended : false

    if (!isEffectiveSuperAdmin || isEffectiveSuspended) {
      // Non-admin or suspended user: deny access
      if (!isAdminAuthRoute) {
        const url = request.nextUrl.clone()
        url.pathname = isEffectiveSuspended ? '/admin/login' : '/'
        url.search = isEffectiveSuspended ? '?error=suspended' : '?error=unauthorized_admin'
        return NextResponse.redirect(url)
      }
      return response
    }

    // Authenticated Super Admin on login page -> redirect to dashboard
    if (isAdminAuthRoute) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/dashboard'
      return NextResponse.redirect(url)
    }

    // First-login password change enforcement
    if (
      profile?.must_change_password &&
      pathname !== '/admin/change-password' &&
      pathname !== '/admin/profile'
    ) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/change-password'
      return NextResponse.redirect(url)
    }

    return response
  }

  // -------------------------------------------------------------
  // Regular User Route Guards
  // -------------------------------------------------------------
  const isAuthRoute =
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/auth')

  const isApiRoute = pathname.startsWith('/api')
  // Shared board links open without an account (editor links ask to sign in on the page)
  const isSharePage = pathname.startsWith('/share/')
  // Workspace invite links show their own sign-in / sign-up buttons that keep the token
  const isInvitePage = pathname === '/workspace-invite'

  // If authenticated user attempts to visit auth pages, redirect to workspace
  if (user && isAuthRoute && !pathname.startsWith('/auth/callback')) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  // If unauthenticated user attempts to visit protected route (without an account)
  if (!user && !isAuthRoute && !isApiRoute && !isSharePage && !isInvitePage) {
    if (config.isConfigured) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      if (pathname !== '/') {
        url.searchParams.set('next', pathname)
      }
      return NextResponse.redirect(url)
    }
  }

  return response
}
