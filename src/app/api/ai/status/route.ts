/**
 * GET /api/ai/status: which AI providers have an API key set up on the
 * server, so the AI panel only offers those. Signed-in users only.
 */
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { configuredProviders } from '@/lib/ai/server/providers'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = await createClient()
  if (!supabase) return NextResponse.json({ error: 'Server error' }, { status: 500 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ providers: configuredProviders() })
}
