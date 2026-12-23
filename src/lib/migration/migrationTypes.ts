/**
 * Local to Cloud Migration Types
 * Phase 2.11 — Authentication & Cloud Database Foundation
 */

import type { Board } from '@/types/board'
import type { CanvasElement } from '@/types/elements'
import type { StoredImageRecord } from '@/lib/imageStorage'

export interface MigrationSummary {
  boardCount: number
  elementCount: number
  assetCount: number
  estimatedSizeMb: number
  hasDataToMigrate: boolean
}

export type MigrationStage =
  | 'idle'
  | 'inspecting'
  | 'validating'
  | 'creating_workspace'
  | 'migrating_boards'
  | 'migrating_elements'
  | 'migrating_assets'
  | 'verifying'
  | 'completed'
  | 'failed'

export interface MigrationProgress {
  stage: MigrationStage
  percent: number
  message: string
  currentEntity?: string
  error?: string
}

export interface MigrationResult {
  success: boolean
  workspaceId?: string
  migratedBoards: number
  migratedElements: number
  migratedAssets: number
  idMappings: Record<string, string>
  warnings: string[]
  error?: string
}

export interface LocalWorkspaceSnapshot {
  boards: Record<string, Board>
  elements: Record<string, CanvasElement>
  images: StoredImageRecord[]
}
