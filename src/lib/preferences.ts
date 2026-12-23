/**
 * The person's settings (Settings → Appearance, Preferences, Localization,
 * Toolbar options, Privacy, Emails & notifications).
 *
 * Saved in this browser right away, and copied to the signed-in account so
 * they follow the person to other devices (newest copy wins).
 */

import { create } from 'zustand'

export type InterfaceSize = 'small' | 'medium' | 'large'
export type Language = 'en' | 'es' | 'fr' | 'de' | 'ja'
export type TimeFormat = '12h' | '24h'

export type NotificationKey = 'invites' | 'mentions' | 'assigns' | 'comments' | 'reminders' | 'dailySummary' | 'announcements'
export interface NotificationChannels {
  desktop: boolean
  email: boolean
}

export interface Preferences {
  interfaceSize: InterfaceSize
  brandHeadings: boolean
  colorScheme: 'light' | 'dark'
  matchSystemTheme: boolean

  preventOverlap: boolean
  dragEffects3d: boolean
  showGrid: boolean
  showTemplateSuggestions: boolean
  helperConvertToDocument: boolean
  helperAddListTitle: boolean
  helperDeleteCompleted: boolean
  inkEffect: boolean
  doubleClickNewNote: boolean
  showUndoRedo: boolean

  language: Language
  /** 'auto' follows the browser */
  numberLocale: string
  currency: string
  timeFormat: TimeFormat

  /** Tools shown in the main toolbar, in order; the rest stay under "More" */
  toolbarTools: string[]

  saveViewingHistory: boolean

  notifications: Record<NotificationKey, NotificationChannels>

  /** When these preferences were last changed (ms) */
  updatedAt: number
}

export const DEFAULT_TOOLBAR_TOOLS = ['note', 'link', 'todo', 'line', 'board', 'column', 'image', 'upload', 'draw']

/** Every tool that can be placed in the main toolbar, in display order */
export const ALL_TOOLBAR_TOOLS = [
  'note', 'link', 'todo', 'line', 'board', 'column', 'comment', 'table', 'sketch', 'color',
  'document', 'audio', 'map', 'video', 'heading', 'image', 'upload', 'draw',
]

export const DEFAULT_PREFERENCES: Preferences = {
  interfaceSize: 'medium',
  brandHeadings: true,
  colorScheme: 'light',
  matchSystemTheme: false,
  preventOverlap: true,
  dragEffects3d: true,
  showGrid: true,
  showTemplateSuggestions: true,
  helperConvertToDocument: true,
  helperAddListTitle: true,
  helperDeleteCompleted: true,
  inkEffect: true,
  doubleClickNewNote: true,
  showUndoRedo: true,
  language: 'en',
  numberLocale: 'auto',
  currency: 'USD',
  timeFormat: '12h',
  toolbarTools: DEFAULT_TOOLBAR_TOOLS,
  saveViewingHistory: true,
  notifications: {
    invites: { desktop: false, email: true },
    mentions: { desktop: false, email: true },
    assigns: { desktop: false, email: true },
    comments: { desktop: false, email: false },
    reminders: { desktop: false, email: true },
    dailySummary: { desktop: false, email: true },
    announcements: { desktop: false, email: true },
  },
  updatedAt: 0,
}

export const PREFERENCES_KEY = 'milanote_preferences_v1'

export const INTERFACE_SCALE: Record<InterfaceSize, number> = { small: 0.9, medium: 1, large: 1.15 }

const LANGUAGES: Language[] = ['en', 'es', 'fr', 'de', 'ja']
const SIZES: InterfaceSize[] = ['small', 'medium', 'large']

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d)

