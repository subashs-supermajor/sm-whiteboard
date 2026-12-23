'use client'

import React from 'react'
import { useCanvasStore } from '@/store/canvasStore'
import { useWorkspaceMember } from '@/lib/workspaceMembers'
import { userBadgeBackground } from '@/lib/userColor'

function initials(name: string) {
  const parts = name.replace(/\s+-\s+.*$/, '').trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

/** A person's current name, live for workspace members (yours from your profile) */
export function usePersonName(userId: string | undefined, fallback: string) {
  const me = useCanvasStore((s) => s.currentUser)
  const member = useWorkspaceMember(userId)
  if (userId && userId === me.id) return me.name || fallback
  return member?.name || fallback
}

/** Photo or coloured initials, as everywhere else in the app; follows profile changes */
export function PersonBadge({
  userId,
  name,
  className = 'w-9 h-9 rounded-[9px] text-[13px]',
}: {
  userId?: string
  name: string
  className?: string
}) {
  const me = useCanvasStore((s) => s.currentUser)
  const member = useWorkspaceMember(userId)
  const isMe = !!userId && userId === me.id
  const photo = isMe ? me.avatarUrl : member?.avatarUrl
  const label = usePersonName(userId, name)
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt={label} title={label} className={`${className} object-cover shrink-0`} />
  }
  return (
    <div
      title={label}
      style={{ background: userBadgeBackground(userId || label) }}
      className={`${className} flex items-center justify-center shrink-0 text-white font-semibold`}
    >
      {initials(label)}
    </div>
  )
}
