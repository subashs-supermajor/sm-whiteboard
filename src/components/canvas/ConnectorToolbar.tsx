'use client'

import React, { useState } from 'react'
import { LineElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import {
  Trash2,
  Spline,
  Minus,
  ArrowRight,
  ArrowLeftRight,
  Circle,
  Tag,
  Palette,
} from 'lucide-react'

interface ConnectorToolbarProps {
  connector: LineElement
  position: { x: number; y: number }
}

const COLOR_PRESETS = [
  { name: 'Charcoal', color: '#1b2536' },
  { name: 'Milanote Blue', color: '#5882f8' },
  { name: 'Mauve Pink', color: '#d3abb4' },
  { name: 'Mint Green', color: '#10b981' },
  { name: 'Warm Amber', color: '#f59e0b' },
  { name: 'Crimson', color: '#ef4444' },
]

export function ConnectorToolbar({ connector, position }: ConnectorToolbarProps) {
  const updateConnector = useCanvasStore((s) => s.updateConnector)
  const deleteConnector = useCanvasStore((s) => s.deleteConnector)

  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showLabelInput, setShowLabelInput] = useState(false)
  const [labelText, setLabelText] = useState(connector.content.label || '')

  // Older lines may have been saved without a style
  const currentStyle = connector.content.style ?? {
    stroke: '#2e3440',
    strokeWidth: 1.6,
    dash: 'solid' as const,
    path: 'straight' as const,
    arrowEnd: true,
  }

  const handleUpdateStyle = (stylePatch: Partial<typeof currentStyle>) => {
    updateConnector(connector.id, {
      style: {
        ...currentStyle,
        ...stylePatch,
      },
    })
  }

  const handleSaveLabel = () => {
    setShowLabelInput(false)
    updateConnector(connector.id, { label: labelText.trim() })
  }

  // Determine current arrow mode
  const isArrowEndOnly = !currentStyle.arrowStart && currentStyle.arrowEnd
  const isArrowBoth = currentStyle.arrowStart && currentStyle.arrowEnd
  const isArrowNone = !currentStyle.arrowStart && !currentStyle.arrowEnd

  const handleToggleArrow = () => {
    if (isArrowNone) {
      handleUpdateStyle({ arrowStart: false, arrowEnd: true })
    } else if (isArrowEndOnly) {
      handleUpdateStyle({ arrowStart: true, arrowEnd: true })
    } else {
      handleUpdateStyle({ arrowStart: false, arrowEnd: false })
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translate(-50%, -130%)',
      }}
      className="z-50 flex items-center space-x-1 bg-white/95 backdrop-blur-xs rounded-lg shadow-card border border-milanote-border px-2 py-1 select-none pointer-events-auto"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Path Shape: Curved vs Straight */}
      <button
        type="button"
        onClick={() => {
          const nextPath = currentStyle.path === 'curved' ? 'straight' : 'curved'
          updateConnector(connector.id, {
            ...(nextPath === 'straight' ? { bendOffset: null } : {}),
            style: { ...currentStyle, path: nextPath },
          })
        }}
        className="p-1 rounded hover:bg-gray-100 text-milanote-muted hover:text-milanote-dark transition-colors"
        title={currentStyle.path === 'curved' ? 'Switch to Straight path' : 'Switch to Curved / Bendable path'}
      >
        {currentStyle.path === 'curved' ? (
          <Spline className="w-3.5 h-3.5 text-milanote-blue" />
        ) : (
          <Minus className="w-3.5 h-3.5 text-milanote-dark" />
        )}
      </button>

      {/* Arrowhead toggle */}
      <button
        type="button"
        onClick={handleToggleArrow}
        className="p-1 rounded hover:bg-gray-100 text-milanote-muted hover:text-milanote-dark transition-colors"
        title={`Arrowheads: ${isArrowBoth ? 'Both ends' : isArrowEndOnly ? 'End only' : 'None'}`}
      >
        {isArrowBoth ? (
          <ArrowLeftRight className="w-3.5 h-3.5 text-milanote-blue" />
        ) : isArrowEndOnly ? (
          <ArrowRight className="w-3.5 h-3.5 text-milanote-dark" />
        ) : (
          <Circle className="w-2.5 h-2.5 text-gray-400" />
        )}
      </button>

      {/* Stroke Style: Solid -> Dashed -> Dotted */}
      <button
        type="button"
        onClick={() => {
          const nextDash =
            currentStyle.dash === 'solid' ? 'dashed' : currentStyle.dash === 'dashed' ? 'dotted' : 'solid'
          handleUpdateStyle({ dash: nextDash })
        }}
        className="px-1.5 py-0.5 rounded hover:bg-gray-100 text-[10px] font-medium text-milanote-muted hover:text-milanote-dark capitalize transition-colors"
        title={`Dash style: ${currentStyle.dash}`}
      >
        {currentStyle.dash}
      </button>

      {/* Stroke Width Toggle */}
      <button
        type="button"
        onClick={() => {
          const nextWidth = currentStyle.strokeWidth === 1.5 ? 2.5 : currentStyle.strokeWidth === 2.5 ? 4 : 1.5
          handleUpdateStyle({ strokeWidth: nextWidth })
        }}
        className="px-1.5 py-0.5 rounded hover:bg-gray-100 text-[10px] font-medium text-milanote-muted hover:text-milanote-dark transition-colors"
        title={`Thickness: ${currentStyle.strokeWidth}px`}
      >
        {currentStyle.strokeWidth}px
      </button>

      <div className="w-[1px] h-3.5 bg-gray-200 mx-0.5" />

      {/* Color Palette Menu */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setShowColorPicker(!showColorPicker)
            setShowLabelInput(false)
          }}
          className="p-1 rounded hover:bg-gray-100 text-milanote-muted hover:text-milanote-dark transition-colors flex items-center"
          title="Line Color"
        >
          <div
            style={{ backgroundColor: currentStyle.stroke }}
            className="w-3 h-3 rounded-full border border-black/10 shadow-2xs"
          />
        </button>
        {showColorPicker && (
          <div className="absolute top-7 left-0 bg-white rounded-md shadow-card border border-milanote-border p-1.5 flex items-center space-x-1.5 z-50">
            {COLOR_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  handleUpdateStyle({ stroke: p.color })
                  setShowColorPicker(false)
                }}
                style={{ backgroundColor: p.color }}
                className={`w-5 h-5 rounded-full border ${
                  currentStyle.stroke === p.color ? 'ring-2 ring-milanote-blue scale-110' : 'border-black/10'
                } hover:scale-115 transition-transform`}
                title={p.name}
              />
            ))}
          </div>
        )}
      </div>

      {/* Text Label Button */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setShowLabelInput(!showLabelInput)
            setShowColorPicker(false)
          }}
          className={`p-1 rounded hover:bg-gray-100 transition-colors ${
            connector.content.label ? 'text-milanote-blue font-semibold' : 'text-milanote-muted'
          }`}
          title="Add or Edit Label"
        >
          <Tag className="w-3.5 h-3.5" />
        </button>
        {showLabelInput && (
          <div className="absolute top-7 left-0 bg-white rounded-md shadow-card border border-milanote-border p-1.5 flex items-center space-x-1 w-44 z-50">
            <input
              type="text"
              autoFocus
              value={labelText}
              onChange={(e) => setLabelText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveLabel()}
              placeholder="Connector label..."
              className="text-xs px-1.5 py-0.5 border border-milanote-border rounded outline-none w-full text-milanote-dark"
            />
            <button
              type="button"
              onClick={handleSaveLabel}
              className="text-[10px] px-2 py-1 bg-milanote-blue text-white rounded font-medium"
            >
              OK
            </button>
          </div>
        )}
      </div>

      <div className="w-[1px] h-3.5 bg-gray-200 mx-0.5" />

      {/* Delete Connector */}
      <button
        type="button"
        onClick={() => deleteConnector(connector.id)}
        className="p-1 rounded text-milanote-muted hover:text-red-500 hover:bg-red-50 transition-colors"
        title="Delete connector (Backspace)"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
