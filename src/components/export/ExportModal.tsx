'use client'

import React, { useState, useEffect } from 'react'
import {
  Download,
  X,
  FileImage,
  FileText,
  FileCode,
  Check,
  AlertCircle,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import { ExportFormat, ExportBackground, PdfOrientation } from '@/types/export'
import { sanitizeFilename, createBoardExportPackage, downloadJsonExport } from '@/lib/export/jsonExporter'
import { exportBoardAsPng } from '@/lib/export/pngExporter'
import { exportBoardAsPdf } from '@/lib/export/pdfExporter'
import { DismissButton } from '@/components/common/DismissButton'

interface ExportModalProps {
  isOpen: boolean
  onClose: () => void
  targetBoardId?: string
}

export function ExportModal({ isOpen, onClose, targetBoardId }: ExportModalProps) {
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const boards = useCanvasStore((s) => s.boards)
  const elements = useCanvasStore((s) => s.elements)

  const effectiveBoardId = targetBoardId || activeBoardId
  const targetBoard = boards[effectiveBoardId]

  const [format, setFormat] = useState<ExportFormat>('png')
  const [filename, setFilename] = useState('')
  const [background, setBackground] = useState<ExportBackground>('grid')
  const [orientation, setOrientation] = useState<PdfOrientation>('landscape')
  const [includeHeader, setIncludeHeader] = useState(true)
  const [isExporting, setIsExporting] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Initialize filename from board title
  useEffect(() => {
    if (isOpen && targetBoard) {
      setFilename(sanitizeFilename(targetBoard.title, format))
      setStatusMessage(null)
    }
  }, [isOpen, targetBoard, format])

  // Keydown Esc to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExporting) onClose()
    }
    if (isOpen) window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isExporting, onClose])

  if (!isOpen || !targetBoard) return null

  const boardElements = Object.values(elements).filter((el) => el.boardId === targetBoard.id)
  const cardCount = boardElements.filter((el) => el.type !== 'line').length
  const connectorCount = boardElements.filter((el) => el.type === 'line').length

  const handleExport = async () => {
    setIsExporting(true)
    setStatusMessage(null)

    try {
      if (format === 'json') {
        const pkg = await createBoardExportPackage(targetBoard.id, boards, elements)
        downloadJsonExport(pkg, filename)
        setStatusMessage({ type: 'success', text: `Exported "${filename}" successfully!` })
      } else if (format === 'png') {
        await exportBoardAsPng(targetBoard, boardElements, {
          background,
          padding: 50,
          scale: 2,
          filename,
        })
        setStatusMessage({ type: 'success', text: `Saved high-res snapshot "${filename}"!` })
      } else if (format === 'pdf') {
        await exportBoardAsPdf(targetBoard, boardElements, {
          orientation,
          background: background === 'transparent' ? 'white' : background,
          includeHeader,
          margin: 36,
          filename,
        })
        setStatusMessage({ type: 'success', text: `Generated printable PDF "${filename}"!` })
      }

      setTimeout(() => {
        setIsExporting(false)
      }, 600)
    } catch (err: any) {
      console.error('[ExportModal] Export failed:', err)
      setStatusMessage({
        type: 'error',
        text: err.message || 'An error occurred while exporting the board.',
      })
      setIsExporting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export Board"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-milanote-border overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-milanote-border bg-gray-50/50">
          <div>
            <h2 className="text-base font-semibold text-milanote-dark flex items-center gap-2">
              <Download className="w-4 h-4 text-milanote-blue" />
              Export Board
            </h2>
            <p className="text-xs text-milanote-muted mt-0.5">
              Export &ldquo;{targetBoard.title}&rdquo; &bull; {cardCount} cards, {connectorCount} lines
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isExporting}
            className="p-1 rounded-md text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-5">
          {/* Format Selector Pills */}
          <div>
            <label className="block text-xs font-semibold text-milanote-dark uppercase tracking-wider mb-2">
              Export Format
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setFormat('png')
                  setFilename(sanitizeFilename(targetBoard.title, 'png'))
                }}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                  format === 'png'
                    ? 'border-milanote-blue bg-blue-50/50 ring-2 ring-milanote-blue/20 text-milanote-blue font-semibold'
                    : 'border-milanote-border hover:bg-gray-50 text-milanote-dark'
                }`}
              >
                <FileImage className="w-5 h-5 mb-1.5" />
                <span className="text-xs font-medium">PNG Image</span>
                <span className="text-[10px] text-milanote-muted mt-0.5">Retina Snapshot</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFormat('pdf')
                  setFilename(sanitizeFilename(targetBoard.title, 'pdf'))
                }}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                  format === 'pdf'
                    ? 'border-milanote-blue bg-blue-50/50 ring-2 ring-milanote-blue/20 text-milanote-blue font-semibold'
                    : 'border-milanote-border hover:bg-gray-50 text-milanote-dark'
                }`}
              >
                <FileText className="w-5 h-5 mb-1.5" />
                <span className="text-xs font-medium">PDF Document</span>
                <span className="text-[10px] text-milanote-muted mt-0.5">Printable Vector</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFormat('json')
                  setFilename(sanitizeFilename(targetBoard.title, 'json'))
                }}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                  format === 'json'
                    ? 'border-milanote-blue bg-blue-50/50 ring-2 ring-milanote-blue/20 text-milanote-blue font-semibold'
                    : 'border-milanote-border hover:bg-gray-50 text-milanote-dark'
                }`}
              >
                <FileCode className="w-5 h-5 mb-1.5" />
                <span className="text-xs font-medium">JSON Backup</span>
                <span className="text-[10px] text-milanote-muted mt-0.5">Editable Package</span>
              </button>
            </div>
          </div>

          {/* Filename Field */}
          <div>
            <label className="block text-xs font-semibold text-milanote-dark uppercase tracking-wider mb-1.5">
              File Name
            </label>
            <input
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              className="w-full text-xs text-milanote-dark bg-white border border-milanote-border rounded-lg px-3 py-2 outline-none focus:border-milanote-blue focus:ring-1 focus:ring-milanote-blue transition-all"
            />
          </div>

          {/* Format-Specific Options */}
          {format === 'png' && (
            <div>
              <label className="block text-xs font-semibold text-milanote-dark uppercase tracking-wider mb-2">
                Canvas Background
              </label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {(['grid', 'white', 'transparent'] as ExportBackground[]).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBackground(bg)}
                    className={`py-2 px-2.5 rounded-lg border text-center capitalize transition-all ${
                      background === bg
                        ? 'border-milanote-blue bg-blue-50/60 font-semibold text-milanote-blue ring-1 ring-milanote-blue/30'
                        : 'border-milanote-border hover:bg-gray-50 text-milanote-dark'
                    }`}
                  >
                    {bg === 'grid' ? 'Dot Grid' : bg === 'white' ? 'Clean White' : 'Transparent'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {format === 'pdf' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-milanote-dark uppercase tracking-wider mb-2">
                  Page Orientation
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(['landscape', 'portrait'] as PdfOrientation[]).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => setOrientation(ori)}
                      className={`py-2 px-3 rounded-lg border text-center capitalize transition-all ${
                        orientation === ori
                          ? 'border-milanote-blue bg-blue-50/60 font-semibold text-milanote-blue ring-1 ring-milanote-blue/30'
                          : 'border-milanote-border hover:bg-gray-50 text-milanote-dark'
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-milanote-dark pt-1">
                <input
                  type="checkbox"
                  checked={includeHeader}
                  onChange={(e) => setIncludeHeader(e.target.checked)}
                  className="rounded text-milanote-blue focus:ring-milanote-blue w-3.5 h-3.5"
                />
                <span>Include board title and export date in PDF header</span>
              </label>
            </div>
          )}

          {format === 'json' && (
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200/80 text-xs text-milanote-muted flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-milanote-blue shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-milanote-dark">Self-Contained Backup:</span> Includes
                all notes, columns, connectors, to-dos, and embedded image binaries. You can restore this
                file into any workspace using the Import Board tool.
              </div>
            </div>
          )}

          {/* Status Message */}
          {statusMessage && (
            <div
              className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span className="flex-1">{statusMessage.text}</span>
              <DismissButton
                onClick={() => setStatusMessage(null)}
                className={statusMessage.type === 'success' ? 'text-emerald-600 hover:bg-emerald-100 hover:text-emerald-800' : 'text-red-500 hover:bg-red-100 hover:text-red-700'}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-milanote-border bg-gray-50/50 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="px-4 py-2 text-xs font-medium text-milanote-dark hover:bg-gray-200/60 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="flex items-center space-x-1.5 px-4 py-2 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Export {format.toUpperCase()}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
