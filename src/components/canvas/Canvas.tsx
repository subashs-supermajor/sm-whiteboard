'use client'

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { ignoreNextTouchRelease } from '@/lib/touchRelease'
import { useCanvasStore } from '@/store/canvasStore'
import { ElementWrapper } from '@/components/elements/ElementWrapper'
import { ConnectorLayer } from './ConnectorLayer'
import { TemplatePickerModal } from '@/components/board/TemplatePickerModal'
import { GRID_SIZE } from '@/lib/grid'
import { X, Link2, MessageSquare, WifiOff } from 'lucide-react'
import { ElementType } from '@/types/elements'
import { extractDroppedUrls, imageSrcFromHtml, isExternalDrag } from '@/lib/fileDrop'
import { importDroppedFiles, importDroppedText, importDroppedUrls, type DropResult } from '@/lib/dropImport'
import { CommentLayer } from './CommentLayer'
import { SmartGuidesLayer } from './SmartGuidesLayer'
import { DrawingLayer } from './DrawingLayer'
import { CollaboratorCursors } from './CollaboratorCursors'
import { CanvasContextMenu, ContextMenuState } from './CanvasContextMenu'
import { wheelAction, arrowKeyPan, ACTION_TOAST_EVENT } from '@/lib/canvasNavigation'
import { collectCards, copiedCardsFor, storeCopiedCards, writeImageToSystemClipboard } from '@/lib/cardClipboard'
import type { ImageElement } from '@/types/elements'
import { usePreferences } from '@/lib/preferences'
import { useT } from '@/lib/i18n'

interface CanvasProps {
  onOpenBoard: (childBoardId: string, title: string) => void
}

