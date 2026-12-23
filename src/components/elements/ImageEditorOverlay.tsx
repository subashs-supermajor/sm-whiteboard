'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Crop, RotateCcw, FlipHorizontal2, FlipVertical2, Loader2 } from 'lucide-react'
import type { ImageElement, ImageSource } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { getImageUrlForAsset, saveImageBlob } from '@/lib/imageStorage'
import { resolveCloudImageUrl, uploadImageToCloudIfActive } from '@/lib/cloud/imageAssets'
import {
  INITIAL_EDIT,
  FULL_CROP,
  WIPE_TIMING,
  computeBackgroundMask,
  dragCrop,
  easeInOut,
  featherMask,
  flipDisplayedHorizontally,
  flipDisplayedVertically,
  isUnchanged,
  keptShare,
  outputSize,
  rotateLeft,
  rotatedSize,
  wipeMask,
  type CropHandle,
  type EditState,
} from '@/lib/imageEditing'

export type ImageEditorMode = 'edit' | 'background'

interface Props {
  element: ImageElement
  mode: ImageEditorMode
  onClose: () => void
}

/** Largest side of a saved picture */
const MAX_OUTPUT_SIDE = 4096
/** Largest side used to find the background (the cut is then scaled up) */
const MASK_SIDE = 900
/** Largest side of the picture with its background removed */
const CUTOUT_SIDE = 2400

/** The first wipe in each direction per picture is slow; later ones are quick */
const wipedBefore = new Set<string>()

async function resolveUrl(src: ImageSource): Promise<string | null> {
  if (src.assetId) {
    const local = await getImageUrlForAsset(src.assetId).catch(() => null)
    if (local) return local
  }
  if (src.storagePath) {
    const signed = await resolveCloudImageUrl(src.storagePath)
    if (signed) return signed
  }
  return src.imageUrl && !src.imageUrl.startsWith('blob:') ? src.imageUrl : null
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    if (/^https?:/i.test(url)) img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('load'))
    img.src = url
  })
}

function canvasBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('This picture could not be saved.'))), type, 0.92)
  )
}

/** Draws the picture rotated, flipped and cropped to fill a canvas of outW x outH */
function drawEdited(ctx: CanvasRenderingContext2D, img: HTMLImageElement, s: EditState, outW: number, outH: number) {
  const iw = img.naturalWidth
  const ih = img.naturalHeight
  const r = rotatedSize(iw, ih, s.rotation)
  const cw = s.crop.w * r.width
  const ch = s.crop.h * r.height
  ctx.save()
  ctx.clearRect(0, 0, outW, outH)
  ctx.scale(outW / cw, outH / ch)
  ctx.translate(-s.crop.x * r.width, -s.crop.y * r.height)
  ctx.translate(r.width / 2, r.height / 2)
  ctx.rotate((s.rotation * Math.PI) / 180)
  ctx.scale(s.flipH ? -1 : 1, s.flipV ? -1 : 1)
  ctx.drawImage(img, -iw / 2, -ih / 2)
  ctx.restore()
}

function isTainted(canvas: HTMLCanvasElement): boolean {
  try {
    canvas.getContext('2d')?.getImageData(0, 0, 1, 1)
    return false
  } catch {
    return true
  }
}

const TAINTED_MESSAGE =
  "This picture comes from a website that doesn't allow it to be edited. Download it and drop the file onto the board to edit it."

/** Saves a new picture into the card (this device first, then the cloud when signed in) */
async function storePicture(element: ImageElement, blob: Blob, fileName: string) {
  const saved = await saveImageBlob(blob, fileName)
  const cloud = await uploadImageToCloudIfActive(element.boardId, blob, { width: saved.width, height: saved.height })
  return {
    assetId: saved.assetId,
    imageUrl: saved.objectUrl,
    cloudAssetId: cloud.uploaded ? cloud.cloudAssetId : undefined,
    storagePath: cloud.uploaded ? cloud.storagePath : undefined,
    originalWidth: saved.width,
    originalHeight: saved.height,
    aspectRatio: saved.aspectRatio,
  } satisfies ImageSource
}

/** Where the card's current picture lives */
function pictureOf(c: ImageSource): ImageSource {
  return {
    assetId: c.assetId,
    cloudAssetId: c.cloudAssetId,
    storagePath: c.storagePath,
    imageUrl: c.imageUrl,
    originalWidth: c.originalWidth,
    originalHeight: c.originalHeight,
    aspectRatio: c.aspectRatio,
  }
}

