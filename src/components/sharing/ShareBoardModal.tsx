'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, BarChart3, Check, Trash2, ExternalLink } from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { loadShareSettings, saveShareSettings, parseInviteInput } from '@/lib/sharing/shareSettings'
import { shareEmbedCode, shareLinkUrl, type ShareState, type ShareStatePatch } from '@/lib/sharing/shareState'
import { DismissButton } from '@/components/common/DismissButton'
import { PeopleSearchInput } from '@/components/common/PeopleSearchInput'

/** Fired when "Preview the link" switches the app into read-only preview */
export const LINK_PREVIEW_EVENT = 'milanote:link-preview'

interface ShareBoardModalProps {
  isOpen: boolean
  onClose: () => void
  targetBoardId?: string
}

function Toggle({
  checked,
  onChange,
  disabled,
  label,
  size = 'md',
}: {
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  label: string
  size?: 'sm' | 'md'
}) {
  const dims = size === 'sm' ? 'h-4 w-7' : 'h-5 w-9'
  const knob = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'
  const shift = size === 'sm' ? 'translate-x-3.5' : 'translate-x-4'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex ${dims} shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed ${
        checked ? (disabled ? 'bg-[#43a047]/40' : 'bg-[#43a047]') : disabled ? 'bg-gray-200' : 'bg-gray-300'
      }`}
    >
      <span className={`inline-block ${knob} rounded-full bg-white shadow transition-transform ${checked ? shift : 'translate-x-0.5'}`} />
    </button>
  )
}

function CopyField({ value, disabled, placeholder }: { value: string; disabled: boolean; placeholder: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className={`flex rounded-md border ${disabled ? 'border-milanote-border/60 bg-gray-50' : 'border-milanote-border bg-white'}`}>
      <input
        readOnly
        value={disabled ? '' : value}
        placeholder={placeholder}
        aria-label="Share link"
        onFocus={(e) => e.currentTarget.select()}
        className="flex-1 min-w-0 px-3 py-2 text-[12.5px] text-milanote-dark placeholder:text-gray-300 bg-transparent outline-none truncate"
      />
      <button
        type="button"
        disabled={disabled || !value}
        onClick={() => {
          navigator.clipboard?.writeText(value).catch(() => {})
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
        className="px-4 text-[12.5px] font-medium border-l border-milanote-border text-milanote-dark disabled:text-gray-300 hover:bg-gray-50 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
      >
        {copied ? 'Copied!' : 'Copy link'}
      </button>
    </div>
  )
}

/** Mirrors the invited editors into this browser, where Search finds them */
function rememberInvites(boardId: string, state: ShareState) {
  const local = loadShareSettings(boardId)
  saveShareSettings({
    ...local,
    editors: state.invites.map((i) => ({ email: i.email, invitedAt: Date.parse(i.invitedAt) || Date.now() })),
  })
}

/** "Share" dialog: invite editors (left) and a read-only link for clients (right) */
export function ShareBoardModal({ isOpen, onClose, targetBoardId }: ShareBoardModalProps) {
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const boards = useCanvasStore((s) => s.boards)
  const setActiveRole = useCanvasStore((s) => s.setActiveRole)
  const setActiveBoard = useCanvasStore((s) => s.setActiveBoard)
  const cloudSyncStatus = useCanvasStore((s) => s.cloudSyncStatus)
  const boardId = targetBoardId || activeBoardId
  const board = boards[boardId]

  const [state, setState] = useState<ShareState | null>(null)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [inviteText, setInviteText] = useState('')
  const [inviteRole, setInviteRole] = useState<'editor' | 'viewer'>('editor')
  const [inviteMsg, setInviteMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [inviteNote, setInviteNote] = useState('')
  // The board link to send yourself (WhatsApp, Slack…), shown after inviting
  const [sentLink, setSentLink] = useState<string | null>(null)
  const [showLearnMore, setShowLearnMore] = useState(false)
  const [passwordDraft, setPasswordDraft] = useState('')
  // "Require a password" switched on, before a password is saved
  const [passwordEditing, setPasswordEditing] = useState(false)
  const [welcomeDraft, setWelcomeDraft] = useState('')
  const [embedCopied, setEmbedCopied] = useState(false)
  const inviteRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoadError('')
    setState(null)
    try {
      const res = await fetch(`/api/share/boards/${boardId}`)
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Sharing settings could not be loaded.')
      setState(data)
      setWelcomeDraft(data.readOnly.welcomeMessage)
      rememberInvites(boardId, data)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Sharing settings could not be loaded.')
    }
  }, [boardId])

  useEffect(() => {
    if (!isOpen || !boardId) return
    setInviteText('')
    setInviteMsg(null)
    setPasswordDraft('')
    setPasswordEditing(false)
    setActionError('')
    if (!isSupabaseConfigured()) {
      setLoadError('Sharing needs the cloud backend, which is not set up for this app.')
      return
    }
    void load()
  }, [isOpen, boardId, load])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  if (!isOpen || !board || typeof document === 'undefined') return null

  const update = async (patch: ShareStatePatch) => {
    setBusy(true)
    setActionError('')
    try {
      const res = await fetch(`/api/share/boards/${boardId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'That change was not saved.')
      setState(data)
      return true
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'That change was not saved.')
      return false
    } finally {
      setBusy(false)
    }
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const ro = state?.readOnly
  const roOff = !ro?.enabled
  const editUrl = shareLinkUrl(origin, state?.editorLink.token ?? null, 'edit')
  const viewUrl = shareLinkUrl(origin, ro?.token ?? null, 'view')
  const disabledAll = !state || busy

  const sendInvite = async () => {
    if (!state) return
    const { emails, invalid, duplicates } = parseInviteInput(inviteText, state.invites.map((e) => e.email))
    if (emails.length === 0) {
      setInviteMsg({
        tone: 'error',
        text: invalid.length
          ? `Not a valid email address: ${invalid.join(', ')}`
          : duplicates.length
          ? `Already invited: ${duplicates.join(', ')}`
          : 'Enter one or more email addresses.',
      })
      return
    }
    setBusy(true)
    setInviteMsg(null)
    try {
      const res = await fetch(`/api/share/boards/${boardId}/invites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails, message: inviteNote.trim() || undefined, role: inviteRole }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Invitations were not sent.')
      const results = (data.results ?? []) as { email: string; status: string; message?: string }[]
      const sent = results.filter((r) => r.status === 'sent').map((r) => r.email)
      const appOnly = results.filter((r) => r.status === 'notified').map((r) => r.email)
      const failed = results.filter((r) => r.status === 'recorded' || r.status === 'failed').map((r) => r.email)
      setInviteText('')
      setInviteNote('')
      setSentLink(typeof data.boardUrl === 'string' ? data.boardUrl : editUrl || null)
      setInviteMsg({
        tone: failed.length ? 'error' : 'ok',
        text: [
          sent.length ? `Invite sent to ${sent.join(', ')}.` : '',
          appOnly.length ? `${appOnly.join(', ')} got it in the app (email not sent).` : '',
          failed.length ? `Email not sent to ${failed.join(', ')}. Send them the link below.` : '',
          invalid.length ? `Skipped: ${invalid.join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' '),
      })
      await load()
    } catch (err) {
      setInviteMsg({ tone: 'error', text: err instanceof Error ? err.message : 'Invitations were not sent.' })
    } finally {
      setBusy(false)
    }
  }

  const changeInviteRole = async (email: string, role: 'editor' | 'viewer') => {
    setBusy(true)
    setInviteMsg(null)
    try {
      const res = await fetch(`/api/share/boards/${boardId}/invites`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not update role.')
      setState((prev) =>
        prev
          ? {
              ...prev,
              invites: prev.invites.map((i) => (i.email === email ? { ...i, role } : i)),
            }
          : prev
      )
      setInviteMsg({ tone: 'ok', text: `Updated ${email} to ${role === 'viewer' ? 'Viewer' : 'Editor'}.` })
    } catch (err) {
      setInviteMsg({ tone: 'error', text: err instanceof Error ? err.message : 'Could not update role.' })
    } finally {
      setBusy(false)
    }
  }

  const removeInvite = async (email: string) => {
    setBusy(true)
    try {
      const res = await fetch(`/api/share/boards/${boardId}/invites?email=${encodeURIComponent(email)}`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not remove the invitation.')
      await load()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not remove the invitation.')
    } finally {
      setBusy(false)
    }
  }

  const optionRow = (label: string, checked: boolean, onChange: (v: boolean) => void) => (
    <div className={`flex items-center justify-between py-1.5 text-[13px] ${roOff ? 'text-gray-400' : 'text-milanote-dark'}`}>
      <span>{label}</span>
      <Toggle size="sm" label={label} checked={checked} disabled={roOff || disabledAll} onChange={onChange} />
    </div>
  )

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/30 p-3"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Share ${board.title}`}
        className="ui-chrome relative w-full max-w-[800px] max-h-[95vh] overflow-y-auto bg-white rounded-xl shadow-2xl grid grid-cols-1 md:grid-cols-2"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 p-1.5 rounded-md text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {(loadError || actionError) && (
          <div role="alert" className="md:col-span-2 mx-6 mt-12 -mb-6 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800">
            {loadError || actionError}
            {loadError && cloudSyncStatus !== 'synced' && (
              <span> Sign in and wait until the board shows Synced, then try again.</span>
            )}
            {loadError && (
              <button type="button" onClick={() => void load()} className="ml-2 underline cursor-pointer">
                Retry
              </button>
            )}
            <DismissButton
              onClick={() => {
                setLoadError('')
                setActionError('')
              }}
              className="float-right ml-2 text-amber-600 hover:bg-amber-100 hover:text-amber-900"
            />
          </div>
        )}

        {/* ---------------- Add editors ---------------- */}
        <section className="bg-[#f6f7f8] md:rounded-l-xl px-8 pt-8 pb-5 flex flex-col min-h-[540px]">
          <h2 className="text-[22px] font-semibold text-milanote-dark">Add editors</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-milanote-muted">
            Anyone you invite can edit this board with a free account.{' '}
            <button type="button" onClick={() => setShowLearnMore((v) => !v)} className="underline hover:text-milanote-dark cursor-pointer">
              Learn more
            </button>
          </p>
          {showLearnMore && (
            <p className="mt-2 text-[12px] leading-relaxed text-milanote-muted bg-white rounded-md border border-milanote-border p-2.5">
              Invited people get an email with a link to this board. They sign in (or create a free account) and can then add,
              move and delete cards on this board and the boards inside it. Only you can change who has access. Turning the editor
              link off and on again makes a new link and the old one stops working.
            </p>
          )}

          <label htmlFor="invite-emails" className="mt-6 text-[14px] font-semibold text-milanote-dark">
            Invite editors via email
          </label>
          <div className="mt-2 flex">
            <PeopleSearchInput
              id="invite-emails"
              inputRef={inviteRef}
              value={inviteText}
              disabled={!state}
              multiple
              exclude={state?.invites.map((i) => i.email) ?? []}
              onChange={(v) => {
                setInviteText(v)
                setInviteMsg(null)
              }}
              onSubmit={() => void sendInvite()}
              placeholder="Search people or enter email addresses"
              className="min-w-0 px-3 py-2 text-[13px] rounded-l-md border border-r-0 border-milanote-border bg-white outline-none focus:border-[#f4511e] disabled:bg-gray-50"
            />
            <select
              aria-label="Invite role"
              disabled={disabledAll}
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as 'editor' | 'viewer')}
              className="px-2 py-2 text-[13px] font-medium text-milanote-dark bg-white border border-r-0 border-milanote-border outline-none focus:border-[#f4511e] cursor-pointer shrink-0 disabled:bg-gray-50"
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <button
              type="button"
              onClick={() => void sendInvite()}
              disabled={disabledAll}
              className="px-4 rounded-r-md bg-[#f4511e] hover:bg-[#e2440f] text-white text-[13px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {busy && inviteText ? 'Sending…' : 'Send invite'}
            </button>
          </div>
          <textarea
            value={inviteNote}
            onChange={(e) => setInviteNote(e.target.value.slice(0, 500))}
            disabled={!state}
            rows={2}
            placeholder="Add a message (optional)"
            aria-label="Message for the people you invite"
            className="mt-2 w-full resize-none px-3 py-2 text-[13px] rounded-md border border-milanote-border bg-white outline-none focus:border-[#f4511e] disabled:bg-gray-50"
          />
          {inviteMsg && (
            <p role="status" className={`mt-1.5 text-[12px] ${inviteMsg.tone === 'error' ? 'text-red-600' : 'text-green-700'}`}>
              {inviteMsg.text}
            </p>
          )}
          {(sentLink || (state && state.invites.length > 0)) && (
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[12px] text-milanote-muted">Board link: you can also send it yourself</p>
                <Toggle
                  label="Enable board link"
                  checked={!!state?.editorLink.enabled}
                  disabled={disabledAll}
                  onChange={(v) => {
                    if (!v) setSentLink('')
                    void update({ editorLinkEnabled: v })
                  }}
                  size="sm"
                />
              </div>
              <CopyField
                value={state?.editorLink.enabled ? (sentLink || editUrl) : ''}
                disabled={!state?.editorLink.enabled}
                placeholder="Link is turned off"
              />
            </div>
          )}

          {state && state.invites.length > 0 && (
            <ul className="mt-3 space-y-1 max-h-64 overflow-y-auto" aria-label="Invited editors">
              {state.invites.map((ed) => (
                <li key={ed.email} className="flex items-center gap-2 text-[12.5px] text-milanote-dark bg-white rounded-md border border-milanote-border px-2.5 py-1.5">
                  <span className="w-5 h-5 rounded-full bg-milanote-blue/15 text-milanote-blue text-[10px] font-semibold flex items-center justify-center">
                    {ed.email[0].toUpperCase()}
                  </span>
                  <span className="truncate flex-1">{ed.email}</span>
                  <span className="text-[11px] text-milanote-muted shrink-0">{ed.accepted ? 'joined' : 'pending'}</span>
                  <select
                    aria-label={`Role for ${ed.email}`}
                    disabled={busy}
                    value={ed.role ?? 'editor'}
                    onChange={(e) => void changeInviteRole(ed.email, e.target.value as 'editor' | 'viewer')}
                    className="rounded border border-milanote-border bg-gray-50 px-1.5 py-0.5 text-[11px] font-medium text-milanote-dark outline-none focus:border-milanote-blue cursor-pointer"
                  >
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`Remove ${ed.email}`}
                    disabled={busy}
                    onClick={() => void removeInvite(ed.email)}
                    className="p-1 rounded text-milanote-muted hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto pt-8 flex items-center gap-2.5 text-[13px] text-milanote-dark">
            <Toggle
              label="Notify me when someone edits this board"
              checked={!!state?.notifyOnEdit}
              disabled={disabledAll}
              onChange={(v) => void update({ notifyOnEdit: v })}
              size="sm"
            />
            <span>Notify me when someone edits this board</span>
          </div>
        </section>

        {/* ---------------- Read-only link ---------------- */}
        <section className="px-8 pt-8 pb-5 flex flex-col min-h-[540px] border-t md:border-t-0 md:border-l border-milanote-border">
          <h2 className="text-[22px] font-semibold text-milanote-dark pr-8">Share a read-only link</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-milanote-muted">
            Perfect for sharing with clients. No signup required to view.{' '}
            {viewUrl ? (
              <a href={viewUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-milanote-dark inline-flex items-center gap-0.5">
                Preview the link <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose()
                  if (activeBoardId !== boardId) setActiveBoard(boardId)
                  setActiveRole('viewer')
                  // The header shows an "Exit preview" bar while this is on
                  window.dispatchEvent(new CustomEvent(LINK_PREVIEW_EVENT))
                }}
                className="underline hover:text-milanote-dark cursor-pointer"
              >
                Preview the link
              </button>
            )}
          </p>

          <div className="mt-6" />

          {optionRow('Allow comments, reactions & drawing', !!ro?.allowComments, (v) => void update({ allowComments: v }))}
          {optionRow('Show download links on files', !!ro?.showDownloadLinks, (v) => void update({ showDownloadLinks: v }))}
          {optionRow('Set a welcome message', !!ro?.welcomeEnabled, (v) => void update({ welcomeEnabled: v }))}
          {ro?.welcomeEnabled && !roOff && (
            <div className="mb-1">
              <textarea
                value={welcomeDraft}
                onChange={(e) => setWelcomeDraft(e.target.value.slice(0, 500))}
                onBlur={() => welcomeDraft !== ro.welcomeMessage && void update({ welcomeMessage: welcomeDraft })}
                placeholder="Hi! Here is the latest version of the board…"
                aria-label="Welcome message"
                rows={2}
                className="w-full resize-none rounded-md border border-milanote-border px-2.5 py-1.5 text-[12.5px] outline-none focus:border-milanote-blue"
              />
              <p className="text-[10.5px] text-milanote-muted">Shown to visitors when they open the link. Saved when you click outside the box.</p>
            </div>
          )}
          {optionRow('Require a password', !!ro?.passwordSet || passwordEditing, (v) => {
            setPasswordEditing(v)
            setPasswordDraft('')
            if (!v && ro?.passwordSet) void update({ password: null })
          })}
          {(ro?.passwordSet || passwordEditing) && !roOff && (
            <div className="mb-1 flex gap-1.5 items-center">
              <input
                type="password"
                value={passwordDraft}
                onChange={(e) => setPasswordDraft(e.target.value)}
                placeholder={ro?.passwordSet ? 'Password set: type to change' : 'Choose a password'}
                aria-label="Link password"
                autoComplete="new-password"
                className="flex-1 min-w-0 rounded-md border border-milanote-border px-2.5 py-1.5 text-[12.5px] outline-none focus:border-milanote-blue"
              />
              <button
                type="button"
                disabled={passwordDraft.length < 4 || busy}
                onClick={async () => {
                  if (await update({ password: passwordDraft })) {
                    setPasswordDraft('')
                    setPasswordEditing(false)
                  }
                }}
                className="px-2.5 py-1.5 rounded-md bg-milanote-dark text-white text-[12px] font-medium disabled:opacity-40 cursor-pointer"
              >
                Save
              </button>
              {ro?.passwordSet && <Check className="w-4 h-4 text-green-600" aria-label="Password saved" />}
            </div>
          )}
          {optionRow('Generate HTML embed code', !!ro?.embedEnabled, (v) => void update({ embedEnabled: v }))}
          {ro?.embedEnabled && !roOff && viewUrl && (
            <div className="mb-1">
              <textarea
                readOnly
                value={shareEmbedCode(viewUrl, board.title)}
                aria-label="Embed code"
                rows={2}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full resize-none rounded-md border border-milanote-border bg-gray-50 px-2.5 py-1.5 font-mono text-[11px] outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(shareEmbedCode(viewUrl, board.title)).catch(() => {})
                  setEmbedCopied(true)
                  setTimeout(() => setEmbedCopied(false), 1500)
                }}
                className="text-[12px] text-milanote-blue hover:underline cursor-pointer"
              >
                {embedCopied ? 'Copied!' : 'Copy embed code'}
              </button>
            </div>
          )}

          <div className="mt-auto pt-6 flex flex-col gap-1.5 text-[12.5px] text-milanote-muted">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>
                {ro?.views ?? 0} {ro?.views === 1 ? 'has' : 'have'} viewed this link
              </span>
            </div>
            {ro?.viewers && ro.viewers.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11.5px] font-medium text-milanote-muted">Viewed by:</span>
                {ro.viewers.map((v, i) => (
                  <span
                    key={i}
                    title={v.viewedAt ? `Viewed on ${new Date(v.viewedAt).toLocaleString()}` : undefined}
                    className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-milanote-dark border border-gray-200"
                  >
                    {v.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>,
    document.body
  )
}
