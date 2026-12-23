'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ChevronDown, Loader2, Image as ImageIcon, FileText, FileCode2, FileArchive, Braces, Upload } from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import { exportBoardAsPdf } from '@/lib/export/pdfExporter'
import { exportBoardAsPng } from '@/lib/export/pngExporter'
import { createBoardExportPackage, downloadJsonExport, sanitizeFilename } from '@/lib/export/jsonExporter'
import { buildLinearDocument, toDocx, toMarkdown, toPlainText } from '@/lib/export/documentExporter'
import { listBundleItems, measureLocalBundle, buildAssetZip, downloadBytes } from '@/lib/export/assetBundle'
import { formatBytes } from '@/lib/export/zip'
import { buildWorkspaceBackup } from '@/lib/import/workspaceBackup'
import { getImageBlob, blobToBase64 } from '@/lib/imageStorage'
import { getRootBoardId } from '@/lib/persistence'
import { logActivity } from '@/lib/activity/activityLog'
import { useT } from '@/lib/i18n'

type Job = 'pdf' | 'pdf-hq' | 'png' | 'docx' | 'md' | 'txt' | 'zip' | 'json' | 'workspace'

function PdfIcon() {
  return (
    <span className="relative inline-flex w-4 h-4 shrink-0" aria-hidden="true">
      <FileText className="w-4 h-4 text-gray-400" />
      <span className="absolute left-0 bottom-0.5 w-2 h-1.5 rounded-[1px] bg-[#e5483b]" />
    </span>
  )
}

function WordIcon() {
  return (
    <span className="relative inline-flex w-4 h-4 shrink-0" aria-hidden="true">
      <FileText className="w-4 h-4 text-gray-400" />
      <span className="absolute -left-0.5 bottom-0 text-[7px] font-black leading-none text-[#2b579a]">W</span>
    </span>
  )
}

