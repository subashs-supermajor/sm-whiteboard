import type {
  BoardShareConfig,
  BoardCollaborator,
  ShareLink,
  BoardRole,
  ShareAccessPolicy,
} from '../../types/sharing.ts'
import {
  validateEmail,
  validateRole,
  validateSharePolicy,
  sanitizeCollaboratorName,
} from './sharingValidation.ts'

/**
 * Backend availability probe.
 * Returns false in the current single-tenant local storage architecture,
 * informing UI and callers that real multi-user public link resolution
 * requires configuring server-side database and authentication.
 */
export function isBackendConfigured(): boolean {
  // Check if real persistent backend or auth endpoint is configured
  if (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_ENABLE_CLOUD_SHARING === 'true') {
    return true
  }
  return false
}

/**
 * Generates a cryptographically secure random token for share links
 */
export function generateSecureShareToken(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const array = new Uint8Array(24)
    crypto.getRandomValues(array)
    return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('')
  }
  // Fallback
  return `tok_${Date.now()}_${Math.random().toString(36).substring(2)}${Math.random().toString(36).substring(2)}`
}

/**
 * Creates default initial share configuration for a newly created board
 */
export function createDefaultShareConfig(boardId: string, ownerId = 'local-owner'): BoardShareConfig {
  return {
    boardId,
    ownerId,
    accessPolicy: 'restricted',
    publicRole: null,
    collaborators: [
      {
        userId: ownerId,
        name: 'You (Owner)',
        email: 'workspace.owner@local',
        role: 'owner',
        status: 'accepted',
        invitedAt: Date.now(),
        acceptedAt: Date.now(),
      },
    ],
    links: [],
    updatedAt: Date.now(),
  }
}

/**
 * Adds an invited collaborator to a board's share configuration
 */
export function addCollaboratorToConfig(
  config: BoardShareConfig,
  email: string,
  role: BoardRole,
  name?: string
): { success: boolean; config: BoardShareConfig; error?: string; collaborator?: BoardCollaborator } {
  if (!validateEmail(email)) {
    return { success: false, config, error: 'Please enter a valid email address.' }
  }

  if (!validateRole(role)) {
    return { success: false, config, error: 'Invalid collaborator role specified.' }
  }

  // Matches the database: invitations grant editor or viewer only.
  if (role === 'owner') {
    return { success: false, config, error: 'Ownership cannot be granted by invitation. Transfer ownership instead.' }
  }

  const normalizedEmail = email.trim().toLowerCase()
  const existing = config.collaborators.find((c) => c.email.toLowerCase() === normalizedEmail)

  if (existing) {
    if (existing.status === 'revoked') {
      // Re-activate previously revoked collaborator
      const updatedCollaborators = config.collaborators.map((c) =>
        c.email.toLowerCase() === normalizedEmail
          ? { ...c, role, status: 'pending' as const, invitedAt: Date.now() }
          : c
      )
      return {
        success: true,
        config: { ...config, collaborators: updatedCollaborators, updatedAt: Date.now() },
        collaborator: updatedCollaborators.find((c) => c.email.toLowerCase() === normalizedEmail),
      }
    }
    return { success: false, config, error: `Collaborator with email "${email}" has already been invited.` }
  }

  const newCollaborator: BoardCollaborator = {
    userId: `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    name: sanitizeCollaboratorName(name || email.split('@')[0]),
    email: normalizedEmail,
    role,
    status: 'pending',
    invitedAt: Date.now(),
  }

  return {
    success: true,
    config: {
      ...config,
      collaborators: [...config.collaborators, newCollaborator],
      updatedAt: Date.now(),
    },
    collaborator: newCollaborator,
  }
}

/**
 * Removes or revokes a collaborator from a board's share configuration
 */
export function removeCollaboratorFromConfig(
  config: BoardShareConfig,
  emailOrUserId: string
): { success: boolean; config: BoardShareConfig; error?: string } {
  const target = config.collaborators.find(
    (c) => c.userId === emailOrUserId || c.email.toLowerCase() === emailOrUserId.toLowerCase()
  )

  if (!target) {
    return { success: false, config, error: 'Collaborator not found.' }
  }

  if (target.role === 'owner') {
    return { success: false, config, error: 'Board owner cannot be removed.' }
  }

  const updatedCollaborators = config.collaborators.filter(
    (c) => c.userId !== target.userId && c.email.toLowerCase() !== target.email.toLowerCase()
  )

  return {
    success: true,
    config: {
      ...config,
      collaborators: updatedCollaborators,
      updatedAt: Date.now(),
    },
  }
}

/**
 * Changes a collaborator's assigned role
 */
export function changeCollaboratorRoleInConfig(
  config: BoardShareConfig,
  emailOrUserId: string,
  newRole: BoardRole
): { success: boolean; config: BoardShareConfig; error?: string } {
  if (!validateRole(newRole)) {
    return { success: false, config, error: 'Invalid role specified.' }
  }

  const target = config.collaborators.find(
    (c) => c.userId === emailOrUserId || c.email.toLowerCase() === emailOrUserId.toLowerCase()
  )

  if (!target) {
    return { success: false, config, error: 'Collaborator not found.' }
  }

  if (target.role === 'owner') {
    return { success: false, config, error: 'Cannot change owner role directly. Use transfer ownership.' }
  }

  if (newRole === 'owner') {
    return { success: false, config, error: 'Ownership cannot be granted by changing a role. Transfer ownership instead.' }
  }

  const updatedCollaborators = config.collaborators.map((c) =>
    c.userId === target.userId ? { ...c, role: newRole } : c
  )

  return {
    success: true,
    config: {
      ...config,
      collaborators: updatedCollaborators,
      updatedAt: Date.now(),
    },
  }
}

/**
 * Creates a new shareable link with specified role and expiration
 */
export function createShareLinkInConfig(
  config: BoardShareConfig,
  role: 'viewer' | 'editor',
  expiresInHours?: number | null
): { success: boolean; config: BoardShareConfig; link: ShareLink } {
  const token = generateSecureShareToken()
  const now = Date.now()
  const expiresAt = expiresInHours ? now + expiresInHours * 3600 * 1000 : null

  // In production this would be origin + /share/[token]
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://milanote.local'
  const url = `${baseUrl}/share/${token}`

  const newLink: ShareLink = {
    id: `link_${now}_${Math.random().toString(36).substring(2, 7)}`,
    token,
    boardId: config.boardId,
    role,
    accessPolicy: 'public',
    createdAt: now,
    expiresAt,
    revoked: false,
    url,
  }

  return {
    success: true,
    config: {
      ...config,
      links: [...config.links, newLink],
      updatedAt: now,
    },
    link: newLink,
  }
}

/**
 * Revokes an existing share link
 */
export function revokeShareLinkInConfig(
  config: BoardShareConfig,
  linkIdOrToken: string
): { success: boolean; config: BoardShareConfig; error?: string } {
  const link = config.links.find((l) => l.id === linkIdOrToken || l.token === linkIdOrToken)
  if (!link) {
    return { success: false, config, error: 'Share link not found.' }
  }

  const updatedLinks = config.links.map((l) =>
    l.id === link.id ? { ...l, revoked: true } : l
  )

  return {
    success: true,
    config: {
      ...config,
      links: updatedLinks,
      updatedAt: Date.now(),
    },
  }
}
