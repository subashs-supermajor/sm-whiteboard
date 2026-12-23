'use client'

import React, { useState } from 'react'
import { Check, Loader2, X, ArrowRight, UserPlus, UserCheck, UserX } from 'lucide-react'
import type { AppNotification } from './NotificationsList'

interface Props {
  n: AppNotification
  /** 'header' in the board editor, 'hub' on the Workspaces page */
  variant: 'header' | 'hub'
  markRead: (id: string) => Promise<void> | void
  refresh: () => Promise<void> | void
  close: () => void
}

/** Short wording, also for notifications saved before the texts were shortened */
function shortText(n: AppNotification): { title: string; body: string } {
  const title = n.title
    .replace(/[“”"]/g, '')
    .replace(/ accepted your invite to /, ' joined ')
    .replace(/ in ([^()]+)$/, ' ($1)')
  let body = n.body ?? ''
  const role = body.match(/(can edit|can view|admin)/i)?.[1]
  if (n.kind === 'workspace_invite' || n.kind === 'workspace_invite_accepted') body = role ? role.charAt(0).toUpperCase() + role.slice(1) : ''
  if (n.kind === 'workspace_invite_declined' || /shared read-only link|through your editor link/.test(body)) body = ''
  return { title, body }
}

function ago(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'Just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.round(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.round(hr / 24)
  if (day < 7) return `${day}d ago`
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

/** Opens a board shared with this person (invitation) in the given tab */
async function openSharedBoard(boardId: string, tab: Window | null) {
  try {
    const res = await fetch('/api/share/mine', { cache: 'no-store' })
    const data = (await res.json()) as { sharedWithMe?: { boardId: string; url: string | null }[] }
    const url = data.sharedWithMe?.find((b) => b.boardId === boardId)?.url
    if (url) {
      if (tab) tab.location.href = url
      else window.location.href = url
      return
    }
  } catch {
    // fall through
  }
  tab?.close()
  window.alert('This board is no longer shared with you.')
}

/** Sent when an invite is accepted, so the Workspaces page reloads its list */
export const WORKSPACES_CHANGED_EVENT = 'workspaces_changed'

/**
 * One row in the notification list. A workspace invite has Accept / Decline
 * buttons; other notifications open their board when clicked.
 */
export function NotificationItem({ n, variant, markRead, refresh, close }: Props) {
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null)
  const [result, setResult] = useState<{ joinedWorkspaceId?: string; declined?: boolean } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const isInvite = n.kind === 'workspace_invite' && !!n.invite_id
  const canAnswer = isInvite && !n.read_at && !result

  const respond = async (action: 'accept' | 'decline') => {
    setBusy(action)
    setError(null)
    try {
      const res = await fetch('/api/workspace-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteId: n.invite_id, action }),
      })
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; workspaceId?: string; declined?: boolean }
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Could not answer. Try again.')
        // An invite that is no longer open needs no answer
        if (res.status === 409 || res.status === 410 || res.status === 404) void markRead(n.id)
        return
      }
      setResult(data.declined ? { declined: true } : { joinedWorkspaceId: data.workspaceId })
      if (!data.declined) window.dispatchEvent(new Event(WORKSPACES_CHANGED_EVENT))
      void refresh()
    } catch {
      setError('No connection. Try again.')
    } finally {
      setBusy(null)
    }
  }

  const openWorkspace = (workspaceId: string) => {
    try {
      localStorage.setItem('milanote_active_workspace', workspaceId)
    } catch {
      // storage unavailable: the default workspace opens
    }
    close()
    window.location.href = '/'
  }

  const unreadStyle =
    variant === 'hub' ? 'bg-orange-50/40 border border-orange-100/60' : 'bg-blue-50/50'
  const rowStyle =
    variant === 'hub'
      ? `w-full text-left px-2.5 py-2 rounded-lg transition-colors ${n.read_at && !result ? 'opacity-70' : unreadStyle}`
      : `w-full text-left px-2 py-1.5 rounded-md ${n.read_at && !result ? '' : unreadStyle}`

  const Icon =
    n.kind === 'workspace_invite' || n.kind === 'board_invite' ? UserPlus : n.kind === 'workspace_invite_accepted' ? UserCheck : n.kind === 'workspace_invite_declined' ? UserX : null

  const text = shortText(n)
  const content = (
    <>
      <div className="flex items-start gap-1.5">
        {Icon && (
          <Icon
            className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
              n.kind === 'workspace_invite_declined' ? 'text-gray-400' : n.kind === 'workspace_invite_accepted' ? 'text-emerald-600' : 'text-milanote-blue'
            }`}
          />
        )}
        <div className="min-w-0 flex-1">
          <div className={`font-semibold text-milanote-dark leading-snug ${variant === 'hub' ? 'text-[12px]' : ''}`}>{text.title}</div>
          <div className="flex items-baseline gap-1.5 mt-0.5 text-[11px] min-w-0">
            {text.body && <span className="text-gray-500 truncate">{text.body}</span>}
            {text.body && <span className="text-gray-300">·</span>}
            <span className="text-gray-400 shrink-0" title={new Date(n.created_at).toLocaleString()}>
              {ago(n.created_at)}
            </span>
          </div>
        </div>
      </div>
    </>
  )

  if (!isInvite) {
    return (
      <button
        type="button"
        onClick={() => {
          if (!n.read_at) void markRead(n.id)
          close()
          if (!n.board_id) return
          if (n.kind === 'board_invite') {
            // Someone else's board: it opens through its share link
            const tab = window.open('about:blank', '_blank')
            void openSharedBoard(n.board_id, tab)
            return
          }
          // The board the notification is about opens in a new tab
          window.open(`/?board=${encodeURIComponent(n.board_id)}`, '_blank', 'noopener')
        }}
        title={n.board_id ? 'Open this board in a new tab' : undefined}
        className={`${rowStyle} hover:bg-gray-50 cursor-pointer`}
      >
        {content}
      </button>
    )
  }

  return (
    <div className={rowStyle}>
      {content}

      {canAnswer && (
        <div className="flex items-center gap-1.5 mt-2 pl-5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void respond('accept')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-milanote-blue hover:bg-blue-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
          >
            {busy === 'accept' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
            Accept
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void respond('decline')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 text-[11px] font-semibold cursor-pointer disabled:opacity-60"
          >
            {busy === 'decline' ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
            Decline
          </button>
        </div>
      )}

      {result?.joinedWorkspaceId && (
        <div className="flex items-center gap-2 mt-2 pl-5 text-[11px] text-emerald-700">
          <span className="inline-flex items-center gap-1 font-semibold">
            <Check className="w-3 h-3" /> Joined
          </span>
          <button
            type="button"
            onClick={() => openWorkspace(result.joinedWorkspaceId!)}
            className="inline-flex items-center gap-1 text-milanote-blue hover:underline font-semibold cursor-pointer"
          >
            Open workspace <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {result?.declined && <div className="mt-2 pl-5 text-[11px] text-gray-500">Invite declined.</div>}

      {error && <div className="mt-2 pl-5 text-[11px] text-red-600">{error}</div>}
    </div>
  )
}
