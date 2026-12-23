import type { Board } from '../../types/board.ts'
import { getRootBoardId, isRootBoard } from '../persistence.ts'
import type { CanvasElement, ImageElement } from '../../types/elements.ts'
import type { BoardExportPackage, ExportedAsset } from '../../types/export.ts'
import { getImageBlob, blobToBase64 } from '../imageStorage.ts'
import { resolveCloudImageUrl } from '../cloud/imageAssets.ts'

/**
 * Sanitizes a title string into a safe filename
 */
export function sanitizeFilename(name: string, ext = 'json'): string {
  // Keep the board name as written ("Whistle-Project" -> "Whistle-Project.pdf").
  // Only characters that Windows or macOS refuse in file names are removed.
  let base = (name || '')
    .normalize('NFC')
    .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/-{2,}/g, '-')
    .replace(/^[\s.-]+|[\s.-]+$/g, '')
    .slice(0, 120)
    .trim()
  // Names Windows reserves for devices
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(base)) base = `${base} board`
  return `${base || 'milanote-board'}.${ext}`
}

/**
 * Builds the breadcrumb hierarchy path string for a board
 */
export function getBoardHierarchyPath(boardId: string, boards: Record<string, Board>): string {
  const parts: string[] = []
  let current: Board | undefined = boards[boardId]
  const visited = new Set<string>()

  while (current && !visited.has(current.id)) {
    visited.add(current.id)
    parts.unshift(isRootBoard(boards, current.id) ? 'Home' : current.title)
    if (!current.parentId) break
    current = boards[current.parentId]
  }

  if (parts.length > 0 && parts[0] !== 'Home' && getRootBoardId(boards)) {
    parts.unshift('Home')
  }

  return parts.join(' / ') || 'Home'
}

/**
 * Creates an export package for the specified board
 */
export async function createBoardExportPackage(
  boardId: string,
  boards: Record<string, Board>,
  elements: Record<string, CanvasElement>
): Promise<BoardExportPackage> {
  const targetBoard = boards[boardId]
  if (!targetBoard) {
    throw new Error(`Board with ID "${boardId}" does not exist in workspace`)
  }

  // Filter all elements belonging to this board (both canvas cards and column children)
  const boardElements = Object.values(elements).filter((el) => el.boardId === boardId)

  // Collect image assets
  const assets: Record<string, ExportedAsset> = {}
  const imageElements = boardElements.filter((el) => el.type === 'image') as ImageElement[]

  for (const imgEl of imageElements) {
    const assetId = imgEl.content.assetId
    if (assetId && !assets[assetId]) {
      try {
        const blob = await getImageBlob(assetId)
        if (blob) {
          const base64 = await blobToBase64(blob)
          assets[assetId] = {
            id: assetId,
            mimeType: blob.type || 'image/png',
            base64,
            width: imgEl.content.originalWidth,
            height: imgEl.content.originalHeight,
            aspectRatio: imgEl.content.aspectRatio,
          }
        }
      } catch (err) {
        if (typeof window !== 'undefined') {
          console.warn(`[jsonExporter] Could not export image asset ${assetId}:`, err)
        }
      }
    } else if (!assetId && imgEl.content.storagePath) {
      try {
        const signed = await resolveCloudImageUrl(imgEl.content.storagePath)
        if (signed) {
          const res = await fetch(signed)
          if (res.ok) {
            const blob = await res.blob()
            const base64 = await blobToBase64(blob)
            const generatedId = imgEl.id
            assets[generatedId] = {
              id: generatedId,
              mimeType: blob.type || 'image/png',
              base64,
              width: imgEl.content.originalWidth,
              height: imgEl.content.originalHeight,
              aspectRatio: imgEl.content.aspectRatio,
            }
          }
        }
      } catch {}
    } else if (!assetId && imgEl.content.imageUrl?.startsWith('data:')) {
      try {
        const commaIdx = imgEl.content.imageUrl.indexOf(',')
        const header = imgEl.content.imageUrl.slice(0, commaIdx)
        const base64 = imgEl.content.imageUrl.slice(commaIdx + 1)
        const mime = header.match(/:(.*?);/)?.[1] || 'image/png'
        const generatedId = imgEl.id
        assets[generatedId] = {
          id: generatedId,
          mimeType: mime,
          base64,
          width: imgEl.content.originalWidth,
          height: imgEl.content.originalHeight,
          aspectRatio: imgEl.content.aspectRatio,
        }
      } catch {}
    }
  }

  const exportPackage: BoardExportPackage = {
    version: '1.0.0',
    format: 'milanote_board_backup',
    exportedAt: new Date().toISOString(),
    board: {
      id: targetBoard.id,
      title: targetBoard.title,
      slug: targetBoard.slug,
      parentId: targetBoard.parentId,
      createdAt: targetBoard.createdAt,
      updatedAt: targetBoard.updatedAt,
    },
    hierarchyPath: getBoardHierarchyPath(boardId, boards),
    elements: boardElements,
    assets,
  }

  return exportPackage
}

/**
 * Triggers a client-side browser download for the JSON export package
 */
export function downloadJsonExport(pkg: BoardExportPackage, customFilename?: string): string {
  const jsonStr = JSON.stringify(pkg, null, 2)
  const filename = customFilename || sanitizeFilename(pkg.board.title, 'json')

  if (typeof document !== 'undefined') {
    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
  }

  return jsonStr
}
