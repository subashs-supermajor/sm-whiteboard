'use client'

import React from 'react'
import { useCanvasStore } from '@/store/canvasStore'

/**
 * Renders Figma-style alignment guide lines and spacing (margin) badges
 * in world coordinates while dragging cards on the board.
 */
export function SmartGuidesLayer() {
  const smartGuides = useCanvasStore((s) => s.smartGuides)
  const zoom = useCanvasStore((s) => s.zoom)

  if (!smartGuides || (smartGuides.lines.length === 0 && smartGuides.distances.length === 0)) {
    return null
  }

  const inv = 1 / Math.max(0.2, zoom)
  const strokeW = 1.25 * inv
  const tick = 4 * inv

  return (
    <div className="absolute inset-0 pointer-events-none z-[55]">
      <svg className="absolute inset-0 w-full h-full overflow-visible">
        {/* Alignment lines */}
        {smartGuides.lines.map((line, i) =>
          line.orientation === 'v' ? (
            <line
              key={`v-${i}`}
              x1={line.pos}
              y1={line.start}
              x2={line.pos}
              y2={line.end}
              stroke="#ff4d4f"
              strokeWidth={strokeW}
              strokeDasharray={`${4 * inv} ${3 * inv}`}
            />
          ) : (
            <line
              key={`h-${i}`}
              x1={line.start}
              y1={line.pos}
              x2={line.end}
              y2={line.pos}
              stroke="#ff4d4f"
              strokeWidth={strokeW}
              strokeDasharray={`${4 * inv} ${3 * inv}`}
            />
          )
        )}

        {/* Distance / margin dimension lines */}
        {smartGuides.distances.map((d, i) => {
          const color = d.equal ? '#16a34a' : '#ff4d4f'
          return d.orientation === 'h' ? (
            <g key={`dh-${i}`}>
              <line x1={d.from} y1={d.cross} x2={d.to} y2={d.cross} stroke={color} strokeWidth={strokeW} />
              <line x1={d.from} y1={d.cross - tick} x2={d.from} y2={d.cross + tick} stroke={color} strokeWidth={strokeW} />
              <line x1={d.to} y1={d.cross - tick} x2={d.to} y2={d.cross + tick} stroke={color} strokeWidth={strokeW} />
            </g>
          ) : (
            <g key={`dv-${i}`}>
              <line x1={d.cross} y1={d.from} x2={d.cross} y2={d.to} stroke={color} strokeWidth={strokeW} />
              <line x1={d.cross - tick} y1={d.from} x2={d.cross + tick} y2={d.from} stroke={color} strokeWidth={strokeW} />
              <line x1={d.cross - tick} y1={d.to} x2={d.cross + tick} y2={d.to} stroke={color} strokeWidth={strokeW} />
            </g>
          )
        })}
      </svg>

      {/* Crisp pixel badges (inversely scaled so text stays readable at any zoom) */}
      {smartGuides.distances.map((d, i) => {
        const midX = d.orientation === 'h' ? (d.from + d.to) / 2 : d.cross
        const midY = d.orientation === 'h' ? d.cross : (d.from + d.to) / 2
        return (
          <div
            key={`badge-${i}`}
            style={{
              left: midX,
              top: midY,
              transform: `translate(-50%, -50%) scale(${inv})`,
              backgroundColor: d.equal ? '#16a34a' : '#ff4d4f',
            }}
            className="absolute px-1.5 py-0.5 rounded text-[10px] font-semibold text-white leading-none shadow-xs whitespace-nowrap tabular-nums"
          >
            {d.distance}px
          </div>
        )
      })}
    </div>
  )
}