type EditResult =
  | { kind: 'edited'; blob: Blob; type: string; source: ImageSource; state: EditState }
  | { kind: 'original'; source: ImageSource }

/** Card height for a picture: its shape, plus room for a caption on framed cards */
function cardHeight(width: number, aspect: number | undefined, caption: string | undefined, frameless: boolean) {
  return Math.max(60, Math.round(width / (aspect || 1)) + (caption && !frameless ? 40 : 0))
}

/**
 * Full-screen image editor.
 *   edit:        crop, rotate, flip horizontally / vertically
 *   background:  remove (or bring back) the picture's background
 */
export function ImageEditorOverlay({ element, mode, onClose }: Props) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const content = element.content
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [viewport, setViewport] = useState({ w: 1200, h: 800 })

  useEffect(() => {
    const update = () => setViewport({ w: window.innerWidth, h: window.innerHeight })
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  // While open, keys belong to the editor (Delete must not delete the card, arrows must not pan)
  const busyRef = useRef(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopImmediatePropagation()
      if (e.key === 'Escape' && !busyRef.current) onClose()
    }
    const block = (e: Event) => e.stopImmediatePropagation()
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('paste', block, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('paste', block, true)
    }
  }, [onClose])

  const stageMax = { w: Math.min(viewport.w * 0.92, 1500), h: Math.max(200, viewport.h - 170) }
  const fit = (w: number, h: number) => {
    const s = Math.min(stageMax.w / w, stageMax.h / h, 4)
    return { w: Math.round(w * s), h: Math.round(h * s) }
  }

  if (typeof document === 'undefined') return null
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'edit' ? 'Edit image' : 'Image background'}
      className="fixed inset-0 z-[300] bg-[#2b2f36]/80 backdrop-blur-[1px] flex flex-col items-center justify-center select-none"
      onMouseDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      {mode === 'edit' ? (
        <EditMode
          element={element}
          fit={fit}
          saving={saving}
          onError={setError}
          onCancel={onClose}
          onSave={async (result: EditResult) => {
            setSaving(true)
            busyRef.current = true
            try {
              const frameless = !!content.backgroundRemoved
              // Earlier "before background removal" picture no longer matches the edited one
              const { bgOriginal: _drop, editSource: _s, editState: _e, ...rest } = content
              if (result.kind === 'original') {
                // Back to the untouched picture: nothing to render
                updateElement(element.id, {
                  height: cardHeight(element.width, result.source.aspectRatio, content.caption, frameless),
                  content: { ...rest, ...result.source },
                } as Partial<ImageElement>)
              } else {
                const ext = result.type === 'image/png' ? 'png' : 'jpg'
                const pic = await storePicture(element, result.blob, `edited.${ext}`)
                updateElement(element.id, {
                  height: cardHeight(element.width, pic.aspectRatio, content.caption, frameless),
                  // The original and the settings are kept, so the next edit starts from all of it
                  content: { ...rest, ...pic, editSource: result.source, editState: result.state },
                } as Partial<ImageElement>)
              }
              onClose()
            } catch (err) {
              setError(err instanceof Error ? err.message : 'This picture could not be saved.')
            } finally {
              setSaving(false)
              busyRef.current = false
            }
          }}
        />
      ) : (
        <BackgroundMode
          element={element}
          fit={fit}
          saving={saving}
          busyRef={busyRef}
          onError={setError}
          onCancel={onClose}
          onSave={async (result) => {
            setSaving(true)
            busyRef.current = true
            try {
              if (result.kind === 'removed') {
                const pic = await storePicture(element, result.blob, 'no-background.png')
                // Crop history goes with the "before" picture (the cut-out starts fresh)
                const { editSource, editState, ...rest } = content
                const original = { ...pictureOf(content), editSource, editState }
                updateElement(element.id, {
                  height: cardHeight(element.width, pic.aspectRatio, content.caption, true),
                  content: { ...rest, ...pic, backgroundColor: 'transparent', backgroundRemoved: true, bgOriginal: original },
                } as Partial<ImageElement>)
              } else {
                const o = content.bgOriginal!
                const { bgOriginal: _o, backgroundRemoved: _b, backgroundColor: _c, ...rest } = content
                updateElement(element.id, {
                  height: cardHeight(element.width, o.aspectRatio, content.caption, false),
                  content: {
                    ...rest,
                    assetId: o.assetId,
                    cloudAssetId: o.cloudAssetId,
                    storagePath: o.storagePath,
                    imageUrl: o.imageUrl,
                    originalWidth: o.originalWidth,
                    originalHeight: o.originalHeight,
                    aspectRatio: o.aspectRatio,
                    ...(o.editSource ? { editSource: o.editSource, editState: o.editState } : {}),
                  },
                } as Partial<ImageElement>)
              }
              onClose()
            } catch (err) {
              setError(err instanceof Error ? err.message : 'This picture could not be saved.')
            } finally {
              setSaving(false)
              busyRef.current = false
            }
          }}
        />
      )}
      {error && (
        <div role="alert" className="absolute top-6 left-1/2 -translate-x-1/2 max-w-[min(560px,90vw)] rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-[13px] text-red-700 shadow-lg">
          {error}
          <button type="button" onClick={() => setError('')} className="ml-3 font-semibold underline cursor-pointer">
            OK
          </button>
        </div>
      )}
    </div>,
    document.body
  )
}

