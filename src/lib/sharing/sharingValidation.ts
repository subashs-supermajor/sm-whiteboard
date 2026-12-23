import type { BoardRole, ShareAccessPolicy } from '../../types/sharing.ts'

const VALID_ROLES = new Set<BoardRole>(['owner', 'editor', 'viewer'])
const VALID_POLICIES = new Set<ShareAccessPolicy>(['restricted', 'domain', 'public'])
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Validates an email address format
 */
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false
  const trimmed = email.trim()
  if (trimmed.length > 254) return false
  return EMAIL_REGEX.test(trimmed)
}

/**
 * Validates a board role string
 */
export function validateRole(role: string): role is BoardRole {
  return VALID_ROLES.has(role as BoardRole)
}

/**
 * Validates an access policy
 */
export function validateSharePolicy(policy: string): policy is ShareAccessPolicy {
  return VALID_POLICIES.has(policy as ShareAccessPolicy)
}

/**
 * Validates that a share token conforms to cryptographically secure token format
 * (Hex or URL-safe Base64 alphanumeric, minimum 16 chars)
 */
export function validateShareToken(token: string): boolean {
  if (!token || typeof token !== 'string') return false
  const trimmed = token.trim()
  if (trimmed.length < 16 || trimmed.length > 128) return false
  return /^[A-Za-z0-9_-]+$/.test(trimmed)
}

/**
 * Validates that an expiration timestamp is in the future
 */
export function validateExpiration(expiresAt: number | null, now = Date.now()): boolean {
  if (expiresAt === null) return true
  if (typeof expiresAt !== 'number' || isNaN(expiresAt)) return false
  return expiresAt > now
}

/**
 * Strips potentially dangerous control characters from user/collaborator names
 */
export function sanitizeCollaboratorName(name: string): string {
  if (!name || typeof name !== 'string') return 'Collaborator'
  return name.trim().replace(/[<>\"'&]/g, '').slice(0, 80) || 'Collaborator'
}
