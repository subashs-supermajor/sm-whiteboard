import React from 'react'
import type { DrawPoint } from '@/types/elements'

/**
 * One drawn stroke. Ink strokes (points with a width factor) are drawn as
 * short segments of varying thickness; plain strokes as a single path.
 */
export function StrokePath({ points, color, width }: { points: DrawPoint[]; color: string; width: number }) {
  if (points.length === 0) return null
  const ink = points.length > 1 && points.some((p) => typeof p.w === 'number')
  if (!ink) {
    const d =
      points.length === 1
        ? `M ${points[0].x} ${points[0].y} L ${points[0].x + 0.01} ${points[0].y + 0.01}`
        : points.reduce((acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`), '')
    return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  }
  return (
    <g stroke={color} strokeLinecap="round" fill="none">
      {points.slice(1).map((p, i) => {
        const a = points[i]
        const f = ((a.w ?? 1) + (p.w ?? 1)) / 2
        return <line key={i} x1={a.x} y1={a.y} x2={p.x} y2={p.y} strokeWidth={Math.max(0.5, width * f)} />
      })}
    </g>
  )
}