/** Export dropdown: board layout (PDF/PNG), linear document (Word/Markdown/Text), files (ZIP) */
export function ExportMenu({ boardId }: { boardId: string }) {
  const t = useT()
  const boards = useCanvasStore((s) => s.boards)
  const elements = useCanvasStore((s) => s.elements)
  const [open, setOpen] = useState(false)
  const [includeSubBoards, setIncludeSubBoards] = useState(false)
  const [busy, setBusy] = useState<Job | null>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'warn' | 'error'; text: string } | null>(null)
  const [bundleInfo, setBundleInfo] = useState<{ count: number; bytes: number; remote: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  const board = boards[boardId]

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Size of "Download all images and files" (recomputed when the menu opens or the toggle changes)
  useEffect(() => {
    if (!open || !board) return
    let alive = true
    const items = listBundleItems(boardId, boards, elements, includeSubBoards)
    measureLocalBundle(items).then((m) => alive && setBundleInfo({ count: items.length, ...m }))
    return () => {
      alive = false
    }
  }, [open, boardId, boards, elements, includeSubBoards, board])

  if (!board) return null

  const run = async (job: Job) => {
    if (busy) return
    setBusy(job)
    setMessage(null)
    const boardElements = Object.values(elements).filter((el) => el.boardId === boardId)
    const base = board.title || 'board'
    try {
      if (job === 'pdf' || job === 'pdf-hq') {
        await exportBoardAsPdf(board, boardElements, {
          orientation: 'landscape',
          background: 'white',
          renderScale: job === 'pdf' ? 1 : 3,
          jpegQuality: job === 'pdf' ? 0.72 : 0.95,
          filename: sanitizeFilename(base, 'pdf'),
        })
      } else if (job === 'png') {
        await exportBoardAsPng(board, boardElements, { background: 'white', scale: 2 })
      } else if (job === 'docx' || job === 'md' || job === 'txt') {
        const doc = buildLinearDocument(boardId, boards, elements, { includeSubBoards })
        if (job === 'docx') {
          downloadBytes(toDocx(doc), sanitizeFilename(base, 'docx'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
        } else if (job === 'md') {
          downloadBytes(toMarkdown(doc), sanitizeFilename(base, 'md'), 'text/markdown;charset=utf-8')
        } else {
          downloadBytes(toPlainText(doc), sanitizeFilename(base, 'txt'), 'text/plain;charset=utf-8')
        }
      } else if (job === 'zip') {
        const items = listBundleItems(boardId, boards, elements, includeSubBoards)
        if (items.length === 0) {
          setMessage({ tone: 'warn', text: 'There are no images or files on this board.' })
          return
        }
        const { zip, included, skipped } = await buildAssetZip(items)
        if (included === 0) {
          setMessage({ tone: 'error', text: 'None of the files could be downloaded.' })
          return
        }
        downloadBytes(zip, sanitizeFilename(`${base} files`, 'zip'), 'application/zip')
        if (skipped.length) {
          setMessage({ tone: 'warn', text: `${included} file(s) zipped; ${skipped.length} online image(s) could not be downloaded.` })
          return
        }
      } else if (job === 'json') {
        const pkg = await createBoardExportPackage(boardId, boards, elements)
        downloadJsonExport(pkg)
      } else if (job === 'workspace') {
        // Every board and file of this account, for another user to drag onto their board
        const rootId = getRootBoardId(boards) ?? boardId
        const owner = useCanvasStore.getState().currentUser?.name
        const { backup, missingAssets } = await buildWorkspaceBackup({
          boards,
          elements,
          rootBoardId: rootId,
          ownerName: owner,
          readAsset: async (assetId) => {
            const blob = await getImageBlob(assetId)
            return blob ? { mimeType: blob.type || 'application/octet-stream', base64: await blobToBase64(blob) } : null
          },
        })
        downloadBytes(
          JSON.stringify(backup),
          sanitizeFilename(`${owner || 'My'} workspace backup`, 'json'),
          'application/json'
        )
        logActivity('workspace_exported', {
          target_type: 'workspace',
          details: { boards: backup.boards.length, cards: backup.elements.length, files: Object.keys(backup.assets).length },
        })
        if (missingAssets > 0) {
          setMessage({
            tone: 'warn',
            text: `Backup saved. ${missingAssets} file(s) stored on another device could not be included.`,
          })
          return
        }
      }
      if (job !== 'workspace') {
        logActivity('board_exported', { target_type: 'board', target_id: boardId, target_title: board.title, details: { format: job } })
      }
      setOpen(false)
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Export failed.' })
    } finally {
      setBusy(null)
    }
  }

  const item = (job: Job, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="menuitem"
      disabled={!!busy}
      onClick={() => run(job)}
      className="w-full flex items-center gap-3 px-5 py-1.5 text-[13.5px] text-milanote-dark hover:bg-gray-100 disabled:opacity-60 transition-colors cursor-pointer text-left"
    >
      {busy === job ? <Loader2 className="w-4 h-4 animate-spin text-milanote-muted" /> : icon}
      <span>{label}</span>
    </button>
  )

  const zipLabel = bundleInfo
    ? `Generate ZIP file (${formatBytes(bundleInfo.bytes)}${bundleInfo.remote ? ` + ${bundleInfo.remote} online` : ''})`
    : 'Generate ZIP file'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-medium text-milanote-dark hover:bg-gray-100 border transition-all cursor-pointer ${
          open ? 'bg-gray-100 border-milanote-border' : 'border-transparent hover:border-milanote-border'
        }`}
        title="Export this board"
      >
        <Upload className="w-3.5 h-3.5 text-milanote-muted" />
        <span className="hidden md:inline">{t('Export')}</span>
        <ChevronDown className="w-3 h-3 text-milanote-muted" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Export"
          className="absolute right-0 top-9 z-50 w-[288px] max-w-[calc(100vw-1rem)] bg-white rounded-xl shadow-dropdown border border-milanote-border py-3 select-none"
        >
          <div className="px-5 pb-1.5 text-[14px] font-semibold text-milanote-dark">Export the current board layout</div>
          {item('pdf', 'PDF standard (small file size)', <PdfIcon />)}
          {item('pdf-hq', 'PDF high quality (large file size)', <PdfIcon />)}
          {item('png', 'PNG image', <ImageIcon className="w-4 h-4 text-[#43a047]" />)}
          {item('json', 'Backup for Import (.json)', <Braces className="w-4 h-4 text-gray-400" />)}
          {item('workspace', 'Workspace backup, all boards (.json)', <Braces className="w-4 h-4 text-[#5882f8]" />)}

          <div className="my-2.5 border-t border-milanote-border/70" />

          <div className="px-5 pb-1.5 text-[14px] font-semibold text-milanote-dark">Convert to a linear document</div>
          <label className="flex items-center gap-2.5 px-5 py-1.5 text-[13px] text-milanote-muted cursor-pointer">
            <span>Include sub-boards</span>
            <button
              type="button"
              role="switch"
              aria-checked={includeSubBoards}
              aria-label="Include sub-boards"
              onClick={() => setIncludeSubBoards((v) => !v)}
              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors cursor-pointer ${
                includeSubBoards ? 'bg-[#43a047]' : 'bg-gray-300'
              }`}
            >
              <span className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${includeSubBoards ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
            </button>
          </label>
          {item('docx', 'Word document', <WordIcon />)}
          {item('md', 'Markdown', <FileCode2 className="w-4 h-4 text-gray-400" />)}
          {item('txt', 'Plain text', <FileText className="w-4 h-4 text-gray-400" />)}

          <div className="my-2.5 border-t border-milanote-border/70" />

          <div className="px-5 pb-1.5 text-[14px] font-semibold text-milanote-dark">Download all images and files</div>
          {item('zip', zipLabel, <FileArchive className="w-4 h-4 text-gray-400" />)}
          {bundleInfo && bundleInfo.count === 0 && (
            <p className="px-5 text-[11px] text-milanote-muted">No images or files on this board{includeSubBoards ? ' or its sub-boards' : ''}.</p>
          )}

          {message && (
            <p
              role="status"
              className={`mx-5 mt-2 text-[11.5px] ${
                message.tone === 'error' ? 'text-red-600' : message.tone === 'warn' ? 'text-amber-700' : 'text-green-700'
              }`}
            >
              {message.text}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
