import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

async function authedUser() {
  const supabase = await createClient()
  if (!supabase) return { supabase: null, user: null }
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

/** PATCH /api/workspaces/[id] — rename a workspace (owner only) */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, user } = await authedUser()
  if (!supabase || !user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { name?: string }
  const name = (body.name ?? '').trim()
  if (!name) return NextResponse.json({ error: 'Enter a name.' }, { status: 400 })

  const { data, error } = await supabase
    .from('workspaces')
    .update({ name, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('owner_id', user.id)
    .select('id, name, slug, owner_id, created_at')
    .single()

  if (error || !data) return NextResponse.json({ error: 'Only the owner can rename it.' }, { status: 404 })
  return NextResponse.json({ workspace: data })
}

/** DELETE /api/workspaces/[id] — delete a workspace (owner only, not the last one) */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, user } = await authedUser()
  if (!supabase || !user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  const { count } = await supabase
    .from('workspaces')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', user.id)

  if ((count ?? 0) <= 1) {
    return NextResponse.json({ error: "You can't delete your only workspace." }, { status: 400 })
  }

  const { error } = await supabase
    .from('workspaces')
    .delete()
    .eq('id', id)
    .eq('owner_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
