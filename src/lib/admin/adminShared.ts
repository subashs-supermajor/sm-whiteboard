/**
 * Shared Admin Constants and Utilities (client and server safe)
 */

export const SUPER_ADMIN_EMAILS = [
  (process.env.SUPER_ADMIN_EMAIL || 'admin@supermajor.in').toLowerCase(),
  'sasi@supermajor.in',
  'admin@supermajor.in',
]

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false
  return SUPER_ADMIN_EMAILS.includes(email.toLowerCase().trim())
}
