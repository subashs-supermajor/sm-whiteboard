'use client'

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import type { DocumentElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { DocumentIcon } from '@/components/sidebar/ToolIcons'
import { NO_DRAG, useCanEdit } from './useCanEdit'
import { DocumentEditorDialog, exportDocument } from './DocumentEditorDialog'
import { ScaledPage } from './ScaledPage'

/**
 * The card's page preview. The HTML is written only when the text changes, so
 * selecting the card never swaps the nodes under the pointer (a swap between
 * press and release cancels the click, and with it the double-click to open).
 */
const PreviewHtml = React.memo(function PreviewHtml({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (ref.current) ref.current.innerHTML = html
  }, [html])
  return <div ref={ref} className="document-card-preview space-y-1 text-[#1e293b] overflow-hidden flex-1 max-h-[420px]" />
})

function excerpt(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Split document HTML into page-sized chunks for card Left/Right navigation */
function paginateDocumentHtml(html: string): string[] {
  const trimmed = html.trim()
  if (!trimmed) return ['']
  const blocks = trimmed.match(/<(?:p|h[1-6]|ul|ol|blockquote|pre|table|hr)\b[^>]*>[\s\S]*?<\/(?:p|h[1-6]|ul|ol|blockquote|pre|table)>|<hr\b[^>]*\/?>/gi)
  if (!blocks || blocks.length <= 1) return [trimmed]

  const pages: string[] = []
  let current: string[] = []
  let charBudget = 0
  for (const block of blocks) {
    const plainLen = block.replace(/<[^>]+>/g, '').trim().length
    if (current.length >= 10 || (current.length >= 4 && charBudget + plainLen > 900)) {
      pages.push(current.join(''))
      current = []
      charBudget = 0
    }
    current.push(block)
    charBudget += plainLen
  }
  if (current.length > 0) pages.push(current.join(''))
  return pages.length > 0 ? pages : [trimmed]
}

/** Document card: title and preview on the canvas, full editor in a dialog */
export function DocumentElementView({ element }: { element: DocumentElement }) {
  const [open, setOpen] = useState(false)
  const [pageIdx, setPageIdx] = useState(0)
  const canEdit = useCanEdit()
  const updateElement = useCanvasStore((s) => s.updateElement)
  const text = excerpt(element.content.html || '')
  const pages = React.useMemo(() => paginateDocumentHtml(element.content.html || ''), [element.content.html])
  const safePageIdx = Math.min(pageIdx, Math.max(0, pages.length - 1))
  const currentHtml = pages[safePageIdx] || ''

  // Inline title editing state for icon appearance
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(element.content.title || 'New Document')
  const titleInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setTitleDraft(element.content.title || 'New Document')
  }, [element.content.title])

  useEffect(() => {
    if (isEditingTitle) {
      setTimeout(() => {
        titleInputRef.current?.focus()
        titleInputRef.current?.select()
      }, 30)
    }
  }, [isEditingTitle])

  const commitTitle = () => {
    setIsEditingTitle(false)
    const trimmed = titleDraft.trim() || 'New Document'
    if (canEdit && trimmed !== element.content.title) {
      updateElement(element.id, {
        content: { ...element.content, title: trimmed },
      })
    }
  }

  // If explicitly set to 'icon', show icon view; otherwise show rich document card view matching Image 2
  const isIconMode = element.content.appearance === 'icon'

  if (isIconMode) {
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0
    return (
      <>
        <div
          onDoubleClick={(e) => {
            e.stopPropagation()
            setOpen(true)
          }}
          className="w-full h-full flex flex-col items-center justify-start select-none py-1 group/doc"
          title="Double-click to open"
        >
          {/* Folded paper sheet with T= symbol matching Image 1 */}
          <div className="relative shrink-0 cursor-pointer hover:scale-105 transition-transform">
            <svg width="48" height="60" viewBox="0 0 48 60" fill="none" className="drop-shadow-xs">
              {/* Paper sheet */}
              <path d="M2 2h30l14 14v42H2z" fill="#ffffff" stroke="#d5d8dc" strokeWidth="1.5" strokeLinejoin="round" />
              {/* Top-right dog-ear fold */}
              <path d="M32 2v14h14" fill="#eef0f3" stroke="#d5d8dc" strokeWidth="1.5" strokeLinejoin="round" />
              {/* T heading mark */}
              <path d="M14 24h10M19 24v13" stroke="#2c3545" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              {/* Parallel horizontal bars */}
              <line x1="28" y1="26" x2="36" y2="26" stroke="#2c3545" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="28" y1="33" x2="36" y2="33" stroke="#2c3545" strokeWidth="2.5" strokeLinecap="round" />
              {/* Underline bar */}
              <line x1="14" y1="43" x2="36" y2="43" stroke="#2c3545" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>

          {/* Editable title */}
          {isEditingTitle ? (
            <input
              ref={titleInputRef}
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTitle()
                if (e.key === 'Escape') {
                  setTitleDraft(element.content.title || 'New Document')
                  setIsEditingTitle(false)
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className="mt-1.5 px-1 py-0.5 text-[12.5px] font-semibold text-milanote-dark text-center bg-white border border-milanote-blue rounded shadow-xs outline-none w-full max-w-[130px]"
            />
          ) : (
            <div
              onClick={(e) => {
                if (canEdit) {
                  e.stopPropagation()
                  setIsEditingTitle(true)
                }
              }}
              className="mt-1.5 max-w-full px-1 truncate text-[12.5px] font-semibold text-milanote-dark text-center leading-tight cursor-text hover:bg-black/5 rounded py-0.5 transition-colors"
              title={canEdit ? 'Click to rename' : undefined}
            >
              {element.content.title || 'New Document'}
            </div>
          )}

          {/* Word count */}
          <div className="text-[11px] text-milanote-muted leading-tight mt-0.5">
            {words} {words === 1 ? 'word' : 'words'}
          </div>
        </div>
        {open && <DocumentEditorDialog element={element} onClose={() => setOpen(false)} />}
      </>
    )
  }

  const words = text ? text.split(/\s+/).filter(Boolean).length : 0
  const rawTitle = element.content.title || 'Untitled document'
  const displayDocName = rawTitle.endsWith('.docx') || rawTitle.endsWith('.doc') ? rawTitle : `${rawTitle}.docx`

  return (
    <>
      <div
        onDoubleClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        className="w-full h-full flex flex-col bg-white rounded-lg border border-milanote-border shadow-xs overflow-hidden relative group/doc"
        title="Double-click to open"
      >
        {/* Top: Editorial Document Sheet (proportionally scaled with container) */}
        <div className="relative flex-1 min-h-0 bg-white overflow-hidden select-text">
          <ScaledPage baseWidth={element.content.orientation === 'landscape' || element.width > element.height ? 480 : 340}>
            <div className="w-full h-full px-7 pt-6 pb-8 flex flex-col overflow-hidden">
              {/* Document Title Header */}
              <div className="border-b border-[#a8cbe0] pb-2 mb-3 shrink-0">
                <h2 className="font-serif font-bold text-[13.5px] text-[#1e4e79] uppercase tracking-tight leading-snug">
                  {element.content.title || 'Untitled document'}
                </h2>
              </div>

              {/* Document Body with rich layout, line gaps and typography */}
              <PreviewHtml html={currentHtml || '<p class="text-gray-400 italic">Empty document</p>'} />
            </div>
          </ScaledPage>

          {pages.length > 1 && (
            <>
              <div
                {...NO_DRAG}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
                className="absolute bottom-2.5 left-2.5 z-20 rounded-md bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 px-2 py-0.5 text-[11px] font-medium shadow-xs tabular-nums select-none"
              >
                {safePageIdx + 1} / {pages.length}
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
                    setPageIdx((p) => Math.max(0, p - 1))
                  }}
                  disabled={safePageIdx <= 0}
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
                    setPageIdx((p) => Math.min(pages.length - 1, p + 1))
                  }}
                  disabled={safePageIdx >= pages.length - 1}
                  aria-label="Next page"
                  className="w-6 h-6 rounded-full bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 hover:bg-gray-50 hover:text-gray-900 shadow-xs flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Bottom Footer Bar matching Image 2 */}
        <div className="shrink-0 flex items-center gap-2.5 px-3 py-2.5 bg-white border-t border-milanote-border/70 select-none">
          <div className="relative shrink-0 w-7 h-9 bg-white border border-[#d5d8dc] rounded-[3px] shadow-2xs flex items-center justify-center overflow-hidden">
            <span className="absolute top-0 right-0 w-2 h-2 bg-[#f0f2f5] border-b border-l border-[#d5d8dc] rounded-bl-[2px]" />
            <span className="font-bold select-none text-[14px] font-sans text-[#185abd] tracking-tighter mt-0.5">
              W
            </span>
          </div>

          <div className="min-w-0 flex-1">
            {isEditingTitle ? (
              <input
                ref={titleInputRef}
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitle()
                  if (e.key === 'Escape') {
                    setTitleDraft(element.content.title || 'New Document')
                    setIsEditingTitle(false)
                  }
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="w-full px-1 py-0.5 text-[12.5px] font-bold text-gray-800 bg-white border border-milanote-blue rounded outline-none leading-snug"
              />
            ) : (
              <div
                onClick={(e) => {
                  if (canEdit) {
                    e.stopPropagation()
                    setIsEditingTitle(true)
                  }
                }}
                onDoubleClick={(e) => e.stopPropagation()}
                className={`text-[12.5px] font-bold text-gray-800 truncate leading-snug rounded px-1 -mx-1 transition-colors ${
                  canEdit ? 'cursor-text hover:bg-black/5' : ''
                }`}
                title={canEdit ? 'Click to rename' : displayDocName}
              >
                {displayDocName}
              </div>
            )}
            <div className="text-[11px] text-gray-500 mt-0.5 leading-none flex items-center gap-1.5 flex-wrap">
              <span>
                {words} {words === 1 ? 'word' : 'words'}
              </span>
            </div>
          </div>
        </div>
      </div>
      {open && <DocumentEditorDialog element={element} onClose={() => setOpen(false)} />}
    </>
  )
}

