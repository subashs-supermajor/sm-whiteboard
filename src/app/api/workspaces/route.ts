import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { adminClient, notifyPendingInvitesFor } from '@/lib/server/workspaceInvites'
import { selectAllRows } from '@/lib/server/selectAllRows'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function authedUser() {
  const supabase = await createClient()
  if (!supabase) return { supabase: null, user: null }
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

/** GET /api/workspaces — list all workspaces the user owns or is a member of */
export async function GET() {
  const { supabase, user } = await authedUser()
  if (!supabase || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Invites sent to this email before the account existed show up in the notifications
  const admin = adminClient()
  if (admin && user.email) {
    try {
      await notifyPendingInvitesFor(admin, user.id, user.email)
    } catch {
      // the invite system's SQL may not be installed yet
    }
  }

  const [{ data, error }, { data: memberships }] = await Promise.all([
    supabase
      .from('workspaces')
      .select('id, name, slug, owner_id, created_at')
      .order('created_at', { ascending: true }),
    supabase.from('workspace_members').select('workspace_id, role').eq('user_id', user.id),
  ])

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const roles = new Map((memberships ?? []).map((m) => [m.workspace_id as string, m.role as string]))
  const stats = await workspaceStats(admin ?? supabase, (data ?? []).map((w) => ({ id: w.id as string, owner: w.owner_id as string })))
  const workspaces = (data ?? []).map((w) => ({
    ...w,
    my_role: w.owner_id === user.id ? 'owner' : roles.get(w.id as string) ?? null,
    ...(stats.get(w.id as string) ?? { board_count: 0, member_count: 0, members: [], last_activity: null, owner_name: null }),
  }))
  return NextResponse.json({ workspaces })
}

interface WorkspaceStats {
  board_count: number
  member_count: number
  members: { id: string; name: string; avatar_url: string | null }[]
  last_activity: string | null
  owner_name: string | null
}

/** Board count, members and latest board change, only for workspaces the user can already see */
async function workspaceStats(client: SupabaseClient, list: { id: string; owner: string }[]): Promise<Map<string, WorkspaceStats>> {
  const out = new Map<string, WorkspaceStats>()
  if (list.length === 0) return out
  const ids = list.map((w) => w.id)
  for (const id of ids) out.set(id, { board_count: 0, member_count: 0, members: [], last_activity: null, owner_name: null })
  try {
    const [boards, members] = await Promise.all([
      selectAllRows<{ workspace_id: string; updated_at: string }>((from, to) =>
        client.from('boards').select('workspace_id, updated_at').in('workspace_id', ids).order('id').range(from, to)
      ),
      selectAllRows<{ workspace_id: string; user_id: string; created_at: string }>((from, to) =>
        client.from('workspace_members').select('workspace_id, user_id, created_at').in('workspace_id', ids).order('id').range(from, to)
      ),
    ])
    for (const b of boards) {
      const s = out.get(b.workspace_id)
      if (!s) continue
      s.board_count++
      if (!s.last_activity || b.updated_at > s.last_activity) s.last_activity = b.updated_at
    }
    const userIds = [...new Set([...members.map((m) => m.user_id), ...list.map((w) => w.owner)])]
    const { data: profiles } = userIds.length
      ? await client.from('profiles').select('id, display_name, avatar_url').in('id', userIds)
      : { data: [] }
    const byId = new Map((profiles ?? []).map((p) => [p.id as string, p as { display_name: string | null; avatar_url: string | null }]))
    for (const w of list) {
      const s = out.get(w.id)
      if (s) s.owner_name = byId.get(w.owner)?.display_name || null
    }
    members.sort((a, b) => a.created_at.localeCompare(b.created_at))
    for (const m of members) {
      const s = out.get(m.workspace_id)
      if (!s) continue
      s.member_count++
      if (s.members.length < 4) {
        const p = byId.get(m.user_id)
        s.members.push({ id: m.user_id, name: p?.display_name || 'Member', avatar_url: p?.avatar_url ?? null })
      }
    }
  } catch {
    // stats are decoration: the list still works without them
  }
  return out
}

/** POST /api/workspaces — create a new workspace */
export async function POST(req: NextRequest) {
  const { supabase, user } = await authedUser()
  if (!supabase || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { name?: string }
  const name = (body.name ?? '').trim()
  if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 })

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36)

  const { data: ws, error: wsErr } = await supabase
    .from('workspaces')
    .insert({ name, slug, owner_id: user.id })
    .select('id, name, slug, owner_id, created_at')
    .single()

  if (wsErr || !ws) return NextResponse.json({ error: wsErr?.message ?? 'Failed to create workspace' }, { status: 500 })

  await supabase.from('workspace_members').insert({ workspace_id: ws.id, user_id: user.id, role: 'owner' })

  return NextResponse.json({ workspace: ws }, { status: 201 })
}
