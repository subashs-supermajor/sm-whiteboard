import { create } from 'zustand'
import { normalizeTemplateElements } from '@/lib/templateNormalize'
import type {
  CanvasElement,
  ElementType,
  LineElement,
  LineContent,
  ConnectorAnchor,
} from '@/types/elements'
import type { Board, BoardViewportState } from '@/types/board'
import { snapPoint, snapToGrid } from '@/lib/grid'
import {
  BOARD_TEMPLATES,
  ALL_GALLERY_TEMPLATES,
  stripExampleContent,
  childBoardRecords,
  type BoardTemplate,
} from '@/lib/boardTemplates'
import { invalidateBoardThumbnail } from '@/lib/boardThumbnail'
import { validateBoardImportPackage, remapAndPrepareImport } from '@/lib/import/jsonImporter'
import { planWorkspaceImport, validateWorkspaceBackup, type WorkspaceBackup } from '@/lib/import/workspaceBackup'
import { base64ToBlob, saveMediaBlob } from '@/lib/imageStorage'
import type { BoardRole } from '@/types/sharing'
import type { SmartGuidesState } from '@/lib/smartGuides'
import type { BoardComment, CommentAuthor, CommentDraft, CommentPermissionContext, CommentsMap } from '@/types/comments'
import { COMMENT_CARD_WIDTH } from '@/types/comments'
import * as commentService from '@/lib/comments/commentService'
import type { AttachableElement } from '@/lib/comments/commentService'
import type { StorageData } from '@/lib/persistence'
import {
  loadStoredData,
  saveStoredData,
  clearStoredData,
  generateId,
  getRootBoardId,
  isRootBoard,
  getLocalUser,
  getLocalUserClaim,
  setLocalUserClaim,
} from '@/lib/persistence'
import type { CloudSyncStatus, DbBoard } from '@/lib/cloud/cloudTypes'
import { syncService } from '@/lib/cloud/syncService'
import { getWorkspaceBoards } from '@/lib/cloud/boardRepository'
import { getElementsForBoards } from '@/lib/cloud/elementRepository'
import { getMyWorkspaceAccess } from '@/lib/cloud/workspaceRepository'
import { pickBoardColor, pickBoardIcon } from '@/lib/boardColors'
import { dbElementToCanvasElement } from '@/lib/cloud/elementMapping'
import { executeMigration } from '@/lib/migration/localMigration'
import type { MigrationResult, MigrationProgress } from '@/lib/migration/migrationTypes'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { triggerWebhook } from '@/lib/webhooks'
import { releaseCardFiles } from '@/lib/cloud/releaseAssets'
import { addToCloudTrash, cloudTrashAvailable, fetchCloudTrash, removeFromCloudTrash } from '@/lib/cloud/cloudTrash'
import { lastBoardFor } from '@/lib/lastBoard'
import { savedViews } from '@/lib/viewMemory'

const CUSTOM_TEMPLATES_STORAGE_KEY = 'milanote_custom_templates'
export const TRASH_STORAGE_KEY = 'milanote_trash_items_v2'
export const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

export interface TrashItem {
  id: string
  element: CanvasElement
  deletedAt: number
  boardId: string
  boardTitle?: string
  /** Who moved it to the Trash (shared Trash only) */
  deletedByName?: string
}

export function loadTrash(): Record<string, TrashItem> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(TRASH_STORAGE_KEY)
    if (!raw) return {}
    const parsed: Record<string, TrashItem> = JSON.parse(raw)
    const now = Date.now()
    const valid: Record<string, TrashItem> = {}
    const expired: CanvasElement[] = []
    let pruned = false
    Object.values(parsed).forEach((item) => {
      if (item && item.id && item.deletedAt && now - item.deletedAt <= THIRTY_DAYS_MS) {
        valid[item.id] = item
      } else {
        pruned = true
        if (item?.element) expired.push(item.element)
      }
    })
    if (pruned) {
      localStorage.setItem(TRASH_STORAGE_KEY, JSON.stringify(valid))
      releaseCardFiles(expired)
    }
    return valid
  } catch (e) {
    console.error('Failed to load trash:', e)
    return {}
  }
}

export function saveTrash(trash: Record<string, TrashItem>) {
  if (typeof window === 'undefined') return
  try {
    const now = Date.now()
    const valid: Record<string, TrashItem> = {}
    Object.values(trash).forEach((item) => {
      if (item && item.id && item.deletedAt && now - item.deletedAt <= THIRTY_DAYS_MS) {
        valid[item.id] = item
      }
    })
    localStorage.setItem(TRASH_STORAGE_KEY, JSON.stringify(valid))
  } catch (e) {
    console.error('Failed to save trash:', e)
  }
}

export interface SerializedCustomTemplate {
  id: string
  title: string
  description: string
  category: string
  headerColor: string
  iconName: 'Layout' | 'Palette' | 'CheckSquare' | 'Network' | 'GitFork' | 'Calendar'
  createdAt: number
  elements: CanvasElement[]
}

function customTemplateToBoardTemplate(item: SerializedCustomTemplate): BoardTemplate {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    category: 'Your templates',
    headerColor: item.headerColor || '#2563eb',
    iconName: item.iconName || 'Layout',
    rawElements: item.elements,
    generateContent: (newBoardId: string) => {
      const now = Date.now()
      const idMap = new Map<string, string>()
      // First pass: assign fresh UUIDs to all elements so user can independently edit every card
      item.elements.forEach((el) => {
        idMap.set(el.id, generateId(el.type || 'elem'))
      })

      return item.elements.map((el) => {
        const newId = idMap.get(el.id)!
        const newParentId = el.parentId ? idMap.get(el.parentId) ?? null : null

        const newContent = { ...el.content } as any
        if (el.type === 'line') {
          if (newContent.sourceId && idMap.has(newContent.sourceId)) {
            newContent.sourceId = idMap.get(newContent.sourceId)
          }
          if (newContent.targetId && idMap.has(newContent.targetId)) {
            newContent.targetId = idMap.get(newContent.targetId)
          }
        }

        return {
          ...el,
          id: newId,
          boardId: newBoardId,
          parentId: newParentId,
          createdAt: now,
          updatedAt: now,
          content: newContent,
        } as CanvasElement
      })
    },
  }
}

function saveCustomTemplatesToStorage(templates: BoardTemplate[]) {
  if (typeof window === 'undefined') return
  try {
    const list: SerializedCustomTemplate[] = templates.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      category: 'Your templates',
      headerColor: t.headerColor,
      iconName: t.iconName,
      createdAt: Date.now(),
      elements: t.rawElements || t.generateContent('template-placeholder'),
    }))
    localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(list))
  } catch (e) {
    console.error('Failed to save custom templates to storage', e)
  }
}

function loadCustomTemplatesFromStorage(): BoardTemplate[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map(customTemplateToBoardTemplate)
  } catch (e) {
    console.error('Failed to load custom templates from storage', e)
    return []
  }
}

interface HistorySnapshot {
  elements: Record<string, CanvasElement>
  boards: Record<string, Board>
  /** Comments at the time of the snapshot (absent in snapshots from before comments existed) */
  comments?: CommentsMap
}

export type CommentActionResult = { ok: true; id?: string } | { ok: false; error: string }

const MAX_HISTORY = 40

export interface CanvasStoreState {
  // Data State
  boards: Record<string, Board>
  elements: Record<string, CanvasElement>
  activeBoardId: string
  viewports: Record<string, BoardViewportState>

  // Transient UI State (Not persisted to history per pointer event)
  selectedElementIds: string[]
  selectedConnectorId: string | null
  connectionMode: boolean
  connectingState: {
    sourceId: string
    sourceAnchor: ConnectorAnchor
    startX: number
    startY: number
    currentX: number
    currentY: number
    targetId: string | null
  } | null
  isTemplatePickerOpen: boolean
  templatePickerPosition: { x: number; y: number } | null
  /** Existing board the picker applies its template to (null = create a new board) */
  templatePickerTargetBoardId: string | null
  previewingTemplateId: string | null
  previewOriginalElements: Record<string, CanvasElement> | null
  highlightedElementId: string | null
  panX: number
  panY: number
  zoom: number
  smartGuides: SmartGuidesState | null
  setSmartGuides: (guides: SmartGuidesState | null) => void

  // Access Control & Permissions State
  activeRole: BoardRole
  /** The most this user may do in the open workspace (from workspace_members) */
  workspaceAccess: BoardRole
  /** A super admin in a workspace they do not belong to (read-only unless switched on) */
  adminViewing: boolean
  setActiveRole: (role: BoardRole) => void
  canCurrentUserEdit: () => boolean

  // Undo/Redo State
  past: HistorySnapshot[]
  future: HistorySnapshot[]

  // Computed / Selectors
  getActiveBoard: () => Board | undefined
  getActiveElements: () => CanvasElement[]
  getColumnChildren: (columnId: string) => CanvasElement[]
  canUndo: () => boolean
  canRedo: () => boolean

  // Actions
  addElement: (
    type: ElementType,
    canvasX: number,
    canvasY: number,
    content?: Record<string, any>,
    parentId?: string | null,
    targetIndex?: number
  ) => string
  updateElement: (
    id: string,
    updates: Partial<CanvasElement>,
    commitToHistory?: boolean
  ) => void
  deleteElement: (id: string) => void
  deleteSelectedElements: () => void
  // Trash (30-day retention)
  trash: Record<string, TrashItem>
  restoreFromTrash: (id: string) => void
  permanentlyDeleteFromTrash: (id: string) => void
  emptyTrash: () => void
  /** Loads the open workspace's shared Trash (and moves this browser's items for it there) */
  refreshTrash: () => Promise<void>
  moveElement: (id: string, x: number, y: number, commitToHistory?: boolean, beforeElements?: Record<string, CanvasElement>) => void
  moveElements: (moves: { id: string; x: number; y: number }[], commitToHistory?: boolean, beforeElements?: Record<string, CanvasElement>) => void
  /** Moves cards out of the way (no undo step of its own) */
  nudgeElements: (moves: { id: string; y: number }[]) => void
  resizeElement: (id: string, width: number, height: number, commitToHistory?: boolean, beforeElements?: Record<string, CanvasElement>) => void
  duplicateElement: (id: string) => string | null
  selectElement: (id: string, multiSelect?: boolean) => void
  selectMultipleElements: (ids: string[]) => void
  clearSelection: () => void
  setActiveBoard: (boardId: string) => void
  moveElementIntoColumn: (
    elementId: string,
    columnId: string,
    targetIndex?: number
  ) => void
  moveElementOutOfColumn: (
    elementId: string,
    newCanvasX: number,
    newCanvasY: number
  ) => void
  /**
   * Shows changes other people saved. The undo history is patched the same
   * way, so undo only ever takes back this person's own actions.
   */
  applyRemoteChanges: (
    next: { boards: Record<string, Board>; elements: Record<string, CanvasElement> },
    fallbackBoardId?: string
  ) => void
  /** Records that a card's file is now in cloud storage (no undo step; undo history keeps it) */
  attachCloudFile: (id: string, cloudAssetId: string, storagePath: string) => boolean
  /** Puts the given cards into a new column where they are; returns its id */
  groupIntoColumn: (ids: string[]) => string | null
  /** Joins the given cards with lines, left to right; returns how many were drawn */
  connectWithLines: (ids: string[]) => number
  /** Puts a column's cards back on the board where it was and removes the column */
  ungroupColumns: (columnIds: string[]) => string[]
  /** Removes the lines that join any two of the given cards; returns how many */
  removeLinesBetween: (ids: string[]) => number
  /**
   * Puts copies of cards on the open board (duplicate, paste): new ids, a
   * column's cards and the lines between copied cards come along. With `at`
   * the group's top-left lands there; without it the copies sit just below
   * and to the right. Selects the copies; one undo step. Returns their ids.
   */
  placeCards: (cards: CanvasElement[], at: { x: number; y: number } | null) => string[]
  /** Adds notes (HTML) at a board position, in a titled column when there are several; one undo step */
  addNotesAt: (notes: { html: string; height: number }[], x: number, y: number, columnTitle?: string) => string[]
  reorderColumnChild: (
    columnId: string,
    elementId: string,
    targetIndex: number
  ) => void
  updateZIndex: (
    id: string,
    action: 'bringToFront' | 'sendToBack' | 'bringForward' | 'sendBackward'
  ) => void
  setViewport: (panX: number, panY: number, zoom: number) => void
  undo: () => void
  redo: () => void
  resetDemoData: () => void

  // Relationship Connector Actions
  addConnector: (
    sourceId: string,
    targetId: string,
    options?: Partial<LineContent>
  ) => string | null
  updateConnector: (
    id: string,
    updates: Partial<LineContent>,
    commitToHistory?: boolean
  ) => void
  deleteConnector: (id: string) => void
  selectConnector: (id: string | null) => void
  setConnectionMode: (active: boolean) => void
  startConnecting: (
    sourceId: string,
    sourceAnchor: ConnectorAnchor,
    startX: number,
    startY: number
  ) => void
  updateConnecting: (
    currentX: number,
    currentY: number,
    targetId: string | null
  ) => void
  cancelConnecting: () => void
  completeConnecting: (
    targetId: string,
    targetAnchor?: ConnectorAnchor
  ) => string | null

  // Board Management & Template UI Actions
  openTemplatePicker: (position?: { x: number; y: number }, targetBoardId?: string | null) => void
  closeTemplatePicker: () => void
  previewTemplate: (boardId: string, templateId: string) => void
  commitTemplate: (
    boardId: string,
    templateId: string,
    options?: { keepExampleContent?: boolean }
  ) => boolean
  cancelTemplatePreview: () => void
  /** Fills an existing (new) board with a template; used by the "New Board" tile */
  applyTemplateToBoard: (
    boardId: string,
    templateId: string,
    options?: { keepExampleContent?: boolean }
  ) => boolean
  createBoard: (
    title: string,
    templateId?: string,
    parentId?: string | null,
    canvasPosition?: { x: number; y: number },
    /** false = template structure only (see stripExampleContent). Default true. */
    options?: {
      keepExampleContent?: boolean
      /** Create an empty board shown as a grey "New Board" tile; its template is chosen later */
      pendingTemplate?: boolean
    }
  ) => string
  renameBoard: (boardId: string, newTitle: string) => void
  duplicateBoard: (
    boardId: string,
    targetCanvasPosition?: { x: number; y: number }
  ) => string | null
  deleteBoard: (boardId: string) => boolean
  getBoardHierarchy: (boardId: string) => Board[]

