'use client'

import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Download, ExternalLink, FileText, X } from 'lucide-react'
import type { FileElement, FilePreview } from '@/types/elements'
import { fileCardSize, fileKindInfo, orientedCardSize } from '@/lib/fileDrop'
import { formatBytes } from '@/lib/export/zip'
import { getImageBlob } from '@/lib/imageStorage'
import { officePreview } from '@/lib/officePreview'
import { useCanvasStore } from '@/store/canvasStore'
import { usePlayableUrl, EmbedArea } from './MediaElementViews'
import { PdfPageOnePreview } from './PdfPageOnePreview'
import { PptxSlideViewer } from './PptxSlideViewer'
import { ScaledPage } from './ScaledPage'
import { NO_DRAG } from './useCanEdit'
import { useUploadingBy } from './NotUploadedBadge'

/** White page with a folded corner and file type badge: "W" for Word, "pdf" for PDF, etc. */
function FileCardBadge({ family, label, color, large = false }: { family: string; label: string; color: string; large?: boolean }) {
  const isWord = family === 'word' || label.toUpperCase() === 'DOCX' || label.toUpperCase() === 'DOC'
  const isPdf = family === 'pdf' || label.toUpperCase() === 'PDF'

  let text = label.toLowerCase()
  if (isWord) text = 'W'
  else if (isPdf) text = 'pdf'
  else if (text.length > 4) text = text.slice(0, 4)

  const textColor = isWord ? '#185abd' : isPdf ? '#e5383b' : color

  if (large) {
    return (
      <div
        aria-hidden="true"
        className="relative shrink-0 w-16 h-20 bg-white border border-[#d5d8dc] rounded-[5px] shadow-sm flex items-center justify-center overflow-hidden"
      >
        <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-[#f0f2f5] border-b border-l border-[#d5d8dc] rounded-bl-[3px]" />
        <span
          className={`font-bold select-none ${
            isWord
              ? 'text-2xl font-serif tracking-tighter'
              : isPdf
              ? 'text-base font-sans font-extrabold tracking-tight'
              : 'text-sm font-sans uppercase'
          }`}
          style={{ color: textColor }}
        >
          {text}
        </span>
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className="relative shrink-0 w-7 h-9 bg-white border border-[#d5d8dc] rounded-[3px] shadow-2xs flex items-center justify-center overflow-hidden"
    >
      {/* Dog-ear fold */}
      <span className="absolute top-0 right-0 w-2 h-2 bg-[#f0f2f5] border-b border-l border-[#d5d8dc] rounded-bl-[2px]" />
      <span
        className={`font-bold select-none ${
          isWord
            ? 'text-[14px] font-sans tracking-tighter mt-0.5'
            : isPdf
            ? 'text-[9.5px] font-sans font-extrabold tracking-tight mt-0.5'
            : 'text-[8px] font-sans uppercase'
        }`}
        style={{ color: textColor }}
      >
        {text}
      </span>
    </div>
  )
}

function PageArrowControls({
  page,
  total,
  onPrev,
  onNext,
}: {
  page: number
  total: number
  onPrev: () => void
  onNext: () => void
}) {
  if (total <= 1) return null
  return (
    <>
      <div
        {...NO_DRAG}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className="absolute bottom-2.5 left-2.5 z-20 rounded-md bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 px-2 py-0.5 text-[11px] font-medium shadow-xs tabular-nums select-none"
      >
        {page} / {total}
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
            onPrev()
          }}
          disabled={page <= 1}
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
            onNext()
          }}
          disabled={page >= total}
          aria-label="Next page"
          className="w-6 h-6 rounded-full bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 hover:bg-gray-50 hover:text-gray-900 shadow-xs flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </>
  )
}

