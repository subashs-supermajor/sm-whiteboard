'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Pipette, Copy, Check } from 'lucide-react'
import type { ColorElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { normalizeHex, readableTextOn, hexToRgb } from '@/lib/embeds'
import { useCanEdit, NO_DRAG } from './useCanEdit'

/** Colour swatch: pick a colour, name it, copy its hex value */
export function ColorElementView({ element }: { element: ColorElement }) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const canEdit = useCanEdit()
  const isSelected = useCanvasStore((s) => s.selectedElementIds.includes(element.id))
  const hex = normalizeHex(element.content.hex) ?? '#5882F8'
  const [preview, setPreview] = useState<string | null>(null)
  const [hexText, setHexText] = useState(hex)
  const [name, setName] = useState(element.content.name)
  const [copied, setCopied] = useState(false)
  const pickerRef = useRef<HTMLInputElement>(null)

  useEffect(() => setHexText(hex), [hex])
  useEffect(() => setName(element.content.name), [element.content.name])

  // Native picker: preview while dragging, save once when it closes
  useEffect(() => {
    const input = pickerRef.current
    if (!input) return
    const onChange = () => {
      const next = normalizeHex(input.value)
      setPreview(null)
      if (next && next !== hex) updateElement(element.id, { content: { ...element.content, hex: next } })
    }
    input.addEventListener('change', onChange)
    return () => input.removeEventListener('change', onChange)
  }, [element.id, element.content, hex, updateElement])

  const shown = preview ?? hex
  const fg = readableTextOn(shown)

  const commitHex = () => {
    const next = normalizeHex(hexText)
    if (!next) {
      setHexText(hex)
      return
    }
    if (next !== hex) updateElement(element.id, { content: { ...element.content, hex: next } })
  }

  const commitName = () => {
    const next = name.trim() || 'Untitled colour'
    setName(next)
    if (next !== element.content.name) updateElement(element.id, { content: { ...element.content, name: next } })
  }

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-md border border-milanote-border shadow-xs overflow-hidden">
      <div className="relative flex-1 min-h-[70px]" style={{ backgroundColor: shown }}>
        <span className="absolute left-2.5 top-2 text-[11px] font-bold tracking-wide uppercase" style={{ color: fg }}>
          {shown}
        </span>
        {canEdit && (
          <button
            type="button"
            onClick={() => pickerRef.current?.click()}
            aria-label="Change colour"
            title="Change colour"
            style={{ color: fg }}
            className="absolute right-1.5 top-1.5 w-7 h-7 rounded-md flex items-center justify-center bg-black/10 hover:bg-black/20 cursor-pointer"
          >
            <Pipette className="w-3.5 h-3.5" />
          </button>
        )}
        <input
          ref={pickerRef}
          type="color"
          value={shown.toLowerCase()}
          onChange={(e) => setPreview(normalizeHex(e.target.value))}
          className="absolute w-0 h-0 opacity-0 pointer-events-none"
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>
      <div className="px-2.5 py-2 space-y-0.5">
        <input
          {...NO_DRAG}
          value={name}
          readOnly={!canEdit}
          onChange={(e) => setName(e.target.value)}
          onBlur={commitName}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          aria-label="Colour name"
          className="w-full text-[12.5px] font-semibold text-milanote-dark bg-transparent outline-none rounded px-0.5 focus:bg-gray-50"
        />
        {isSelected && (
        <div className="flex items-center gap-1">
          <input
            {...NO_DRAG}
            value={hexText}
            readOnly={!canEdit}
            onChange={(e) => setHexText(e.target.value)}
            onBlur={commitHex}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            aria-label="Hex value"
            className="w-[70px] font-mono text-[11px] text-milanote-muted bg-transparent outline-none rounded px-0.5 focus:bg-gray-50 uppercase"
          />
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(hex).catch(() => {})
              setCopied(true)
              setTimeout(() => setCopied(false), 1200)
            }}
            aria-label="Copy hex value"
            title="Copy hex"
            className="w-5 h-5 flex items-center justify-center rounded text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>
        )}
        {isSelected && <div className="text-[10px] text-milanote-muted font-mono px-0.5">RGB {hexToRgb(hex)}</div>}
      </div>
    </div>
  )
}
