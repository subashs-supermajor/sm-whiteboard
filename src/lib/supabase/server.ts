import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getSupabaseConfig } from './config'

/**
 * Creates an authenticated Supabase server client for Server Components,
 * Server Actions, and Route Handlers using Next.js cookies.
 */
export async function createClient() {
  const config = getSupabaseConfig()

  if (!config.isConfigured || !config.url || !config.anonKey) {
    return null
  }

  const cookieStore = await cookies()

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing sessions.
        }
      },
    },
  })
}

/**
 * Creates a privileged service-role Supabase client strictly for protected
 * server operations (e.g. system migrations, background tasks).
 * NEVER expose or invoke this from client bundles.
 */
export function createAdminClient() {
  const config = getSupabaseConfig()

  if (!config.isConfigured || !config.url || !config.serviceRoleKey) {
    return null
  }

  return createServerClient(config.url, config.serviceRoleKey, {
    cookies: {
      getAll() {
        return []
      },
      setAll() {},
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