export function Canvas({ onOpenBoard }: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  // Store state and actions (cached raw references from Zustand)
  const elementsMap = useCanvasStore((s) => s.elements)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const panX = useCanvasStore((s) => s.panX)
  const panY = useCanvasStore((s) => s.panY)
  const zoom = useCanvasStore((s) => s.zoom)
  const setViewport = useCanvasStore((s) => s.setViewport)
  const clearSelection = useCanvasStore((s) => s.clearSelection)
  const selectMultipleElements = useCanvasStore((s) => s.selectMultipleElements)
  const deleteSelectedElements = useCanvasStore((s) => s.deleteSelectedElements)
  const selectedElementIds = useCanvasStore((s) => s.selectedElementIds)
  const addElement = useCanvasStore((s) => s.addElement)
  const moveElement = useCanvasStore((s) => s.moveElement)
  const moveElementOutOfColumn = useCanvasStore((s) => s.moveElementOutOfColumn)
  const undo = useCanvasStore((s) => s.undo)
  const redo = useCanvasStore((s) => s.redo)
  const canCurrentUserEdit = useCanvasStore((s) => s.canCurrentUserEdit)
  // Subscribe to the role itself: the function above is a stable reference,
  // so without this the component would not re-render when the role changes.
  useCanvasStore((s) => s.activeRole)
  useCanvasStore((s) => s.previewingTemplateId)
  useCanvasStore((s) => s.isTemplatePickerOpen)
  const canEdit = canCurrentUserEdit()
  const t = useT()
  const showGrid = usePreferences((s) => s.prefs.showGrid)
  const resetDemoData = useCanvasStore((s) => s.resetDemoData)

  // Connector creation state and actions
  const connectionMode = useCanvasStore((s) => s.connectionMode)
  const setConnectionMode = useCanvasStore((s) => s.setConnectionMode)
  const connectingState = useCanvasStore((s) => s.connectingState)
  const startConnecting = useCanvasStore((s) => s.startConnecting)
  const updateConnecting = useCanvasStore((s) => s.updateConnecting)
  const cancelConnecting = useCanvasStore((s) => s.cancelConnecting)
  const addConnector = useCanvasStore((s) => s.addConnector)
  const openTemplatePicker = useCanvasStore((s) => s.openTemplatePicker)

  // Comment placement
  const commentPlacementMode = useCanvasStore((s) => s.commentPlacementMode)
  const commentDraft = useCanvasStore((s) => s.commentDraft)
  const setCommentPlacementMode = useCanvasStore((s) => s.setCommentPlacementMode)
  const startCommentDraft = useCanvasStore((s) => s.startCommentDraft)
  const cancelCommentDraft = useCanvasStore((s) => s.cancelCommentDraft)
  /** Set when a pointerdown placed a comment, so the following mousedown is swallowed */
  const placementPressRef = useRef(false)

  // Memoize active board card elements (excluding lines which render in ConnectorLayer)
  const elements = useMemo(() => {
    return Object.values(elementsMap).filter(
      (el) => el.boardId === activeBoardId && el.parentId === null && el.type !== 'line'
    )
  }, [elementsMap, activeBoardId])

  // Canvas Panning State
  const [isPanning, setIsPanning] = useState(false)
  const panStartRef = useRef<{ clientX: number; clientY: number; initPanX: number; initPanY: number }>({
    clientX: 0,
    clientY: 0,
    initPanX: panX,
    initPanY: panY,
  })

  // Marquee Selection Box State
  const [isMarquee, setIsMarquee] = useState(false)
  const [marqueeRect, setMarqueeRect] = useState<{
    startX: number
    startY: number
    currentX: number
    currentY: number
  } | null>(null)
  const marqueeShiftRef = useRef(false)
  const marqueeBaseSelectionRef = useRef<string[]>([])

  // Toast indicators for Undo / Redo actions
  const [actionToast, setActionToast] = useState<string | null>(null)
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const triggerToast = useCallback((msg: string) => {
    setActionToast(msg)
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
    toastTimeoutRef.current = setTimeout(() => setActionToast(null), 1800)
  }, [])

  // Undo / redo now live in the header; it asks for the same toast
  useEffect(() => {
    const onToast = (e: Event) => triggerToast((e as CustomEvent<string>).detail)
    window.addEventListener(ACTION_TOAST_EVENT, onToast)
    return () => window.removeEventListener(ACTION_TOAST_EVENT, onToast)
  }, [triggerToast])

  // The zoom level shows for a moment after each zoom (not when another
  // board opens with its own zoom)
  const [zoomBadgeVisible, setZoomBadgeVisible] = useState(false)
  const zoomBadgeRef = useRef<{ zoom: number; board: string; timer: ReturnType<typeof setTimeout> | null }>({
    zoom,
    board: activeBoardId,
    timer: null,
  })
  useEffect(() => {
    const st = zoomBadgeRef.current
    const changedBoard = st.board !== activeBoardId
    const changedZoom = Math.abs(st.zoom - zoom) > 0.0001
    st.board = activeBoardId
    st.zoom = zoom
    if (changedBoard || !changedZoom) return
    setZoomBadgeVisible(true)
    if (st.timer) clearTimeout(st.timer)
    st.timer = setTimeout(() => setZoomBadgeVisible(false), 1200)
  }, [zoom, activeBoardId])
  useEffect(() => () => {
    const t = zoomBadgeRef.current.timer
    if (t) clearTimeout(t)
  }, [])

  // Offline status indicator
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)
  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  // Spacebar pan tracking
  const isSpacePressedRef = useRef(false)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (e.code === 'Space' && !e.repeat) {
        isSpacePressedRef.current = true
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpacePressedRef.current = false
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  // Context Menu State (Canvas or Element)
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [canvasBgStyle, setCanvasBgStyle] = useState<'dots' | 'grid' | 'plain' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('milanote_canvas_bg')
      if (saved === 'dots' || saved === 'plain' || saved === 'dark') {
        return saved
      }
      localStorage.setItem('milanote_canvas_bg', 'dots')
    }
    return 'dots'
  })

  useEffect(() => {
    const handleOpenElementMenu = (e: Event) => {
      const { element, clientX, clientY } = (e as CustomEvent).detail
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const worldX = (clientX - rect.left - panX) / zoom
      const worldY = (clientY - rect.top - panY) / zoom
      setContextMenu({
        type: element.type === 'image' ? 'image' : element.type === 'color' ? 'color' : 'element',
        clientX,
        clientY,
        worldX,
        worldY,
        element,
      })
    }
    window.addEventListener('open-element-context-menu', handleOpenElementMenu)
    return () => window.removeEventListener('open-element-context-menu', handleOpenElementMenu)
  }, [panX, panY, zoom])

  // Topmost card under a world point (for attaching comments)
  const findTopElementAt = (x: number, y: number) =>
    [...elements]
      .sort((a, b) => b.zIndex - a.zIndex)
      .find((el) => x >= el.x && x <= el.x + el.width && y >= el.y && y <= el.y + el.height)

  const toWorld = (clientX: number, clientY: number) => {
    const rect = containerRef.current!.getBoundingClientRect()
    return { x: (clientX - rect.left - panX) / zoom, y: (clientY - rect.top - panY) / zoom }
  }

  // Comment placement: the first press (mouse, touch or pen) on the canvas
  // or a card creates the draft. Captured before cards start dragging and
  // before the canvas starts panning.
  const handlePointerDownCapture = (e: React.PointerEvent) => {
    if (!commentPlacementMode || !containerRef.current) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const target = e.target as HTMLElement
    // Let existing comment cards and floating controls behave normally
    if (target.closest('[data-comment-card], [data-canvas-hud]')) return
    e.preventDefault()
    e.stopPropagation()
    placementPressRef.current = true
    const { x, y } = toWorld(e.clientX, e.clientY)
    startCommentDraft(x, y, findTopElementAt(x, y)?.id ?? null)
  }

  const handleMouseDownCapture = (e: React.MouseEvent) => {
    if (placementPressRef.current) {
      placementPressRef.current = false
      e.preventDefault()
      e.stopPropagation()
    }
  }

  // Native non-passive Wheel & Touch handling (Prevents full-screen browser pinch-to-zoom)
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // 1. Wheel & Trackpad Pinch (Non-passive to allow preventDefault)
    const handleWheelNative = (e: WheelEvent) => {
      // If wheel occurred over a scrollable panel, modal, dialog, or dropdown, let it scroll naturally!
      const target = e.target as HTMLElement | null
      const isInsidePanel = target?.closest(
        '[data-template-panel], [data-canvas-hud], [role="dialog"], [role="listbox"], .overflow-y-auto, .overflow-x-auto, .overflow-auto'
      )
      if (isInsidePanel) {
        // Do NOT preventDefault or zoom canvas - allow the panel/modal to scroll normally
        return
      }

      e.preventDefault()
      const rect = container.getBoundingClientRect()
      const mouseX = e.clientX - rect.left
      const mouseY = e.clientY - rect.top

      const currentPanX = useCanvasStore.getState().panX
      const currentPanY = useCanvasStore.getState().panY
      const currentZoom = useCanvasStore.getState().zoom

      // Touchpad swipes and Shift/tilt wheels move the board; pinch,
      // Ctrl+wheel and plain mouse-wheel notches zoom (see canvasNavigation)
      const action = wheelAction(e)
      if (action.kind === 'pan') {
        useCanvasStore.getState().setViewport(currentPanX - action.dx, currentPanY - action.dy, currentZoom)
        return
      }
      const zoomFactor = action.factor

      const newZoom = Math.min(Math.max(currentZoom * zoomFactor, 0.4), 2.2)
      const newPanX = mouseX - (mouseX - currentPanX) * (newZoom / currentZoom)
      const newPanY = mouseY - (mouseY - currentPanY) * (newZoom / currentZoom)

      useCanvasStore.getState().setViewport(newPanX, newPanY, newZoom)
    }

    // 2. Touchscreen Multi-Touch (Pinch-to-zoom and Touch Pan)
    const touchState = {
      type: 'none' as 'none' | 'pan' | 'pinch',
      startX: 0,
      startY: 0,
      initialDist: 0,
      initialMidX: 0,
      initialMidY: 0,
      initialPanX: 0,
      initialPanY: 0,
      initialZoom: 1,
    }

    // Holding a finger still on empty board space opens the board menu
    // (New note, New column…), as a right-click does
    let longPress: ReturnType<typeof setTimeout> | null = null
    const cancelLongPress = () => {
      if (longPress) clearTimeout(longPress)
      longPress = null
    }

    const handleTouchStart = (e: TouchEvent) => {
      const rect = container.getBoundingClientRect()
      const store = useCanvasStore.getState()
      cancelLongPress()

      if (e.touches.length === 2) {
        // Two-finger pinch to zoom & pan
        e.preventDefault()
        const t1 = e.touches[0]
        const t2 = e.touches[1]
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)
        const midX = (t1.clientX + t2.clientX) / 2 - rect.left
        const midY = (t1.clientY + t2.clientY) / 2 - rect.top

        touchState.type = 'pinch'
        touchState.initialDist = dist
        touchState.initialMidX = midX
        touchState.initialMidY = midY
        touchState.initialPanX = store.panX
        touchState.initialPanY = store.panY
        touchState.initialZoom = store.zoom
      } else if (e.touches.length === 1) {
        // Check if touch is on an interactive input, card, or scrollable modal/panel
        const target = e.target as HTMLElement | null
        // A template preview cannot be edited yet: a finger on it moves the board
        const previewing = !!(store.isTemplatePickerOpen && store.previewingTemplateId)
        const onPreviewCard = previewing && !!target?.closest('[data-element-id]')
        const isInteractive =
          target?.closest('input, textarea, button, select, [contenteditable="true"], [data-canvas-hud], [data-template-panel], [role="dialog"], [role="listbox"]') ||
          (!onPreviewCard && target?.closest('.overflow-y-auto, .overflow-auto, [data-element-id]'))

        // If touching canvas background, allow smooth one-finger panning
        if (!isInteractive && (onPreviewCard || target === container || target?.classList.contains('canvas-background') || target?.tagName === 'svg')) {
          e.preventDefault()
          touchState.type = 'pan'
          touchState.startX = e.touches[0].clientX
          touchState.startY = e.touches[0].clientY
          touchState.initialPanX = store.panX
          touchState.initialPanY = store.panY
          touchState.initialZoom = store.zoom
          const { clientX, clientY } = e.touches[0]
          longPress = setTimeout(() => {
            longPress = null
            const s = useCanvasStore.getState()
            if (navigator.vibrate) navigator.vibrate(15)
            ignoreNextTouchRelease()
            setContextMenu({
              type: 'canvas',
              clientX,
              clientY,
              worldX: (clientX - rect.left - s.panX) / s.zoom,
              worldY: (clientY - rect.top - s.panY) / s.zoom,
            })
          }, 500)
        } else {
          touchState.type = 'none'
        }
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      const rect = container.getBoundingClientRect()

      if (touchState.type === 'pinch' && e.touches.length === 2) {
        e.preventDefault()
        const t1 = e.touches[0]
        const t2 = e.touches[1]
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)
        if (touchState.initialDist <= 0) return

        const scale = dist / touchState.initialDist
        const newZoom = Math.min(Math.max(touchState.initialZoom * scale, 0.4), 2.2)

        const currentMidX = (t1.clientX + t2.clientX) / 2 - rect.left
        const currentMidY = (t1.clientY + t2.clientY) / 2 - rect.top

        const newPanX =
          currentMidX - (touchState.initialMidX - touchState.initialPanX) * (newZoom / touchState.initialZoom)
        const newPanY =
          currentMidY - (touchState.initialMidY - touchState.initialPanY) * (newZoom / touchState.initialZoom)

        useCanvasStore.getState().setViewport(newPanX, newPanY, newZoom)
      } else if (touchState.type === 'pan' && e.touches.length === 1) {
        e.preventDefault()
        const dx = e.touches[0].clientX - touchState.startX
        const dy = e.touches[0].clientY - touchState.startY
        if (Math.hypot(dx, dy) > 10) cancelLongPress()
        useCanvasStore.getState().setViewport(touchState.initialPanX + dx, touchState.initialPanY + dy, touchState.initialZoom)
      }
    }

    const handleTouchEnd = (e: TouchEvent) => {
      cancelLongPress()
      if (e.touches.length === 0) {
        touchState.type = 'none'
      } else if (e.touches.length === 1 && touchState.type === 'pinch') {
        const store = useCanvasStore.getState()
        touchState.type = 'pan'
        touchState.startX = e.touches[0].clientX
        touchState.startY = e.touches[0].clientY
        touchState.initialPanX = store.panX
        touchState.initialPanY = store.panY
        touchState.initialZoom = store.zoom
      }
    }

    // 3. WebKit gesture events (Safari/macOS trackpad pinch)
    let gestureStartZoom = 1
    const handleGestureStart = (e: any) => {
      e.preventDefault()
      gestureStartZoom = useCanvasStore.getState().zoom
    }
    const handleGestureChange = (e: any) => {
      e.preventDefault()
      const rect = container.getBoundingClientRect()
      const mouseX = (e.clientX || rect.width / 2) - rect.left
      const mouseY = (e.clientY || rect.height / 2) - rect.top
      const currentPanX = useCanvasStore.getState().panX
      const currentPanY = useCanvasStore.getState().panY
      const currentZoom = useCanvasStore.getState().zoom

      const scale = typeof e.scale === 'number' && Number.isFinite(e.scale) ? e.scale : 1
      const targetZoom = Math.min(Math.max(gestureStartZoom * scale, 0.4), 2.2)
      if (Math.abs(targetZoom - currentZoom) > 0.001) {
        const newPanX = mouseX - (mouseX - currentPanX) * (targetZoom / currentZoom)
        const newPanY = mouseY - (mouseY - currentPanY) * (targetZoom / currentZoom)
        useCanvasStore.getState().setViewport(newPanX, newPanY, targetZoom)
      }
    }
    const preventGesture = (e: Event) => e.preventDefault()

    // 4. Window-level prevention for multi-touch page zoom
    const handleWindowTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault()
      }
    }

    container.addEventListener('wheel', handleWheelNative, { passive: false })
    container.addEventListener('touchstart', handleTouchStart, { passive: false })
    container.addEventListener('touchmove', handleTouchMove, { passive: false })
    container.addEventListener('touchend', handleTouchEnd, { passive: false })
    container.addEventListener('touchcancel', handleTouchEnd, { passive: false })
    container.addEventListener('gesturestart', handleGestureStart, { passive: false })
    container.addEventListener('gesturechange', handleGestureChange, { passive: false })
    container.addEventListener('gestureend', preventGesture, { passive: false })
    window.addEventListener('touchmove', handleWindowTouchMove, { passive: false })
    window.addEventListener('gesturestart', preventGesture, { passive: false })
    window.addEventListener('gesturechange', preventGesture, { passive: false })

    return () => {
      cancelLongPress()
      container.removeEventListener('wheel', handleWheelNative)
      container.removeEventListener('touchstart', handleTouchStart)
      container.removeEventListener('touchmove', handleTouchMove)
      container.removeEventListener('touchend', handleTouchEnd)
      container.removeEventListener('touchcancel', handleTouchEnd)
      container.removeEventListener('gesturestart', handleGestureStart)
      container.removeEventListener('gesturechange', handleGestureChange)
      container.removeEventListener('gestureend', preventGesture)
      window.removeEventListener('touchmove', handleWindowTouchMove)
      window.removeEventListener('gesturestart', preventGesture)
      window.removeEventListener('gesturechange', preventGesture)
    }
  }, [])

  // Mouse Down on Canvas Background or Middle Mouse anywhere
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 && e.button !== 1) return

    // Middle click (button 1) always initiates Panning from anywhere on the canvas
    if (e.button === 1) {
      e.preventDefault()
      clearSelection()
      setIsPanning(true)
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        initPanX: panX,
        initPanY: panY,
      }
      return
    }

    // Left click handling
    const target = e.target as HTMLElement

    // Looking at a template preview: a press anywhere on the board (cards too) moves it
    const store = useCanvasStore.getState()
    if (
      store.isTemplatePickerOpen &&
      store.previewingTemplateId &&
      !target.closest('[data-template-panel], [data-canvas-hud], button, a, input, textarea, select')
    ) {
      e.preventDefault()
      setIsPanning(true)
      panStartRef.current = { clientX: e.clientX, clientY: e.clientY, initPanX: panX, initPanY: panY }
      return
    }

    if (target === containerRef.current || target.classList.contains('canvas-background')) {
      if (connectionMode) {
        // Explicitly cancel connection mode when clicking empty canvas
        cancelConnecting()
        setConnectionMode(false)
        return
      }

      if (isSpacePressedRef.current || e.altKey) {
        // Space or Alt held -> Pan
        clearSelection()
        setIsPanning(true)
        panStartRef.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          initPanX: panX,
          initPanY: panY,
        }
      } else {
        // Left click on empty canvas initiates Marquee / Rubber-band Selection!
        marqueeShiftRef.current = e.shiftKey
        marqueeBaseSelectionRef.current = e.shiftKey ? useCanvasStore.getState().selectedElementIds : []
        if (!e.shiftKey) {
          clearSelection()
        }
        setIsMarquee(true)
        const rect = containerRef.current!.getBoundingClientRect()
        const mouseX = (e.clientX - rect.left - panX) / zoom
        const mouseY = (e.clientY - rect.top - panY) / zoom
        setMarqueeRect({ startX: mouseX, startY: mouseY, currentX: mouseX, currentY: mouseY })
      }
    }
  }

  // Mouse Move
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (connectingState && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        const currentCanvasX = (e.clientX - rect.left - panX) / zoom
        const currentCanvasY = (e.clientY - rect.top - panY) / zoom
        updateConnecting(currentCanvasX, currentCanvasY, connectingState.targetId)
      } else if (isPanning) {
        const dx = e.clientX - panStartRef.current.clientX
        const dy = e.clientY - panStartRef.current.clientY
        setViewport(panStartRef.current.initPanX + dx, panStartRef.current.initPanY + dy, zoom)
      } else if (isMarquee && marqueeRect && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        const currentCanvasX = (e.clientX - rect.left - panX) / zoom
        const currentCanvasY = (e.clientY - rect.top - panY) / zoom
        setMarqueeRect((prev) => (prev ? { ...prev, currentX: currentCanvasX, currentY: currentCanvasY } : null))
      }
    },
    [isPanning, isMarquee, marqueeRect, panX, panY, zoom, setViewport, connectingState, updateConnecting]
  )

  // Mouse Up
  const handleMouseUp = useCallback(() => {
    if (connectingState && !connectionMode) {
      cancelConnecting()
    }

    if (isPanning) {
      setIsPanning(false)
    }

    if (isMarquee && marqueeRect) {
      setIsMarquee(false)
      const dist = Math.hypot(marqueeRect.currentX - marqueeRect.startX, marqueeRect.currentY - marqueeRect.startY)

      if (dist >= 4) {
        // Calculate selected elements within marquee bounding box
        const minX = Math.min(marqueeRect.startX, marqueeRect.currentX)
        const maxX = Math.max(marqueeRect.startX, marqueeRect.currentX)
        const minY = Math.min(marqueeRect.startY, marqueeRect.currentY)
        const maxY = Math.max(marqueeRect.startY, marqueeRect.currentY)

        const enclosedIds = elements
          .filter((el) => {
            const elRight = el.x + el.width
            const elBottom = el.y + el.height
            return el.x < maxX && elRight > minX && el.y < maxY && elBottom > minY
          })
          .map((el) => el.id)

        if (enclosedIds.length > 0) {
          if (marqueeShiftRef.current && marqueeBaseSelectionRef.current.length > 0) {
            const merged = Array.from(new Set([...marqueeBaseSelectionRef.current, ...enclosedIds]))
            selectMultipleElements(merged)
          } else {
            selectMultipleElements(enclosedIds)
          }
        }
      }
      marqueeShiftRef.current = false
      marqueeBaseSelectionRef.current = []
      setMarqueeRect(null)
    }
  }, [isPanning, isMarquee, marqueeRect, elements, selectMultipleElements, connectingState, connectionMode, cancelConnecting])

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [handleMouseMove, handleMouseUp])

  // Drag-and-drop tool creation from Toolbar or desktop image drop
  const handleDragOver = (e: React.DragEvent) => {
    if (!canEdit) return
    e.preventDefault()
    // Moving an existing card only allows 'move'; asking for 'copy' there makes
    // the browser reject the drop, so the card would not move at all.
    e.dataTransfer.dropEffect = e.dataTransfer.types.includes('application/milanote-element-id') ? 'move' : 'copy'
  }

  // "Drop to add" overlay for files and links from outside the board.
  // dragenter/leave fire for every child, so count the depth.
  const [externalDragActive, setExternalDragActive] = useState(false)
  const externalDragDepth = useRef(0)
  const handleDragEnter = (e: React.DragEvent) => {
    if (!canEdit || !isExternalDrag(e.dataTransfer.types)) return
    externalDragDepth.current += 1
    setExternalDragActive(true)
  }
  const handleDragLeave = (e: React.DragEvent) => {
    if (!isExternalDrag(e.dataTransfer.types)) return
    externalDragDepth.current = Math.max(0, externalDragDepth.current - 1)
    if (externalDragDepth.current === 0) setExternalDragActive(false)
  }

  // Short status line for drops: "Adding 3 files…", or why a file was skipped
  const [dropNotice, setDropNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)
  const dropNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const showDropNotice = useCallback((notice: { tone: 'info' | 'error'; text: string } | null, ms = 0) => {
    if (dropNoticeTimer.current) clearTimeout(dropNoticeTimer.current)
    setDropNotice(notice)
    if (notice && ms > 0) dropNoticeTimer.current = setTimeout(() => setDropNotice(null), ms)
  }, [])
  useEffect(() => () => {
    if (dropNoticeTimer.current) clearTimeout(dropNoticeTimer.current)
  }, [])
  // A drag cancelled with Esc or dropped elsewhere may skip our dragleave
  useEffect(() => {
    if (!externalDragActive) return
    const reset = () => {
      externalDragDepth.current = 0
      setExternalDragActive(false)
    }
    window.addEventListener('drop', reset)
    window.addEventListener('dragend', reset)
    document.addEventListener('mouseleave', reset)
    return () => {
      window.removeEventListener('drop', reset)
      window.removeEventListener('dragend', reset)
      document.removeEventListener('mouseleave', reset)
    }
  }, [externalDragActive])
  const reportDrop = (result: DropResult) => {
    if (result.errors.length) {
      const more = result.errors.length > 1 ? ` (+${result.errors.length - 1} more)` : ''
      showDropNotice({ tone: 'error', text: `${result.errors[0]}${more}` }, 6000)
    } else {
      showDropNotice(null)
    }
  }

  // Paste (Ctrl/Cmd+V) on the board: links become their own cards (video,
  // image, audio, PDF/Word/Excel/Google file, web link), copied images and
  // files are added like dropped ones, and plain text becomes a note.
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null)
  const lastPasteRef = useRef<{ x: number; y: number; step: number; boardId: string } | null>(null)
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const track = (e: MouseEvent) => {
      lastPointerRef.current = { x: e.clientX, y: e.clientY }
    }
    const forget = () => {
      lastPointerRef.current = null
    }
    el.addEventListener('mousemove', track)
    el.addEventListener('mouseleave', forget)
    return () => {
      el.removeEventListener('mousemove', track)
      el.removeEventListener('mouseleave', forget)
    }
  }, [])

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable || target.closest('[contenteditable="true"], [role="dialog"]'))
      ) {
        return // typing into a field or card: normal paste
      }
      const state = useCanvasStore.getState()
      if (!state.canCurrentUserEdit() || !containerRef.current || !e.clipboardData) return
      const rect = containerRef.current.getBoundingClientRect()
      const p = lastPointerRef.current ?? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      let x = (p.x - rect.left - state.panX) / state.zoom
      let y = (p.y - rect.top - state.panY) / state.zoom
      // Pasting again at the same spot steps down and right instead of stacking
      const last = lastPasteRef.current
      const sameSpot = last && last.boardId === state.activeBoardId && Math.hypot(last.x - x, last.y - y) < 8
      const step = sameSpot ? last.step + 1 : 0
      lastPasteRef.current = { x, y, step, boardId: state.activeBoardId }
      x += step * 40
      y += step * 40

      // Cards copied on a board (Ctrl+C, Copy in the card menu)
      const ownCards = copiedCardsFor(e.clipboardData.getData('text/plain'))
      if (ownCards) {
        e.preventDefault()
        state.placeCards(ownCards, { x, y })
        return
      }

      const files = Array.from(e.clipboardData.files ?? [])
      const html = e.clipboardData.getData('text/html')
      const plain = e.clipboardData.getData('text/plain')
      const urls = extractDroppedUrls(e.clipboardData.getData('text/uri-list'), plain)
      if (files.length === 0 && urls.length === 0 && !plain.trim()) {
        const imageHint = imageSrcFromHtml(html)
        if (!imageHint) return
        urls.push(imageHint)
      }
      e.preventDefault()
      if (files.length > 0) {
        showDropNotice({ tone: 'info', text: files.length === 1 ? `Adding ${files[0].name || 'pasted file'}…` : `Adding ${files.length} files…` })
        reportDrop(await importDroppedFiles(files, x, y))
      } else if (urls.length > 0) {
        reportDrop(importDroppedUrls(urls, x, y, imageSrcFromHtml(html)))
      } else {
        reportDrop(importDroppedText(plain, x, y))
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  // Copy / cut (Ctrl/Cmd+C, X) of the selected cards. Text selected on the
  // page, or typing in a field, keeps the browser's own copy.
  useEffect(() => {
    const onCopy = (e: ClipboardEvent, cut: boolean) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable || target.closest('[contenteditable="true"]'))) return
      if ((window.getSelection()?.toString() ?? '').trim()) return
      const state = useCanvasStore.getState()
      const ids = state.selectedElementIds.filter((id) => state.elements[id]?.boardId === state.activeBoardId)
      if (ids.length === 0 || !e.clipboardData) return
      const text = storeCopiedCards(ids, state.elements, state.boards)
      if (text === null) return
      e.preventDefault()
      e.clipboardData.setData('text/plain', text)
      if (!cut && ids.length === 1 && state.elements[ids[0]]?.type === 'image') {
        void writeImageToSystemClipboard(state.elements[ids[0]] as ImageElement, text)
      }
      if (cut && state.canCurrentUserEdit()) {
        state.deleteSelectedElements()
        triggerToast(ids.length === 1 ? 'Cut 1 card' : `Cut ${ids.length} cards`)
      } else {
        triggerToast(ids.length === 1 ? 'Copied 1 card' : `Copied ${ids.length} cards`)
      }
    }
    const copy = (e: ClipboardEvent) => onCopy(e, false)
    const cut = (e: ClipboardEvent) => onCopy(e, true)
    window.addEventListener('copy', copy)
    window.addEventListener('cut', cut)
    return () => {
      window.removeEventListener('copy', copy)
      window.removeEventListener('cut', cut)
    }
  }, [triggerToast])

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    if (!canEdit || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top

    // Convert screen coordinates to canvas space
    const canvasX = (mouseX - panX) / zoom
    const canvasY = (mouseY - panY) / zoom

    setExternalDragActive(false)
    externalDragDepth.current = 0

    // 1. Files from the computer: images, videos, audio, PDF/Word/Excel/… documents
    const droppedFiles = Array.from(e.dataTransfer.files ?? [])
    if (droppedFiles.length > 0) {
      // Check if user dropped a template JSON file onto the canvas
      const jsonFile = droppedFiles.find((f) => f.name.toLowerCase().endsWith('.json'))
      if (jsonFile && droppedFiles.length === 1) {
        try {
          const text = await jsonFile.text()
          const parsed = JSON.parse(text)
          // Workspace and board backups are imported as new boards (see
          // importDroppedFiles), never applied as a template: applying a
          // template replaces everything already on this board.
          const isBackup =
            parsed?.format === 'milanote_workspace_backup' || parsed?.format === 'milanote_board_backup'
          if (
            parsed &&
            !isBackup &&
            (parsed.type === 'milanote-template' ||
              parsed.type === 'milanote-board' ||
              Array.isArray(parsed.elements) ||
              parsed.elements)
          ) {
            const importResult = useCanvasStore.getState().importCustomTemplate(parsed)
            if (importResult.success && importResult.templateId) {
              const currentActiveBoardId = useCanvasStore.getState().activeBoardId
              useCanvasStore.getState().commitTemplate(currentActiveBoardId, importResult.templateId, {
                keepExampleContent: true,
              })
              showDropNotice({
                tone: 'info',
                text: `Imported template "${parsed.title || jsonFile.name}" and applied to board!`,
              })
              return
            }
          }
        } catch {
          // If not a valid template JSON, proceed to standard file upload
        }
      }

      showDropNotice({
        tone: 'info',
        text: droppedFiles.length === 1 ? `Adding ${droppedFiles[0].name}…` : `Adding ${droppedFiles.length} files…`,
      })
      const result = await importDroppedFiles(droppedFiles, canvasX, canvasY)
      reportDrop(result)
      return
    }

    // 2. Links and text dragged from a browser tab or another app
    if (isExternalDrag(e.dataTransfer.types)) {
      const html = e.dataTransfer.getData('text/html')
      const urls = extractDroppedUrls(e.dataTransfer.getData('text/uri-list'), e.dataTransfer.getData('text/plain'))
      const imageHint = imageSrcFromHtml(html)
      if (urls.length === 0 && imageHint) urls.push(imageHint)
      if (urls.length > 0) {
        reportDrop(importDroppedUrls(urls, canvasX, canvasY, imageHint))
        return
      }
      const text = e.dataTransfer.getData('text/plain')
      if (text.trim()) {
        reportDrop(importDroppedText(text, canvasX, canvasY))
        return
      }
    }

    // 2. Check if an existing element was dragged onto canvas (e.g. dragged out of column)
    const rawPlain = e.dataTransfer.getData('text/plain')
    const existingElementId =
      e.dataTransfer.getData('application/milanote-element-id') ||
      (rawPlain && useCanvasStore.getState().elements[rawPlain] ? rawPlain : '')
    if (existingElementId) {
      const existingEl =
        useCanvasStore.getState().elements[existingElementId] || elementsMap[existingElementId]
      if (existingEl) {
        if (existingEl.parentId !== null) {
          // Dragged out of column onto canvas
          moveElementOutOfColumn(existingElementId, canvasX, canvasY)
          return
        } else {
          // Relocate freeform element, keeping the point where it was grabbed under the pointer
          let offX = 0
          let offY = 0
          try {
            const raw = e.dataTransfer.getData('application/milanote-grab-offset')
            if (raw) {
              const o = JSON.parse(raw) as { x: number; y: number }
              if (Number.isFinite(o.x) && Number.isFinite(o.y)) {
                offX = o.x
                offY = o.y
              }
            }
          } catch {
            // no offset: drop at the pointer
          }
          moveElement(existingElementId, canvasX - offX, canvasY - offY, true)
          return
        }
      }
    }

    // 3. Check if a toolbar tool was dragged onto canvas
    const toolType = e.dataTransfer.getData('application/milanote-tool') as ElementType
    if (toolType) {
      if (toolType === 'line') {
        const targetEl = elements.find(
          (el) =>
            canvasX >= el.x &&
            canvasX <= el.x + el.width &&
            canvasY >= el.y &&
            canvasY <= el.y + el.height
        )
        if (targetEl) {
          if (selectedElementIds.length > 0 && selectedElementIds[0] !== targetEl.id) {
            addConnector(selectedElementIds[0], targetEl.id)
            return
          }
          startConnecting(targetEl.id, 'auto', targetEl.x + targetEl.width, targetEl.y + targetEl.height / 2)
          return
        }

        // Dropped on empty canvas: activate explicit Connection Mode (no unexpected relationships)
        setConnectionMode(true)
        return
      } else if (toolType === 'board') {
        // A grey board tile; clicking it opens the template chooser
        // A grey tile that opens the template chooser, or (template
        // suggestions switched off in Settings) a plain empty board
        const suggest = usePreferences.getState().prefs.showTemplateSuggestions
        useCanvasStore
          .getState()
          .createBoard(suggest ? 'Moodboard' : 'Untitled board', 'empty', undefined, { x: canvasX, y: canvasY }, suggest ? { pendingTemplate: true } : undefined)
        return
      } else if (toolType === 'draw') {
        useCanvasStore.getState().setDrawingMode(true)
        return
      } else if ((toolType as string) === 'comment') {
        startCommentDraft(canvasX, canvasY, findTopElementAt(canvasX, canvasY)?.id ?? null)
        return
      } else {
        addElement(toolType, canvasX, canvasY)
      }
    }
  }

  // Keyboard Shortcuts (Delete, Escape, Undo/Redo, Duplicate)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null
      const activeTag = (activeEl?.tagName || '').toLowerCase()
      if (
        activeTag === 'input' ||
        activeTag === 'textarea' ||
        activeEl?.isContentEditable ||
        activeEl?.closest('.ProseMirror')
      ) {
        return
      }

      // Arrow keys move the board (Shift = bigger steps). Lists, menus and
      // dialogs keep their own arrow-key navigation.
      const pan = !e.ctrlKey && !e.metaKey && !e.altKey ? arrowKeyPan(e.key, e.shiftKey) : null
      if (pan) {
        if (
          activeEl?.closest('[data-template-panel], [role="dialog"], [role="listbox"], [role="menu"], select')
        ) {
          return
        }
        e.preventDefault()
        const s = useCanvasStore.getState()
        s.setViewport(s.panX - pan.dx, s.panY - pan.dy, s.zoom)
        return
      }

      // Undo: Cmd+Z / Ctrl+Z
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (useCanvasStore.getState().canUndo()) {
          undo()
          triggerToast('Undid action')
        }
        return
      }

      // Redo: Cmd+Shift+Z / Ctrl+Shift+Z / Ctrl+Y
      if (
        ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'z') ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y')
      ) {
        e.preventDefault()
        if (useCanvasStore.getState().canRedo()) {
          redo()
          triggerToast('Redid action')
        }
        return
      }

      // Duplicate: Cmd+D / Ctrl+D (Ctrl+Shift+D is dark mode). All selected
      // cards at once, with a column's cards and the lines between them.
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'd') {
        if (!canEdit) return
        e.preventDefault()
        const s = useCanvasStore.getState()
        const ids = selectedElementIds.filter((id) => s.elements[id]?.boardId === s.activeBoardId)
        if (ids.length > 0) s.placeCards(collectCards(ids, s.elements), null)
        return
      }

      // A dialog or menu is open: its own keys only
      const overlayOpen =
        !!document.querySelector('[role="dialog"], [aria-modal="true"], [role="menu"]') ||
        useCanvasStore.getState().isTemplatePickerOpen

      // Select all: Cmd+A / Ctrl+A
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'a') {
        if (overlayOpen) return
        e.preventDefault()
        const s = useCanvasStore.getState()
        selectMultipleElements(
          Object.values(s.elements)
            .filter((el) => el.boardId === s.activeBoardId && el.parentId === null && el.type !== 'line')
            .map((el) => el.id)
        )
        return
      }

      // Reset zoom to 100%: Cmd+0 / Ctrl+0, keeping the middle of the view in place
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && (e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0')) {
        e.preventDefault()
        const s = useCanvasStore.getState()
        const rect = containerRef.current?.getBoundingClientRect()
        const cx = (rect?.width ?? window.innerWidth) / 2
        const cy = (rect?.height ?? window.innerHeight) / 2
        s.setViewport(cx - ((cx - s.panX) / s.zoom), cy - ((cy - s.panY) / s.zoom), 1)
        return
      }

      // Single-key tools: N note, L link, T to-do, B board, C column, A connector line
      if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && /^[nltbca]$/i.test(e.key)) {
        if (!canEdit || overlayOpen || useCanvasStore.getState().isDrawingMode) return
        const key = e.key.toLowerCase()
        e.preventDefault()
        if (key === 'a') {
          const s = useCanvasStore.getState()
          if (s.connectionMode || s.connectingState) {
            cancelConnecting()
            setConnectionMode(false)
          } else {
            setConnectionMode(true)
          }
          return
        }
        // At the pointer when it is over the board, else in the middle of the view
        const s = useCanvasStore.getState()
        const rect = containerRef.current?.getBoundingClientRect()
        if (!rect) return
        const p = lastPointerRef.current ?? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        const x = (p.x - rect.left - s.panX) / s.zoom
        const y = (p.y - rect.top - s.panY) / s.zoom
        if (key === 'b') {
          const suggest = usePreferences.getState().prefs.showTemplateSuggestions
          s.createBoard(suggest ? 'Moodboard' : 'Untitled board', 'empty', undefined, { x, y }, suggest ? { pendingTemplate: true } : undefined)
          return
        }
        const type = ({ n: 'note', l: 'link', t: 'todo', c: 'column' } as const)[key as 'n' | 'l' | 't' | 'c']
        addElement(type, x, y)
        return
      }

      // Delete: Backspace or Delete
      if (e.key === 'Backspace' || e.key === 'Delete') {
        if (!canEdit) return
        if (selectedElementIds.length > 0) {
          e.preventDefault()
          deleteSelectedElements()
        }
        return
      }

      // Deselect: Escape (or cancel active connection / comment placement / drawing mode)
      if (e.key === 'Escape') {
        if (useCanvasStore.getState().isDrawingMode) {
          e.preventDefault()
          useCanvasStore.getState().setDrawingMode(false)
          return
        }
        if (commentPlacementMode || commentDraft) {
          e.preventDefault()
          cancelCommentDraft()
          return
        }
        if (connectionMode || connectingState) {
          e.preventDefault()
          cancelConnecting()
          setConnectionMode(false)
          return
        }
        clearSelection()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    undo,
    redo,
    deleteSelectedElements,
    clearSelection,
    selectedElementIds,
    connectionMode,
    connectingState,
    cancelConnecting,
    setConnectionMode,
    canEdit,
    commentPlacementMode,
    commentDraft,
    cancelCommentDraft,
  ])

  // Zoom controls

  // Marquee visual rect
  const marqueeStyle = marqueeRect
    ? {
        left: `${Math.min(marqueeRect.startX, marqueeRect.currentX)}px`,
        top: `${Math.min(marqueeRect.startY, marqueeRect.currentY)}px`,
        width: `${Math.abs(marqueeRect.currentX - marqueeRect.startX)}px`,
        height: `${Math.abs(marqueeRect.currentY - marqueeRect.startY)}px`,
      }
    : null

  return (
    <div
      ref={containerRef}
      id="milanote-canvas-viewport"
      tabIndex={-1}
      onPointerDownCapture={handlePointerDownCapture}
      onMouseDownCapture={handleMouseDownCapture}
      onMouseDown={handleMouseDown}
      onDoubleClick={(e) => {
        // Settings → Preferences: double click the background for a new note
        if (e.target !== containerRef.current || !canEdit || !usePreferences.getState().prefs.doubleClickNewNote) return
        if (useCanvasStore.getState().isDrawingMode || commentPlacementMode) return
        const rect = containerRef.current.getBoundingClientRect()
        addElement('note', (e.clientX - rect.left - panX) / zoom, (e.clientY - rect.top - panY) / zoom)
      }}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onContextMenu={(e) => {
        // Prevent default browser menu
        e.preventDefault()
        const target = e.target as HTMLElement
        // If right clicked inside an element card, ElementWrapper's context menu handler handles it
        if (target.closest('[data-element-id]')) return
        if (!containerRef.current) return
        const rect = containerRef.current.getBoundingClientRect()
        const worldX = (e.clientX - rect.left - panX) / zoom
        const worldY = (e.clientY - rect.top - panY) / zoom
        setContextMenu({
          type: 'canvas',
          clientX: e.clientX,
          clientY: e.clientY,
          worldX,
          worldY,
        })
      }}
      className={`relative w-full h-full overflow-hidden select-none outline-none touch-none ${
        commentPlacementMode ? 'cursor-crosshair' : isPanning ? 'cursor-grabbing' : 'cursor-default'
      }`}
      style={{
        touchAction: 'none',
        backgroundColor:
          canvasBgStyle === 'dark' ? '#181f2c' : canvasBgStyle === 'plain' ? '#ffffff' : '#f4f5f7',
        backgroundImage:
          canvasBgStyle === 'dark'
            ? 'radial-gradient(#475569 1.5px, transparent 1.5px)'
            : canvasBgStyle === 'plain'
            ? 'none'
            : canvasBgStyle === 'grid'
            ? 'linear-gradient(to right, #e2e5e9 1px, transparent 1px), linear-gradient(to bottom, #e2e5e9 1px, transparent 1px)'
            : 'radial-gradient(#c8cbd0 1.5px, transparent 1.5px)',
        backgroundSize: `${GRID_SIZE * zoom}px ${GRID_SIZE * zoom}px`,
        backgroundPosition: `${panX}px ${panY}px`,
      }}
    >
      {/* Files or links dragged in from outside the board */}
      {/* {externalDragActive && (
        <div
          data-drop-overlay
          className="absolute inset-3 z-[60] pointer-events-none rounded-xl border-2 border-dashed border-milanote-blue/70 bg-milanote-blue/[0.06] flex items-center justify-center"
        >
          <div className="rounded-lg bg-white/95 px-4 py-2.5 shadow-card text-center">
            <div className="text-[13px] font-semibold text-milanote-dark">Drop to add to this board</div>
            <div className="text-[11px] text-milanote-muted">Images, videos, audio, links, PDF, Word, Excel and other files</div>
          </div>
        </div>
      )} */}

      {dropNotice && (
        <div
          role={dropNotice.tone === 'error' ? 'alert' : 'status'}
          className={`absolute top-3 left-1/2 -translate-x-1/2 z-[60] max-w-[min(520px,calc(100%-32px))] rounded-md px-3 py-1.5 text-[12px] shadow-card truncate ${
            dropNotice.tone === 'error' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-milanote-dark text-white'
          }`}
        >
          {dropNotice.text}
        </div>
      )}

      {/* 2D Canvas Hardware-Accelerated Transformed Document Container */}
      <div
        className="canvas-background absolute top-0 left-0 w-full h-full origin-top-left pointer-events-none"
        style={{
          transform: `matrix3d(${zoom}, 0, 0, 0, 0, ${zoom}, 0, 0, 0, 0, 1, 0, ${panX}, ${panY}, 0, 1)`,
        }}
      >
        {/* SVG Connector Layer (renders behind cards in the same world coordinates) */}
        <ConnectorLayer />

        {/* Render Active Board Canvas Elements */}
        {elements.map((element) => (
          <div key={element.id} className="pointer-events-auto">
            <ElementWrapper element={element} zoom={zoom} onOpenBoard={onOpenBoard} />
          </div>
        ))}

        {/* Comments (above cards, same world coordinates) */}
        <CommentLayer />

        {/* Smart Guides (alignment lines & spacing badges while dragging) */}
        <SmartGuidesLayer />

        {/* Marquee Drag Selection Box */}
        {marqueeStyle && (
          <div
            style={marqueeStyle}
            className="absolute border border-milanote-blue bg-milanote-blue/10 pointer-events-none rounded-xs border-dashed z-50"
          />
        )}
      </div>

      {/* Real-time Collaboration Cursors */}
      <CollaboratorCursors containerRef={containerRef} />

      {/* Interactive Freehand Drawing Mode Overlay & Floating Toolbar */}
      <DrawingLayer containerRef={containerRef} />

      {/* Zoom level: shown briefly while zooming, centered at bottom with 20px distance gap */}
      {zoomBadgeVisible && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[20px] left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-milanote-dark/90 backdrop-blur-xs text-white text-[12px] font-semibold shadow-xl border border-white/10 pointer-events-none select-none transition-all"
        >
          {Math.round(zoom * 100)}%
        </div>
      )}

      {/* Comment Placement Banner (Top-Center) */}
      {commentPlacementMode && (
        <div
          data-canvas-hud
          className="absolute top-[104px] sm:top-14 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-milanote-dark text-white px-4 py-2 rounded-full shadow-xl border border-white/10 text-xs font-medium max-w-[calc(100%-2rem)]"
        >
          <MessageSquare className="w-3.5 h-3.5 text-milanote-blue shrink-0" />
          <span className="truncate">Click the canvas or a card to add a comment</span>
          <span className="text-gray-400 font-mono text-[11px] hidden sm:inline">(Esc to cancel)</span>
          <button
            onClick={() => setCommentPlacementMode(false)}
            className="hover:bg-white/20 p-1 rounded-full text-gray-300 hover:text-white transition-colors cursor-pointer"
            title="Cancel comment"
            aria-label="Cancel comment placement"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Explicit Connection Mode Banner (Top-Center) */}
      {connectionMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-3 bg-milanote-dark text-white px-4 py-2 rounded-full shadow-xl border border-white/10 text-xs font-medium animate-in fade-in slide-in-from-top-2">
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-milanote-blue opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-milanote-blue"></span>
          </span>
          <span className="flex items-center space-x-1.5">
            <Link2 className="w-3.5 h-3.5 text-milanote-blue" />
            <span>
              {connectingState
                ? 'Click destination card to complete connection'
                : 'Click any card to start connector'}
            </span>
          </span>
          <span className="text-gray-400 font-mono text-[11px]">(Esc to cancel)</span>
          <button
            onClick={() => {
              cancelConnecting()
              setConnectionMode(false)
            }}
            className="ml-1 hover:bg-white/20 p-1 rounded-full text-gray-300 hover:text-white transition-colors cursor-pointer"
            title="Cancel Connection Mode"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Custom Context Menu (Screen or Element) */}
      {contextMenu && (
        <CanvasContextMenu
          menu={contextMenu}
          onClose={() => setContextMenu(null)}
          onChangeBg={(bg) => {
            setCanvasBgStyle(bg)
            try {
              localStorage.setItem('milanote_canvas_bg', bg)
            } catch {}
          }}
          currentBg={canvasBgStyle}
        />
      )}

      {/* Offline Status Indicator Banner */}
      {!isOnline && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-amber-600 text-white text-[12px] font-medium px-4 py-1.5 rounded-full shadow-lg border border-amber-400 animate-in fade-in slide-in-from-top-2">
          <WifiOff className="w-3.5 h-3.5" />
          <span>You're offline — changes are saved locally and will sync when reconnected</span>
        </div>
      )}

      {/* Undo / Redo Toast Indicator */}
      {actionToast && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 bg-[#1e293b]/95 backdrop-blur-xs text-white text-[12px] font-medium px-4 py-1.5 rounded-full shadow-xl border border-white/10 animate-in fade-in slide-in-from-bottom-2">
          {actionToast}
        </div>
      )}

      {/* Board Template Picker Modal */}
      <TemplatePickerModal onOpenBoard={onOpenBoard} />
    </div>
  )
}
