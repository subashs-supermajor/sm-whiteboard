/**
 * Cloud comment repository (board_comments, board_comment_replies).
 *
 * Used by commentSync, which keeps the open board's comments in step with
 * the cloud (so share-link visitors and teammates see them). Every call goes
 * through the anon key + the user's session, so RLS and the guard
 * triggers in 20261122000000_board_comments.sql decide what is allowed.
 * The service-role key is never used here.
 */

import { createClient } from '../supabase/client.ts'
import type { BoardComment, CommentReply } from '../../types/comments.ts'
import {
  commentToInsertRow,
  dbCommentToComment,
  replyToInsertRow,
  type DbBoardComment,
  type DbBoardCommentReply,
} from './commentMapping.ts'

type Result<T = undefined> = { success: true; data: T } | { success: false; error: string }

const NOT_CONFIGURED = { success: false as const, error: 'Supabase client is not configured.' }

/** RLS turns unauthorised updates/deletes into "0 rows"; report them as refusals */
const refused = (what: string) => ({ success: false as const, error: `${what} was not changed: not found or not permitted.` })

export async function listBoardComments(boardId: string): Promise<Result<BoardComment[]>> {
  const supabase = createClient()
  if (!supabase) return NOT_CONFIGURED
  const [comments, replies] = await Promise.all([
    supabase.from('board_comments').select('*').eq('board_id', boardId).order('created_at'),
    supabase.from('board_comment_replies').select('*').eq('board_id', boardId).order('created_at'),
  ])
  if (comments.error) return { success: false, error: comments.error.message }
  if (replies.error) return { success: false, error: replies.error.message }
  const replyRows = (replies.data || []) as DbBoardCommentReply[]
  return {
    success: true,
    data: ((comments.data || []) as DbBoardComment[]).map((row) => dbCommentToComment(row, replyRows)),
  }
}

export async function createCloudComment(comment: BoardComment): Promise<Result<BoardComment>> {
  const supabase = createClient()
  if (!supabase) return NOT_CONFIGURED
  const { data, error } = await supabase.from('board_comments').insert(commentToInsertRow(comment)).select('*').single()
  if (error || !data) return { success: false, error: error?.message || 'Failed to create comment.' }
  return { success: true, data: dbCommentToComment(data as DbBoardComment) }
}

export async function updateCloudCommentText(id: string, text: string): Promise<Result> {
  const supabase = createClient()
  if (!supabase) return NOT_CONFIGURED
  const { data, error } = await supabase.from('board_comments').update({ body: text }).eq('id', id).select('id')
  if (error) return { success: false, error: error.message }
  return data && data.length > 0 ? { success: true, data: undefined } : refused('Comment')
}

export async function moveCloudComment(comment: BoardComment): Promise<Result> {
  const supabase = createClient()
  if (!supabase) return NOT_CONFIGURED
  const row = commentToInsertRow(comment)
  const { data, error } = await supabase
    .from('board_comments')
    .update({
      position_x: row.position_x,
      position_y: row.position_y,
      attached_element_id: row.attached_element_id,
      attach_offset_x: row.attach_offset_x,
      attach_offset_y: row.attach_offset_y,
    })
    .eq('id', comment.id)
    .select('id')
  if (error) return { success: false, error: error.message }
  return data && data.length > 0 ? { success: true, data: undefined } : refused('Comment')
}

export async function deleteCloudComment(id: string): Promise<Result> {
  const supabase = createClient()
  if (!supabase) return NOT_CONFIGURED
  const { data, error } = await supabase.from('board_comments').delete().eq('id', id).select('id')
  if (error) return { success: false, error: error.message }
  return data && data.length > 0 ? { success: true, data: undefined } : refused('Comment')
}

export async function createCloudReply(reply: CommentReply, boardId: string): Promise<Result> {
  const supabase = createClient()
  if (!supabase) return NOT_CONFIGURED
  const { error } = await supabase.from('board_comment_replies').insert(replyToInsertRow(reply, boardId))
  return error ? { success: false, error: error.message } : { success: true, data: undefined }
}

export async function updateCloudReplyText(id: string, text: string): Promise<Result> {
  const supabase = createClient()
  if (!supabase) return NOT_CONFIGURED
  const { data, error } = await supabase.from('board_comment_replies').update({ body: text }).eq('id', id).select('id')
  if (error) return { success: false, error: error.message }
  return data && data.length > 0 ? { success: true, data: undefined } : refused('Reply')
}

export async function deleteCloudReply(id: string): Promise<Result> {
  const supabase = createClient()
  if (!supabase) return NOT_CONFIGURED
  const { data, error } = await supabase.from('board_comment_replies').delete().eq('id', id).select('id')
  if (error) return { success: false, error: error.message }
  return data && data.length > 0 ? { success: true, data: undefined } : refused('Reply')
}

export async function updateCloudCommentResolved(id: string, resolved: boolean): Promise<Result> {
  const supabase = createClient()
  if (!supabase) return NOT_CONFIGURED
  const { data, error } = await supabase.from('board_comments').update({ resolved }).eq('id', id).select('id')
  if (error) return { success: false, error: error.message }
  return data && data.length > 0 ? { success: true, data: undefined } : refused('Comment')
}
