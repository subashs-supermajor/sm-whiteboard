'use client'

import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Trash2, Inbox } from 'lucide-react'
import { ElementType, BoardElement, NoteElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { TrashModal } from '@/components/trash/TrashModal'
import { importDroppedFiles } from '@/lib/dropImport'
import { BoardContextSidebar } from './BoardContextSidebar'
import { ElementContextSidebar } from './ElementContextSidebar'
import { NoteTextSidebar } from './NoteTextSidebar'
import { useActiveNoteEditor } from '@/lib/activeNoteEditor'
import {
  NoteIcon,
  LinkIcon,
  TodoIcon,
  LineIcon,
  BoardIcon,
  ColumnIcon,
  MoreIcon,
  AddImageIcon,
  UploadIcon,
  DrawIcon,
  SketchIcon,
  ColorIcon,
  DocumentIcon,
  AudioIcon,
  MapIcon,
  VideoIcon,
  HeadingIcon,
  TableIcon,
  CommentIcon,
} from './ToolIcons'
import { usePreferences, ALL_TOOLBAR_TOOLS } from '@/lib/preferences'
import { useT } from '@/lib/i18n'

interface ToolbarProps {
  trashCount?: number
  unsortedCount?: number
}

type ToolType = ElementType | 'upload' | 'comment'

interface ToolDefinition {
  type: ToolType
  label: string
  /** Tooltip text; defaults to "Add <label>" */
  tooltip?: string
  icon: React.ComponentType<{ className?: string }>
}

/** Every tool, keyed by type */
export const TOOL_DEFS: Record<string, ToolDefinition> = {
  note: { type: 'note', label: 'Note', tooltip: 'Drag me', icon: NoteIcon },
  link: { type: 'link', label: 'Link', tooltip: 'Drag me', icon: LinkIcon },
  todo: { type: 'todo', label: 'To-do', tooltip: 'Drag me', icon: TodoIcon },
  line: { type: 'line', label: 'Line', tooltip: 'Drag me', icon: LineIcon },
  board: { type: 'board', label: 'Board', tooltip: 'Drag me', icon: BoardIcon },
  column: { type: 'column', label: 'Column', tooltip: 'Drag me', icon: ColumnIcon },
  comment: { type: 'comment', label: 'Comment', tooltip: 'Add comment', icon: CommentIcon },
  table: { type: 'table', label: 'Table', tooltip: 'Drag me', icon: TableIcon },
  sketch: { type: 'sketch', label: 'Sketch', tooltip: 'Drag me', icon: SketchIcon },
  color: { type: 'color', label: 'Color', tooltip: 'Drag me', icon: ColorIcon },
  document: { type: 'document', label: 'Document', tooltip: 'Drag me', icon: DocumentIcon },
  audio: { type: 'audio', label: 'Audio', tooltip: 'Drag me', icon: AudioIcon },
  map: { type: 'map', label: 'Map', tooltip: 'Drag me', icon: MapIcon },
  video: { type: 'video', label: 'Video', tooltip: 'Drag me', icon: VideoIcon },
  heading: { type: 'heading', label: 'Heading', tooltip: 'Drag me', icon: HeadingIcon },
  image: { type: 'image', label: 'Add image', tooltip: 'Drag to add image', icon: AddImageIcon },
  upload: { type: 'upload', label: 'Upload', tooltip: 'Upload files', icon: UploadIcon },
  draw: { type: 'draw', label: 'Draw', tooltip: 'Draw mode', icon: DrawIcon },
}

/** Shown below the divider when chosen in Settings → Toolbar options */
const BOTTOM_GROUP = new Set(['image', 'upload', 'draw'])

export function Toolbar({ trashCount: propTrashCount, unsortedCount = 0 }: ToolbarProps) {
  const storeTrash = useCanvasStore((s) => s.trash)
  const trashCount = propTrashCount !== undefined ? propTrashCount : Object.keys(storeTrash || {}).length
  const selectedElementIds = useCanvasStore((s) => s.selectedElementIds)
  const panX = useCanvasStore((s) => s.panX)
  const panY = useCanvasStore((s) => s.panY)
  const zoom = useCanvasStore((s) => s.zoom)
  const canCurrentUserEdit = useCanvasStore((s) => s.canCurrentUserEdit)
  // Subscribe to the role itself: the function above is a stable reference,
  // so without this the component would not re-render when the role changes.
  useCanvasStore((s) => s.activeRole)
  const canEdit = canCurrentUserEdit()
  const commentPlacementMode = useCanvasStore((s) => s.commentPlacementMode)
  const isDrawingMode = useCanvasStore((s) => s.isDrawingMode)
  const t = useT()
  // Settings → Toolbar options: chosen tools in the toolbar, the rest under "More"
  const toolbarTools = usePreferences((s) => s.prefs.toolbarTools)
  const shown = toolbarTools.map((type) => TOOL_DEFS[type]).filter(Boolean)
  const topTools = shown.filter((tool) => !BOTTOM_GROUP.has(tool.type))
  const bottomTools = shown.filter((tool) => BOTTOM_GROUP.has(tool.type))
  const moreTools = ALL_TOOLBAR_TOOLS.filter((type) => !toolbarTools.includes(type)).map((type) => TOOL_DEFS[type])
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null)
  const [dragMeTooltip, setDragMeTooltip] = useState<string | null>(null)
  // Where the tool that owns the open bubble sits on screen. The icon list
  // scrolls (overflow hidden), so bubbles are drawn in a fixed layer instead.
  const [tipAnchor, setTipAnchor] = useState<{ type: string; top: number; left: number } | null>(null)
  const anchorFrom = (type: string, el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    setTipAnchor({ type, top: r.top + r.height / 2, left: r.right + 6 })
  }
  const dragMeTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const [isTrashOpen, setIsTrashOpen] = useState(false)
  const [isUnsortedOpen, setIsUnsortedOpen] = useState(false)
  const uploadInputRef = useRef<HTMLInputElement>(null)

  // "More" panel (rendered with fixed positioning so the scrolling tool list cannot clip it)
  const [moreOpen, setMoreOpen] = useState(false)
  const [morePos, setMorePos] = useState<{ left: number; top: number } | null>(null)
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const morePanelRef = useRef<HTMLDivElement>(null)

  const toggleMore = () => {
    if (moreOpen) {
      setMoreOpen(false)
      return
    }
    const rect = moreButtonRef.current?.getBoundingClientRect()
    if (rect) {
      const panelHeight = 300
      const top = Math.max(8, Math.min(rect.top + rect.height / 2 - 70, window.innerHeight - panelHeight - 8))
      setMorePos({ left: rect.right + 10, top })
    }
    setMoreOpen(true)
  }

  useEffect(() => {
    if (!moreOpen) return
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (morePanelRef.current?.contains(t) || moreButtonRef.current?.contains(t)) return
      setMoreOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false)
    }
    const onResize = () => setMoreOpen(false)
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [moreOpen])

  useEffect(() => {
    if (!canEdit) setMoreOpen(false)
  }, [canEdit])

  useEffect(() => {
    if (!dragMeTooltip) return
    const onDismiss = () => {
      if (dragMeTimeoutRef.current) clearTimeout(dragMeTimeoutRef.current)
      setDragMeTooltip(null)
    }
    const timer = setTimeout(() => {
      window.addEventListener('pointerdown', onDismiss)
      window.addEventListener('keydown', onDismiss)
    }, 20)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', onDismiss)
      window.removeEventListener('keydown', onDismiss)
    }
  }, [dragMeTooltip])

  const viewCenter = () => ({ x: (-panX + 500) / zoom, y: (-panY + 300) / zoom })

  const handleDragStart = (e: React.DragEvent, type: ToolType) => {
    if (!canEdit) {
      e.preventDefault()
      return
    }
    if (dragMeTimeoutRef.current) clearTimeout(dragMeTimeoutRef.current)
    setDragMeTooltip(null)
    const resolved = type === 'upload' ? 'image' : type
    e.dataTransfer.setData('application/milanote-tool', resolved)
    e.dataTransfer.effectAllowed = 'copy'
  }

  const DRAGGABLE_ELEMENT_TOOLS = new Set<ToolType>([
    'note',
    'link',
    'todo',
    'line',
    'board',
    'column',
    'image',
    'sketch',
    'color',
    'document',
    'audio',
    'map',
    'video',
    'heading',
    'table',
    'comment',
  ])

  // Fingers cannot drag a tool onto the board, so a tap adds it in the middle
  // of the view instead (a mouse click still shows the "Drag me" hint)
  const lastPointerTypeRef = useRef<string>('mouse')
  const addToolAtCenter = (type: ToolType) => {
    const state = useCanvasStore.getState()
    const rect = document.querySelector('main')?.getBoundingClientRect()
    const w = rect?.width ?? window.innerWidth
    const h = rect?.height ?? window.innerHeight
    const x = (w / 2 - state.panX) / state.zoom - 120
    const y = (h / 2 - state.panY) / state.zoom - 70
    if (type === 'line') {
      state.setConnectionMode(true)
    } else if (type === 'board') {
      const suggest = usePreferences.getState().prefs.showTemplateSuggestions
      state.createBoard(suggest ? 'Moodboard' : 'Untitled board', 'empty', undefined, { x, y }, suggest ? { pendingTemplate: true } : undefined)
    } else {
      state.addElement(type as ElementType, x, y)
    }
  }

  const handleClickTool = (type: ToolType) => {
    if (!canEdit) return

    if (lastPointerTypeRef.current !== 'mouse' && DRAGGABLE_ELEMENT_TOOLS.has(type) && type !== 'comment') {
      addToolAtCenter(type)
      setMoreOpen(false)
      return
    }

    // Elements are created ONLY by dragging and dropping onto the canvas; clicking displays "Drag me"
    if (DRAGGABLE_ELEMENT_TOOLS.has(type) && type !== 'comment') {
      if (dragMeTimeoutRef.current) clearTimeout(dragMeTimeoutRef.current)
      setDragMeTooltip(type)
      dragMeTimeoutRef.current = setTimeout(() => {
        setDragMeTooltip(null)
      }, 2500)
      return
    }

    if (type === 'comment') {
      const state = useCanvasStore.getState()
      if (state.commentPlacementMode) {
        state.setCommentPlacementMode(false)
        return
      }
      // Selected card: automatically pin comment to that card directly
      if (selectedElementIds.length >= 1) {
        const el = state.elements[selectedElementIds[0]]
        if (el) {
          state.startCommentDraft(el.x + el.width + 16, el.y + 16, el.id)
          return
        }
      }
      // Otherwise: click a spot on the canvas (or a card) to place it
      state.setCommentPlacementMode(true)
      return
    }

    if (type === 'draw') {
      const state = useCanvasStore.getState()
      state.setDrawingMode(!state.isDrawingMode)
      return
    }

    if (type === 'upload') {
      uploadInputRef.current?.click()
      return
    }
  }

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return
    const { x, y } = viewCenter()
    await importDroppedFiles(files, x, y)
    e.target.value = ''
  }

  const renderTool = (tool: ToolDefinition) => {
    const Icon = tool.icon
    const isActive = (tool.type === 'comment' && commentPlacementMode) || (tool.type === 'draw' && isDrawingMode)
    const tooltip = t(tool.tooltip ?? `Drag to add ${tool.label.toLowerCase()}`)
    return (
      <div
        key={tool.type}
        className="relative w-full flex justify-center"
        onMouseEnter={(e) => {
          setActiveTooltip(tool.type)
          if (!dragMeTooltip) anchorFrom(tool.type, e.currentTarget)
        }}
        onMouseLeave={() => setActiveTooltip(null)}
      >
        <button
          draggable={canEdit}
          onDragStart={(e) => handleDragStart(e, tool.type)}
          onPointerDown={(e) => {
            lastPointerTypeRef.current = e.pointerType
          }}
          onClick={(e) => {
            anchorFrom(tool.type, e.currentTarget)
            handleClickTool(tool.type)
          }}
          disabled={!canEdit}
          aria-label={canEdit ? tooltip : `${t(tool.label)} (Read-only)`}
          className={`group/tool w-full flex flex-col items-center justify-center pt-1 pb-0.5 rounded-md transition-all ${
            isActive ? 'bg-white shadow-xs ring-2 ring-gray-900' : ''
          } ${
            canEdit ? 'cursor-grab active:cursor-grabbing hover:bg-white/60' : 'opacity-40 cursor-not-allowed'
          }`}
        >
          <Icon
            className={`transition-transform drop-shadow-none ${
              canEdit ? 'group-hover/tool:-translate-y-0.5 group-hover/tool:drop-shadow-sm' : ''
            }`}
          />
          <span
            className={`text-[10.5px] mt-0.5 leading-tight whitespace-nowrap ${
              canEdit ? 'text-milanote-dark/80 group-hover/tool:text-milanote-dark' : 'text-gray-400'
            }`}
          >
            {t(tool.label)}
          </span>
        </button>

        {/* Standard hover tooltip (hidden if "Drag me" bubble is open) */}
        {activeTooltip === tool.type && !dragMeTooltip && !moreOpen && tipAnchor?.type === tool.type && typeof document !== 'undefined' && createPortal(
          <div
            role="tooltip"
            style={{ position: 'fixed', top: tipAnchor.top, left: tipAnchor.left - 2 }}
            className="-translate-y-1/2 px-2.5 py-1 bg-milanote-dark text-white text-[11px] font-medium rounded-md shadow-lg pointer-events-none whitespace-nowrap z-[100] animate-in fade-in zoom-in-95 duration-100"
          >
            {canEdit ? tooltip : `${t(tool.label)} (Read-only)`}
          </div>,
          document.body
        )}
      </div>
    )
  }

  const elements = useCanvasStore((s) => s.elements)
  const clearSelection = useCanvasStore((s) => s.clearSelection)
  const activeNote = useActiveNoteEditor()
  const selectedElement =
    selectedElementIds.length === 1 ? elements[selectedElementIds[0]] : null
  const selectedBoardElement =
    selectedElement?.type === 'board' ? (selectedElement as BoardElement) : null

  if (selectedBoardElement) {
    return (
      <BoardContextSidebar
        boardElement={selectedBoardElement}
        onBack={() => clearSelection()}
      />
    )
  }

  // A note's text is being edited: show the text tools for it
  if (selectedElement?.type === 'note' && activeNote?.elementId === selectedElement.id) {
    return (
      <>
        <NoteTextSidebar
          active={activeNote}
          element={selectedElement as NoteElement}
          footer={
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setIsTrashOpen(true)}
              title={`Trash (${trashCount})`}
              className="flex flex-col items-center text-[#5a6474] hover:text-[#181f2c] cursor-pointer"
            >
              <Trash2 className="w-6 h-6" />
              <span className="text-[11.5px] mt-1">{t('Trash')}</span>
            </button>
          }
        />
        <TrashModal isOpen={isTrashOpen} onClose={() => setIsTrashOpen(false)} />
      </>
    )
  }

  if (selectedElement) {
    return (
      <ElementContextSidebar
        element={selectedElement}
        onBack={() => clearSelection()}
      />
    )
  }

  return (
    <aside className="ui-chrome ui-chrome-fill w-[72px] bg-milanote-canvas border-r border-milanote-border flex flex-col justify-between py-2 shrink-0 select-none z-30">
      {/* Top Creation Tools Palette */}
      <div className="flex flex-col items-center gap-1 overflow-y-auto overflow-x-hidden px-1.5">
        {topTools.map(renderTool)}

        {/* More (•••) */}
        {moreTools.length > 0 && <div className="w-full flex justify-center py-1">
          <button
            ref={moreButtonRef}
            type="button"
            onClick={toggleMore}
            disabled={!canEdit}
            aria-label="More tools"
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            title={canEdit ? 'More tools' : 'More tools (Read-only)'}
            className={`rounded-md p-1 transition-all ${
              moreOpen ? 'ring-2 ring-milanote-blue/40 bg-white' : canEdit ? 'hover:bg-white/70' : 'opacity-40 cursor-not-allowed'
            }`}
          >
            <MoreIcon />
          </button>
        </div>}

        {bottomTools.length > 0 && <div className="w-10 border-t border-milanote-border/70 my-1" />}

        {bottomTools.map(renderTool)}
      </div>

      {/* "More" panel */}
      {moreOpen && morePos && (
        <div
          ref={morePanelRef}
          role="dialog"
          aria-label="More tools"
          style={{ left: morePos.left, top: morePos.top }}
          className="fixed z-[60] bg-white rounded-xl shadow-dropdown border border-milanote-border p-3 animate-in fade-in zoom-in-95 duration-100"
        >
          {/* Arrow pointing at the ••• button */}
          <span
            aria-hidden="true"
            className="absolute -left-[7px] top-[64px] w-3 h-3 bg-white border-l border-b border-milanote-border rotate-45"
          />
          <div className="grid grid-cols-3 gap-x-1 gap-y-1">
            {moreTools.map((tool) => {
              const Icon = tool.icon
              const isActive = tool.type === 'comment' && commentPlacementMode
              return (
                <button
                  key={tool.type}
                  type="button"
                  draggable={canEdit}
                  onDragStart={(e) => {
                    handleDragStart(e, tool.type)
                    // Let the canvas receive the drop
                    setTimeout(() => setMoreOpen(false), 0)
                  }}
                  onClick={(e) => {
                    anchorFrom(tool.type, e.currentTarget)
                    handleClickTool(tool.type)
                  }}
                  aria-label={t(tool.tooltip ?? `Add ${tool.label.toLowerCase()}`)}
                  title={t(tool.tooltip ?? `Add ${tool.label.toLowerCase()}`)}
                  className={`group/more w-[84px] flex flex-col items-center gap-1 rounded-lg px-1 pt-2 pb-1.5 transition-colors cursor-grab active:cursor-grabbing ${
                    isActive ? 'bg-blue-50 ring-1 ring-milanote-blue/40' : 'hover:bg-gray-100'
                  }`}
                >
                  <Icon className="transition-transform group-hover/more:-translate-y-0.5" />
                  <span className="text-[12px] text-milanote-dark/85">{t(tool.label)}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Bottom Docked Utilities: Trash & Unsorted */}
      <div className="flex flex-col items-center space-y-2 pt-2 border-t border-milanote-border/60 px-2">
        {/* Trash Bin */}
        <div className="relative group w-full flex justify-center">
          <button
            onClick={() => setIsTrashOpen(!isTrashOpen)}
            className="w-12 h-10 bg-white/60 hover:bg-white rounded-md border border-milanote-border/60 hover:border-gray-400 flex flex-col items-center justify-center text-milanote-muted hover:text-gray-900 transition-all hover:shadow-sm cursor-pointer"
            title="Trash (0 items)"
          >
            <Trash2 className="w-4 h-4" />
            <span className="text-[9px] text-milanote-muted font-medium leading-none mt-0.5">
              {trashCount} {t('Trash')}
            </span>
          </button>
        </div>

        {/* Unsorted Tray */}
        {/* <div className="relative group w-full flex justify-center">
          <button
            onClick={() => setIsUnsortedOpen(!isUnsortedOpen)}
            className="w-12 h-10 bg-white/60 hover:bg-white rounded-md border border-milanote-border/60 hover:border-milanote-blue flex flex-col items-center justify-center text-milanote-muted hover:text-milanote-blue transition-all hover:shadow-sm cursor-pointer"
            title="Unsorted Staging Tray"
          >
            <Inbox className="w-4 h-4" />
            <span className="text-[9px] text-milanote-muted font-medium leading-none mt-0.5">
              {unsortedCount} Unsorted
            </span>
          </button>
        </div> */}
      </div>

      {/* 30-Day Trash Modal */}
      <TrashModal isOpen={isTrashOpen} onClose={() => setIsTrashOpen(false)} />

      {/* Unsorted Drawer Alert */}
      {/* {isUnsortedOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-dropdown border border-milanote-border p-6 max-w-sm w-full mx-4">
            <div className="flex items-center space-x-2 text-milanote-dark font-semibold text-base mb-2">
              <Inbox className="w-5 h-5 text-milanote-blue" />
              <span>Unsorted Staging Tray</span>
            </div>
            <p className="text-sm text-milanote-muted mb-4">
              No unsorted elements. Drag cards here to stage or re-organize them across different boards.
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setIsUnsortedOpen(false)}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-milanote-dark rounded-md text-xs font-medium transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )} */}
      {/* Hidden file input for uploading from file picker */}
      <input
        ref={uploadInputRef}
        type="file"
        multiple
        accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
        className="hidden"
        onChange={handleUploadFile}
      />

      {/* "Drag me" Speech Bubble popup when clicked (any tool: main sidebar or More panel) */}
      {dragMeTooltip && tipAnchor && tipAnchor.type === dragMeTooltip && typeof document !== 'undefined' && createPortal(
        <div
          role="status"
          style={{ position: 'fixed', top: tipAnchor.top, left: tipAnchor.left }}
          className="-translate-y-1/2 z-[150] pointer-events-none flex items-center animate-in fade-in zoom-in-95 duration-100 drop-shadow-xl"
        >
          {/* Left triangle pointer */}
          <span
            aria-hidden="true"
            className="w-0 h-0 border-y-[6px] border-y-transparent border-r-[6px] border-r-[#1e2430] shrink-0"
          />
          {/* Dark bubble */}
          <div className="bg-[#1e2430] text-white text-[12.5px] font-bold px-3 py-1.5 rounded-md whitespace-nowrap shadow-md">
            {t('Drag me')}
          </div>
        </div>,
        document.body
      )}
    </aside>
  )
}
