/**
 * Live updates for the open workspace: changes teammates save, or that are
 * made through a board's editor link, appear on this screen within a few
 * seconds, without a page reload. See livePull for how it works.
 */
import { useCanvasStore } from '@/store/canvasStore'
import { createClient } from '@/lib/supabase/client'
import { syncService } from './syncService'
import { createLivePull } from './livePull'
import { dbElementToCanvasElement } from './elementMapping'
import type { DbElement } from './cloudTypes'
import type { Board } from '@/types/board'
import { startCommentSync, stopCommentSync } from '@/lib/comments/commentSync'
import { scheduleUploadBackfill } from './uploadBackfill'

let live: ReturnType<typeof createLivePull> | null = null

/*
 * "Saved" pings: after this device writes changes, everyone else in the
 * workspace is told at once and fetches them, instead of waiting for the next
 * check. The regular check stays as a fallback for missed pings.
 */
type PingChannel = ReturnType<NonNullable<ReturnType<typeof createClient>>['channel']>
let pingChannel: PingChannel | null = null
let pingWorkspace: string | null = null
let pullSoon: ReturnType<typeof setTimeout> | null = null
let stopSavedListener: (() => void) | null = null
let stopWorkspaceWatch: (() => void) | null = null

function leavePings() {
  if (pingChannel) {
    const ch = pingChannel
    void ch.unsubscribe().catch(() => {}).finally(() => createClient()?.removeChannel(ch))
  }
  pingChannel = null
  pingWorkspace = null
}

function joinPings(): PingChannel | null {
  const workspaceId = useCanvasStore.getState().activeWorkspaceId
  if (pingChannel && pingWorkspace === workspaceId) return pingChannel
  leavePings()
  const supabase = createClient()
  if (!supabase || !workspaceId) return null
  pingWorkspace = workspaceId
  pingChannel = supabase
    .channel(`workspace-saved-${workspaceId}`, { config: { broadcast: { self: false } } })
    .on('broadcast', { event: 'saved' }, () => {
      if (pullSoon) return
      pullSoon = setTimeout(() => {
        pullSoon = null
        void live?.pullNow()
      }, 150)
    })
    .subscribe()
  return pingChannel
}

const onOnline = () => scheduleUploadBackfill(2000)

export function startWorkspaceLive() {
  // Comments travel both ways too (share-link visitors, teammates)
  startCommentSync()
  // Files kept only on this computer so far go up to the cloud
  scheduleUploadBackfill(5000)
  if (typeof window !== 'undefined') {
    window.removeEventListener('online', onOnline)
    window.addEventListener('online', onOnline)
  }
  if (live) return
  live = createLivePull({
    source: {
      async versions(boardId) {
        const supabase = createClient()
        const workspaceId = useCanvasStore.getState().activeWorkspaceId
        if (!supabase || !workspaceId) return null
        const { data: boardRows, error: boardErr } = await supabase
          .from('boards')
          .select('id, title, slug, parent_id, created_at, updated_at')
          .eq('workspace_id', workspaceId)
        if (boardErr) return null
        const boards: Record<string, Board> = {}
        for (const b of boardRows ?? []) {
          boards[b.id] = {
            id: b.id,
            title: b.title,
            slug: b.slug || String(b.title).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            parentId: b.parent_id,
            createdAt: b.created_at ? Date.parse(b.created_at) : Date.now(),
            updatedAt: b.updated_at ? Date.parse(b.updated_at) : Date.now(),
          }
        }
        const versions: Record<string, number> = {}
        for (let from = 0; ; from += 1000) {
          const { data, error } = await supabase
            .from('board_elements')
            .select('id, updated_at')
            .eq('board_id', boardId)
            .order('id', { ascending: true })
            .range(from, from + 999)
          if (error) return null
          for (const r of data ?? []) versions[r.id as string] = Date.parse(r.updated_at as string)
          if (!data || data.length < 1000) break
        }
        return { boards, versions }
      },
      async rows(ids) {
        const supabase = createClient()
        if (!supabase) return null
        const { data, error } = await supabase.from('board_elements').select('*').in('id', ids)
        if (error) return null
        return ((data ?? []) as DbElement[]).map(dbElementToCanvasElement)
      },
    },
    getLocal: () => useCanvasStore.getState(),
    getBaseline: () => syncService.getBaseline(),
    // Not while a template is previewed on the board: merging would save the preview over the real cards
    canApply: () => syncService.isActive() && !syncService.isBusy() && !useCanvasStore.getState().previewingTemplateId,
    saveCount: () => syncService.writeCount(),
    apply: (merged) => useCanvasStore.getState().applyRemoteChanges(merged),
    intervalMs: 2000,
  })
  live.start()

  joinPings()
  stopSavedListener = syncService.subscribeSaved(() => {
    void joinPings()?.send({ type: 'broadcast', event: 'saved', payload: {} }).catch(() => {})
  })
  stopWorkspaceWatch = useCanvasStore.subscribe((state, prev) => {
    if (state.activeWorkspaceId !== prev.activeWorkspaceId) joinPings()
  })
}

export function stopWorkspaceLive() {
  stopCommentSync()
  if (typeof window !== 'undefined') window.removeEventListener('online', onOnline)
  live?.stop()
  live = null
  stopSavedListener?.()
  stopSavedListener = null
  stopWorkspaceWatch?.()
  stopWorkspaceWatch = null
  if (pullSoon) clearTimeout(pullSoon)
  pullSoon = null
  leavePings()
}
