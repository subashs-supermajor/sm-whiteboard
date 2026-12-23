'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Upload, Link2, X, MapPin, ExternalLink, Music, Film, Download } from 'lucide-react'
import type { AudioElement, VideoElement, MapElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { getImageUrlForAsset, getImageBlob, saveMediaBlob, validateMediaFile } from '@/lib/imageStorage'
import { uploadImageToCloudIfActive, resolveCloudImageUrl } from '@/lib/cloud/imageAssets'
import { parseAudioUrl, parseVideoUrl, mapEmbedUrl, mapOpenUrl } from '@/lib/embeds'
import { formatBytes } from '@/lib/export/zip'
import { fixSampleMediaUrl } from '@/lib/sampleMedia'
import { useCanEdit, NO_DRAG } from './useCanEdit'

// ---------------------------------------------------------------- shared
/** Resolves a device-local upload (IndexedDB), cloud storagePath, or stored link to a playable URL */
export function usePlayableUrl(
  assetId: string | undefined,
  url: string,
  storagePath?: string
): string | null {
  const [resolved, setResolved] = useState<string | null>(() => {
    if (url && !url.startsWith('blob:')) return url
    return null
  })

  useEffect(() => {
    let alive = true
    const resolve = async () => {
      // 1. Try local IndexedDB
      if (assetId) {
        const local = await getImageUrlForAsset(assetId).catch(() => null)
        if (alive && local) {
          setResolved(local)
          return
        }
      }
      // 2. Try cloud storagePath
      if (storagePath) {
        const signed = await resolveCloudImageUrl(storagePath).catch(() => null)
        if (alive && signed) {
          setResolved(signed)
          return
        }
      }
      // 3. Fallback to url if remote
      if (alive) {
        setResolved(url && !url.startsWith('blob:') ? url : null)
      }
    }
    void resolve()
    return () => {
      alive = false
    }
  }, [assetId, url, storagePath])

  return resolved
}

function SourcePicker({
  kind,
  onFile,
  onLink,
}: {
  kind: 'audio' | 'video'
  onFile: (file: File) => Promise<string | null>
  onLink: (link: string) => string | null
}) {
  const [link, setLink] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const Icon = kind === 'audio' ? Music : Film

  return (
    <div className="flex-1 flex flex-col justify-center gap-2 px-3 py-2">
      <div className="flex items-center gap-2 text-[11.5px] text-milanote-muted">
        <Icon className="w-3.5 h-3.5" />
        {kind === 'audio' ? 'Add an audio file or link' : 'Add a YouTube/Vimeo link or a video file'}
      </div>
      <div {...NO_DRAG} className="flex items-center gap-1.5">
        <input
          value={link}
          onChange={(e) => {
            setLink(e.target.value)
            setError(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              setError(onLink(link))
            }
          }}
          placeholder={kind === 'audio' ? 'https://…/song.mp3' : 'https://youtube.com/watch?v=…'}
          aria-label={`${kind} link`}
          className="flex-1 min-w-0 px-2 py-1.5 text-[12px] rounded-md border border-milanote-border outline-none focus:border-milanote-blue"
        />
        <button
          type="button"
          onClick={() => setError(onLink(link))}
          disabled={!link.trim()}
          aria-label="Add link"
          title="Add link"
          className="h-[30px] px-2 rounded-md bg-milanote-dark text-white disabled:opacity-40 cursor-pointer"
        >
          <Link2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        className="self-start inline-flex items-center gap-1.5 text-[11.5px] font-medium text-milanote-blue hover:underline disabled:opacity-50 cursor-pointer"
      >
        <Upload className="w-3.5 h-3.5" />
        {busy ? 'Saving…' : `Upload ${kind} file`}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept={`${kind}/*`}
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          setBusy(true)
          setError(await onFile(file))
          setBusy(false)
        }}
      />
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  )
}

