/**
 * Permission and Board Sharing Type Definitions
 * Phase 2.10 — Board Sharing & Access Control Foundation
 */

export type BoardRole = 'owner' | 'editor' | 'viewer'

export type BoardPermission =
  | 'board:view'
  | 'board:pan_zoom'
  | 'board:view_media'
  | 'board:navigate_nested'
  | 'board:create_element'
  | 'board:edit_element'
  | 'board:delete_element'
  | 'board:move_element'
  | 'board:resize_element'
  | 'board:connect_elements'
  | 'board:create_nested_board'
  | 'board:export_content'
  | 'board:manage_sharing'
  | 'board:invite_collaborator'
  | 'board:remove_collaborator'
  | 'board:delete_board'
  | 'board:transfer_ownership'

/**
 * Canonical Role-to-Permissions Matrix
 */
export const ROLE_PERMISSIONS: Record<BoardRole, readonly BoardPermission[]> = {
  owner: [
    'board:view',
    'board:pan_zoom',
    'board:view_media',
    'board:navigate_nested',
    'board:create_element',
    'board:edit_element',
    'board:delete_element',
    'board:move_element',
    'board:resize_element',
    'board:connect_elements',
    'board:create_nested_board',
    'board:export_content',
    'board:manage_sharing',
    'board:invite_collaborator',
    'board:remove_collaborator',
    'board:delete_board',
    'board:transfer_ownership',
  ],
  editor: [
    'board:view',
    'board:pan_zoom',
    'board:view_media',
    'board:navigate_nested',
    'board:create_element',
    'board:edit_element',
    'board:delete_element',
    'board:move_element',
    'board:resize_element',
    'board:connect_elements',
    'board:create_nested_board',
    'board:export_content',
  ],
  viewer: [
    'board:view',
    'board:pan_zoom',
    'board:view_media',
    'board:navigate_nested',
    'board:export_content',
  ],
} as const

export type CollaboratorStatus = 'pending' | 'accepted' | 'revoked' | 'expired'

export interface BoardCollaborator {
  userId: string
  name: string
  email: string
  role: BoardRole
  status: CollaboratorStatus
  avatarUrl?: string
  invitedAt: number
  acceptedAt?: number
}

export type ShareAccessPolicy = 'restricted' | 'domain' | 'public'

export interface ShareLink {
  id: string
  /**
   * The raw token. Known locally, and in the cloud only in the response
   * that created the link; the database keeps just its hash. null for a
   * cloud link loaded later: it can be revoked, but not copied again.
   */
  token: string | null
  boardId: string
  role: 'editor' | 'viewer'
  accessPolicy: ShareAccessPolicy
  createdAt: number
  expiresAt: number | null
  revoked: boolean
  url: string | null
}

/** Policies the cloud database can enforce today. */
export const BACKEND_SUPPORTED_POLICIES: readonly ShareAccessPolicy[] = ['restricted'] as const

export interface BoardShareConfig {
  boardId: string
  ownerId: string
  accessPolicy: ShareAccessPolicy
  publicRole: 'viewer' | 'editor' | null
  collaborators: BoardCollaborator[]
  links: ShareLink[]
  inheritedFromParentId?: string | null
  updatedAt: number
}

/**
 * Access resolution evaluation context
 */
export interface BoardAccessContext {
  userId?: string | null
  userEmail?: string | null
  shareToken?: string | null
  targetBoardId: string
  parentBoardId?: string | null
  currentTime?: number
}

/**
 * Result returned by the access evaluation engine
 */
/**
 * Where access came from. Mirrors the database: workspace-level access
 * ('owner', 'local') covers nested boards; per-board grants ('invite',
 * 'link', 'public') do not, and cannot create nested boards.
 */
export type BoardAccessSource = 'local' | 'owner' | 'invite' | 'link' | 'public' | 'inherited' | 'none'

export interface BoardAccessResolution {
  hasAccess: boolean
  effectiveRole: BoardRole | null
  permissions: readonly BoardPermission[]
  source?: BoardAccessSource
  reason: string
  isRevoked?: boolean
  isExpired?: boolean
  isReadOnly: boolean
}
