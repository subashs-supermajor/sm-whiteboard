import type { Board, BoardViewportState } from '../types/board.ts'
import type { CanvasElement } from '../types/elements.ts'
import type { CommentAuthor, CommentsMap } from '../types/comments.ts'
import { sanitizeStoredComments } from './comments/commentService.ts'

export const STORAGE_KEY = 'milanote_clone_storage_v1'
export const SCHEMA_VERSION = 1

export interface StorageData {
  version: number
  boards: Record<string, Board>
  elements: Record<string, CanvasElement>
  viewports: Record<string, BoardViewportState>
  activeBoardId: string
  /**
   * Board comments. Optional so documents saved before comments existed
   * still load unchanged (the schema version is deliberately not bumped:
   * a version mismatch resets the workspace).
   */
  comments?: CommentsMap
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

/**
 * Generates a new entity ID as a plain RFC 4122 v4 UUID, so the same ID is
 * valid locally and in the cloud database (whose id columns are uuid).
 *
 * `_prefix` is accepted for backwards compatibility with existing callers
 * and ignored. IDs created before this change (e.g. `note-<uuid>`) stay
 * valid locally and are remapped to UUIDs by the local-to-cloud migration.
 */
export function generateId(_prefix?: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  // crypto.randomUUID needs a secure context; getRandomValues does not.
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** ID of the root board in local demo data. Cloud workspaces use a UUID root. */
export const LOCAL_ROOT_BOARD_ID = 'home'

/**
 * Returns the root board's ID: the local 'home' board when present,
 * otherwise the oldest board without a parent (the cloud workspace root).
 */
export function getRootBoardId(boards: Record<string, Board>): string | null {
  if (boards[LOCAL_ROOT_BOARD_ID]) return LOCAL_ROOT_BOARD_ID
  const roots = Object.values(boards)
    .filter((b) => !b.parentId)
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
  return roots[0]?.id ?? null
}

export function isRootBoard(boards: Record<string, Board>, boardId: string): boolean {
  return getRootBoardId(boards) === boardId
}

/**
 * Creates the initial demo workspace data when no saved state exists.
 * Features the root 'Home' board and the 'Mood Board' populated with sample cards.
 */
export function createInitialDemoData(): StorageData {
  const now = Date.now()

  // 1. Root Boards
  const homeBoard: Board = {
    id: 'home',
    title: 'Home',
    slug: 'home',
    parentId: null,
    createdAt: now,
    updatedAt: now,
  }

  const moodBoard: Board = {
    id: 'board-mood-board',
    title: 'Mood Board',
    slug: 'mood-board',
    parentId: 'home',
    createdAt: now,
    updatedAt: now,
  }

  const boards: Record<string, Board> = {
    [homeBoard.id]: homeBoard,
    [moodBoard.id]: moodBoard,
  }

  const elements: Record<string, CanvasElement> = {}

  // 2. Home Board Card (nested link to Mood Board)
  const homeBoardCardId = 'elem-home-moodboard-card'
  elements[homeBoardCardId] = {
    id: homeBoardCardId,
    type: 'board',
    boardId: 'home',
    parentId: null,
    x: 360,
    y: 180,
    width: 200,
    height: 130,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: {
      title: 'Mood Board',
      childBoardId: moodBoard.id,
      headerColor: '#d3abb4',
      cardCount: 6,
    },
  }

  // 3. Elements inside Mood Board

  // A. Yellow Sticky Note
  const yellowNoteId = generateId('note')
  elements[yellowNoteId] = {
    id: yellowNoteId,
    type: 'note',
    boardId: moodBoard.id,
    parentId: null,
    x: 180,
    y: 120,
    width: 240,
    height: 140,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: {
      text: 'Visual direction for Q4 release:\n\n• Clean typography with Inter\n• Warm off-white canvas (#ebedee)\n• 60px snapping grid rhythm',
      backgroundColor: '#fffde6', // Yellow pastel
      fontSize: 'medium',
    },
  }

  // B. Pink / Mauve Sticky Note
  const pinkNoteId = generateId('note')
  elements[pinkNoteId] = {
    id: pinkNoteId,
    type: 'note',
    boardId: moodBoard.id,
    parentId: null,
    x: 480,
    y: 120,
    width: 240,
    height: 140,
    zIndex: 2,
    createdAt: now,
    updatedAt: now,
    content: {
      text: 'Inspiration & mood:\n\n"Organization should feel as effortless as spreading cards across a physical desk."',
      backgroundColor: '#fbe8ec', // Pink / mauve pastel
      fontSize: 'medium',
    },
  }

  // C. Sample Link Card
  const linkId = generateId('link')
  elements[linkId] = {
    id: linkId,
    type: 'link',
    boardId: moodBoard.id,
    parentId: null,
    x: 180,
    y: 300,
    width: 240,
    height: 220,
    zIndex: 3,
    createdAt: now,
    updatedAt: now,
    content: {
      url: 'https://milanote.com',
      title: 'Milanote — The tool for creative projects',
      description: 'Visual boards, sticky notes, columns, and mind maps for creative planning and research.',
      imageUrl: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=600&q=80',
      faviconUrl: 'https://milanote.com/img/milanote-logo.ico',
    },
  }

  // D. To-do List with 3 tasks
  const todoId = generateId('todo')
  elements[todoId] = {
    id: todoId,
    type: 'todo',
    boardId: moodBoard.id,
    parentId: null,
    x: 480,
    y: 300,
    width: 240,
    height: 160,
    zIndex: 4,
    createdAt: now,
    updatedAt: now,
    content: {
      title: 'Phase 2 Milestones',
      tasks: [
        { id: 'task-1', text: 'Zustand persistent state store', done: true },
        { id: 'task-2', text: 'Polymorphic card data contracts', done: true },
        { id: 'task-3', text: 'Multi-selection & drag grouping', done: false },
      ],
    },
  }

  // E. Column containing sample child elements
  const columnId = generateId('col')
  const columnChildNote1 = generateId('child-note')
  const columnChildNote2 = generateId('child-note')

  elements[columnId] = {
    id: columnId,
    type: 'column',
    boardId: moodBoard.id,
    parentId: null,
    x: 780,
    y: 120,
    width: 260,
    height: 380,
    zIndex: 5,
    createdAt: now,
    updatedAt: now,
    content: {
      title: 'Project Resources',
      color: '#ffffff',
    },
  }

  // Child Note 1 inside Column (parentId = columnId)
  elements[columnChildNote1] = {
    id: columnChildNote1,
    type: 'note',
    boardId: moodBoard.id,
    parentId: columnId, // Canonical parent relationship
    order: 0,
    x: 0,
    y: 0,
    width: 240,
    height: 90,
    zIndex: 6,
    createdAt: now,
    updatedAt: now,
    content: {
      text: 'Design tokens established in Tailwind config.',
      backgroundColor: '#e8f2fe', // Sky blue pastel
      fontSize: 'small',
    },
  }

  // Child Note 2 inside Column (parentId = columnId)
  elements[columnChildNote2] = {
    id: columnChildNote2,
    type: 'note',
    boardId: moodBoard.id,
    parentId: columnId, // Canonical parent relationship
    order: 1,
    x: 0,
    y: 0,
    width: 240,
    height: 90,
    zIndex: 7,
    createdAt: now,
    updatedAt: now,
    content: {
      text: '60px grid snapping for optimal alignment.',
      backgroundColor: '#eaf7ed', // Mint green pastel
      fontSize: 'small',
    },
  }

  // F. Image Placeholder Card
  const imageId = generateId('img')
  elements[imageId] = {
    id: imageId,
    type: 'image',
    boardId: moodBoard.id,
    parentId: null,
    x: 180,
    y: 560,
    width: 240,
    height: 180,
    zIndex: 8,
    createdAt: now,
    updatedAt: now,
    content: {
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
      caption: 'Abstract Gradient Architecture Inspiration',
      originalWidth: 600,
      originalHeight: 400,
    },
  }

  // G. Demo Relationship Connector (connecting Yellow Note to Pink Note)
  const demoLineId = generateId('line')
  elements[demoLineId] = {
    id: demoLineId,
    type: 'line',
    boardId: moodBoard.id,
    parentId: null,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    zIndex: 0,
    createdAt: now,
    updatedAt: now,
    content: {
      sourceId: yellowNoteId,
      targetId: pinkNoteId,
      sourceAnchor: 'right',
      targetAnchor: 'left',
      style: {
        stroke: '#1b2536',
        strokeWidth: 2,
        dash: 'solid',
        path: 'curved',
        arrowStart: false,
        arrowEnd: true,
      },
      label: 'Guides',
    },
  }

  // Initial Viewports
  const viewports: Record<string, BoardViewportState> = {
    home: { panX: 0, panY: 0, zoom: 1 },
    [moodBoard.id]: { panX: 0, panY: 0, zoom: 1 },
  }

  return {
    version: SCHEMA_VERSION,
    boards,
    elements,
    viewports,
    activeBoardId: 'home',
    comments: {},
  }
}

/**
 * True when the boards are exactly the built-in demo, never edited: the
 * demo's boards (fixed ids and titles), the same cards by type on each
 * board, and nothing updated since. Such data is not uploaded into a new
 * user's cloud account on first sign-in. (Some demo cards get random ids,
 * so cards are compared by board and type.)
 */
export function isUntouchedDemoData(data: Pick<StorageData, 'boards' | 'elements'>): boolean {
  const demo = createInitialDemoData()
  const boardSig = (boards: Record<string, Board>) =>
    Object.values(boards).map((b) => `${b.id}|${b.title}|${b.parentId ?? ''}`).sort().join('\n')
  const cardSig = (elements: Record<string, CanvasElement>) =>
    Object.values(elements).map((e) => `${e.boardId}|${e.type}`).sort().join('\n')
  if (boardSig(data.boards) !== boardSig(demo.boards) || cardSig(data.elements) !== cardSig(demo.elements)) return false
  const untouched = (item: { createdAt?: number; updatedAt?: number }) => (item.updatedAt ?? 0) <= (item.createdAt ?? 0)
  return Object.values(data.boards).every(untouched) && Object.values(data.elements).every(untouched)
}

/**
 * Loads persisted data from browser localStorage with corruption safeguards.
 */
export function loadStoredData(): StorageData {
  if (typeof window === 'undefined') {
    return createInitialDemoData()
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const initial = createInitialDemoData()
      saveStoredData(initial)
      return initial
    }

    const parsed = JSON.parse(raw) as StorageData

    // Validate schema version
    if (!parsed || parsed.version !== SCHEMA_VERSION || !parsed.boards || !parsed.elements) {
      console.warn(`[MilanoteStore] Stored data schema mismatch or invalid. Initializing fresh demo data.`)
      const fresh = createInitialDemoData()
      saveStoredData(fresh)
      return fresh
    }

    return { ...parsed, comments: sanitizeStoredComments(parsed.comments) }
  } catch (err) {
    console.error(`[MilanoteStore] Failed to read localStorage, falling back to demo data:`, err)
    return createInitialDemoData()
  }
}

/**
 * While someone else's shared board is open (/share/...), nothing is written
 * to this browser's saved workspace, so the visitor's own boards stay as
 * they were.
 */
let localSavingSuspended = false
export function suspendLocalSaving(suspended: boolean): void {
  localSavingSuspended = suspended
}

/**
 * Safely writes application state to browser localStorage.
 */
export function saveStoredData(data: StorageData): void {
  if (typeof window === 'undefined' || localSavingSuspended) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (err) {
    console.error(`[MilanoteStore] Error saving to localStorage:`, err)
  }
}

/**
 * Resets storage to initial demo state.
 */
export function clearStoredData(): StorageData {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY)
  }
  const fresh = createInitialDemoData()
  saveStoredData(fresh)
  return fresh
}

