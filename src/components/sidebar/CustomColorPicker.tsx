'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'

interface HSV {
  h: number // 0 - 360
  s: number // 0 - 100
  v: number // 0 - 100
}

function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}

export function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return false
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  if ([r, g, b].some(Number.isNaN)) return false
  return 0.299 * r + 0.587 * g + 0.114 * b < 140
}

function hexToHsv(hex: string): HSV {
  let clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('')
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { h: 0, s: 0, v: 100 }
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255
  const g = parseInt(clean.slice(2, 4), 16) / 255
  const b = parseInt(clean.slice(4, 6), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min

  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h = Math.round(h * 60)
    if (h < 0) h += 360
  }
  const s = max === 0 ? 0 : Math.round((d / max) * 100)
  const v = Math.round(max * 100)
  return { h, s, v }
}

function hsvToHex({ h, s, v }: HSV): string {
  const sNorm = clamp(s, 0, 100) / 100
  const vNorm = clamp(v, 0, 100) / 100
  const c = vNorm * sNorm
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = vNorm - c

  let r = 0
  let g = 0
  let b = 0
  if (h >= 0 && h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase()
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

interface CustomColorPickerProps {
  color: string
  onChange: (hex: string) => void
}

export function CustomColorPicker({ color, onChange }: CustomColorPickerProps) {
  const normalized = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color) ? color.toUpperCase() : '#FFFFFF'
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(normalized))
  const [hexInput, setHexInput] = useState(normalized)

  const svRef = useRef<HTMLDivElement>(null)
  const hueRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef<'sv' | 'hue' | null>(null)

  useEffect(() => {
    if (color && color !== 'transparent' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color)) {
      const upper = color.toUpperCase()
      setHexInput(upper)
      setHsv((prev) => {
        const parsed = hexToHsv(upper)
        // Preserve hue when saturation/value is 0 (white/black/gray)
        return parsed.s === 0 ? { ...parsed, h: prev.h } : parsed
      })
    }
  }, [color])

  const updateFromSv = useCallback(
    (clientX: number, clientY: number) => {
      const rect = svRef.current?.getBoundingClientRect()
      if (!rect || rect.width === 0 || rect.height === 0) return
      const s = clamp(Math.round(((clientX - rect.left) / rect.width) * 100), 0, 100)
      const v = clamp(Math.round((1 - (clientY - rect.top) / rect.height) * 100), 0, 100)
      setHsv((prev) => {
        const next = { ...prev, s, v }
        const hex = hsvToHex(next)
        setHexInput(hex)
        onChange(hex)
        return next
      })
    },
    [onChange]
  )

  const updateFromHue = useCallback(
    (clientX: number) => {
      const rect = hueRef.current?.getBoundingClientRect()
      if (!rect || rect.width === 0) return
      const h = clamp(Math.round(((clientX - rect.left) / rect.width) * 360), 0, 359)
      setHsv((prev) => {
        const next = { ...prev, h }
        const hex = hsvToHex(next)
        setHexInput(hex)
        onChange(hex)
        return next
      })
    },
    [onChange]
  )

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (draggingRef.current === 'sv') updateFromSv(e.clientX, e.clientY)
      else if (draggingRef.current === 'hue') updateFromHue(e.clientX)
    }
    const onUp = () => {
      draggingRef.current = null
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [updateFromSv, updateFromHue])

  const handleHexChange = (val: string) => {
    const formatted = val.startsWith('#') ? val.toUpperCase() : `#${val.toUpperCase()}`
    setHexInput(formatted)
    if (/^#[0-9A-F]{6}$/.test(formatted)) {
      setHsv(hexToHsv(formatted))
      onChange(formatted)
    }
  }

  const pureHueHex = hsvToHex({ h: hsv.h, s: 100, v: 100 })
  const previewHex = hsvToHex(hsv)

  return (
    <div className="pt-2.5 mt-2.5 border-t border-gray-100 space-y-2.5 select-none">
      {/* 2D Saturation / Brightness Gradient Box */}
      <div
        ref={svRef}
        onMouseDown={(e) => {
          e.stopPropagation()
          draggingRef.current = 'sv'
          updateFromSv(e.clientX, e.clientY)
        }}
        style={{ backgroundColor: pureHueHex }}
        className="relative w-full h-28 rounded-lg overflow-hidden cursor-crosshair border border-black/10"
      >
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to right, #ffffff, transparent)' }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to top, #000000, transparent)' }}
        />
        <div
          style={{
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            backgroundColor: previewHex,
          }}
          className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_2px_rgba(0,0,0,0.7)] pointer-events-none"
        />
      </div>

      {/* Rainbow Hue Slider */}
      <div
        ref={hueRef}
        onMouseDown={(e) => {
          e.stopPropagation()
          draggingRef.current = 'hue'
          updateFromHue(e.clientX)
        }}
        style={{
          background:
            'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
        }}
        className="relative w-full h-3 rounded-full cursor-pointer border border-black/10"
      >
        <div
          style={{
            left: `${(hsv.h / 360) * 100}%`,
            backgroundColor: pureHueHex,
          }}
          className="absolute top-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_3px_rgba(0,0,0,0.5)] pointer-events-none"
        />
      </div>

      {/* Color Preview + Hex Input */}
      <div className="flex items-center gap-2">
        <div
          style={{ backgroundColor: color === 'transparent' ? '#ffffff' : previewHex }}
          className="w-8 h-8 shrink-0 rounded-lg border border-gray-200 shadow-2xs"
        />
        <input
          type="text"
          value={hexInput}
          maxLength={7}
          onChange={(e) => handleHexChange(e.target.value)}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          placeholder="#FFFFFF"
          aria-label="Custom hex color"
          className="w-full px-2.5 py-1.5 text-xs font-mono text-gray-800 bg-white border border-gray-200 rounded-lg outline-none focus:border-milanote-blue"
        />
      </div>
    </div>
  )
}
