/**
 * Mapping between board_comments / board_comment_replies rows and the app's
 * comment model. Pure: no Supabase or browser dependencies.
 */

import type { BoardComment, CommentReply } from '../../types/comments.ts'

export interface DbBoardComment {
  id: string
  board_id: string
  author_id: string
  author_name: string
  author_avatar: string | null
  body: string
  position_x: number
  position_y: number
  attached_element_id: string | null
  attach_offset_x: number | null
  attach_offset_y: number | null
  resolved: boolean
  edited: boolean
  created_at: string
  updated_at: string
}

export interface DbBoardCommentReply {
  id: string
  comment_id: string
  board_id: string
  author_id: string
  author_name: string
  author_avatar: string | null
  body: string
  edited: boolean
  created_at: string
  updated_at: string
}

const ms = (iso: string) => new Date(iso).getTime()

export function dbReplyToReply(row: DbBoardCommentReply): CommentReply {
  return {
    id: row.id,
    commentId: row.comment_id,
    authorId: row.author_id,
    authorName: row.author_name,
    authorAvatar: row.author_avatar,
    text: row.body,
    createdAt: ms(row.created_at),
    updatedAt: ms(row.updated_at),
    edited: row.edited,
  }
}

export function dbCommentToComment(row: DbBoardComment, replies: DbBoardCommentReply[] = []): BoardComment {
  const attached = row.attached_element_id && row.attach_offset_x !== null && row.attach_offset_y !== null
  return {
    id: row.id,
    boardId: row.board_id,
    authorId: row.author_id,
    authorName: row.author_name,
    authorAvatar: row.author_avatar,
    text: row.body,
    x: row.position_x,
    y: row.position_y,
    attachedElementId: attached ? row.attached_element_id : null,
    attachOffset: attached ? { x: row.attach_offset_x as number, y: row.attach_offset_y as number } : null,
    createdAt: ms(row.created_at),
    updatedAt: ms(row.updated_at),
    edited: row.edited,
    resolved: row.resolved,
    replies: replies
      .filter((r) => r.comment_id === row.id)
      .map(dbReplyToReply)
      .sort((a, b) => a.createdAt - b.createdAt),
  }
}

/**
 * The columns a client may send when creating a comment. Author, author
 * name/avatar, timestamps and the edited flag are set by the database.
 */
export function commentToInsertRow(c: BoardComment) {
  return {
    id: c.id,
    board_id: c.boardId,
    body: c.text,
    position_x: c.x,
    position_y: c.y,
    attached_element_id: c.attachOffset ? c.attachedElementId : null,
    attach_offset_x: c.attachOffset ? c.attachOffset.x : null,
    attach_offset_y: c.attachOffset ? c.attachOffset.y : null,
  }
}

export function replyToInsertRow(r: CommentReply, boardId: string) {
  return { id: r.id, comment_id: r.commentId, board_id: boardId, body: r.text }
}
