import type {
  BoardRole,
  BoardPermission,
  BoardShareConfig,
  BoardAccessContext,
  BoardAccessResolution,
  BoardAccessSource,
} from '../../types/sharing.ts'
import { ROLE_PERMISSIONS } from '../../types/sharing.ts'
import type { Board } from '../../types/board.ts'

/**
 * Checks if a given role possesses a specific permission
 */
export function hasPermission(
  role: BoardRole | null | undefined,
  permission: BoardPermission
): boolean {
  if (!role) return false
  const permissions = ROLE_PERMISSIONS[role]
  return permissions ? permissions.includes(permission) : false
}

/**
 * Evaluates whether a user can perform an action based on their access resolution
 */
export function canPerformAction(
  resolution: BoardAccessResolution,
  permission: BoardPermission
): boolean {
  if (!resolution.hasAccess || !resolution.effectiveRole) return false
  return resolution.permissions.includes(permission)
}

/** Grants that apply to one board only, as in the database. */
const PER_BOARD_SOURCES: ReadonlySet<BoardAccessSource> = new Set(['invite', 'link', 'public'])

/**
 * Permissions for a role obtained through a given source. Per-board grants
 * cannot create nested boards: in the database that requires workspace
 * membership, which an invitation or link does not give.
 */
export function permissionsFor(role: BoardRole, source: BoardAccessSource): readonly BoardPermission[] {
  const base = ROLE_PERMISSIONS[role]
  return PER_BOARD_SOURCES.has(source) ? base.filter((p) => p !== 'board:create_nested_board') : base
}

/**
 * Resolves the effective access level for a user requesting access to a board.
 * Evaluates in order:
 * 1. Board existence
 * 2. Ownership (user is board owner)
 * 3. Direct collaborator assignment
 * 4. Share token validation (revocation, expiration, policy)
 * 5. Public board access policy
 */
export function resolveEffectiveRole(
  context: BoardAccessContext,
  shareConfig: BoardShareConfig | null,
  board: Board | null
): BoardAccessResolution {
  const now = context.currentTime ?? Date.now()

  // 1. Board existence check
  if (!board) {
    return {
      hasAccess: false,
      effectiveRole: null,
      permissions: [],
      reason: 'Board does not exist.',
      isReadOnly: true,
    }
  }

  // If no explicit shareConfig exists, assume local workspace ownership for backwards-compatibility
  if (!shareConfig) {
    // In local standalone mode, the local user is implicit owner
    const role: BoardRole = 'owner'
    return {
      hasAccess: true,
      effectiveRole: role,
      permissions: ROLE_PERMISSIONS[role],
      source: 'local',
      reason: 'Default local workspace owner access.',
      isReadOnly: false,
    }
  }

  // 2. Direct Board Ownership Check
  if (context.userId && shareConfig.ownerId && context.userId === shareConfig.ownerId) {
    const role: BoardRole = 'owner'
    return {
      hasAccess: true,
      effectiveRole: role,
      permissions: ROLE_PERMISSIONS[role],
      source: 'owner',
      reason: 'User is the verified owner of this board.',
      isReadOnly: false,
    }
  }

  // 3. Direct Collaborator Check (by User ID or Email)
  if (shareConfig.collaborators && shareConfig.collaborators.length > 0) {
    const collaborator = shareConfig.collaborators.find((c) => {
      if (context.userId && c.userId && c.userId === context.userId) return true
      if (context.userEmail && c.email.toLowerCase() === context.userEmail.toLowerCase()) return true
      return false
    })

    if (collaborator) {
      if (collaborator.status === 'revoked') {
        return {
          hasAccess: false,
          effectiveRole: null,
          permissions: [],
          reason: 'Collaborator invitation has been revoked.',
          isRevoked: true,
          isReadOnly: true,
        }
      }

      if (collaborator.status === 'expired') {
        return {
          hasAccess: false,
          effectiveRole: null,
          permissions: [],
          reason: 'Collaborator invitation has expired.',
          isExpired: true,
          isReadOnly: true,
        }
      }

      if (collaborator.status === 'accepted' || collaborator.status === 'pending') {
        const role = collaborator.role
        return {
          hasAccess: true,
          effectiveRole: role,
          permissions: permissionsFor(role, 'invite'),
          source: 'invite',
          reason: `User is a registered collaborator with role: ${role}.`,
          isReadOnly: role === 'viewer',
        }
      }
    }
  }

  // 4. Share Token Evaluation
  if (context.shareToken) {
    const matchingLink = shareConfig.links.find((l) => l.token === context.shareToken)

    if (!matchingLink) {
      return {
        hasAccess: false,
        effectiveRole: null,
        permissions: [],
        reason: 'Invalid or unknown share link token.',
        isReadOnly: true,
      }
    }

    if (matchingLink.revoked) {
      return {
        hasAccess: false,
        effectiveRole: null,
        permissions: [],
        reason: 'This share link has been revoked by the board owner.',
        isRevoked: true,
        isReadOnly: true,
      }
    }

    if (matchingLink.expiresAt && matchingLink.expiresAt < now) {
      return {
        hasAccess: false,
        effectiveRole: null,
        permissions: [],
        reason: 'This share link has expired.',
        isExpired: true,
        isReadOnly: true,
      }
    }

    const role: BoardRole = matchingLink.role
    return {
      hasAccess: true,
      effectiveRole: role,
      permissions: permissionsFor(role, 'link'),
      source: 'link',
      reason: `Authorized via valid share link with role: ${role}.`,
      isReadOnly: role === 'viewer',
    }
  }

  // 5. Public Access Policy Check
  if (shareConfig.accessPolicy === 'public' && shareConfig.publicRole) {
    const role: BoardRole = shareConfig.publicRole
    return {
      hasAccess: true,
      effectiveRole: role,
      permissions: permissionsFor(role, 'public'),
      source: 'public',
      reason: `Board has public link access enabled with role: ${role}.`,
      isReadOnly: role === 'viewer',
    }
  }

  // 6. Access Denied (Restricted board without match)
  return {
    hasAccess: false,
    effectiveRole: null,
    permissions: [],
    reason: 'Access denied: You do not have permission to view this private board.',
    isReadOnly: true,
  }
}

