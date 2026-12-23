/**
 * Workspace backup: every board, sub-board, card and stored file of one
 * user in a single .json file, so another user can drag it onto their board
 * and get all of it in their own account (and cloud backend).
 *
 * Pure apart from the asset reader passed in: no store, no browser APIs.
 */

import type { Board } from '../../types/board.ts'
import type { CanvasElement } from '../../types/elements.ts'

export const WORKSPACE_BACKUP_FORMAT = 'milanote_workspace_backup'
export const WORKSPACE_BACKUP_VERSION = '1.0.0'

export interface BackupAsset {
  mimeType: string
  fileName?: string
  base64: string
}

export interface WorkspaceBackup {
  format: typeof WORKSPACE_BACKUP_FORMAT
  version: string
  exportedAt: string
  /** Display name of the person who made the backup (no email) */
  owner?: { name?: string }
  rootBoardId: string
  boards: Board[]
  elements: CanvasElement[]
  assets: Record<string, BackupAsset>
}

/** Card types whose content.assetId points at a stored file */
const ASSET_TYPES = new Set(['image', 'audio', 'video', 'file'])

const assetIdOf = (el: CanvasElement): string | undefined =>
  ASSET_TYPES.has(el.type) ? ((el.content as { assetId?: string }).assetId || undefined) : undefined

/** Content fields that only mean something in the original account/tab */
function portableContent(el: CanvasElement): Record<string, unknown> {
  const c: Record<string, unknown> = { ...(el.content as unknown as Record<string, unknown>) }
  for (const k of ['imageUrl', 'url']) {
    if (typeof c[k] === 'string' && (c[k] as string).startsWith('blob:')) c[k] = ''
  }
  // Cloud copies live in the original owner's storage, which others cannot read
  delete c.storagePath
  delete c.cloudAssetId
  return c
}

/** Builds the backup; readAsset returns a stored file as base64, or null */
export async function buildWorkspaceBackup(opts: {
  boards: Record<string, Board>
  elements: Record<string, CanvasElement>
  rootBoardId: string
  ownerName?: string
  readAsset: (assetId: string) => Promise<BackupAsset | null>
  now?: Date
}): Promise<{ backup: WorkspaceBackup; missingAssets: number }> {
  const boards = Object.values(opts.boards)
  const boardIds = new Set(boards.map((b) => b.id))
  const elements = Object.values(opts.elements)
    .filter((el) => boardIds.has(el.boardId))
    .map((el) => ({ ...el, content: portableContent(el) }) as unknown as CanvasElement)

  const assets: Record<string, BackupAsset> = {}
  let missingAssets = 0
  for (const el of elements) {
    const id = assetIdOf(el)
    if (!id || assets[id]) continue
    const asset = await opts.readAsset(id).catch(() => null)
    if (asset) assets[id] = asset
    else missingAssets++
  }

  return {
    backup: {
      format: WORKSPACE_BACKUP_FORMAT,
      version: WORKSPACE_BACKUP_VERSION,
      exportedAt: (opts.now ?? new Date()).toISOString(),
      ...(opts.ownerName ? { owner: { name: opts.ownerName } } : {}),
      rootBoardId: opts.rootBoardId,
      boards,
      elements,
      assets,
    },
    missingAssets,
  }
}

export function isWorkspaceBackup(raw: unknown): raw is WorkspaceBackup {
  return !!raw && typeof raw === 'object' && (raw as { format?: unknown }).format === WORKSPACE_BACKUP_FORMAT
}

/** Structural checks before anything is imported */
export function validateWorkspaceBackup(raw: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  if (!isWorkspaceBackup(raw)) return { valid: false, errors: ['Not a workspace backup file.'] }
  const pkg = raw
  if (typeof pkg.version !== 'string' || !pkg.version.startsWith('1.')) errors.push(`Unsupported backup version "${pkg.version}".`)
  if (!Array.isArray(pkg.boards) || pkg.boards.length === 0) errors.push('The backup has no boards.')
  if (!Array.isArray(pkg.elements)) errors.push('The backup has no card list.')
  if (Array.isArray(pkg.boards) && !pkg.boards.some((b) => b && b.id === pkg.rootBoardId)) {
    errors.push('The backup\'s top board is missing.')
  }
  if (Array.isArray(pkg.boards) && pkg.boards.some((b) => !b || typeof b.id !== 'string' || typeof b.title !== 'string')) {
    errors.push('A board in the backup is malformed.')
  }
  if (Array.isArray(pkg.elements) && pkg.elements.some((e) => !e || typeof e.id !== 'string' || typeof e.type !== 'string' || typeof e.boardId !== 'string')) {
    errors.push('A card in the backup is malformed.')
  }
  return { valid: errors.length === 0, errors }
}

