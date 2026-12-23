'use client'

import React, { useMemo } from 'react'
import { LineElement, CanvasElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import {
  calculateConnectorPath,
  calculateDraftConnectorPath,
  getElementAnchors,
  BoundingBox,
} from '@/lib/connectorGeometry'
import { ConnectorToolbar } from './ConnectorToolbar'

export function ConnectorLayer() {
  const elementsMap = useCanvasStore((s) => s.elements)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const selectedConnectorId = useCanvasStore((s) => s.selectedConnectorId)
  const connectingState = useCanvasStore((s) => s.connectingState)
  const selectConnector = useCanvasStore((s) => s.selectConnector)
  const updateConnector = useCanvasStore((s) => s.updateConnector)
  const canCurrentUserEdit = useCanvasStore((s) => s.canCurrentUserEdit)
  useCanvasStore((s) => s.activeRole)
  const canEdit = canCurrentUserEdit()

  // Memoize all connectors for the active board
  const connectors = useMemo(() => {
    return Object.values(elementsMap).filter(
      (el): el is LineElement => el.boardId === activeBoardId && el.type === 'line'
    )
  }, [elementsMap, activeBoardId])

  // Get selected connector and its computed midpoint for the toolbar
  const selectedConnectorData = useMemo(() => {
    if (!selectedConnectorId) return null
    const conn = elementsMap[selectedConnectorId]
    if (!conn || conn.type !== 'line') return null

    const source = elementsMap[conn.content.sourceId]
    const target = elementsMap[conn.content.targetId]
    if (!source || !target) return null

    const geom = calculateConnectorPath(
      source,
      target,
      conn.content.sourceAnchor,
      conn.content.targetAnchor,
      conn.content.style?.path,
      conn.content.bendOffset
    )

    return {
      connector: conn,
      midPoint: geom.midPoint,
    }
  }, [selectedConnectorId, elementsMap])

  // Draft connecting path calculation
  const draftGeometry = useMemo(() => {
    if (!connectingState) return null
    const source = elementsMap[connectingState.sourceId]
    if (!source) return null

    const anchors = getElementAnchors(source)
    const startAnchor =
      connectingState.sourceAnchor !== 'auto'
        ? anchors[connectingState.sourceAnchor]
        : anchors.right

    let endPoint = { x: connectingState.currentX, y: connectingState.currentY }

    if (connectingState.targetId && elementsMap[connectingState.targetId]) {
      const target = elementsMap[connectingState.targetId]
      const targetAnchors = getElementAnchors(target)
      // Pick closest anchor
      const candidateList = Object.values(targetAnchors)
      let minDist = Infinity
      let bestAnchor = candidateList[0]
      for (const a of candidateList) {
        const d = Math.hypot(a.x - startAnchor.x, a.y - startAnchor.y)
        if (d < minDist) {
          minDist = d
          bestAnchor = a
        }
      }
      endPoint = { x: bestAnchor.x, y: bestAnchor.y }
    }

    return calculateDraftConnectorPath(
      { x: startAnchor.x, y: startAnchor.y },
      startAnchor.normal,
      endPoint,
      'curved'
    )
  }, [connectingState, elementsMap])

  return (
    <>
      <svg
        className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
        style={{ zIndex: 5 }}
      >
        <defs>
          {/* Arrowhead marker: end */}
          <marker
            id="milanote-arrow-end"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="context-stroke" />
          </marker>

          {/* Arrowhead marker: start */}
          <marker
            id="milanote-arrow-start"
            viewBox="0 0 10 10"
            refX="3"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 8 1.5 L 0 5 L 8 8.5 z" fill="context-stroke" />
          </marker>
        </defs>

        {/* Existing Persisted Connectors */}
        {connectors.map((c) => {
          const source = elementsMap[c.content.sourceId]
          const target = elementsMap[c.content.targetId]

          // Safely ignore missing or deleted endpoints
          if (!source || !target) return null

          const geom = calculateConnectorPath(
            source,
            target,
            c.content.sourceAnchor,
            c.content.targetAnchor,
            c.content.style?.path,
            c.content.bendOffset
          )

          const isSelected = selectedConnectorId === c.id
          const strokeColor = c.content.style?.stroke || '#1b2536'
          const strokeWidth = c.content.style?.strokeWidth || 2

          const dashArray =
            c.content.style?.dash === 'dashed'
              ? '6 5'
              : c.content.style?.dash === 'dotted'
              ? '2 4'
              : undefined

          return (
            <g key={c.id} className="group cursor-pointer">
              {/* Selected Glow / Halo */}
              {isSelected && (
                <path
                  d={geom.pathD}
                  fill="none"
                  stroke="#5882f8"
                  strokeWidth={strokeWidth + 5}
                  strokeOpacity={0.4}
                  strokeLinecap="round"
                />
              )}

              {/* Invisible Wider Hit Area for Easy Selection */}
              <path
                d={geom.pathD}
                fill="none"
                stroke="transparent"
                strokeWidth={16}
                className="pointer-events-auto cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  selectConnector(c.id)
                }}
              />

              {/* Visible Connector Line */}
              <path
                d={geom.pathD}
                fill="none"
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeDasharray={dashArray}
                strokeLinecap="round"
                strokeLinejoin="round"
                markerStart={c.content.style?.arrowStart ? 'url(#milanote-arrow-start)' : undefined}
                markerEnd={c.content.style?.arrowEnd ? 'url(#milanote-arrow-end)' : undefined}
                className="transition-colors group-hover:stroke-milanote-blue"
              />

              {/* Optional Text Label at Midpoint */}
              {c.content.label && (
                <g
                  transform={`translate(${geom.midPoint.x}, ${geom.midPoint.y})`}
                  className="pointer-events-auto select-none cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation()
                    selectConnector(c.id)
                  }}
                >
                  {c.content.labelFilled ? (
                    // Solid tag in the line's colour (Milanote-style "Log in", "Step 1")
                    <rect
                      x={-((c.content.label.length * 5.6) / 2 + 6)}
                      y={-8.5}
                      width={c.content.label.length * 5.6 + 12}
                      height={17}
                      rx={3}
                      fill={strokeColor}
                      stroke={isSelected ? '#5882f8' : 'none'}
                      strokeWidth={isSelected ? 1.5 : 0}
                    />
                  ) : (
                    <rect
                      x={-((c.content.label.length * 6.5) / 2 + 8)}
                      y={-10}
                      width={c.content.label.length * 6.5 + 16}
                      height={20}
                      rx={10}
                      fill="white"
                      stroke={isSelected ? '#5882f8' : '#e2e4e7'}
                      strokeWidth={isSelected ? 1.5 : 1}
                      className="shadow-xs"
                    />
                  )}
                  <text
                    x={0}
                    y={3}
                    textAnchor="middle"
                    fill={c.content.labelFilled ? '#ffffff' : isSelected ? '#5882f8' : '#1b2536'}
                    fontSize={c.content.labelFilled ? 9.5 : 10}
                    fontWeight={c.content.labelFilled ? 700 : 500}
                    fontFamily="sans-serif"
                  >
                    {c.content.label}
                  </text>
                </g>
              )}

              {/* Draggable Bend Handle when connector is selected */}
              {isSelected && canEdit && (
                <g
                  transform={`translate(${geom.midPoint.x}, ${geom.midPoint.y})`}
                  className="pointer-events-auto cursor-grab active:cursor-grabbing"
                  onMouseDown={(e) => {
                    e.stopPropagation()
                    e.preventDefault()
                    const startClientX = e.clientX
                    const startClientY = e.clientY
                    const baseMidX = (geom.start.x + geom.end.x) / 2
                    const baseMidY = (geom.start.y + geom.end.y) / 2
                    const initHandleX = geom.midPoint.x
                    const initHandleY = geom.midPoint.y
                    const zoom = useCanvasStore.getState().viewports[activeBoardId]?.zoom || 1

                    const onMove = (ev: MouseEvent) => {
                      const dxWorld = (ev.clientX - startClientX) / zoom
                      const dyWorld = (ev.clientY - startClientY) / zoom
                      const nextBend = {
                        dx: initHandleX + dxWorld - baseMidX,
                        dy: initHandleY + dyWorld - baseMidY,
                      }
                      updateConnector(
                        c.id,
                        {
                          bendOffset: nextBend,
                          style: { ...c.content.style, path: 'curved' },
                        },
                        false
                      )
                    }

                    const onUp = (ev: MouseEvent) => {
                      window.removeEventListener('mousemove', onMove)
                      window.removeEventListener('mouseup', onUp)
                      const dxWorld = (ev.clientX - startClientX) / zoom
                      const dyWorld = (ev.clientY - startClientY) / zoom
                      const nextBend = {
                        dx: initHandleX + dxWorld - baseMidX,
                        dy: initHandleY + dyWorld - baseMidY,
                      }
                      updateConnector(
                        c.id,
                        {
                          bendOffset: nextBend,
                          style: { ...c.content.style, path: 'curved' },
                        },
                        true
                      )
                    }

                    window.addEventListener('mousemove', onMove)
                    window.addEventListener('mouseup', onUp)
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation()
                    updateConnector(c.id, { bendOffset: null }, true)
                  }}
                >
                  <title>Drag to bend arrow (double-click to reset)</title>
                  <circle cx={0} cy={0} r={8} fill="transparent" />
                  <circle
                    cx={0}
                    cy={0}
                    r={5}
                    fill="#ffffff"
                    stroke="#5882f8"
                    strokeWidth={2}
                  />
                </g>
              )}
            </g>
          )
        })}

        {/* Temporary Draft Connector (While Dragging From Handle) */}
        {draftGeometry && (
          <path
            d={draftGeometry.pathD}
            fill="none"
            stroke="#5882f8"
            strokeWidth={2}
            strokeDasharray="5 4"
            markerEnd="url(#milanote-arrow-end)"
            className="animate-pulse"
          />
        )}
      </svg>

      {/* Floating Contextual Toolbar for Selected Connector */}
      {selectedConnectorData && (
        <ConnectorToolbar
          connector={selectedConnectorData.connector}
          position={selectedConnectorData.midPoint}
        />
      )}
    </>
  )
}
