'use client'

import React, { useEffect, useRef, useState } from 'react'

/**
 * Proportionally scales a fixed-width editorial page to fit its card container
 * so resizing a Document, Word, or Text card never causes abrupt text reflowing.
 */
export function ScaledPage({
  baseWidth = 340,
  className = '',
  children,
}: {
  baseWidth?: number
  className?: string
  children: React.ReactNode
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number }>({ w: baseWidth, h: 420 })

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const update = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (w > 0 && h > 0) setSize({ w, h })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const scale = size.w / baseWidth
  const innerHeight = scale > 0 ? size.h / scale : size.h

  return (
    <div ref={wrapRef} className={`w-full h-full overflow-hidden ${className}`}>
      <div
        style={{
          width: baseWidth,
          height: innerHeight,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        className="flex flex-col overflow-hidden"
      >
        {children}
      </div>
    </div>
  )
}
