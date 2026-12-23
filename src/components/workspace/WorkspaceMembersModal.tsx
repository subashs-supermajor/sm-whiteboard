'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  X, Users, Shield, Eye, Pencil, Trash2, Loader2, Crown,
  Clock, Copy, Check, AlertCircle, UserPlus, ChevronDown,
} from 'lucide-react'
import { DismissButton } from '@/components/common/DismissButton'
import { PeopleSearchInput } from '@/components/common/PeopleSearchInput'

interface Member {
  id: string
  userId: string
  role: string
  displayName: string
  avatarUrl: string | null
  email: string
  isOwner: boolean
  isCurrentUser: boolean
  joinedAt: string
}

interface PendingInvite {
  id: string
  email: string
  role: string
  invitedAt: string
  expiresAt: string
}

interface Props {
  workspaceId: string
  workspaceName: string
  onClose: () => void
  onMembersChanged?: () => void
}

const ROLE_LABELS: Record<string, { label: string; desc: string; icon: React.ReactNode }> = {
  owner: { label: 'Owner', desc: 'Full control', icon: <Crown className="w-3.5 h-3.5" /> },
  admin: { label: 'Admin', desc: 'Can also manage people', icon: <Shield className="w-3.5 h-3.5" /> },
  member: { label: 'Can edit', desc: 'Can change boards', icon: <Pencil className="w-3.5 h-3.5" /> },
  viewer: { label: 'Can view', desc: 'Can only look', icon: <Eye className="w-3.5 h-3.5" /> },
}

function RoleTag({ role }: { role: string }) {
  const info = ROLE_LABELS[role] ?? { label: role, desc: '', icon: null }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-milanote-muted">
      {info.icon}
      {info.label}
    </span>
  )
}

