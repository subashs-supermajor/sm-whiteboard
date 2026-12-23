/**
 * Supabase Environment Configuration & Validation
 * Phase 2.11 — Authentication & Cloud Database Foundation
 */

export interface SupabaseConfig {
  url: string | null
  anonKey: string | null
  serviceRoleKey?: string | null
  isConfigured: boolean
  setupError?: string | null
}

export function getSupabaseConfig(): SupabaseConfig {
  let rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim() || null
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim() || null
  const serviceRoleKey =
    typeof window === 'undefined'
      ? (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim() || null
      : null

  // Auto-normalize dashboard URL if user pasted dashboard link instead of API URL
  if (rawUrl && rawUrl.includes('supabase.com/dashboard/project/')) {
    const match = rawUrl.match(/supabase\.com\/dashboard\/project\/([a-zA-Z0-9_-]+)/)
    if (match && match[1]) {
      rawUrl = `https://${match[1]}.supabase.co`
    }
  }

  const url = rawUrl

  // Check if credentials are present and not default placeholders
  const isPlaceholderUrl =
    !url ||
    url.includes('your-project.supabase.co') ||
    url.includes('your-project-ref.supabase.co') ||
    url.includes('your-project') ||
    url.includes('example.com')
  const isPlaceholderKey = !anonKey || anonKey.includes('...')

  if (!url || !anonKey || isPlaceholderUrl || isPlaceholderKey) {
    return {
      url: null,
      anonKey: null,
      serviceRoleKey: null,
      isConfigured: false,
      setupError:
        'Supabase is not configured. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local to enable cloud features.',
    }
  }

  // Validate URL format
  try {
    const parsed = new URL(url)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return {
        url: null,
        anonKey: null,
        serviceRoleKey: null,
        isConfigured: false,
        setupError: 'NEXT_PUBLIC_SUPABASE_URL must be a valid HTTP/HTTPS URL.',
      }
    }
  } catch {
    return {
      url: null,
      anonKey: null,
      serviceRoleKey: null,
      isConfigured: false,
      setupError: 'NEXT_PUBLIC_SUPABASE_URL is not a valid URL.',
    }
  }

  return {
    url,
    anonKey,
    serviceRoleKey,
    isConfigured: true,
    setupError: null,
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().isConfigured
}
