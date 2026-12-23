'use client'

import React, { useState, useMemo, useRef } from 'react'
import { ColumnElement, VideoElement, ImageElement, AudioElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { NoteElementView } from './NoteElementView'
import { LinkElementView } from './LinkElementView'
import { TodoElementView } from './TodoElementView'
import { ImageElementView } from './ImageElementView'
import { VideoElementView, AudioElementView } from './MediaElementViews'
import { ArrowUpRight, Plus, GripVertical, Folder, ChevronDown, ChevronRight } from 'lucide-react'
import { BOARD_ICON_MAP } from '@/components/sidebar/BoardContextSidebar'
import { FileRow } from './FileElementView'
import { DocumentRow } from './DocumentElementView'
import { columnSummary } from '@/lib/columnSummary'
import { classifyFile } from '@/lib/fileDrop'
import { saveMediaBlob, saveImageBlob } from '@/lib/imageStorage'
import { useCoarsePointer } from '@/lib/useCoarsePointer'
import { NotUploadedBadge } from './NotUploadedBadge'
import { PersonBadge, usePersonName } from './PersonBadge'

interface ColumnElementViewProps {
  element: ColumnElement
  onOpenBoard?: (childBoardId: string, title: string) => void
}

export function ColumnElementView({ element, onOpenBoard }: ColumnElementViewProps) {
  const coarsePointer = useCoarsePointer()
  const elementsMap = useCanvasStore((s) => s.elements)
  const selectedIds = useCanvasStore((s) => s.selectedElementIds)
  const moveElementIntoColumn = useCanvasStore((s) => s.moveElementIntoColumn)
  const moveElementOutOfColumn = useCanvasStore((s) => s.moveElementOutOfColumn)
  const reorderColumnChild = useCanvasStore((s) => s.reorderColumnChild)
  const updateElement = useCanvasStore((s) => s.updateElement)
  const addElement = useCanvasStore((s) => s.addElement)
  const canCurrentUserEdit = useCanvasStore((s) => s.canCurrentUserEdit)
  // Subscribe to the role itself: the function above is a stable reference,
  // so without this the component would not re-render when the role changes.
  useCanvasStore((s) => s.activeRole)
  useCanvasStore((s) => s.previewingTemplateId)
  useCanvasStore((s) => s.isTemplatePickerOpen)
  const canEdit = canCurrentUserEdit()

  const [isDragOver, setIsDragOver] = useState(false)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [draggingChildId, setDraggingChildId] = useState<string | null>(null)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [title, setTitle] = useState(element.content.title)
  const listContainerRef = useRef<HTMLDivElement>(null)

  // Memoize column children sorted strictly by order index
  const children = useMemo(() => {
    return Object.values(elementsMap)
      .filter((el) => el.parentId === element.id)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  }, [elementsMap, element.id])

  // "3 boards, 1 card", "1 board, 1 file", "0 cards"
  const itemSummary = useMemo(() => columnSummary(children), [children])

  // Live number of cards inside each board shown in this column
  const boardCardCount = (childBoardId: string) =>
    Object.values(elementsMap).filter((e) => e.boardId === childBoardId && e.type !== 'line').length

  // Calculate insertion index based on pointer Y relative to child cards
  const calculateDropIndex = (e: React.DragEvent): number => {
    if (!listContainerRef.current) return children.length
    const childNodes = Array.from(
      listContainerRef.current.querySelectorAll('[data-column-child-id]')
    ) as HTMLElement[]

    if (childNodes.length === 0) return 0

    for (let i = 0; i < childNodes.length; i++) {
      const rect = childNodes[i].getBoundingClientRect()
      const midY = rect.top + rect.height / 2
      if (e.clientY < midY) {
        return i
      }
    }
    return childNodes.length
  }

  const handleDragOver = (e: React.DragEvent) => {
    if (!canEdit) return
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
    const idx = calculateDropIndex(e)
    setDropIndex(idx)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    // Verify pointer left the column container entirely
    const rect = e.currentTarget.getBoundingClientRect()
    if (
      e.clientX < rect.left ||
      e.clientX >= rect.right ||
      e.clientY < rect.top ||
      e.clientY >= rect.bottom
    ) {
      setIsDragOver(false)
      setDropIndex(null)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const existingElementId = e.dataTransfer.getData('application/milanote-element-id')
    // The column dropped onto itself (a short drag): let the canvas move it
    // like any other card instead of swallowing the drop
    if (existingElementId === element.id) {
      setIsDragOver(false)
      setDropIndex(null)
      return
    }
    e.stopPropagation()
    if (!canEdit) return

    const targetIdx = dropIndex ?? children.length
    setIsDragOver(false)
    setDropIndex(null)

    // 1. Check if dragging an existing canvas or column card
    if (existingElementId) {

      const draggedEl = elementsMap[existingElementId]
      if (!draggedEl) return

      // Columns cannot go inside a column (boards can)
      if (draggedEl.type === 'column') return

      if (draggedEl.parentId === element.id) {
        // Reordering within the SAME column
        reorderColumnChild(element.id, existingElementId, targetIdx)
      } else {
        // Moving into this column from canvas or another column
        moveElementIntoColumn(existingElementId, element.id, targetIdx)
      }
      return
    }

    // 2. Check if dragging a tool from toolbar directly into column
    const toolType = e.dataTransfer.getData('application/milanote-tool')
    if (toolType && toolType !== 'column' && toolType !== 'board') {
      addElement(toolType as any, 0, 0, {}, element.id, targetIdx)
      return
    }

    // 3. Check if files from desktop were dropped directly into column
    const droppedFiles = Array.from(e.dataTransfer.files ?? [])
    if (droppedFiles.length > 0) {
      for (const file of droppedFiles) {
        const kind = classifyFile(file)
        if (kind === 'video' || kind === 'audio') {
          saveMediaBlob(file, file.name).then((saved) => {
            addElement(
              kind,
              0,
              0,
              {
                title: file.name.replace(/\.[^/.]+$/, ''),
                url: saved.objectUrl,
                assetId: saved.assetId,
              },
              element.id,
              targetIdx
            )
          })
        } else if (kind === 'image') {
          saveImageBlob(file).then(({ assetId, objectUrl, width, height, aspectRatio }) => {
            addElement(
              'image',
              0,
              0,
              {
                assetId,
                imageUrl: objectUrl,
                originalWidth: width,
                originalHeight: height,
                aspectRatio,
                caption: file.name.replace(/\.[^/.]+$/, ''),
              },
              element.id,
              targetIdx
            )
          })
        } else {
          saveMediaBlob(file, file.name).then((saved) => {
            addElement(
              'file',
              0,
              0,
              {
                fileName: file.name,
                mimeType: file.type || '',
                size: file.size,
                assetId: saved.assetId,
                url: saved.objectUrl,
              },
              element.id,
              targetIdx
            )
          })
        }
      }
      return
    }
  }

  const handleTitleSubmit = () => {
    setIsEditingTitle(false)
    if (!canEdit) return
    if (title.trim()) {
      updateElement(element.id, {
        content: { ...element.content, title: title.trim() },
      })
    }
  }

  const isCollapsed = Boolean(element.content.collapsed)

  const toggleCollapse = () => {
    if (!canEdit) return
    updateElement(element.id, {
      content: {
        ...element.content,
        collapsed: !isCollapsed,
      },
    })
  }

  return (
    <div
      data-column-drop-id={element.id}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-full ${isCollapsed ? 'h-auto' : 'h-full'} bg-white/95 rounded-xl border flex flex-col p-2 shadow-xs transition-colors duration-150 select-none ${
        isDragOver
          ? 'border-2 border-dashed border-milanote-blue bg-blue-50/25 ring-2 ring-milanote-blue/20'
          : 'border-milanote-border/80 hover:border-gray-300'
      }`}
    >
      {/* Column Header: centred serif title with a summary of what is inside */}
      <div className="relative px-6 pt-1 pb-1.5 flex items-center justify-center mb-0.5 shrink-0 group/colhead">
        {/* Collapse / Expand toggle button on the left */}
        <div className="absolute left-0 top-1 flex items-center">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              toggleCollapse()
            }}
            className="p-1 rounded text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer"
            title={isCollapsed ? 'Expand column' : 'Collapse column'}
          >
            {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="flex flex-col items-center text-center truncate max-w-full">
          {isEditingTitle && canEdit ? (
            <input
              autoFocus
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleTitleSubmit()
                if (e.key === 'Escape') {
                  setTitle(element.content.title)
                  setIsEditingTitle(false)
                }
              }}
              className="font-serif text-[14px] font-bold text-center text-milanote-dark bg-white px-1.5 py-0.5 rounded outline-none border border-milanote-blue w-full"
            />
          ) : (
            <span
              onDoubleClick={(e) => {
                if (!canEdit) return
                e.stopPropagation()
                setIsEditingTitle(true)
              }}
              className={`font-serif text-[14px] font-bold text-milanote-dark truncate max-w-full transition-colors ${
                canEdit ? 'cursor-text hover:text-milanote-blue' : 'cursor-default'
              }`}
              title={canEdit ? 'Double-click to rename column' : undefined}
            >
              {element.content.title || 'Untitled Column'}
            </span>
          )}
          <span className="text-[10.5px] text-gray-400 font-normal truncate mt-0.5 leading-none">
            {itemSummary}
          </span>
        </div>

        <div className="absolute right-0.5 top-1 flex items-center opacity-0 group-hover/colhead:opacity-100 transition-opacity">
          {canEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                addElement('note', 0, 0, {}, element.id)
              }}
              className="p-1 rounded text-milanote-muted hover:text-milanote-blue hover:bg-gray-100 transition-colors cursor-pointer"
              title="Add note to column"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Children Vertical Stack Slot with 8px gap */}
      {!isCollapsed && (
        <div ref={listContainerRef} className="flex-1 flex flex-col gap-2 min-h-[90px] p-0.5">
          {/* Insertion Indicator at top (index 0) */}
          {isDragOver && dropIndex === 0 && (
            <div className="h-1 bg-milanote-blue rounded-full shadow-xs mx-1 my-0.5 animate-pulse" />
          )}

          {children.length === 0 ? (
            <div className="group/empty h-14 bg-[#f3f3f4] rounded-[3px] flex items-center justify-center p-3 text-center transition-colors">
              <span className="text-[10.5px] text-gray-400 opacity-0 group-hover/empty:opacity-100 transition-opacity">
                Drop cards here
              </span>
            </div>
          ) : (
            children.map((child, index) => (
              <React.Fragment key={child.id}>
                <div
                  data-column-child-id={child.id}
                  // On touch screens a long press opens the card menu instead
                  // of starting the browser's drag (which cancels the press)
                  draggable={!coarsePointer}
                  onDragStart={(e) => {
                    const target = e.target as HTMLElement
                    if (
                      target.isContentEditable ||
                      target.closest('.ProseMirror') ||
                      target.closest('input, textarea')
                    ) {
                      e.preventDefault()
                      return
                    }
                    e.dataTransfer.setData('application/milanote-element-id', child.id)
                    e.dataTransfer.setData('application/milanote-source-parent', element.id)
                    e.dataTransfer.setData('text/plain', child.id)
                    e.dataTransfer.effectAllowed = 'move'
                    // The browser draws the moving copy; fade the original so it
                    // does not look like a second card
                    setTimeout(() => setDraggingChildId(child.id), 0)
                  }}
                  onDragEnd={() => setDraggingChildId(null)}
                  className={`relative group/child cursor-grab active:cursor-grabbing w-full rounded-md transition-[transform,opacity] duration-150 ${
                    draggingChildId === child.id ? 'opacity-30' : ''
                  } ${selectedIds.includes(child.id) ? 'ring-2 ring-milanote-blue ring-offset-1' : ''}`}
                >
                  <NotUploadedBadge element={child} className="top-2 left-6" />

                  {/* Drag Reorder Handle Indicator on Card Left */}
                  <div
                    className="absolute left-1 top-2.5 z-20 opacity-0 group-hover/child:opacity-60 hover:!opacity-100 p-0.5 text-gray-400 cursor-grab"
                    title="Drag to reorder or drag out onto canvas"
                  >
                    <GripVertical className="w-3 h-3" />
                  </div>

                  {/* Eject / Pull out of column button — always visible on touch devices */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      // Drop slightly to the right of this column on the canvas
                      moveElementOutOfColumn(child.id, element.x + element.width + 60, element.y)
                    }}
                    className={`absolute top-1.5 z-20 p-1 bg-white/95 hover:bg-white rounded text-gray-400 hover:text-milanote-blue shadow-xs border border-gray-200/80 transition-opacity cursor-pointer ${
                      // Always show on coarse/touch devices; hover-only on mouse
                      coarsePointer ? 'opacity-100' : 'opacity-0 group-hover/child:opacity-100'
                    } ${
                      // Video and audio cards have their own X in that corner
                      child.type === 'video' || child.type === 'audio' ? 'right-9' : 'right-1.5'
                    }`}
                    title="Move out of column onto canvas"
                    aria-label="Move card out of column"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  {/* Polymorphic Child Card Render */}
                  <div className="w-full">
                    {child.type === 'note' ? (
                      <NoteElementView element={child} isInsideColumn={true} />
                    ) : child.type === 'link' ? (
                      <LinkElementView element={child} />
                    ) : child.type === 'todo' ? (
                      <TodoElementView element={child} isInsideColumn={true} />
                    ) : child.type === 'image' ? (
                      <div className="w-full rounded-md overflow-hidden">
                        <ImageElementView element={child as ImageElement} />
                      </div>
                    ) : child.type === 'video' ? (
                      // The card's own height, which follows the video's shape at the column's width
                      <div className="w-full rounded-md overflow-hidden" style={{ height: Math.max(120, child.height || 200) }}>
                        <VideoElementView element={child as VideoElement} />
                      </div>
                    ) : child.type === 'audio' ? (
                      <div className="w-full rounded-md overflow-hidden" style={{ height: Math.max(96, child.height || 115) }}>
                        <AudioElementView element={child as AudioElement} />
                      </div>
                    ) : child.type === 'board' ? (
                      <div
                        onDoubleClick={(e) => {
                          e.stopPropagation()
                          onOpenBoard?.(child.content.childBoardId, child.content.title)
                        }}
                        className="w-full h-[58px] bg-[#f3f3f4] hover:bg-[#ececee] rounded-[3px] px-3 flex items-center space-x-3 cursor-pointer transition-colors"
                        title={`${child.content.title} (Double-click to open)`}
                      >
                        {child.content.userId || child.content.person ? (
                          <PersonBadge
                            userId={child.content.userId}
                            name={child.content.person || child.content.title || ''}
                            className="w-9 h-9 rounded-[9px] text-[13px] shadow-[inset_0_-2px_0_rgba(0,0,0,0.08)]"
                          />
                        ) : (
                        <div
                          style={{ backgroundColor: child.content.headerColor || '#bcc0c6' }}
                          className="w-9 h-9 rounded-[9px] flex items-center justify-center shrink-0 shadow-[inset_0_-2px_0_rgba(0,0,0,0.08)]"
                        >
                          {child.content.icon && BOARD_ICON_MAP[child.content.icon] ? (
                            React.createElement(BOARD_ICON_MAP[child.content.icon], {
                              className: 'w-[18px] h-[18px] text-white drop-shadow-xs',
                            })
                          ) : (
                            <Folder className="w-[18px] h-[18px] text-white drop-shadow-xs" />
                          )}
                        </div>
                        )}
                        <div className="flex flex-col truncate">
                          <span className="text-[12px] font-semibold text-milanote-dark truncate leading-tight">
                            {child.content.userId ? (
                              <PersonTitle userId={child.content.userId} title={child.content.title || ''} />
                            ) : (
                              child.content.title || 'Untitled Board'
                            )}
                          </span>
                          <span className="text-[10.5px] text-gray-400 mt-0.5 leading-none">
                            {boardCardCount(child.content.childBoardId)}{' '}
                            {boardCardCount(child.content.childBoardId) === 1 ? 'card' : 'cards'}
                          </span>
                        </div>
                      </div>
                    ) : child.type === 'file' ? (
                      <FileRow element={child} />
                    ) : child.type === 'document' ? (
                      <DocumentRow element={child} />
                    ) : (
                      <div className="p-2.5 bg-white rounded border border-gray-200 text-xs">
                        {child.type}
                      </div>
                    )}
                  </div>
                </div>

                {/* Insertion Indicator after this item */}
                {isDragOver && dropIndex === index + 1 && (
                  <div className="h-1 bg-milanote-blue rounded-full shadow-xs mx-1 my-0.5 animate-pulse" />
                )}
              </React.Fragment>
            ))
          )}
        </div>
      )}
    </div>
  )
}

/** "Name - role" with the member's current name */
function PersonTitle({ userId, title }: { userId: string; title: string }) {
  const [stored, ...rest] = title.split(' - ')
  const name = usePersonName(userId, stored)
  return <>{rest.length ? `${name} - ${rest.join(' - ')}` : name}</>
}