// ---------------------------------------------------------------- shared bits

function useSource(src: ImageSource | null, onError: (m: string) => void) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const key = src ? `${src.assetId}|${src.storagePath}|${src.imageUrl}` : ''
  useEffect(() => {
    if (!src) return
    let alive = true
    void (async () => {
      const u = await resolveUrl(src)
      if (!u) return alive && onError('This picture is not available on this device.')
      try {
        const loaded = await loadImage(u)
        if (!alive) return
        setUrl(u)
        setImg(loaded)
      } catch {
        if (alive) onError(TAINTED_MESSAGE)
      }
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return { img, url }
}

function Bar({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-white rounded-lg shadow-xl px-2.5 py-1.5">
      {children}
    </div>
  )
}

function ToolButton({ label, active, onClick, children, disabled }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`w-8 h-8 flex items-center justify-center rounded-md text-milanote-dark transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default ${
        active ? 'bg-milanote-blue/10 text-milanote-blue ring-1 ring-milanote-blue/40' : 'hover:bg-gray-100'
      }`}
    >
      {children}
    </button>
  )
}

function CancelSave({ onCancel, onSave, canSave, saving, disabled }: { onCancel: () => void; onSave: () => void; canSave: boolean; saving: boolean; disabled?: boolean }) {
  return (
    <>
      <button
        type="button"
        onClick={onCancel}
        disabled={saving || disabled}
        className="ml-2 px-3 py-1.5 rounded-md border border-gray-300 text-[12.5px] font-semibold text-milanote-dark hover:bg-gray-50 cursor-pointer disabled:opacity-40"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={!canSave || saving || disabled}
        className="px-3 py-1.5 rounded-md text-[12.5px] font-semibold bg-milanote-dark text-white disabled:bg-gray-200 disabled:text-gray-400 cursor-pointer disabled:cursor-default inline-flex items-center gap-1.5"
      >
        {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        Save
      </button>
    </>
  )
}

function Loading() {
  return (
    <div className="flex items-center gap-2 text-white/90 text-[13px]">
      <Loader2 className="w-5 h-5 animate-spin" /> Loading picture…
    </div>
  )
}

// ---------------------------------------------------------------- crop / rotate / flip

function EditMode({
  element,
  fit,
  saving,
  onError,
  onCancel,
  onSave,
}: {
  element: ImageElement
  fit: (w: number, h: number) => { w: number; h: number }
  saving: boolean
  onError: (m: string) => void
  onCancel: () => void
  onSave: (result: EditResult) => void
}) {
  // Always edit the uncropped original, starting from the last crop / rotation / flips
  const c = element.content
  const source = c.editSource ?? pictureOf(c)
  const initial: EditState = c.editSource && c.editState ? c.editState : INITIAL_EDIT
  const { img } = useSource(source, onError)
  const [state, setState] = useState<EditState>(initial)
  const changed = JSON.stringify(state) !== JSON.stringify(initial)
  // A cropped picture opens showing all of the original with its crop box
  const [cropping, setCropping] = useState(() => {
    const k = initial.crop
    return k.x > 1e-6 || k.y > 1e-6 || k.w < 1 - 1e-6 || k.h < 1 - 1e-6
  })
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // While cropping, the whole picture is shown with the crop box on top
  const shown: EditState = cropping ? { ...state, crop: FULL_CROP } : state
  const natural = img ? outputSize(img.naturalWidth, img.naturalHeight, shown) : { width: 1, height: 1 }
  const box = fit(natural.width, natural.height)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!img || !canvas) return
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(box.w * ratio)
    canvas.height = Math.round(box.h * ratio)
    const ctx = canvas.getContext('2d')
    if (ctx) drawEdited(ctx, img, shown, canvas.width, canvas.height)
  }, [img, box.w, box.h, shown.rotation, shown.flipH, shown.flipV, shown.crop.x, shown.crop.y, shown.crop.w, shown.crop.h]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!img) return
    if (isUnchanged(state)) {
      onSave({ kind: 'original', source })
      return
    }
    try {
      const out = outputSize(img.naturalWidth, img.naturalHeight, state)
      const s = Math.min(1, MAX_OUTPUT_SIDE / Math.max(out.width, out.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(out.width * s))
      canvas.height = Math.max(1, Math.round(out.height * s))
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('This picture could not be saved.')
      drawEdited(ctx, img, state, canvas.width, canvas.height)
      if (isTainted(canvas)) throw new Error(TAINTED_MESSAGE)
      // Pictures with see-through parts stay PNG
      const type = element.content.backgroundRemoved || /png|gif|webp/i.test(element.content.imageUrl || '') ? 'image/png' : 'image/jpeg'
      onSave({ kind: 'edited', blob: await canvasBlob(canvas, type), type, source, state })
    } catch (err) {
      onError(err instanceof Error ? err.message : 'This picture could not be saved.')
    }
  }

  return (
    <>
      {img ? (
        <div className="relative shadow-2xl" style={{ width: box.w, height: box.h }}>
          <canvas
            ref={canvasRef}
            className={`w-full h-full ${element.content.backgroundRemoved ? 'bg-[length:16px_16px] bg-[conic-gradient(#e5e7eb_25%,#fff_0_50%,#e5e7eb_0_75%,#fff_0)]' : ''}`}
          />
          {cropping && (
            <CropBox crop={state.crop} width={box.w} height={box.h} onChange={(crop) => setState((s) => ({ ...s, crop }))} />
          )}
        </div>
      ) : (
        <Loading />
      )}
      <Bar>
        <ToolButton label={cropping ? 'Finish cropping' : 'Crop'} active={cropping} disabled={!img} onClick={() => setCropping((c) => !c)}>
          <Crop className="w-4 h-4" />
        </ToolButton>
        <ToolButton label="Rotate left" disabled={!img} onClick={() => setState(rotateLeft)}>
          <RotateCcw className="w-4 h-4" />
        </ToolButton>
        <ToolButton label="Flip horizontally" disabled={!img} onClick={() => setState(flipDisplayedHorizontally)}>
          <FlipHorizontal2 className="w-4 h-4" />
        </ToolButton>
        <ToolButton label="Flip vertically" disabled={!img} onClick={() => setState(flipDisplayedVertically)}>
          <FlipVertical2 className="w-4 h-4" />
        </ToolButton>
        <button
          type="button"
          onClick={() => setState(INITIAL_EDIT)}
          disabled={!img || isUnchanged(state)}
          title="Back to the original picture"
          className="ml-1 px-2 py-1.5 rounded-md text-[12.5px] font-semibold text-milanote-dark hover:bg-gray-100 cursor-pointer disabled:opacity-40 disabled:cursor-default"
        >
          Reset
        </button>
        <CancelSave onCancel={onCancel} onSave={() => void save()} canSave={!!img && changed} saving={saving} />
      </Bar>
    </>
  )
}