export interface WorkspaceImportPlan {
  boards: Board[]
  elements: CanvasElement[]
  /** The board that holds the imported top board's contents */
  rootBoardId: string
  /** Tile placed on the target board, opening the imported workspace */
  cardId: string
  stats: { boards: number; cards: number; dropped: number }
}

/**
 * Turns a backup into new boards and cards for the importing user:
 *  - every id is new (nothing collides with existing data or the other account)
 *  - the backup's top board becomes one new board, under targetBoardId,
 *    opened by a tile at `position`; all sub-boards keep their nesting
 *  - stored files point at their restored copies (assetMap: old id -> new)
 */
export function planWorkspaceImport(
  pkg: WorkspaceBackup,
  opts: {
    targetBoardId: string
    position: { x: number; y: number }
    title: string
    newId: () => string
    now?: number
    assetMap?: Record<string, { assetId: string; url: string }>
  }
): WorkspaceImportPlan {
  const now = opts.now ?? Date.now()
  const idMap = new Map<string, string>()
  const mapId = (old: string) => {
    let n = idMap.get(old)
    if (!n) {
      n = opts.newId()
      idMap.set(old, n)
    }
    return n
  }

  const known = new Set(pkg.boards.map((b) => b.id))
  const rootId = mapId(pkg.rootBoardId)
  const boards: Board[] = pkg.boards.map((b) => {
    const isRoot = b.id === pkg.rootBoardId
    const title = isRoot ? opts.title : b.title
    return {
      id: mapId(b.id),
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      parentId: isRoot ? opts.targetBoardId : b.parentId && known.has(b.parentId) ? mapId(b.parentId) : rootId,
      createdAt: now,
      updatedAt: now,
    }
  })

  const elementIds = new Set(pkg.elements.map((e) => e.id))
  for (const e of pkg.elements) mapId(e.id)

  let dropped = 0
  const elements: CanvasElement[] = []
  for (const old of pkg.elements) {
    if (!known.has(old.boardId)) {
      dropped++
      continue
    }
    const el = JSON.parse(JSON.stringify(old)) as CanvasElement
    el.id = mapId(old.id)
    el.boardId = mapId(old.boardId)
    el.parentId = old.parentId && elementIds.has(old.parentId) ? mapId(old.parentId) : null
    el.createdAt = now
    el.updatedAt = now
    const c = el.content as unknown as Record<string, unknown>

    if (el.type === 'line') {
      const src = c.sourceId as string
      const dst = c.targetId as string
      if (!elementIds.has(src) || !elementIds.has(dst)) {
        dropped++
        continue
      }
      c.sourceId = mapId(src)
      c.targetId = mapId(dst)
    }
    if (el.type === 'board') {
      const child = c.childBoardId as string
      if (!known.has(child)) {
        dropped++
        continue
      }
      c.childBoardId = mapId(child)
    }
    const oldAsset = typeof c.assetId === 'string' ? c.assetId : undefined
    if (oldAsset) {
      const restored = opts.assetMap?.[oldAsset]
      if (restored) {
        c.assetId = restored.assetId
        if (el.type === 'image') c.imageUrl = restored.url
        else c.url = restored.url
      } else {
        delete c.assetId
      }
    }
    elements.push(el)
  }

  const cardId = opts.newId()
  elements.push({
    id: cardId,
    type: 'board',
    boardId: opts.targetBoardId,
    parentId: null,
    x: opts.position.x,
    y: opts.position.y,
    width: 120,
    height: 150,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: { title: opts.title, childBoardId: rootId, headerColor: '#7c8db5', cardCount: 0 },
  } as CanvasElement)

  return {
    boards,
    elements,
    rootBoardId: rootId,
    cardId,
    stats: { boards: boards.length, cards: elements.length - 1, dropped },
  }
}
