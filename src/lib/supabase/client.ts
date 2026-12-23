'use client'

import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseConfig } from './config.ts'

let browserClient: ReturnType<typeof createBrowserClient> | null = null

/**
 * Creates or retrieves the singleton Supabase browser client
 */
export function createClient() {
  const config = getSupabaseConfig()

  if (!config.isConfigured || !config.url || !config.anonKey) {
    return null
  }

  if (!browserClient) {
    browserClient = createBrowserClient(config.url, config.anonKey)
  }

  return browserClient
}
