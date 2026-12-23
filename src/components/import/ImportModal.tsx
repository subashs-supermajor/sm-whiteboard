'use client'

import React, { useState, useRef, useEffect } from 'react'
import {
  Upload,
  X,
  FileCode,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Loader2,
  FolderPlus,
  ArrowRight,
} from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import { parseAndValidateImportJson } from '@/lib/import/jsonImporter'
import { ImportValidationResult } from '@/types/export'
import { DismissButton } from '@/components/common/DismissButton'

interface ImportModalProps {
  isOpen: boolean
  onClose: () => void
  targetParentBoardId?: string
}

export function ImportModal({ isOpen, onClose, targetParentBoardId }: ImportModalProps) {
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const importBoardPackage = useCanvasStore((s) => s.importBoardPackage)

  const [isDragOver, setIsDragOver] = useState(false)
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null)
  const [validationResult, setValidationResult] = useState<ImportValidationResult | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [importSuccess, setImportSuccess] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Reset state on open
  useEffect(() => {
    if (isOpen) {
      setSelectedFileName(null)
      setValidationResult(null)
      setImportError(null)
      setImportSuccess(null)
      setIsImporting(false)
    }
  }, [isOpen])

  // Keydown Esc to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isImporting) onClose()
    }
    if (isOpen) window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isImporting, onClose])

  if (!isOpen) return null

  const handleProcessFile = (file: File) => {
    setSelectedFileName(file.name)
    setImportError(null)
    setImportSuccess(null)

    if (!file.name.endsWith('.json')) {
      setValidationResult({
        valid: false,
        errors: ['Please select a valid .json SM Whiteboard board backup file.'],
        warnings: [],
      })
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      const result = parseAndValidateImportJson(content)
      setValidationResult(result)
    }
    reader.onerror = () => {
      setValidationResult({
        valid: false,
        errors: ['Failed to read selected file from your device.'],
        warnings: [],
      })
    }
    reader.readAsText(file)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleProcessFile(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleProcessFile(file)
  }

  const handleConfirmImport = async () => {
    if (!validationResult?.valid || !validationResult.pkg) return

    setIsImporting(true)
    setImportError(null)

    try {
      const effectiveParentId = targetParentBoardId || activeBoardId || 'home'
      const result = await importBoardPackage(validationResult.pkg, effectiveParentId)

      if (result.success) {
        setImportSuccess(`Imported "${validationResult.summary?.boardTitle}" successfully!`)
        setTimeout(() => {
          onClose()
        }, 800)
      } else {
        setImportError(result.error || 'Failed to complete import')
        setIsImporting(false)
      }
    } catch (err: any) {
      setImportError(err.message || 'An unexpected error occurred during import')
      setIsImporting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import Board"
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
              <Upload className="w-4 h-4 text-milanote-blue" />
              Import Board Backup
            </h2>
            <p className="text-xs text-milanote-muted mt-0.5">
              Restore a board package (.json) into your workspace
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isImporting}
            className="p-1 rounded-md text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Dropzone */}
          {!validationResult?.valid && (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragOver(true)
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                isDragOver
                  ? 'border-milanote-blue bg-blue-50/40'
                  : 'border-gray-300 hover:border-milanote-blue/70 hover:bg-gray-50/80'
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-milanote-blue mb-3">
                <FileCode className="w-6 h-6" />
              </div>
              <div className="text-sm font-semibold text-milanote-dark mb-1">
                {selectedFileName || 'Choose an SM Whiteboard JSON backup file'}
              </div>
              <p className="text-xs text-milanote-muted max-w-xs">
                Drag and drop your exported board package (.json) here, or click to browse files
              </p>
            </div>
          )}

          {/* Validation Errors */}
          {validationResult && !validationResult.valid && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-red-800">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                Invalid Backup File
              </div>
              <ul className="text-xs text-red-700 space-y-1 list-disc list-inside">
                {validationResult.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => {
                  setValidationResult(null)
                  setSelectedFileName(null)
                  fileInputRef.current?.click()
                }}
                className="text-xs text-red-800 underline font-medium hover:text-red-900 mt-1 inline-block"
              >
                Choose another file
              </button>
            </div>
          )}

          {/* Validation Success & Package Summary */}
          {validationResult?.valid && validationResult.summary && (
            <div className="space-y-4">
              <div className="p-4 bg-blue-50/60 border border-blue-200/70 rounded-xl space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-white border border-blue-200 flex items-center justify-center text-milanote-blue shadow-xs">
                      <FolderPlus className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-milanote-dark">
                        {validationResult.summary.boardTitle}
                      </div>
                      <div className="text-[11px] text-milanote-muted">
                        Format: SM Whiteboard Backup v1.0.0
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setValidationResult(null)
                      setSelectedFileName(null)
                    }}
                    className="text-xs text-milanote-muted hover:text-milanote-dark"
                  >
                    Change file
                  </button>
                </div>

                {/* Stat pills */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="px-2.5 py-1 bg-white border border-gray-200 rounded-md text-xs font-medium text-milanote-dark">
                    {validationResult.summary.elementCount} Total Cards
                  </span>
                  {Object.entries(validationResult.summary.typeCounts).map(([type, count]) => (
                    <span
                      key={type}
                      className="px-2 py-0.5 bg-white/80 border border-gray-200/80 rounded-md text-[11px] text-milanote-muted capitalize"
                    >
                      {count} {type}s
                    </span>
                  ))}
                  {validationResult.summary.assetCount > 0 && (
                    <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-200 rounded-md text-[11px] text-emerald-700">
                      {validationResult.summary.assetCount} Images Included
                    </span>
                  )}
                </div>
              </div>

              {/* Warnings if any */}
              {validationResult.warnings.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-semibold">Notice:</span>
                    {validationResult.warnings.map((w, idx) => (
                      <div key={idx} className="text-[11px]">
                        &bull; {w}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Import Error */}
          {importError && (
            <div className="p-3 rounded-lg text-xs flex items-center gap-2 bg-red-50 text-red-800 border border-red-200">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span className="flex-1">{importError}</span>
              <DismissButton onClick={() => setImportError(null)} className="text-red-500 hover:bg-red-100 hover:text-red-700" />
            </div>
          )}

          {/* Import Success */}
          {importSuccess && (
            <div className="p-3 rounded-lg text-xs flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="flex-1">{importSuccess}</span>
              <DismissButton onClick={() => setImportSuccess(null)} className="text-emerald-600 hover:bg-emerald-100 hover:text-emerald-800" />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-milanote-border bg-gray-50/50 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isImporting}
            className="px-4 py-2 text-xs font-medium text-milanote-dark hover:bg-gray-200/60 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmImport}
            disabled={!validationResult?.valid || isImporting}
            className="flex items-center space-x-1.5 px-4 py-2 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50"
          >
            {isImporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Importing...</span>
              </>
            ) : (
              <>
                <span>Import Board</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
