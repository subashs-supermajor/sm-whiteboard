'use client'

import React from 'react'
import { useCanvasStore } from '@/store/canvasStore'
import { useProfileBadge } from '@/lib/profileBadges'
import { userBadgeBackground } from '@/lib/userColor'

export function initialsOf(name: string): string {
  const parts = (name || '?').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0][0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? '' : ''
  return (first + last).toUpperCase()
}

/** Absolute and short relative-friendly timestamp for comment headers */
export function formatCommentTime(ms: number, now = Date.now()): { short: string; full: string } {
  const d = new Date(ms)
  const full = d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  const diff = now - ms
  let short: string
  if (diff < 60_000) short = 'Just now'
  else if (diff < 3_600_000) short = `${Math.floor(diff / 60_000)}m ago`
  else if (diff < 86_400_000 && new Date(now).toDateString() === d.toDateString()) {
    short = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  } else {
    short = d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  }
  return { short, full }
}

interface CommentAvatarProps {
  name: string
  seed: string
  avatarUrl?: string | null
  size?: number
}

export function CommentAvatar({ name, seed, avatarUrl, size = 24 }: CommentAvatarProps) {
  // Comments show each person's current profile photo and name
  const me = useCanvasStore((st) => st.currentUser)
  const isMe = !!seed && seed === me.id
  // Other people: their current profile photo and name, when you can see them
  const live = useProfileBadge(seed, isMe)
  const photo = (isMe ? me.avatarUrl : live?.avatarUrl) || avatarUrl
  const label = (isMe ? me.name : live?.name) || name
  const style = { width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.42)) }
  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt={label}
        title={label}
        style={style}
        className="rounded-full object-cover shrink-0 ring-2 ring-white shadow-xs"
        referrerPolicy="no-referrer"
      />
    )
  }
  // No photo: the person's initial in their own colour, as everywhere else
  const background = userBadgeBackground(seed)
  return (
    <span
      title={label}
      style={{ ...style, background }}
      className="rounded-full shrink-0 inline-flex items-center justify-center text-white font-semibold leading-none select-none ring-2 ring-white shadow-xs"
    >
      {initialsOf(label).charAt(0)}
    </span>
  )
}
