'use client'

import React, { useRef, useState } from 'react'
import { Undo2, Trash2 } from 'lucide-react'
import type { SketchElement, SketchStroke } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { useCanEdit, NO_DRAG } from './useCanEdit'

const COLORS = ['#1b2536', '#e5483b', '#2f80ed', '#27ae60', '#f2994a']
const WIDTHS = [2, 5]

function pathFor(points: number[]): string {
  if (points.length < 2) return ''
  let d = `M ${points[0]} ${points[1]}`
  if (points.length === 2) return `${d} L ${points[0] + 0.01} ${points[1]}` // a dot
  for (let i = 2; i < points.length; i += 2) d += ` L ${points[i]} ${points[i + 1]}`
  return d
}

/** A small drawing pad: draw with mouse, pen or finger; one undo step per stroke */
export function SketchElementView({ element }: { element: SketchElement }) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const canEdit = useCanEdit()
  const { strokes = [], viewWidth = 300, viewHeight = 200 } = element.content
  const [color, setColor] = useState(COLORS[0])
  const [width, setWidth] = useState(WIDTHS[0])
  const [live, setLive] = useState<number[] | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const pointerRef = useRef<number | null>(null)

  const toLocal = (e: React.PointerEvent) => {
    const rect = svgRef.current!.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * viewWidth
    const y = ((e.clientY - rect.top) / rect.height) * viewHeight
    return [Math.round(Math.max(0, Math.min(viewWidth, x)) * 10) / 10, Math.round(Math.max(0, Math.min(viewHeight, y)) * 10) / 10]
  }

  const commit = (next: SketchStroke[]) => updateElement(element.id, { content: { ...element.content, strokes: next } })

  const onPointerDown = (e: React.PointerEvent) => {
    if (!canEdit || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault()
    e.stopPropagation()
    pointerRef.current = e.pointerId
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    setLive(toLocal(e))
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (pointerRef.current !== e.pointerId || !live) return
    const [x, y] = toLocal(e)
    const lx = live[live.length - 2]
    const ly = live[live.length - 1]
    if (Math.hypot(x - lx, y - ly) < 1) return
    setLive([...live, x, y])
  }

  const onPointerUp = (e: React.PointerEvent) => {
    if (pointerRef.current !== e.pointerId) return
    pointerRef.current = null
    if (live && live.length >= 2) commit([...strokes, { points: live, color, width }])
    setLive(null)
  }

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-md border border-milanote-border shadow-xs overflow-hidden">
      {/* Toolbar (also the drag handle) */}
      <div className="h-8 shrink-0 flex items-center gap-1.5 px-2 border-b border-milanote-border/70 bg-gray-50/80">
        <span className="text-[11px] font-medium text-milanote-muted mr-auto">Sketch</span>
        {canEdit && (
          <>
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Pen colour ${c}`}
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`w-3.5 h-3.5 rounded-full cursor-pointer ${color === c ? 'ring-2 ring-offset-1 ring-milanote-blue' : ''}`}
              />
            ))}
            <button
              type="button"
              aria-label={width === WIDTHS[0] ? 'Thick pen' : 'Thin pen'}
              title={width === WIDTHS[0] ? 'Thick pen' : 'Thin pen'}
              onClick={() => setWidth(width === WIDTHS[0] ? WIDTHS[1] : WIDTHS[0])}
              className="ml-1 w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 cursor-pointer"
            >
              <span className="rounded-full bg-milanote-dark" style={{ width: width + 2, height: width + 2 }} />
            </button>
            <button
              type="button"
              aria-label="Undo last stroke"
              title="Undo last stroke"
              disabled={strokes.length === 0}
              onClick={() => commit(strokes.slice(0, -1))}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Clear sketch"
              title="Clear sketch"
              disabled={strokes.length === 0}
              onClick={() => commit([])}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-200 disabled:opacity-30 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>

      {/* Drawing surface */}
      <svg
        ref={svgRef}
        {...NO_DRAG}
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        preserveAspectRatio="none"
        className={`flex-1 w-full touch-none ${canEdit ? 'cursor-crosshair' : 'cursor-default'}`}
        onMouseDown={(e) => {
          // Stops the card from starting a native drag while drawing
          if (canEdit) e.preventDefault()
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {strokes.map((s, i) => (
          <path
            key={i}
            d={pathFor(s.points)}
            stroke={s.color}
            strokeWidth={s.width}
            vectorEffect="non-scaling-stroke"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {live && (
          <path
            d={pathFor(live)}
            stroke={color}
            strokeWidth={width}
            vectorEffect="non-scaling-stroke"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {strokes.length === 0 && !live && (
          <text x={viewWidth / 2} y={viewHeight / 2} textAnchor="middle" fontSize="12" fill="#9aa1ab">
            {canEdit ? 'Draw here' : 'Empty sketch'}
          </text>
        )}
      </svg>
    </div>
  )
}
