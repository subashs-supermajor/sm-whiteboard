'use client'

import React, { useRef, useState, useCallback, useEffect } from 'react'
import { CanvasElement, ConnectorAnchor } from '@/types/elements'
import { ignoreNextTouchRelease } from '@/lib/touchRelease'
import { useCanvasStore } from '@/store/canvasStore'
import { NoteElementView } from './NoteElementView'
import { LinkElementView } from './LinkElementView'
import { TodoElementView } from './TodoElementView'
import { ColumnElementView } from './ColumnElementView'
import { ImageElementView } from './ImageElementView'
import { BoardCardView } from './BoardCardView'
import { DrawElementView } from './DrawElementView'
import { SketchElementView } from './SketchElementView'
import { ColorElementView } from './ColorElementView'
import { DocumentElementView } from './DocumentElementView'
import { AudioElementView, VideoElementView, MapElementView } from './MediaElementViews'
import { HeadingElementView, TableElementView } from './TextBlockElementViews'
import { FileElementView } from './FileElementView'
import { Trash2, Copy, Lock } from 'lucide-react'
import { NotUploadedBadge } from './NotUploadedBadge'
import { findColumnDropTarget, highlightColumn } from '@/lib/columnDropTarget'
import { computeSmartGuides } from '@/lib/smartGuides'
import { usePreferences } from '@/lib/preferences'
import { pushDownForGrowth } from '@/lib/overlap'

const PRESET_LABEL_COLORS: Record<string, string> = {
  'In Progress': '#f59e0b',
  'Approved': '#10b981',
  'In Review': '#3b82f6',
  'Urgent': '#ef4444',
  'Ideas': '#8b5cf6',
}

/** Pointer movement (screen px) before a press on a card becomes a drag */
const DRAG_THRESHOLD_PX = 3
/** The card only tilts up once it is clearly being carried, not on a click */
const LIFT_THRESHOLD_PX = 14
/** A finger wobbles more than a mouse: it must move this far before the card follows */
const TOUCH_DRAG_THRESHOLD_PX = 10
/** Holding a finger still this long opens the card menu */
const LONG_PRESS_MS = 500

interface ElementWrapperProps {
  element: CanvasElement
  zoom: number
  onOpenBoard: (childBoardId: string, title: string) => void
}

