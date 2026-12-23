/**
 * Per-board share settings (the "Share" dialog), saved in this browser.
 *
 * Links are generated with a cryptographically random token. They are only
 * resolvable once cloud sharing is enabled (a /share/[token] route backed by
 * resolve_share_token on the server); until then the dialog says so.
 * Passwords for read-only links are stored as a SHA-256 hash, never as text.
 */

import { generateSecureShareToken } from './sharingService.ts'
import { validateEmail } from './sharingValidation.ts'

export interface InvitedEditor {
  email: string
  invitedAt: number
}

export interface BoardShareSettings {
  boardId: string
  editors: InvitedEditor[]
  editorLink: { enabled: boolean; token: string | null }
  readOnlyLink: {
    enabled: boolean
    token: string | null
    allowComments: boolean
    showDownloadLinks: boolean
    welcomeMessage: { enabled: boolean; text: string }
    password: { enabled: boolean; hash: string | null }
    embedCode: boolean
    views: number
  }
  notifyOnEdit: boolean
  updatedAt: number
}

export const SHARE_SETTINGS_KEY = 'milanote_clone_share_settings_v1'

export function defaultShareSettings(boardId: string): BoardShareSettings {
  return {
    boardId,
    editors: [],
    editorLink: { enabled: false, token: null },
    readOnlyLink: {
      enabled: false,
      token: null,
      allowComments: true,
      showDownloadLinks: true,
      welcomeMessage: { enabled: false, text: '' },
      password: { enabled: false, hash: null },
      embedCode: false,
      views: 0,
    },
    notifyOnEdit: true,
    updatedAt: Date.now(),
  }
}

// ---------------------------------------------------------------- storage
type Store = Record<string, BoardShareSettings>

function readAll(): Store {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(SHARE_SETTINGS_KEY)
    const parsed = raw ? (JSON.parse(raw) as Store) : {}
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

export function loadShareSettings(boardId: string): BoardShareSettings {
  const saved = readAll()[boardId]
  if (!saved) return defaultShareSettings(boardId)
  // Merge onto defaults so older/partial records stay valid
  const d = defaultShareSettings(boardId)
  return {
    ...d,
    ...saved,
    editorLink: { ...d.editorLink, ...saved.editorLink },
    readOnlyLink: {
      ...d.readOnlyLink,
      ...saved.readOnlyLink,
      welcomeMessage: { ...d.readOnlyLink.welcomeMessage, ...saved.readOnlyLink?.welcomeMessage },
      password: { ...d.readOnlyLink.password, ...saved.readOnlyLink?.password },
    },
    editors: Array.isArray(saved.editors) ? saved.editors : [],
    boardId,
  }
}

export function saveShareSettings(settings: BoardShareSettings): void {
  if (typeof window === 'undefined') return
  try {
    const all = readAll()
    all[settings.boardId] = { ...settings, updatedAt: Date.now() }
    window.localStorage.setItem(SHARE_SETTINGS_KEY, JSON.stringify(all))
  } catch {
    // storage unavailable: settings last for this session only
  }
}

/** Every person invited to any board, for the search "Shared with" filter */
export function allInvitedPeople(): { email: string; boardIds: string[] }[] {
  const map = new Map<string, Set<string>>()
  for (const s of Object.values(readAll())) {
    for (const e of s.editors || []) {
      const set = map.get(e.email) ?? new Set<string>()
      set.add(s.boardId)
      map.set(e.email, set)
    }
  }
  return [...map.entries()].map(([email, ids]) => ({ email, boardIds: [...ids] })).sort((a, b) => a.email.localeCompare(b.email))
}

// ---------------------------------------------------------------- pure transitions
/**
 * Parses "a@x.com, Bob <b@y.com>; c@z.com" into valid, new, lower-cased
 * emails. Returns the invalid entries separately.
 */
export function parseInviteInput(input: string, existing: string[]): { emails: string[]; invalid: string[]; duplicates: string[] } {
  const emails: string[] = []
  const invalid: string[] = []
  const duplicates: string[] = []
  const known = new Set(existing.map((e) => e.toLowerCase()))
  for (const part of input.split(/[,;\n]+/)) {
    const raw = part.trim()
    if (!raw) continue
    const angle = /<([^>]+)>/.exec(raw)
    const email = (angle ? angle[1] : raw).trim().toLowerCase()
    if (!validateEmail(email)) invalid.push(raw)
    else if (known.has(email)) duplicates.push(email)
    else {
      known.add(email)
      emails.push(email)
    }
  }
  return { emails, invalid, duplicates }
}

export function setEditorLink(s: BoardShareSettings, enabled: boolean): BoardShareSettings {
  return { ...s, editorLink: { enabled, token: enabled ? s.editorLink.token ?? generateSecureShareToken() : s.editorLink.token } }
}

export function setReadOnlyLink(s: BoardShareSettings, enabled: boolean): BoardShareSettings {
  return {
    ...s,
    readOnlyLink: { ...s.readOnlyLink, enabled, token: enabled ? s.readOnlyLink.token ?? generateSecureShareToken() : s.readOnlyLink.token },
  }
}

export function shareUrl(origin: string, token: string | null, kind: 'edit' | 'view'): string {
  return token ? `${origin}/share/${kind === 'edit' ? 'e' : 'v'}/${token}` : ''
}

export function embedCode(url: string, title: string): string {
  const safeTitle = title.replace(/[<>"&]/g, '')
  return `<iframe src="${url}" title="${safeTitle}" width="100%" height="600" style="border:0" allowfullscreen></iframe>`
}

export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
