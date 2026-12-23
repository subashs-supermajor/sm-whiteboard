/**
 * Board comments
 *
 * Comments are kept separate from canvas elements: they have authors,
 * per-author permissions and threaded replies, and they are never part of
 * a board's content (notes, links, columns...). They live in their own
 * slice of the canvas store and are saved in the same versioned
 * localStorage document as boards and elements (field `comments`).
 */

import type { BoardRole } from './sharing.ts'

export interface CommentAuthor {
  id: string
  name: string
  avatarUrl: string | null
}

export interface CommentReply {
  id: string
  commentId: string
  authorId: string
  authorName: string
  authorAvatar: string | null
  text: string
  createdAt: number
  updatedAt: number
  edited: boolean
}

export interface BoardComment {
  id: string
  boardId: string
  authorId: string
  authorName: string
  authorAvatar: string | null
  text: string
  /** World (canvas) coordinates of the card's top-left corner */
  x: number
  y: number
  /** Element the comment is pinned to; it follows that element when it moves */
  attachedElementId: string | null
  /** Position relative to the attached element's top-left corner */
  attachOffset: { x: number; y: number } | null
  createdAt: number
  updatedAt: number
  edited: boolean
  resolved: boolean
  /** Chronological */
  replies: CommentReply[]
}

export type CommentsMap = Record<string, BoardComment>

/** Where a new comment will be created, before it has any text */
export interface CommentDraft {
  boardId: string
  x: number
  y: number
  attachedElementId: string | null
  attachOffset: { x: number; y: number } | null
}

export interface CommentPermissionContext {
  role: BoardRole
  userId: string
}

export type AttachmentState = 'none' | 'attached' | 'missing'

export const COMMENT_MAX_LENGTH = 5000
export const COMMENT_CARD_WIDTH = 272
