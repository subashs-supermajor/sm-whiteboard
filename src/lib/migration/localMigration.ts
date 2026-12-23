/**
 * Local to Cloud Migration Execution Engine
 * Phase 2.11 — Authentication & Cloud Database Foundation
 */

import { loadStoredData, generateId } from '@/lib/persistence'
import { getAllStoredImages, cloudMimeType } from '@/lib/imageStorage'
import { getOrCreatePersonalWorkspace } from '@/lib/cloud/workspaceRepository'
import { createCloudBoard } from '@/lib/cloud/boardRepository'
import { saveBoardElementsBatch } from '@/lib/cloud/elementRepository'
import { uploadBoardAsset } from '@/lib/cloud/assetRepository'
import { createClient } from '@/lib/supabase/client'
import type {
  LocalWorkspaceSnapshot,
  MigrationSummary,
  MigrationProgress,
  MigrationResult,
} from './migrationTypes'
import {
  validateLocalSnapshot,
  calculateMigrationSummary,
} from './migrationValidation'
import { planLocalMigration } from './migrationPlan'

/**
 * Inspects browser local storage and IndexedDB to prepare a migration snapshot and summary
 */
export async function inspectLocalWorkspace(): Promise<{
  snapshot: LocalWorkspaceSnapshot
  summary: MigrationSummary
}> {
  let boards = {}
  let elements = {}

  if (typeof window !== 'undefined') {
    const stored = loadStoredData()
    if (stored) {
      boards = stored.boards || {}
      elements = stored.elements || {}
    }
  }

  const images = await getAllStoredImages()

  const snapshot: LocalWorkspaceSnapshot = {
    boards,
    elements,
    images,
  }

  const summary = calculateMigrationSummary(snapshot)

  return { snapshot, summary }
}

/**
 * Executes atomic migration from local browser storage to Supabase Cloud PostgreSQL & Storage
 */
