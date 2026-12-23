import type { Board } from '../../types/board.ts'
import type { CanvasElement, BoardElement } from '../../types/elements.ts'
import type { BoardExportPackage, ImportValidationResult } from '../../types/export.ts'
import { generateId } from '../persistence.ts'
import { base64ToBlob, restoreImageBlob } from '../imageStorage.ts'

const MAX_IMPORT_SIZE_BYTES = 50 * 1024 * 1024 // 50MB
const SUPPORTED_SCHEMA_VERSIONS = ['1.0.0']
const VALID_ELEMENT_TYPES = new Set([
  'board',
  'note',
  'link',
  'todo',
  'column',
  'image',
  'draw',
  'line',
  'sketch',
  'color',
  'document',
  'audio',
  'video',
  'map',
  'heading',
  'table',
  'file',
])

/**
 * Validates a raw JSON string or object to ensure it conforms to the BoardExportPackage schema
 */
export function validateBoardImportPackage(rawInput: unknown): ImportValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  if (!rawInput || typeof rawInput !== 'object') {
    return {
      valid: false,
      errors: ['Invalid import data: File must contain a valid JSON object.'],
      warnings: [],
    }
  }

  const pkg = rawInput as Partial<BoardExportPackage>

  // 1. Validate Schema Header & Version
  if (pkg.format !== 'milanote_board_backup') {
    errors.push('Unsupported backup format. File must be an SM Whiteboard board backup package.')
  }

  if (!pkg.version || !SUPPORTED_SCHEMA_VERSIONS.includes(pkg.version)) {
    errors.push(
      `Unsupported schema version: "${pkg.version || 'unknown'}". Supported versions: ${SUPPORTED_SCHEMA_VERSIONS.join(
        ', '
      )}`
    )
  }

  // 2. Validate Board Metadata
  if (!pkg.board || typeof pkg.board !== 'object') {
    errors.push('Missing board metadata in import package.')
  } else {
    if (!pkg.board.title || typeof pkg.board.title !== 'string') {
      errors.push('Imported board must have a valid title.')
    }
  }

  // 3. Validate Elements Array
  if (!Array.isArray(pkg.elements)) {
    errors.push('Missing or invalid "elements" array in import package.')
  } else {
    pkg.elements.forEach((el, index) => {
      if (!el || typeof el !== 'object') {
        errors.push(`Element at index ${index} is not a valid object.`)
        return
      }

      if (!el.type || !VALID_ELEMENT_TYPES.has(el.type)) {
        errors.push(`Element at index ${index} has unknown or unsupported type: "${el.type}".`)
      }

      if (typeof el.x !== 'number' || typeof el.y !== 'number') {
        errors.push(`Element "${el.id || index}" has invalid coordinates (x, y).`)
      }

      if (typeof el.width !== 'number' || typeof el.height !== 'number') {
        errors.push(`Element "${el.id || index}" has invalid dimensions (width, height).`)
      }
    })
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings }
  }

  // Validated package
  const validPkg = pkg as BoardExportPackage

  // Tally element counts for UI preview
  const typeCounts: Record<string, number> = {}
  validPkg.elements.forEach((el) => {
    typeCounts[el.type] = (typeCounts[el.type] || 0) + 1
  })

  // Check image assets
  const imageElements = validPkg.elements.filter((el) => el.type === 'image')
  const assets = validPkg.assets || {}
  imageElements.forEach((img) => {
    const assetId = (img.content as any)?.assetId
    if (assetId && !assets[assetId]) {
      warnings.push(`Image "${img.id}" references asset "${assetId}" which is missing from the backup package.`)
    }
  })

  return {
    valid: true,
    errors: [],
    warnings,
    pkg: validPkg,
    summary: {
      boardTitle: validPkg.board.title,
      elementCount: validPkg.elements.length,
      assetCount: Object.keys(assets).length,
      typeCounts,
      createdAt: validPkg.board.createdAt || Date.now(),
    },
  }
}

/**
 * Parses and validates raw JSON text from a file upload
 */
export function parseAndValidateImportJson(jsonText: string): ImportValidationResult {
  if (jsonText.length > MAX_IMPORT_SIZE_BYTES) {
    return {
      valid: false,
      errors: [`Import file exceeds the maximum allowed size of 50MB.`],
      warnings: [],
    }
  }

  try {
    const parsed = JSON.parse(jsonText)
    return validateBoardImportPackage(parsed)
  } catch (err: any) {
    return {
      valid: false,
      errors: [`JSON syntax error: ${err.message || 'Failed to parse JSON file'}`],
      warnings: [],
    }
  }
}