  // Custom Templates ("Your templates")
  customTemplates: BoardTemplate[]
  saveCurrentBoardAsTemplate: (
    boardId: string,
    customTitle?: string,
    customDesc?: string
  ) => BoardTemplate | null
  importCustomTemplate: (templateData: any) => {
    success: boolean
    templateId?: string
    error?: string
  }
  deleteCustomTemplate: (templateId: string) => boolean

  // Global Search & Navigation Actions
  navigateToElement: (elementId: string) => void
  setHighlightedElementId: (id: string | null) => void

  // Board Import & Export Actions
  importBoardPackage: (
    pkg: any,
    targetParentBoardId?: string
  ) => Promise<{
    success: boolean
    boardId?: string
    elementCount?: number
    warnings: string[]
    error?: string
  }>

  /**
   * Imports another user's workspace backup onto the current board: all of
   * its boards, sub-boards, cards and stored files, as new items owned by
   * the current user (and synced to their cloud workspace).
   */
  importWorkspaceBackup: (
    pkg: WorkspaceBackup,
    position?: { x: number; y: number }
  ) => Promise<{
    success: boolean
    boardId?: string
    boards?: number
    cards?: number
    files?: number
    error?: string
  }>

  // Freehand Drawing Mode
  isDrawingMode: boolean
  setDrawingMode: (active: boolean) => void

  // Board Comments
  comments: CommentsMap
  currentUser: CommentAuthor
  commentPlacementMode: boolean
  commentDraft: CommentDraft | null
  selectedCommentId: string | null
  highlightedCommentId: string | null
  /** Cards minimised to a bubble (view state for this session only) */
  collapsedCommentIds: string[]
  setCurrentUser: (user: CommentAuthor | null) => void
  getCommentPermissionContext: () => CommentPermissionContext
  setCommentPlacementMode: (active: boolean) => void
  startCommentDraft: (x: number, y: number, targetElementId?: string | null) => boolean
  cancelCommentDraft: () => void
  postCommentDraft: (text: string) => CommentActionResult
  editComment: (id: string, text: string) => CommentActionResult
  deleteComment: (id: string) => CommentActionResult
  /** Live drag update: no history entry */
  moveComment: (id: string, x: number, y: number) => void
  /** Ends a drag: one history entry restoring `before` on undo */
  commitCommentMove: (id: string, before: BoardComment) => void
  addReply: (commentId: string, text: string) => CommentActionResult
  editReply: (commentId: string, replyId: string, text: string) => CommentActionResult
  deleteReply: (commentId: string, replyId: string) => CommentActionResult
  selectComment: (id: string | null) => void
  focusComment: (id: string) => void
  toggleCommentCollapsed: (id: string, collapsed?: boolean) => void

  // Cloud & Multi-User State
  cloudSyncStatus: CloudSyncStatus
  activeWorkspaceId: string | null
  switchingWorkspaceName: string | null
  setSwitchingWorkspaceName: (name: string | null) => void
  setCloudSyncStatus: (status: CloudSyncStatus) => void
  /** `prefetchedBoards`: the workspace's boards when the caller already read them */
  loadWorkspaceFromCloud: (workspaceId: string, prefetchedBoards?: DbBoard[]) => Promise<boolean>
  saveBoardToCloud: (boardId: string) => Promise<boolean>
  syncBoardChanges: (boardId: string) => void
  migrateLocalWorkspace: (
    userId: string,
    userEmail?: string,
    onProgress?: (p: MigrationProgress) => void
  ) => Promise<MigrationResult>
}

let highlightTimeout: ReturnType<typeof setTimeout> | null = null

/** Names a board has before the user (or a template) gives it a real one */
export const DEFAULT_BOARD_TITLES = ['New Board', 'Moodboard', 'Mood Board', 'Untitled Board']

/**
 * A board that was just created and is still waiting for its template:
 * not the root, still has a default name, and has nothing on it yet.
 * Choosing a template while inside such a board fills and renames that board
 * instead of creating another board inside it.
 */
export function isFreshBoard(
  boards: Record<string, Board>,
  elements: Record<string, CanvasElement>,
  boardId: string
): boolean {
  const board = boards[boardId]
  if (!board || !board.parentId) return false
  if (!DEFAULT_BOARD_TITLES.includes(board.title)) return false
  return !Object.values(elements).some((el) => el.boardId === boardId)
}

export function getCanvasViewportDimensions(): { width: number; height: number } {
  if (typeof document !== 'undefined') {
    const canvasEl = document.getElementById('milanote-canvas-viewport')
    if (canvasEl) {
      const rect = canvasEl.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        return { width: rect.width, height: rect.height }
      }
    }
  }
  if (typeof window !== 'undefined') {
    return { width: window.innerWidth - 72, height: window.innerHeight - 52 }
  }
  return { width: 1200, height: 800 }
}

