'use client'

import React from 'react'
import { CloudOff, Loader2 } from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import type { CanvasElement } from '@/types/elements'

/** A file added this recently without its cloud copy is most likely still uploading */
const UPLOADING_WINDOW_MS = 10 * 60 * 1000

/** A picture, video, audio or document whose file has not reached the cloud yet */
export function useNotUploaded(element: CanvasElement): boolean {
  const cloudOn = useCanvasStore((s) => s.cloudSyncStatus !== 'local')
  const c = element.content as { assetId?: string; storagePath?: string }
  return cloudOn && ['image', 'video', 'audio', 'file'].includes(element.type) && !!c.assetId && !c.storagePath
}

/** Still on its way to the cloud: null, or who is uploading it ('' when it is you) */
export function useUploadingBy(element: CanvasElement): string | null {
  const notUploaded = useNotUploaded(element)
  const myId = useCanvasStore((s) => s.currentUser.id)
  if (!notUploaded || Date.now() - (element.createdAt || 0) > UPLOADING_WINDOW_MS) return null
  const c = element.content as { createdBy?: string; createdByName?: string }
  if (!c.createdBy || c.createdBy === myId) return ''
  return c.createdByName || 'A teammate'
}

/** Tag on such a card: "Uploading · name" while it uploads, then "Not uploaded" if it never arrives */
export function NotUploadedBadge({ element, className = 'top-2 left-2' }: { element: CanvasElement; className?: string }) {
  const notUploaded = useNotUploaded(element)
  const uploadingBy = useUploadingBy(element)
  if (!notUploaded) return null
  if (uploadingBy !== null) {
    return (
      <div
        className={`absolute ${className} z-30 flex items-center gap-1 bg-blue-600/95 text-white rounded-full px-1.5 py-0.5 text-[10px] font-semibold shadow-xs pointer-events-auto`}
        title={uploadingBy ? `${uploadingBy} is uploading this file. It appears here as soon as it is done.` : 'Uploading to the cloud'}
      >
        <Loader2 className="w-3 h-3 animate-spin" />
        <span>{uploadingBy ? `Uploading · ${uploadingBy}` : 'Uploading…'}</span>
      </div>
    )
  }
  return (
    <div
      className={`absolute ${className} z-30 flex items-center gap-1 bg-amber-500/95 text-white rounded-full px-1.5 py-0.5 text-[10px] font-semibold shadow-xs pointer-events-auto`}
      title="Not uploaded yet: only the computer this was added on has the file. It uploads automatically the next time that computer opens this workspace while online. Until then, teammates cannot open it."
    >
      <CloudOff className="w-3 h-3" />
      <span>Not uploaded</span>
    </div>
  )
}