export function ElementWrapper({ element, zoom, onOpenBoard }: ElementWrapperProps) {
  // Line connectors are rendered in dedicated SVG ConnectorLayer
  if (element.type === 'line') return null

  const isSelected = useCanvasStore((s) => s.selectedElementIds.includes(element.id))
  const isHighlighted = useCanvasStore((s) => s.highlightedElementId === element.id)
  const selectElement = useCanvasStore((s) => s.selectElement)
  const moveElement = useCanvasStore((s) => s.moveElement)
  const moveElements = useCanvasStore((s) => s.moveElements)
  const resizeElement = useCanvasStore((s) => s.resizeElement)
  const setSmartGuides = useCanvasStore((s) => s.setSmartGuides)
  const deleteElement = useCanvasStore((s) => s.deleteElement)
  const duplicateElement = useCanvasStore((s) => s.duplicateElement)
  const moveElementIntoColumn = useCanvasStore((s) => s.moveElementIntoColumn)
  const canCurrentUserEdit = useCanvasStore((s) => s.canCurrentUserEdit)
  // Subscribe to the role itself: the function above is a stable reference,
  // so without this the component would not re-render when the role changes.
  useCanvasStore((s) => s.activeRole)
  const previewingTemplateId = useCanvasStore((s) => s.previewingTemplateId)
  const isTemplatePickerOpen = useCanvasStore((s) => s.isTemplatePickerOpen)
  const isTemplatePreview = Boolean(isTemplatePickerOpen && previewingTemplateId !== null)
  const canEdit = canCurrentUserEdit()

  // Connector creation state
  const connectionMode = useCanvasStore((s) => s.connectionMode)
  const setConnectionMode = useCanvasStore((s) => s.setConnectionMode)
  const connectingState = useCanvasStore((s) => s.connectingState)
  const startConnecting = useCanvasStore((s) => s.startConnecting)
  const updateConnecting = useCanvasStore((s) => s.updateConnecting)
  const completeConnecting = useCanvasStore((s) => s.completeConnecting)
  const cancelConnecting = useCanvasStore((s) => s.cancelConnecting)

  const [isHovered, setIsHovered] = useState(false)
  const isConnectionTarget = connectingState?.targetId === element.id
  const isConnectionSource = connectingState?.sourceId === element.id

  const dragEffects3d = usePreferences((s) => s.prefs.dragEffects3d)
  const preventOverlap = usePreferences((s) => s.prefs.preventOverlap)

  const isLocked = Boolean(element.locked || (element.content as any)?.locked)
  const activeLabels: string[] = (element.content as any)?.labels || []
  const activeReactions: string[] = (element.content as any)?.reactions || []

  // Dragging state
  const [isDragging, setIsDragging] = useState(false)
  // True once the pointer has really moved (a click does not lift the card)
  const [isLifted, setIsLifted] = useState(false)
  const dragStartRef = useRef<{
    startX: number
    startY: number
    initX: number
    initY: number
    moved: boolean
    lastX: number
    lastY: number
    collapseOnClick: boolean
    beforeElements: Record<string, CanvasElement> | null
    groupInit: Array<{ id: string; x: number; y: number }>
  }>({
    startX: 0,
    startY: 0,
    initX: element.x,
    initY: element.y,
    moved: false,
    lastX: 0,
    lastY: 0,
    collapseOnClick: false,
    beforeElements: null,
    groupInit: [],
  })
  // Columns and boards cannot go inside a column
  const canEnterColumn = element.parentId === null && element.type !== 'column'

  // Resizing state
  const [isResizing, setIsResizing] = useState(false)
  const [resizeDir, setResizeDir] = useState<'both' | 'horizontal' | 'vertical'>('both')
  const resizeStartRef = useRef<{
    startX: number
    startY: number
    initW: number
    initH: number
    moved: boolean
    beforeElements: Record<string, CanvasElement> | null
  }>({ startX: 0, startY: 0, initW: element.width, initH: element.height, moved: false, beforeElements: null })

  // Mouse Down for Dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    // The right button opens the card menu (onContextMenu); it must not
    // replace a multi-selection or start a drag
    if (e.button === 2) {
      e.stopPropagation()
      return
    }
    // A card inside a column: select that card, never the column, and leave
    // moving it to the card's own drag. Starting the column's drag here made
    // the column follow the pointer too, and as the browser's drag swallows
    // the mouse release, the column then stayed stuck to the pointer.
    const childNode =
      element.type === 'column' && !connectionMode
        ? ((e.target as HTMLElement).closest('[data-column-child-id]') as HTMLElement | null)
        : null
    if (childNode) {
      e.stopPropagation()
      const childId = childNode.dataset.columnChildId
      if (childId) selectElement(childId, e.shiftKey || e.metaKey || e.ctrlKey)
      return
    }

    // If element is locked or user cannot edit, allow selecting for inspection but block dragging or connection
    if (!canEdit || isLocked) {
      e.stopPropagation()
      selectElement(element.id, e.shiftKey || e.metaKey || e.ctrlKey)
      return
    }

    // If Connection Mode is active, clicking this card picks source or target
    if (connectionMode) {
      e.stopPropagation()
      e.preventDefault()
      if (!connectingState) {
        // Pick as source card
        const startX = element.x + element.width
        const startY = element.y + element.height / 2
        startConnecting(element.id, 'auto', startX, startY)
      } else if (connectingState.sourceId !== element.id) {
        // Pick as destination card to complete connection
        completeConnecting(element.id)
      }
      return
    }

    // Text that is being edited, buttons and links keep the press. Text that is
    // not being edited (a note's body, a to-do's tasks) drags the card once the
    // pointer moves; a plain click there still edits as before.
    const target = e.target as HTMLElement
    const focusedField =
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') &&
      target === document.activeElement
    if (
      focusedField ||
      target.isContentEditable ||
      target.closest('[contenteditable="true"]') ||
      target.closest('button, a, select, audio, video, input[type="checkbox"], input[type="range"]') ||
      // Interactive areas inside cards (sketch pad, live embeds, table cells)
      target.closest('[data-no-drag]')
    ) {
      const isMulti = e.shiftKey || e.metaKey || e.ctrlKey
      const alreadySel = useCanvasStore.getState().selectedElementIds.includes(element.id)
      if (isMulti || !alreadySel) {
        selectElement(element.id, isMulti)
      }
      return
    }

    e.stopPropagation()
    const isMultiModifier = e.shiftKey || e.metaKey || e.ctrlKey
    const preState = useCanvasStore.getState()
    const wasSelected = preState.selectedElementIds.includes(element.id)
    let collapseOnClick = false

    if (isMultiModifier) {
      selectElement(element.id, true)
      // If Shift/Ctrl/Cmd click deselected this card, do not start dragging it
      if (wasSelected) return
    } else if (wasSelected && preState.selectedElementIds.length > 1) {
      // Keep multi-selection intact so dragging moves all selected cards together;
      // if the pointer doesn't move, mouseUp will collapse selection to this card.
      collapseOnClick = true
    } else {
      selectElement(element.id, false)
    }

    const dragState = useCanvasStore.getState()
    const groupInit = dragState.selectedElementIds
      .map((id) => dragState.elements[id])
      .filter(
        (el): el is CanvasElement =>
          Boolean(el) &&
          el.boardId === dragState.activeBoardId &&
          el.parentId === null &&
          el.type !== 'line' &&
          !el.locked &&
          !(el.content as { locked?: boolean } | undefined)?.locked
      )
      .map((el) => ({ id: el.id, x: el.x, y: el.y }))

    setIsDragging(true)
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initX: element.x,
      initY: element.y,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY,
      collapseOnClick,
      beforeElements: dragState.elements,
      groupInit: groupInit.length > 0 ? groupInit : [{ id: element.id, x: element.x, y: element.y }],
    }
  }

  // Mouse Down for Resize Handle
  const handleResizeMouseDown = (e: React.MouseEvent, dir: 'both' | 'horizontal' | 'vertical' = 'both') => {
    if (!canEdit || isLocked) return
    e.stopPropagation()
    e.preventDefault()
    setResizeDir(dir)
    setIsResizing(true)
    resizeStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initW: element.width,
      initH: element.height,
      moved: false,
      beforeElements: useCanvasStore.getState().elements,
    }
  }

  // Global Mouse Move & Up handlers
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (isDragging) {
        const start = dragStartRef.current
        // A click is not a drag: ignore pointer jitter under 3 screen pixels
        const distance = Math.hypot(e.clientX - start.startX, e.clientY - start.startY)
        const threshold = (e as PointerEvent).pointerType && (e as PointerEvent).pointerType !== 'mouse' ? TOUCH_DRAG_THRESHOLD_PX : DRAG_THRESHOLD_PX
        if (!start.moved && distance < threshold) return
        if (distance >= LIFT_THRESHOLD_PX) setIsLifted(true)
        if (!start.moved) {
          // The press may have focused a task's text or begun selecting words: drop both
          const active = document.activeElement as HTMLElement | null
          if (active && rootRef.current?.contains(active)) active.blur()
        }
        window.getSelection()?.removeAllRanges()
        start.moved = true
        start.lastX = e.clientX
        start.lastY = e.clientY
        if (canEnterColumn && start.groupInit.length <= 1) {
          highlightColumn(findColumnDropTarget(e.clientX, e.clientY, element.id)?.columnId ?? null)
        }
        const dx = (e.clientX - dragStartRef.current.startX) / zoom
        const dy = (e.clientY - dragStartRef.current.startY) / zoom
        const disableSnap = e.altKey || element.parentId !== null
        const storeState = useCanvasStore.getState()
        const boardEls = Object.values(storeState.elements).filter((el) => el.boardId === storeState.activeBoardId)

        // Compute Smart Guides (alignment & margin/gap indicators)
        let snappedDx = dx
        let snappedDy = dy
        if (element.parentId === null) {
          const movingIds = new Set(start.groupInit.map((item) => item.id))
          let minX = Infinity
          let minY = Infinity
          let maxR = -Infinity
          let maxB = -Infinity
          for (const item of start.groupInit) {
            const el = storeState.elements[item.id]
            const w = el?.width ?? element.width
            const h = el?.height ?? element.height
            minX = Math.min(minX, item.x + dx)
            minY = Math.min(minY, item.y + dy)
            maxR = Math.max(maxR, item.x + dx + w)
            maxB = Math.max(maxB, item.y + dy + h)
          }
          const rawRect = { x: minX, y: minY, width: maxR - minX, height: maxB - minY }
          const { snappedX, snappedY, guides } = computeSmartGuides(rawRect, movingIds, boardEls, zoom, disableSnap)
          snappedDx = dx + (snappedX - rawRect.x)
          snappedDy = dy + (snappedY - rawRect.y)
          setSmartGuides(guides)
        }

        // Free movement during drag (commitToHistory: false)
        if (start.groupInit.length > 1) {
          moveElements(
            start.groupInit.map((item) => ({ id: item.id, x: item.x + snappedDx, y: item.y + snappedDy })),
            false
          )
        } else {
          const rawX = dragStartRef.current.initX + snappedDx
          const rawY = dragStartRef.current.initY + snappedDy
          moveElement(element.id, rawX, rawY, false)
        }
      } else if (isResizing) {
        resizeStartRef.current.moved = true
        const dx = (e.clientX - resizeStartRef.current.startX) / zoom
        const dy = (e.clientY - resizeStartRef.current.startY) / zoom
        const isDoc = element.type === 'document'
        const isFile = element.type === 'file'
        const isNote = element.type === 'note'
        const isVideo = element.type === 'video'
        const isImage = element.type === 'image'
        const isPreviewFile =
          isFile && /\.(pdf|docx?|txt|md|csv|xlsx?|pptx?)$/i.test(element.content.fileName || '')
        const minW = isDoc || isFile ? 140 : isVideo ? 220 : isNote ? 180 : isImage ? 160 : 80
        const maxW = isDoc || isFile || isNote ? 960 : isVideo ? 960 : isImage ? Infinity : 1200
        const minH = isDoc || isPreviewFile || isFile ? 120 : isVideo ? 160 : isImage ? 120 : isNote ? 80 : 60
        const maxH = isDoc || isFile || isNote ? 960 : isVideo ? 760 : isImage ? Infinity : 1200

        const nextW = resizeStartRef.current.initW + dx
        let nextH = resizeStartRef.current.initH + dy
        const rawW = resizeDir === 'vertical' ? resizeStartRef.current.initW : Math.min(Math.max(nextW, minW), maxW)
        const isPdfOrPptx = isFile && /\.(pdf|pptx?)$/i.test(element.content.fileName || '')
        if (isImage && resizeDir === 'both' && resizeStartRef.current.initW > 0 && resizeStartRef.current.initH > 0) {
          const hasCaption = Boolean(element.content.showCaption && !element.content.backgroundRemoved)
          const captionH = hasCaption ? 40 : 0
          const imgAspect =
            element.content.aspectRatio && element.content.aspectRatio > 0
              ? element.content.aspectRatio
              : resizeStartRef.current.initW / Math.max(40, resizeStartRef.current.initH - captionH)
          nextH = rawW / imgAspect + captionH
        } else if (isPdfOrPptx && resizeDir === 'both' && resizeStartRef.current.initW > 0 && resizeStartRef.current.initH > 0) {
          const ratio = resizeStartRef.current.initH / resizeStartRef.current.initW
          nextH = rawW * ratio
        }
        const rawH = resizeDir === 'horizontal' ? resizeStartRef.current.initH : Math.min(Math.max(nextH, minH), maxH)
        resizeElement(element.id, rawW, rawH, false)
      }
    },
    [isDragging, isResizing, resizeDir, zoom, element.id, element.parentId, element.width, element.height, moveElement, moveElements, resizeElement, setSmartGuides, canEnterColumn]
  )

  const handleMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false)
      setIsLifted(false)
      setSmartGuides(null)
      // Only a real drag commits. A plain click
      // leaves the card exactly where it is: cards placed off the grid, such
      // as template columns, used to jump to the nearest grid point.
      const start = dragStartRef.current
      if (start.moved) {
        // The click that follows a drag must not open the note for editing
        const swallow = (ev: MouseEvent) => {
          ev.stopPropagation()
          ev.preventDefault()
        }
        window.addEventListener('click', swallow, { capture: true, once: true })
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
        highlightColumn(null)
        const target =
          canEnterColumn && start.groupInit.length <= 1
            ? findColumnDropTarget(start.lastX, start.lastY, element.id)
            : null
        if (target) {
          // Back to the starting point first, so undo returns the card there
          moveElement(element.id, start.initX, start.initY, false)
          moveElementIntoColumn(element.id, target.columnId, target.index)
        } else if (start.groupInit.length > 1) {
          const curEls = useCanvasStore.getState().elements
          moveElements(
            start.groupInit.map((item) => {
              const cur = curEls[item.id]
              return { id: item.id, x: cur ? cur.x : item.x, y: cur ? cur.y : item.y }
            }),
            true,
            start.beforeElements ?? undefined
          )
        } else {
          moveElement(element.id, element.x, element.y, true, start.beforeElements ?? undefined)
        }
      } else if (start.collapseOnClick) {
        selectElement(element.id, false)
      }
      start.beforeElements = null
      start.groupInit = []
    }
    if (isResizing) {
      setIsResizing(false)
      if (resizeStartRef.current.moved) {
        // Commit final dimensions to history and localStorage with 60px snapping
        resizeElement(
          element.id,
          element.width,
          element.height,
          true,
          resizeStartRef.current.beforeElements ?? undefined
        )
      }
      resizeStartRef.current.beforeElements = null
    }
  }, [isDragging, isResizing, zoom, element.id, element.x, element.y, element.width, element.height, moveElement, moveElements, resizeElement, selectElement, setSmartGuides, canEnterColumn, moveElementIntoColumn])

  useEffect(() => {
    if (isDragging || isResizing) {
      // Embedded players (YouTube, PDFs) would swallow the mouse release and
      // leave the card stuck to the pointer, so they ignore the mouse meanwhile
      document.body.classList.add('card-dragging')
      const end = () => handleMouseUp()
      // Fingers and pens send pointer events only (no mousemove while dragging)
      const touchMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') handleMouseMove(e)
      }
      const touchUp = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') handleMouseUp()
      }
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      window.addEventListener('pointermove', touchMove)
      window.addEventListener('pointerup', touchUp)
      window.addEventListener('pointercancel', touchUp)
      window.addEventListener('blur', end)
      return () => {
        document.body.classList.remove('card-dragging')
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
        window.removeEventListener('pointermove', touchMove)
        window.removeEventListener('pointerup', touchUp)
        window.removeEventListener('pointercancel', touchUp)
        window.removeEventListener('blur', end)
      }
    }
  }, [isDragging, isResizing, handleMouseMove, handleMouseUp])

  // The card menu (right-click, or a long press on touch screens). A card
  // inside a column gets its own menu, not the column's.
  const openCardMenu = (pressed: HTMLElement, clientX: number, clientY: number) => {
    const childId =
      element.type === 'column'
        ? (pressed.closest('[data-column-child-id]') as HTMLElement | null)?.dataset.columnChildId
        : undefined
    const target = (childId && useCanvasStore.getState().elements[childId]) || element
    // Opening it on one of several selected cards keeps them all selected
    if (!useCanvasStore.getState().selectedElementIds.includes(target.id)) selectElement(target.id)
    window.dispatchEvent(new CustomEvent('open-element-context-menu', { detail: { element: target, clientX, clientY } }))
  }

  // Touch: a finger drags the card like the mouse does; holding it still for
  // half a second opens the card menu instead
  const longPressRef = useRef<{ timer: ReturnType<typeof setTimeout>; cleanup: () => void } | null>(null)
  const cancelLongPress = () => {
    longPressRef.current?.cleanup()
    longPressRef.current = null
  }
  useEffect(() => cancelLongPress, [])
  const handleTouchPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' || !e.isPrimary || isTemplatePreview) return
    cancelLongPress()
    const pressed = e.target as HTMLElement
    // Typing in a field or a card being edited keeps the phone's own text selection
    const editing = pressed.closest('input, textarea, select, [contenteditable="true"]')
    handleMouseDown(e)
    if (editing) return
    const { clientX, clientY, pointerId } = e
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId === pointerId && Math.hypot(ev.clientX - clientX, ev.clientY - clientY) > 10) cancelLongPress()
    }
    const onEnd = (ev: PointerEvent) => {
      if (ev.pointerId === pointerId) cancelLongPress()
    }
    const timer = setTimeout(() => {
      cancelLongPress()
      if (dragStartRef.current.moved) return // already being carried
      setIsDragging(false)
      setIsLifted(false)
      if (navigator.vibrate) navigator.vibrate(15)
      ignoreNextTouchRelease()
      openCardMenu(pressed, clientX, clientY)
    }, LONG_PRESS_MS)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
    longPressRef.current = {
      timer,
      cleanup: () => {
        clearTimeout(timer)
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onEnd)
        window.removeEventListener('pointercancel', onEnd)
      },
    }
  }
  /** Resize handles also answer to a finger */
  const touchResize = (dir: 'both' | 'horizontal' | 'vertical') => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') handleResizeMouseDown(e, dir)
  }

  // Settings → Preferences → Prevent cards from overlapping: when this card
  // grows while being edited, push the cards below it down
  const rootRef = useRef<HTMLDivElement>(null)
  const autoHeight = ['note', 'todo', 'column', 'heading', 'table'].includes(element.type)
  useEffect(() => {
    const el = rootRef.current
    if (!el || !autoHeight || element.parentId !== null || typeof ResizeObserver === 'undefined') return
    let last: number | null = null
    const ro = new ResizeObserver(() => {
      const h = el.offsetHeight
      const previous = last
      last = h
      if (previous === null || h <= previous + 1) return
      const state = useCanvasStore.getState()
      if (!usePreferences.getState().prefs.preventOverlap || !state.canCurrentUserEdit()) return
      if (!state.selectedElementIds.includes(element.id)) return // only while it is being edited
      const me = state.elements[element.id]
      if (!me) return
      const others = Object.values(state.elements)
        .filter((o) => o.boardId === me.boardId && o.parentId === null && o.type !== 'line' && o.id !== me.id)
        .map((o) => ({ id: o.id, x: o.x, y: o.y, width: o.width, height: o.height }))
      const moved = pushDownForGrowth({ id: me.id, x: me.x, y: me.y, width: me.width, height: h }, previous, others)
      if (moved.size > 0) state.nudgeElements([...moved].map(([id, y]) => ({ id, y })))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [autoHeight, element.id, element.parentId, preventOverlap])

  // Anchor handle mouse/touch down to begin connector creation
  const handleAnchorMouseDown = (anchor: ConnectorAnchor, e: React.MouseEvent | React.PointerEvent) => {
    if (!canEdit) return
    e.stopPropagation()
    e.preventDefault()
    let startX = element.x + element.width / 2
    let startY = element.y + element.height / 2
    if (anchor === 'top') {
      startX = element.x + element.width / 2
      startY = element.y
    } else if (anchor === 'right') {
      startX = element.x + element.width
      startY = element.y + element.height / 2
    } else if (anchor === 'bottom') {
      startX = element.x + element.width / 2
      startY = element.y + element.height
    } else if (anchor === 'left') {
      startX = element.x
      startY = element.y + element.height / 2
    }
    startConnecting(element.id, anchor, startX, startY)

    // For touch: track pointer movement so the live draft line follows the finger.
    // iOS Safari does NOT fire pointerenter/pointerleave during an active touch drag,
    // so we use document.elementFromPoint() on every move to detect the card under
    // the finger and show the blue target ring — the correct workaround for this
    // known Safari limitation.
    if ('pointerType' in e && (e as React.PointerEvent).pointerType !== 'mouse') {
      const pointerId = (e as React.PointerEvent).pointerId

      /** Walk up from the element under the finger to find a canvas card's id */
      const cardIdFromPoint = (x: number, y: number): string | null => {
        // elementFromPoint returns the topmost visible element; we walk up to find
        // the canvas card root (which carries data-element-id)
        const hit = document.elementFromPoint(x, y) as HTMLElement | null
        if (!hit) return null
        const card = hit.closest('[data-element-id]') as HTMLElement | null
        const id = card?.dataset.elementId ?? null
        // Never target the card we are dragging FROM
        return id && id !== element.id ? id : null
      }

      const onTouchMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return
        // Detect which card (if any) the finger is currently over
        const hoveredId = cardIdFromPoint(ev.clientX, ev.clientY)
        // Update live draft line position AND target highlight at the same time
        updateConnecting(ev.clientX, ev.clientY, hoveredId)
      }

      const onTouchEnd = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return
        cleanup()
        const state = useCanvasStore.getState()
        // Check which card is under the finger at lift time
        const targetId = cardIdFromPoint(ev.clientX, ev.clientY)
          ?? state.connectingState?.targetId
          ?? null
        if (targetId) {
          state.completeConnecting(targetId)
        } else {
          cancelConnecting()
        }
      }

      const cleanup = () => {
        window.removeEventListener('pointermove', onTouchMove)
        window.removeEventListener('pointerup', onTouchEnd)
        window.removeEventListener('pointercancel', onTouchEnd)
      }
      window.addEventListener('pointermove', onTouchMove)
      window.addEventListener('pointerup', onTouchEnd)
      window.addEventListener('pointercancel', onTouchEnd)
    }
  }

  return (
    <div
      ref={rootRef}
      id={`canvas-element-${element.id}`}
      data-element-id={element.id}
      data-selected={isSelected || undefined}
      onContextMenu={(e) => {
        e.preventDefault()
        e.stopPropagation()
        if (isTemplatePreview) return
        openCardMenu(e.target as HTMLElement, e.clientX, e.clientY)
      }}
      onPointerDown={handleTouchPointerDown}
      onPointerUp={(e) => {
        // Touch finger lifted over this card: complete an in-flight connector drag
        if (e.pointerType !== 'mouse' && connectingState && !isConnectionSource) {
          e.stopPropagation()
          completeConnecting(element.id)
        }
      }}
      onPointerEnter={(e) => {
        // Track which card the finger is hovering for the live draft line target highlight
        if (e.pointerType !== 'mouse' && connectingState && !isConnectionSource) {
          updateConnecting(connectingState.currentX, connectingState.currentY, element.id)
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse' && connectingState && isConnectionTarget) {
          updateConnecting(connectingState.currentX, connectingState.currentY, null)
        }
      }}
      onDragStart={(e) => {
        // Images and links would otherwise start the browser's drag, which
        // draws a see-through copy of the card. Column children still use it.
        if (!(e.target as HTMLElement).closest('[data-column-child-id]')) e.preventDefault()
      }}
      onMouseDown={(e) => {
        // A previewed template cannot be edited yet: the press goes to the board, which moves it
        if (isTemplatePreview) return
        handleMouseDown(e)
      }}
      onClick={(e) => {
        if (isTemplatePreview) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
      onDoubleClick={(e) => {
        if (isTemplatePreview) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
      onMouseEnter={() => {
        setIsHovered(true)
        if (connectingState && !isConnectionSource) {
          updateConnecting(connectingState.currentX, connectingState.currentY, element.id)
        }
      }}
      onMouseLeave={() => {
        setIsHovered(false)
        if (connectingState && isConnectionTarget) {
          updateConnecting(connectingState.currentX, connectingState.currentY, null)
        }
      }}
      onMouseUp={() => {
        if (connectingState && !isConnectionSource) {
          completeConnecting(element.id)
        }
      }}
      style={{
        position: 'absolute',
        left: `${element.x}px`,
        top: `${element.y}px`,
        width: `${element.width}px`,
        minHeight: `${element.height}px`,
        height:
          element.type === 'note' ||
          element.type === 'todo' ||
          element.type === 'column' ||
          element.type === 'heading' ||
          element.type === 'table'
            ? 'auto'
            : `${element.height}px`,
        zIndex: isDragging ? 100 : (element.zIndex || 1),
        // No iOS "press and hold" popup over cards: a long press opens our menu
        WebkitTouchCallout: 'none',
        // Settings → Preferences → 3D effects: a soft shadow while carried.
        // The card itself stays straight and its size never changes.
        ...(isLifted && dragEffects3d
          ? { boxShadow: '0 14px 32px rgba(27,37,54,0.18)', transition: 'box-shadow 120ms ease' }
          : {}),
      }}
      className={`group relative select-none transition-shadow ${
        isTemplatePreview ? 'cursor-grab ' : ''
      }${
        isHighlighted
          ? 'ring-4 ring-milanote-blue ring-offset-2 animate-pulse shadow-2xl z-50'
          : isConnectionTarget
          ? 'ring-2 ring-milanote-blue ring-offset-2 ring-dashed bg-blue-50/15 cursor-pointer'
          : isConnectionSource
          ? 'ring-2 ring-milanote-blue ring-offset-1 shadow-lg'
          : connectionMode && !connectingState
          ? 'hover:ring-2 hover:ring-milanote-blue/70 hover:shadow-card cursor-pointer'
          : isSelected
          ? 'ring-2 ring-milanote-blue ring-offset-1 shadow-lg'
          : 'hover:shadow-card'
      } ${
        !canEdit || isLocked
          ? 'cursor-default'
          : connectionMode
          ? 'cursor-pointer'
          : isDragging
          ? 'cursor-grabbing opacity-90'
          : 'cursor-grab'
      }`}
    >
      {/* Not uploaded yet: only the computer it was added on has the file */}
      <NotUploadedBadge element={element} className={`top-2 ${isLocked ? 'left-9' : 'left-2'}`} />

      {/* Locked Badge */}
      {isLocked && (
        <div
          className="absolute top-2 left-2 z-30 bg-black/60 backdrop-blur-xs text-white rounded p-1 shadow-xs pointer-events-none"
          title="Element locked"
        >
          <Lock className="w-3 h-3" />
        </div>
      )}

      {/* Quick Action Overlay (Delete, Duplicate, Drag indicator) */}
      {isSelected && canEdit && !isLocked && (
        <div
          className={`absolute -top-7 right-0 z-30 flex items-center space-x-1 bg-white/95 backdrop-blur-xs rounded-md shadow-card border border-milanote-border px-1 py-0.5 transition-opacity ${
            isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <button
            onClick={(e) => {
              e.stopPropagation()
              duplicateElement(element.id)
            }}
            className="touch-btn p-1 rounded text-milanote-muted hover:text-milanote-blue hover:bg-gray-100 transition-colors"
            title="Duplicate (Cmd+D)"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              deleteElement(element.id)
            }}
            className="touch-btn p-1 rounded text-milanote-muted hover:text-red-500 hover:bg-red-50 transition-colors"
            title="Delete (Backspace)"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* 4 Cardinal Connection Anchor Handles — mouse AND touch */}
      {element.parentId === null && canEdit && !isLocked && (
        <>
          {(['top', 'right', 'bottom', 'left'] as ConnectorAnchor[]).map((anchor) => (
            <div
              key={anchor}
              onMouseDown={(e) => handleAnchorMouseDown(anchor, e)}
              onPointerDown={(e) => {
                if (e.pointerType !== 'mouse') {
                  // Prevent the card's own drag/long-press from starting
                  e.stopPropagation()
                  handleAnchorMouseDown(anchor, e)
                }
              }}
              onPointerUp={(e) => {
                // Lifting a finger on this card's own dot cancels (not a valid target)
                e.stopPropagation()
              }}
              className={`touch-hit absolute w-5 h-5 flex items-center justify-center z-40 transition-all ${
                anchor === 'top'
                  ? '-top-2.5 left-1/2 -translate-x-1/2'
                  : anchor === 'right'
                  ? 'top-1/2 -right-2.5 -translate-y-1/2'
                  : anchor === 'bottom'
                  ? '-bottom-2.5 left-1/2 -translate-x-1/2'
                  : 'top-1/2 -left-2.5 -translate-y-1/2'
              } ${
                isSelected || isHovered
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100'
              }`}
              title="Drag to connect"
            >
              <span className="w-3 h-3 bg-white border-2 border-milanote-blue rounded-full shadow-xs cursor-crosshair hover:scale-130 hover:bg-blue-50 block transition-transform" />
            </div>
          ))}
        </>
      )}

      {/* Render Element Content based on polymorphic type */}
      <div className={`w-full h-full ${isTemplatePreview ? 'pointer-events-none' : ''}`}>
      {element.type === 'note' ? (
        <NoteElementView element={element} />
      ) : element.type === 'link' ? (
        <LinkElementView element={element} />
      ) : element.type === 'todo' ? (
        <TodoElementView element={element} />
      ) : element.type === 'column' ? (
        <ColumnElementView element={element} onOpenBoard={onOpenBoard} />
      ) : element.type === 'image' ? (
        <ImageElementView element={element} />
      ) : element.type === 'board' ? (
        <BoardCardView element={element} onOpenBoard={onOpenBoard} />
      ) : element.type === 'draw' ? (
        <DrawElementView element={element} />
      ) : element.type === 'sketch' ? (
        <SketchElementView element={element} />
      ) : element.type === 'color' ? (
        <ColorElementView element={element} />
      ) : element.type === 'document' ? (
        <DocumentElementView element={element} />
      ) : element.type === 'audio' ? (
        <AudioElementView element={element} />
      ) : element.type === 'video' ? (
        <VideoElementView element={element} />
      ) : element.type === 'map' ? (
        <MapElementView element={element} />
      ) : element.type === 'heading' ? (
        <HeadingElementView element={element} />
      ) : element.type === 'table' ? (
        <TableElementView element={element} />
      ) : element.type === 'file' ? (
        <FileElementView element={element} />
      ) : null}
      </div>

      {/* Attached Labels & Reactions */}
      {(activeLabels.length > 0 || activeReactions.length > 0) && (
        <div className="flex flex-wrap items-center gap-1 p-1.5 pt-1 bg-white/95 border-t border-gray-100 rounded-b-md shadow-2xs">
          {activeLabels.map((lbl) => (
            <span
              key={lbl}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 border border-gray-200 text-gray-700 shadow-2xs"
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: PRESET_LABEL_COLORS[lbl] || '#3b82f6' }}
              />
              <span>{lbl}</span>
            </span>
          ))}
          {activeReactions.map((emoji) => (
            <span
              key={emoji}
              className="inline-flex items-center px-1.5 py-0.5 rounded-md text-xs bg-white border border-gray-200 shadow-2xs"
            >
              {emoji}
            </span>
          ))}
        </div>
      )}

      {/* Bottom-right diagonal resize handle for expanding width & height on hover (Image 4) */}
      {canEdit && !isLocked && (
        <div
          onMouseDown={(e) => handleResizeMouseDown(e, 'both')}
            onPointerDown={touchResize('both')}
          className={`touch-hit absolute bottom-0.5 right-0.5 w-4 h-4 cursor-nwse-resize z-40 flex items-end justify-end p-0.5 transition-opacity pointer-events-auto ${
            isHovered || isSelected ? 'opacity-100' : 'opacity-0'
          }`}
          title="Drag to resize"
        >
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="text-gray-400 hover:text-gray-700">
            <line x1="7" y1="1" x2="1" y2="7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="7" y1="4" x2="4" y2="7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="7" y1="7" x2="7" y2="7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* Resize Handles (Corner) */}
      {isSelected && canEdit && !isLocked && (
        <>
          {/* Bottom-Right Corner Handle */}
          <div
            onMouseDown={(e) => handleResizeMouseDown(e, 'both')}
            onPointerDown={touchResize('both')}
            className="touch-hit absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 bg-white border-2 border-milanote-blue rounded-xs shadow-xs cursor-nwse-resize z-40 hover:scale-125 transition-transform"
            title="Resize element"
          />
        </>
      )}
    </div>
  )
}