/** Compact document row used inside columns (matches Image 2): folded page icon with "Doc", title, word count, and download button */
export function DocumentRow({ element }: { element: DocumentElement }) {
  const [open, setOpen] = useState(false)
  const rawTitle = element.content.title || 'Untitled document'
  const text = excerpt(element.content.html || '')
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation()
    exportDocument('word', element.content.title || 'document', element.content.html || '')
  }

  return (
    <>
      <div
        onDoubleClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        className="w-full h-[58px] bg-[#f3f3f4] hover:bg-[#ececee] rounded-[3px] px-3 flex items-center space-x-3 transition-colors cursor-pointer"
        title={`${rawTitle} (Double-click to open)`}
      >
        <svg width="30" height="38" viewBox="0 0 30 38" aria-hidden="true" className="shrink-0 drop-shadow-sm">
          <path d="M1 1h20l8 8v28H1z" fill="#ffffff" stroke="#d5d8dc" strokeWidth="1" />
          <path d="M21 1v8h8" fill="#eef0f2" stroke="#d5d8dc" strokeWidth="1" />
          <text x="14" y="28" textAnchor="middle" fontSize="8" fontWeight={700} fill="#185abd" fontFamily="sans-serif">
            Doc
          </text>
        </svg>
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-[12px] font-semibold text-milanote-dark truncate leading-tight">{rawTitle}</span>
          <span className="text-[10.5px] text-gray-400 mt-0.5 leading-none">
            {words} {words === 1 ? 'word' : 'words'}
          </span>
        </div>
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleDownload}
          aria-label={`Download ${rawTitle}`}
          title="Download"
          className="w-7 h-7 flex items-center justify-center rounded text-milanote-muted hover:text-milanote-blue hover:bg-white cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>
      {open && <DocumentEditorDialog element={element} onClose={() => setOpen(false)} />}
    </>
  )
}
