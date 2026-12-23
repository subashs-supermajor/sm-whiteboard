import { Board } from './board'
import { CanvasElement } from './elements'

export type ExportFormat = 'png' | 'pdf' | 'json'
export type ExportBackground = 'grid' | 'white' | 'transparent'
export type PdfOrientation = 'landscape' | 'portrait'
export type PdfPageMode = 'fit' | 'tile'

export interface PngExportOptions {
  background: ExportBackground
  padding?: number
  scale?: number // 1, 2 (Retina), or 3
  filename?: string
}

export interface PdfExportOptions {
  orientation: PdfOrientation
  pageMode?: PdfPageMode
  background?: 'grid' | 'white'
  margin?: number // In points (default 36pt = 0.5in)
  includeHeader?: boolean // Include board title & export timestamp
  filename?: string
  /** Render resolution multiplier (default 2) */
  renderScale?: number
  /** JPEG quality 0..1 for the embedded image (default 0.95) */
  jpegQuality?: number
}

export interface ExportedAsset {
  id: string
  mimeType: string
  base64: string
  fileName?: string
  width?: number
  height?: number
  aspectRatio?: number
}

export interface BoardExportPackage {
  version: '1.0.0'
  format: 'milanote_board_backup'
  exportedAt: string
  board: Board
  hierarchyPath?: string
  elements: CanvasElement[]
  assets: Record<string, ExportedAsset>
}

export interface ImportValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
  pkg?: BoardExportPackage
  summary?: {
    boardTitle: string
    elementCount: number
    assetCount: number
    typeCounts: Record<string, number>
    createdAt: number
  }
}

export interface ImportCommitResult {
  success: boolean
  boardId?: string
  elementCount?: number
  error?: string
  warnings: string[]
}
