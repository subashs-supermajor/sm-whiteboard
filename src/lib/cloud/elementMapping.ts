/**
 * Conversion between canvas elements (app model) and board_elements rows.
 * Pure functions: no Supabase or browser dependencies.
 */

import type { CanvasElement } from '../../types/elements.ts'
import type { DbElement } from './cloudTypes.ts'

/** Content keys that only make sense on the device that created them */
function cloudSafeContent(el: CanvasElement): Record<string, unknown> {
  const content: Record<string, unknown> = { ...((el.content as unknown as Record<string, unknown>) || {}) }

  // Column order lives in board_elements.sort_order, not in content
  delete content.order

  // blob: URLs are object URLs for this tab only; other devices resolve
  // the image from storagePath instead.
  if (el.type === 'image' && typeof content.imageUrl === 'string' && content.imageUrl.startsWith('blob:')) {
    content.imageUrl = ''
  }
  // Uploaded audio/video/document files live in this device's IndexedDB only
  if ((el.type === 'audio' || el.type === 'video' || el.type === 'file') && typeof content.url === 'string' && content.url.startsWith('blob:')) {
    content.url = ''
  }
  return content
}

export function canvasElementToDbElement(el: CanvasElement): DbElement {
  return {
    id: el.id,
    board_id: el.boardId,
    parent_id: el.parentId,
    type: el.type,
    position_x: el.x,
    position_y: el.y,
    width: el.width,
    height: el.height,
    z_index: el.zIndex,
    sort_order: el.parentId && typeof el.order === 'number' ? el.order : null,
    content: cloudSafeContent(el),
    created_at: new Date(el.createdAt || Date.now()).toISOString(),
    updated_at: new Date(el.updatedAt || Date.now()).toISOString(),
  }
}

export function dbElementToCanvasElement(row: DbElement): CanvasElement {
  const content = { ...((row.content as Record<string, unknown>) || {}) }
  // Rows written before sort_order existed kept the order in content
  const legacyOrder = typeof content.order === 'number' ? (content.order as number) : undefined
  delete content.order

  const order = typeof row.sort_order === 'number' ? row.sort_order : legacyOrder

  return {
    id: row.id,
    boardId: row.board_id,
    type: row.type,
    parentId: row.parent_id,
    ...(order !== undefined ? { order } : {}),
    x: row.position_x,
    y: row.position_y,
    width: row.width,
    height: row.height,
    zIndex: row.z_index,
    content,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
  } as unknown as CanvasElement
}
