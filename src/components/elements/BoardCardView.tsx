'use client'

import React, { useState, useMemo, useRef, useEffect } from 'react'
import { BoardElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { BoardThumbnail } from '@/components/board/BoardThumbnail'
import { BOARD_ICON_MAP } from '@/components/sidebar/BoardContextSidebar'
import {
  Folder,
  MoreHorizontal,
  Edit2,
  Copy,
  Trash2,
  ExternalLink,
  Palette,
  Check,
  Download,
  Share2,
} from 'lucide-react'
import { ExportModal } from '@/components/export/ExportModal'
import { ShareBoardModal } from '@/components/sharing/ShareBoardModal'
import { PersonBadge } from './PersonBadge'

interface BoardCardViewProps {
  element: BoardElement
  onOpenBoard: (childBoardId: string, title: string) => void
}

const PRESET_HEADER_COLORS = [
  '#d3abb4', // Mauve
  '#5882f8', // Milanote Blue
  '#10b981', // Emerald
  '#f59e0b', // Warm Amber
  '#8b5cf6', // Violet
  '#1b2536', // Charcoal
]

/**
 * A board created from the toolbar, before its template is chosen: a grey
 * tile with the title and card count below. Clicking the tile opens the
 * "Choose a template" panel for this board (a press that became a drag
 * does not count as a click).
 */
function PendingBoardTile({ element, onOpenBoard }: BoardCardViewProps) {
  const openTemplatePicker = useCanvasStore((s) => s.openTemplatePicker)
  const selectElement = useCanvasStore((s) => s.selectElement)
  const renameBoard = useCanvasStore((s) => s.renameBoard)
  const updateElement = useCanvasStore((s) => s.updateElement)
  const isSelected = useCanvasStore((s) => s.selectedElementIds.includes(element.id))
  const isPickingForThis = useCanvasStore(
    (s) => s.isTemplatePickerOpen && s.templatePickerTargetBoardId === element.content.childBoardId
  )
  const canEdit = useCanvasStore((s) => s.activeRole === 'owner' || s.activeRole === 'editor')
  const cardCount = useCanvasStore(
    (s) => Object.values(s.elements).filter((e) => e.boardId === element.content.childBoardId && e.type !== 'line').length
  )
  const pressRef = useRef<{ x: number; y: number } | null>(null)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [editTitleText, setEditTitleText] = useState(element.content.title)
  const titleInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setEditTitleText(element.content.title)
  }, [element.content.title])

  useEffect(() => {
    if (isEditingTitle) {
      setTimeout(() => {
        titleInputRef.current?.focus()
        titleInputRef.current?.select()
      }, 50)
    }
  }, [isEditingTitle])

  const openPicker = () => {
    onOpenBoard(element.content.childBoardId, element.content.title)
    if (canEdit) {
      openTemplatePicker(undefined, element.content.childBoardId)
    }
  }

  const handleTitleSubmit = () => {
    setIsEditingTitle(false)
    const trimmed = editTitleText.trim()
    if (trimmed && trimmed !== element.content.title) {
      renameBoard(element.content.childBoardId, trimmed)
      updateElement(element.id, {
        content: {
          ...element.content,
          title: trimmed,
        },
      })
    }
  }

  const tileColor = element.content.headerColor || '#bcc0c6'
  const iconKey = element.content.icon
  const IconComponent = iconKey ? BOARD_ICON_MAP[iconKey] : null

  return (
    <div
      className="w-full h-full flex flex-col items-center pt-1 select-none"
      onClick={(e) => {
        e.stopPropagation()
        // Shift/Ctrl-click already added it to the selection on mouse down
        if (!(e.shiftKey || e.metaKey || e.ctrlKey)) selectElement(element.id)
      }}
      onDoubleClick={(e) => {
        e.stopPropagation()
        openPicker()
      }}
    >
      {/* Board Tile */}
      <div
        role="button"
        tabIndex={0}
        aria-label={canEdit ? `Select ${element.content.title} (Double-click for templates)` : `Open ${element.content.title}`}
        title={canEdit ? 'Click to select & customize, double-click to choose template' : 'Open board'}
        onPointerDown={(e) => {
          pressRef.current = { x: e.clientX, y: e.clientY }
        }}
        onClick={(e) => {
          e.stopPropagation()
          const p = pressRef.current
          pressRef.current = null
          if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 4) return // it was a drag
          // Shift/Ctrl-click already added it to the selection on mouse down
          if (!(e.shiftKey || e.metaKey || e.ctrlKey)) selectElement(element.id)
        }}
        onDoubleClick={(e) => {
          e.stopPropagation()
          openPicker()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            e.stopPropagation()
            openPicker()
          }
        }}
        style={{ backgroundColor: tileColor }}
        className={`w-[96px] h-[96px] rounded-[22px] flex items-center justify-center transition-all shadow-[inset_0_-2px_0_rgba(0,0,0,0.06)] cursor-pointer outline-none ${
          isSelected
            ? 'ring-4 ring-blue-500 shadow-md scale-102'
            : isPickingForThis
            ? 'ring-4 ring-blue-500/60'
            : 'hover:brightness-95'
        }`}
      >
        {element.content.userId || element.content.person ? (
          <PersonBadge
            userId={element.content.userId}
            name={element.content.person || element.content.title}
            className="w-full h-full rounded-[inherit] text-[22px]"
          />
        ) : IconComponent ? (
          <IconComponent className="w-9 h-9 text-white drop-shadow-sm" />
        ) : (
          <div className="w-8 h-8 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center text-white font-bold text-xs">
            {element.content.title.charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      {/* Editable Title */}
      {isEditingTitle ? (
        <input
          ref={titleInputRef}
          type="text"
          value={editTitleText}
          onChange={(e) => setEditTitleText(e.target.value)}
          onBlur={handleTitleSubmit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleTitleSubmit()
            if (e.key === 'Escape') setIsEditingTitle(false)
          }}
          onClick={(e) => e.stopPropagation()}
          className="mt-2 text-[15px] font-semibold text-center text-milanote-dark bg-white border border-blue-500 rounded px-1.5 py-0.5 outline-none shadow-xs w-32"
        />
      ) : (
        <div
          onClick={(e) => {
            e.stopPropagation()
            // Shift/Ctrl-click already added it to the selection on mouse down
            if (!(e.shiftKey || e.metaKey || e.ctrlKey)) selectElement(element.id)
          }}
          onDoubleClick={(e) => {
            e.stopPropagation()
            setIsEditingTitle(true)
          }}
          className="mt-2 text-[15px] font-semibold text-milanote-dark text-center leading-tight max-w-full truncate px-1 cursor-pointer hover:text-blue-600 transition-colors"
          title="Click to select, double-click to rename"
        >
          {element.content.title}
        </div>
      )}

      <div className="text-[12.5px] text-milanote-muted">
        {cardCount} {cardCount === 1 ? 'card' : 'cards'}
      </div>
    </div>
  )
}