// ---------------------------------------------------------------- identity
export const LOCAL_USER_KEY = 'milanote_clone_local_user_v1'

/**
 * The person using this browser when nobody is signed in. Stable across
 * reloads so their comments stay theirs; replaced by the Supabase user on
 * sign-in (local comments are then re-attributed to that account).
 */
export function getLocalUser(): CommentAuthor {
  const fallback: CommentAuthor = { id: 'local-user', name: 'You', avatarUrl: null }
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(LOCAL_USER_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CommentAuthor>
      if (parsed && typeof parsed.id === 'string' && parsed.id) {
        return { id: parsed.id, name: typeof parsed.name === 'string' && parsed.name ? parsed.name : 'You', avatarUrl: null }
      }
    }
    const user: CommentAuthor = { id: `local-${generateId()}`, name: 'You', avatarUrl: null }
    window.localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user))
    return user
  } catch {
    return fallback
  }
}

const LOCAL_USER_CLAIM_KEY = 'milanote_clone_local_user_claimed_by_v1'

/** Account that took over this browser's offline comments, if any */
export function getLocalUserClaim(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(LOCAL_USER_CLAIM_KEY)
  } catch {
    return null
  }
}

/** Records the one account allowed to take over this browser's offline comments */
export function setLocalUserClaim(accountId: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(LOCAL_USER_CLAIM_KEY, accountId)
  } catch {
    // storage unavailable: claiming simply is not remembered
  }
}