/** Fills in defaults and drops anything unknown or malformed */
export function sanitizePreferences(raw: unknown): Preferences {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = DEFAULT_PREFERENCES
  const notif = (r.notifications && typeof r.notifications === 'object' ? r.notifications : {}) as Record<string, unknown>
  const notifications = Object.fromEntries(
    (Object.keys(d.notifications) as NotificationKey[]).map((k) => {
      const v = (notif[k] && typeof notif[k] === 'object' ? notif[k] : {}) as Record<string, unknown>
      return [k, { desktop: bool(v.desktop, d.notifications[k].desktop), email: bool(v.email, d.notifications[k].email) }]
    })
  ) as Record<NotificationKey, NotificationChannels>
  const tools = Array.isArray(r.toolbarTools)
    ? Array.from(new Set(r.toolbarTools.filter((t): t is string => typeof t === 'string' && ALL_TOOLBAR_TOOLS.includes(t))))
    : d.toolbarTools
  const locale = typeof r.numberLocale === 'string' && /^(auto|[a-z]{2}(-[A-Z]{2})?)$/.test(r.numberLocale) ? r.numberLocale : d.numberLocale
  const currency = typeof r.currency === 'string' && /^[A-Z]{3}$/.test(r.currency) ? r.currency : d.currency
  return {
    interfaceSize: oneOf(r.interfaceSize, SIZES, d.interfaceSize),
    brandHeadings: bool(r.brandHeadings, d.brandHeadings),
    colorScheme: oneOf(r.colorScheme, ['light', 'dark'] as const, d.colorScheme),
    matchSystemTheme: bool(r.matchSystemTheme, d.matchSystemTheme),
    preventOverlap: bool(r.preventOverlap, d.preventOverlap),
    dragEffects3d: bool(r.dragEffects3d, d.dragEffects3d),
    showGrid: bool(r.showGrid, d.showGrid),
    showTemplateSuggestions: bool(r.showTemplateSuggestions, d.showTemplateSuggestions),
    helperConvertToDocument: bool(r.helperConvertToDocument, d.helperConvertToDocument),
    helperAddListTitle: bool(r.helperAddListTitle, d.helperAddListTitle),
    helperDeleteCompleted: bool(r.helperDeleteCompleted, d.helperDeleteCompleted),
    inkEffect: bool(r.inkEffect, d.inkEffect),
    doubleClickNewNote: bool(r.doubleClickNewNote, d.doubleClickNewNote),
    showUndoRedo: bool(r.showUndoRedo, d.showUndoRedo),
    language: oneOf(r.language, LANGUAGES, d.language),
    numberLocale: locale,
    currency,
    timeFormat: oneOf(r.timeFormat, ['12h', '24h'] as const, d.timeFormat),
    toolbarTools: tools,
    saveViewingHistory: bool(r.saveViewingHistory, d.saveViewingHistory),
    notifications,
    updatedAt: typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : 0,
  }
}

/** Only the settings that differ from the defaults (kept small for the account copy) */
export function preferencesDiff(p: Preferences): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(DEFAULT_PREFERENCES) as (keyof Preferences)[]) {
    if (JSON.stringify(p[key]) !== JSON.stringify(DEFAULT_PREFERENCES[key])) out[key] = p[key]
  }
  return out
}

export function nextInterfaceSize(size: InterfaceSize, step: 1 | -1): InterfaceSize {
  const i = SIZES.indexOf(size) + step
  return SIZES[Math.min(Math.max(i, 0), SIZES.length - 1)]
}

/** Locale for numbers and dates ('auto' = the browser's) */
export function effectiveLocale(p: Pick<Preferences, 'numberLocale'>): string | undefined {
  return p.numberLocale === 'auto' ? undefined : p.numberLocale
}

function readLocal(): Preferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY)
    return raw ? sanitizePreferences(JSON.parse(raw)) : DEFAULT_PREFERENCES
  } catch {
    return DEFAULT_PREFERENCES
  }
}

function writeLocal(p: Preferences): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(p))
  } catch {
    // storage full or blocked: settings apply for this session only
  }
}

interface PreferencesStore {
  prefs: Preferences
  set: (patch: Partial<Preferences>) => void
  reset: (keys: (keyof Preferences)[]) => void
  /** Copy from the signed-in account; used when it is newer than this browser's */
  adoptAccountCopy: (raw: unknown) => void
}

let accountSyncTimer: ReturnType<typeof setTimeout> | null = null
let accountSync: ((p: Preferences) => void) | null = null

/** Registered by the signed-in session: saves the account copy */
export function setAccountPreferenceSync(fn: ((p: Preferences) => void) | null): void {
  accountSync = fn
}

export const usePreferences = create<PreferencesStore>((set, get) => ({
  prefs: readLocal(),
  set: (patch) => {
    const prefs = sanitizePreferences({ ...get().prefs, ...patch, updatedAt: Date.now() })
    writeLocal(prefs)
    set({ prefs })
    if (accountSync) {
      if (accountSyncTimer) clearTimeout(accountSyncTimer)
      const fn = accountSync
      accountSyncTimer = setTimeout(() => fn(get().prefs), 800)
    }
  },
  reset: (keys) => {
    const patch: Partial<Preferences> = {}
    for (const k of keys) (patch as Record<string, unknown>)[k] = DEFAULT_PREFERENCES[k]
    get().set(patch)
  },
  adoptAccountCopy: (raw) => {
    if (!raw || typeof raw !== 'object') return
    const remote = sanitizePreferences({ ...DEFAULT_PREFERENCES, ...(raw as object) })
    if (remote.updatedAt <= get().prefs.updatedAt) return
    writeLocal(remote)
    set({ prefs: remote })
  },
}))

/** Current value outside React */
export const getPreferences = (): Preferences => usePreferences.getState().prefs
