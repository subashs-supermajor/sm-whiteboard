/**
 * Cloud Database Types & Interfaces
 * Phase 2.11 — Authentication & Cloud Database Foundation
 */

import type { ElementType } from '@/types/elements'
import type { BoardRole } from '@/types/sharing'

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error' | 'offline'

export interface DbProfile {
  id: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface DbWorkspace {
  id: string
  name: string
  slug: string
  owner_id: string
  created_at: string
  updated_at: string
}

export interface DbWorkspaceMember {
  id: string
  workspace_id: string
  user_id: string
  role: 'owner' | 'admin' | 'member' | 'viewer'
  created_at: string
}

export interface DbBoard {
  id: string
  workspace_id: string
  owner_id: string
  parent_id: string | null
  title: string
  slug: string
  template_id: string
  created_at: string
  updated_at: string
}

export interface DbElement {
  id: string
  board_id: string
  parent_id: string | null
  type: ElementType
  position_x: number
  position_y: number
  width: number
  height: number
  z_index: number
  /** Position of a column child within its column; null for canvas elements */
  sort_order: number | null
  content: Record<string, unknown>
  created_at: string
  updated_at: string
}

/**
 * A board_shares row as clients can read it. token_hash is deliberately
 * absent: clients have no privilege on that column, and `select('*')` on
 * board_shares is refused. Always select BOARD_SHARE_COLUMNS.
 */
export interface DbBoardShare {
  id: string
  board_id: string
  user_id: string | null
  /** Legacy rows may still hold 'owner'; it is treated as 'editor'. */
  role: 'editor' | 'viewer' | 'owner'
  access_type: 'invite' | 'link'
  invited_email: string | null
  invited_by: string | null
  accepted_at: string | null
  expires_at: string | null
  revoked_at: string | null
  created_at: string
}

export const BOARD_SHARE_COLUMNS =
  'id, board_id, user_id, role, access_type, invited_email, invited_by, accepted_at, expires_at, revoked_at, created_at'

export interface DbBoardAsset {
  id: string
  board_id: string
  storage_path: string
  mime_type: string
  file_size: number
  width: number | null
  height: number | null
  created_at: string
}

export interface LocalIdMapping {
  id: string
  user_id: string
  entity_type: 'board' | 'element' | 'asset'
  local_id: string
  cloud_id: string
  created_at: string
}