export interface RemappedImportData {
  newBoard: Board
  newElements: CanvasElement[]
  boardCard: BoardElement
  warnings: string[]
}

/**
 * Performs ID remapping, asset restoration, and creates the board + canvas board card
 */
export async function remapAndPrepareImport(
  pkg: BoardExportPackage,
  targetParentBoardId: string,
  existingBoards: Record<string, Board>,
  canvasPlacement?: { x: number; y: number }
): Promise<RemappedImportData> {
  const warnings: string[] = []
  const now = Date.now()

  // 1. Create fresh Board ID & handle duplicate board naming
  const newBoardId = generateId('board')
  let boardTitle = pkg.board.title
  const titleCollision = Object.values(existingBoards).some(
    (b) => b.title.toLowerCase() === boardTitle.toLowerCase()
  )
  if (titleCollision) {
    boardTitle = `${boardTitle} (Imported)`
  }

  const newBoard: Board = {
    id: newBoardId,
    title: boardTitle,
    slug: boardTitle.toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
    parentId: targetParentBoardId || 'home',
    createdAt: now,
    updatedAt: now,
  }

  // 2. Restore Image Assets into IndexedDB
  const assetIdMap = new Map<string, string>() // oldAssetId -> newAssetId
  if (pkg.assets && typeof pkg.assets === 'object') {
    for (const [oldAssetId, assetData] of Object.entries(pkg.assets)) {
      try {
        if (assetData.base64) {
          const blob = base64ToBlob(assetData.base64, assetData.mimeType)
          const restored = await restoreImageBlob(blob, assetData.mimeType, assetData.fileName)
          assetIdMap.set(oldAssetId, restored.assetId)
        }
      } catch (err) {
        warnings.push(`Failed to restore image asset "${oldAssetId}": ${err}`)
      }
    }
  }

  // 3. Create ID Remapping Dictionary for Elements
  const elementIdMap = new Map<string, string>()
  pkg.elements.forEach((el) => {
    elementIdMap.set(el.id, generateId(el.type))
  })

  // 4. Remap Elements (re-parenting, re-linking connectors, re-associating assets)
  const newElements: CanvasElement[] = pkg.elements.map((oldEl) => {
    const newId = elementIdMap.get(oldEl.id)!
    const newParentId = oldEl.parentId ? elementIdMap.get(oldEl.parentId) || null : null

    // Clone element
    const cloned = JSON.parse(JSON.stringify(oldEl)) as CanvasElement
    cloned.id = newId
    cloned.boardId = newBoardId
    cloned.parentId = newParentId
    cloned.createdAt = now
    cloned.updatedAt = now

    // Remap connectors
    if (cloned.type === 'line') {
      const lineContent = cloned.content
      if (lineContent.sourceId && elementIdMap.has(lineContent.sourceId)) {
        lineContent.sourceId = elementIdMap.get(lineContent.sourceId)!
      }
      if (lineContent.targetId && elementIdMap.has(lineContent.targetId)) {
        lineContent.targetId = elementIdMap.get(lineContent.targetId)!
      }
    }

    // Remap image assets
    if (cloned.type === 'image') {
      const imgContent = cloned.content
      if (imgContent.assetId && assetIdMap.has(imgContent.assetId)) {
        imgContent.assetId = assetIdMap.get(imgContent.assetId)!
      } else if (imgContent.assetId && !assetIdMap.has(imgContent.assetId)) {
        warnings.push(`Image element "${cloned.id}" will render with fallback preview (asset missing).`)
      }
    }

    return cloned
  })

  // 5. Create a Board Card on the parent canvas so the imported board is accessible
  const boardCardId = generateId('elem')
  const defaultPlacement = canvasPlacement || { x: 120, y: 120 }

  const boardCard: BoardElement = {
    id: boardCardId,
    type: 'board',
    boardId: targetParentBoardId || 'home',
    parentId: null,
    x: defaultPlacement.x,
    y: defaultPlacement.y,
    width: 260,
    height: 180,
    zIndex: 10,
    createdAt: now,
    updatedAt: now,
    content: {
      title: boardTitle,
      childBoardId: newBoardId,
      headerColor: '#d3abb4',
      cardCount: newElements.filter((e) => e.type !== 'line').length,
    },
  }

  return {
    newBoard,
    newElements,
    boardCard,
    warnings,
  }
}
