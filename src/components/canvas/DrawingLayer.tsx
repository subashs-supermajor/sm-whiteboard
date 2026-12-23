'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useCanvasStore } from '@/store/canvasStore'
import { DrawPoint, DrawStroke, CanvasElement } from '@/types/elements'
import { usePreferences } from '@/lib/preferences'
import { StrokePath } from './StrokePath'
import { inkWidthFactor } from '@/lib/ink'
import {
  PenTool,
  MousePointer2,
  Eraser,
  Undo2,
  Redo2,
  Check,
  X,
  Palette,
  Minus,
} from 'lucide-react'

interface DrawingLayerProps {
  containerRef: React.RefObject<HTMLDivElement | null>
}

const PRESET_COLORS = [
  { name: 'Charcoal', hex: '#2b3442' },
  { name: 'Pure Black', hex: '#0f172a' },
  { name: 'Super Major Blue', hex: '#3b82f6' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Violet', hex: '#8b5cf6' },
  { name: 'Coral Red', hex: '#ef4444' },
  { name: 'Hot Pink', hex: '#ec4899' },
  { name: 'Orange', hex: '#f4511e' },
  { name: 'White', hex: '#ffffff' },
]

const STROKE_WIDTHS = [
  { label: 'Fine', value: 2, iconSize: 2 },
  { label: 'Medium', value: 4, iconSize: 4 },
  { label: 'Thick', value: 8, iconSize: 7 },
  { label: 'Bold', value: 14, iconSize: 11 },
]

export function DrawingLayer({ containerRef }: DrawingLayerProps) {
  const isDrawingMode = useCanvasStore((s) => s.isDrawingMode)
  const setDrawingMode = useCanvasStore((s) => s.setDrawingMode)
  const panX = useCanvasStore((s) => s.panX)
  const panY = useCanvasStore((s) => s.panY)
  const zoom = useCanvasStore((s) => s.zoom)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const elements = useCanvasStore((s) => s.elements)
  const boards = useCanvasStore((s) => s.boards)

  // Drawing tools & settings
  const [activeTool, setActiveTool] = useState<'pen' | 'select' | 'eraser'>('pen')
  const [strokeColor, setStrokeColor] = useState<string>('#2b3442')
  const [strokeWidth, setStrokeWidth] = useState<number>(4)
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false)
  const [isWidthPickerOpen, setIsWidthPickerOpen] = useState(false)

  // Stroke collection with undo/redo
  const [strokes, setStrokes] = useState<DrawStroke[]>([])
  const [undoStack, setUndoStack] = useState<DrawStroke[][]>([])
  const [redoStack, setRedoStack] = useState<DrawStroke[][]>([])
  const [currentStroke, setCurrentStroke] = useState<DrawPoint[] | null>(null)

  const isPointerDownRef = useRef(false)
  const colorPickerRef = useRef<HTMLDivElement>(null)
  const widthPickerRef = useRef<HTMLDivElement>(null)

  // Close floating popovers when clicking outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        colorPickerRef.current &&
        !colorPickerRef.current.contains(e.target as Node)
      ) {
        setIsColorPickerOpen(false)
      }
      if (
        widthPickerRef.current &&
        !widthPickerRef.current.contains(e.target as Node)
      ) {
        setIsWidthPickerOpen(false)
      }
    }
    window.addEventListener('mousedown', handleOutside)
    return () => window.removeEventListener('mousedown', handleOutside)
  }, [])

  // Coordinate conversion from screen viewport to canvas world
  const toWorld = useCallback(
    (clientX: number, clientY: number): DrawPoint => {
      const rect = containerRef.current?.getBoundingClientRect()
      const originX = rect?.left ?? 0
      const originY = rect?.top ?? 0
      return {
        x: (clientX - originX - panX) / zoom,
        y: (clientY - originY - panY) / zoom,
      }
    },
    [containerRef, panX, panY, zoom]
  )

  // Distance helper for eraser hit testing
  const distToSegment = (p: DrawPoint, v: DrawPoint, w: DrawPoint) => {
    const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2
    if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y)
    let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2
    t = Math.max(0, Math.min(1, t))
    return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)))
  }

  const pointsToPath = (points: DrawPoint[]) => {
    if (points.length === 0) return ''
    if (points.length === 1) {
      return `M ${points[0].x} ${points[0].y} L ${points[0].x + 0.01} ${points[0].y + 0.01}`
    }
    return points.reduce((acc, pt, idx) => {
      return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`
    }, '')
  }

  const eraseAt = (point: DrawPoint) => {
    const hitThreshold = 14 / zoom
    const remaining = strokes.filter((stroke) => {
      for (let i = 0; i < stroke.points.length - 1; i++) {
        const d = distToSegment(point, stroke.points[i], stroke.points[i + 1])
        if (d < hitThreshold) return false
      }
      return true
    })

    if (remaining.length !== strokes.length) {
      setUndoStack((prev) => [...prev, strokes])
      setRedoStack([])
      setStrokes(remaining)
    }
  }

  // Pointer event handlers for drawing overlay
  // Ink effect: last point's position and time, to measure pen speed
  const inkRef = useRef<{ x: number; y: number; t: number; w?: number } | null>(null)
  const withInk = (e: React.PointerEvent, p: DrawPoint): DrawPoint => {
    if (!usePreferences.getState().prefs.inkEffect) return p
    const now = performance.now()
    const last = inkRef.current
    const speed = last ? Math.hypot(e.clientX - last.x, e.clientY - last.y) / Math.max(1, now - last.t) : 0
    const w = inkWidthFactor(last?.w, speed, e.pressure)
    inkRef.current = { x: e.clientX, y: e.clientY, t: now, w }
    return { ...p, w: Math.round(w * 100) / 100 }
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return // Left click only
    e.stopPropagation()
    try {
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    } catch {}
    isPointerDownRef.current = true

    const worldPoint = toWorld(e.clientX, e.clientY)

    if (activeTool === 'pen') {
      inkRef.current = null
      setCurrentStroke([withInk(e, worldPoint)])
    } else if (activeTool === 'eraser') {
      eraseAt(worldPoint)
    }
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isPointerDownRef.current) return
    e.stopPropagation()

    const worldPoint = toWorld(e.clientX, e.clientY)

    if (activeTool === 'pen') {
      const p = withInk(e, worldPoint)
      setCurrentStroke((prev) => (prev ? [...prev, p] : [p]))
    } else if (activeTool === 'eraser') {
      eraseAt(worldPoint)
    }
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isPointerDownRef.current) return
    e.stopPropagation()
    isPointerDownRef.current = false
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {}

    if (activeTool === 'pen' && currentStroke && currentStroke.length > 0) {
      const newStroke: DrawStroke = {
        points: currentStroke,
        strokeColor,
        strokeWidth,
      }
      setUndoStack((prev) => [...prev, strokes])
      setRedoStack([])
      setStrokes((prev) => [...prev, newStroke])
      setCurrentStroke(null)
    }
  }

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return
    const prevStrokes = undoStack[undoStack.length - 1]
    setRedoStack((prev) => [...prev, strokes])
    setStrokes(prevStrokes)
    setUndoStack((prev) => prev.slice(0, -1))
  }, [undoStack, strokes])

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return
    const nextStrokes = redoStack[redoStack.length - 1]
    setUndoStack((prev) => [...prev, strokes])
    setStrokes(nextStrokes)
    setRedoStack((prev) => prev.slice(0, -1))
  }, [redoStack, strokes])

  const handleDiscard = useCallback(() => {
    setStrokes([])
    setCurrentStroke(null)
    setUndoStack([])
    setRedoStack([])
    setDrawingMode(false)
  }, [setDrawingMode])

  const handleSave = useCallback(() => {
    if (strokes.length === 0) {
      setDrawingMode(false)
      return
    }

    // Calculate bounding box of all drawn strokes
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity

    strokes.forEach((stroke) => {
      stroke.points.forEach((pt) => {
        if (pt.x < minX) minX = pt.x
        if (pt.y < minY) minY = pt.y
        if (pt.x > maxX) maxX = pt.x
        if (pt.y > maxY) maxY = pt.y
      })
    })

    const padding = 24
    const boxX = Math.round(minX - padding)
    const boxY = Math.round(minY - padding)
    const boxW = Math.max(Math.round(maxX - minX + padding * 2), 80)
    const boxH = Math.max(Math.round(maxY - minY + padding * 2), 80)

    // Normalize points relative to element top-left
    const normalizedStrokes: DrawStroke[] = strokes.map((s) => ({
      ...s,
      points: s.points.map((p) => ({
        x: Math.round(p.x - boxX),
        y: Math.round(p.y - boxY),
        ...(typeof p.w === 'number' ? { w: p.w } : {}),
      })),
    }))

    const store = useCanvasStore.getState()
    const content = {
      points: normalizedStrokes[0]?.points || [],
      strokeColor: normalizedStrokes[0]?.strokeColor || strokeColor,
      strokeWidth: normalizedStrokes[0]?.strokeWidth || strokeWidth,
      strokes: normalizedStrokes,
    }

    const id = store.addElement('draw', boxX, boxY, content)
    store.updateElement(
      id,
      {
        x: boxX,
        y: boxY,
        width: boxW,
        height: boxH,
      },
      false
    )

    // Reset local layer
    setStrokes([])
    setCurrentStroke(null)
    setUndoStack([])
    setRedoStack([])
    store.setDrawingMode(false)
  }, [strokes, strokeColor, strokeWidth, setDrawingMode])

  // Drawing Mode Keyboard Shortcuts
  useEffect(() => {
    if (!isDrawingMode) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Undo: Ctrl+Z / Cmd+Z (without shift)
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        e.stopPropagation()
        handleUndo()
        return
      }
      // Redo: Ctrl+Shift+Z / Cmd+Shift+Z / Ctrl+Y
      if (
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')
      ) {
        e.preventDefault()
        e.stopPropagation()
        handleRedo()
        return
      }
      // Escape: discard
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        handleDiscard()
        return
      }
      // Enter: save
      if (e.key === 'Enter') {
        e.preventDefault()
        e.stopPropagation()
        handleSave()
        return
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [isDrawingMode, handleUndo, handleRedo, handleDiscard, handleSave])

  if (!isDrawingMode) return null

  return (
    <>
      {/* Interactive Freehand SVG Drawing Layer */}
      <div
        style={{ touchAction: 'none' }}
        onMouseDown={(e) => e.stopPropagation()}
        className={`absolute inset-0 z-40 select-none ${
          activeTool === 'pen'
            ? 'cursor-crosshair pointer-events-auto'
            : activeTool === 'eraser'
            ? 'cursor-pointer pointer-events-auto'
            : 'cursor-default pointer-events-none'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <svg
          className="w-full h-full overflow-visible pointer-events-none"
          style={{
            transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
        >
          {/* Committed strokes */}
          {strokes.map((stroke, sIdx) => (
            <StrokePath key={sIdx} points={stroke.points} color={stroke.strokeColor} width={stroke.strokeWidth} />
          ))}

          {/* Current active stroke while drawing */}
          {currentStroke && currentStroke.length > 0 && (
            <StrokePath points={currentStroke} color={strokeColor} width={strokeWidth} />
          )}
        </svg>
      </div>

      {/* Floating Drawing Toolbar (Bottom Center, as in user image) */}
      <div
        data-canvas-hud
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="fixed bottom-7 left-1/2 -translate-x-1/2 bg-white rounded-2xl shadow-2xl border border-gray-200/90 px-3 py-2 flex items-center space-x-1.5 z-50 select-none animate-in fade-in slide-in-from-bottom-3 duration-150"
      >
        {/* Pen tool */}
        <button
          onClick={() => setActiveTool('pen')}
          title="Pen (Freehand draw)"
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            activeTool === 'pen'
              ? 'bg-[#eef2ff] text-[#3b82f6] ring-2 ring-[#3b82f6]/40 font-bold'
              : 'text-[#475569] hover:bg-gray-100 hover:text-black'
          }`}
        >
          <PenTool className="w-4 h-4" />
        </button>

        {/* Pointer / Select tool */}
        <button
          onClick={() => setActiveTool('select')}
          title="Pointer"
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            activeTool === 'select'
              ? 'bg-[#eef2ff] text-[#3b82f6] ring-2 ring-[#3b82f6]/40'
              : 'text-[#475569] hover:bg-gray-100 hover:text-black'
          }`}
        >
          <MousePointer2 className="w-4 h-4" />
        </button>

        {/* Eraser tool */}
        <button
          onClick={() => setActiveTool('eraser')}
          title="Eraser"
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            activeTool === 'eraser'
              ? 'bg-[#fee2e2] text-[#ef4444] ring-2 ring-[#ef4444]/40'
              : 'text-[#475569] hover:bg-gray-100 hover:text-black'
          }`}
        >
          <Eraser className="w-4 h-4" />
        </button>

        {/* Vertical Separator */}
        <div className="w-[1px] h-5 bg-gray-200 mx-1" />

        {/* Color Swatch Button with Popover */}
        <div className="relative" ref={colorPickerRef}>
          <button
            onClick={() => {
              setIsColorPickerOpen(!isColorPickerOpen)
              setIsWidthPickerOpen(false)
            }}
            title="Stroke Color"
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:scale-105 transition-transform cursor-pointer border border-black/10 shadow-xs"
            style={{ backgroundColor: strokeColor }}
          />

          {isColorPickerOpen && (
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-white rounded-xl shadow-2xl border border-gray-200 p-3 z-50 grid grid-cols-5 gap-2 w-48 animate-in fade-in zoom-in-95 duration-100">
              {PRESET_COLORS.map((col) => (
                <button
                  key={col.hex}
                  onClick={() => {
                    setStrokeColor(col.hex)
                    setIsColorPickerOpen(false)
                  }}
                  style={{ backgroundColor: col.hex }}
                  title={col.name}
                  className={`w-7 h-7 rounded-md transition-transform hover:scale-110 cursor-pointer border border-black/10 flex items-center justify-center ${
                    strokeColor === col.hex ? 'ring-2 ring-blue-500 scale-105' : ''
                  }`}
                >
                  {strokeColor === col.hex && (
                    <Check
                      className={`w-3.5 h-3.5 drop-shadow-xs ${
                        col.hex === '#ffffff' ? 'text-black' : 'text-white'
                      }`}
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Stroke Thickness Button with Popover */}
        <div className="relative" ref={widthPickerRef}>
          <button
            onClick={() => {
              setIsWidthPickerOpen(!isWidthPickerOpen)
              setIsColorPickerOpen(false)
            }}
            title="Stroke Thickness"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-gray-100 transition-colors text-[#475569] cursor-pointer"
          >
            {/* Custom wavy dynamic stroke preview */}
            <svg viewBox="0 0 20 20" className="w-5 h-5">
              <path
                d="M3 13 C 7 7, 13 15, 17 9"
                fill="none"
                stroke="currentColor"
                strokeWidth={Math.min(strokeWidth, 8)}
                strokeLinecap="round"
              />
            </svg>
          </button>

          {isWidthPickerOpen && (
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-white rounded-xl shadow-2xl border border-gray-200 p-2 z-50 flex flex-col space-y-1 w-32 animate-in fade-in zoom-in-95 duration-100">
              {STROKE_WIDTHS.map((w) => (
                <button
                  key={w.value}
                  onClick={() => {
                    setStrokeWidth(w.value)
                    setIsWidthPickerOpen(false)
                  }}
                  className={`w-full px-3 py-1.5 rounded-lg flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
                    strokeWidth === w.value
                      ? 'bg-blue-50 text-blue-600 font-bold'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <span>{w.label}</span>
                  <div
                    className="rounded-full bg-current"
                    style={{ width: w.iconSize, height: w.iconSize }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Vertical Separator */}
        <div className="w-[1px] h-5 bg-gray-200 mx-1" />

        {/* Undo button */}
        <button
          onClick={handleUndo}
          disabled={undoStack.length === 0}
          title="Undo stroke (Ctrl+Z)"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#475569] hover:bg-gray-100 hover:text-black transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Undo2 className="w-4 h-4" />
        </button>

        {/* Redo button */}
        <button
          onClick={handleRedo}
          disabled={redoStack.length === 0}
          title="Redo stroke (Ctrl+Shift+Z)"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#475569] hover:bg-gray-100 hover:text-black transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        {/* Vertical Separator */}
        <div className="w-[1px] h-5 bg-gray-200 mx-1" />

        {/* Discard button */}
        <button
          onClick={handleDiscard}
          title="Discard drawing"
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#64748b] hover:text-[#0f172a] hover:bg-gray-100 transition-colors cursor-pointer"
        >
          Discard
        </button>

        {/* Save button (Orange/Red) */}
        <button
          onClick={handleSave}
          title="Save drawing to canvas"
          className="px-4 py-1.5 bg-[#ff4f28] hover:bg-[#e0431f] active:bg-[#c93a17] text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
        >
          Save
        </button>
      </div>
    </>
  )
}
