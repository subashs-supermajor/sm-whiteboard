/**
 * Mapping between board_shares rows and the app's sharing model.
 * Pure: no Supabase or browser dependencies.
 */

import type { BoardCollaborator, CollaboratorStatus, ShareLink } from '../../types/sharing.ts'
import type { DbBoardShare } from '../cloud/cloudTypes.ts'
import { validateEmail } from './sharingValidation.ts'

const toMillis = (iso: string | null | undefined): number | undefined =>
  iso ? new Date(iso).getTime() : undefined

export function shareStatus(row: DbBoardShare, now = Date.now()): CollaboratorStatus {
  if (row.revoked_at) return 'revoked'
  if (row.expires_at && new Date(row.expires_at).getTime() <= now) return 'expired'
  return row.accepted_at ? 'accepted' : 'pending'
}

/** Legacy 'owner' share rows only ever grant editor access in the database. */
export function shareRole(row: DbBoardShare): 'editor' | 'viewer' {
  return row.role === 'viewer' ? 'viewer' : 'editor'
}

export function dbShareToCollaborator(
  row: DbBoardShare,
  profile?: { display_name?: string | null; email?: string | null } | null,
  now = Date.now()
): BoardCollaborator {
  const email = row.invited_email ?? profile?.email ?? ''
  return {
    // Email-only invitations have no user yet; keep a stable, distinct key
    userId: row.user_id ?? `invite:${row.id}`,
    name: profile?.display_name || (email ? email.split('@')[0] : 'Collaborator'),
    email,
    role: shareRole(row),
    status: shareStatus(row, now),
    invitedAt: toMillis(row.created_at) ?? now,
    acceptedAt: toMillis(row.accepted_at),
  }
}

/**
 * A cloud link never carries its token: the database keeps only the hash,
 * and the raw token is shown once, when the link is created.
 */
export function dbShareToShareLink(row: DbBoardShare, now = Date.now()): ShareLink {
  return {
    id: row.id,
    token: null,
    url: null,
    boardId: row.board_id,
    role: shareRole(row),
    accessPolicy: 'public',
    createdAt: toMillis(row.created_at) ?? now,
    expiresAt: toMillis(row.expires_at) ?? null,
    revoked: shareStatus(row, now) === 'revoked' || shareStatus(row, now) === 'expired',
  }
}

export interface InviteInput {
  boardId: string
  userId?: string | null
  email?: string | null
  role: string
  expiresAt?: number | null
}

export type InviteRow = {
  board_id: string
  user_id: string | null
  invited_email: string | null
  role: 'editor' | 'viewer'
  access_type: 'invite'
  expires_at: string | null
}

/** Validates an invitation and builds the row the client may insert. */
export function buildInviteRow(
  input: InviteInput,
  now = Date.now()
): { ok: true; row: InviteRow } | { ok: false; error: string } {
  if (input.role !== 'editor' && input.role !== 'viewer') {
    return { ok: false, error: 'Invitations can grant editor or viewer access only.' }
  }
  const email = input.email ? input.email.trim().toLowerCase() : null
  if (!input.userId && !email) {
    return { ok: false, error: 'An invitation needs a user or an email address.' }
  }
  if (email && !validateEmail(email)) {
    return { ok: false, error: 'Please enter a valid email address.' }
  }
  if (input.expiresAt != null && input.expiresAt <= now) {
    return { ok: false, error: 'Expiry must be in the future.' }
  }
  return {
    ok: true,
    row: {
      board_id: input.boardId,
      user_id: input.userId ?? null,
      invited_email: email,
      role: input.role,
      access_type: 'invite',
      expires_at: input.expiresAt != null ? new Date(input.expiresAt).toISOString() : null,
    },
  }
}
