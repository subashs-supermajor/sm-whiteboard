'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { NO_DRAG } from './useCanEdit'

interface PdfPageOnePreviewProps {
  src: string
  fileName: string
  onAspectRatio?: (aspectRatio: number) => void
}

/**
 * Renders one page at a time of a PDF to a crisp PNG data URL via pdfjs-dist,
 * with Left/Right page navigation arrows when the PDF has multiple pages.
 */
export function PdfPageOnePreview({ src, fileName, onAspectRatio }: PdfPageOnePreviewProps) {
  const [pageUrl, setPageUrl] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [numPages, setNumPages] = useState(1)
  const [failed, setFailed] = useState(false)
  const reportedRef = useRef(false)

  useEffect(() => {
    setCurrentPage(1)
    setNumPages(1)
    reportedRef.current = false
  }, [src])

  useEffect(() => {
    let cancelled = false
    setFailed(false)

    const renderPage = async () => {
      try {
        const pdfjs = await import('pdfjs-dist')
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

        const loadingTask = pdfjs.getDocument({ url: src })
        const pdf = await loadingTask.promise
        if (cancelled) {
          void loadingTask.destroy()
          return
        }

        const total = pdf.numPages || 1
        setNumPages(total)
        const safePage = Math.min(Math.max(1, currentPage), total)
        const page = await pdf.getPage(safePage)
        const baseViewport = page.getViewport({ scale: 1 })
        if (!reportedRef.current && baseViewport.width > 0 && baseViewport.height > 0) {
          reportedRef.current = true
          onAspectRatio?.(baseViewport.width / baseViewport.height)
        }
        const dpr = typeof window !== 'undefined' ? Math.max(2, window.devicePixelRatio || 2) : 2
        const targetWidth = 900 * dpr
        const scale = Math.min(4, Math.max(2.5, targetWidth / (baseViewport.width || 600)))
        const viewport = page.getViewport({ scale })

        const canvas = document.createElement('canvas')
        canvas.width = Math.round(viewport.width)
        canvas.height = Math.round(viewport.height)
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('No 2d context')

        // Crisp white paper background
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        await page.render({ canvasContext: ctx, viewport, canvas }).promise
        if (!cancelled) {
          setPageUrl(canvas.toDataURL('image/png'))
        }
        void loadingTask.destroy()
      } catch {
        if (!cancelled) setFailed(true)
      }
    }

    void renderPage()
    return () => {
      cancelled = true
    }
  }, [src, currentPage, onAspectRatio])

  if (pageUrl) {
    return (
      <div className="relative w-full h-full group/pdf bg-white">
        <img
          src={pageUrl}
          alt={`${fileName} — Page ${currentPage}`}
          className="w-full h-full object-contain select-none pointer-events-none block bg-white"
        />
        {numPages > 1 && (
          <>
            <div
              {...NO_DRAG}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="absolute bottom-2.5 left-2.5 z-20 rounded-md bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 px-2 py-0.5 text-[11px] font-medium shadow-xs tabular-nums select-none"
            >
              {currentPage} / {numPages}
            </div>
            <div
              {...NO_DRAG}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1.5"
            >
              <button
                type="button"
                {...NO_DRAG}
                onClick={(e) => {
                  e.stopPropagation()
                  setCurrentPage((p) => Math.max(1, p - 1))
                }}
                disabled={currentPage <= 1}
                aria-label="Previous page"
                className="w-6 h-6 rounded-full bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 hover:bg-gray-50 hover:text-gray-900 shadow-xs flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                {...NO_DRAG}
                onClick={(e) => {
                  e.stopPropagation()
                  setCurrentPage((p) => Math.min(numPages, p + 1))
                }}
                disabled={currentPage >= numPages}
                aria-label="Next page"
                className="w-6 h-6 rounded-full bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 hover:bg-gray-50 hover:text-gray-900 shadow-xs flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}
      </div>
    )
  }

  if (failed) {
    return (
      <iframe
        src={`${src}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
        title={fileName}
        className="w-[calc(100%+20px)] h-[calc(100%+4px)] -ml-[2px] -mt-[2px] border-0 bg-white pointer-events-none"
        scrolling="no"
      />
    )
  }

  return (
    <div className="w-full h-full bg-white flex items-center justify-center">
      <span className="text-[11px] text-gray-400">Loading Page 1…</span>
    </div>
  )
}
