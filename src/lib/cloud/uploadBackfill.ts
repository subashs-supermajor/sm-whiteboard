/**
 * Uploads files that so far exist only on this computer: cards whose
 * picture, video, audio or document was added before it could be uploaded
 * (offline, or before the bucket accepted that type). Runs over every board
 * of the open workspace, one file at a time, whenever this browser has the
 * file. Other people then see the card instead of "stored on another device".
 */
import { useCanvasStore } from '@/store/canvasStore'
import { getImageBlob } from '@/lib/imageStorage'
import { syncService } from './syncService'
import { uploadImageToCloudIfActive } from './imageAssets'
import { createClient } from '@/lib/supabase/client'
import type { CanvasElement } from '@/types/elements'

const FILE_TYPES = new Set(['image', 'video', 'audio', 'file'])
/** Cards tried this session (uploaded, failed, or not on this computer) */
const tried = new Set<string>()
let running = false
let timer: ReturnType<typeof setTimeout> | null = null

/** The saved card already points to a cloud file */
async function alreadyUploaded(id: string): Promise<boolean> {
  const supabase = createClient()
  if (!supabase) return false
  const { data } = await supabase.from('board_elements').select('content->>storagePath').eq('id', id).maybeSingle()
  const path = (data as Record<string, unknown> | null)?.storagePath
  return typeof path === 'string' && path.length > 0
}

function waiting(el: CanvasElement): boolean {
  if (!FILE_TYPES.has(el.type) || tried.has(el.id)) return false
  const c = el.content as { assetId?: string; storagePath?: string }
  return !!c.assetId && !c.storagePath
}

async function run(): Promise<void> {
  if (running || !syncService.isActive()) return
  running = true
  try {
    for (;;) {
      const state = useCanvasStore.getState()
      if (state.workspaceAccess === 'viewer' || !syncService.isActive()) return
      const el = Object.values(state.elements).find(waiting)
      if (!el) return
      tried.add(el.id)
      const c = el.content as { assetId: string; fileName?: string; mimeType?: string; originalWidth?: number; originalHeight?: number }
      const blob = await getImageBlob(c.assetId).catch(() => null)
      if (!blob) continue // added on another computer: that one uploads it
      if (await alreadyUploaded(el.id)) continue // another tab or computer did it meanwhile
      const cloud = await uploadImageToCloudIfActive(
        el.boardId,
        blob,
        { width: c.originalWidth, height: c.originalHeight },
        { fileName: c.fileName, mimeType: c.mimeType }
      )
      if (!cloud.uploaded) {
        if (cloud.error) console.warn(`[upload] ${c.fileName || el.type} stays on this computer:`, cloud.error)
        continue
      }
      // The card may have been deleted or already linked while uploading
      const now = useCanvasStore.getState().elements[el.id]
      const linked = now && !(now.content as { storagePath?: string }).storagePath
        ? useCanvasStore.getState().attachCloudFile(el.id, cloud.cloudAssetId, cloud.storagePath)
        : false
      if (!linked) void fetch('/api/assets/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetIds: [cloud.cloudAssetId] }),
      }).catch(() => {})
    }
  } finally {
    running = false
  }
}

/**
 * Only one tab uploads at a time: with the board open in two tabs, both
 * would otherwise upload the same files and one copy would go unused.
 */
function runInOneTab() {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
  if (!locks) return void run()
  void locks.request('sm-whiteboard-upload-backfill', { ifAvailable: true }, async (lock) => {
    if (lock) await run()
  })
}

/** Looks for files to upload shortly (after a workspace opens, a board loads) */
export function scheduleUploadBackfill(delayMs = 3000) {
  if (typeof window === 'undefined') return
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    runInOneTab()
  }, delayMs)
}