function AvatarCircle({ name, avatarUrl, size = 32 }: { name: string; avatarUrl?: string | null; size?: number }) {
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={name}
        width={size}
        height={size}
        className="rounded-full object-cover shrink-0"
        style={{ width: size, height: size }}
      />
    )
  }
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
  const colors = ['bg-blue-100 text-blue-700', 'bg-purple-100 text-purple-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700']
  const color = colors[(name.charCodeAt(0) ?? 0) % colors.length]
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full text-xs font-bold shrink-0 ${color}`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initials || '?'}
    </span>
  )
}

export function WorkspaceMembersModal({ workspaceId, workspaceName, onClose, onMembersChanged }: Props) {
  const [members, setMembers] = useState<Member[]>([])
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([])
  const [myRole, setMyRole] = useState<string>('member')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Invite form
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'member' | 'viewer'>('member')
  const [inviting, setInviting] = useState(false)
  const [inviteResult, setInviteResult] = useState<{ status: string; message: string; inviteLink?: string } | null>(null)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  // Role change dropdowns
  const [changingRole, setChangingRole] = useState<string | null>(null)

  // Removing
  const [removing, setRemoving] = useState<string | null>(null)

  // Short confirmation after a change ("Vignesh can now view.")
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null)
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 3500)
    return () => clearTimeout(t)
  }, [notice])
  const errorOf = async (res: Response) =>
    ((await res.json().catch(() => ({}))) as { error?: string }).error ?? 'Something went wrong. Try again.'

  const modalRef = useRef<HTMLDivElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  const isManager = myRole === 'owner' || myRole === 'admin'

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, { cache: 'no-store' })
      if (!res.ok) {
        const d = (await res.json()) as { error?: string }
        setError(d.error ?? 'Could not load members.')
        return
      }
      const d = (await res.json()) as { members: Member[]; pendingInvites: PendingInvite[]; myRole: string }
      setMembers(d.members)
      setPendingInvites(d.pendingInvites ?? [])
      setMyRole(d.myRole)
    } catch {
      setError('Could not load members.')
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => { void fetchMembers() }, [fetchMembers])

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Click outside
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) onClose()
    }
    setTimeout(() => document.addEventListener('mousedown', onClick), 50)
    return () => document.removeEventListener('mousedown', onClick)
  }, [onClose])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setInviteError(null)
    setInviteResult(null)
    const email = inviteEmail.trim().toLowerCase()
    if (!email) return

    setInviting(true)
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role: inviteRole }),
      })
      const data = (await res.json()) as { status?: string; message?: string; error?: string; inviteLink?: string }
      if (!res.ok) {
        setInviteError(data.error ?? 'Could not send the invite.')
      } else {
        setInviteResult({ status: data.status ?? 'ok', message: data.message ?? 'Done', inviteLink: data.inviteLink })
        setInviteEmail('')
        void fetchMembers()
        onMembersChanged?.()
      }
    } catch {
      setInviteError('No connection. Try again.')
    } finally {
      setInviting(false)
    }
  }

  const nameOf = (memberId: string) => members.find((m) => m.id === memberId)?.displayName || 'They'

  const handleChangeRole = async (memberId: string, newRole: string) => {
    setChangingRole(memberId)
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      })
      if (!res.ok) setNotice({ text: await errorOf(res), ok: false })
      else {
        const what = newRole === 'viewer' ? 'can now view' : newRole === 'admin' ? 'is now an admin' : 'can now edit'
        setNotice({ text: `${nameOf(memberId)} ${what}.`, ok: true })
      }
      void fetchMembers()
      onMembersChanged?.()
    } catch {
      setNotice({ text: 'No connection. Try again.', ok: false })
    } finally {
      setChangingRole(null)
    }
  }

  const handleRemove = async (memberId: string) => {
    setRemoving(memberId)
    const who = nameOf(memberId)
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members/${memberId}`, { method: 'DELETE' })
      setNotice(res.ok ? { text: `${who} removed.`, ok: true } : { text: await errorOf(res), ok: false })
      void fetchMembers()
      onMembersChanged?.()
    } catch {
      setNotice({ text: 'No connection. Try again.', ok: false })
    } finally {
      setRemoving(null)
    }
  }

  const handleRevokeInvite = async (inviteId: string) => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members?inviteId=${inviteId}`, { method: 'DELETE' })
      setNotice(res.ok ? { text: 'Invite cancelled.', ok: true } : { text: await errorOf(res), ok: false })
    } catch {
      setNotice({ text: 'No connection. Try again.', ok: false })
    }
    void fetchMembers()
    onMembersChanged?.()
  }

  const copyLink = (link: string) => {
    navigator.clipboard.writeText(link).catch(() => {})
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
      <div
        ref={modalRef}
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-milanote-border flex flex-col min-h-[520px] max-h-[85vh] overflow-visible"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-milanote-border shrink-0">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-milanote-blue" />
            <h2 className="text-sm font-bold text-milanote-dark">Members — {workspaceName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Invite form — owner/admin only (stays on top so autocomplete dropdown floats over members list without scrolling) */}
        {isManager && (
          <div className="px-6 py-4 border-b border-milanote-border shrink-0 relative z-20">
            <p className="text-xs font-semibold text-milanote-dark mb-2">Invite someone</p>
            <form onSubmit={handleInvite} className="flex gap-2">
              <PeopleSearchInput
                inputRef={emailRef}
                value={inviteEmail}
                withIcon
                exclude={[...members.map((m) => m.email), ...pendingInvites.map((p) => p.email)]}
                onChange={(v) => { setInviteEmail(v); setInviteError(null); setInviteResult(null) }}
                onSubmit={() => emailRef.current?.form?.requestSubmit()}
                placeholder="Search people or enter an email"
                className="pr-3 py-2 text-xs bg-gray-50 border border-milanote-border rounded-lg outline-none focus:border-milanote-blue focus:ring-1 focus:ring-milanote-blue transition-all"
              />
              {/* Role selector */}
              <div className="relative">
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as 'member' | 'viewer')}
                  className="appearance-none pl-2.5 pr-6 py-2 text-xs bg-gray-50 border border-milanote-border rounded-lg outline-none focus:border-milanote-blue cursor-pointer"
                >
                  <option value="member">Can edit</option>
                  <option value="viewer">Can view</option>
                </select>
                <ChevronDown className="w-3 h-3 text-milanote-muted absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <button
                type="submit"
                disabled={inviting || !inviteEmail.trim()}
                className="px-3 py-2 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shrink-0"
              >
                {inviting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                <span>Invite</span>
              </button>
            </form>

            {inviteError && (
              <div className="mt-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span className="flex-1">{inviteError}</span>
                <DismissButton onClick={() => setInviteError(null)} className="text-red-500 hover:bg-red-100 hover:text-red-700" />
              </div>
            )}

            {inviteResult && (
              <div className="mt-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 space-y-2">
                <div className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span className="flex-1">{inviteResult.message}</span>
                  <DismissButton onClick={() => setInviteResult(null)} className="text-emerald-600 hover:bg-emerald-100 hover:text-emerald-800" />
                </div>
                {inviteResult.inviteLink && (
                  <div className="flex items-center gap-2 mt-1 bg-white rounded border border-emerald-200 px-2 py-1.5">
                    <span className="flex-1 text-[10px] text-milanote-muted truncate">{inviteResult.inviteLink}</span>
                    <button
                      type="button"
                      onClick={() => copyLink(inviteResult.inviteLink!)}
                      className="shrink-0 flex items-center gap-1 text-[10px] font-medium text-milanote-blue hover:text-blue-700 cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedLink ? 'Copied' : 'Copy link'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Scrollable Members list */}
        <div className="overflow-y-auto flex-1 relative z-10">
          <div className="px-6 py-4">
            {notice && (
              <div
                role="status"
                className={`mb-3 px-3 py-2 rounded-lg text-xs flex items-center gap-2 ${
                  notice.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                }`}
              >
                {notice.ok ? <Check className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                <span className="flex-1">{notice.text}</span>
              </div>
            )}
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-milanote-blue" />
              </div>
            ) : error ? (
              <div className="text-xs text-red-600 py-4 text-center">{error}</div>
            ) : (
              <>
                <p className="text-xs font-semibold text-milanote-muted uppercase tracking-wide mb-3">
                  {members.length} member{members.length !== 1 ? 's' : ''}
                </p>
                <ul className="space-y-1">
                  {members.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 py-2 rounded-xl px-2 hover:bg-gray-50 group">
                      <AvatarCircle name={m.displayName} avatarUrl={m.avatarUrl} size={32} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-milanote-dark truncate">
                          {m.displayName}
                          {m.isCurrentUser && <span className="ml-1 text-milanote-muted font-normal">(you)</span>}
                        </p>
                        <p className="text-[10px] text-milanote-muted truncate">{m.email}</p>
                      </div>

                      {/* Role */}
                      {isManager && !m.isOwner && !m.isCurrentUser ? (
                        <div className="relative">
                          <select
                            value={m.role}
                            disabled={changingRole === m.id || (m.role === 'admin' && myRole !== 'owner')}
                            onChange={(e) => handleChangeRole(m.id, e.target.value)}
                            className="appearance-none pl-2 pr-5 py-1 text-[10px] font-medium bg-gray-100 hover:bg-gray-200 rounded border-0 outline-none cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-default"
                          >
                            <option value="viewer">Can view</option>
                            <option value="member">Can edit</option>
                            {m.role === 'admin' && <option value="admin">Admin</option>}
                          </select>
                          <ChevronDown className="w-2.5 h-2.5 text-milanote-muted absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      ) : (
                        <RoleTag role={m.role} />
                      )}

                      {/* Remove button */}
                      {isManager && !m.isOwner && !m.isCurrentUser && (
                        <button
                          type="button"
                          disabled={removing === m.id}
                          onClick={() => handleRemove(m.id)}
                          title="Remove member"
                          className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-milanote-muted hover:text-red-600 hover:bg-red-50 cursor-pointer transition-all disabled:opacity-30"
                        >
                          {removing === m.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                        </button>
                      )}

                      {/* Leave (for current user non-owner) */}
                      {m.isCurrentUser && !m.isOwner && (
                        <button
                          type="button"
                          disabled={removing === m.id}
                          onClick={() => handleRemove(m.id)}
                          className="opacity-0 group-hover:opacity-100 px-2 py-1 rounded text-[10px] text-red-600 hover:bg-red-50 cursor-pointer transition-all disabled:opacity-30"
                        >
                          Leave
                        </button>
                      )}
                    </li>
                  ))}
                </ul>

                {/* Pending invites */}
                {isManager && pendingInvites.length > 0 && (
                  <>
                    <p className="text-xs font-semibold text-milanote-muted uppercase tracking-wide mt-5 mb-3">
                      {pendingInvites.length} pending invite{pendingInvites.length !== 1 ? 's' : ''}
                    </p>
                    <ul className="space-y-1">
                      {pendingInvites.map((inv) => (
                        <li key={inv.id} className="flex items-center gap-3 py-2 rounded-xl px-2 hover:bg-gray-50 group">
                          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4 text-milanote-muted" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-milanote-dark truncate">{inv.email}</p>
                            <p className="text-[10px] text-milanote-muted">
                              Invited · expires {new Date(inv.expiresAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                            </p>
                          </div>
                          <RoleTag role={inv.role} />
                          <button
                            type="button"
                            onClick={() => handleRevokeInvite(inv.id)}
                            title="Cancel invite"
                            className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-milanote-muted hover:text-red-600 hover:bg-red-50 cursor-pointer transition-all"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-milanote-border shrink-0">
          <p className="text-[10px] text-milanote-muted text-center">
            <strong>Can edit</strong>: change boards · <strong>Can view</strong>: only look
          </p>
        </div>
      </div>
    </div>
  )
}
