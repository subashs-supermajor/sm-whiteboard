'use client'

import React, { useState, useEffect } from 'react'
import {
  HardDrive,
  Search,
  Filter,
  Trash2,
  RefreshCw,
  FileText,
  Image as ImageIcon,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  X,
  LayoutGrid,
  Table as TableIcon,
  Download,
  Video,
  Music,
  FileSpreadsheet,
  FileArchive,
  Play,
  Palette,
  FolderKanban,
} from 'lucide-react'
import type { AdminAsset } from '@/types/admin'
import { PdfPageOnePreview } from '@/components/elements/PdfPageOnePreview'
import { MoodboardCard } from '@/components/admin/MoodboardCard'
import { BOARD_ICON_MAP } from '@/components/sidebar/BoardContextSidebar'

interface FileFormatInfo {
  ext: string
  label: string
  kind: 'image' | 'video' | 'audio' | 'pdf' | 'doc' | 'sheet' | 'slide' | 'archive' | 'text' | 'other'
  badgeClass: string
  bgClass: string
  iconClass: string
}

const MIME_FORMAT_MAP: Record<string, Omit<FileFormatInfo, 'badgeClass' | 'bgClass' | 'iconClass'>> = {
  'application/pdf': { ext: 'PDF', label: 'PDF Document', kind: 'pdf' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { ext: 'DOCX', label: 'Word Document', kind: 'doc' },
  'application/msword': { ext: 'DOC', label: 'Word Document', kind: 'doc' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { ext: 'XLSX', label: 'Excel Spreadsheet', kind: 'sheet' },
  'application/vnd.ms-excel': { ext: 'XLS', label: 'Excel Spreadsheet', kind: 'sheet' },
  'text/csv': { ext: 'CSV', label: 'CSV Spreadsheet', kind: 'sheet' },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': { ext: 'PPTX', label: 'PowerPoint', kind: 'slide' },
  'application/vnd.ms-powerpoint': { ext: 'PPT', label: 'PowerPoint', kind: 'slide' },
  'text/plain': { ext: 'TXT', label: 'Text File', kind: 'text' },
  'text/markdown': { ext: 'MD', label: 'Markdown', kind: 'text' },
  'application/json': { ext: 'JSON', label: 'JSON Data', kind: 'text' },
  'application/zip': { ext: 'ZIP', label: 'ZIP Archive', kind: 'archive' },
  'application/x-zip-compressed': { ext: 'ZIP', label: 'ZIP Archive', kind: 'archive' },
  'application/x-rar-compressed': { ext: 'RAR', label: 'RAR Archive', kind: 'archive' },
  'application/x-7z-compressed': { ext: '7Z', label: '7-Zip Archive', kind: 'archive' },
  'video/mp4': { ext: 'MP4', label: 'MP4 Video', kind: 'video' },
  'video/webm': { ext: 'WEBM', label: 'WebM Video', kind: 'video' },
  'video/quicktime': { ext: 'MOV', label: 'QuickTime Video', kind: 'video' },
  'video/x-msvideo': { ext: 'AVI', label: 'AVI Video', kind: 'video' },
  'video/x-matroska': { ext: 'MKV', label: 'MKV Video', kind: 'video' },
  'audio/mpeg': { ext: 'MP3', label: 'MP3 Audio', kind: 'audio' },
  'audio/mp3': { ext: 'MP3', label: 'MP3 Audio', kind: 'audio' },
  'audio/wav': { ext: 'WAV', label: 'WAV Audio', kind: 'audio' },
  'audio/ogg': { ext: 'OGG', label: 'OGG Audio', kind: 'audio' },
  'audio/webm': { ext: 'WEBM', label: 'WebM Audio', kind: 'audio' },
  'audio/mp4': { ext: 'M4A', label: 'M4A Audio', kind: 'audio' },
  'image/svg+xml': { ext: 'SVG', label: 'SVG Vector', kind: 'image' },
  'image/png': { ext: 'PNG', label: 'PNG Image', kind: 'image' },
  'image/jpeg': { ext: 'JPG', label: 'JPEG Image', kind: 'image' },
  'image/webp': { ext: 'WEBP', label: 'WebP Image', kind: 'image' },
  'image/gif': { ext: 'GIF', label: 'GIF Image', kind: 'image' },
}

const KIND_STYLES: Record<FileFormatInfo['kind'], { badgeClass: string; bgClass: string; iconClass: string }> = {
  pdf: { badgeClass: 'bg-red-50 text-red-700 border-red-200', bgClass: 'bg-red-50/40', iconClass: 'text-red-500' },
  doc: { badgeClass: 'bg-blue-50 text-blue-700 border-blue-200', bgClass: 'bg-blue-50/40', iconClass: 'text-blue-600' },
  sheet: { badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', bgClass: 'bg-emerald-50/40', iconClass: 'text-emerald-600' },
  slide: { badgeClass: 'bg-orange-50 text-orange-700 border-orange-200', bgClass: 'bg-orange-50/40', iconClass: 'text-orange-500' },
  video: { badgeClass: 'bg-purple-50 text-purple-700 border-purple-200', bgClass: 'bg-purple-50/40', iconClass: 'text-purple-600' },
  audio: { badgeClass: 'bg-pink-50 text-pink-700 border-pink-200', bgClass: 'bg-pink-50/40', iconClass: 'text-pink-500' },
  archive: { badgeClass: 'bg-amber-50 text-amber-700 border-amber-200', bgClass: 'bg-amber-50/40', iconClass: 'text-amber-600' },
  image: { badgeClass: 'bg-sky-50 text-sky-700 border-sky-200', bgClass: 'bg-sky-50/40', iconClass: 'text-sky-600' },
  text: { badgeClass: 'bg-slate-100 text-slate-700 border-slate-200', bgClass: 'bg-slate-50', iconClass: 'text-slate-600' },
  other: { badgeClass: 'bg-slate-100 text-slate-700 border-slate-200', bgClass: 'bg-slate-50', iconClass: 'text-slate-500' },
}

function getFileFormatInfo(mimeType: string, fileName?: string): FileFormatInfo {
  const mime = (mimeType || '').toLowerCase().trim()
  const mapped = MIME_FORMAT_MAP[mime]
  if (mapped) {
    return { ...mapped, ...KIND_STYLES[mapped.kind] }
  }

  // Fallback by MIME prefix or clean file extension
  const rawExt = fileName?.includes('.') ? fileName.split('.').pop()?.toUpperCase() || '' : ''
  const cleanExt = rawExt && rawExt.length <= 6 && !rawExt.startsWith('VND') ? rawExt : ''
  const sub = mime.split('/')[1]?.split(';')[0] || ''
  const shortSub = sub.replace(/^x-/, '').replace(/\+xml$/, '').toUpperCase()

  if (mime.startsWith('image/')) {
    const ext = cleanExt || (shortSub.length <= 6 ? shortSub : 'IMG')
    return { ext, label: `${ext} Image`, kind: 'image', ...KIND_STYLES.image }
  }
  if (mime.startsWith('video/')) {
    const ext = cleanExt || (shortSub.length <= 6 ? shortSub : 'VIDEO')
    return { ext, label: `${ext} Video`, kind: 'video', ...KIND_STYLES.video }
  }
  if (mime.startsWith('audio/')) {
    const ext = cleanExt || (shortSub.length <= 6 ? shortSub : 'AUDIO')
    return { ext, label: `${ext} Audio`, kind: 'audio', ...KIND_STYLES.audio }
  }
  if (mime.startsWith('text/')) {
    const ext = cleanExt || (shortSub.length <= 6 ? shortSub : 'TEXT')
    return { ext, label: `${ext} Document`, kind: 'text', ...KIND_STYLES.text }
  }

  const ext = cleanExt || (shortSub.length > 0 && shortSub.length <= 6 ? shortSub : 'FILE')
  return { ext, label: `${ext} File`, kind: 'other', ...KIND_STYLES.other }
}

function FormatIcon({ kind, className }: { kind: FileFormatInfo['kind']; className?: string }) {
  if (kind === 'image') return <ImageIcon className={className} />
  if (kind === 'video') return <Video className={className} />
  if (kind === 'audio') return <Music className={className} />
  if (kind === 'sheet') return <FileSpreadsheet className={className} />
  if (kind === 'archive') return <FileArchive className={className} />
  return <FileText className={className} />
}

const STORAGE_LIMIT_BYTES = 1 * 1024 * 1024 * 1024 // 1 GB Supabase free tier

function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

interface WorkspaceSummary {
  id: string
  name: string
  ownerId: string | null
  ownerName: string
  ownerEmail: string
}

interface MoodboardSummary {
  id: string
  title: string
  workspaceId: string
  workspaceName: string
  creatorId: string
  creatorName: string
  creatorEmail: string
  elementCount: number
  typeCounts: Record<string, number>
  updatedAt: string
}

export default function AdminAssetsPage() {
  const [assets, setAssets] = useState<AdminAsset[]>([])
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([])
  const [moodboards, setMoodboards] = useState<MoodboardSummary[]>([])
  const [loadingMoodboards, setLoadingMoodboards] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'images' | 'videos' | 'documents' | 'pdfs' | 'moodboard'>('all')
  const [userFilter, setUserFilter] = useState<string>('all')
  const [workspaceFilter, setWorkspaceFilter] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [deleteAssetTarget, setDeleteAssetTarget] = useState<AdminAsset | null>(null)
  const [previewAsset, setPreviewAsset] = useState<AdminAsset | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  // Files no card uses: found by "Clean up unused files", removed after confirming
  const [unused, setUnused] = useState<{ count: number; bytes: number } | null>(null)
  const [checkingUnused, setCheckingUnused] = useState(false)
  const [removingUnused, setRemovingUnused] = useState(false)

  const checkUnused = async () => {
    setCheckingUnused(true)
    setActionError(null)
    setActionSuccess(null)
    try {
      const res = await fetch('/api/admin/assets/cleanup', { cache: 'no-store' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to check files')
      if (data.count === 0) setActionSuccess('No unused files: every stored file belongs to a card.')
      else setUnused({ count: data.count, bytes: data.bytes })
    } catch (err: any) {
      setActionError(err.message || 'Error checking files')
    } finally {
      setCheckingUnused(false)
    }
  }

  const removeUnused = async () => {
    setRemovingUnused(true)
    setActionError(null)
    try {
      const res = await fetch('/api/admin/assets/cleanup', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to remove files')
      setActionSuccess(
        `Removed ${data.removed} unused file${data.removed === 1 ? '' : 's'} (${formatBytes(data.bytes)} freed).` +
          (data.failed ? ` ${data.failed} could not be removed; try again later.` : '')
      )
      setUnused(null)
      fetchAssets()
    } catch (err: any) {
      setActionError(err.message || 'Error removing files')
    } finally {
      setRemovingUnused(false)
    }
  }

  const fetchAssets = async () => {
    setIsLoading(true)
    setActionError(null)
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.set('query', searchQuery)
      const res = await fetch(`/api/admin/assets?${params.toString()}`)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to fetch assets')
      }
      const data = await res.json()
      setAssets(data.assets || [])
      setWorkspaces(data.workspaces || [])
    } catch (err: any) {
      setActionError(err.message || 'Error fetching assets')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchAssets()
  }, [])

  useEffect(() => {
    if (typeFilter === 'moodboard' && moodboards.length === 0) {
      setLoadingMoodboards(true)
      fetch('/api/admin/moodboards', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => setMoodboards(d.moodboards || []))
        .catch(() => {})
        .finally(() => setLoadingMoodboards(false))
    }
  }, [typeFilter, moodboards.length])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchAssets()
  }

  const handleDeleteAsset = async () => {
    if (!deleteAssetTarget) return
    setIsDeleting(true)
    setActionError(null)
    setActionSuccess(null)
    try {
      const res = await fetch(`/api/admin/assets?assetId=${deleteAssetTarget.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to delete asset')
      }
      setActionSuccess(`Asset "${deleteAssetTarget.fileName}" deleted successfully.`)
      setDeleteAssetTarget(null)
      fetchAssets()
    } catch (err: any) {
      setActionError(err.message || 'Error deleting asset')
    } finally {
      setIsDeleting(false)
    }
  }

  // Clean list of uploaders
  const uniqueUploaders = Array.from(
    new Map(
      assets.map((a) => {
        const key = a.uploadedBy || a.uploaderEmail || a.uploaderName || 'unknown'
        const label =
          a.uploaderName && a.uploaderEmail && a.uploaderName !== a.uploaderEmail
            ? `${a.uploaderName} (${a.uploaderEmail})`
            : a.uploaderName || a.uploaderEmail || 'Workspace Member'
        return [key, { key, label }]
      })
    ).values()
  ).sort((a, b) => a.label.localeCompare(b.label))

  // Clean list of workspace names
  const uniqueWorkspaces = Array.from(
    new Map(
      [
        ...workspaces.map((w) => [w.id, { id: w.id, name: w.name }] as const),
        ...assets
          .filter((a) => a.workspaceId && a.workspaceName)
          .map((a) => [a.workspaceId as string, { id: a.workspaceId as string, name: a.workspaceName as string }] as const),
      ]
    ).values()
  ).sort((a, b) => a.name.localeCompare(b.name))

  const filteredAssets = assets.filter((a) => {
    const fmt = getFileFormatInfo(a.mimeType, a.fileName)
    if (typeFilter === 'images' && fmt.kind !== 'image') return false
    if (typeFilter === 'videos' && fmt.kind !== 'video') return false
    if (typeFilter === 'pdfs' && fmt.kind !== 'pdf') return false
    if (typeFilter === 'documents' && !['doc', 'sheet', 'slide', 'text'].includes(fmt.kind)) return false
    if (userFilter !== 'all') {
      const uploaderKey = a.uploadedBy || a.uploaderEmail || a.uploaderName || 'unknown'
      if (uploaderKey !== userFilter) return false
    }
    if (workspaceFilter !== 'all' && a.workspaceId !== workspaceFilter) return false
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      const nameMatch = (a.uploaderName || '').toLowerCase().includes(q)
      const emailMatch = (a.uploaderEmail || '').toLowerCase().includes(q)
      const wsMatch = (a.workspaceName || '').toLowerCase().includes(q)
      const fileMatch = a.fileName.toLowerCase().includes(q)
      const boardMatch = (a.boardTitle || '').toLowerCase().includes(q)
      const mimeMatch = a.mimeType.toLowerCase().includes(q)
      const formatMatch = fmt.ext.toLowerCase().includes(q) || fmt.label.toLowerCase().includes(q)
      if (!nameMatch && !emailMatch && !wsMatch && !fileMatch && !boardMatch && !mimeMatch && !formatMatch) {
        return false
      }
    }
    return true
  })

  const filteredMoodboards = moodboards.filter((m) => {
    if (userFilter !== 'all' && m.creatorId !== userFilter) return false
    if (workspaceFilter !== 'all' && m.workspaceId !== workspaceFilter) return false
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      const matchTitle = m.title.toLowerCase().includes(q)
      const matchCreator = m.creatorName.toLowerCase().includes(q) || m.creatorEmail.toLowerCase().includes(q)
      const matchWs = m.workspaceName.toLowerCase().includes(q)
      if (!matchTitle && !matchCreator && !matchWs) return false
    }
    return true
  })

  const totalBytes = assets.reduce((acc, a) => acc + (a.fileSize || 0), 0)
  const imageCount = assets.filter((a) => a.mimeType.startsWith('image/')).length
  const otherCount = assets.length - imageCount

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-black flex items-center gap-2">
            <HardDrive className="w-7 h-7 text-emerald-400" />
            Asset & Storage Management
          </h1>
          <p className="text-sm text-[#64748b] mt-1">
            Monitor cloud storage usage, file uploads, and manage storage assets across all boards.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white border border-[#dfe1e2] rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded ${
                viewMode === 'grid' ? 'bg-[#f4f5f7] text-[#1b2536]' : 'text-[#64748b] hover:text-[#1b2536]'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded ${
                viewMode === 'table' ? 'bg-[#f4f5f7] text-[#1b2536]' : 'text-[#64748b] hover:text-[#1b2536]'
              }`}
              title="Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={checkUnused}
            disabled={checkingUnused}
            className="px-3 py-2 bg-white hover:bg-[#f4f5f7] border border-[#dfe1e2] text-[#334155] rounded-lg text-sm flex items-center gap-2 transition disabled:opacity-60"
            title="Find uploaded files that no card uses any more"
          >
            {checkingUnused ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            Clean up unused files
          </button>
          <button
            onClick={fetchAssets}
            disabled={isLoading}
            className="px-3 py-2 bg-white hover:bg-[#f4f5f7] border border-[#dfe1e2] text-[#334155] rounded-lg text-sm flex items-center gap-2 transition"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-4">
          <div className="text-xs font-medium text-[#64748b] uppercase tracking-wider">Total Storage Used</div>
          <div className="text-2xl font-bold text-[#1b2536] mt-1">{formatBytes(totalBytes)}</div>
          <div className="text-xs text-[#64748b] mt-1">of {formatBytes(STORAGE_LIMIT_BYTES)} limit</div>
          {/* progress bar */}
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#f1f5f9] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                totalBytes / STORAGE_LIMIT_BYTES > 0.9
                  ? 'bg-red-500'
                  : totalBytes / STORAGE_LIMIT_BYTES > 0.7
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min((totalBytes / STORAGE_LIMIT_BYTES) * 100, 100).toFixed(1)}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px]">
            <span className="text-[#64748b]">{((totalBytes / STORAGE_LIMIT_BYTES) * 100).toFixed(1)}% used</span>
            <span className="font-medium text-emerald-600">{formatBytes(Math.max(STORAGE_LIMIT_BYTES - totalBytes, 0))} free</span>
          </div>
        </div>
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-4">
          <div className="text-xs font-medium text-[#64748b] uppercase tracking-wider">Total Uploaded Files</div>
          <div className="text-2xl font-bold text-[#1b2536] mt-1">{assets.length}</div>
          <div className="text-xs text-[#64748b] mt-1">Across all workspaces</div>
        </div>
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-4">
          <div className="text-xs font-medium text-[#64748b] uppercase tracking-wider">Image Assets</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{imageCount}</div>
          <div className="text-xs text-[#64748b] mt-1">PNG, JPG, SVG, WebP, GIF</div>
        </div>
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-4">
          <div className="text-xs font-medium text-[#64748b] uppercase tracking-wider">Other Media / Docs</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">{otherCount}</div>
          <div className="text-xs text-[#64748b] mt-1">PDF, documents, binaries</div>
        </div>
      </div>

      {/* Alerts */}
      {actionSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-400 hover:text-emerald-300">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {actionError && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="text-red-400 hover:text-red-300">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by username, email, file name, board, or mime type..."
            className="w-full bg-white border border-[#dfe1e2] rounded-lg pl-9 pr-4 py-2 text-sm text-[#1b2536] placeholder-[#94a3b8] focus:outline-none focus:border-[#5882f8]"
          />
        </form>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={workspaceFilter}
            onChange={(e) => setWorkspaceFilter(e.target.value)}
            aria-label="Filter by workspace"
            className="bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#334155] focus:outline-none focus:border-[#5882f8] max-w-[200px]"
          >
            <option value="all">All Workspaces</option>
            {uniqueWorkspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          {/* <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            aria-label="Filter by uploader"
            className="bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#334155] focus:outline-none focus:border-[#5882f8] max-w-[220px]"
          >
            <option value="all">All Uploaders</option>
            {uniqueUploaders.map((u) => (
              <option key={u.key} value={u.key}>
                {u.label}
              </option>
            ))}
          </select> */}
          <Filter className="w-4 h-4 text-[#64748b]" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            aria-label="Filter by file type"
            className="bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#334155] focus:outline-none focus:border-[#5882f8]"
          >
            <option value="all">All File Types</option>
            <option value="images">Images</option>
            <option value="videos">Videos</option>
            <option value="documents">Documents</option>
            <option value="pdfs">PDFs</option>
            <option value="moodboard">Moodboard</option>
          </select>
        </div>
      </div>

      {/* Asset Content */}
      {typeFilter === 'moodboard' ? (
        loadingMoodboards ? (
          <div className="py-20 text-center text-[#64748b]">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-[#64748b]" />
            Loading moodboards...
          </div>
        ) : filteredMoodboards.length === 0 ? (
          <div className="py-20 text-center bg-[#f8fafc] border border-[#dfe1e2] rounded-xl">
            <Palette className="w-12 h-12 text-[#94a3b8] mx-auto mb-3" />
            <p className="text-[#64748b] font-medium">No moodboards found</p>
            <p className="text-xs text-[#94a3b8] mt-1">Try adjusting your search, workspace, or uploader filter</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMoodboards.map((m) => (
              <MoodboardCard key={m.id} moodboard={m} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#dfe1e2] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[#334155]">
                <thead className="bg-white/90 text-xs uppercase text-[#64748b] border-b border-[#dfe1e2]">
                  <tr>
                    <th className="py-3 px-4">Moodboard</th>
                    <th className="py-3 px-4">Workspace</th>
                    <th className="py-3 px-4">Cards</th>
                    <th className="py-3 px-4">Created By</th>
                    <th className="py-3 px-4">Updated</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfe1e2]">
                  {filteredMoodboards.map((m: any) => {
                    const IconComp = m.icon && BOARD_ICON_MAP[m.icon] ? BOARD_ICON_MAP[m.icon] : Palette
                    return (
                      <tr key={m.id} className="hover:bg-[#f8fafc] transition">
                        <td className="py-3 px-4 font-medium text-[#1b2536]">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: m.headerColor || '#bcc0c6' }}
                            >
                              <IconComp className="w-3.5 h-3.5 text-white" />
                            </span>
                            <span className="truncate max-w-xs">{m.title}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#334155]">{m.workspaceName}</td>
                        <td className="py-3 px-4 text-xs text-[#334155]">
                          {m.elementCount} {m.elementCount === 1 ? 'card' : 'cards'}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#334155]">
                          <div className="font-medium text-[#1b2536]">{m.creatorName}</div>
                          {m.creatorEmail && m.creatorEmail !== m.creatorName && (
                            <div className="text-[11px] text-[#64748b]">{m.creatorEmail}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#64748b]">
                          {new Date(m.updatedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <a
                            href={`/?boardId=${encodeURIComponent(m.id)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#e8400a] hover:underline"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : isLoading ? (
        <div className="py-20 text-center text-[#64748b]">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-[#64748b]" />
          Loading asset catalog...
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="py-20 text-center bg-[#f8fafc] border border-[#dfe1e2] rounded-xl">
          <HardDrive className="w-12 h-12 text-[#94a3b8] mx-auto mb-3" />
          <p className="text-[#64748b] font-medium">No assets found</p>
          <p className="text-xs text-[#94a3b8] mt-1">
            {searchQuery || typeFilter !== 'all' ? 'Try adjusting your search filters' : 'No files have been uploaded yet'}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredAssets.map((asset) => {
            const isImage = asset.mimeType.startsWith('image/')
            const format = getFileFormatInfo(asset.mimeType, asset.fileName)
            return (
              <div
                key={asset.id}
                className="bg-white border border-[#dfe1e2] rounded-xl overflow-hidden hover:border-[#dfe1e2] transition flex flex-col group"
              >
                {/* Media Preview Box */}
                <div
                  className={`h-40 flex items-center justify-center relative overflow-hidden cursor-pointer ${
                    (isImage || format.kind === 'pdf' || format.kind === 'video') && asset.signedUrl
                      ? 'bg-slate-900/5'
                      : format.bgClass
                  }`}
                  onClick={() => asset.signedUrl && setPreviewAsset(asset)}
                >
                  {isImage && asset.signedUrl ? (
                    <img
                      src={asset.signedUrl}
                      alt={asset.fileName}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : format.kind === 'video' && asset.signedUrl ? (
                    <>
                      <video
                        src={`${asset.signedUrl}#t=0.5`}
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover bg-black"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition">
                        <div className="w-10 h-10 rounded-full bg-white/90 text-[#1b2536] flex items-center justify-center shadow-md">
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </div>
                      </div>
                    </>
                  ) : format.kind === 'pdf' && asset.signedUrl ? (
                    <div className="w-full h-full overflow-hidden bg-white">
                      <PdfPageOnePreview src={asset.signedUrl} fileName={asset.fileName} />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center px-3 text-center">
                      <FormatIcon kind={format.kind} className={`w-11 h-11 mb-2 ${format.iconClass}`} />
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide border ${format.badgeClass}`}
                        title={asset.mimeType}
                      >
                        {format.ext}
                      </span>
                      <span className="text-[11px] text-[#64748b] mt-1 font-medium truncate max-w-full">
                        {format.label}
                      </span>
                    </div>
                  )}
                  {/* Format pill on all thumbnails */}
                  <span
                    className={`absolute top-2 left-2 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide shadow-xs ${
                      (isImage || format.kind === 'video') && asset.signedUrl
                        ? 'bg-black/70 text-white backdrop-blur-xs'
                        : `border ${format.badgeClass}`
                    }`}
                    title={asset.mimeType}
                  >
                    {format.ext}
                  </span>
                  <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition bg-white/90 rounded-md p-1 border border-[#dfe1e2]">
                    {asset.signedUrl && (
                      <a
                        href={asset.signedUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 hover:text-emerald-400 text-[#334155]"
                        title="Open file"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleteAssetTarget(asset)
                      }}
                      className="p-1 hover:text-red-400 text-[#334155]"
                      title="Delete asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Details */}
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="font-medium text-[#1b2536] text-sm truncate" title={asset.fileName}>
                      {asset.fileName}
                    </div>
                    <div className="text-xs text-[#64748b] truncate mt-0.5">
                      Board: {asset.boardTitle || 'Untitled'}
                    </div>
                    <div className="text-[11px] text-[#64748b] truncate mt-0.5">
                      Workspace: <span className="font-medium text-[#334155]">{asset.workspaceName || 'Personal'}</span>
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-[#dfe1e2] flex items-center justify-between text-xs text-[#64748b]">
                    <span>{formatBytes(asset.fileSize)}</span>
                    <span
                      className="truncate max-w-[140px] font-medium text-[#334155]"
                      title={`${asset.uploaderName || ''}${asset.uploaderEmail ? ` (${asset.uploaderEmail})` : ''}`}
                    >
                      {asset.uploaderName || asset.uploaderEmail?.split('@')[0] || 'Workspace Member'}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white border border-[#dfe1e2] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#334155]">
              <thead className="bg-white/90 text-xs uppercase text-[#64748b] border-b border-[#dfe1e2]">
                <tr>
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Board</th>
                  <th className="py-3 px-4">Uploaded By</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe1e2]">
                {filteredAssets.map((asset) => {
                  const format = getFileFormatInfo(asset.mimeType, asset.fileName)
                  return (
                  <tr key={asset.id} className="hover:bg-[#f8fafc] transition">
                    <td className="py-3 px-4 font-medium text-[#1b2536]">
                      <div className="flex items-center gap-2 max-w-xs">
                        <FormatIcon kind={format.kind} className={`w-4 h-4 shrink-0 ${format.iconClass}`} />
                        <span className="truncate" title={asset.fileName}>
                          {asset.fileName}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs" title={asset.mimeType}>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${format.badgeClass}`}>
                          {format.ext}
                        </span>
                        <span className="text-[#64748b]">{format.label}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#334155]">{formatBytes(asset.fileSize)}</td>
                    <td className="py-3 px-4 text-xs text-[#334155]">{asset.boardTitle}</td>
                    <td className="py-3 px-4 text-xs text-[#334155]">
                      <div className="font-medium text-[#1b2536]">{asset.uploaderName || 'Workspace Member'}</div>
                      {asset.uploaderEmail && asset.uploaderEmail !== asset.uploaderName && (
                        <div className="text-[11px] text-[#64748b]">{asset.uploaderEmail}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#64748b]">
                      {new Date(asset.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {asset.signedUrl && (
                          <a
                            href={asset.signedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-[#64748b] hover:text-[#1b2536]"
                            title="Open link"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          onClick={() => setDeleteAssetTarget(asset)}
                          className="p-1 text-[#64748b] hover:text-red-400"
                          title="Delete file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewAsset && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white border border-[#dfe1e2] rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#dfe1e2] flex items-center justify-between">
              <h3 className="font-semibold text-[#1b2536] truncate max-w-md">{previewAsset.fileName}</h3>
              <div className="flex items-center gap-2">
                {previewAsset.signedUrl && (
                  <a
                    href={previewAsset.signedUrl}
                    download={previewAsset.fileName}
                    className="p-1 text-[#64748b] hover:text-[#1b2536]"
                    title="Download"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                )}
                <button
                  onClick={() => setPreviewAsset(null)}
                  className="p-1 text-[#64748b] hover:text-[#1b2536]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-[#f1f5f9]">
              {(() => {
                const modalFormat = getFileFormatInfo(previewAsset.mimeType, previewAsset.fileName)
                if (!previewAsset.signedUrl) {
                  return (
                    <div className="text-center text-[#64748b] py-12">
                      <FormatIcon kind={modalFormat.kind} className={`w-16 h-16 mx-auto mb-2 ${modalFormat.iconClass}`} />
                      <p>File URL unavailable for preview.</p>
                    </div>
                  )
                }
                if (modalFormat.kind === 'image') {
                  return (
                    <img
                      src={previewAsset.signedUrl}
                      alt={previewAsset.fileName}
                      className="max-h-[65vh] max-w-full object-contain rounded"
                    />
                  )
                }
                if (modalFormat.kind === 'video') {
                  return (
                    <video
                      src={previewAsset.signedUrl}
                      controls
                      autoPlay
                      playsInline
                      className="max-h-[65vh] max-w-full rounded bg-black"
                    />
                  )
                }
                if (modalFormat.kind === 'audio') {
                  return (
                    <div className="w-full max-w-md bg-white p-6 rounded-xl border border-[#dfe1e2] flex flex-col items-center gap-4">
                      <Music className="w-12 h-12 text-pink-500" />
                      <audio src={previewAsset.signedUrl} controls className="w-full" />
                    </div>
                  )
                }
                if (modalFormat.kind === 'pdf' || modalFormat.kind === 'text') {
                  return (
                    <iframe
                      src={previewAsset.signedUrl}
                      title={previewAsset.fileName}
                      className="w-full h-[65vh] rounded bg-white border border-[#dfe1e2]"
                    />
                  )
                }
                if (modalFormat.kind === 'doc' || modalFormat.kind === 'sheet' || modalFormat.kind === 'slide') {
                  return (
                    <iframe
                      src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewAsset.signedUrl)}`}
                      title={previewAsset.fileName}
                      className="w-full h-[65vh] rounded bg-white border border-[#dfe1e2]"
                    />
                  )
                }
                return (
                  <div className="text-center text-[#64748b] py-12">
                    <FormatIcon kind={modalFormat.kind} className={`w-16 h-16 mx-auto mb-2 ${modalFormat.iconClass}`} />
                    <p className="mb-3">Preview not supported in-browser for {modalFormat.label}.</p>
                    <a
                      href={previewAsset.signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5882f8] text-white text-xs font-semibold hover:opacity-90"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open / Download File
                    </a>
                  </div>
                )
              })()}
            </div>
            <div className="p-4 border-t border-[#dfe1e2] text-xs text-[#64748b] flex flex-wrap justify-between gap-2">
              <span>Size: {formatBytes(previewAsset.fileSize)}</span>
              <span title={previewAsset.mimeType}>
                Type: {getFileFormatInfo(previewAsset.mimeType, previewAsset.fileName).label} ({getFileFormatInfo(previewAsset.mimeType, previewAsset.fileName).ext})
              </span>
              <span>Uploaded By: {previewAsset.uploaderName || previewAsset.uploaderEmail}</span>
            </div>
          </div>
        </div>
      )}

      {/* Remove unused files: confirmation */}
      {unused && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white border border-[#dfe1e2] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-amber-500">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-semibold text-[#1b2536]">Remove unused files</h3>
            </div>
            <p className="text-sm text-[#334155]">
              <span className="font-semibold text-[#1b2536]">
                {unused.count} file{unused.count === 1 ? '' : 's'} ({formatBytes(unused.bytes)})
              </span>{' '}
              {unused.count === 1 ? 'is' : 'are'} not used by any card on any board.
            </p>
            <p className="text-xs text-[#64748b]">
              They are permanently deleted from storage. A card someone still has in their Trash would come back without its file if restored. Files uploaded in the last hour are kept.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setUnused(null)}
                className="px-4 py-2 bg-[#f4f5f7] hover:bg-[#e2e8f0] text-[#334155] rounded-lg text-sm transition"
              >
                Cancel
              </button>
              <button
                onClick={removeUnused}
                disabled={removingUnused}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition flex items-center gap-2"
              >
                {removingUnused && <RefreshCw className="w-4 h-4 animate-spin" />}
                Remove {unused.count} file{unused.count === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteAssetTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white border border-[#dfe1e2] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-semibold text-[#1b2536]">Delete Asset</h3>
            </div>
            <p className="text-sm text-[#334155]">
              Are you sure you want to delete <span className="font-semibold text-[#1b2536]">{deleteAssetTarget.fileName}</span>?
            </p>
            <p className="text-xs text-[#64748b]">
              This will permanently delete the binary file from Supabase Storage and remove its database record. Any board elements referencing this image will display a missing file icon.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteAssetTarget(null)}
                className="px-4 py-2 bg-[#f4f5f7] hover:bg-neutral-700 text-[#334155] rounded-lg text-sm transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAsset}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition flex items-center gap-2"
              >
                {isDeleting && <RefreshCw className="w-4 h-4 animate-spin" />}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