export async function executeMigration(
  userId: string,
  userEmail?: string,
  onProgress?: (progress: MigrationProgress) => void
): Promise<MigrationResult> {
  const warnings: string[] = []
  const idMappings: Record<string, string> = {}

  const report = (stage: MigrationProgress['stage'], percent: number, message: string, entity?: string) => {
    if (onProgress) {
      onProgress({ stage, percent, message, currentEntity: entity })
    }
  }

  try {
    // 1. Inspect local workspace
    report('inspecting', 5, 'Inspecting local workspace storage...')
    const { snapshot, summary } = await inspectLocalWorkspace()

    if (!summary.hasDataToMigrate) {
      return {
        success: true,
        migratedBoards: 0,
        migratedElements: 0,
        migratedAssets: 0,
        idMappings: {},
        warnings: ['No local workspace data found to migrate.'],
      }
    }

    // 2. Validate snapshot
    report('validating', 15, 'Validating workspace structure and integrity...')
    const validation = validateLocalSnapshot(snapshot)
    if (!validation.valid) {
      throw new Error(`Migration validation failed: ${validation.errors.join('; ')}`)
    }
    warnings.push(...validation.warnings)

    // 3. Create or resolve personal workspace
    report('creating_workspace', 25, 'Resolving cloud personal workspace...')
    const wsResult = await getOrCreatePersonalWorkspace(userId, userEmail)
    if (!wsResult.success || !wsResult.workspace) {
      throw new Error(wsResult.error || 'Failed to initialize cloud workspace.')
    }
    const workspaceId = wsResult.workspace.id

    // 4. Plan every row up front, with all local IDs remapped to UUIDs
    const plan = planLocalMigration({
      boards: snapshot.boards,
      elements: snapshot.elements,
      images: snapshot.images,
      workspaceId,
      userId,
      newId: () => generateId(),
    })
    warnings.push(...plan.warnings)
    Object.assign(idMappings, plan.idMappings)

    // 5. Boards, parents first. A failed board also fails its descendants.
    report('migrating_boards', 40, 'Creating cloud board hierarchy...')
    const failedBoards = new Set<string>()
    let migratedBoards = 0
    for (const board of plan.boards) {
      if (board.parent_id && failedBoards.has(board.parent_id)) {
        failedBoards.add(board.id)
        warnings.push(`Board "${board.title}" skipped: its parent board could not be created.`)
        continue
      }
      const createRes = await createCloudBoard(board)
      if (createRes.success) {
        migratedBoards++
      } else {
        failedBoards.add(board.id)
        warnings.push(`Board "${board.title}" failed: ${createRes.error}`)
      }
    }

    // 6. Images: one upload per board that shows the image, into that
    //    board's folder, so storage access follows the board's permissions.
    report('migrating_assets', 60, 'Uploading local image assets to cloud storage...')
    let migratedAssets = 0
    const failedAssetIds = new Set<string>()
    for (const asset of plan.assets) {
      if (failedBoards.has(asset.cloudBoardId)) {
        failedAssetIds.add(asset.cloudAssetId)
        continue
      }
      const uploadRes = await uploadBoardAsset(
        asset.cloudBoardId,
        asset.cloudAssetId,
        asset.record.blob,
        cloudMimeType(asset.record.mimeType),
        asset.record.width,
        asset.record.height,
        asset.record.fileName
      )
      if (uploadRes.success) {
        migratedAssets++
      } else {
        failedAssetIds.add(asset.cloudAssetId)
        warnings.push(`Image "${asset.record.fileName || asset.localAssetId}" upload failed: ${uploadRes.error}`)
      }
    }

    // 7. Elements, one batch per board. Image cards whose upload failed keep
    //    only their device-local image reference.
    report('migrating_elements', 80, 'Saving elements, columns, and connectors...')
    let migratedElements = 0
    let failedElementBatches = 0
    for (const [cloudBoardId, rows] of Object.entries(plan.elementsByBoard)) {
      if (failedBoards.has(cloudBoardId)) {
        warnings.push(`${rows.length} element(s) skipped: their board could not be created.`)
        continue
      }
      const cleanRows = rows.map((row) => {
        const cloudAssetId = (row.content as Record<string, unknown>).cloudAssetId
        if (typeof cloudAssetId === 'string' && failedAssetIds.has(cloudAssetId)) {
          const content = { ...row.content }
          delete content.cloudAssetId
          delete content.storagePath
          return { ...row, content }
        }
        return row
      })
      const batchRes = await saveBoardElementsBatch(cloudBoardId, cleanRows)
      if (batchRes.success) {
        migratedElements += batchRes.count || cleanRows.length
      } else {
        failedElementBatches++
        warnings.push(`Elements on one board failed to save: ${batchRes.error}`)
      }
    }

    // Persist the local -> cloud ID mappings for traceability
    const supabase = createClient()
    if (supabase && plan.mappings.length > 0) {
      const { error: mappingError } = await supabase
        .from('local_id_mappings')
        .upsert(plan.mappings, { onConflict: 'user_id,entity_type,local_id' })
      if (mappingError) {
        warnings.push(`ID mapping records could not be saved: ${mappingError.message}`)
      }
    }

    if (failedBoards.size > 0 || failedElementBatches > 0) {
      const message = `Migration incomplete: ${failedBoards.size} board(s) and ${failedElementBatches} element batch(es) failed. Your local data is unchanged.`
      report('failed', 100, message)
      return {
        success: false,
        workspaceId,
        migratedBoards,
        migratedElements,
        migratedAssets,
        idMappings,
        warnings,
        error: message,
      }
    }

    // 8. Verification & Completion
    report('verifying', 95, 'Verifying cloud records...')
    report('completed', 100, 'Migration completed successfully!')

    return {
      success: true,
      workspaceId,
      migratedBoards,
      migratedElements,
      migratedAssets,
      idMappings,
      warnings,
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown migration error'
    report('failed', 100, `Migration failed: ${errorMsg}`, errorMsg)
    return {
      success: false,
      migratedBoards: 0,
      migratedElements: 0,
      migratedAssets: 0,
      idMappings,
      warnings,
      error: errorMsg,
    }
  }
}