/**
 * Evaluates nested board access.
 *
 * Mirrors the database: workspace-level access (local owner, board/workspace
 * owner) covers nested boards; per-board grants (invitations, links, public
 * access) apply to that board only. A nested board reached through a
 * per-board grant is accessible only if the child grants access itself.
 */
export function checkNestedBoardAccess(
  parentResolution: BoardAccessResolution,
  childShareConfig: BoardShareConfig | null,
  childBoard: Board | null,
  context: BoardAccessContext
): BoardAccessResolution {
  // If user cannot access parent, child access is blocked by hierarchy
  if (!parentResolution.hasAccess) {
    return {
      hasAccess: false,
      effectiveRole: null,
      permissions: [],
      source: 'none',
      reason: 'Parent board access denied.',
      isReadOnly: true,
    }
  }

  const parentSource: BoardAccessSource = parentResolution.source ?? 'local'
  const parentIsPerBoardGrant = PER_BOARD_SOURCES.has(parentSource)

  if (parentIsPerBoardGrant) {
    // Never inherited: the child must grant access on its own
    if (!childShareConfig) {
      return {
        hasAccess: false,
        effectiveRole: null,
        permissions: [],
        source: 'none',
        reason: 'Access to a shared board does not extend to the boards nested inside it.',
        isReadOnly: true,
      }
    }
    return resolveEffectiveRole(context, childShareConfig, childBoard)
  }

  // Workspace-level access: inherited unless the child has its own config
  if (!childShareConfig || childShareConfig.inheritedFromParentId === childBoard?.parentId) {
    const effectiveRole: BoardRole = parentResolution.effectiveRole || 'viewer'
    return {
      hasAccess: true,
      effectiveRole,
      permissions: ROLE_PERMISSIONS[effectiveRole],
      source: 'inherited',
      reason: 'Access inherited from parent board.',
      isReadOnly: effectiveRole === 'viewer',
    }
  }

  // If child has independent security config, evaluate child explicitly
  return resolveEffectiveRole(context, childShareConfig, childBoard)
}
