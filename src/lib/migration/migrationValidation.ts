/**
 * Local to Cloud Migration Validation
 * Phase 2.11 — Authentication & Cloud Database Foundation
 */

import type { LocalWorkspaceSnapshot, MigrationSummary } from './migrationTypes.ts'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function validateUuid(uuid: string): boolean {
  if (!uuid || typeof uuid !== 'string') return false
  return UUID_REGEX.test(uuid)
}

export function validateLocalSnapshot(snapshot: LocalWorkspaceSnapshot): {
  valid: boolean
  errors: string[]
  warnings: string[]
} {
  const errors: string[] = []
  const warnings: string[] = []

  if (!snapshot || typeof snapshot !== 'object') {
    return { valid: false, errors: ['Invalid workspace snapshot object.'], warnings: [] }
  }

  const { boards, elements, images } = snapshot

  if (!boards || typeof boards !== 'object') {
    errors.push('Missing boards dictionary in snapshot.')
  } else {
    // Check root board exists
    const boardValues = Object.values(boards)
    const hasRoot = boardValues.some((b) => b.parentId === null)
    if (boardValues.length > 0 && !hasRoot) {
      warnings.push('No root board found with parentId: null. A root board will be designated.')
    }
  }

  if (!elements || typeof elements !== 'object') {
    errors.push('Missing elements dictionary in snapshot.')
  } else {
    // Check for orphaned elements referencing non-existent boards
    const boardIds = new Set(Object.keys(boards || {}))
    Object.values(elements).forEach((el) => {
      if (el.boardId && !boardIds.has(el.boardId)) {
        warnings.push(`Element "${el.id}" references non-existent boardId "${el.boardId}".`)
      }
    })
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  }
}

export function calculateMigrationSummary(snapshot: LocalWorkspaceSnapshot): MigrationSummary {
  const boards = snapshot.boards ? Object.values(snapshot.boards) : []
  const elements = snapshot.elements ? Object.values(snapshot.elements) : []
  const images = snapshot.images || []

  let totalBytes = 0
  images.forEach((img) => {
    if (img.blob) totalBytes += img.blob.size
  })

  // Add JSON text estimated payload
  const jsonSize = JSON.stringify({ boards, elements }).length
  totalBytes += jsonSize

  const estimatedSizeMb = Math.round((totalBytes / (1024 * 1024)) * 100) / 100

  return {
    boardCount: boards.length,
    elementCount: elements.length,
    assetCount: images.length,
    estimatedSizeMb,
    hasDataToMigrate: boards.length > 0 || elements.length > 0 || images.length > 0,
  }
}