export function BoardCardView({ element, onOpenBoard }: BoardCardViewProps) {
  if (element.content.pendingTemplate) {
    return <PendingBoardTile element={element} onOpenBoard={onOpenBoard} />
  }
  // Boards show as Milanote-style tiles; the older header + preview card
  // is kept only for boards that ask for it explicitly
  if (element.content.appearance === 'card') {
    return <BoardCardBody element={element} onOpenBoard={onOpenBoard} />
  }
  return <IconBoardTile element={element} onOpenBoard={onOpenBoard} />
}

/**
 * Milanote-style board: a coloured icon tile with the title and the number
 * of cards inside below it. Double-click the tile to open the board,
 * double-click the title to rename it.
 */
function IconBoardTile({ element, onOpenBoard }: BoardCardViewProps) {
  const renameBoard = useCanvasStore((s) => s.renameBoard)
  const updateElement = useCanvasStore((s) => s.updateElement)
  const canEdit = useCanvasStore((s) => s.activeRole === 'owner' || s.activeRole === 'editor')
  const cardCount = useCanvasStore(
    (s) => Object.values(s.elements).filter((e) => e.boardId === element.content.childBoardId && e.type !== 'line').length
  )
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [title, setTitle] = useState(element.content.title)
  useEffect(() => setTitle(element.content.title), [element.content.title])

  const Icon = element.content.icon ? BOARD_ICON_MAP[element.content.icon] : undefined
  // Large tile on its own (96px), smaller in dense diagrams such as the Site Map
  const tile = Math.max(48, Math.min(96, element.width - 24, element.height - 46))
  const submit = () => {
    setIsEditingTitle(false)
    const next = title.trim()
    if (next && next !== element.content.title) {
      renameBoard(element.content.childBoardId, next)
      updateElement(element.id, { content: { ...element.content, title: next } })
    } else {
      setTitle(element.content.title)
    }
  }

  return (
    <div className="w-full h-full flex flex-col items-center select-none">
      <div
        role="button"
        tabIndex={0}
        aria-label={`Open ${element.content.title}`}
        title="Double-click to open"
        onDoubleClick={(e) => {
          e.stopPropagation()
          onOpenBoard(element.content.childBoardId, element.content.title)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            onOpenBoard(element.content.childBoardId, element.content.title)
          }
        }}
        style={{
          backgroundColor: element.content.headerColor || '#bcc0c6',
          width: tile,
          height: tile,
          borderRadius: Math.round(tile * 0.23),
        }}
        className="flex items-center justify-center shadow-[inset_0_-2px_0_rgba(0,0,0,0.08)] cursor-pointer outline-none hover:brightness-95"
      >
        {element.content.userId || element.content.person ? (
          <PersonBadge
            userId={element.content.userId}
            name={element.content.person || element.content.title || ''}
            className={`w-full h-full rounded-[inherit] ${tile >= 80 ? 'text-[26px]' : 'text-[18px]'}`}
          />
        ) : Icon ? (
          <Icon className={`text-white drop-shadow-sm ${tile >= 80 ? 'w-10 h-10' : 'w-7 h-7'}`} />
        ) : (
          // No icon chosen: the board's first letter, as in Milanote
          <div className="w-8 h-8 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center text-white font-bold text-xs">
            {(element.content.title || 'B').charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      {isEditingTitle && canEdit ? (
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={submit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit()
            if (e.key === 'Escape') {
              setTitle(element.content.title)
              setIsEditingTitle(false)
            }
          }}
          onClick={(e) => e.stopPropagation()}
          className="mt-1.5 w-28 text-[12.5px] font-semibold text-center text-milanote-dark bg-white border border-milanote-blue rounded px-1 outline-none"
        />
      ) : (
        <div
          onDoubleClick={(e) => {
            if (!canEdit) return
            e.stopPropagation()
            setIsEditingTitle(true)
          }}
          className={`mt-1.5 max-w-full px-1 truncate font-semibold text-milanote-dark text-center leading-tight ${
            canEdit ? 'cursor-text hover:text-milanote-blue' : ''
          } ${tile >= 80 ? 'text-[15px]' : 'text-[12.5px]'}`}
          title={canEdit ? 'Double-click to rename' : element.content.title}
        >
          {element.content.title}
        </div>
      )}
      <div className={`text-milanote-muted leading-tight ${tile >= 80 ? 'text-[12.5px]' : 'text-[11px]'}`}>
        {cardCount} {cardCount === 1 ? 'card' : 'cards'}
      </div>
    </div>
  )
}

function BoardCardBody({ element, onOpenBoard }: BoardCardViewProps) {
  const elementsMap = useCanvasStore((s) => s.elements)
  const renameBoard = useCanvasStore((s) => s.renameBoard)
  const duplicateBoard = useCanvasStore((s) => s.duplicateBoard)
  const deleteBoard = useCanvasStore((s) => s.deleteBoard)
  const deleteElement = useCanvasStore((s) => s.deleteElement)
  const updateElement = useCanvasStore((s) => s.updateElement)
  const openTemplatePicker = useCanvasStore((s) => s.openTemplatePicker)
  const selectElement = useCanvasStore((s) => s.selectElement)
  const canCurrentUserEdit = useCanvasStore((s) => s.canCurrentUserEdit)
  // Subscribe to the role itself: the function above is a stable reference,
  // so without this the component would not re-render when the role changes.
  useCanvasStore((s) => s.activeRole)
  useCanvasStore((s) => s.previewingTemplateId)
  useCanvasStore((s) => s.isTemplatePickerOpen)
  const canEdit = canCurrentUserEdit()

  const { content } = element
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState(content.title)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isPaletteOpen, setIsPaletteOpen] = useState(false)
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [isShareOpen, setIsShareOpen] = useState(false)

  const menuRef = useRef<HTMLDivElement>(null)

  // Keep internal title in sync if external rename happened
  useEffect(() => {
    setTitle(content.title)
  }, [content.title])

  // Close menus on outside click
  useEffect(() => {
    if (!isMenuOpen && !isPaletteOpen) return

    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false)
        setIsPaletteOpen(false)
      }
    }

    window.addEventListener('mousedown', handleOutside)
    return () => window.removeEventListener('mousedown', handleOutside)
  }, [isMenuOpen, isPaletteOpen])

  // Count items inside child board dynamically
  const { childCount, typeSummary } = useMemo(() => {
    const children = Object.values(elementsMap).filter(
      (el) => el.boardId === content.childBoardId && el.type !== 'line'
    )
    const types = new Set(children.map((c) => c.type))
    const summary = Array.from(types).slice(0, 3).join(', ')
    return { childCount: children.length, typeSummary: summary }
  }, [elementsMap, content.childBoardId])

  const handleTitleSubmit = () => {
    setIsEditing(false)
    if (title.trim() && title.trim() !== content.title) {
      renameBoard(content.childBoardId, title.trim())
    }
  }

  const handleDuplicate = () => {
    setIsMenuOpen(false)
    duplicateBoard(content.childBoardId)
  }

  const handleDelete = () => {
    setIsMenuOpen(false)
    if (window.confirm(`Delete board "${content.title}" and all its contents?`)) {
      deleteBoard(content.childBoardId)
      deleteElement(element.id)
    }
  }

  const handleChangeColor = (colorHex: string) => {
    updateElement(element.id, {
      content: {
        ...content,
        headerColor: colorHex,
      },
    })
    setIsPaletteOpen(false)
  }

  return (
    <div
      onClick={(e) => {
        e.stopPropagation()
        // Shift/Ctrl-click already added it to the selection on mouse down
        if (!(e.shiftKey || e.metaKey || e.ctrlKey)) selectElement(element.id)
      }}
      onDoubleClick={(e) => {
        e.stopPropagation()
        openTemplatePicker({ x: element.x, y: element.y }, content.childBoardId)
      }}
      className="w-full h-full rounded-lg bg-white shadow-card flex flex-col overflow-hidden border border-milanote-border/70 select-none group relative"
    >
      {/* Accent Header Bar */}
      <div
        style={{ backgroundColor: content.headerColor || '#d3abb4' }}
        className="h-9 px-3 flex items-center justify-between shrink-0 transition-colors relative"
      >
        {isEditing ? (
          <input
            autoFocus
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleTitleSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleTitleSubmit()
              if (e.key === 'Escape') {
                setTitle(content.title)
                setIsEditing(false)
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full text-xs font-semibold text-milanote-dark bg-white/95 px-1.5 py-0.5 rounded outline-none border border-milanote-blue shadow-xs"
          />
        ) : (
          <div className="flex items-center space-x-1.5 overflow-hidden flex-1 mr-1">
            <Folder className="w-3.5 h-3.5 text-black/60 shrink-0" />
            <span
              className="text-xs font-semibold text-milanote-dark truncate"
              title={`${content.title} (Double-click to open)`}
            >
              {content.title}
            </span>
          </div>
        )}

        {/* Action icons cluster */}
        <div className="flex items-center space-x-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation()
              setIsEditing(true)
            }}
            className="p-1 rounded hover:bg-black/10 text-milanote-dark/70 hover:text-milanote-dark transition-colors cursor-pointer"
            title="Rename board"
          >
            <Edit2 className="w-3 h-3" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation()
              setIsMenuOpen((prev) => !prev)
              setIsPaletteOpen(false)
            }}
            className="p-1 rounded hover:bg-black/10 text-milanote-dark/70 hover:text-milanote-dark transition-colors cursor-pointer"
            title="Board actions"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Context Menu Dropdown */}
      {isMenuOpen && (
        <div
          ref={menuRef}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-10 right-2 z-50 w-44 bg-white rounded-lg shadow-xl border border-milanote-border p-1 text-xs animate-in fade-in zoom-in-95 duration-100"
        >
          <button
            onClick={() => {
              setIsMenuOpen(false)
              onOpenBoard(content.childBoardId, content.title)
            }}
            className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-milanote-muted" />
            <span>Open Board</span>
          </button>

          {canEdit && (
            <>
              <button
                onClick={() => {
                  setIsMenuOpen(false)
                  setIsEditing(true)
                }}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-milanote-muted" />
                <span>Rename</span>
              </button>

              <button
                onClick={() => {
                  setIsPaletteOpen((prev) => !prev)
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-2">
                  <Palette className="w-3.5 h-3.5 text-milanote-muted" />
                  <span>Header Color</span>
                </div>
                <span
                  style={{ backgroundColor: content.headerColor || '#d3abb4' }}
                  className="w-3 h-3 rounded-full border border-black/10"
                />
              </button>

              {isPaletteOpen && (
                <div className="flex items-center space-x-1 p-1.5 bg-gray-50 rounded my-1 border border-gray-100">
                  {PRESET_HEADER_COLORS.map((col) => (
                    <button
                      key={col}
                      onClick={() => handleChangeColor(col)}
                      style={{ backgroundColor: col }}
                      className="w-5 h-5 rounded-full flex items-center justify-center hover:scale-110 transition-transform cursor-pointer shadow-2xs"
                    >
                      {(content.headerColor || '#d3abb4') === col && (
                        <Check className="w-3 h-3 text-white" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={handleDuplicate}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-milanote-muted" />
                <span>Duplicate</span>
              </button>
            </>
          )}

          <button
            onClick={() => {
              setIsMenuOpen(false)
              setIsExportOpen(true)
            }}
            className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-milanote-muted" />
            <span>Export Board...</span>
          </button>

          <button
            onClick={() => {
              setIsMenuOpen(false)
              setIsShareOpen(true)
            }}
            className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-milanote-muted" />
            <span>Share Board...</span>
          </button>

          {canEdit && (
            <>
              <div className="h-[1px] bg-gray-100 my-1" />

              <button
                onClick={handleDelete}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-red-50 text-red-600 text-left transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Board</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Card Body with Visual Board Thumbnail Preview */}
      <div className="flex-1 relative overflow-hidden bg-[#ebedee] cursor-pointer flex items-center justify-center group-hover:opacity-95 transition-opacity">
        <BoardThumbnail
          childBoardId={content.childBoardId}
          width={200}
          height={94}
          className="w-full h-full object-cover"
        />

        {/* Bottom subtle card count badge overlay */}
        <div className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded bg-white/90 backdrop-blur-2xs border border-black/5 shadow-2xs text-[9px] font-medium text-milanote-dark pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
          {childCount} {childCount === 1 ? 'card' : 'cards'}
        </div>
      </div>

      {/* Export Sub-board Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        targetBoardId={content.childBoardId}
      />

      {/* Share Sub-board Modal */}
      <ShareBoardModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        targetBoardId={content.childBoardId}
      />
    </div>
  )
}