export const useCanvasStore = create<CanvasStoreState>((set, get) => {
  /**
   * Saves a Trash change: to the workspace's shared Trash when it is set up
   * (everyone sees it), otherwise to this browser.
   */
  const commitTrash = (next: Record<string, TrashItem>, added: TrashItem[], removedIds: string[]) => {
    const st = get()
    if (syncService.isActive() && st.activeWorkspaceId && cloudTrashAvailable() === true) {
      void addToCloudTrash(st.activeWorkspaceId, added, st.currentUser)
      void removeFromCloudTrash(removedIds)
      return
    }
    saveTrash(next)
  }

  // Load initial state safely from localStorage (or fallback to demo data)
  const initialData: StorageData = loadStoredData()
  const currentViewport = initialData.viewports[initialData.activeBoardId] || {
    panX: 0,
    panY: 0,
    zoom: 1,
  }

  // Helper to persist current persistent slice and trigger debounced cloud sync
  const persistState = (
    state: {
      boards: Record<string, Board>
      elements: Record<string, CanvasElement>
      viewports: Record<string, BoardViewportState>
      activeBoardId: string
    },
    syncBoardId?: string
  ) => {
    // Keep comments consistent with boards/elements (drop comments of
    // deleted boards, refresh positions of attached comments)
    const currentComments = get().comments
    const comments = commentService.reconcileComments(
      currentComments,
      state.boards,
      state.elements as unknown as Record<string, AttachableElement>
    )
    if (comments !== currentComments) set({ comments })

    saveStoredData({
      version: 1,
      boards: state.boards,
      elements: state.elements,
      viewports: state.viewports,
      activeBoardId: state.activeBoardId,
      comments,
    })

    // Cloud sync diffs the whole workspace, so every change (boards,
    // elements, deletions, undo/redo) is picked up regardless of board.
    void syncBoardId
    if (syncService.isActive()) {
      syncService.scheduleSync()
    }
  }

  // Helper to push a snapshot onto the undo stack
  const pushHistory = (
    elements: Record<string, CanvasElement>,
    boards: Record<string, Board>,
    comments: CommentsMap = get().comments
  ) => {
    const { past } = get()
    const newPast = [...past, { elements, boards, comments }]
    if (newPast.length > MAX_HISTORY) newPast.shift()
    return {
      past: newPast,
      future: [], // Clear redo stack on new action
    }
  }

  return {
    boards: initialData.boards,
    elements: initialData.elements,
    activeBoardId: initialData.activeBoardId,
    viewports: initialData.viewports,

    selectedElementIds: [],
    selectedConnectorId: null,
    connectionMode: false,
    connectingState: null,
    isTemplatePickerOpen: false,
    templatePickerPosition: null,
    templatePickerTargetBoardId: null,
    previewingTemplateId: null,
    previewOriginalElements: null,
    highlightedElementId: null,
    panX: currentViewport.panX,
    panY: currentViewport.panY,
    zoom: currentViewport.zoom,

    // Custom Templates ("Your templates")
    customTemplates: loadCustomTemplatesFromStorage(),

    // Trash (30-day retention)
    trash: loadTrash(),

    // Freehand Drawing Mode
    isDrawingMode: false,

    // Board Comments
    comments: initialData.comments ?? {},
    currentUser: getLocalUser(),
    commentPlacementMode: false,
    commentDraft: null,
    selectedCommentId: null,
    highlightedCommentId: null,
    collapsedCommentIds: [],

    // Cloud Sync & Multi-User State
    cloudSyncStatus: 'local',
    activeWorkspaceId: null,
    switchingWorkspaceName: null,
    setSwitchingWorkspaceName: (name) => set({ switchingWorkspaceName: name }),

    // Access Control & Role State
    activeRole: 'owner',
    workspaceAccess: 'owner',
    adminViewing: false,
    // A "Can view" member stays read-only whatever previews are toggled
    setActiveRole: (role) => set({ activeRole: get().workspaceAccess === 'viewer' ? 'viewer' : role }),
    canCurrentUserEdit: () => {
      const { activeRole, isTemplatePickerOpen, previewingTemplateId } = get()
      if (isTemplatePickerOpen && previewingTemplateId !== null) return false
      return activeRole === 'owner' || activeRole === 'editor'
    },

    past: [],
    future: [],
    smartGuides: null,
    setSmartGuides: (smartGuides) => set({ smartGuides }),

    // Selectors
    getActiveBoard: () => {
      const { boards, activeBoardId } = get()
      return boards[activeBoardId]
    },

    getActiveElements: () => {
      const { elements, activeBoardId } = get()
      // Return elements belonging to this board that are placed directly on the canvas (parentId === null)
      return Object.values(elements).filter(
        (el) => el.boardId === activeBoardId && el.parentId === null
      )
    },

    getColumnChildren: (columnId: string) => {
      const { elements } = get()
      // Canonical relationship: elements whose parentId equals columnId
      return Object.values(elements)
        .filter((el) => el.parentId === columnId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    },

    canUndo: () => get().past.length > 0,
    canRedo: () => get().future.length > 0,

    // Actions
    addElement: (type, canvasX, canvasY, content = {}, parentId = null, targetIndex) => {
      if (!get().canCurrentUserEdit()) return ''
      const { elements, boards, activeBoardId, viewports } = get()
      const now = Date.now()
      const id = generateId(type)

      const snapped = snapPoint(canvasX, canvasY)
      const currentElements = Object.values(elements).filter((el) => el.boardId === activeBoardId)
      const maxZIndex = currentElements.reduce((max, el) => Math.max(max, el.zIndex), 0)

      const defaultDims: Record<ElementType, { width: number; height: number }> = {
        note: { width: 240, height: 140 },
        link: { width: 240, height: 220 },
        todo: { width: 240, height: 160 },
        column: { width: 260, height: 380 },
        board: { width: 200, height: 130 },
        image: { width: 240, height: 180 },
        draw: { width: 300, height: 200 },
        line: { width: 180, height: 40 },
        sketch: { width: 300, height: 240 },
        color: { width: 160, height: 180 },
        document: { width: 300, height: 420 },
        audio: { width: 280, height: 150 },
        video: { width: 320, height: 220 },
        map: { width: 300, height: 240 },
        heading: { width: 360, height: 60 },
        table: { width: 360, height: 150 },
        file: { width: 260, height: 200 },
      }

      const dims = defaultDims[type] || { width: 200, height: 130 }

      const defaultContent: Record<ElementType, any> = {
        note: {
          text: '<p>New note</p>',
          backgroundColor: '#fffde6',
          fontSize: 'medium',
        },
        link: {
          url: '',
          title: '',
          description: '',
        },
        todo: {
          title: 'To-do List',
          tasks: [
            { id: generateId('task'), text: 'First task', done: false },
            { id: generateId('task'), text: 'Second task', done: false },
          ],
        },
        column: {
          title: 'New Column',
          color: '#ffffff',
        },
        board: {
          title: 'Untitled Board',
          childBoardId: generateId('board'),
          headerColor: '#d3abb4',
          cardCount: 0,
        },
        image: {
          imageUrl: '',
          caption: '',
        },
        draw: {
          points: [],
          strokeColor: '#1b2536',
          strokeWidth: 2,
        },
        line: {
          strokeColor: '#1b2536',
          arrowDirection: 'forward',
        },
        sketch: { strokes: [], viewWidth: 300, viewHeight: 200 },
        color: { hex: '#5882F8', name: 'Untitled colour' },
        document: { title: 'Untitled document', html: '', appearance: 'card' },
        audio: { title: '', url: '' },
        video: { title: '', url: '' },
        map: { query: '' },
        heading: { text: 'Heading', size: 'large' },
        table: {
          rows: [
            ['Column 1', 'Column 2', 'Column 3'],
            ['Row 1', '', ''],
            ['Row 2', '', ''],
          ],
          headerRow: true,
        },
        file: { fileName: 'File', mimeType: 'application/octet-stream', size: 0 },
      }

      const updatedElements = { ...elements }

      let order: number | undefined = undefined
      if (parentId) {
        const existingChildren = Object.values(elements)
          .filter((el) => el.parentId === parentId)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

        const insertIdx =
          typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= existingChildren.length
            ? targetIndex
            : existingChildren.length

        order = insertIdx

        existingChildren.forEach((child, idx) => {
          if (idx >= insertIdx) {
            updatedElements[child.id] = {
              ...child,
              order: idx + 1,
              updatedAt: now,
            }
          }
        })
      }

      const newElement: CanvasElement = {
        id,
        type,
        boardId: activeBoardId,
        parentId,
        order,
        x: snapped.x,
        y: snapped.y,
        width: dims.width,
        height: dims.height,
        zIndex: maxZIndex + 1,
        createdAt: now,
        updatedAt: now,
        content: {
          ...defaultContent[type],
          ...(type === 'board' ? { headerColor: pickBoardColor(elements), icon: pickBoardIcon(elements) } : {}),
          // Who made the card, for the "Created by" line in its menu
          createdBy: get().currentUser.id,
          createdByName: get().currentUser.name,
          ...content,
        },
      } as CanvasElement

      updatedElements[id] = newElement
      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        selectedElementIds: [id],
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })

      triggerWebhook('card_created', { id, type, boardId: activeBoardId })

      return id
    },

    updateElement: (id, updates, commitToHistory = true) => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports } = get()
      const target = elements[id]
      if (!target) return

      const updated: CanvasElement = {
        ...target,
        ...updates,
        updatedAt: Date.now(),
      } as CanvasElement

      const updatedElements = { ...elements, [id]: updated }
      const historyUpdate = commitToHistory ? pushHistory(elements, boards) : {}

      set({
        elements: updatedElements,
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })

      triggerWebhook('card_updated', { id, updates, boardId: activeBoardId })
    },

    deleteElement: (id) => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports, selectedElementIds, selectedConnectorId, trash } = get()
      if (!elements[id]) return

      const updatedElements = { ...elements }
      const elementToDelete = updatedElements[id]
      const elementsToTrash: CanvasElement[] = [elementToDelete]
      delete updatedElements[id]

      // Also clean up any children where parentId === id (e.g. elements inside a deleted column)
      Object.keys(updatedElements).forEach((key) => {
        if (updatedElements[key].parentId === id) {
          elementsToTrash.push(updatedElements[key])
          delete updatedElements[key]
        }
      })

      // Also clean up any connectors that reference this element as source or target
      Object.keys(updatedElements).forEach((key) => {
        const el = updatedElements[key]
        if (el.type === 'line' && (el.content.sourceId === id || el.content.targetId === id)) {
          delete updatedElements[key]
        }
      })

      // Add deleted elements to 30-day trash
      const now = Date.now()
      const updatedTrash = { ...trash }
      elementsToTrash.forEach((el) => {
        updatedTrash[el.id] = {
          id: el.id,
          element: el,
          deletedAt: now,
          boardId: el.boardId || activeBoardId,
          boardTitle: boards[el.boardId || activeBoardId]?.title || 'Board',
        }
      })
      commitTrash(updatedTrash, elementsToTrash.map((el) => updatedTrash[el.id]), [])

      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        trash: updatedTrash,
        selectedElementIds: selectedElementIds.filter((selId) => selId !== id),
        selectedConnectorId: selectedConnectorId === id ? null : selectedConnectorId,
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })

      triggerWebhook('card_deleted', { id, boardId: activeBoardId })
    },

    deleteSelectedElements: () => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports, selectedElementIds, selectedConnectorId, trash } = get()
      if (selectedElementIds.length === 0 && !selectedConnectorId) return

      const updatedElements = { ...elements }
      const elementsToTrash: CanvasElement[] = []

      // 1. Delete selected connector if any
      if (selectedConnectorId && updatedElements[selectedConnectorId]) {
        delete updatedElements[selectedConnectorId]
      }

      // 2. Delete selected elements and any associated column children or connectors
      selectedElementIds.forEach((id) => {
        if (updatedElements[id]) {
          elementsToTrash.push(updatedElements[id])
          delete updatedElements[id]
        }
        Object.keys(updatedElements).forEach((key) => {
          if (!updatedElements[key]) return
          if (updatedElements[key].parentId === id) {
            elementsToTrash.push(updatedElements[key])
            delete updatedElements[key]
            return
          }
          const el = updatedElements[key]
          if (el.type === 'line' && (el.content.sourceId === id || el.content.targetId === id)) {
            delete updatedElements[key]
          }
        })
      })

      // Add to 30-day trash
      const now = Date.now()
      const updatedTrash = { ...trash }
      elementsToTrash.forEach((el) => {
        updatedTrash[el.id] = {
          id: el.id,
          element: el,
          deletedAt: now,
          boardId: el.boardId || activeBoardId,
          boardTitle: boards[el.boardId || activeBoardId]?.title || 'Board',
        }
      })
      commitTrash(updatedTrash, elementsToTrash.map((el) => updatedTrash[el.id]), [])

      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        trash: updatedTrash,
        selectedElementIds: [],
        selectedConnectorId: null,
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })
    },

    restoreFromTrash: (id: string) => {
      const { trash, elements, boards, activeBoardId, viewports } = get()
      const item = trash[id]
      if (!item) return

      const updatedTrash = { ...trash }
      delete updatedTrash[id]
      commitTrash(updatedTrash, [], [id])

      const targetBoardId = (item.boardId && boards[item.boardId]) ? item.boardId : activeBoardId
      const restoredElement: CanvasElement = {
        ...item.element,
        boardId: targetBoardId,
        parentId: (item.element.parentId && elements[item.element.parentId]) ? item.element.parentId : null,
      }

      const updatedElements = {
        ...elements,
        [id]: restoredElement,
      }

      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        trash: updatedTrash,
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })

      triggerWebhook('card_created', { id, element: restoredElement, boardId: targetBoardId })
    },

    permanentlyDeleteFromTrash: (id: string) => {
      const { trash } = get()
      if (!trash[id]) return
      const updatedTrash = { ...trash }
      delete updatedTrash[id]
      commitTrash(updatedTrash, [], [id])
      set({ trash: updatedTrash })
      releaseCardFiles([trash[id].element])
    },

    emptyTrash: () => {
      const { trash } = get()
      commitTrash({}, [], Object.keys(trash))
      set({ trash: {} })
      releaseCardFiles(Object.values(trash).map((item) => item.element))
    },

    refreshTrash: async () => {
      const workspaceId = get().activeWorkspaceId
      if (!syncService.isActive() || !workspaceId) return
      const cloud = await fetchCloudTrash(workspaceId)
      if (!cloud || get().activeWorkspaceId !== workspaceId) return
      const now = Date.now()
      const items: Record<string, TrashItem> = {}
      const expired: TrashItem[] = []
      for (const item of cloud) {
        if (now - item.deletedAt > THIRTY_DAYS_MS) expired.push(item)
        else items[item.id] = item
      }

      // Items this browser kept for this workspace before the shared Trash
      const local = loadTrash()
      const boardIds = new Set(Object.keys(get().boards))
      const mine = Object.values(local).filter((i) => (boardIds.has(i.boardId) || boardIds.has(i.element?.boardId)) && !items[i.id])
      if (mine.length > 0 && (await addToCloudTrash(workspaceId, mine, get().currentUser))) {
        for (const i of mine) {
          items[i.id] = i
          delete local[i.id]
        }
        saveTrash(local)
      }

      // Older than 30 days: gone for good, files released
      if (expired.length > 0) {
        void removeFromCloudTrash(expired.map((i) => i.id))
        releaseCardFiles(expired.map((i) => i.element))
      }
      if (get().activeWorkspaceId === workspaceId) set({ trash: items })
    },

    moveElement: (id, x, y, commitToHistory = false, beforeElements) => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports } = get()
      const target = elements[id]
      if (!target) return

      // Dropped cards stay exactly where released; grid snapping pulled them onto neighbours across small gaps
      const finalCoords = commitToHistory ? { x: Math.round(x), y: Math.round(y) } : { x, y }

      const updated: CanvasElement = {
        ...target,
        x: finalCoords.x,
        y: finalCoords.y,
        updatedAt: Date.now(),
      }

      const updatedElements = { ...elements, [id]: updated }

      if (commitToHistory) {
        // Group drag into single undo entry on commit using pre-drag snapshot when provided
        const historyUpdate = pushHistory(beforeElements ?? elements, boards)
        set({
          elements: updatedElements,
          ...historyUpdate,
        })
        persistState({
          boards,
          elements: updatedElements,
          viewports,
          activeBoardId,
        })
      } else {
        // Uncommitted smooth drag (no history / no localStorage churn)
        set({ elements: updatedElements })
      }
    },

    moveElements: (moves, commitToHistory = false, beforeElements) => {
      if (!get().canCurrentUserEdit() || moves.length === 0) return
      const { elements, boards, activeBoardId, viewports } = get()
      const updatedElements = { ...elements }
      const now = Date.now()
      let changed = false

      for (const m of moves) {
        const target = updatedElements[m.id]
        if (!target) continue
        const x = commitToHistory ? Math.round(m.x) : m.x
        const y = commitToHistory ? Math.round(m.y) : m.y
        updatedElements[m.id] = {
          ...target,
          x,
          y,
          updatedAt: now,
        }
        changed = true
      }
      if (!changed) return

      if (commitToHistory) {
        const historyUpdate = pushHistory(beforeElements ?? elements, boards)
        set({
          elements: updatedElements,
          ...historyUpdate,
        })
        persistState({
          boards,
          elements: updatedElements,
          viewports,
          activeBoardId,
        })
      } else {
        set({ elements: updatedElements })
      }
    },

    nudgeElements: (moves) => {
      if (!get().canCurrentUserEdit() || moves.length === 0) return
      const { elements, boards, activeBoardId, viewports } = get()
      const updatedElements = { ...elements }
      const now = Date.now()
      for (const m of moves) {
        const el = updatedElements[m.id]
        if (el && Number.isFinite(m.y)) updatedElements[m.id] = { ...el, y: m.y, updatedAt: now }
      }
      set({ elements: updatedElements })
      persistState({ boards, elements: updatedElements, viewports, activeBoardId })
    },

    resizeElement: (id, width, height, commitToHistory = false, beforeElements) => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports } = get()
      const target = elements[id]
      if (!target) return

      const isDoc = target.type === 'document'
      const isFile = target.type === 'file'
      const isNote = target.type === 'note'
      const isVideo = target.type === 'video'
      const isImage = target.type === 'image'
      const isPreviewFile =
        isFile && /\.(pdf|docx?|txt|md|csv|xlsx?|pptx?)$/i.test((target.content as { fileName?: string }).fileName || '')
      const minW = isDoc || isFile ? 140 : isVideo ? 220 : isNote ? 180 : isImage ? 160 : 60
      const maxW = isDoc || isFile || isNote ? 960 : isVideo ? 960 : isImage ? Infinity : 1200
      const minH = isDoc || isPreviewFile || isFile ? 120 : isVideo ? 160 : isImage ? 120 : isNote ? 80 : 60
      const maxH = isDoc || isFile || isNote ? 960 : isVideo ? 760 : isImage ? Infinity : 1200

      const clampW = (v: number) => Math.min(Math.max(v, minW), maxW)
      const clampH = (v: number) => Math.min(Math.max(v, minH), maxH)

      const isProportionalFile = isFile && /\.(pdf|pptx?)$/i.test((target.content as { fileName?: string }).fileName || '')
      const preserveRatio = isImage || isProportionalFile
      const finalW = commitToHistory ? clampW(preserveRatio ? Math.round(width) : snapToGrid(width)) : clampW(width)
      const finalH = commitToHistory ? clampH(preserveRatio ? Math.round(height) : snapToGrid(height)) : clampH(height)

      const updated: CanvasElement = {
        ...target,
        width: finalW,
        height: finalH,
        updatedAt: Date.now(),
      }

      const updatedElements = { ...elements, [id]: updated }

      if (commitToHistory) {
        const historyUpdate = pushHistory(beforeElements ?? elements, boards)
        set({
          elements: updatedElements,
          ...historyUpdate,
        })
        persistState({
          boards,
          elements: updatedElements,
          viewports,
          activeBoardId,
        })
      } else {
        set({ elements: updatedElements })
      }
    },

    duplicateElement: (id) => {
      if (!get().canCurrentUserEdit()) return null
      const { elements, boards, activeBoardId, viewports } = get()
      const source = elements[id]
      if (!source) return null

      const newId = generateId(source.type)
      const now = Date.now()

      // Clone content cleanly
      const clonedContent = JSON.parse(JSON.stringify(source.content))
      // The copy is made by whoever duplicates it
      clonedContent.createdBy = get().currentUser.id
      clonedContent.createdByName = get().currentUser.name

      const currentElements = Object.values(elements).filter((el) => el.boardId === activeBoardId)
      const maxZIndex = currentElements.reduce((max, el) => Math.max(max, el.zIndex), 0)

      const clone: CanvasElement = {
        ...source,
        id: newId,
        x: source.x + 60,
        y: source.y + 60,
        zIndex: maxZIndex + 1,
        createdAt: now,
        updatedAt: now,
        content: clonedContent,
      }

      const updatedElements = { ...elements, [newId]: clone }
      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        selectedElementIds: [newId],
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })

      return newId
    },

    selectElement: (id, multiSelect = false) => {
      const { selectedElementIds } = get()
      if (multiSelect) {
        if (selectedElementIds.includes(id)) {
          set({
            selectedElementIds: selectedElementIds.filter((selId) => selId !== id),
            selectedConnectorId: null,
          })
        } else {
          set({
            selectedElementIds: [...selectedElementIds, id],
            selectedConnectorId: null,
          })
        }
      } else {
        set({
          selectedElementIds: [id],
          selectedConnectorId: null,
        })
      }
    },

    selectMultipleElements: (ids) => {
      set({ selectedElementIds: ids, selectedConnectorId: null })
    },

    clearSelection: () => {
      set({
        selectedElementIds: [],
        selectedConnectorId: null,
        connectingState: null,
        connectionMode: false,
        selectedCommentId: null,
      })
    },

    setActiveBoard: (boardId) => {
      if (boardId === get().activeBoardId) return

      // Leaving a board while a template is previewed on it: keep what is on
      // screen, exactly as shown (with its example content), instead of
      // throwing it away. Any other open picker just closes.
      {
        const s = get()
        if (s.isTemplatePickerOpen) {
          const target = s.templatePickerTargetBoardId || s.activeBoardId
          const previewed = s.previewingTemplateId
          if (previewed && previewed !== 'empty' && target === s.activeBoardId && s.canCurrentUserEdit()) {
            s.commitTemplate(target, previewed, { keepExampleContent: true })
          } else {
            s.closeTemplatePicker()
          }
        }
      }

      const { boards, activeBoardId, panX, panY, zoom, viewports, elements } = get()

      // Save current board viewport
      const updatedViewports = {
        ...viewports,
        [activeBoardId]: { panX, panY, zoom },
      }

      const nextViewport = updatedViewports[boardId] || { panX: 0, panY: 0, zoom: 1 }

      set({
        activeBoardId: boardId,
        viewports: updatedViewports,
        panX: nextViewport.panX,
        panY: nextViewport.panY,
        zoom: nextViewport.zoom,
        selectedElementIds: [],
        selectedCommentId: null,
        commentDraft: null,
        commentPlacementMode: false,
      })

      persistState({
        boards,
        elements,
        viewports: updatedViewports,
        activeBoardId: boardId,
      })
    },

    moveElementIntoColumn: (elementId, columnId, targetIndex) => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports } = get()
      const element = elements[elementId]
      const column = elements[columnId]
      if (!element || !column || column.type !== 'column') return
      if (elementId === columnId) return
      // Columns cannot go inside columns (boards can, as in Milanote)
      if (element.type === 'column' || element.type === 'line') return

      const updatedElements = { ...elements }
      const now = Date.now()

      // 1. If element came from an existing column, re-index remaining children of that column
      const oldParentId = element.parentId
      if (oldParentId && oldParentId !== columnId) {
        const remainingOldChildren = Object.values(elements)
          .filter((el) => el.parentId === oldParentId && el.id !== elementId)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        remainingOldChildren.forEach((child, idx) => {
          updatedElements[child.id] = { ...child, order: idx, updatedAt: now }
        })
      }

      // 2. Get existing children in target column (excluding element if it was already in column)
      const targetChildren = Object.values(elements)
        .filter((el) => el.parentId === columnId && el.id !== elementId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

      const insertIdx =
        typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= targetChildren.length
          ? targetIndex
          : targetChildren.length

      targetChildren.splice(insertIdx, 0, element)

      // 3. Re-index all children of target column
      targetChildren.forEach((child, idx) => {
        updatedElements[child.id] = {
          ...child,
          parentId: columnId,
          order: idx,
          updatedAt: now,
        }
      })

      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        selectedElementIds: [elementId],
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })
    },

    applyRemoteChanges: (next, fallbackBoardId) => {
      const state = get()
      // What the cloud changed: every board/card whose object differs
      const elIds = new Set([...Object.keys(state.elements), ...Object.keys(next.elements)])
      const changedEls = [...elIds].filter((id) => state.elements[id] !== next.elements[id])
      const boardIds = new Set([...Object.keys(state.boards), ...Object.keys(next.boards)])
      const changedBoards = [...boardIds].filter((id) => state.boards[id] !== next.boards[id])
      if (changedEls.length === 0 && changedBoards.length === 0) return

      const patch = (snap: HistorySnapshot): HistorySnapshot => {
        const elements = { ...snap.elements }
        for (const id of changedEls) {
          if (next.elements[id]) elements[id] = next.elements[id]
          else delete elements[id]
        }
        const boards = { ...snap.boards }
        for (const id of changedBoards) {
          if (next.boards[id]) boards[id] = next.boards[id]
          else delete boards[id]
        }
        return { ...snap, elements, boards }
      }

      const viewports = { ...state.viewports }
      for (const id of Object.keys(next.boards)) {
        if (!viewports[id]) viewports[id] = { panX: 0, panY: 0, zoom: 1 }
      }
      const activeOk = !!next.boards[state.activeBoardId]
      const fallback =
        (fallbackBoardId && next.boards[fallbackBoardId] ? fallbackBoardId : null) ??
        Object.values(next.boards).find((b) => !b.parentId)?.id ??
        Object.keys(next.boards)[0]

      set({
        boards: next.boards,
        elements: next.elements,
        viewports,
        selectedElementIds: state.selectedElementIds.filter((id) => next.elements[id]),
        past: state.past.map(patch),
        future: state.future.map(patch),
        ...(activeOk || !fallback ? {} : { activeBoardId: fallback }),
      })
    },

    attachCloudFile: (id, cloudAssetId, storagePath) => {
      const { elements, boards, activeBoardId, viewports, past, future, workspaceAccess } = get()
      const el = elements[id]
      if (!el || workspaceAccess === 'viewer') return false
      const link = (e: CanvasElement): CanvasElement =>
        ({ ...e, content: { ...(e.content as object), cloudAssetId, storagePath } }) as CanvasElement
      const updatedElements = { ...elements, [id]: { ...link(el), updatedAt: Date.now() } }
      // Undo/redo copies of the card keep the link too, so undo never strips it
      const patch = (snap: HistorySnapshot): HistorySnapshot =>
        snap.elements[id] ? { ...snap, elements: { ...snap.elements, [id]: link(snap.elements[id]) } } : snap
      set({ elements: updatedElements, past: past.map(patch), future: future.map(patch) })
      persistState({ boards, elements: updatedElements, viewports, activeBoardId })
      return true
    },

    groupIntoColumn: (ids) => {
      if (!get().canCurrentUserEdit()) return null
      const { elements, boards, activeBoardId, viewports } = get()
      const cards = ids
        .map((id) => elements[id])
        .filter(
          (el): el is CanvasElement =>
            !!el && el.boardId === activeBoardId && el.type !== 'column' && el.type !== 'line'
        )
      if (cards.length < 2) return null

      // Top to bottom, then left to right, as they sit on the board
      const ordered = [...cards].sort((a, b) => (Math.abs(a.y - b.y) > 30 ? a.y - b.y : a.x - b.x))
      const now = Date.now()
      const columnId = generateId('column')
      const minX = Math.min(...cards.map((c) => (c.parentId ? elements[c.parentId]?.x ?? c.x : c.x)))
      const minY = Math.min(...cards.map((c) => (c.parentId ? elements[c.parentId]?.y ?? c.y : c.y)))
      const pos = snapPoint(minX, minY)
      const maxZ = Object.values(elements)
        .filter((el) => el.boardId === activeBoardId)
        .reduce((m, el) => Math.max(m, el.zIndex), 0)

      const updatedElements = { ...elements }
      updatedElements[columnId] = {
        id: columnId,
        type: 'column',
        boardId: activeBoardId,
        parentId: null,
        x: pos.x,
        y: pos.y,
        width: 260,
        height: 380,
        zIndex: maxZ + 1,
        createdAt: now,
        updatedAt: now,
        content: { title: 'New Column', color: '#ffffff', createdBy: get().currentUser.id, createdByName: get().currentUser.name },
      } as unknown as CanvasElement

      // Cards taken out of other columns leave those columns tidy
      const movedIds = new Set(ordered.map((c) => c.id))
      const oldParents = new Set(ordered.map((c) => c.parentId).filter((p): p is string => !!p))
      for (const parentId of oldParents) {
        Object.values(elements)
          .filter((el) => el.parentId === parentId && !movedIds.has(el.id))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .forEach((child, idx) => {
            updatedElements[child.id] = { ...child, order: idx, updatedAt: now }
          })
      }

      ordered.forEach((card, idx) => {
        updatedElements[card.id] = { ...card, parentId: columnId, order: idx, updatedAt: now }
      })

      const historyUpdate = pushHistory(elements, boards)
      set({ elements: updatedElements, selectedElementIds: [columnId], selectedConnectorId: null, ...historyUpdate })
      persistState({ boards, elements: updatedElements, viewports, activeBoardId })
      triggerWebhook('card_created', { id: columnId, type: 'column', boardId: activeBoardId })
      return columnId
    },

    placeCards: (cards, at) => {
      if (!get().canCurrentUserEdit() || cards.length === 0) return []
      const { elements, boards, activeBoardId, viewports, currentUser } = get()
      const inSet = new Map(cards.map((c) => [c.id, c]))
      const newIds = new Map(cards.map((c) => [c.id, generateId(c.type)]))
      const now = Date.now()

      // Cards that are not inside a copied column: these get positions
      const roots = cards.filter((c) => c.type !== 'line' && !(c.parentId && inSet.has(c.parentId)))
      const toCanvas = !!at
      const minX = Math.min(...roots.map((c) => (c.parentId && elements[c.parentId] && toCanvas ? elements[c.parentId].x : c.x)))
      const minY = Math.min(...roots.map((c) => (c.parentId && elements[c.parentId] && toCanvas ? elements[c.parentId].y : c.y)))
      const target = at ? snapPoint(at.x, at.y) : null
      const dx = target ? target.x - minX : 60
      const dy = target ? target.y - minY : 60

      let z = Object.values(elements)
        .filter((el) => el.boardId === activeBoardId)
        .reduce((m, el) => Math.max(m, el.zIndex), 0)
      const updatedElements = { ...elements }
      const nextOrder = new Map<string, number>()
      const placed: string[] = []

      for (const src of [...cards].sort((a, b) => a.zIndex - b.zIndex)) {
        const id = newIds.get(src.id)!
        const content = JSON.parse(JSON.stringify(src.content)) as Record<string, unknown>
        content.createdBy = currentUser.id
        content.createdByName = currentUser.name
        let parentId: string | null = null
        let order = src.order
        let { x, y } = src

        if (src.type === 'line') {
          for (const key of ['sourceId', 'targetId', 'sourceElementId', 'targetElementId']) {
            const ref = content[key]
            if (typeof ref === 'string' && newIds.has(ref)) content[key] = newIds.get(ref)
          }
        } else if (src.parentId && inSet.has(src.parentId)) {
          parentId = newIds.get(src.parentId)!
        } else if (!toCanvas && src.parentId && elements[src.parentId]?.boardId === activeBoardId) {
          // Duplicating a card inside a column: the copy goes to the end of that column
          parentId = src.parentId
          const next =
            nextOrder.get(parentId) ??
            Object.values(updatedElements).filter((e) => e.parentId === parentId).reduce((m, e) => Math.max(m, (e.order ?? 0) + 1), 0)
          order = next
          nextOrder.set(parentId, next + 1)
        } else {
          const base = src.parentId && elements[src.parentId] ? elements[src.parentId] : src
          x = (toCanvas ? base.x : src.x) + dx
          y = (toCanvas ? base.y : src.y) + dy
          order = undefined
        }

        updatedElements[id] = {
          ...src,
          id,
          boardId: activeBoardId,
          parentId,
          order,
          x,
          y,
          zIndex: ++z,
          createdAt: now,
          updatedAt: now,
          content,
        } as unknown as CanvasElement
        if (src.type !== 'line' && !(src.parentId && inSet.has(src.parentId))) placed.push(id)
      }

      // A line is kept only when both of its ends were copied
      for (const src of cards) {
        if (src.type !== 'line') continue
        const c = updatedElements[newIds.get(src.id)!].content as { sourceId?: string; targetId?: string }
        if (!c.sourceId || !c.targetId || !updatedElements[c.sourceId] || !updatedElements[c.targetId]) {
          delete updatedElements[newIds.get(src.id)!]
        }
      }

      const historyUpdate = pushHistory(elements, boards)
      set({ elements: updatedElements, selectedElementIds: placed, selectedConnectorId: null, ...historyUpdate })
      persistState({ boards, elements: updatedElements, viewports, activeBoardId })
      triggerWebhook('card_created', { ids: placed, boardId: activeBoardId })
      return placed
    },

    addNotesAt: (notes, x, y, columnTitle) => {
      if (!get().canCurrentUserEdit() || notes.length === 0) return []
      const { elements, boards, activeBoardId, viewports, currentUser } = get()
      const now = Date.now()
      const pos = snapPoint(x, y)
      let z = Object.values(elements)
        .filter((el) => el.boardId === activeBoardId)
        .reduce((m, el) => Math.max(m, el.zIndex), 0)
      const creator = { createdBy: currentUser.id, createdByName: currentUser.name }
      const updatedElements = { ...elements }

      const columnId = notes.length > 1 ? generateId('column') : null
      if (columnId) {
        updatedElements[columnId] = {
          id: columnId,
          type: 'column',
          boardId: activeBoardId,
          parentId: null,
          x: pos.x,
          y: pos.y,
          width: 260,
          height: 380,
          zIndex: ++z,
          createdAt: now,
          updatedAt: now,
          content: { title: columnTitle || 'AI ideas', color: '#ffffff', ...creator },
        } as unknown as CanvasElement
      }
      const ids = notes.map((note, idx) => {
        const id = generateId('note')
        updatedElements[id] = {
          id,
          type: 'note',
          boardId: activeBoardId,
          parentId: columnId,
          order: columnId ? idx : undefined,
          x: pos.x,
          y: pos.y,
          width: 240,
          height: note.height,
          zIndex: ++z,
          createdAt: now,
          updatedAt: now,
          content: { text: note.html, backgroundColor: '#fffde6', fontSize: 'medium', ...creator },
        } as unknown as CanvasElement
        return id
      })

      const historyUpdate = pushHistory(elements, boards)
      set({ elements: updatedElements, selectedElementIds: [columnId ?? ids[0]], selectedConnectorId: null, ...historyUpdate })
      persistState({ boards, elements: updatedElements, viewports, activeBoardId })
      triggerWebhook('card_created', { id: columnId ?? ids[0], type: columnId ? 'column' : 'note', boardId: activeBoardId })
      return columnId ? [columnId, ...ids] : ids
    },

    connectWithLines: (ids) => {
      if (!get().canCurrentUserEdit()) return 0
      const { elements, boards, activeBoardId, viewports } = get()
      const cards = ids
        .map((id) => elements[id])
        .filter(
          (el): el is CanvasElement =>
            !!el && el.boardId === activeBoardId && el.parentId === null && el.type !== 'line'
        )
      if (cards.length < 2) return 0

      // Left to right (top to bottom when they are stacked), one line per pair
      const ordered = [...cards].sort((a, b) => (Math.abs(a.x - b.x) > 30 ? a.x - b.x : a.y - b.y))
      const lines = Object.values(elements).filter((el): el is LineElement => el.type === 'line')
      const joined = (a: string, b: string) =>
        lines.some(
          (l) =>
            (l.content.sourceId === a && l.content.targetId === b) ||
            (l.content.sourceId === b && l.content.targetId === a)
        )

      const now = Date.now()
      const updatedElements = { ...elements }
      let drawn = 0
      for (let i = 0; i < ordered.length - 1; i++) {
        const a = ordered[i].id
        const b = ordered[i + 1].id
        if (joined(a, b)) continue
        const id = generateId('line')
        updatedElements[id] = {
          id,
          type: 'line',
          boardId: activeBoardId,
          parentId: null,
          x: 0,
          y: 0,
          width: 0,
          height: 0,
          zIndex: 0,
          createdAt: now,
          updatedAt: now,
          content: {
            sourceId: a,
            targetId: b,
            sourceAnchor: 'auto',
            targetAnchor: 'auto',
            style: { stroke: '#1b2536', strokeWidth: 2, dash: 'solid', path: 'curved', arrowStart: false, arrowEnd: true },
            label: '',
          },
        } as LineElement
        drawn++
      }
      if (drawn === 0) return 0

      const historyUpdate = pushHistory(elements, boards)
      set({ elements: updatedElements, ...historyUpdate })
      persistState({ boards, elements: updatedElements, viewports, activeBoardId })
      return drawn
    },

    ungroupColumns: (columnIds) => {
      if (!get().canCurrentUserEdit()) return []
      const { elements, boards, activeBoardId, viewports } = get()
      const columns = columnIds.map((id) => elements[id]).filter((el) => el && el.type === 'column')
      if (columns.length === 0) return []

      const now = Date.now()
      const updatedElements = { ...elements }
      const released: string[] = []
      let maxZ = Object.values(elements)
        .filter((el) => el.boardId === activeBoardId)
        .reduce((m, el) => Math.max(m, el.zIndex), 0)

      for (const column of columns) {
        const children = Object.values(elements)
          .filter((el) => el.parentId === column.id)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        // Stacked where the column stood, one under the other
        let y = column.y
        for (const child of children) {
          const { order: _order, ...rest } = child
          updatedElements[child.id] = {
            ...rest,
            parentId: null,
            x: column.x,
            y,
            zIndex: ++maxZ,
            updatedAt: now,
          } as CanvasElement
          y += child.height + 20
          released.push(child.id)
        }
        delete updatedElements[column.id]
        // Lines to the column itself go with it
        for (const el of Object.values(elements)) {
          if (el.type === 'line' && (el.content.sourceId === column.id || el.content.targetId === column.id)) {
            delete updatedElements[el.id]
          }
        }
      }

      const historyUpdate = pushHistory(elements, boards)
      set({ elements: updatedElements, selectedElementIds: released, selectedConnectorId: null, ...historyUpdate })
      persistState({ boards, elements: updatedElements, viewports, activeBoardId })
      return released
    },

    removeLinesBetween: (ids) => {
      if (!get().canCurrentUserEdit()) return 0
      const { elements, boards, activeBoardId, viewports } = get()
      const chosen = new Set(ids)
      const lines = Object.values(elements).filter(
        (el): el is LineElement =>
          el.type === 'line' && chosen.has(el.content.sourceId) && chosen.has(el.content.targetId)
      )
      if (lines.length === 0) return 0
      const updatedElements = { ...elements }
      for (const l of lines) delete updatedElements[l.id]
      const historyUpdate = pushHistory(elements, boards)
      set({ elements: updatedElements, selectedConnectorId: null, ...historyUpdate })
      persistState({ boards, elements: updatedElements, viewports, activeBoardId })
      return lines.length
    },

    moveElementOutOfColumn: (elementId, newCanvasX, newCanvasY) => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports } = get()
      const element = elements[elementId]
      if (!element) return

      const updatedElements = { ...elements }
      const now = Date.now()
      const oldParentId = element.parentId

      // Re-index remaining children of old column
      if (oldParentId) {
        const remainingOldChildren = Object.values(elements)
          .filter((el) => el.parentId === oldParentId && el.id !== elementId)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        remainingOldChildren.forEach((child, idx) => {
          updatedElements[child.id] = { ...child, order: idx, updatedAt: now }
        })
      }

      const snapped = { x: Math.round(newCanvasX), y: Math.round(newCanvasY) }
      const currentElements = Object.values(elements).filter((el) => el.boardId === activeBoardId)
      const maxZIndex = currentElements.reduce((max, el) => Math.max(max, el.zIndex), 0)

      const isDocCard = element.type === 'document' && element.content?.appearance !== 'icon'
      updatedElements[elementId] = {
        ...element,
        parentId: null,
        order: undefined,
        x: snapped.x,
        y: snapped.y,
        width: isDocCard ? Math.max(element.width || 0, 360) : element.width,
        height: isDocCard ? Math.max(element.height || 0, 580) : element.height,
        zIndex: maxZIndex + 1,
        updatedAt: now,
      }

      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        selectedElementIds: [elementId],
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })
    },

    reorderColumnChild: (columnId, elementId, targetIndex) => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports } = get()
      const children = Object.values(elements)
        .filter((el) => el.parentId === columnId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

      const fromIndex = children.findIndex((c) => c.id === elementId)
      if (fromIndex === -1) return

      const updatedChildren = [...children]
      const [movedItem] = updatedChildren.splice(fromIndex, 1)
      const safeTargetIndex = Math.max(0, Math.min(targetIndex, updatedChildren.length))
      updatedChildren.splice(safeTargetIndex, 0, movedItem)

      const updatedElements = { ...elements }
      const now = Date.now()
      updatedChildren.forEach((child, idx) => {
        updatedElements[child.id] = {
          ...child,
          order: idx,
          updatedAt: now,
        }
      })

      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })
    },

    updateZIndex: (id, action) => {
      const { elements, boards, activeBoardId, viewports } = get()
      const target = elements[id]
      if (!target) return

      // Sibling elements on this board (sharing the same parent)
      const boardElements = Object.values(elements)
        .filter((el) => el.boardId === activeBoardId && el.parentId === target.parentId)
        .sort((a, b) => a.zIndex - b.zIndex)

      const currentIndex = boardElements.findIndex((el) => el.id === id)
      if (currentIndex === -1) return

      const updatedElements = { ...elements }

      if (action === 'bringToFront' || action === 'bringForward') {
        const maxZ = Math.max(...boardElements.map((e) => e.zIndex), 1)
        updatedElements[id] = { ...target, zIndex: maxZ + 1, updatedAt: Date.now() }
      } else if (action === 'sendToBack' || action === 'sendBackward') {
        boardElements.forEach((el) => {
          if (el.id !== id) {
            updatedElements[el.id] = { ...el, zIndex: Math.max(2, el.zIndex + 1) }
          }
        })
        updatedElements[id] = { ...target, zIndex: 1, updatedAt: Date.now() }
      }

      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })
    },

    setViewport: (panX, panY, zoom) => {
      set({ panX, panY, zoom })
    },

    undo: () => {
      if (!get().canCurrentUserEdit()) return
      const { past, future, elements, boards, activeBoardId, viewports } = get()
      if (past.length === 0) return

      const previous = past[past.length - 1]
      const newPast = past.slice(0, past.length - 1)
      const comments = get().comments
      const newFuture = [{ elements, boards, comments }, ...future]

      set({
        elements: previous.elements,
        boards: previous.boards,
        comments: previous.comments ?? comments,
        commentDraft: null,
        past: newPast,
        future: newFuture,
      })

      persistState({
        boards: previous.boards,
        elements: previous.elements,
        viewports,
        activeBoardId,
      })
    },

    redo: () => {
      if (!get().canCurrentUserEdit()) return
      const { past, future, elements, boards, activeBoardId, viewports } = get()
      if (future.length === 0) return

      const next = future[0]
      const newFuture = future.slice(1)
      const comments = get().comments
      const newPast = [...past, { elements, boards, comments }]

      set({
        elements: next.elements,
        boards: next.boards,
        comments: next.comments ?? comments,
        commentDraft: null,
        past: newPast,
        future: newFuture,
      })

      persistState({
        boards: next.boards,
        elements: next.elements,
        viewports,
        activeBoardId,
      })
    },

    // Connector Actions
    addConnector: (sourceId, targetId, options = {}) => {
      if (!get().canCurrentUserEdit()) return null
      const { elements, boards, activeBoardId, viewports } = get()
      if (sourceId === targetId) return null
      const source = elements[sourceId]
      const target = elements[targetId]
      if (!source || !target) return null

      // Prevent duplicate connectors between the exact same endpoints
      const existing = Object.values(elements).find(
        (el): el is LineElement =>
          el.type === 'line' &&
          ((el.content.sourceId === sourceId && el.content.targetId === targetId) ||
            (el.content.sourceId === targetId && el.content.targetId === sourceId))
      )
      if (existing) {
        set({ selectedConnectorId: existing.id, selectedElementIds: [], connectingState: null })
        return existing.id
      }

      const id = generateId('line')
      const now = Date.now()

      const newConnector: LineElement = {
        id,
        type: 'line',
        boardId: activeBoardId,
        parentId: null,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        zIndex: 0,
        createdAt: now,
        updatedAt: now,
        content: {
          sourceId,
          targetId,
          sourceAnchor: options.sourceAnchor || 'auto',
          targetAnchor: options.targetAnchor || 'auto',
          style: {
            stroke: options.style?.stroke || '#1b2536',
            strokeWidth: options.style?.strokeWidth || 2,
            dash: options.style?.dash || 'solid',
            path: options.style?.path || 'curved',
            arrowStart: options.style?.arrowStart ?? false,
            arrowEnd: options.style?.arrowEnd ?? true,
          },
          label: options.label || '',
        },
      }

      const updatedElements = { ...elements, [id]: newConnector }
      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        selectedConnectorId: id,
        selectedElementIds: [],
        connectingState: null,
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })

      triggerWebhook('card_created', { id, type: 'line', boardId: activeBoardId })

      return id
    },

    updateConnector: (id, updates, commitToHistory = true) => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports } = get()
      const target = elements[id]
      if (!target || target.type !== 'line') return

      const updated: LineElement = {
        ...target,
        updatedAt: Date.now(),
        content: {
          ...target.content,
          ...updates,
          style: {
            ...target.content.style,
            ...(updates.style || {}),
          },
        },
      }

      const updatedElements = { ...elements, [id]: updated }
      const historyUpdate = commitToHistory ? pushHistory(elements, boards) : {}

      set({
        elements: updatedElements,
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })
    },

    deleteConnector: (id) => {
      if (!get().canCurrentUserEdit()) return
      const { elements, boards, activeBoardId, viewports, selectedConnectorId } = get()
      if (!elements[id]) return

      const updatedElements = { ...elements }
      delete updatedElements[id]

      const historyUpdate = pushHistory(elements, boards)

      set({
        elements: updatedElements,
        selectedConnectorId: selectedConnectorId === id ? null : selectedConnectorId,
        ...historyUpdate,
      })

      persistState({
        boards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })
    },

    selectConnector: (id) => {
      set({
        selectedConnectorId: id,
        selectedElementIds: id ? [] : get().selectedElementIds,
      })
    },

    setConnectionMode: (active) => {
      set({
        connectionMode: active,
        connectingState: active ? get().connectingState : null,
      })
    },

    startConnecting: (sourceId, sourceAnchor, startX, startY) => {
      if (!get().canCurrentUserEdit()) return
      set({
        connectingState: {
          sourceId,
          sourceAnchor,
          startX,
          startY,
          currentX: startX,
          currentY: startY,
          targetId: null,
        },
        connectionMode: true,
        selectedConnectorId: null,
        selectedElementIds: [],
      })
    },

    updateConnecting: (currentX, currentY, targetId) => {
      const { connectingState } = get()
      if (!connectingState) return
      set({
        connectingState: {
          ...connectingState,
          currentX,
          currentY,
          targetId,
        },
      })
    },

    cancelConnecting: () => {
      set({ connectingState: null, connectionMode: false })
    },

    completeConnecting: (targetId, targetAnchor = 'auto') => {
      if (!get().canCurrentUserEdit()) return null
      const { connectingState, addConnector } = get()
      if (!connectingState) return null
      if (connectingState.sourceId === targetId) {
        set({ connectingState: null, connectionMode: false })
        return null
      }
      const newId = addConnector(connectingState.sourceId, targetId, {
        sourceAnchor: connectingState.sourceAnchor,
        targetAnchor,
      })
      set({ connectingState: null, connectionMode: false })
      return newId
    },

    // Board Management & Template UI Actions
    openTemplatePicker: (position, targetBoardId = null) => {
      set({
        isTemplatePickerOpen: true,
        templatePickerPosition: position ?? null,
        templatePickerTargetBoardId: targetBoardId,
        previewingTemplateId: null,
        previewOriginalElements: null,
      })
    },

    closeTemplatePicker: () => {
      const { previewOriginalElements } = get()
      set({
        isTemplatePickerOpen: false,
        templatePickerPosition: null,
        templatePickerTargetBoardId: null,
        previewingTemplateId: null,
        previewOriginalElements: null,
        ...(previewOriginalElements ? { elements: previewOriginalElements } : {}),
      })
    },

    previewTemplate: (boardId, templateId) => {
      const { elements, previewOriginalElements, boards, customTemplates } = get()
      const board = boards[boardId]
      if (!board) return

      const template =
        BOARD_TEMPLATES.find((t) => t.id === templateId) ||
        ALL_GALLERY_TEMPLATES.find((t) => t.id === templateId) ||
        customTemplates.find((t) => t.id === templateId)

      // Save baseline elements before any preview occurs
      const original = previewOriginalElements ?? { ...elements }

      // Elements not belonging to this board (stay untouched)
      const nonBoardElements = Object.fromEntries(
        Object.entries(original).filter(([_, el]) => el.boardId !== boardId)
      )

      if (!template || templateId === 'empty') {
        set({
          elements: nonBoardElements,
          previewingTemplateId: 'empty',
          previewOriginalElements: original,
        })
        return
      }

      // Generate the full template content with example content for live preview
      const generated = normalizeTemplateElements(template.generateContent(boardId))
      const previewElements = { ...nonBoardElements }
      generated.forEach((el) => {
        previewElements[el.id] = el
      })

      set({
        elements: previewElements,
        previewingTemplateId: templateId,
        previewOriginalElements: original,
      })
    },

    cancelTemplatePreview: () => {
      const { previewOriginalElements } = get()
      if (previewOriginalElements) {
        set({
          elements: previewOriginalElements,
          previewingTemplateId: null,
          previewOriginalElements: null,
        })
      }
    },

    commitTemplate: (boardId, templateId, options) => {
      const role = get().activeRole
      if (role !== 'owner' && role !== 'editor') return false
      const { boards, elements, previewOriginalElements, activeBoardId, viewports, customTemplates } = get()
      const board = boards[boardId]
      const template =
        BOARD_TEMPLATES.find((t) => t.id === templateId) ||
        ALL_GALLERY_TEMPLATES.find((t) => t.id === templateId) ||
        customTemplates.find((t) => t.id === templateId)
      if (!board || !template) return false

      const baseElements = previewOriginalElements ?? elements
      const nonBoardElements = Object.fromEntries(
        Object.entries(baseElements).filter(([_, el]) => el.boardId !== boardId)
      )

      const generated = template.id === 'empty' ? [] : normalizeTemplateElements(template.generateContent(boardId))
      const templateElements =
        options?.keepExampleContent === false ? stripExampleContent(generated) : generated

      const isDefaultTitle =
        board.title === 'Moodboard' ||
        board.title === 'Mood Board' ||
        board.title === 'New Board' ||
        board.title === 'Untitled Board'
      const newTitle = isDefaultTitle && template.id !== 'empty' ? template.title : board.title
      const now = Date.now()

      const updatedElements = { ...nonBoardElements }
      templateElements.forEach((el) => {
        updatedElements[el.id] = el
      })
      const cardCount = Object.values(updatedElements).filter(
        (e) => e.boardId === boardId && e.type !== 'line'
      ).length

      // Turn the grey "New Board" tile(s) into a regular board card
      Object.values(updatedElements).forEach((el) => {
        if (el.type === 'board' && el.content.childBoardId === boardId) {
          updatedElements[el.id] = {
            ...el,
            width: el.width,
            height: el.height,
            updatedAt: now,
            content: {
              ...el.content,
              title: newTitle,
              headerColor:
                template.id === 'empty'
                  ? el.content.headerColor
                  : pickBoardColor(updatedElements, template.headerColor, [el.id]),
              icon: el.content.icon || pickBoardIcon(updatedElements, [el.id]),
              templateId: template.id,
              cardCount,
              pendingTemplate: false,
            },
          }
        }
      })

      const updatedBoards: Record<string, Board> = {
        ...boards,
        [boardId]: {
          ...board,
          title: newTitle,
          slug: newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          updatedAt: now,
        },
      }
      // Boards the template places on this board need their own records
      for (const child of childBoardRecords(templateElements, updatedBoards, now)) {
        updatedBoards[child.id] = child
      }

      const historyUpdate = pushHistory(baseElements, boards)
      set({
        boards: updatedBoards,
        elements: updatedElements,
        isTemplatePickerOpen: false,
        templatePickerPosition: null,
        templatePickerTargetBoardId: null,
        previewingTemplateId: null,
        previewOriginalElements: null,
        ...historyUpdate,
      })
      persistState({ boards: updatedBoards, elements: updatedElements, viewports, activeBoardId })
      return true
    },

    applyTemplateToBoard: (boardId, templateId, options) => {
      return get().commitTemplate(boardId, templateId, options)
    },

    createBoard: (title, templateId = 'empty', parentId, canvasPosition, options) => {
      if (!get().canCurrentUserEdit()) return ''
      const { boards, elements, activeBoardId, panX, panY, zoom, viewports } = get()
      const now = Date.now()
      const newBoardId = generateId('board')
      const targetParentId = parentId !== undefined ? parentId : activeBoardId

      const boardTitle = title.trim() || 'Untitled Board'
      const newBoard: Board = {
        id: newBoardId,
        title: boardTitle,
        slug: boardTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        parentId: targetParentId,
        createdAt: now,
        updatedAt: now,
      }

      const updatedBoards = {
        ...boards,
        [newBoardId]: newBoard,
      }

      const updatedElements = { ...elements }

      // 1. Generate template elements inside the new board (none while the
      //    template is still to be chosen)
      const pendingTemplate = options?.pendingTemplate === true
      const template = pendingTemplate
        ? undefined
        : BOARD_TEMPLATES.find((t) => t.id === templateId) ||
          ALL_GALLERY_TEMPLATES.find((t) => t.id === templateId) ||
          get().customTemplates.find((t) => t.id === templateId)
      let templateElementCount = 0
      if (template) {
        const generated = normalizeTemplateElements(template.generateContent(newBoardId))
        const templateElements =
          options?.keepExampleContent === false ? stripExampleContent(generated) : generated
        templateElementCount = templateElements.length
        templateElements.forEach((el) => {
          updatedElements[el.id] = el
        })
        // Boards the template places on the new board need their own records
        for (const child of childBoardRecords(templateElements, updatedBoards, now)) {
          updatedBoards[child.id] = child
        }
      }

      // 2. If placed from an active parent board, create a board card on that canvas
      if (targetParentId) {
        const snappedPos = canvasPosition
          ? snapPoint(canvasPosition.x, canvasPosition.y)
          : snapPoint((-panX + 440) / zoom, (-panY + 220) / zoom)

        const boardCardId = generateId('elem-board')
        const currentElements = Object.values(elements).filter((el) => el.boardId === targetParentId)
        const maxZ = currentElements.reduce((m, e) => Math.max(m, e.zIndex), 0)

        updatedElements[boardCardId] = {
          id: boardCardId,
          boardId: targetParentId,
          type: 'board',
          parentId: null,
          x: snappedPos.x,
          y: snappedPos.y,
          width: 120,
          height: 150,
          zIndex: maxZ + 1,
          createdAt: now,
          updatedAt: now,
          content: {
            title: boardTitle,
            childBoardId: newBoardId,
            headerColor: pickBoardColor(updatedElements, template?.headerColor),
            icon: pickBoardIcon(updatedElements),
            cardCount: templateElementCount,
            templateId: pendingTemplate ? undefined : templateId,
            ...(pendingTemplate ? { pendingTemplate: true } : {}),
          },
        }
      }

      // 3. Viewport for the new board
      const updatedViewports = {
        ...viewports,
        [newBoardId]: { panX: 0, panY: 0, zoom: 1 },
      }

      const historyUpdate = pushHistory(elements, boards)

      set({
        boards: updatedBoards,
        elements: updatedElements,
        viewports: updatedViewports,
        isTemplatePickerOpen: false,
        templatePickerPosition: null,
        templatePickerTargetBoardId: null,
        ...historyUpdate,
      })

      persistState({
        boards: updatedBoards,
        elements: updatedElements,
        viewports: updatedViewports,
        activeBoardId,
      })

      return newBoardId
    },

    renameBoard: (boardId, newTitle) => {
      if (!get().canCurrentUserEdit()) return
      const { boards, elements, activeBoardId, viewports } = get()
      const board = boards[boardId]
      if (!board) return
      const trimmed = newTitle.trim() || 'Untitled Board'
      const updatedBoard = {
        ...board,
        title: trimmed,
        slug: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        updatedAt: Date.now(),
      }

      const updatedBoards = {
        ...boards,
        [boardId]: updatedBoard,
      }

      // Update any board card elements on any canvas referencing this child board
      const updatedElements = { ...elements }
      Object.values(elements).forEach((el) => {
        if (el.type === 'board' && el.content.childBoardId === boardId) {
          updatedElements[el.id] = {
            ...el,
            content: {
              ...el.content,
              title: trimmed,
            },
            updatedAt: Date.now(),
          }
        }
      })

      const historyUpdate = pushHistory(elements, boards)

      set({
        boards: updatedBoards,
        elements: updatedElements,
        ...historyUpdate,
      })

      persistState({
        boards: updatedBoards,
        elements: updatedElements,
        viewports,
        activeBoardId,
      })
    },

    duplicateBoard: (boardId, targetCanvasPosition) => {
      if (!get().canCurrentUserEdit()) return null
      const { boards, elements, activeBoardId, panX, panY, zoom, viewports } = get()
      const originalBoard = boards[boardId]
      if (!originalBoard) return null

      const now = Date.now()
      const newBoardId = generateId('board')
      const duplicateTitle = `${originalBoard.title} (Copy)`

      const newBoard: Board = {
        id: newBoardId,
        title: duplicateTitle,
        slug: duplicateTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        parentId: originalBoard.parentId,
        createdAt: now,
        updatedAt: now,
      }

      const updatedBoards = {
        ...boards,
        [newBoardId]: newBoard,
      }

      const updatedElements = { ...elements }

      // Gather elements belonging to source board
      const sourceElements = Object.values(elements).filter((el) => el.boardId === boardId)

      // Build ID remapping dictionary: oldId -> newId
      const idMap: Record<string, string> = {}
      sourceElements.forEach((el) => {
        idMap[el.id] = generateId(el.type)
      })

      // Duplicate elements with mapped IDs
      sourceElements.forEach((el) => {
        const newId = idMap[el.id]
        const remappedParentId = el.parentId && idMap[el.parentId] ? idMap[el.parentId] : el.parentId

        let remappedContent = { ...el.content }
        if (el.type === 'line') {
          remappedContent = {
            ...remappedContent,
            sourceId: idMap[el.content.sourceId] ?? el.content.sourceId,
            targetId: idMap[el.content.targetId] ?? el.content.targetId,
          }
        }

        updatedElements[newId] = {
          ...el,
          id: newId,
          boardId: newBoardId,
          parentId: remappedParentId,
          content: remappedContent,
          createdAt: now,
          updatedAt: now,
        } as CanvasElement
      })

      // If there is an existing board card on the current canvas referencing originalBoard, create duplicate board card
      const originalCard = Object.values(elements).find(
        (el) => el.boardId === activeBoardId && el.type === 'board' && el.content.childBoardId === boardId
      )

      if (originalCard || activeBoardId === originalBoard.parentId) {
        const snappedPos = targetCanvasPosition
          ? snapPoint(targetCanvasPosition.x, targetCanvasPosition.y)
          : originalCard
          ? snapPoint(originalCard.x + 60, originalCard.y + 60)
          : snapPoint((-panX + 500) / zoom, (-panY + 280) / zoom)

        const newCardId = generateId('elem-board')
        const currentElements = Object.values(elements).filter((el) => el.boardId === activeBoardId)
        const maxZ = currentElements.reduce((m, e) => Math.max(m, e.zIndex), 0)

        updatedElements[newCardId] = {
          id: newCardId,
          boardId: activeBoardId,
          type: 'board',
          parentId: null,
          x: snappedPos.x,
          y: snappedPos.y,
          width: 200,
          height: 130,
          zIndex: maxZ + 1,
          createdAt: now,
          updatedAt: now,
          content: {
            title: duplicateTitle,
            childBoardId: newBoardId,
            headerColor: pickBoardColor(updatedElements),
            icon: pickBoardIcon(updatedElements),
            cardCount: sourceElements.length,
          },
        }
      }

      const updatedViewports = {
        ...viewports,
        [newBoardId]: viewports[boardId] ? { ...viewports[boardId] } : { panX: 0, panY: 0, zoom: 1 },
      }

      const historyUpdate = pushHistory(elements, boards)

      set({
        boards: updatedBoards,
        elements: updatedElements,
        viewports: updatedViewports,
        ...historyUpdate,
      })

      persistState({
        boards: updatedBoards,
        elements: updatedElements,
        viewports: updatedViewports,
        activeBoardId,
      })

      return newBoardId
    },

    deleteBoard: (boardId) => {
      if (!get().canCurrentUserEdit()) return false

      const { boards, elements, activeBoardId, viewports, trash } = get()
      if (!boards[boardId]) return false

      // Prevent deleting the root board (local 'home' or the cloud workspace root)
      if (isRootBoard(boards, boardId) || !boards[boardId].parentId) {
        return false
      }

      // Collect all descendant boards recursively
      const getDescendants = (parentId: string): string[] => {
        const direct = Object.values(boards).filter((b) => b.parentId === parentId).map((b) => b.id)
        return direct.concat(direct.flatMap(getDescendants))
      }

      const boardsToDelete = new Set<string>([boardId, ...getDescendants(boardId)])

      // Remove boards and invalidate their cached thumbnails
      const updatedBoards = { ...boards }
      boardsToDelete.forEach((id) => {
        delete updatedBoards[id]
        invalidateBoardThumbnail(id)
      })

      // Remove all elements in these boards, plus any board cards linking to these boards
      const updatedElements = { ...elements }
      const elementsToTrash: CanvasElement[] = []
      Object.keys(updatedElements).forEach((elId) => {
        const el = updatedElements[elId]
        if (boardsToDelete.has(el.boardId)) {
          elementsToTrash.push(el)
          delete updatedElements[elId]
        } else if (el.type === 'board' && boardsToDelete.has(el.content.childBoardId)) {
          elementsToTrash.push(el)
          delete updatedElements[elId]
        }
      })

      // Cascade delete any connectors whose source or target elements were removed
      Object.keys(updatedElements).forEach((elId) => {
        const el = updatedElements[elId]
        if (el.type === 'line') {
          if (!updatedElements[el.content.sourceId] || !updatedElements[el.content.targetId]) {
            delete updatedElements[elId]
          }
        }
      })

      // Add to 30-day trash
      const now = Date.now()
      const updatedTrash = { ...trash }
      elementsToTrash.forEach((el) => {
        updatedTrash[el.id] = {
          id: el.id,
          element: el,
          deletedAt: now,
          boardId: el.boardId || activeBoardId,
          boardTitle: boards[el.boardId]?.title || 'Board',
        }
      })
      commitTrash(updatedTrash, elementsToTrash.map((el) => updatedTrash[el.id]), [])

      // Safe navigation if current board was deleted
      let nextActiveBoardId = activeBoardId
      if (boardsToDelete.has(activeBoardId)) {
        const parentId = boards[boardId]?.parentId
        nextActiveBoardId =
          parentId && updatedBoards[parentId] ? parentId : getRootBoardId(updatedBoards) ?? activeBoardId
      }

      const updatedViewports = { ...viewports }
      boardsToDelete.forEach((id) => {
        delete updatedViewports[id]
      })

      const historyUpdate = pushHistory(elements, boards)

      set({
        boards: updatedBoards,
        elements: updatedElements,
        trash: updatedTrash,
        viewports: updatedViewports,
        activeBoardId: nextActiveBoardId,
        selectedElementIds: [],
        selectedConnectorId: null,
        ...historyUpdate,
      })

      persistState({
        boards: updatedBoards,
        elements: updatedElements,
        viewports: updatedViewports,
        activeBoardId: nextActiveBoardId,
      })

      return true
    },

    getBoardHierarchy: (boardId) => {
      const { boards } = get()
      const hierarchy: Board[] = []
      let current: Board | undefined = boards[boardId]
      const visited = new Set<string>()

      while (current && !visited.has(current.id)) {
        visited.add(current.id)
        hierarchy.unshift(current)
        if (!current.parentId) break
        current = boards[current.parentId]
      }

      // If the hierarchy doesn't start at the root board, prepend the root
      const rootId = getRootBoardId(boards)
      if (rootId && hierarchy.length > 0 && hierarchy[0].id !== rootId) {
        hierarchy.unshift(boards[rootId])
      }

      return hierarchy
    },

    saveCurrentBoardAsTemplate: (boardId, customTitle, customDesc) => {
      const { boards, elements, customTemplates } = get()
      const board = boards[boardId]
      if (!board) return null

      const boardElements = Object.values(elements).filter((el) => el.boardId === boardId)
      const templateId = `custom-template-${generateId()}`
      const title = (customTitle || board.title || 'My Custom Template').trim()
      const description = (
        customDesc || `Custom template saved with ${boardElements.length} elements`
      ).trim()

      const serialized: SerializedCustomTemplate = {
        id: templateId,
        title,
        description,
        category: 'Your templates',
        headerColor: '#2563eb',
        iconName: 'Layout',
        createdAt: Date.now(),
        elements: boardElements,
      }

      const newTemplate = customTemplateToBoardTemplate(serialized)
      const updated = [newTemplate, ...customTemplates.filter((t) => t.id !== newTemplate.id)]
      set({ customTemplates: updated })
      saveCustomTemplatesToStorage(updated)
      return newTemplate
    },

    importCustomTemplate: (templateData) => {
      try {
        const data = typeof templateData === 'string' ? JSON.parse(templateData) : templateData
        if (!data || typeof data !== 'object') {
          return { success: false, error: 'Invalid template format: expected JSON object' }
        }

        let title = data.title || (data.board && data.board.title) || 'Imported Template'
        let description =
          data.description ||
          (data.board && data.board.description) ||
          'Imported custom template'
        let rawElements: CanvasElement[] = []

        if (Array.isArray(data)) {
          rawElements = data
        } else if (Array.isArray(data.elements)) {
          rawElements = data.elements
        } else if (data.elements && typeof data.elements === 'object') {
          rawElements = Object.values(data.elements)
        }

        if (rawElements.length === 0) {
          return { success: false, error: 'Template has no elements to import' }
        }

        const templateId = `custom-template-${generateId()}`
        const serialized: SerializedCustomTemplate = {
          id: templateId,
          title,
          description,
          category: 'Your templates',
          headerColor: data.headerColor || '#8b5cf6',
          iconName: 'Layout',
          createdAt: Date.now(),
          elements: rawElements,
        }

        const newTemplate = customTemplateToBoardTemplate(serialized)
        const { customTemplates } = get()
        const updated = [newTemplate, ...customTemplates.filter((t) => t.id !== newTemplate.id)]
        set({ customTemplates: updated })
        saveCustomTemplatesToStorage(updated)

        return { success: true, templateId: newTemplate.id }
      } catch (err: any) {
        return { success: false, error: err?.message || 'Failed to parse template JSON' }
      }
    },

    deleteCustomTemplate: (templateId) => {
      const { customTemplates } = get()
      const updated = customTemplates.filter((t) => t.id !== templateId)
      set({ customTemplates: updated })
      saveCustomTemplatesToStorage(updated)
      return true
    },

    setHighlightedElementId: (id) => {
      set({ highlightedElementId: id })
    },

    navigateToElement: (elementId) => {
      const { elements, boards, zoom } = get()

      if (highlightTimeout) {
        clearTimeout(highlightTimeout)
        highlightTimeout = null
      }

      let targetElementId = elementId
      if (targetElementId.startsWith('search-elem-')) {
        targetElementId = targetElementId.replace('search-elem-', '')
      }
      let targetBoardId = ''
      if (elementId.startsWith('search-board-')) {
        targetBoardId = elementId.replace('search-board-', '')
      }

      // Check if target is a board
      if (targetBoardId || boards[targetElementId]) {
        const boardId = targetBoardId || targetElementId
        // Find if any board card on canvas represents this board
        const boardCard = Object.values(elements).find(
          (el) => el.type === 'board' && (el.content as any)?.boardId === boardId
        )

        if (boardCard) {
          const parentBoardId = boardCard.boardId
          const currentZoom = get().viewports[parentBoardId]?.zoom || zoom || 1
          const { width: vpW, height: vpH } = getCanvasViewportDimensions()
          const cx = boardCard.x + boardCard.width / 2
          const cy = boardCard.y + boardCard.height / 2
          const panX = Math.round(vpW / 2 - cx * currentZoom)
          const panY = Math.round(vpH / 2 - cy * currentZoom)

          set((state) => ({
            activeBoardId: parentBoardId,
            selectedElementIds: [boardCard.id],
            selectedConnectorId: null,
            highlightedElementId: boardCard.id,
            panX,
            panY,
            viewports: {
              ...state.viewports,
              [parentBoardId]: { panX, panY, zoom: currentZoom },
            },
          }))

          highlightTimeout = setTimeout(() => {
            set({ highlightedElementId: null })
            highlightTimeout = null
          }, 1800)
          return
        }

        // Navigate inside board
        const savedVp = get().viewports[boardId] || { panX: 0, panY: 0, zoom: 1 }
        set({
          activeBoardId: boardId,
          selectedElementIds: [],
          selectedConnectorId: null,
          highlightedElementId: null,
          panX: savedVp.panX,
          panY: savedVp.panY,
          zoom: savedVp.zoom,
        })
        return
      }

      // Otherwise target is an element
      const el = elements[targetElementId]
      if (!el) return

      const elBoardId = el.boardId
      const currentZoom = get().viewports[elBoardId]?.zoom || zoom || 1
      const { width: vpW, height: vpH } = getCanvasViewportDimensions()

      let cx = el.x + el.width / 2
      let cy = el.y + el.height / 2

      if (el.parentId && elements[el.parentId]) {
        const parentCol = elements[el.parentId]
        cx = parentCol.x + parentCol.width / 2
        cy = parentCol.y + parentCol.height / 2
      } else if (el.type === 'line') {
        const lineContent = el.content as LineContent
        const src = lineContent?.sourceId ? elements[lineContent.sourceId] : null
        const tgt = lineContent?.targetId ? elements[lineContent.targetId] : null
        if (src && tgt) {
          cx = (src.x + src.width / 2 + (tgt.x + tgt.width / 2)) / 2
          cy = (src.y + src.height / 2 + (tgt.y + tgt.height / 2)) / 2
        }
      }

      const panX = Math.round(vpW / 2 - cx * currentZoom)
      const panY = Math.round(vpH / 2 - cy * currentZoom)

      set((state) => ({
        activeBoardId: elBoardId,
        selectedElementIds: el.type === 'line' ? [] : [el.id],
        selectedConnectorId: el.type === 'line' ? el.id : null,
        highlightedElementId: el.id,
        panX,
        panY,
        viewports: {
          ...state.viewports,
          [elBoardId]: { panX, panY, zoom: currentZoom },
        },
      }))

      highlightTimeout = setTimeout(() => {
        set({ highlightedElementId: null })
        highlightTimeout = null
      }, 1800)
    },

    importBoardPackage: async (pkg, targetParentBoardId) => {
      if (!get().canCurrentUserEdit()) {
        return {
          success: false,
          error: 'Read-only viewers cannot import boards.',
          warnings: [],
        }
      }

      const { boards, elements, viewports, activeBoardId } = get()

      const validation = validateBoardImportPackage(pkg)
      if (!validation.valid || !validation.pkg) {
        return {
          success: false,
          error: validation.errors.join('; '),
          warnings: validation.warnings,
        }
      }

      const parentBoardId = targetParentBoardId || activeBoardId || getRootBoardId(get().boards) || 'home'
      try {
        const remapped = await remapAndPrepareImport(
          validation.pkg,
          parentBoardId,
          boards
        )

        const historyUpdate = pushHistory(elements, boards)

        const updatedBoards = {
          ...boards,
          [remapped.newBoard.id]: remapped.newBoard,
        }

        const updatedElements = {
          ...elements,
          [remapped.boardCard.id]: remapped.boardCard,
        }
        remapped.newElements.forEach((el) => {
          updatedElements[el.id] = el
        })

        const updatedViewports = {
          ...viewports,
          [remapped.newBoard.id]: { panX: 0, panY: 0, zoom: 1 },
        }

        set({
          boards: updatedBoards,
          elements: updatedElements,
          viewports: updatedViewports,
          activeBoardId: remapped.newBoard.id,
          selectedElementIds: [],
          selectedConnectorId: null,
          highlightedElementId: null,
          panX: 0,
          panY: 0,
          zoom: 1,
          ...historyUpdate,
        })

        persistState({
          boards: updatedBoards,
          elements: updatedElements,
          viewports: updatedViewports,
          activeBoardId: remapped.newBoard.id,
        })

        return {
          success: true,
          boardId: remapped.newBoard.id,
          elementCount: remapped.newElements.length,
          warnings: remapped.warnings,
        }
      } catch (err: any) {
        return {
          success: false,
          error: err.message || 'Failed to import board package',
          warnings: validation.warnings,
        }
      }
    },

    importWorkspaceBackup: async (pkg, position) => {
      if (!get().canCurrentUserEdit()) {
        return { success: false, error: 'Read-only viewers cannot import.' }
      }
      const check = validateWorkspaceBackup(pkg)
      if (!check.valid) return { success: false, error: check.errors.join(' ') }

      // 1. Restore stored files (images, audio, video, documents) on this device
      const assetMap: Record<string, { assetId: string; url: string }> = {}
      for (const [oldId, asset] of Object.entries(pkg.assets || {})) {
        try {
          const blob = base64ToBlob(asset.base64, asset.mimeType)
          const saved = await saveMediaBlob(blob, asset.fileName)
          assetMap[oldId] = { assetId: saved.assetId, url: saved.objectUrl }
        } catch {
          // The card is kept; it shows as a missing file
        }
      }

      const { boards, elements, viewports, activeBoardId, panX, panY, zoom } = get()
      const owner = pkg.owner?.name?.trim()
      let title = owner ? `${owner}'s workspace` : 'Imported workspace'
      const taken = new Set(Object.values(boards).map((b) => b.title.toLowerCase()))
      for (let n = 2; taken.has(title.toLowerCase()); n++) {
        title = `${owner ? `${owner}'s workspace` : 'Imported workspace'} (${n})`
      }
      const at = position ?? snapPoint((-panX + 440) / zoom, (-panY + 220) / zoom)
      const plan = planWorkspaceImport(pkg, {
        targetBoardId: activeBoardId,
        position: at,
        title,
        newId: () => generateId(),
        assetMap,
      })

      // The tile sits above everything already on this board
      const maxZ = Object.values(elements)
        .filter((el) => el.boardId === activeBoardId)
        .reduce((m, el) => Math.max(m, el.zIndex), 0)
      const historyUpdate = pushHistory(elements, boards)
      const updatedBoards = { ...boards }
      const updatedViewports = { ...viewports }
      for (const b of plan.boards) {
        updatedBoards[b.id] = b
        updatedViewports[b.id] = { panX: 0, panY: 0, zoom: 1 }
      }
      const updatedElements = { ...elements }
      for (const el of plan.elements) {
        updatedElements[el.id] = el.id === plan.cardId ? { ...el, zIndex: maxZ + 1 } : el
      }

      set({
        boards: updatedBoards,
        elements: updatedElements,
        viewports: updatedViewports,
        selectedElementIds: [plan.cardId],
        selectedConnectorId: null,
        ...historyUpdate,
      })
      persistState({ boards: updatedBoards, elements: updatedElements, viewports: updatedViewports, activeBoardId })

      return {
        success: true,
        boardId: plan.rootBoardId,
        boards: plan.stats.boards,
        cards: plan.stats.cards,
        files: Object.keys(assetMap).length,
      }
    },

    // ------------------------------------------------------------------
    // Freehand Drawing Mode
    // ------------------------------------------------------------------
    setDrawingMode: (active) => {
      set({
        isDrawingMode: active,
        connectionMode: false,
        connectingState: null,
        commentPlacementMode: false,
        commentDraft: null,
        selectedElementIds: active ? [] : get().selectedElementIds,
      })
    },

    // ------------------------------------------------------------------
    // Board Comments (rules live in commentService; these are thin wrappers)
    // ------------------------------------------------------------------
    setCurrentUser: (user) => {
      const local = getLocalUser()
      const nextUser = user ?? local
      const { currentUser, comments } = get()
      if (
        nextUser.id === currentUser.id &&
        nextUser.name === currentUser.name &&
        nextUser.avatarUrl === currentUser.avatarUrl
      ) {
        return
      }
      // Comments written offline on this browser are taken over once, by the
      // first account that signs in here. Later accounts (e.g. someone else
      // on a shared computer) cannot claim them.
      const claimOwner = getLocalUserClaim()
      const mayClaim = !!user && (claimOwner === null || claimOwner === user.id)
      const claimed = mayClaim ? commentService.claimLocalComments(comments, local.id, nextUser) : comments
      if (mayClaim && claimOwner === null && claimed !== comments) setLocalUserClaim(nextUser.id)
      set({ currentUser: nextUser, comments: claimed })
      if (claimed !== comments) {
        const { boards, elements, viewports, activeBoardId } = get()
        persistState({ boards, elements, viewports, activeBoardId })
      }
    },

    getCommentPermissionContext: () => ({ role: get().activeRole, userId: get().currentUser.id }),

    setCommentPlacementMode: (active) => {
      if (active && !commentService.canCreateComments(get().getCommentPermissionContext())) return
      set({
        commentPlacementMode: active,
        commentDraft: active ? null : get().commentDraft,
        connectionMode: false,
        connectingState: null,
      })
    },

    startCommentDraft: (x, y, targetElementId = null) => {
      const { activeBoardId, elements } = get()
      if (!commentService.canCreateComments(get().getCommentPermissionContext())) return false
      if (!Number.isFinite(x) || !Number.isFinite(y)) return false
      const target = targetElementId ? (elements[targetElementId] as unknown as AttachableElement) : null
      const draft = commentService.createDraft(activeBoardId, x, y, target)

      // Keep the whole draft card on screen (its Post/Cancel buttons must be
      // reachable, e.g. on a phone after tapping near the right edge)
      const { panX, panY, zoom } = get()
      const { width, height } = getCanvasViewportDimensions()
      const cardW = COMMENT_CARD_WIDTH * zoom
      const cardH = 190 * zoom
      const margin = 12
      const sx = draft.x * zoom + panX
      const sy = draft.y * zoom + panY
      let dx = 0
      let dy = 0
      if (sx + cardW > width - margin) dx = width - margin - (sx + cardW)
      if (sx + dx < margin) dx = margin - sx
      if (sy + cardH > height - margin) dy = height - margin - (sy + cardH)
      if (sy + dy < margin) dy = margin - sy

      set({
        commentDraft: draft,
        commentPlacementMode: false,
        selectedCommentId: null,
        selectedElementIds: [],
        ...(dx || dy ? { panX: panX + dx, panY: panY + dy } : {}),
      })
      return true
    },

    cancelCommentDraft: () => set({ commentDraft: null, commentPlacementMode: false }),

    postCommentDraft: (text) => {
      const { commentDraft, comments, currentUser, boards, elements, viewports, activeBoardId } = get()
      // No draft means it was already posted (double submit) or cancelled
      if (!commentDraft) return { ok: false, error: 'There is no comment to post.' }
      const res = commentService.createComment(
        comments,
        commentDraft,
        text,
        currentUser,
        get().getCommentPermissionContext(),
        { now: Date.now(), newId: () => generateId('comment') }
      )
      if (!res.ok) return res
      set({
        comments: res.comments,
        commentDraft: null,
        commentPlacementMode: false,
        selectedCommentId: res.id ?? null,
        ...pushHistory(elements, boards, comments),
      })
      persistState({ boards, elements, viewports, activeBoardId })
      return { ok: true, id: res.id }
    },

    editComment: (id, text) => {
      const { comments, boards, elements, viewports, activeBoardId } = get()
      const res = commentService.editComment(comments, id, text, get().getCommentPermissionContext(), Date.now())
      if (!res.ok) return res
      if (res.comments === comments) return { ok: true, id }
      set({ comments: res.comments, ...pushHistory(elements, boards, comments) })
      persistState({ boards, elements, viewports, activeBoardId })
      return { ok: true, id }
    },

    deleteComment: (id) => {
      const { comments, boards, elements, viewports, activeBoardId, selectedCommentId } = get()
      const res = commentService.deleteComment(comments, id, get().getCommentPermissionContext())
      if (!res.ok) return res
      set({
        comments: res.comments,
        selectedCommentId: selectedCommentId === id ? null : selectedCommentId,
        ...pushHistory(elements, boards, comments),
      })
      persistState({ boards, elements, viewports, activeBoardId })
      return { ok: true, id }
    },

    moveComment: (id, x, y) => {
      const { comments, boards, elements, viewports, activeBoardId } = get()
      const res = commentService.moveComment(
        comments,
        id,
        x,
        y,
        elements as unknown as Record<string, AttachableElement>,
        get().getCommentPermissionContext()
      )
      if (!res.ok) return
      set({ comments: res.comments })
      persistState({ boards, elements, viewports, activeBoardId })
    },

    commitCommentMove: (id, before) => {
      const { comments, boards, elements } = get()
      const current = comments[id]
      if (!current || (current.x === before.x && current.y === before.y)) return
      // Undo restores the comment to where the drag started
      set(pushHistory(elements, boards, { ...comments, [id]: before }))
    },

    addReply: (commentId, text) => {
      const { comments, currentUser, boards, elements, viewports, activeBoardId, collapsedCommentIds } = get()
      const res = commentService.addReply(
        comments,
        commentId,
        text,
        currentUser,
        get().getCommentPermissionContext(),
        { now: Date.now(), newId: () => generateId('reply') }
      )
      if (!res.ok) return res
      set({
        comments: res.comments,
        collapsedCommentIds: collapsedCommentIds.filter((c) => c !== commentId),
        ...pushHistory(elements, boards, comments),
      })
      persistState({ boards, elements, viewports, activeBoardId })
      return { ok: true, id: res.id }
    },

    editReply: (commentId, replyId, text) => {
      const { comments, boards, elements, viewports, activeBoardId } = get()
      const res = commentService.editReply(
        comments,
        commentId,
        replyId,
        text,
        get().getCommentPermissionContext(),
        Date.now()
      )
      if (!res.ok) return res
      if (res.comments === comments) return { ok: true, id: replyId }
      set({ comments: res.comments, ...pushHistory(elements, boards, comments) })
      persistState({ boards, elements, viewports, activeBoardId })
      return { ok: true, id: replyId }
    },

    deleteReply: (commentId, replyId) => {
      const { comments, boards, elements, viewports, activeBoardId } = get()
      const res = commentService.deleteReply(comments, commentId, replyId, get().getCommentPermissionContext())
      if (!res.ok) return res
      set({ comments: res.comments, ...pushHistory(elements, boards, comments) })
      persistState({ boards, elements, viewports, activeBoardId })
      return { ok: true, id: replyId }
    },

    selectComment: (id) => {
      set({ selectedCommentId: id, ...(id ? { selectedElementIds: [], selectedConnectorId: null } : {}) })
    },

    focusComment: (id) => {
      const comment = get().comments[id]
      if (!comment) return
      if (comment.boardId !== get().activeBoardId) {
        if (!get().boards[comment.boardId]) return
        get().setActiveBoard(comment.boardId)
      }
      const pos = commentService.resolveCommentPosition(
        comment,
        get().elements as unknown as Record<string, AttachableElement>
      )
      const { width, height } = getCanvasViewportDimensions()
      const zoom = get().zoom
      set({
        panX: width / 2 - (pos.x + COMMENT_CARD_WIDTH / 2) * zoom,
        panY: height / 3 - pos.y * zoom,
        selectedCommentId: id,
        selectedElementIds: [],
        highlightedCommentId: id,
        collapsedCommentIds: get().collapsedCommentIds.filter((c) => c !== id),
      })
      setTimeout(() => {
        if (get().highlightedCommentId === id) set({ highlightedCommentId: null })
      }, 2200)
    },

    toggleCommentCollapsed: (id, collapsed) => {
      const list = get().collapsedCommentIds
      const isCollapsed = list.includes(id)
      const target = collapsed ?? !isCollapsed
      if (target === isCollapsed) return
      set({ collapsedCommentIds: target ? [...list, id] : list.filter((c) => c !== id) })
    },

    // Cloud Sync & Multi-User Actions
    setCloudSyncStatus: (status) => set({ cloudSyncStatus: status }),

    syncBoardChanges: (_boardId: string) => {
      // The sync service diffs the whole workspace; the board id is not needed.
      syncService.scheduleSync()
    },

    saveBoardToCloud: async (_boardId: string) => {
      if (!syncService.isActive()) return false
      return syncService.flush()
    },

    loadWorkspaceFromCloud: async (workspaceId: string, prefetchedBoards?: DbBoard[]) => {
      if (!isSupabaseConfigured()) return false
      set({ cloudSyncStatus: 'syncing' })
      try {
        let dbBoards = prefetchedBoards
        if (!dbBoards) {
          const res = await getWorkspaceBoards(workspaceId)
          if (!res.success) {
            console.error('[MilanoteStore] Failed to load workspace boards:', res.error)
            set({ cloudSyncStatus: 'error' })
            return false
          }
          dbBoards = res.boards
        }

        const newBoards: Record<string, Board> = {}
        const newElements: Record<string, CanvasElement> = {}
        const newViewports: Record<string, BoardViewportState> = {}

        // Every board's cards in a few requests, not one request per board,
        // alongside this user's role in the workspace
        const [elRes, accessInfo] = await Promise.all([
          getElementsForBoards(dbBoards.map((b) => b.id)),
          getMyWorkspaceAccess(workspaceId, get().currentUser.id),
        ])
        const access = accessInfo.access
        if (!elRes.success) {
          console.error('[MilanoteStore] Failed to load workspace cards:', elRes.error)
          set({ cloudSyncStatus: 'error' })
          return false
        }
        elRes.elements.forEach((el) => {
          newElements[el.id] = dbElementToCanvasElement(el)
        })

        for (const b of dbBoards) {
          newBoards[b.id] = {
            id: b.id,
            title: b.title,
            slug: b.slug || b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            parentId: b.parent_id,
            createdAt: b.created_at ? new Date(b.created_at).getTime() : Date.now(),
            updatedAt: b.updated_at ? new Date(b.updated_at).getTime() : Date.now(),
          }
          newViewports[b.id] = { panX: 0, panY: 0, zoom: 1 }
        }

        // What the cloud holds right now becomes the sync baseline
        const confirmed = { boards: { ...newBoards }, elements: { ...newElements } }

        // Boards that never had an icon (they showed their first letter, so
        // e.g. every "Moodboard" looked the same) get one of their own. Set
        // after the baseline, so the next sync saves it; chosen icons stay.
        if (access !== 'viewer') {
          for (const el of Object.values(newElements)) {
            if (el.type === 'board' && !el.content.icon) {
              newElements[el.id] = { ...el, content: { ...el.content, icon: pickBoardIcon(newElements) } } as CanvasElement
            }
          }
        }

        // A new workspace has no boards yet: create its root board. It is
        // not in the baseline, so the first sync writes it to the cloud.
        if (Object.keys(newBoards).length === 0) {
          const now = Date.now()
          const rootId = generateId('board')
          newBoards[rootId] = { id: rootId, title: 'Home', slug: 'home', parentId: null, createdAt: now, updatedAt: now }
          newViewports[rootId] = { panX: 0, panY: 0, zoom: 1 }
          // A view-only member cannot save it: show it without syncing it
          if (access === 'viewer') confirmed.boards[rootId] = newBoards[rootId]
        }

        // Back on the board this workspace was last on (e.g. after a reload)
        const remembered = typeof window !== 'undefined' ? lastBoardFor(workspaceId) : null
        const activeBoardId =
          remembered && newBoards[remembered] ? remembered : getRootBoardId(newBoards) ?? Object.keys(newBoards)[0]

        // Each board's zoom and position as it was left in this browser
        if (typeof window !== 'undefined') {
          for (const [id, v] of Object.entries(savedViews())) if (newBoards[id]) newViewports[id] = v
        }
        const view = newViewports[activeBoardId] ?? { panX: 0, panY: 0, zoom: 1 }

        set({
          boards: newBoards,
          elements: newElements,
          viewports: newViewports,
          activeBoardId,
          panX: view.panX,
          panY: view.panY,
          zoom: view.zoom,
          activeWorkspaceId: workspaceId,
          workspaceAccess: access,
          activeRole: access,
          adminViewing: accessInfo.adminOnly,
          cloudSyncStatus: 'synced',
          comments: {},
          commentDraft: null,
          commentPlacementMode: false,
          selectedCommentId: null,
          selectedElementIds: [],
          selectedConnectorId: null,
          past: [],
          future: [],
        })
        // Super admins edit other people's workspaces by default; the audit log records it once per session
        if (accessInfo.adminOnly && access === 'editor') {
          let logged = false
          try {
            logged = sessionStorage.getItem(`sm-admin-edit-logged:${workspaceId}`) === '1'
            sessionStorage.setItem(`sm-admin-edit-logged:${workspaceId}`, '1')
          } catch {}
          if (!logged) {
            void fetch('/api/admin/edit-access', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ workspaceId, on: true }),
            }).catch(() => {})
          }
        }

        syncService.startSession(workspaceId, confirmed, () => ({
          boards: get().boards,
          elements: get().elements,
        }))
        // The workspace's shared Trash (stays this browser's Trash until its SQL is run)
        void get().refreshTrash()

        persistState({
          boards: newBoards,
          elements: newElements,
          viewports: newViewports,
          activeBoardId,
        })

        return true
      } catch (err) {
        console.error('[MilanoteStore] Failed to load workspace from cloud:', err)
        set({ cloudSyncStatus: 'error' })
        return false
      }
    },

    migrateLocalWorkspace: async (
      userId: string,
      userEmail?: string,
      onProgress?: (p: MigrationProgress) => void
    ) => {
      set({ cloudSyncStatus: 'syncing' })
      try {
        const result = await executeMigration(userId, userEmail, onProgress)
        if (result.success) {
          set({ cloudSyncStatus: 'synced' })
        } else {
          set({ cloudSyncStatus: 'error' })
        }
        return result
      } catch (err: any) {
        set({ cloudSyncStatus: 'error' })
        return {
          success: false,
          migratedBoards: 0,
          migratedElements: 0,
          migratedAssets: 0,
          idMappings: {},
          warnings: [],
          error: err.message || 'Migration failed unexpectedly',
        }
      }
    },

    resetDemoData: () => {
      // Stop cloud sync first: otherwise the next diff would read the demo
      // data as "every cloud board was deleted".
      syncService.endSession()
      const fresh = clearStoredData()
      set({
        cloudSyncStatus: 'local',
        activeWorkspaceId: null,
        boards: fresh.boards,
        elements: fresh.elements,
        activeBoardId: fresh.activeBoardId,
        viewports: fresh.viewports,
        comments: fresh.comments ?? {},
        commentDraft: null,
        commentPlacementMode: false,
        selectedCommentId: null,
        selectedElementIds: [],
        past: [],
        future: [],
        panX: 0,
        panY: 0,
        zoom: 1,
      })
    },
  }
})

if (typeof window !== 'undefined') {
  syncService.subscribeStatus((status) => {
    if (useCanvasStore.getState().cloudSyncStatus !== 'local') {
      useCanvasStore.setState({ cloudSyncStatus: status })
    }
  })
}
