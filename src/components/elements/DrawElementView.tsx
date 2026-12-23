'use client'

import React from 'react'
import { DrawElement } from '@/types/elements'
import { StrokePath } from '@/components/canvas/StrokePath'

interface DrawElementViewProps {
  element: DrawElement
}

export function DrawElementView({ element }: DrawElementViewProps) {
  const { content, width, height } = element

  const strokes =
    content.strokes && content.strokes.length > 0
      ? content.strokes
      : content.points && content.points.length > 0
      ? [
          {
            points: content.points,
            strokeColor: content.strokeColor || '#2b3442',
            strokeWidth: content.strokeWidth || 4,
          },
        ]
      : []

  if (strokes.length === 0) {
    return (
      <div className="w-full h-full rounded border border-dashed border-gray-300 flex items-center justify-center text-[10px] text-milanote-muted">
        Draw canvas
      </div>
    )
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-full pointer-events-none overflow-visible"
    >
      {strokes.map((stroke, sIdx) => {
        if (!stroke.points || stroke.points.length === 0) return null
        return (
          <StrokePath key={sIdx} points={stroke.points} color={stroke.strokeColor || '#2b3442'} width={stroke.strokeWidth || 4} />
        )
      })}
    </svg>
  )
}