function CardHeader({
  icon,
  title,
  showTitle = true,
  onClear,
  onDownload,
  canEdit,
  children,
}: {
  icon: React.ReactNode
  title: string
  showTitle?: boolean
  onClear?: () => void
  onDownload?: () => void
  canEdit: boolean
  children?: React.ReactNode
}) {
  return (
    <div className="h-8 shrink-0 flex items-center gap-1.5 px-2.5 border-b border-milanote-border/70 bg-gray-50/80">
      {icon}
      {showTitle && title ? (
        <span className="text-[11.5px] font-medium text-milanote-dark truncate flex-1" title={title}>
          {title}
        </span>
      ) : (
        <div className="flex-1" />
      )}
      {children}
      {onDownload && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onDownload()
          }}
          aria-label="Download"
          title="Download video"
          className="w-6 h-6 flex items-center justify-center rounded text-milanote-muted hover:text-milanote-dark hover:bg-gray-200 cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      )}
      {canEdit && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Remove card"
          title="Remove card"
          className="w-6 h-6 flex items-center justify-center rounded text-milanote-muted hover:bg-gray-200 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}

/**
 * Embedded frames swallow mouse events, so the card could not be dragged or
 * selected. Until the card is selected, a transparent shield sits on top;
 * once selected, the embed is fully interactive (play, scroll, zoom).
 */
export function EmbedArea({ elementId, className, children }: { elementId: string; className: string; children: React.ReactNode }) {
  const isSelected = useCanvasStore((s) => s.selectedElementIds.includes(elementId))
  // Pressing the shield selects the card; keep the shield until that press
  // ends, otherwise it would vanish mid-press and the embed would swallow the drag.
  const [pressing, setPressing] = useState(false)
  useEffect(() => {
    if (!pressing) return
    const release = () => setPressing(false)
    window.addEventListener('pointerup', release)
    window.addEventListener('dragend', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('dragend', release)
    }
  }, [pressing])
  const live = isSelected && !pressing
  return (
    // Only a live embed opts out of card dragging
    <div {...(live ? NO_DRAG : {})} className={`relative ${className}`}>
      {!live && (
        <div
          className="absolute inset-0 z-10"
          title="Select the card, then click again to interact"
          onPointerDown={() => setPressing(true)}
        />
      )}
      {children}
    </div>
  )
}

// ---------------------------------------------------------------- audio
export function AudioElementView({ element }: { element: AudioElement }) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const deleteElement = useCanvasStore((s) => s.deleteElement)
  const canEdit = useCanEdit()
  const { title, url, assetId, storagePath } = element.content
  const playable = usePlayableUrl(assetId, url, storagePath)
  const hasSource = !!(assetId || url || storagePath)
  // Files kept only on this computer are uploaded by lib/cloud/uploadBackfill

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-md border border-milanote-border shadow-xs overflow-hidden">
      <CardHeader
        icon={<Music className="w-3.5 h-3.5 text-[#43a047] shrink-0" />}
        title={hasSource ? title || 'Audio' : 'Audio'}
        canEdit={canEdit}
        onClear={() => deleteElement(element.id)}
      />
      {!hasSource ? (
        canEdit ? (
          <SourcePicker
            kind="audio"
            onLink={(link) => {
              const res = parseAudioUrl(link)
              if (!res.ok) return res.reason
              const name = decodeURIComponent(res.url.split('/').pop()?.split('?')[0] || 'Audio link')
              updateElement(element.id, { content: { title: name, url: res.url } })
              return null
            }}
            onFile={async (file) => {
              const v = validateMediaFile(file, 'audio')
              if (!v.valid) return v.error ?? 'Invalid file'
              try {
                const saved = await saveMediaBlob(file)
                const cloud = await uploadImageToCloudIfActive(element.boardId, file)
                updateElement(element.id, {
                  content: {
                    ...element.content,
                    title: '',
                    url: saved.objectUrl,
                    assetId: saved.assetId,
                    ...(cloud.uploaded ? { cloudAssetId: cloud.cloudAssetId, storagePath: cloud.storagePath } : {}),
                  },
                })
                return null
              } catch {
                return 'Could not save the file on this device.'
              }
            }}
          />
        ) : (
          <p className="flex-1 flex items-center justify-center text-[11.5px] text-milanote-muted">No audio</p>
        )
      ) : (
        <div {...NO_DRAG} className="flex-1 flex items-center px-2.5">
          {playable ? (
            <audio controls preload="metadata" src={playable} className="w-full h-9" />
          ) : (
            <p className="text-[11px] text-amber-700">This file is stored on another device.</p>
          )}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- video
export function VideoElementView({ element }: { element: VideoElement }) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const deleteElement = useCanvasStore((s) => s.deleteElement)
  const canEdit = useCanEdit()
  const { title, fileName, size, assetId, storagePath } = element.content
  const url = fixSampleMediaUrl(element.content.url)
  // The video's own width and height, read from the file once it loads
  const [realSize, setRealSize] = useState<{ w: number; h: number } | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  // The size this card last fitted itself to. When the layout does not let the
  // video area follow the card's height (inside a column, with a caption),
  // it is not fitted again until someone resizes the card, so it never loops.
  const fittedRef = useRef<string | null>(null)

  // The card takes the video's shape, so the picture fills it with no black
  // bars: its height follows the width (on load, and after a resize)
  useEffect(() => {
    const area = videoRef.current?.parentElement
    if (!realSize || !area || !canEdit) return
    if (fittedRef.current === `${element.width}x${element.height}`) return
    const areaW = area.clientWidth
    const areaH = area.clientHeight
    if (!areaW || !areaH) return
    const wanted = Math.round((areaW * realSize.h) / realSize.w)
    if (Math.abs(wanted - areaH) <= 2) return
    const height = Math.max(80, element.height + (wanted - areaH))
    fittedRef.current = `${element.width}x${height}`
    if (height !== element.height) updateElement(element.id, { height }, false)
  }, [realSize, element.width, element.height, element.id, canEdit, updateElement])

  const playable = usePlayableUrl(assetId, url, storagePath)
  const hasSource = !!(assetId || url || storagePath)
  const parsed = !assetId && !storagePath && url ? parseVideoUrl(url) : null

  const displayName = fileName || title || 'Video'
  const [isEditingName, setIsEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(displayName)

  useEffect(() => {
    setNameDraft(displayName)
  }, [displayName])

  const commitName = () => {
    setIsEditingName(false)
    const trimmed = nameDraft.trim() || displayName
    if (canEdit && trimmed !== displayName) {
      updateElement(element.id, {
        content: {
          ...element.content,
          ...(fileName !== undefined ? { fileName: trimmed } : { title: trimmed }),
        },
      })
    }
  }

  // Files kept only on this computer are uploaded by lib/cloud/uploadBackfill

  const downloadHref = playable || url || null
  const downloadName = fileName || (title || 'video').trim().replace(/[^a-zA-Z0-9_\-. ]/g, '') + '.mp4'

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-md border border-milanote-border shadow-xs overflow-hidden">
      {!hasSource ? (
        <>
          <CardHeader
            icon={<Film className="w-3.5 h-3.5 text-[#7b5fd6] shrink-0" />}
            title=""
            showTitle={false}
            canEdit={canEdit}
            onClear={() => deleteElement(element.id)}
          />
          {canEdit ? (
            <SourcePicker
              kind="video"
              onLink={(link) => {
                const res = parseVideoUrl(link)
                if (res.kind === 'invalid') return res.reason
                const name =
                  res.kind === 'youtube' ? 'YouTube video' : res.kind === 'vimeo' ? 'Vimeo video' : 'Video'
                updateElement(element.id, { content: { title: name, url: link.trim() } })
                return null
              }}
              onFile={async (file) => {
                const v = validateMediaFile(file, 'video')
                if (!v.valid) return v.error ?? 'Invalid file'
                try {
                  const saved = await saveMediaBlob(file)
                  const cloud = await uploadImageToCloudIfActive(element.boardId, file)
                  updateElement(element.id, {
                    content: {
                      ...element.content,
                      title: '',
                      fileName: file.name,
                      size: file.size,
                      url: saved.objectUrl,
                      assetId: saved.assetId,
                      ...(cloud.uploaded ? { cloudAssetId: cloud.cloudAssetId, storagePath: cloud.storagePath } : {}),
                    },
                  })
                  return null
                } catch {
                  return 'Could not save the file on this device.'
                }
              }}
            />
          ) : (
            <p className="flex-1 flex items-center justify-center text-[11.5px] text-milanote-muted">No video</p>
          )}
        </>
      ) : (
        <>
          {/* Responsive video area */}
          <EmbedArea elementId={element.id} className="flex-1 min-h-0 bg-black relative overflow-hidden">
            {parsed && (parsed.kind === 'youtube' || parsed.kind === 'vimeo') ? (
              <iframe
                src={parsed.embedUrl}
                title={displayName}
                className="absolute inset-0 w-full h-full border-0"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                loading="lazy"
              />
            ) : playable ? (
              <video
                controls
                preload="metadata"
                src={playable}
                ref={videoRef}
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget
                  if (v.videoWidth && v.videoHeight) setRealSize({ w: v.videoWidth, h: v.videoHeight })
                }}
                className="w-full h-full object-contain"
              />
            ) : (
              <p className="absolute inset-0 flex items-center justify-center text-[11px] text-amber-300 px-3 text-center">
                {parsed?.kind === 'invalid' ? parsed.reason : 'This file is stored on another device.'}
              </p>
            )}
          </EmbedArea>

          {/* Milanote-style footer bar: dog-ear page with blue play triangle, filename, Download - size */}
          <div className="shrink-0 flex items-center gap-2.5 px-3 py-2.5 bg-white border-t border-milanote-border/70 select-none">
            {/* Dog-ear page icon with blue play triangle */}
            <div
              aria-hidden="true"
              className="relative shrink-0 w-7 h-9 bg-white border border-[#d5d8dc] rounded-[3px] shadow-2xs flex items-center justify-center overflow-hidden"
            >
              <span className="absolute top-0 right-0 w-2 h-2 bg-[#f0f2f5] border-b border-l border-[#d5d8dc] rounded-bl-[2px]" />
              <svg width="11" height="12" viewBox="0 0 11 12" fill="none" className="mt-0.5 ml-0.5">
                <path
                  d="M1.5 1.5L9.5 6L1.5 10.5V1.5Z"
                  stroke="#3b82f6"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="min-w-0 flex-1">
              {isEditingName ? (
                <input
                  autoFocus
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={commitName}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitName()
                    if (e.key === 'Escape') {
                      setNameDraft(displayName)
                      setIsEditingName(false)
                    }
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full px-1 py-0.5 text-[12.5px] font-bold text-gray-800 bg-white border border-milanote-blue rounded outline-none leading-snug"
                />
              ) : (
                <div
                  onClick={(e) => {
                    if (canEdit) {
                      e.stopPropagation()
                      setIsEditingName(true)
                    }
                  }}
                  onDoubleClick={(e) => e.stopPropagation()}
                  className={`text-[12.5px] font-bold text-gray-800 truncate leading-snug rounded px-1 -mx-1 transition-colors ${
                    canEdit ? 'cursor-text hover:bg-black/5' : ''
                  }`}
                  title={canEdit ? 'Click to rename' : displayName}
                >
                  {displayName}
                </div>
              )}

              <div className="text-[11px] text-gray-500 mt-0.5 leading-none flex items-center gap-1.5 flex-wrap">
                {downloadHref ? (
                  <a
                    {...NO_DRAG}
                    data-download-link
                    href={downloadHref}
                    download={downloadName}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-500 underline hover:text-gray-800 cursor-pointer"
                  >
                    Download
                  </a>
                ) : (
                  <span className="text-gray-400">Download</span>
                )}
                {size && size > 0 ? (
                  <>
                    <span className="text-gray-400">-</span>
                    <span>{formatBytes(size)}</span>
                  </>
                ) : null}

                {realSize && (
                  <>
                    <span className="text-gray-400">-</span>
                    <span title="The video's own size">
                      {realSize.w}×{realSize.h}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Caption bar attached directly below video */}
      {(element.content.showCaption || Boolean(element.content.caption)) && (
        <div
          className="bg-white border-t border-[#e2e5e9] px-3 py-2.5 relative flex items-center min-h-[40px] cursor-text shrink-0"
          onClick={(e) => {
            e.stopPropagation()
            window.dispatchEvent(new CustomEvent('caption-editing-start', { detail: { elementId: element.id } }))
          }}
        >
          <div
            style={{
              fontWeight: element.content.captionBold ? 'bold' : 'normal',
              fontStyle: element.content.captionItalic ? 'italic' : 'normal',
              textDecoration: [
                element.content.captionStrike ? 'line-through' : '',
                element.content.captionUnderline ? 'underline' : '',
              ]
                .filter(Boolean)
                .join(' ') || 'none',
              textAlign: element.content.captionAlign || 'left',
              color: element.content.captionTextColor || '#1e293b',
              fontSize:
                element.content.captionSize === 'small'
                  ? '11px'
                  : element.content.captionSize === 'large'
                  ? '15px'
                  : '13px',
            }}
            className="w-full text-[13px] leading-snug truncate"
          >
            {element.content.caption ? (
              <span>{element.content.caption}</span>
            ) : (
              <span className="text-[#9ca3af] font-normal not-italic">Add a caption</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- map
export function MapElementView({ element }: { element: MapElement }) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const canEdit = useCanEdit()
  const { query } = element.content
  const [draft, setDraft] = useState(query)
  const [editing, setEditing] = useState(!query)

  useEffect(() => {
    setDraft(query)
    if (query) setEditing(false)
  }, [query])

  const submit = () => {
    const q = draft.trim()
    if (!q) return
    updateElement(element.id, { content: { query: q } })
    setEditing(false)
  }

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-md border border-milanote-border shadow-xs overflow-hidden">
      <CardHeader
        icon={<MapPin className="w-3.5 h-3.5 text-[#e5483b] shrink-0" />}
        title={query || 'Map'}
        canEdit={false}
      >
        {query && !editing && (
          <>
            {canEdit && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="text-[11px] text-milanote-blue hover:underline px-1 cursor-pointer"
              >
                Change
              </button>
            )}
            <a
              href={mapOpenUrl(query)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open in Google Maps"
              title="Open in Google Maps"
              className="w-6 h-6 flex items-center justify-center rounded text-milanote-muted hover:bg-gray-200"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </>
        )}
      </CardHeader>

      {editing && canEdit ? (
        <div {...NO_DRAG} className="flex-1 flex flex-col justify-center gap-2 px-3">
          <label className="text-[11.5px] text-milanote-muted" htmlFor={`map-${element.id}`}>
            Search for a place or address
          </label>
          <div className="flex gap-1.5">
            <input
              id={`map-${element.id}`}
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit()
                if (e.key === 'Escape' && query) {
                  setDraft(query)
                  setEditing(false)
                }
              }}
              placeholder="e.g. Eiffel Tower, Paris"
              className="flex-1 min-w-0 px-2 py-1.5 text-[12px] rounded-md border border-milanote-border outline-none focus:border-milanote-blue"
            />
            <button
              type="button"
              onClick={submit}
              disabled={!draft.trim()}
              className="px-2.5 rounded-md bg-milanote-dark text-white text-[12px] font-medium disabled:opacity-40 cursor-pointer"
            >
              Show
            </button>
          </div>
          {query && (
            <button
              type="button"
              onClick={() => {
                setDraft(query)
                setEditing(false)
              }}
              className="self-start text-[11px] text-milanote-muted hover:underline cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      ) : query ? (
        <EmbedArea elementId={element.id} className="flex-1 bg-gray-100">
          <iframe
            src={mapEmbedUrl(query)}
            title={`Map of ${query}`}
            className="absolute inset-0 w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </EmbedArea>
      ) : (
        <p className="flex-1 flex items-center justify-center text-[11.5px] text-milanote-muted">No location</p>
      )}
    </div>
  )
}
