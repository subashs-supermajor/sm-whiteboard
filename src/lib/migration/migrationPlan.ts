/**
 * Local-to-cloud migration plan.
 * Pure: turns a local workspace snapshot into the exact rows to write,
 * with every local ID remapped to a UUID. No Supabase or browser access.
 */

import type { Board } from '../../types/board.ts'
import type { CanvasElement } from '../../types/elements.ts'
import type { DbBoard, DbElement, LocalIdMapping } from '../cloud/cloudTypes.ts'
import type { StoredImageRecord } from '../imageStorage.ts'
import { isAllowedImageType, assetStoragePath } from '../imageStorage.ts'
import { canvasElementToDbElement } from '../cloud/elementMapping.ts'
import { sortBoardsParentsFirst } from '../cloud/syncPlan.ts'

export interface MigrationPlanInput {
  boards: Record<string, Board>
  elements: Record<string, CanvasElement>
  images: StoredImageRecord[]
  workspaceId: string
  userId: string
  newId: () => string
}

export interface PlannedAsset {
  localAssetId: string
  localBoardId: string
  cloudBoardId: string
  cloudAssetId: string
  storagePath: string
  record: StoredImageRecord
}

export interface MigrationPlan {
  /** In insertion order: every parent precedes its children */
  boards: Omit<DbBoard, 'created_at' | 'updated_at'>[]
  /** One upload per (image, board) pair, so storage follows board permissions */
  assets: PlannedAsset[]
  elementsByBoard: Record<string, DbElement[]>
  mappings: Omit<LocalIdMapping, 'id' | 'created_at'>[]
  /** local ID -> cloud ID (assets keyed as "<assetId>@<localBoardId>") */
  idMappings: Record<string, string>
  warnings: string[]
}

export function planLocalMigration(input: MigrationPlanInput): MigrationPlan {
  const { boards, elements, images, workspaceId, userId, newId } = input
  const warnings: string[] = []
  const idMappings: Record<string, string> = {}
  const mappings: MigrationPlan['mappings'] = []

  // ---- Boards (parents first; dangling or cyclic parents become roots) ----
  const boardIds: Record<string, string> = {}
  for (const id of Object.keys(boards)) boardIds[id] = newId()

  const plannedBoards: MigrationPlan['boards'] = []
  const emitted = new Set<string>()
  for (const board of sortBoardsParentsFirst(Object.values(boards))) {
    let parentId: string | null = null
    if (board.parentId) {
      if (!boards[board.parentId]) {
        warnings.push(`Board "${board.title}" referenced a missing parent; it was imported at the top level.`)
      } else if (!emitted.has(board.parentId)) {
        warnings.push(`Board "${board.title}" was part of a nesting cycle; it was imported at the top level.`)
      } else {
        parentId = boardIds[board.parentId]
      }
    }
    plannedBoards.push({
      id: boardIds[board.id],
      workspace_id: workspaceId,
      owner_id: userId,
      parent_id: parentId,
      title: board.title,
      slug: board.slug || board.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      template_id: 'empty',
    })
    emitted.add(board.id)
    idMappings[board.id] = boardIds[board.id]
    mappings.push({ user_id: userId, entity_type: 'board', local_id: board.id, cloud_id: boardIds[board.id] })
  }

  // ---- Elements: IDs first, so references can be remapped ----
  const elementIds: Record<string, string> = {}
  for (const el of Object.values(elements)) {
    if (!boardIds[el.boardId]) {
      warnings.push(`Skipped element ${el.id}: it belongs to an unknown board.`)
      continue
    }
    elementIds[el.id] = newId()
  }

  // ---- Assets: upload each image once per board that shows it ----
  const imagesById = new Map(images.map((img) => [img.id, img]))
  const assetKeyToPlanned = new Map<string, PlannedAsset>()
  const usedImages = new Set<string>()

  for (const el of Object.values(elements)) {
    if (el.type !== 'image' || !elementIds[el.id]) continue
    const localAssetId = el.content.assetId
    if (!localAssetId) continue
    const record = imagesById.get(localAssetId)
    if (!record || !record.blob) {
      warnings.push(`Image card ${el.id} references a missing local image; it was imported without one.`)
      continue
    }
    usedImages.add(localAssetId)
    if (!isAllowedImageType(record.mimeType)) {
      warnings.push(`Image "${record.fileName || localAssetId}" (${record.mimeType}) is not supported in the cloud and stays on this device only.`)
      continue
    }
    const key = `${localAssetId}@${el.boardId}`
    if (!assetKeyToPlanned.has(key)) {
      const cloudBoardId = boardIds[el.boardId]
      const cloudAssetId = newId()
      assetKeyToPlanned.set(key, {
        localAssetId,
        localBoardId: el.boardId,
        cloudBoardId,
        cloudAssetId,
        storagePath: assetStoragePath(cloudBoardId, cloudAssetId, record.mimeType),
        record,
      })
      idMappings[key] = cloudAssetId
      mappings.push({ user_id: userId, entity_type: 'asset', local_id: key, cloud_id: cloudAssetId })
    }
  }

  const unused = images.filter((img) => !usedImages.has(img.id)).length
  if (unused > 0) {
    warnings.push(`${unused} stored image(s) are not used by any card and were not uploaded.`)
  }

  // ---- Element rows ----
  const elementsByBoard: Record<string, DbElement[]> = {}
  for (const el of Object.values(elements)) {
    const cloudId = elementIds[el.id]
    if (!cloudId) continue
    const cloudBoardId = boardIds[el.boardId]

    let parentId: string | null = null
    if (el.parentId) {
      const parent = elements[el.parentId]
      if (parent && parent.type === 'column' && parent.boardId === el.boardId && elementIds[parent.id]) {
        parentId = elementIds[parent.id]
      } else {
        warnings.push(`Element ${el.id} was inside an invalid container; it was placed on the canvas.`)
      }
    }

    const content: Record<string, unknown> = JSON.parse(JSON.stringify(el.content || {}))
    if (el.type === 'board' && typeof content.childBoardId === 'string') {
      if (boardIds[content.childBoardId]) {
        content.childBoardId = boardIds[content.childBoardId]
      } else {
        warnings.push(`Board card ${el.id} points to a missing board.`)
      }
    }
    if (el.type === 'line') {
      for (const key of ['sourceId', 'targetId', 'sourceElementId', 'targetElementId']) {
        const ref = content[key]
        if (typeof ref === 'string' && elementIds[ref]) content[key] = elementIds[ref]
      }
    }
    if (el.type === 'image' && typeof content.assetId === 'string') {
      const planned = assetKeyToPlanned.get(`${content.assetId}@${el.boardId}`)
      if (planned) {
        content.cloudAssetId = planned.cloudAssetId
        content.storagePath = planned.storagePath
      }
      // content.assetId stays: it still resolves from IndexedDB on this device
    }

    const row = canvasElementToDbElement({
      ...el,
      id: cloudId,
      boardId: cloudBoardId,
      parentId,
      content,
    } as unknown as CanvasElement)

    ;(elementsByBoard[cloudBoardId] ??= []).push(row)
    idMappings[el.id] = cloudId
    mappings.push({ user_id: userId, entity_type: 'element', local_id: el.id, cloud_id: cloudId })
  }

  return {
    boards: plannedBoards,
    assets: [...assetKeyToPlanned.values()],
    elementsByBoard,
    mappings,
    idMappings,
    warnings,
  }
}
