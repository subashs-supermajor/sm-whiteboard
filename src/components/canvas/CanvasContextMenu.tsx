'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { CanvasElement, ImageElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { saveImageBlob } from '@/lib/imageStorage'
import { GRID_SIZE } from '@/lib/grid'
import { ChevronRight, Check, Columns3, Spline, Ungroup, Unlink, Sparkles, Search } from 'lucide-react'
import { loadDirectory, type DirectoryUser } from '@/components/common/PeopleSearchInput'
import { useAiStore, QUICK_ACTION_PROMPTS, type AiQuickAction } from '@/lib/ai/aiStore'
import { collectCards, copyCardsToClipboard, copiedCardsFor } from '@/lib/cardClipboard'

export interface ContextMenuState {
  type: 'canvas' | 'image' | 'color' | 'element'
  clientX: number
  clientY: number
  worldX: number
  worldY: number
  element?: CanvasElement
}

interface CanvasContextMenuProps {
  menu: ContextMenuState
  onClose: () => void
  onChangeBg?: (type: 'dots' | 'grid' | 'plain' | 'dark') => void
  currentBg?: 'dots' | 'grid' | 'plain' | 'dark'
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - timestamp) / 1000))
  if (diffSec < 60) return '1 minute ago'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} minute${diffMin > 1 ? 's' : ''} ago`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
}

export function CanvasContextMenu({ menu, onClose, onChangeBg, currentBg = 'dots' }: CanvasContextMenuProps) {
  const undo = useCanvasStore((s) => s.undo)
  const canUndo = useCanvasStore((s) => s.past.length > 0)
  const elements = useCanvasStore((s) => s.elements)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const boards = useCanvasStore((s) => s.boards)
  const addElement = useCanvasStore((s) => s.addElement)
  const deleteElement = useCanvasStore((s) => s.deleteElement)
  const updateElement = useCanvasStore((s) => s.updateElement)
  const updateZIndex = useCanvasStore((s) => s.updateZIndex)
  const selectMultipleElements = useCanvasStore((s) => s.selectMultipleElements)
  const selectedElementIds = useCanvasStore((s) => s.selectedElementIds)
  const startCommentDraft = useCanvasStore((s) => s.startCommentDraft)
  const currentUser = useCanvasStore((s) => s.currentUser)
  const groupIntoColumn = useCanvasStore((s) => s.groupIntoColumn)
  const connectWithLines = useCanvasStore((s) => s.connectWithLines)
  const ungroupColumns = useCanvasStore((s) => s.ungroupColumns)
  const removeLinesBetween = useCanvasStore((s) => s.removeLinesBetween)
  const canEdit = useCanvasStore((s) => s.canCurrentUserEdit())

  const menuRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [activeSubmenu, setActiveSubmenu] = useState<'move' | 'background' | 'color' | 'ai' | null>(null)
  const [boardQuery, setBoardQuery] = useState('')
  const askAi = useAiStore((s) => s.askAbout)
  const aiEnabled = useAiStore((s) => s.enabled)

  // Calculate coordinates ensuring menu doesn't overflow the viewport
  const menuWidth = 240
  const menuHeight = menu.type === 'canvas' ? 470 : 420
  const posX = Math.max(10, Math.min(menu.clientX, window.innerWidth - menuWidth - 10))
  const posY = Math.max(10, Math.min(menu.clientY, window.innerHeight - menuHeight - 10))

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    const handleDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    // Scrolling or zooming moves the canvas under the menu: close it (scrolling its own lists is fine)
    const handleWheel = (e: WheelEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose()
    }
    const handleResize = () => onClose()
    window.addEventListener('mousedown', handleDown)
    window.addEventListener('keydown', handleKey)
    window.addEventListener('wheel', handleWheel, { capture: true, passive: true })
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('mousedown', handleDown)
      window.removeEventListener('keydown', handleKey)
      window.removeEventListener('wheel', handleWheel, { capture: true })
      window.removeEventListener('resize', handleResize)
    }
  }, [onClose])

  const targetElement = menu.element
  const isImage = menu.type === 'image' || targetElement?.type === 'image'
  const isColor = menu.type === 'color' || targetElement?.type === 'color'
  const isCropToGrid = Boolean((targetElement?.content as any)?.cropToGrid)
  const isLocked = Boolean(targetElement?.locked || (targetElement?.content as any)?.locked)

  // Several cards selected and this is one of them: offer actions for all of them
  const multiIds =
    targetElement && selectedElementIds.length > 1 && selectedElementIds.includes(targetElement.id)
      ? selectedElementIds
      : []
  const groupable = multiIds.filter((id) => {
    const el = elements[id]
    return el && el.type !== 'column' && el.type !== 'line'
  })
  const connectable = multiIds.filter((id) => {
    const el = elements[id]
    return el && el.type !== 'line' && el.parentId === null
  })

  // Columns among the chosen cards (or the one right-clicked) can be ungrouped
  const chosenIds = multiIds.length ? multiIds : targetElement ? [targetElement.id] : []
  const columnIds = chosenIds.filter((id) => elements[id]?.type === 'column')
  const chosenSet = new Set(chosenIds)
  const linkedCount = multiIds.length
    ? Object.values(elements).filter(
        (el) =>
          el.type === 'line' &&
          chosenSet.has((el.content as { sourceId: string }).sourceId) &&
          chosenSet.has((el.content as { targetId: string }).targetId)
      ).length
    : 0

  const handleUngroup = () => {
    if (!canEdit) return
    ungroupColumns(columnIds)
    onClose()
  }

  const handleRemoveLines = () => {
    if (!canEdit) return
    removeLinesBetween(chosenIds)
    onClose()
  }

  const handleGroupIntoColumn = () => {
    if (!canEdit) return
    groupIntoColumn(groupable)
    onClose()
  }

  const handleConnectWithLines = () => {
    if (!canEdit) return
    connectWithLines(connectable)
    onClose()
  }

  const handleAskAi = (action?: AiQuickAction) => {
    const ids = chosenIds.filter((id) => elements[id]?.type !== 'line')
    if (action) askAi(ids, QUICK_ACTION_PROMPTS[action].prompt, action === 'ideas' ? 'cards' : 'chat')
    else askAi(ids)
    onClose()
  }

  // Who made this card: the signed-in user, or someone else on the team
  const creatorId = (targetElement?.content as { createdBy?: string } | undefined)?.createdBy
  const creatorName = (targetElement?.content as { createdByName?: string } | undefined)?.createdByName
  const createdByMe = !creatorId || creatorId === currentUser.id
  const [creator, setCreator] = useState<DirectoryUser | null>(null)
  useEffect(() => {
    if (createdByMe || !creatorId) return
    let cancelled = false
    void loadDirectory().then((users) => {
      if (!cancelled) setCreator(users.find((u) => u.id === creatorId) ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [createdByMe, creatorId])
  const badgeName = createdByMe ? currentUser.name : creator?.name || creatorName || 'A teammate'
  const badgeAvatar = createdByMe ? currentUser.avatarUrl : creator?.avatarUrl ?? null

  // Other boards to move element to (only valid boards present, excluding self)
  // Only boards people can open: a top-level board, or one with a board card on a board they can open
  const { reachable, cardTitle, childrenOf } = useMemo(() => {
    const childrenOf = new Map<string, string[]>()
    const cardTitle = new Map<string, string>()
    for (const el of Object.values(elements)) {
      if (el.type !== 'board' || !el.content?.childBoardId) continue
      const list = childrenOf.get(el.boardId) ?? []
      list.push(el.content.childBoardId)
      childrenOf.set(el.boardId, list)
      if (el.content.title) cardTitle.set(el.content.childBoardId, el.content.title)
    }
    const reachable = new Set<string>()
    const queue = Object.values(boards).filter((b) => !b.parentId).map((b) => b.id)
    while (queue.length) {
      const id = queue.shift()!
      if (reachable.has(id) || !boards[id]) continue
      reachable.add(id)
      queue.push(...(childrenOf.get(id) ?? []))
    }
    return { reachable, cardTitle, childrenOf }
  }, [boards, elements])

  // A board card cannot go into itself or any board inside it
  const blocked = useMemo(() => {
    const out = new Set<string>()
    const start = targetElement?.type === 'board' ? targetElement.content?.childBoardId : undefined
    const queue = start ? [start] : []
    while (queue.length) {
      const id = queue.shift()!
      if (out.has(id)) continue
      out.add(id)
      queue.push(...(childrenOf.get(id) ?? []))
    }
    return out
  }, [targetElement, childrenOf])

  const otherBoards = Object.values(boards).filter((b) => b.id !== activeBoardId && reachable.has(b.id) && !blocked.has(b.id))
  // Where each board sits ("Home › Branding"), so boards sharing a name can be told apart
  const boardPath = (b: (typeof otherBoards)[number]) => {
    const parts: string[] = []
    let parent = b.parentId ? boards[b.parentId] : undefined
    for (let depth = 0; parent && depth < 4; depth++) {
      parts.unshift(parent.title?.trim() || 'Untitled Board')
      parent = parent.parentId ? boards[parent.parentId] : undefined
    }
    if (parent) parts.unshift('…')
    return parts.join(' › ')
  }
  const moveTargets = otherBoards
    .map((b) => ({ board: b, title: b.title?.trim() || cardTitle.get(b.id)?.trim() || 'Untitled Board', path: boardPath(b) }))
    .sort((a, b) => a.title.localeCompare(b.title) || a.path.localeCompare(b.path))
  const cardCount = new Map<string, number>()
  const lastEdit = new Map<string, number>()
  for (const el of Object.values(elements)) {
    if (el.type !== 'line') cardCount.set(el.boardId, (cardCount.get(el.boardId) ?? 0) + 1)
    if (el.updatedAt > (lastEdit.get(el.boardId) ?? 0)) lastEdit.set(el.boardId, el.updatedAt)
  }
  const q = boardQuery.trim().toLowerCase()
  const shownTargets = q
    ? moveTargets.filter((t) => t.title.toLowerCase().includes(q) || t.path.toLowerCase().includes(q))
    : moveTargets
  const titleCount = new Map<string, number>()
  for (const t of moveTargets) titleCount.set(`${t.title}|${t.path}`, (titleCount.get(`${t.title}|${t.path}`) ?? 0) + 1)

  // Handlers for Canvas Menu
  const handlePaste = async () => {
    if (!canEdit) {
      onClose()
      return
    }
    try {
      const clipText = await navigator.clipboard?.readText().catch(() => '')
      const cards = clipText ? copiedCardsFor(clipText) : null
      if (cards && cards.length > 0) {
        useCanvasStore.getState().placeCards(cards, { x: menu.worldX, y: menu.worldY })
      } else {
        const storedRaw = localStorage.getItem('sm_whiteboard_card_clipboard')
        const stored = storedRaw ? (JSON.parse(storedRaw) as { cards?: CanvasElement[] }) : null
        if (stored?.cards?.length) {
          useCanvasStore.getState().placeCards(stored.cards, { x: menu.worldX, y: menu.worldY })
        } else if (clipText && clipText.trim()) {
          addElement('note', menu.worldX, menu.worldY, { text: `<p>${clipText.trim()}</p>` })
        }
      }
    } catch {
      // ignore clipboard errors
    }
    onClose()
  }

  const handleChooseTemplate = () => {
    useCanvasStore.getState().openTemplatePicker({ x: menu.clientX, y: menu.clientY }, activeBoardId)
    onClose()
  }

  const handleUndo = () => {
    if (canUndo && canEdit) undo()
    onClose()
  }

  const handleSelectAll = () => {
    const boardElementIds = Object.values(elements)
      .filter((el) => el.boardId === activeBoardId && el.parentId === null)
      .map((el) => el.id)
    selectMultipleElements(boardElementIds)
    onClose()
  }

  const handleNewElement = (type: any) => {
    if (!canEdit) return
    addElement(type, menu.worldX, menu.worldY)
    onClose()
  }

  const handleNewComment = () => {
    if (!canEdit) return
    startCommentDraft(menu.worldX, menu.worldY)
    onClose()
  }

  const handleNewImagePlaceholder = () => {
    if (!canEdit) return
    addElement('image', menu.worldX, menu.worldY, {
      caption: '',
      imageUrl: '',
    })
    onClose()
  }

  // Handlers for Element Context Menu
  // Cut / Copy / Duplicate act on all selected cards when this one is among them
  const handleCut = () => {
    if (!targetElement || !canEdit) return
    if (copyCardsToClipboard(chosenIds, elements, boards)) {
      if (chosenIds.length > 1) useCanvasStore.getState().deleteSelectedElements()
      else deleteElement(targetElement.id)
    }
    onClose()
  }

  const handleCopy = () => {
    if (!targetElement) return
    copyCardsToClipboard(chosenIds, elements, boards)
    onClose()
  }

  const handleDuplicate = () => {
    if (!targetElement || !canEdit) return
    useCanvasStore.getState().placeCards(collectCards(chosenIds, elements), null)
    onClose()
  }

  const handleSetColor = (colorHex: string) => {
    if (!targetElement || !canEdit) return
    updateElement(targetElement.id, {
      color: colorHex,
      content: {
        ...targetElement.content,
        color: colorHex,
        headerColor: colorHex,
        cardColor: colorHex,
      },
    } as any)
    onClose()
  }

  const handleMoveToBoard = (targetBoardId: string) => {
    if (!targetElement || !canEdit) return
    const idsToMove = selectedElementIds.includes(targetElement.id) ? selectedElementIds : [targetElement.id]
    idsToMove.forEach((id) => {
      updateElement(id, { boardId: targetBoardId, parentId: null })
    })
    onClose()
  }

  const handleMoveToTrash = () => {
    if (!targetElement || !canEdit) return
    deleteElement(targetElement.id)
    onClose()
  }

  const handleToggleLock = () => {
    if (!targetElement || !canEdit) return
    const nextLocked = !isLocked
    updateElement(targetElement.id, {
      locked: nextLocked,
      content: {
        ...targetElement.content,
        locked: nextLocked,
      },
    } as any)
    onClose()
  }

  const handleBringToFront = () => {
    if (!targetElement || !canEdit) return
    updateZIndex(targetElement.id, 'bringToFront')
    onClose()
  }

  const handleSendToBack = () => {
    if (!targetElement || !canEdit) return
    updateZIndex(targetElement.id, 'sendToBack')
    onClose()
  }

  const handleRenameElement = () => {
    if (!targetElement || !canEdit) return
    const c = targetElement.content as any
    const currentName = c?.title || c?.fileName || c?.name || c?.caption || ''
    const next = window.prompt('Rename', currentName)
    if (next !== null && next.trim()) {
      const trimmed = next.trim()
      if (targetElement.type === 'board' || targetElement.type === 'column' || targetElement.type === 'todo' || targetElement.type === 'link' || targetElement.type === 'document') {
        updateElement(targetElement.id, { content: { ...c, title: trimmed } } as any)
      } else if (targetElement.type === 'image') {
        updateElement(targetElement.id, { content: { ...c, caption: trimmed, showCaption: true } } as any)
      } else if (targetElement.type === 'file') {
        updateElement(targetElement.id, { content: { ...c, fileName: trimmed } } as any)
      } else if (targetElement.type === 'color') {
        updateElement(targetElement.id, { content: { ...c, name: trimmed } } as any)
      } else if (targetElement.type === 'heading') {
        updateElement(targetElement.id, { content: { ...c, text: trimmed } } as any)
      } else {
        updateElement(targetElement.id, { content: { ...c, text: `<h4>${trimmed}</h4>${c?.text || ''}` } } as any)
      }
    }
    onClose()
  }

  const handleConvertToBoard = () => {
    if (!targetElement || !canEdit) return
    const c = targetElement.content as any
    const title = c?.title || c?.caption || c?.fileName || 'New Board'
    const newBoardId = useCanvasStore.getState().createBoard(title, activeBoardId)
    addElement('board', targetElement.x, targetElement.y, {
      title,
      childBoardId: newBoardId,
      headerColor: '#64748b',
      icon: 'folder',
      cardCount: 1,
    })
    updateElement(targetElement.id, { boardId: newBoardId, parentId: null, x: 80, y: 80 })
    onClose()
  }

  const handleOpenBoardInNewTab = () => {
    if (!targetElement || targetElement.type !== 'board') return
    const childId = (targetElement.content as any)?.childBoardId
    if (childId) {
      window.open(`${window.location.pathname}?board=${encodeURIComponent(childId)}`, '_blank', 'noopener,noreferrer')
    }
    onClose()
  }

  const handleCreateBoardShortcut = () => {
    if (!targetElement || targetElement.type !== 'board' || !canEdit) return
    const c = targetElement.content as any
    addElement('board', targetElement.x + 32, targetElement.y + 32, {
      ...c,
      title: `${c?.title || 'Board'} (Shortcut)`,
    })
    onClose()
  }

  const handleCopyBoardLink = () => {
    if (!targetElement || targetElement.type !== 'board') return
    const childId = (targetElement.content as any)?.childBoardId
    if (childId) {
      const url = `${window.location.origin}${window.location.pathname}?board=${encodeURIComponent(childId)}`
      void navigator.clipboard?.writeText(url).catch(() => {})
    }
    onClose()
  }

  const handleConvertBoardToTemplate = () => {
    if (!targetElement || targetElement.type !== 'board') return
    const childId = (targetElement.content as any)?.childBoardId
    if (childId) {
      useCanvasStore.getState().openTemplatePicker({ x: menu.clientX, y: menu.clientY }, childId)
    }
    onClose()
  }

  const handleDownloadOriginalImage = () => {
    if (!targetElement) return
    const imgUrl = (targetElement as ImageElement).content?.imageUrl
    if (!imgUrl) return
    const filename = (targetElement as ImageElement).content?.caption || 'image'
    const a = document.createElement('a')
    a.href = imgUrl
    a.download = `${filename}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    onClose()
  }

  const handleReplaceImage = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !targetElement || !canEdit) return
    try {
      const { assetId, objectUrl, width, height, aspectRatio } = await saveImageBlob(file)
      const computedHeight = Math.round(targetElement.width / (aspectRatio || 1)) + 40
      updateElement(targetElement.id, {
        height: Math.max(120, computedHeight),
        content: {
          ...targetElement.content,
          assetId,
          imageUrl: objectUrl,
          originalWidth: width,
          originalHeight: height,
          aspectRatio,
          caption: (targetElement.content as any)?.caption || file.name.replace(/\.[^/.]+$/, ''),
        },
      } as any)
    } catch (err) {
      console.error('Failed to replace image from context menu', err)
    } finally {
      onClose()
    }
  }

  const handleToggleCropToGrid = () => {
    if (!targetElement || !canEdit) return
    const nextCrop = !isCropToGrid
    if (nextCrop) {
      const snappedW = Math.max(GRID_SIZE * 2, Math.round(targetElement.width / GRID_SIZE) * GRID_SIZE)
      const snappedH = Math.max(GRID_SIZE * 2, Math.round(targetElement.height / GRID_SIZE) * GRID_SIZE)
      const snappedX = Math.round(targetElement.x / GRID_SIZE) * GRID_SIZE
      const snappedY = Math.round(targetElement.y / GRID_SIZE) * GRID_SIZE
      updateElement(targetElement.id, {
        x: snappedX,
        y: snappedY,
        width: snappedW,
        height: snappedH,
        content: {
          ...targetElement.content,
          cropToGrid: true,
        },
      } as any)
    } else {
      updateElement(targetElement.id, {
        content: {
          ...targetElement.content,
          cropToGrid: false,
        },
      } as any)
    }
    onClose()
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      style={{
        position: 'fixed',
        left: `${posX}px`,
        top: `${posY}px`,
      }}
      className="bg-white rounded-lg shadow-2xl border border-gray-200 py-1 text-[#222834] text-[13px] font-normal z-[200] w-[240px] select-none animate-in fade-in zoom-in-95 duration-100"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Hidden file input for Image replacement */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {menu.type === 'canvas' ? (
        /* SCREEN / CANVAS CONTEXT MENU (IMAGE 2) */
        <div className="py-0.5">
          <button
            onClick={handlePaste}
            disabled={!canEdit}
            className={`w-full px-3.5 py-1.5 flex items-center justify-between text-left transition-colors ${
              canEdit ? 'hover:bg-[#f1f3f5] cursor-pointer' : 'opacity-40 cursor-not-allowed'
            }`}
          >
            <span>Paste</span>
            <span className="flex items-center gap-1">
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                Ctrl
              </kbd>
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                V
              </kbd>
            </span>
          </button>

          <div className="border-t border-gray-100 my-1" />

          <button
            onClick={handleUndo}
            disabled={!canUndo || !canEdit}
            className={`w-full px-3.5 py-1.5 flex items-center justify-between text-left transition-colors ${
              canUndo && canEdit ? 'hover:bg-[#f1f3f5] cursor-pointer' : 'opacity-40 cursor-not-allowed'
            }`}
          >
            <span>Undo</span>
            <span className="flex items-center gap-1">
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                Ctrl
              </kbd>
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                Z
              </kbd>
            </span>
          </button>

          <div className="border-t border-gray-100 my-1" />

          {aiEnabled && (
            <>
              <button
                onClick={() => {
                  askAi([])
                  onClose()
                }}
                className="w-full px-3.5 py-1.5 flex items-center gap-2 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors text-purple-700"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask AI about this board</span>
              </button>
              <div className="border-t border-gray-100 my-1" />
            </>
          )}

          <button
            onClick={handleSelectAll}
            className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            <span>Select All</span>
            <span className="flex items-center gap-1">
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                Ctrl
              </kbd>
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                A
              </kbd>
            </span>
          </button>

          <div className="border-t border-gray-100 my-1" />

          <button
            onClick={() => handleNewElement('note')}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            New Note
          </button>
          <button
            onClick={() => handleNewElement('link')}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            New Link
          </button>
          <button
            onClick={() => handleNewElement('todo')}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            New To-do
          </button>
          <button
            onClick={() => handleNewElement('line')}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            New Line
          </button>
          <button
            onClick={() => handleNewElement('board')}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            New Board
          </button>
          <button
            onClick={() => handleNewElement('column')}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            New Column
          </button>
          <button
            onClick={handleNewComment}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            New Comment
          </button>
          <button
            onClick={() => handleNewElement('table')}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            New Table
          </button>

          <div className="border-t border-gray-100 my-1" />

          {/* Change Board Background with Submenu */}
          <div
            className="relative"
            onMouseEnter={() => setActiveSubmenu('background')}
            onMouseLeave={() => setActiveSubmenu(null)}
          >
            <button className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors">
              <span>Change Board Background</span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            </button>

            {activeSubmenu === 'background' && (
              <div
                style={{
                  position: 'absolute',
                  left: posX + menuWidth + 180 > window.innerWidth ? '-185px' : '100%',
                  top: '-4px',
                }}
                className="bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[180px] z-50 text-[13px]"
              >
                {[
                  { id: 'dots' as const, label: 'Dots' },
                  { id: 'grid' as const, label: 'Grid' },
                  { id: 'plain' as const, label: 'Plain White' },
                  { id: 'dark' as const, label: 'Dark Slate' },
                ].map((item) => {
                  const isSelected = (currentBg || 'dots') === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onChangeBg?.(item.id)
                        onClose()
                      }}
                      className={`w-full px-3 py-1.5 text-left cursor-pointer flex items-center justify-between transition-colors ${
                        isSelected
                          ? 'bg-blue-50 text-blue-600 font-semibold'
                          : 'text-gray-700 hover:bg-[#f1f3f5]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="border-t border-gray-100 my-1" />

          <button
            onClick={handleChooseTemplate}
            disabled={!canEdit}
            className={`w-full px-3.5 py-1.5 text-left transition-colors ${
              canEdit ? 'hover:bg-[#f1f3f5] cursor-pointer' : 'opacity-40 cursor-not-allowed'
            }`}
          >
            Choose Template
          </button>

          <button
            onClick={handleNewImagePlaceholder}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            New Image/File Placeholder
          </button>
        </div>
      ) : (
        /* ELEMENT CONTEXT MENUS (IMAGE 2 & IMAGE 3) */
        <div className="py-0.5">
          {/* UNGROUP A COLUMN (one right-clicked, or columns among the selection) */}
          {canEdit && columnIds.length > 0 && multiIds.length === 0 && (
            <>
              <button
                onClick={handleUngroup}
                className="w-full px-3.5 py-1.5 flex items-center gap-2 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                <Ungroup className="w-3.5 h-3.5 text-gray-500" />
                <span>Ungroup column</span>
              </button>
              <div className="border-t border-gray-100 my-1" />
            </>
          )}

          {/* SEVERAL CARDS SELECTED */}
          {canEdit && (groupable.length > 1 || connectable.length > 1 || columnIds.length > 0 || linkedCount > 0) && multiIds.length > 1 && (
            <>
              <div className="px-3.5 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                {multiIds.length} cards selected
              </div>
              {groupable.length > 1 && (
                <button
                  onClick={handleGroupIntoColumn}
                  className="w-full px-3.5 py-1.5 flex items-center gap-2 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
                >
                  <Columns3 className="w-3.5 h-3.5 text-gray-500" />
                  <span>Group into column</span>
                </button>
              )}
              {connectable.length > 1 && (
                <button
                  onClick={handleConnectWithLines}
                  className="w-full px-3.5 py-1.5 flex items-center gap-2 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
                >
                  <Spline className="w-3.5 h-3.5 text-gray-500" />
                  <span>Connect with lines</span>
                </button>
              )}
              {columnIds.length > 0 && (
                <button
                  onClick={handleUngroup}
                  className="w-full px-3.5 py-1.5 flex items-center gap-2 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
                >
                  <Ungroup className="w-3.5 h-3.5 text-gray-500" />
                  <span>{columnIds.length === 1 ? 'Ungroup column' : `Ungroup ${columnIds.length} columns`}</span>
                </button>
              )}
              {linkedCount > 0 && (
                <button
                  onClick={handleRemoveLines}
                  className="w-full px-3.5 py-1.5 flex items-center gap-2 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
                >
                  <Unlink className="w-3.5 h-3.5 text-gray-500" />
                  <span>{linkedCount === 1 ? 'Remove connecting line' : `Remove ${linkedCount} connecting lines`}</span>
                </button>
              )}
              <div className="border-t border-gray-100 my-1" />
            </>
          )}

          {/* AI about the chosen card(s) */}
          {aiEnabled && targetElement && targetElement.type !== 'line' && (
            <>
              <div
                className="relative"
                onMouseEnter={() => setActiveSubmenu('ai')}
                onMouseLeave={() => setActiveSubmenu(null)}
              >
                <button
                  onClick={() => handleAskAi()}
                  className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
                >
                  <span className="flex items-center gap-2 text-purple-700">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{chosenIds.length > 1 ? `Ask AI about ${chosenIds.length} cards` : 'Ask AI'}</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                </button>
                {activeSubmenu === 'ai' && (
                  <div
                    style={{
                      position: 'absolute',
                      left: posX + menuWidth + 190 > window.innerWidth ? '-195px' : '100%',
                      top: '-4px',
                    }}
                    className="bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[190px] z-50 text-[13px]"
                  >
                    {(Object.keys(QUICK_ACTION_PROMPTS) as AiQuickAction[]).map((a) => (
                      <button
                        key={a}
                        onClick={() => handleAskAi(a)}
                        className="w-full px-3 py-1.5 hover:bg-[#f1f3f5] text-left cursor-pointer"
                      >
                        {QUICK_ACTION_PROMPTS[a].label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="border-t border-gray-100 my-1" />
            </>
          )}

          {targetElement?.type !== 'board' && (
            <button
              onClick={handlePaste}
              disabled={!canEdit}
              className={`w-full px-3.5 py-1.5 flex items-center justify-between text-left transition-colors ${
                canEdit ? 'hover:bg-[#f1f3f5] cursor-pointer' : 'opacity-40 cursor-not-allowed'
              }`}
            >
              <span>Paste</span>
              <span className="flex items-center gap-1">
                <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                  Ctrl
                </kbd>
                <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                  V
                </kbd>
              </span>
            </button>
          )}

          <button
            onClick={handleCut}
            className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            <span>Cut</span>
            <span className="flex items-center gap-1">
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                Ctrl
              </kbd>
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                X
              </kbd>
            </span>
          </button>
          <button
            onClick={handleCopy}
            className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            <span>Copy</span>
            <span className="flex items-center gap-1">
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                Ctrl
              </kbd>
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                C
              </kbd>
            </span>
          </button>
          <button
            onClick={handleDuplicate}
            className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            <span>Duplicate</span>
            <span className="flex items-center gap-1">
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                Ctrl
              </kbd>
              <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1 py-0.2 rounded font-sans">
                D
              </kbd>
            </span>
          </button>

          {/* Card Colour Picker Submenu */}
          <div
            className="relative"
            onMouseEnter={() => setActiveSubmenu('color')}
            onMouseLeave={() => setActiveSubmenu(null)}
          >
            <button className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors">
              <span className="flex items-center gap-2">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-gray-300 shrink-0 shadow-2xs"
                  style={{ backgroundColor: (targetElement?.content as any)?.color || (targetElement as any)?.color || '#fffbeb' }}
                />
                <span>Change Card Colour</span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            </button>

            {activeSubmenu === 'color' && (
              <div
                style={{
                  position: 'absolute',
                  left: posX + menuWidth + 180 > window.innerWidth ? '-185px' : '100%',
                  top: '-4px',
                }}
                className="bg-white rounded-lg shadow-xl border border-gray-200 p-2 min-w-[170px] z-50 text-[13px]"
              >
                <div className="text-[11px] font-medium text-gray-400 px-1.5 pb-1.5 uppercase tracking-wider">
                  Select Colour
                </div>
                <div className="grid grid-cols-4 gap-1.5 p-1">
                  {[
                    { label: 'White', hex: '#ffffff' },
                    { label: 'Cream', hex: '#fffbeb' },
                    { label: 'Peach', hex: '#fff7ed' },
                    { label: 'Rose', hex: '#ffe4e6' },
                    { label: 'Lavender', hex: '#faf5ff' },
                    { label: 'Sky', hex: '#eff6ff' },
                    { label: 'Mint', hex: '#f0fdf4' },
                    { label: 'Dark', hex: '#1e293b' },
                  ].map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => handleSetColor(c.hex)}
                      className="w-7 h-7 rounded-md border border-gray-300 hover:scale-115 transition-transform flex items-center justify-center cursor-pointer shadow-2xs"
                      style={{ backgroundColor: c.hex }}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Move to Board with Submenu (only display when other boards are present) */}
          {otherBoards.length > 0 && (
            <div
              className="relative"
              onMouseEnter={() => setActiveSubmenu('move')}
              onMouseLeave={() => {
                if (!boardQuery) setActiveSubmenu(null)
              }}
            >
              <button className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors">
                <span>Move to Board</span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
              </button>

              {activeSubmenu === 'move' && (
                <div
                  style={{
                    position: 'absolute',
                    left: posX + menuWidth + 200 > window.innerWidth ? '-205px' : '100%',
                    top: '-4px',
                  }}
                  className="bg-white rounded-lg shadow-xl border border-gray-200 pb-1 w-[240px] max-h-72 overflow-y-auto overscroll-contain z-50 text-[13px]"
                >
                  <div className="sticky top-0 bg-white p-1.5 border-b border-gray-100 z-10">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        autoFocus
                        type="text"
                        value={boardQuery}
                        onChange={(e) => setBoardQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && shownTargets.length === 1) handleMoveToBoard(shownTargets[0].board.id)
                        }}
                        placeholder="Search boards"
                        aria-label="Search boards"
                        className="w-full h-7 pl-7 pr-2 text-[12px] bg-gray-50 border border-gray-200 rounded-md outline-none focus:border-gray-400 focus:bg-white placeholder:text-gray-400"
                      />
                    </div>
                  </div>
                  {shownTargets.length === 0 && (
                    <div className="px-3 py-3 text-[12px] text-gray-400 text-center">No boards match “{boardQuery.trim()}”</div>
                  )}
                  {shownTargets.map(({ board: b, title, path }) => {
                    const same = (titleCount.get(`${title}|${path}`) ?? 0) > 1
                    const cards = cardCount.get(b.id) ?? 0
                    const edited = Math.max(b.updatedAt || 0, lastEdit.get(b.id) ?? 0, b.createdAt || 0)
                    const created = new Date(b.createdAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
                    const sub = [path ? `in ${path}` : 'Top level', `${cards} ${cards === 1 ? 'card' : 'cards'}`, `edited ${formatRelativeTime(edited)}`]
                      .filter(Boolean)
                      .join(' · ')
                    return (
                      <button
                        key={b.id}
                        onClick={() => handleMoveToBoard(b.id)}
                        className="w-full px-3 py-1.5 hover:bg-[#f1f3f5] text-left cursor-pointer flex flex-col min-w-0"
                        title={`${path ? `${path} › ${title}` : title}
Created ${created}${same ? ' (another board has this name)' : ''}`}
                      >
                        <span className="truncate w-full">{title}</span>
                        <span className="truncate w-full text-[11px] text-gray-400 leading-tight">{sub}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleMoveToTrash}
            className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            <span>Move to Trash</span>
            <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1.5 py-0.2 rounded font-sans">
              Backspace
            </kbd>
          </button>

          {/* RENAME */}
          {targetElement && (
            <>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={handleRenameElement}
                className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                <span>Rename</span>
                <kbd className="bg-gray-100 border border-gray-200 text-gray-500 text-[10px] px-1.5 py-0.2 rounded font-sans">
                  ↵
                </kbd>
              </button>
            </>
          )}

          {/* BOARD-SPECIFIC ITEMS (IMAGE 1) OR CONVERT TO BOARD (IMAGE 3) */}
          {targetElement?.type === 'board' ? (
            <>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={handleOpenBoardInNewTab}
                className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                Open in New Tab
              </button>
              <button
                onClick={handleCreateBoardShortcut}
                className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                Create a Shortcut to This Board
              </button>
              <button
                onClick={handleCopyBoardLink}
                className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                Copy a Link to This Board
              </button>
              <button
                onClick={handleConvertBoardToTemplate}
                className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                Convert to Template
              </button>
            </>
          ) : targetElement ? (
            <>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={handleConvertToBoard}
                className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                Convert to Board
              </button>
            </>
          ) : null}

          {/* IMAGE SPECIFIC ITEMS (IMAGE 2) */}
          {isImage && (
            <>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={handleDownloadOriginalImage}
                className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                Download Original Image
              </button>
              <button
                onClick={handleReplaceImage}
                className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                Replace Image
              </button>
              <button
                onClick={handleToggleCropToGrid}
                className="w-full px-3.5 py-1.5 flex items-center justify-between hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                <span>Crop Image to Fit Dot Grid</span>
                {isCropToGrid && <Check className="w-3.5 h-3.5 text-gray-700" />}
              </button>
            </>
          )}

          {/* LOCK POSITION */}
          <div className="border-t border-gray-100 my-1" />
          <button
            onClick={handleToggleLock}
            className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
          >
            {isLocked ? 'Unlock Position' : 'Lock Position'}
          </button>

          {/* BRING TO FRONT / SEND TO BACK (IMAGE 3: shown on non-board cards) */}
          {targetElement?.type !== 'board' && (
            <>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={handleBringToFront}
                className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                Bring to Front
              </button>
              <button
                onClick={handleSendToBack}
                className="w-full px-3.5 py-1.5 hover:bg-[#f1f3f5] cursor-pointer text-left transition-colors"
              >
                Send to Back
              </button>
            </>
          )}

          {/* FOOTER: AVATAR + TIME CREATED/MODIFIED */}
          {targetElement && (
            <>
              <div className="border-t border-gray-100 my-1" />
              <div className="px-3.5 py-2 flex items-center gap-2.5 text-[11px] text-gray-500 leading-tight">
                <div
                  title={badgeName}
                  className="w-7 h-7 rounded-full overflow-hidden bg-gradient-to-tr from-milanote-blue to-purple-400 shrink-0 ring-2 ring-white shadow-xs flex items-center justify-center"
                >
                  {badgeAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={badgeAvatar} alt={badgeName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[11px] font-semibold text-white">
                      {(badgeName || 'U').charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <span className="block text-[12px] font-semibold text-milanote-dark truncate">
                    {badgeName}
                    {createdByMe && <span className="font-normal text-gray-400"> (you)</span>}
                  </span>
                  <span
                    className="block leading-snug"
                    title={`Created ${new Date(targetElement.createdAt || Date.now()).toLocaleString()}`}
                  >
                    Created {formatRelativeTime(targetElement.createdAt || Date.now())}
                  </span>
                  {targetElement.updatedAt && targetElement.updatedAt > (targetElement.createdAt || 0) + 60000 && (
                    <span className="block leading-snug" title={`Modified ${new Date(targetElement.updatedAt).toLocaleString()}`}>
                      Modified {formatRelativeTime(targetElement.updatedAt)}
                    </span>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>,
    document.body
  )
}
