/**
 * URL helpers for embedded cards (Video, Map, Audio) and colour values.
 * Pure: no browser APIs.
 */

export type VideoSource =
  | { kind: 'youtube'; id: string; embedUrl: string }
  | { kind: 'vimeo'; id: string; embedUrl: string }
  | { kind: 'file'; url: string }
  | { kind: 'invalid'; reason: string }

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/

function safeUrl(raw: string): URL | null {
  const trimmed = (raw || '').trim()
  if (!trimmed) return null
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null
  } catch {
    return null
  }
}

/** Recognises YouTube, Vimeo and direct video file links */
export function parseVideoUrl(raw: string): VideoSource {
  if ((raw || '').trim().startsWith('blob:')) return { kind: 'file', url: raw.trim() }
  const u = safeUrl(raw)
  if (!u) return { kind: 'invalid', reason: 'Enter a valid http(s) link.' }
  const host = u.hostname.replace(/^www\.|^m\./, '')

  if (host === 'youtu.be') {
    const id = u.pathname.slice(1).split('/')[0]
    if (YOUTUBE_ID.test(id)) return { kind: 'youtube', id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}` }
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
    const v = u.searchParams.get('v')
    const parts = u.pathname.split('/').filter(Boolean)
    const id = v ?? (['embed', 'shorts', 'live', 'v'].includes(parts[0]) ? parts[1] : undefined)
    if (id && YOUTUBE_ID.test(id)) return { kind: 'youtube', id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}` }
    return { kind: 'invalid', reason: 'That YouTube link does not point to a video.' }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = u.pathname.split('/').filter(Boolean).find((p) => /^\d+$/.test(p))
    if (id) return { kind: 'vimeo', id, embedUrl: `https://player.vimeo.com/video/${id}` }
    return { kind: 'invalid', reason: 'That Vimeo link does not point to a video.' }
  }
  if (/\.(mp4|webm|ogv|ogg|mov|m4v)$/i.test(u.pathname)) return { kind: 'file', url: u.toString() }
  return { kind: 'invalid', reason: 'Use a YouTube or Vimeo link, or a link to a video file (.mp4, .webm…).' }
}

/** A playable audio link: direct audio file, or any http(s) URL the browser may play */
export function parseAudioUrl(raw: string): { ok: true; url: string } | { ok: false; reason: string } {
  if ((raw || '').trim().startsWith('blob:')) return { ok: true, url: raw.trim() }
  const u = safeUrl(raw)
  if (!u) return { ok: false, reason: 'Enter a valid http(s) link to an audio file.' }
  return { ok: true, url: u.toString() }
}

/** Keyless Google Maps embed for a place or address */
export function mapEmbedUrl(query: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query.trim())}&z=14&output=embed`
}

export function mapOpenUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.trim())}`
}

/** "#abc", "abc", "#AABBCC" -> "#AABBCC"; null if not a hex colour */
export function normalizeHex(raw: string): string | null {
  const v = (raw || '').trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(v)) {
    return `#${v.split('').map((c) => c + c).join('')}`.toUpperCase()
  }
  if (/^[0-9a-f]{6}$/i.test(v)) return `#${v}`.toUpperCase()
  return null
}

/** Black or white text, whichever reads better on the colour */
export function readableTextOn(hex: string): '#1b2536' | '#ffffff' {
  const n = normalizeHex(hex) ?? '#FFFFFF'
  const r = parseInt(n.slice(1, 3), 16)
  const g = parseInt(n.slice(3, 5), 16)
  const b = parseInt(n.slice(5, 7), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.6 ? '#1b2536' : '#ffffff'
}

/** RGB string for display, e.g. "88, 130, 248" */
export function hexToRgb(hex: string): string {
  const n = normalizeHex(hex)
  if (!n) return ''
  return [1, 3, 5].map((i) => parseInt(n.slice(i, i + 2), 16)).join(', ')
}
