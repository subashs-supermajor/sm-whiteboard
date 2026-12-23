/**
 * Connects a signed-in user to THEIR cloud workspace, so everything they do
 * is stored in Supabase (and each user only ever sees their own data).
 *
 *  1. Find or create the user's personal workspace.
 *  2. Cloud workspace empty and this browser holds boards that belong to
 *     this user (or to nobody yet): upload them first, so nothing is lost.
 *     Boards left in the browser by a DIFFERENT account are never uploaded.
 *  3. Load the workspace from the cloud (replacing the browser copy) and
 *     start syncing every change.
 *
 * If the upload fails, the browser copy is kept and nothing is replaced.
 */

import { useCanvasStore } from '@/store/canvasStore'
import { getOrCreatePersonalWorkspace, getWorkspace } from './workspaceRepository'
import { getWorkspaceBoards } from './boardRepository'
import { syncService } from './syncService'
import { startWorkspaceLive, stopWorkspaceLive } from './workspaceLive'
import { getLocalUserClaim, setLocalUserClaim, isUntouchedDemoData } from '@/lib/persistence'
import { inspectLocalWorkspace } from '@/lib/migration/localMigration'
import { setActivityUser, logActivity, flushActivity } from '@/lib/activity/activityLog'
import { attachActivityLogging } from '@/lib/activity/storeActivity'
import { createClient } from '@/lib/supabase/client'
import { usePreferences, setAccountPreferenceSync, preferencesDiff } from '@/lib/preferences'

export interface CloudSessionResult {
  ok: boolean
  workspaceId?: string
  /** Boards uploaded from this browser on first sign-in */
  uploadedBoards?: number
  error?: string
}

let started: string | null = null

export async function startCloudSession(
  user: { id: string; email?: string | null },
  targetWorkspaceId?: string
): Promise<CloudSessionResult> {
  const store = useCanvasStore.getState()

  attachActivityLogging()
  setActivityUser(user.id)
  void connectAccountPreferences()
  // One "signed in" record per browser tab session
  try {
    const key = `milanote_activity_signed_in_${user.id}`
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1')
      logActivity('signed_in', { target_type: 'user', target_id: user.id })
    }
  } catch {
    // sessionStorage unavailable
  }

  let workspaceId = targetWorkspaceId
  if (!workspaceId && typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('milanote_active_workspace')
      if (stored) workspaceId = stored
    } catch {}
  }

  // The chosen workspace and the personal one are looked up at the same time
  const [wsCheck, personal] = await Promise.all([
    workspaceId ? getWorkspace(workspaceId) : Promise.resolve(null),
    getOrCreatePersonalWorkspace(user.id, user.email ?? undefined),
  ])
  if (wsCheck && (!wsCheck.success || !wsCheck.workspace)) workspaceId = undefined

  let isPersonal = false
  if (!workspaceId) {
    if (!personal.success || !personal.workspace) {
      store.setCloudSyncStatus('error')
      return { ok: false, error: personal.error || 'Could not open your cloud workspace.' }
    }
    workspaceId = personal.workspace.id
    isPersonal = true
  } else if (personal.success && personal.workspace?.id === workspaceId) {
    isPersonal = true
  }

  try {
    localStorage.setItem('milanote_active_workspace', workspaceId)
  } catch {}

  const sessionKey = `${user.id}:${workspaceId}`
  if (started === sessionKey && syncService.isActive()) return { ok: true, workspaceId }

  if (syncService.isActive()) {
    syncService.endSession()
  }

  const cloud = await getWorkspaceBoards(workspaceId)
  if (!cloud.success) {
    store.setCloudSyncStatus('error')
    return { ok: false, workspaceId, error: cloud.error || 'Could not read your cloud boards.' }
  }

  let uploadedBoards = 0
  // Migration ONLY runs if this is the user's primary personal workspace on first sign-in
  if (isPersonal && (cloud.boards ?? []).length === 0) {
    const claim = getLocalUserClaim()
    const mine = claim === null || claim === user.id
    const { summary, snapshot } = await inspectLocalWorkspace()
    // The untouched sample board is not the user's work: start them clean
    const demoOnly = isUntouchedDemoData({ boards: snapshot.boards, elements: snapshot.elements })
    if (mine && summary.hasDataToMigrate && !demoOnly) {
      const result = await store.migrateLocalWorkspace(user.id, user.email ?? undefined)
      if (!result.success) {
        // Undo the partial upload (the workspace was empty a moment ago), so the
        // next sign-in tries again from scratch instead of loading half the
        // boards over the browser copy. The browser copy itself is untouched.
        await removeAllWorkspaceBoards(workspaceId)
        store.setCloudSyncStatus('error')
        return { ok: false, workspaceId, error: result.error || 'Uploading your boards to the cloud failed.' }
      }
      uploadedBoards = result.migratedBoards
    }
    if (claim === null) setLocalUserClaim(user.id)
  }

  // Boards uploaded just now are not in `cloud.boards`, so read them again then
  const loaded = await store.loadWorkspaceFromCloud(workspaceId, uploadedBoards > 0 ? undefined : cloud.boards)
  if (!loaded) return { ok: false, workspaceId, error: 'Loading your workspace from the cloud failed.' }
  // Teammates' and editor-link changes show up without reloading
  startWorkspaceLive()
  started = sessionKey
  return { ok: true, workspaceId, uploadedBoards }
}

/** Deletes every board of a workspace (their cards go with them) */
async function removeAllWorkspaceBoards(workspaceId: string): Promise<void> {
  const supabase = createClient()
  if (!supabase) return
  // Children before parents, so parent/child references never block the delete
  for (let pass = 0; pass < 20; pass++) {
    const { data } = await supabase.from('boards').select('id, parent_id').eq('workspace_id', workspaceId)
    if (!data || data.length === 0) return
    const parents = new Set(data.map((b: { parent_id: string | null }) => b.parent_id).filter(Boolean))
    const leaves = data.filter((b: { id: string }) => !parents.has(b.id)).map((b: { id: string }) => b.id)
    if (leaves.length === 0) return
    await supabase.from('boards').delete().in('id', leaves)
  }
}

/**
 * Settings follow the account: take the account's copy when it is newer than
 * this browser's, and save every change back (only values that differ from
 * the defaults, to keep the sign-in token small).
 */
async function connectAccountPreferences(): Promise<void> {
  const supabase = createClient()
  if (!supabase) return
  try {
    const { data } = await supabase.auth.getUser()
    usePreferences.getState().adoptAccountCopy(data?.user?.user_metadata?.preferences)
  } catch {
    // keep this browser's settings
  }
  setAccountPreferenceSync((prefs) => {
    void supabase.auth
      .updateUser({ data: { preferences: { ...preferencesDiff(prefs), updatedAt: prefs.updatedAt } } })
      .catch(() => {})
  })
}

/** Saves pending changes and stops syncing (call before signing out) */
export async function endCloudSession(): Promise<void> {
  stopWorkspaceLive()
  try {
    await syncService.flush()
  } catch {
    // best effort
  }
  await flushActivity()
  syncService.endSession()
  setActivityUser(null)
  setAccountPreferenceSync(null)
  started = null
}