function paginateWordLines(lines: string[]): string[][] {
  if (lines.length === 0) return [[]]
  const pages: string[][] = []
  let current: string[] = []
  let charBudget = 0
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    const isExplicitBreak =
      current.length > 3 &&
      /^(Reference\s+\d+|Page\s+\d+|Part\s+\d+|Section\s+\d+|Chapter\s+\d+)/i.test(trimmed)
    if (isExplicitBreak || current.length >= 22 || (current.length >= 10 && charBudget + trimmed.length > 1300)) {
      pages.push(current)
      current = []
      charBudget = 0
    }
    current.push(trimmed)
    charBudget += trimmed.length
  }
  if (current.length > 0) pages.push(current)
  return pages
}

function PreviewBody({ preview, family }: { preview: FilePreview; family: string }) {
  const [pageIdx, setPageIdx] = useState(0)

  if (preview.kind === 'table') {
    return (
      <div className="h-full overflow-hidden bg-white">
        {preview.sheetName && (
          <div className="px-2 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-milanote-muted truncate">
            {preview.sheetName}
          </div>
        )}
        <table className="w-full table-fixed border-collapse text-[10.5px] leading-tight text-milanote-dark">
          <tbody>
            {preview.rows.map((row, r) => (
              <tr key={r} className={r === 0 ? 'bg-gray-50 font-semibold' : ''}>
                {row.map((cell, c) => (
                  <td key={c} className="border border-gray-200 px-1.5 py-1 truncate" title={cell}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  // PowerPoint slide-by-slide preview with Left/Right arrows
  if (family === 'powerpoint') {
    const slides = preview.pages && preview.pages.length > 0 ? preview.pages : [preview.lines || []]
    const safeIdx = Math.min(pageIdx, Math.max(0, slides.length - 1))
    const slideLines = slides[safeIdx] || []
    const title = slideLines[0] || `Slide ${safeIdx + 1}`
    const body = slideLines.slice(1)

    return (
      <div className="relative h-full w-full overflow-hidden bg-white px-6 pt-5 pb-8 font-sans select-text flex flex-col justify-start">
        <h3 className="font-bold text-[14px] leading-snug tracking-tight text-[#b7472a] border-b border-[#f0c7bc] pb-1.5 mb-2.5 shrink-0 truncate">
          {title}
        </h3>
        <div className="overflow-hidden flex-1 flex flex-col justify-start space-y-1.5">
          {body.length > 0 ? (
            body.slice(0, 12).map((line, idx) => (
              <p key={idx} className="text-[11px] text-[#2c3e50] leading-[1.4] break-words">
                • {line}
              </p>
            ))
          ) : (
            <p className="text-[11px] text-gray-400 italic">Slide {safeIdx + 1}</p>
          )}
        </div>
        <PageArrowControls
          page={safeIdx + 1}
          total={slides.length}
          onPrev={() => setPageIdx((p) => Math.max(0, p - 1))}
          onNext={() => setPageIdx((p) => Math.min(slides.length - 1, p + 1))}
        />
      </div>
    )
  }

  // Editorial Word document preview with Left/Right page arrows
  if (family === 'word') {
    const lines = preview.lines || []
    const pages = paginateWordLines(lines)
    const safeIdx = Math.min(pageIdx, Math.max(0, pages.length - 1))
    const currentLines = pages[safeIdx] || []
    const firstLine = safeIdx === 0 ? currentLines[0] || 'Document' : `${lines[0] || 'Document'} (Page ${safeIdx + 1})`
    const otherLines = safeIdx === 0 ? currentLines.slice(1) : currentLines

    return (
      <div className="relative h-full w-full overflow-hidden bg-white font-sans select-text">
        <ScaledPage baseWidth={preview.orientation === 'landscape' ? 480 : 340}>
          <div className="w-full h-full px-7 pt-5 pb-8 flex flex-col justify-start overflow-hidden">
            <h3 className="font-serif font-bold text-[13px] leading-snug tracking-tight text-[#1e4e79] uppercase border-b border-[#a8cbe0] pb-1.5 mb-2.5 shrink-0 truncate">
              {firstLine}
            </h3>
            <div className="overflow-hidden flex-1 flex flex-col justify-start">
              {otherLines.map((line, idx) => {
                const isMainRef = /^(Reference\s+\d+|Step\s+\d+|Chapter\s+\d+)/i.test(line)
                const isSubHeading =
                  isMainRef ||
                  /^(Navbar|Hero Banner|Services|Industries|Regions|Live Jobs|Insights|Contact CTA|Footer|Overview|Summary|Key Features|Features|Details|Hero Section|Trusted Worldwide|What We Do)/i.test(
                    line
                  ) ||
                  (line.length <= 40 && !line.includes(',') && !line.includes('.'))

                if (isMainRef) {
                  return (
                    <div key={idx} className="font-bold text-[11px] text-[#2b6cb0] mt-0.5 mb-1 leading-snug">
                      {line}
                    </div>
                  )
                }
                if (isSubHeading) {
                  return (
                    <div key={idx} className="font-bold text-[10.5px] text-[#2b6cb0] mt-1.5 first:mt-0 leading-tight">
                      {line}
                    </div>
                  )
                }
                return (
                  <p key={idx} className="text-[9.5px] text-[#2c3e50] leading-[1.35] break-words mb-0.5">
                    {line}
                  </p>
                )
              })}
            </div>
          </div>
        </ScaledPage>
        <PageArrowControls
          page={safeIdx + 1}
          total={pages.length}
          onPrev={() => setPageIdx((p) => Math.max(0, p - 1))}
          onNext={() => setPageIdx((p) => Math.min(pages.length - 1, p + 1))}
        />
      </div>
    )
  }

  return (
    <div className="h-full overflow-hidden bg-white">
      <ScaledPage baseWidth={280}>
        <div className="px-5 py-4 space-y-1 text-[11px] leading-snug text-milanote-dark overflow-hidden">
          {preview.lines.slice(0, 16).map((line, i) => (
            <p key={i} className={`whitespace-pre-wrap break-words ${i === 0 ? 'font-semibold' : ''}`}>
              {line}
            </p>
          ))}
        </div>
      </ScaledPage>
    </div>
  )
}

export function FileElementView({ element }: { element: FileElement }) {
  const { fileName, mimeType, size, assetId, url = '', preview, embedUrl, sourceUrl, storagePath } = element.content
  const info = fileKindInfo(fileName, mimeType)
  const [isViewerOpen, setIsViewerOpen] = useState(false)
  // Only viewer pages this app builds itself are shown inside the card
  const safeEmbed = embedUrl && /^https:\/\/(docs|drive)\.google\.com\//.test(embedUrl) ? embedUrl : null
  const resolved = usePlayableUrl(assetId, url, storagePath)
  const isRemote = !assetId && /^https?:\/\//i.test(url)
  const href = resolved || (isRemote ? url : null)
  // Stored on another device (IndexedDB is per browser)
  const missing = !!assetId && resolved === null
  const uploadingBy = useUploadingBy(element)
  const canOpenInTab = info.family === 'pdf' || info.family === 'text' || info.family === 'code' || info.family === 'csv' || isRemote

  const isWord = info.family === 'word'
  const isPdf = info.family === 'pdf'
  const isPpt = info.family === 'powerpoint'

  // Auto-upgrade Word/PowerPoint preview if multi-page slides or orientation metadata are missing
  useEffect(() => {
    const needsWordUpgrade = isWord && (!preview || (preview.kind === 'text' && (preview.lines.length <= 10 || !preview.orientation)))
    const needsPptUpgrade = isPpt && (!preview || (preview.kind === 'text' && (!preview.pages || !preview.orientation)))
    if ((needsWordUpgrade || needsPptUpgrade) && assetId) {
      getImageBlob(assetId).then(async (blob) => {
        if (!blob) return
        try {
          const buf = new Uint8Array(await blob.arrayBuffer())
          const newPreview = await officePreview(fileName, buf)
          if (newPreview && newPreview.kind === 'text') {
            const sized = fileCardSize(info.family, newPreview)
            useCanvasStore.getState().updateElement(
              element.id,
              {
                content: { ...element.content, preview: newPreview },
                ...sized,
              },
              false
            )
          }
        } catch {
          // ignore parsing error
        }
      })
    }
  }, [assetId, element.content, element.id, fileName, info.family, isWord, isPpt, preview])

  const handlePdfAspectRatio = React.useCallback(
    (aspectRatio: number) => {
      const isLandscapePdf = aspectRatio > 1.05
      const isCardLandscape = element.width > element.height
      if (isLandscapePdf !== isCardLandscape) {
        useCanvasStore.getState().updateElement(element.id, orientedCardSize(aspectRatio), false)
      }
    },
    [element.id, element.width, element.height]
  )

  return (
    <>
      <div
        onDoubleClick={(e) => {
          e.stopPropagation()
          setIsViewerOpen(true)
        }}
        className="w-full h-full flex flex-col bg-white rounded-lg border border-milanote-border shadow-xs overflow-hidden relative group/file cursor-pointer"
        title="Double-click to open full file"
      >
        {/* Body: PDF viewer, table/text preview, or large badge */}
        <div className="flex-1 min-h-0 bg-gray-50/60 overflow-hidden">
          {safeEmbed && !(assetId && resolved) ? (
            <EmbedArea elementId={element.id} className="w-full h-full">
              <iframe
                src={safeEmbed}
                title={fileName}
                loading="lazy"
                referrerPolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-popups"
                className="w-full h-full border-0 bg-white"
              />
            </EmbedArea>
          ) : isPdf && resolved && !isRemote ? (
            <div className="w-full h-full overflow-hidden bg-white select-none">
              <PdfPageOnePreview src={resolved} fileName={fileName} onAspectRatio={handlePdfAspectRatio} />
            </div>
          ) : isPpt && /\.pptx$/i.test(fileName) && (assetId || resolved) && !isRemote ? (
            <div className="w-full h-full overflow-hidden bg-white select-none">
              <PptxSlideViewer
                assetId={assetId}
                src={resolved}
                fallback={preview ? <PreviewBody preview={preview} family={info.family} /> : undefined}
              />
            </div>
          ) : preview ? (
            <PreviewBody preview={preview} family={info.family} />
          ) : (
            <div className="h-full flex items-center justify-center py-3 bg-[#fafbfc]">
              <FileCardBadge family={info.family} label={info.label} color={info.color} large />
            </div>
          )}
        </div>

        {/* Footer matching Image 2 & Image 3: Dog-ear badge, Filename, Download/Open/Size */}
        <div className="shrink-0 flex items-center gap-2.5 px-3 py-2.5 bg-white border-t border-milanote-border/70 select-none">
          <FileCardBadge family={info.family} label={info.label} color={info.color} />
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-bold text-gray-800 truncate leading-snug" title={fileName}>
              {fileName}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5 leading-none flex items-center gap-1.5 flex-wrap">
              {missing ? (
                <span className="text-milanote-muted">
                  {uploadingBy === null ? 'File is stored on another device' : uploadingBy ? `${uploadingBy} is uploading…` : 'Uploading…'}
                </span>
              ) : (
                <>
                  {href ? (
                    <a
                      {...NO_DRAG}
                      data-download-link
                      href={href}
                      download={fileName}
                      className="text-[#40689b] hover:underline cursor-pointer font-medium"
                    >
                      Download
                    </a>
                  ) : (
                    <span className="text-[#40689b] font-medium">Download</span>
                  )}

                  <span className="text-gray-400">-</span>

                  <button
                    type="button"
                    {...NO_DRAG}
                    onClick={(e) => {
                      e.stopPropagation()
                      setIsViewerOpen(true)
                    }}
                    className="text-[#40689b] hover:underline cursor-pointer font-medium"
                  >
                    Open
                  </button>

                  {size > 0 && (
                    <>
                      <span className="text-gray-400">-</span>
                      <span>{formatBytes(size)}</span>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full File Viewer Dialog Modal */}
      {isViewerOpen && (
        <FileViewerModal
          element={element}
          info={info}
          href={href}
          resolved={resolved}
          onClose={() => setIsViewerOpen(false)}
        />
      )}
    </>
  )
}

function FileViewerModal({
  element,
  info,
  href,
  resolved,
  onClose,
}: {
  element: FileElement
  info: ReturnType<typeof fileKindInfo>
  href: string | null
  resolved: string | null
  onClose: () => void
}) {
  const { fileName, size, preview } = element.content
  const isWord = info.family === 'word'
  const isPdf = info.family === 'pdf'
  const isPpt = info.family === 'powerpoint'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-xs p-2 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`File: ${fileName}`}
        className="w-[96vw] max-w-6xl h-[94vh] max-h-[94vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-100"
      >
        {/* Modal Top Bar */}
        <div className="flex items-center gap-3 px-6 py-3 border-b border-milanote-border bg-gray-50/70 select-none shrink-0">
          <FileCardBadge family={info.family} label={info.label} color={info.color} />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-gray-800 truncate" title={fileName}>
              {fileName}
            </h3>
            <p className="text-[11px] text-gray-500">
              {info.name} {size > 0 ? `· ${formatBytes(size)}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {href && (
              <a
                href={href}
                download={fileName}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            )}
            {isPdf && href && (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold cursor-pointer transition-colors"
                title="Open in new browser tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>New Tab</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="p-1.5 rounded-lg text-milanote-muted hover:bg-gray-200 hover:text-milanote-dark cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Content Body */}
        <div className="flex-1 overflow-y-auto bg-[#fafbfc] p-3 sm:p-5 flex flex-col">
          {isPdf && (resolved || href) ? (
            <div className="w-full flex-1 min-h-[82vh] bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <iframe
                src={`${resolved || href}#toolbar=1&navpanes=1`}
                title={fileName}
                className="w-full h-full min-h-[82vh] border-0 bg-white"
              />
            </div>
          ) : isPpt && /\.pptx$/i.test(fileName) && (element.content.assetId || resolved || href) ? (
            <div className="w-full flex-1 min-h-[82vh] bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <PptxSlideViewer assetId={element.content.assetId} src={resolved || href} fit="contain" />
            </div>
          ) : isWord && preview && preview.kind === 'text' ? (
            <div className="max-w-5xl w-full mx-auto bg-white rounded-xl shadow-md border border-gray-100 p-8 sm:p-14 min-h-[82vh] select-text">
              {/* Document Header */}
              {preview.lines[0] && (
                <h1 className="font-serif font-bold text-2xl text-[#1e4e79] uppercase tracking-tight pb-4 mb-6 border-b-2 border-[#a8cbe0]">
                  {preview.lines[0]}
                </h1>
              )}
              {/* All Document Lines */}
              <div className="space-y-3">
                {preview.lines.slice(1).map((line, idx) => {
                  const trimmed = line.trim()
                  const isMainHead = /^(Reference\s+\d+|Step\s+\d+|Phase\s+\d+|Chapter\s+\d+|Part\s+\d+)/i.test(trimmed)
                  const isSubHead =
                    isMainHead ||
                    /^(Navbar|Hero Banner|Services|Industries|Regions|Live Jobs|Insights|Contact CTA|Footer|Overview|Summary|Key Features|Features|Details|Hero Section|Trusted Worldwide|What We Do|Sectors We Cover|Regions We Operate In|What Makes Us Different)\b/i.test(
                      trimmed
                    ) ||
                    (trimmed.length <= 45 && !trimmed.includes(',') && !trimmed.includes('.'))

                  if (isMainHead) {
                    return (
                      <h2 key={idx} className="font-bold text-lg text-[#2b6cb0] mt-7 mb-2 border-b border-blue-50 pb-1">
                        {trimmed}
                      </h2>
                    )
                  }
                  if (isSubHead) {
                    return (
                      <h3 key={idx} className="font-bold text-base text-[#2b6cb0] mt-5 mb-1.5">
                        {trimmed}
                      </h3>
                    )
                  }
                  return (
                    <p key={idx} className="text-[14.5px] text-[#2c3e50] leading-relaxed break-words">
                      {trimmed}
                    </p>
                  )
                })}
              </div>
            </div>
          ) : preview && preview.kind === 'table' ? (
            <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-md border border-gray-200 overflow-x-auto p-4">
              <table className="w-full border-collapse text-xs text-milanote-dark">
                <tbody>
                  {preview.rows.map((row, r) => (
                    <tr key={r} className={r === 0 ? 'bg-gray-100 font-semibold' : 'hover:bg-gray-50'}>
                      {row.map((cell, c) => (
                        <td key={c} className="border border-gray-200 px-3 py-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : preview && preview.kind === 'text' ? (
            <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-md border border-gray-100 p-8 select-text">
              <div className="space-y-2">
                {preview.lines.map((line, idx) => (
                  <p key={idx} className="text-sm text-gray-800 leading-relaxed font-mono whitespace-pre-wrap">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-gray-400">
              <FileCardBadge family={info.family} label={info.label} color={info.color} large />
              <p className="mt-4 text-sm font-medium text-gray-600">{fileName}</p>
              {href && (
                <a
                  href={href}
                  download={fileName}
                  className="mt-3 px-4 py-2 bg-milanote-dark text-white rounded-lg text-xs font-semibold hover:bg-black"
                >
                  Download File
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

/** White page with a folded corner and the file type in its colour ("Ai", "PDF") */
function PageIcon({ label, color }: { label: string; color: string }) {
  const short = label.length > 3 ? label.slice(0, 3) : label
  return (
    <svg width="30" height="38" viewBox="0 0 30 38" aria-hidden="true" className="shrink-0 drop-shadow-sm">
      <path d="M1 1h20l8 8v28H1z" fill="#ffffff" stroke="#d5d8dc" strokeWidth="1" />
      <path d="M21 1v8h8" fill="#eef0f2" stroke="#d5d8dc" strokeWidth="1" />
      <text x="14" y="28" textAnchor="middle" fontSize={short.length > 2 ? 8 : 10} fontWeight={700} fill={color} fontFamily="sans-serif">
        {short.charAt(0) + short.slice(1).toLowerCase()}
      </text>
    </svg>
  )
}

/** Compact file row used inside columns: page icon, name and size */
export function FileRow({ element }: { element: FileElement }) {
  const { fileName, mimeType, size, assetId, url = '', storagePath } = element.content
  const info = fileKindInfo(fileName, mimeType)
  const resolved = usePlayableUrl(assetId, url, storagePath)
  const href = resolved || (/^https?:\/\//i.test(url) ? url : null)
  const [isViewerOpen, setIsViewerOpen] = useState(false)
  return (
    <>
      <div
        onClick={(e) => {
          e.stopPropagation()
          setIsViewerOpen(true)
        }}
        onDoubleClick={(e) => {
          e.stopPropagation()
          setIsViewerOpen(true)
        }}
        className="w-full h-[58px] bg-[#f3f3f4] hover:bg-[#ececee] rounded-[3px] px-3 flex items-center space-x-3 transition-colors cursor-pointer"
        title={`${fileName} (Click to open)`}
      >
        <PageIcon label={info.label} color={info.color} />
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-[12px] font-semibold text-milanote-dark truncate leading-tight">{fileName}</span>
          <span className="text-[10.5px] text-gray-400 mt-0.5 leading-none">
            {size > 0 ? formatBytes(size) : info.name}
          </span>
        </div>
        {href && (
          <a
            {...NO_DRAG}
            data-download-link
            href={href}
            download={fileName}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Download ${fileName}`}
            title="Download"
            className="w-7 h-7 flex items-center justify-center rounded text-milanote-muted hover:text-milanote-blue hover:bg-white"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
      {isViewerOpen && (
        <FileViewerModal
          element={element}
          info={info}
          href={href}
          resolved={resolved}
          onClose={() => setIsViewerOpen(false)}
        />
      )}
    </>
  )
}
