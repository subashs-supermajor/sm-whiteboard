'use client'

import React, { useEffect, useState } from 'react'
import { Eye, Pencil, Share2 } from 'lucide-react'
import type { SharedBoardsList } from '@/lib/sharing/shareState'
import { readRecentShared } from './VisitorWorkspaceBar'

interface Item {
  key: string
  title: string
  ownerName: string
  url: string
  role: 'viewer' | 'editor'
  openedAt: number | null
}

function ago(ms: number) {
  const min = Math.round((Date.now() - ms) / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.round(min / 60)
  if (hr < 24) return `${hr}h ago`
  return `${Math.round(hr / 24)}d ago`
}

/** Boards other people shared with this person: invitations, and links they opened */
export function SharedWithMeSection({ userId }: { userId: string | null | undefined }) {
  const [items, setItems] = useState<Item[]>([])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    const recent = readRecentShared(userId)
    const merge = (invited: SharedBoardsList['sharedWithMe']) => {
      const byBoard = new Map<string, Item>()
      for (const r of recent) {
        byBoard.set(r.boardId, { key: r.boardId, title: r.title, ownerName: r.ownerName, url: r.url, role: r.role, openedAt: r.openedAt })
      }
      for (const b of invited) {
        if (!b.url) continue
        const known = byBoard.get(b.boardId)
        byBoard.set(b.boardId, {
          key: b.boardId,
          title: b.title,
          ownerName: b.ownerName,
          url: b.url,
          role: b.url.startsWith('/share/e/') ? 'editor' : 'viewer',
          openedAt: known?.openedAt ?? null,
        })
      }
      return [...byBoard.values()].sort((a, b) => (b.openedAt ?? 0) - (a.openedAt ?? 0) || a.title.localeCompare(b.title))
    }
    setItems(merge([]))
    fetch('/api/share/mine', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: SharedBoardsList | null) => {
        if (!cancelled) setItems(merge(d?.sharedWithMe ?? []))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [userId])

  if (items.length === 0) return null

  return (
    <section id="shared" aria-labelledby="ws-section-shared" className="mt-10">
      <div className="flex items-baseline gap-2 mb-3">
        <h2 id="ws-section-shared" className="text-[13px] font-semibold text-gray-900">
          Shared with me
        </h2>
        <span className="text-[13px] text-gray-400">{items.length}</span>
        <span className="hidden md:inline text-xs text-gray-400 ml-1">· Boards other people shared with you</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((it) => (
          <a
            key={it.key}
            href={it.url}
            className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:border-gray-300 hover:shadow-[0_6px_20px_-6px_rgba(15,23,42,0.15)] transition-all"
          >
            <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-500 flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-semibold text-gray-900 truncate">{it.title}</div>
              <div className="text-[12px] text-gray-500 truncate">
                Shared by {it.ownerName}
                {it.openedAt ? ` · opened ${ago(it.openedAt)}` : ''}
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium shrink-0 ${
                it.role === 'editor' ? 'text-emerald-700 bg-emerald-50' : 'text-sky-700 bg-sky-50'
              }`}
            >
              {it.role === 'editor' ? <Pencil className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              {it.role === 'editor' ? 'Can edit' : 'Can view'}
            </span>
          </a>
        ))}
      </div>
    </section>
  )
}
