/**
 * Cloud Workspace Repository
 * Phase 2.11 — Authentication & Cloud Database Foundation
 */

import { createClient } from '../supabase/client.ts'
import type { DbWorkspace } from './cloudTypes.ts'

export async function getOrCreatePersonalWorkspace(
  userId: string,
  userEmail?: string
): Promise<{ success: boolean; workspace?: DbWorkspace; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }

  try {
    // 1. Check if user already owns a workspace
    const { data: existing, error: fetchErr } = await supabase
      .from('workspaces')
      .select('*')
      .eq('owner_id', userId)
      .order('created_at', { ascending: true })
      .limit(1)

    if (fetchErr) {
      return { success: false, error: fetchErr.message }
    }

    if (existing && existing.length > 0) {
      return { success: true, workspace: existing[0] as DbWorkspace }
    }

    // 2. Create personal workspace for user
    const username = userEmail ? userEmail.split('@')[0] : 'Personal'
    const name = `${username}'s Workspace`
    const slug = `${username.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-workspace`

    const { data: created, error: insertErr } = await supabase
      .from('workspaces')
      .insert({
        name,
        slug,
        owner_id: userId,
      })
      .select('*')
      .single()

    if (insertErr || !created) {
      return { success: false, error: insertErr?.message || 'Failed to create workspace.' }
    }

    // Add owner to workspace_members
    await supabase.from('workspace_members').insert({
      workspace_id: created.id,
      user_id: userId,
      role: 'owner',
    })

    return { success: true, workspace: created as DbWorkspace }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown workspace error'
    return { success: false, error: message }
  }
}

export async function getWorkspace(
  workspaceId: string
): Promise<{ success: boolean; workspace?: DbWorkspace; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, error: 'Supabase client is not configured.' }
  }

  try {
    const { data, error } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', workspaceId)
      .maybeSingle()

    if (error) {
      return { success: false, error: error.message }
    }
    if (!data) {
      return { success: false, error: 'Workspace not found' }
    }
    return { success: true, workspace: data as DbWorkspace }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown workspace error'
    return { success: false, error: message }
  }
}

export async function getUserWorkspaces(
  userId: string
): Promise<{ success: boolean; workspaces: DbWorkspace[]; error?: string }> {
  const supabase = createClient()
  if (!supabase) {
    return { success: false, workspaces: [], error: 'Supabase client is not configured.' }
  }

  try {
    const { data, error } = await supabase
      .from('workspaces')
      .select('*')
      .order('created_at', { ascending: true })

    if (error) {
      return { success: false, workspaces: [], error: error.message }
    }

    return { success: true, workspaces: (data || []) as DbWorkspace[] }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown workspace error'
    return { success: false, workspaces: [], error: message }
  }
}

export interface WorkspaceAccess {
  /** owner/admin/member can edit, viewer is read-only */
  access: 'owner' | 'editor' | 'viewer'
  /**
   * Neither owner nor member: a super admin looking at someone else's
   * workspace. They can edit it; the audit log records that they opened it.
   */
  adminOnly: boolean
}

/** The signed-in user's role in a workspace, as the editor uses it */
export async function getMyWorkspaceAccess(workspaceId: string, userId: string): Promise<WorkspaceAccess> {
  const supabase = createClient()
  if (!supabase || !userId) return { access: 'owner', adminOnly: false }
  try {
    const [{ data: member }, { data: ws }] = await Promise.all([
      supabase.from('workspace_members').select('role').eq('workspace_id', workspaceId).eq('user_id', userId).maybeSingle(),
      supabase.from('workspaces').select('owner_id').eq('id', workspaceId).maybeSingle(),
    ])
    if ((ws as { owner_id?: string } | null)?.owner_id === userId) return { access: 'owner', adminOnly: false }
    const role = (member as { role?: string } | null)?.role
    if (role === 'viewer') return { access: 'viewer', adminOnly: false }
    if (role === 'admin' || role === 'member') return { access: 'editor', adminOnly: false }
    if (role === 'owner') return { access: 'owner', adminOnly: false }
    // Not a member: only a super admin can open it
    return { access: 'editor', adminOnly: true }
  } catch {
    return { access: 'owner', adminOnly: false }
  }
}