const HANDLES: { id: CropHandle; style: React.CSSProperties; cursor: string }[] = [
  { id: 'nw', style: { left: -6, top: -6 }, cursor: 'nwse-resize' },
  { id: 'n', style: { left: 'calc(50% - 6px)', top: -6 }, cursor: 'ns-resize' },
  { id: 'ne', style: { right: -6, top: -6 }, cursor: 'nesw-resize' },
  { id: 'e', style: { right: -6, top: 'calc(50% - 6px)' }, cursor: 'ew-resize' },
  { id: 'se', style: { right: -6, bottom: -6 }, cursor: 'nwse-resize' },
  { id: 's', style: { left: 'calc(50% - 6px)', bottom: -6 }, cursor: 'ns-resize' },
  { id: 'sw', style: { left: -6, bottom: -6 }, cursor: 'nesw-resize' },
  { id: 'w', style: { left: -6, top: 'calc(50% - 6px)' }, cursor: 'ew-resize' },
]

function CropBox({ crop, width, height, onChange }: { crop: EditState['crop']; width: number; height: number; onChange: (c: EditState['crop']) => void }) {
  const start = (handle: CropHandle) => (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const from = { x: e.clientX, y: e.clientY }
    const initial = crop
    const move = (ev: PointerEvent) => onChange(dragCrop(initial, handle, (ev.clientX - from.x) / width, (ev.clientY - from.y) / height))
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  return (
    <div
      onPointerDown={start('move')}
      className="absolute border-2 border-white cursor-move"
      style={{
        left: crop.x * width,
        top: crop.y * height,
        width: crop.w * width,
        height: crop.h * height,
        boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)',
      }}
    >
      {/* Rule-of-thirds guides */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-1/3 top-0 bottom-0 border-l border-white/40" />
        <div className="absolute left-2/3 top-0 bottom-0 border-l border-white/40" />
        <div className="absolute top-1/3 left-0 right-0 border-t border-white/40" />
        <div className="absolute top-2/3 left-0 right-0 border-t border-white/40" />
      </div>
      {HANDLES.map((h) => (
        <div
          key={h.id}
          onPointerDown={start(h.id)}
          className="absolute w-3 h-3 bg-white rounded-sm shadow"
          style={{ ...h.style, cursor: h.cursor }}
        />
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- background

type BackgroundResult = { kind: 'removed'; blob: Blob } | { kind: 'restored' }

function BackgroundMode({
  element,
  fit,
  saving,
  busyRef,
  onError,
  onCancel,
  onSave,
}: {
  element: ImageElement
  fit: (w: number, h: number) => { w: number; h: number }
  saving: boolean
  busyRef: React.MutableRefObject<boolean>
  onError: (m: string) => void
  onCancel: () => void
  onSave: (r: BackgroundResult) => void
}) {
  const c = element.content
  const startedRemoved = !!c.backgroundRemoved
  // The picture with its background: the saved original when it was removed before
  const withBackground: ImageSource | null = startedRemoved ? c.bgOriginal ?? null : c
  const original = useSource(withBackground, onError)
  const current = useSource(startedRemoved ? c : null, onError)

  const [on, setOn] = useState(startedRemoved)
  const [cutout, setCutout] = useState<{ url: string; blob: Blob | null } | null>(null)
  const [processing, setProcessing] = useState(false)
  const [wipe, setWipe] = useState<{ direction: 'remove' | 'restore'; progress: number } | null>(null)
  const frame = useRef<number | null>(null)

  useEffect(() => {
    if (startedRemoved && current.url && !cutout) setCutout({ url: current.url, blob: null })
  }, [startedRemoved, current.url, cutout])
  useEffect(() => () => {
    if (frame.current) cancelAnimationFrame(frame.current)
  }, [])

  const busy = processing || !!wipe
  useEffect(() => {
    busyRef.current = busy || saving
  }, [busy, saving, busyRef])

  const animate = useCallback((direction: 'remove' | 'restore', ms: number) => {
    return new Promise<void>((resolve) => {
      const t0 = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ms)
        setWipe({ direction, progress: easeInOut(t) })
        if (t < 1) frame.current = requestAnimationFrame(step)
        else {
          setWipe(null)
          resolve()
        }
      }
      frame.current = requestAnimationFrame(step)
    })
  }, [])

  const makeCutout = async (img: HTMLImageElement): Promise<{ url: string; blob: Blob }> => {
    // Let the "Removing background" state paint before the heavy work
    await new Promise((r) => setTimeout(r, 30))
    const w = img.naturalWidth
    const h = img.naturalHeight
    const ms = Math.min(1, MASK_SIDE / Math.max(w, h))
    const small = document.createElement('canvas')
    small.width = Math.max(1, Math.round(w * ms))
    small.height = Math.max(1, Math.round(h * ms))
    const sctx = small.getContext('2d', { willReadFrequently: true })!
    sctx.drawImage(img, 0, 0, small.width, small.height)
    let pixels: ImageData
    try {
      pixels = sctx.getImageData(0, 0, small.width, small.height)
    } catch {
      throw new Error(TAINTED_MESSAGE)
    }
    const raw = computeBackgroundMask(pixels.data, small.width, small.height)
    const share = keptShare(raw)
    if (share > 0.985 || share < 0.01) {
      throw new Error("No clear background was found in this picture, so there's nothing to remove.")
    }
    const soft = featherMask(raw, small.width, small.height, 1)
    const maskData = sctx.createImageData(small.width, small.height)
    for (let i = 0; i < soft.length; i++) maskData.data[i * 4 + 3] = soft[i]
    sctx.putImageData(maskData, 0, 0)

    const os = Math.min(1, CUTOUT_SIDE / Math.max(w, h))
    const out = document.createElement('canvas')
    out.width = Math.max(1, Math.round(w * os))
    out.height = Math.max(1, Math.round(h * os))
    const octx = out.getContext('2d')!
    octx.drawImage(img, 0, 0, out.width, out.height)
    octx.globalCompositeOperation = 'destination-in'
    octx.imageSmoothingEnabled = true
    octx.imageSmoothingQuality = 'high'
    octx.drawImage(small, 0, 0, out.width, out.height)
    const blob = await canvasBlob(out, 'image/png')
    return { url: URL.createObjectURL(blob), blob }
  }

  const toggle = async () => {
    if (busy || saving || !original.img) return
    const key = `${element.id}:`
    if (!on) {
      setOn(true)
      const first = !wipedBefore.has(key + 'remove')
      let next = cutout
      if (!next) {
        setProcessing(true)
        const t0 = performance.now()
        try {
          next = await makeCutout(original.img)
        } catch (err) {
          setProcessing(false)
          setOn(false)
          onError(err instanceof Error ? err.message : 'The background could not be removed.')
          return
        }
        const wait = (first ? WIPE_TIMING.firstRemoveProcessingMs : 0) - (performance.now() - t0)
        if (wait > 0) await new Promise((r) => setTimeout(r, wait))
        setCutout(next)
        setProcessing(false)
      }
      await animate('remove', first ? WIPE_TIMING.firstRemoveMs : WIPE_TIMING.repeatMs)
      wipedBefore.add(key + 'remove')
    } else {
      setOn(false)
      const first = !wipedBefore.has(key + 'restore')
      await animate('restore', first ? WIPE_TIMING.firstRestoreMs : WIPE_TIMING.repeatMs)
      wipedBefore.add(key + 'restore')
    }
  }

  useEffect(() => () => {
    if (cutout?.blob) URL.revokeObjectURL(cutout.url)
  }, [cutout])

  const save = () => {
    if (on && !startedRemoved && cutout?.blob) onSave({ kind: 'removed', blob: cutout.blob })
    else if (!on && startedRemoved) onSave({ kind: 'restored' })
  }

  // Layer with the background on top of the cut-out picture
  const topStyle: React.CSSProperties = wipe
    ? { maskImage: wipeMask(wipe.direction, wipe.progress), WebkitMaskImage: wipeMask(wipe.direction, wipe.progress) }
    : on && !processing
    ? { opacity: 0 }
    : {}

  const img = original.img ?? current.img
  const box = img ? fit(img.naturalWidth, img.naturalHeight) : null
  const cannotRestore = startedRemoved && !c.bgOriginal

  return (
    <>
      {box && (original.url || current.url) ? (
        <div className="relative shadow-2xl overflow-hidden" style={{ width: box.w, height: box.h }}>
          {/* Checkerboard shows where the background has been removed */}
          <div className="absolute inset-0 bg-[length:18px_18px] bg-[conic-gradient(#eceef1_25%,#ffffff_0_50%,#eceef1_0_75%,#ffffff_0)]" />
          {cutout && <img src={cutout.url} alt="" draggable={false} className="absolute inset-0 w-full h-full object-contain" />}
          {original.url && (
            <img src={original.url} alt="" draggable={false} className="absolute inset-0 w-full h-full object-contain" style={topStyle} />
          )}
          {processing && (
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute inset-0 bg-white/20" />
              <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent animate-[bgscan_1.1s_ease-in-out_infinite]" />
              <div className="absolute top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 rounded-full bg-milanote-dark/85 text-white text-[12px] px-3 py-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Removing background…
              </div>
            </div>
          )}
        </div>
      ) : (
        <Loading />
      )}
      <Bar>
        <label className={`flex items-center gap-2 pl-1 pr-2 text-[12.5px] text-milanote-dark ${cannotRestore ? 'opacity-50' : 'cursor-pointer'}`} title={cannotRestore ? 'The original picture was replaced by an edit, so it cannot be brought back' : undefined}>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="Remove background"
            disabled={busy || saving || !original.img || cannotRestore}
            onClick={() => void toggle()}
            className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:cursor-default ${on ? 'bg-[#43a047]' : 'bg-gray-300'}`}
          >
            <span className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
          </button>
          Remove background
        </label>
        <CancelSave onCancel={onCancel} onSave={save} canSave={on !== startedRemoved && (!on || !!cutout?.blob)} saving={saving} disabled={busy} />
      </Bar>
    </>
  )
}
