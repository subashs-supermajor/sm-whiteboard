/**
 * GET /api/user/directory — everyone with an account (name, email, photo),
 * so invite boxes can suggest people. Signed-in users only; suspended
 * accounts and the caller are left out.
 */
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { adminClient } from '@/lib/server/workspaceInvites'

export const dynamic = 'force-dynamic'

export interface DirectoryUser {
  id: string
  name: string
  email: string
  avatarUrl: string | null
}

export async function GET() {
  const supabase = await createClient()
  if (!supabase) return NextResponse.json({ error: 'Server error' }, { status: 500 })
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })

  const { data: list, error } = await admin.auth.admin.listUsers({ perPage: 1000 })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const ids = list.users.map((u) => u.id)
  const { data: profiles } = await admin
    .from('profiles')
    .select('id, display_name, avatar_url, is_suspended')
    .in('id', ids)
  const byId = new Map(
    ((profiles ?? []) as { id: string; display_name: string | null; avatar_url: string | null; is_suspended?: boolean }[]).map(
      (p) => [p.id, p]
    )
  )

  const users: DirectoryUser[] = list.users
    .filter((u) => u.id !== user.id && !!u.email && !byId.get(u.id)?.is_suspended)
    .map((u) => {
      const p = byId.get(u.id)
      const meta = (u.user_metadata ?? {}) as Record<string, unknown>
      const metaName = typeof meta.full_name === 'string' ? meta.full_name : typeof meta.name === 'string' ? meta.name : null
      return {
        id: u.id,
        name: p?.display_name || metaName || u.email!.split('@')[0],
        email: u.email!.toLowerCase(),
        avatarUrl: p?.avatar_url ?? null,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  return NextResponse.json({ users })
}
