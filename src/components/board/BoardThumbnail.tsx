'use client'

import React, { useMemo, useState, useEffect } from 'react'
import { CanvasElement, LineElement, ColumnElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { getCachedThumbnailData } from '@/lib/boardThumbnail'
import { calculateConnectorPath } from '@/lib/connectorGeometry'
import { getImageUrlForAsset } from '@/lib/imageStorage'

interface BoardThumbnailProps {
  childBoardId: string
  width?: number
  height?: number
  className?: string
}

function ThumbnailImageItem({
  el,
  x,
  y,
  w,
  h,
}: {
  el: CanvasElement
  x: number
  y: number
  w: number
  h: number
}) {
  const content = el.content as any
  const [imgSrc, setImgSrc] = useState<string | null>(content.imageUrl || null)
  const [hasError, setHasError] = useState(false)

  const assetKey = `${content.assetId || ''}::${content.imageUrl || ''}`

  // Asynchronously retrieve and rehydrate asset URL from IndexedDB after refresh
  useEffect(() => {
    let isMounted = true
    if (content.assetId) {
      getImageUrlForAsset(content.assetId)
        .then((url) => {
          if (isMounted && url) {
            setImgSrc(url)
            setHasError(false)
          }
        })
        .catch(() => {
          if (isMounted) setHasError(true)
        })
    } else if (content.imageUrl) {
      setImgSrc(content.imageUrl)
    }
    return () => {
      isMounted = false
    }
  }, [assetKey])

  const clipId = `thumb-clip-${el.id}`

  return (
    <g key={el.id}>
      <clipPath id={clipId}>
        <rect x={x} y={y} width={w} height={h} rx="2" />
      </clipPath>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="2"
        fill="#e2e8f0"
        stroke="#cbd5e1"
        strokeWidth="0.5"
      />
      {imgSrc && !hasError ? (
        <image
          href={imgSrc}
          x={x}
          y={y}
          width={w}
          height={h}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clipId})`}
          onError={() => setHasError(true)}
        />
      ) : (
        // Neutral fallback image card placeholder
        <g opacity="0.6">
          <rect
            x={x + w * 0.25}
            y={y + h * 0.25}
            width={w * 0.5}
            height={h * 0.5}
            fill="#cbd5e1"
            rx="1"
          />
          <circle cx={x + w * 0.4} cy={y + h * 0.4} r={Math.max(Math.min(w, h) * 0.08, 1)} fill="#94a3b8" />
        </g>
      )}
    </g>
  )
}

export function BoardThumbnail({
  childBoardId,
  width = 200,
  height = 94,
  className = '',
}: BoardThumbnailProps) {
  const elementsMap = useCanvasStore((s) => s.elements)

  // 1. Gather all elements belonging to this child board
  const childElements = useMemo(() => {
    return Object.values(elementsMap).filter((el) => el.boardId === childBoardId)
  }, [elementsMap, childBoardId])

  // 2. Compute cached viewport transformation
  const { viewport } = useMemo(() => {
    return getCachedThumbnailData(childBoardId, childElements, width, height)
  }, [childBoardId, childElements, width, height])

  // If board is empty, render an elegant empty board vector canvas
  if (!viewport || childElements.length === 0) {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className={`bg-gray-50/70 select-none ${className}`}
      >
        <defs>
          <pattern
            id={`empty-grid-${childBoardId}`}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="7" cy="7" r="0.75" fill="#cbd5e1" />
          </pattern>
        </defs>
        <rect width={width} height={height} fill={`url(#empty-grid-${childBoardId})`} />
        {/* Subtle dashed card silhouette */}
        <rect
          x={width / 2 - 24}
          y={height / 2 - 16}
          width="48"
          height="32"
          rx="3"
          fill="white"
          stroke="#cbd5e1"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
        <text
          x={width / 2}
          y={height / 2 + 3}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="8"
          fontWeight="500"
          fontFamily="sans-serif"
        >
          Empty
        </text>
      </svg>
    )
  }

  const { scale, offsetX, offsetY } = viewport

  // Separate connectors, top-level cards, and column children
  const connectors = childElements.filter((e) => e.type === 'line') as LineElement[]
  const topLevelCards = childElements.filter((e) => e.parentId === null && e.type !== 'line')
  const columnChildrenMap = useMemo(() => {
    const map: Record<string, CanvasElement[]> = {}
    childElements.forEach((e) => {
      if (e.parentId) {
        if (!map[e.parentId]) map[e.parentId] = []
        map[e.parentId].push(e)
      }
    })
    // Sort column children by order
    Object.values(map).forEach((children) => {
      children.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    })
    return map
  }, [childElements])

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`bg-[#ebedee] select-none ${className}`}
    >
      <defs>
        {/* Canvas background subtle dots */}
        <pattern
          id={`bg-dots-${childBoardId}`}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="8" cy="8" r="0.75" fill="#d1d5db" />
        </pattern>
      </defs>

      {/* Repeating Canvas Grid */}
      <rect width={width} height={height} fill={`url(#bg-dots-${childBoardId})`} />

      {/* Layer 1: Connectors (sitting behind cards) */}
      <g className="thumbnail-connectors">
        {connectors.map((c) => {
          const source = elementsMap[c.content.sourceId]
          const target = elementsMap[c.content.targetId]
          if (!source || !target) return null

          // Compute path in world space then scale to thumbnail coordinates
          const geom = calculateConnectorPath(
            source,
            target,
            c.content.sourceAnchor,
            c.content.targetAnchor,
            c.content.style?.path
          )

          const sx = geom.start.x * scale + offsetX
          const sy = geom.start.y * scale + offsetY
          const tx = geom.end.x * scale + offsetX
          const ty = geom.end.y * scale + offsetY
          const cp1x = geom.cp1.x * scale + offsetX
          const cp1y = geom.cp1.y * scale + offsetY
          const cp2x = geom.cp2.x * scale + offsetX
          const cp2y = geom.cp2.y * scale + offsetY

          const dash =
            c.content.style?.dash === 'dashed'
              ? '3 2'
              : c.content.style?.dash === 'dotted'
              ? '1 2'
              : undefined

          if (c.content.style?.path === 'straight') {
            return (
              <line
                key={c.id}
                x1={sx}
                y1={sy}
                x2={tx}
                y2={ty}
                stroke={c.content.style?.stroke || '#1b2536'}
                strokeWidth={Math.max(1, (c.content.style?.strokeWidth || 2) * scale * 1.5)}
                strokeDasharray={dash}
                strokeOpacity={0.7}
              />
            )
          }

          return (
            <path
              key={c.id}
              d={`M ${sx} ${sy} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${tx} ${ty}`}
              fill="none"
              stroke={c.content.style?.stroke || '#1b2536'}
              strokeWidth={Math.max(1, (c.content.style?.strokeWidth || 2) * scale * 1.5)}
              strokeDasharray={dash}
              strokeOpacity={0.7}
            />
          )
        })}
      </g>

      {/* Layer 2: Top-Level Cards & Column Containers */}
      <g className="thumbnail-cards">
        {topLevelCards.map((el) => {
          const x = el.x * scale + offsetX
          const y = el.y * scale + offsetY
          const w = Math.max(el.width * scale, 6)
          const h = Math.max(el.height * scale, 6)

          // 1. Note Card
          if (el.type === 'note') {
            const bg = el.content.backgroundColor || '#fffde6'
            return (
              <g key={el.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="2"
                  fill={bg}
                  stroke="#cbd5e1"
                  strokeWidth="0.5"
                  className="shadow-2xs"
                />
                {/* Mini skeleton text lines */}
                {h >= 10 && (
                  <>
                    <line
                      x1={x + 3}
                      y1={y + 4}
                      x2={x + w - 4}
                      y2={y + 4}
                      stroke="#1b2536"
                      strokeOpacity="0.35"
                      strokeWidth="1.2"
                    />
                    {h >= 16 && (
                      <line
                        x1={x + 3}
                        y1={y + 8}
                        x2={x + w * 0.7}
                        y2={y + 8}
                        stroke="#1b2536"
                        strokeOpacity="0.2"
                        strokeWidth="1"
                      />
                    )}
                  </>
                )}
              </g>
            )
          }

          // 2. Column Container with Stacked Children
          if (el.type === 'column') {
            const col = el as ColumnElement
            const children = columnChildrenMap[col.id] || []
            const headerH = Math.max(Math.min(h * 0.12, 8), 4)

            return (
              <g key={col.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="2"
                  fill="#f1f3f5"
                  stroke="#cbd5e1"
                  strokeWidth="0.5"
                />
                {/* Column header strip */}
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={headerH}
                  rx="1"
                  fill={col.content.color || '#e2e8f0'}
                />

                {/* Miniature stacked child cards inside column */}
                {children.slice(0, 4).map((child, idx) => {
                  const childW = w - 4
                  const childH = Math.max(Math.min((h - headerH - 8) / Math.max(children.length, 1) - 2, 16), 4)
                  const childX = x + 2
                  const childY = y + headerH + 3 + idx * (childH + 2)

                  const childBg =
                    child.type === 'note'
                      ? (child.content as any).backgroundColor || '#fffde6'
                      : child.type === 'todo'
                      ? '#ffffff'
                      : '#ffffff'

                  return (
                    <rect
                      key={child.id}
                      x={childX}
                      y={childY}
                      width={childW}
                      height={childH}
                      rx="1"
                      fill={childBg}
                      stroke="#e2e4e7"
                      strokeWidth="0.4"
                    />
                  )
                })}
              </g>
            )
          }

          // 3. Image Card (with IndexedDB rehydration & fallback)
          if (el.type === 'image') {
            return <ThumbnailImageItem key={el.id} el={el} x={x} y={y} w={w} h={h} />
          }

          // 4. Link Card
          if (el.type === 'link') {
            return (
              <g key={el.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="2"
                  fill="#ffffff"
                  stroke="#cbd5e1"
                  strokeWidth="0.5"
                />
                {/* Blue link header dot */}
                <circle cx={x + 4} cy={y + 4} r="1.5" fill="#5882f8" />
                <line
                  x1={x + 8}
                  y1={y + 4}
                  x2={x + w - 4}
                  y2={y + 4}
                  stroke="#5882f8"
                  strokeWidth="0.8"
                />
                {h >= 12 && (
                  <line
                    x1={x + 4}
                    y1={y + 8}
                    x2={x + w * 0.6}
                    y2={y + 8}
                    stroke="#94a3b8"
                    strokeWidth="0.6"
                  />
                )}
              </g>
            )
          }

          // 5. To-Do Card
          if (el.type === 'todo') {
            return (
              <g key={el.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="2"
                  fill="#ffffff"
                  stroke="#cbd5e1"
                  strokeWidth="0.5"
                />
                {/* Mini checkboxes */}
                <rect x={x + 3} y={y + 3} width="3" height="3" rx="0.5" fill="#3b82f6" />
                <line x1={x + 8} y1={y + 4.5} x2={x + w - 4} y2={y + 4.5} stroke="#64748b" strokeWidth="0.8" />
                {h >= 14 && (
                  <>
                    <rect x={x + 3} y={y + 8} width="3" height="3" rx="0.5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.4" />
                    <line x1={x + 8} y1={y + 9.5} x2={x + w * 0.65} y2={y + 9.5} stroke="#64748b" strokeWidth="0.8" />
                  </>
                )}
              </g>
            )
          }

          // 6. Sub-Board Card (Prevent recursion: renders a miniature nested board folder card)
          if (el.type === 'board') {
            const headerCol = (el.content as any).headerColor || '#d3abb4'
            const barH = Math.max(h * 0.25, 3)
            return (
              <g key={el.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="2"
                  fill="#ffffff"
                  stroke="#cbd5e1"
                  strokeWidth="0.5"
                />
                <rect x={x} y={y} width={w} height={barH} rx="1" fill={headerCol} />
                {/* Miniature folder indicator */}
                <circle cx={x + w / 2} cy={y + h * 0.65} r="2" fill="#94a3b8" />
              </g>
            )
          }

          // 7. Freehand Draw
          if (el.type === 'draw') {
            return (
              <rect
                key={el.id}
                x={x}
                y={y}
                width={w}
                height={h}
                rx="2"
                fill="none"
                stroke="#64748b"
                strokeWidth="1"
                strokeDasharray="2 1"
              />
            )
          }

          return null
        })}
      </g>
    </svg>
  )
}
