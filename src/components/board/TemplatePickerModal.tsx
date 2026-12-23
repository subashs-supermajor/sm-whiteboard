'use client'

import { readPickerMemory, writePickerMemory, clearPickerMemory } from '@/lib/pickerMemory'
import { ensureWorkspaceMembers } from '@/lib/workspaceMembers'
import React, { useState, useEffect, useRef, useCallback } from 'react'

/**
 * Registers a window keydown listener exactly once for the component's
 * lifetime and always calls the latest handler.
 *
 * Why: other window listeners (e.g. the canvas Escape handler) update the
 * store during the same real keypress, and React re-renders synchronously
 * for discrete user events. A listener that is removed and re-added by an
 * effect during that re-render is skipped by the browser for the current
 * event, so keys like Escape would be silently lost.
 */
function useStableKeydown(handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    const listener = (e: KeyboardEvent) => ref.current(e)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
}

/** How long the row spinner shows before the template appears on the board */
const PREVIEW_SPINNER_MS = 450

/**
 * Single-click template preview with a loading spinner.
 *
 * A click marks the row as loading straight away (so the spinner paints),
 * then shows the template on the board. Rapid clicks only preview the last
 * template, and `cancel()` stops a pending preview — needed when the user
 * commits or closes the picker before the timer fires, or the preview would
 * re-open on a board that has already been committed.
 */
function useTemplatePreview(boardId: string | null | undefined) {
  const previewTemplate = useCanvasStore((s) => s.previewTemplate)
  const cancelTemplatePreview = useCanvasStore((s) => s.cancelTemplatePreview)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const shownRef = useRef<string | null>(null)

  const cancel = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    setLoadingId(null)
  }, [])

  const revert = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    setLoadingId(null)
    shownRef.current = null
    cancelTemplatePreview()
  }, [cancelTemplatePreview])

  const preview = useCallback(
    (id: string) => {
      if (!boardId) return
      if (timerRef.current) clearTimeout(timerRef.current)
      if (shownRef.current === id) {
        // Already on the board: nothing to load
        timerRef.current = null
        setLoadingId(null)
        return
      }
      setLoadingId(id)
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        shownRef.current = id
        previewTemplate(boardId, id)
        setLoadingId(null)
      }, PREVIEW_SPINNER_MS)
    },
    [boardId, previewTemplate]
  )

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  return { loadingId, preview, cancel, revert }
}

/** Small circular progress indicator shown beside a loading template */
function TemplateSpinner({ className = '' }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading template"
      className={`inline-block h-3.5 w-3.5 shrink-0 rounded-full border-2 border-white/25 border-t-white animate-spin ${className}`}
    />
  )
}
import { useCanvasStore } from '@/store/canvasStore'
import {
  BOARD_TEMPLATES,
  ALL_GALLERY_TEMPLATES,
  TEMPLATE_CATEGORIES,
  BoardTemplate,
} from '@/lib/boardTemplates'
import {
  Layout,
  Palette,
  CheckSquare,
  Network,
  GitFork,
  Calendar,
  X,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  Search,
  Check,
  Upload,
  Plus,
  Download,
  Trash2,
  FolderHeart,
  FileUp,
} from 'lucide-react'

const ICON_MAP = {
  Layout,
  Palette,
  CheckSquare,
  Network,
  GitFork,
  Calendar,
}

/** Templates shown in the quick picker, in order */
const QUICK_TEMPLATE_IDS = [
  'empty',
  'moodboard',
  'ux-plan',
  'sitemap',
  'user-flow',
  'weekly-plan',
]
const TOP_PICK_ID = 'moodboard'

const QUICK_TEMPLATES: BoardTemplate[] = QUICK_TEMPLATE_IDS.map(
  (id) => BOARD_TEMPLATES.find((t) => t.id === id) ?? ALL_GALLERY_TEMPLATES.find((t) => t.id === id)
).filter((t): t is BoardTemplate => !!t)

/** Name shown in the quick list (Milanote-style sentence case) */
function quickLabel(t: BoardTemplate): string {
  return t.id === 'empty' ? 'Empty board' : t.title
}

/** Title given to the new board */
function defaultBoardTitle(t: BoardTemplate | undefined): string {
  return !t || t.id === 'empty' ? 'Moodboard' : t.title
}

interface TemplatePickerModalProps {
  onOpenBoard?: (childBoardId: string, title: string) => void
}

interface PanelDrag {
  offset: { x: number; y: number }
  onHandlePointerDown: (e: React.PointerEvent<HTMLElement>) => void
}

/**
 * Lets the picker be moved by dragging its header. The position is kept
 * while switching between the quick list and the gallery, and the panel
 * always stays fully on screen.
 */
function usePanelDrag(): PanelDrag & { reset: () => void } {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const offsetRef = useRef(offset)
  offsetRef.current = offset
  const onHandlePointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    if ((e.target as HTMLElement).closest('button, input, select, textarea, a, label')) return
    const panel = e.currentTarget.closest('[data-template-panel]') as HTMLElement | null
    if (!panel) return
    e.preventDefault()
    const rect = panel.getBoundingClientRect()
    const pointerX = e.clientX
    const pointerY = e.clientY
    const base = offsetRef.current
    const margin = 8
    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi))
    const onMove = (ev: PointerEvent) => {
      const dx = clamp(ev.clientX - pointerX, margin - rect.left, window.innerWidth - margin - rect.right)
      const dy = clamp(ev.clientY - pointerY, margin - rect.top, window.innerHeight - margin - rect.bottom)
      setOffset({ x: base.x + dx, y: base.y + dy })
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      document.body.style.cursor = ''
    }
    document.body.style.cursor = 'grabbing'
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }, [])
  const reset = useCallback(() => setOffset({ x: 0, y: 0 }), [])
  return { offset, onHandlePointerDown, reset }
}

export function TemplatePickerModal({ onOpenBoard }: TemplatePickerModalProps) {
  const isTemplatePickerOpen = useCanvasStore((s) => s.isTemplatePickerOpen)
  // After a reload the picker comes back on the panel and category it was on
  const [view, setView] = useState<'quick' | 'gallery'>(() => readPickerMemory()?.view ?? 'quick')
  const [initialCategory, setInitialCategory] = useState<string | null>(() => readPickerMemory()?.category ?? null)
  const { reset: resetPanelPosition, ...drag } = usePanelDrag()

  // Every time the picker opens, start from the quick list in its usual place
  // (unless it is reopening itself after a reload)
  const wasOpenRef = useRef(false)
  useEffect(() => {
    if (isTemplatePickerOpen && !wasOpenRef.current) {
      const m = readPickerMemory()
      const s = useCanvasStore.getState()
      const resuming = !!m && m.boardId === (s.templatePickerTargetBoardId || s.activeBoardId)
      setView(resuming ? m!.view : 'quick')
      setInitialCategory(resuming ? m!.category : null)
      resetPanelPosition()
    }
    if (!isTemplatePickerOpen && wasOpenRef.current) clearPickerMemory()
    wasOpenRef.current = isTemplatePickerOpen
  }, [isTemplatePickerOpen, resetPanelPosition])

  // Templates with a team list use the workspace's members: have them ready
  useEffect(() => {
    if (isTemplatePickerOpen) ensureWorkspaceMembers()
  }, [isTemplatePickerOpen])

  // Safety: whenever the modal unmounts, cancel any uncommitted preview
  useEffect(() => {
    return () => {
      useCanvasStore.getState().cancelTemplatePreview()
    }
  }, [])

  if (!isTemplatePickerOpen) return null

  return view === 'quick' ? (
    <QuickTemplatePanel
      onMoreTemplates={() => {
        setInitialCategory(null)
        setView('gallery')
      }}
      onOpenYourTemplates={() => {
        setInitialCategory('Your templates')
        setView('gallery')
      }}
      onOpenBoard={onOpenBoard}
      drag={drag}
    />
  ) : (
    <TemplateGallery
      drag={drag}
      onOpenBoard={onOpenBoard}
      onBack={() => setView('quick')}
      initialCategory={initialCategory}
    />
  )
}

// ---------------------------------------------------------------------------
// Quick picker: dark panel docked to the bottom-right of the canvas
// ---------------------------------------------------------------------------
function QuickTemplatePanel({
  onMoreTemplates,
  onOpenYourTemplates,
  onOpenBoard,
  drag,
}: {
  onMoreTemplates: () => void
  onOpenYourTemplates?: () => void
  onOpenBoard?: (childBoardId: string, title: string) => void
  drag: PanelDrag
}) {
  const templatePickerPosition = useCanvasStore((s) => s.templatePickerPosition)
  const closeTemplatePicker = useCanvasStore((s) => s.closeTemplatePicker)
  const commitTemplate = useCanvasStore((s) => s.commitTemplate)
  const createBoard = useCanvasStore((s) => s.createBoard)
  const targetBoardId = useCanvasStore((s) => s.templatePickerTargetBoardId)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)

  const effectiveBoardId = targetBoardId || activeBoardId
  const templates = QUICK_TEMPLATES
  const [selectedId, setSelectedId] = useState<string>(() => {
    const m = readPickerMemory()
    return m?.view === 'quick' && m.boardId === effectiveBoardId && m.templateId && QUICK_TEMPLATE_IDS.includes(m.templateId)
      ? m.templateId
      : 'empty'
  })
  const [keepExampleContent, setKeepExampleContent] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const submittedRef = useRef(false)
  const { loadingId, preview, cancel, revert } = useTemplatePreview(effectiveBoardId)

  const selected = templates.find((t) => t.id === selectedId) ?? templates[0]

  // Remembered for a reload; and after one, the chosen template is shown on the board again
  useEffect(() => {
    writePickerMemory({ boardId: effectiveBoardId, view: 'quick', category: null, templateId: selectedId })
  }, [effectiveBoardId, selectedId])
  useEffect(() => {
    if (selectedId !== 'empty' && useCanvasStore.getState().previewingTemplateId !== selectedId) preview(selectedId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // One click: select the row, show the spinner, then show the template on the board
  const handleSelectTemplate = (id: string) => {
    setSelectedId(id)
    preview(id)
  }

  const handleUseTemplate = useCallback(() => {
    if (submittedRef.current) return // no duplicate boards on double click / Enter
    submittedRef.current = true
    cancel()
    if (effectiveBoardId) {
      commitTemplate(effectiveBoardId, selected.id, { keepExampleContent })
      onOpenBoard?.(effectiveBoardId, defaultBoardTitle(selected))
      return
    }
    const newBoardId = createBoard(
      defaultBoardTitle(selected),
      selected.id,
      undefined,
      templatePickerPosition ?? undefined,
      {
        keepExampleContent,
      }
    )
    if (newBoardId && onOpenBoard) {
      onOpenBoard(newBoardId, defaultBoardTitle(selected))
    }
  }, [cancel, commitTemplate, createBoard, effectiveBoardId, selected, templatePickerPosition, keepExampleContent, onOpenBoard])

  // Focus the list once when the panel opens
  useEffect(() => {
    listRef.current?.focus({ preventScroll: true })
  }, [])

  // Keyboard: arrows move the selection, Enter continues, Escape closes
  useStableKeydown((e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      revert()
      closeTemplatePicker()
      return
    }
    const inPanel = listRef.current?.closest('[data-template-panel]')?.contains(document.activeElement)
    if (!inPanel) return
    const idx = templates.findIndex((t) => t.id === selectedId)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const nextId = templates[Math.min(idx + 1, templates.length - 1)].id
      handleSelectTemplate(nextId)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const prevId = templates[Math.max(idx - 1, 0)].id
      handleSelectTemplate(prevId)
    } else if (e.key === 'Enter' && (document.activeElement as HTMLElement)?.tagName !== 'BUTTON') {
      e.preventDefault()
      handleUseTemplate()
    }
  })

  return (
    <div
      data-template-panel
      data-canvas-hud
      role="dialog"
      aria-modal="false"
      aria-labelledby="choose-template-title"
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => {
        e.stopPropagation()
        if (listRef.current && !listRef.current.contains(e.target as Node)) {
          listRef.current.scrollTop += e.deltaY
        }
      }}
      style={{ touchAction: 'pan-y', translate: `${drag.offset.x}px ${drag.offset.y}px` }}
      className="absolute z-50 bottom-12 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-16 sm:w-[320px] h-[400px] max-h-[calc(100vh-110px)] flex flex-col rounded-xl bg-[#2f3847] text-white shadow-2xl px-5 pt-4 pb-4 select-none animate-in fade-in slide-in-from-bottom-2 duration-150"
    >
      {/* Header (drag it to move the panel) */}
      <div
        onPointerDown={drag.onHandlePointerDown}
        title="Drag to move"
        className="flex items-center justify-between mb-3 -mx-5 -mt-4 px-5 pt-4 pb-0.5 cursor-grab active:cursor-grabbing rounded-t-xl shrink-0"
      >
        <h2 id="choose-template-title" className="text-[16px] font-semibold tracking-tight text-white">
          Choose a template
        </h2>
        <button
          type="button"
          onClick={() => {
            revert()
            closeTemplatePicker()
          }}
          aria-label="Close"
          title="Close (Esc)"
          className="-mr-1 p-1 rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Template list */}
      <div
        ref={listRef}
        role="listbox"
        aria-label="Templates"
        aria-activedescendant={`template-option-${selected.id}`}
        tabIndex={0}
        style={{ touchAction: 'pan-y', overscrollBehavior: 'contain' }}
        className="flex-1 min-h-0 overflow-y-auto space-y-[2px] outline-none focus-visible:ring-1 focus-visible:ring-white/20 rounded-md"
      >
        {templates.map((t) => {
          const isSelected = t.id === selected.id
          const isLoading = t.id === loadingId
          return (
            <div
              key={t.id}
              id={`template-option-${t.id}`}
              role="option"
              aria-selected={isSelected}
              aria-busy={isLoading}
              onClick={() => handleSelectTemplate(t.id)}
              className={`flex items-center justify-between gap-2 rounded-md px-3 py-[6px] text-[14px] leading-[18px] cursor-pointer transition-colors ${
                isSelected ? 'bg-[#4a5363] text-white' : 'text-white/90 hover:bg-white/[0.07]'
              }`}
            >
              <span>{quickLabel(t)}</span>
              <span className="flex items-center gap-1.5">
                {t.id === TOP_PICK_ID && (
                  <span className="rounded-[3px] bg-[#c4cad3] px-1.5 py-[1px] text-[9.5px] font-bold uppercase tracking-wider text-[#2f3847]">
                    Top pick
                  </span>
                )}
                {isLoading && <TemplateSpinner />}
              </span>
            </div>
          )
        })}
      </div>

      {/* Always at the bottom of the list, just above the buttons */}
      <button
        type="button"
        onClick={() => {
          revert()
          onMoreTemplates()
        }}
        className="mt-1 shrink-0 w-full flex items-center justify-between rounded-md px-3 py-[7px] text-[14px] leading-[18px] text-white/60 hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
      >
        <span>More templates…</span>
        <ChevronRight className="w-3.5 h-3.5 opacity-70" />
      </button>

      {/* Two action buttons in a single row: Use this template & Your templates */}
      <div className="mt-4 flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={handleUseTemplate}
          className="flex-1 h-10 rounded-lg bg-[#f4511e] hover:bg-[#e2440f] active:bg-[#cf3d0c] text-white text-[13.5px] font-semibold shadow-xs transition-colors cursor-pointer flex items-center justify-center text-center px-1 leading-tight whitespace-nowrap"
        >
          Use this template
        </button>
        <button
          type="button"
          onClick={() => {
            revert()
            onOpenYourTemplates?.()
          }}
          className="flex-1 h-10 rounded-lg bg-white/10 hover:bg-white/15 active:bg-white/20 border border-white/15 hover:border-white/25 text-white text-[13.5px] font-semibold shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1 px-1 leading-tight whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4 text-[#ff4f28] shrink-0" />
          <span>Your templates</span>
        </button>
      </div>

      <label className="mt-3 flex items-center justify-center gap-2 text-[13px] text-white/70 hover:text-white/80 cursor-pointer">
        <span
          className={`flex h-3 w-3 items-center justify-center rounded-[2px] border transition-colors ${
            keepExampleContent ? 'bg-white border-white text-[#2f3847]' : 'border-white/50'
          }`}
          aria-hidden="true"
        >
          {keepExampleContent && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
        </span>
        <input
          type="checkbox"
          checked={keepExampleContent}
          onChange={(e) => setKeepExampleContent(e.target.checked)}
          className="sr-only"
        />
        Keep example content
      </label>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Full gallery ("More templates…"): categories, descriptions, board name
// ---------------------------------------------------------------------------
function TemplateGallery({
  onOpenBoard,
  onBack,
  initialCategory,
  drag,
}: {
  onOpenBoard?: (childBoardId: string, title: string) => void
  onBack: () => void
  initialCategory?: string | null
  drag: PanelDrag
}) {
  const templatePickerPosition = useCanvasStore((s) => s.templatePickerPosition)
  const closeTemplatePicker = useCanvasStore((s) => s.closeTemplatePicker)
  const createBoard = useCanvasStore((s) => s.createBoard)
  const commitTemplate = useCanvasStore((s) => s.commitTemplate)
  const targetBoardId = useCanvasStore((s) => s.templatePickerTargetBoardId)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const setActiveBoard = useCanvasStore((s) => s.setActiveBoard)

  const customTemplates = useCanvasStore((s) => s.customTemplates)
  const saveCurrentBoardAsTemplate = useCanvasStore((s) => s.saveCurrentBoardAsTemplate)
  const importCustomTemplate = useCanvasStore((s) => s.importCustomTemplate)
  const deleteCustomTemplate = useCanvasStore((s) => s.deleteCustomTemplate)

  const effectiveBoardId = targetBoardId || activeBoardId
  const { loadingId, preview, cancel, revert } = useTemplatePreview(effectiveBoardId)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(() => {
    const m = readPickerMemory()
    return m?.view === 'gallery' && m.boardId === effectiveBoardId ? m.templateId ?? '' : ''
  })
  const [activeCategory, setActiveCategory] = useState<string | null>(initialCategory ?? null)

  // Remembered for a reload; and after one, the chosen template is shown on the board again
  useEffect(() => {
    writePickerMemory({ boardId: effectiveBoardId, view: 'gallery', category: activeCategory, templateId: selectedTemplateId || null })
  }, [effectiveBoardId, activeCategory, selectedTemplateId])
  useEffect(() => {
    if (selectedTemplateId && useCanvasStore.getState().previewingTemplateId !== selectedTemplateId) preview(selectedTemplateId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // The category just left, so the list can show where you were
  const [lastCategory, setLastCategory] = useState<string | null>(null)

  useEffect(() => {
    if (initialCategory !== undefined && initialCategory !== null) {
      setActiveCategory(initialCategory)
    }
  }, [initialCategory])
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [keepExampleContent, setKeepExampleContent] = useState<boolean>(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const [feedbackNotice, setFeedbackNotice] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const handlePanelWheel = (e: React.WheelEvent) => {
    e.stopPropagation()
    if (!contentRef.current) return
    if (!contentRef.current.contains(e.target as Node)) {
      contentRef.current.scrollTop += e.deltaY
    }
  }

  const allTemplates = [...customTemplates, ...ALL_GALLERY_TEMPLATES]
  const selectedCategory = allTemplates.find((t) => t.id === selectedTemplateId)?.category ?? null

  // Back on the category list: show the category of the chosen template (or the one just left)
  useEffect(() => {
    if (activeCategory || searchQuery) return
    const name = selectedCategory ?? lastCategory
    if (!name) return
    // Scroll only the list (scrollIntoView would also move the board behind the panel)
    const list = contentRef.current
    const row = list?.querySelector<HTMLElement>(`[data-category="${CSS.escape(name)}"]`)
    if (list && row) {
      const top = row.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop
      list.scrollTop = Math.max(0, top - (list.clientHeight - row.offsetHeight) / 2)
    }
  }, [activeCategory, searchQuery, selectedCategory, lastCategory])

  // Filter templates based on search or category
  const matchingTemplates = searchQuery.trim()
    ? allTemplates.filter(
        (t) =>
          t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : activeCategory === 'Your templates'
    ? customTemplates
    : activeCategory
    ? allTemplates.filter((t) => t.category.toLowerCase() === activeCategory.toLowerCase())
    : []

  const handleSelectTemplate = (id: string) => {
    setSelectedTemplateId(id)
    preview(id)
  }

  const handleBack = () => {
    if (!searchQuery && activeCategory) {
      setLastCategory(activeCategory)
      setActiveCategory(null)
      return
    }
    revert()
    if (searchQuery) {
      setSearchQuery('')
      setSelectedTemplateId('')
    } else {
      setSelectedTemplateId('')
      onBack()
    }
  }

  const handleUseTemplate = () => {
    cancel()
    const selected = allTemplates.find((t) => t.id === selectedTemplateId) ?? matchingTemplates[0] ?? allTemplates[0]
    if (!selected) return
    const title = defaultBoardTitle(selected)

    if (effectiveBoardId) {
      commitTemplate(effectiveBoardId, selected.id, { keepExampleContent })
      if (onOpenBoard) {
        onOpenBoard(effectiveBoardId, title)
      } else {
        setActiveBoard(effectiveBoardId)
      }
      return
    }

    const newBoardId = createBoard(
      title,
      selected.id,
      undefined,
      templatePickerPosition ?? undefined,
      { keepExampleContent }
    )

    if (newBoardId) {
      if (onOpenBoard) {
        onOpenBoard(newBoardId, title)
      } else {
        setActiveBoard(newBoardId)
      }
    }
  }

  const handleImportJsonFile = async (file: File) => {
    try {
      const text = await file.text()
      const res = importCustomTemplate(text)
      if (res.success && res.templateId) {
        setActiveCategory('Your templates')
        setSelectedTemplateId(res.templateId)
        preview(res.templateId)
        setFeedbackNotice({ message: `Imported template "${file.name.replace(/\.json$/i, '')}"!`, type: 'success' })
        setTimeout(() => setFeedbackNotice(null), 3500)
      } else {
        setFeedbackNotice({ message: res.error || 'Failed to import template', type: 'error' })
        setTimeout(() => setFeedbackNotice(null), 4000)
      }
    } catch (err: any) {
      setFeedbackNotice({ message: err?.message || 'Error reading template file', type: 'error' })
      setTimeout(() => setFeedbackNotice(null), 4000)
    }
  }

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleImportJsonFile(file)
    }
  }

  const handleSaveBoardAsTemplate = () => {
    if (!effectiveBoardId) return
    const saved = saveCurrentBoardAsTemplate(effectiveBoardId)
    if (saved) {
      setActiveCategory('Your templates')
      setSelectedTemplateId(saved.id)
      setFeedbackNotice({ message: `Saved "${saved.title}" to Your templates!`, type: 'success' })
      setTimeout(() => setFeedbackNotice(null), 3500)
    }
  }

  const handleExportTemplate = (t: BoardTemplate, e: React.MouseEvent) => {
    e.stopPropagation()
    const data = {
      type: 'milanote-template',
      version: 1,
      title: t.title,
      description: t.description,
      headerColor: t.headerColor,
      elements: t.rawElements || t.generateContent('export-placeholder'),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${t.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-template.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDeleteTemplate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    deleteCustomTemplate(id)
    if (selectedTemplateId === id) {
      setSelectedTemplateId('ux-plan')
    }
    setFeedbackNotice({ message: 'Template removed from Your templates', type: 'success' })
    setTimeout(() => setFeedbackNotice(null), 3000)
  }

  useStableKeydown((e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      revert()
      closeTemplatePicker()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      handleUseTemplate()
    }
  })

  return (
    <div
      data-template-panel
      data-canvas-hud
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      style={{ touchAction: 'pan-y', translate: `${drag.offset.x}px ${drag.offset.y}px` }}
      className="absolute z-50 bottom-12 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-16 sm:w-[320px] select-none animate-in fade-in slide-in-from-bottom-2 duration-150"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-gallery-title"
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragOver(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          setIsDragOver(false)
        }}
        onDrop={handleFileDrop}
        onWheel={handlePanelWheel}
        className="w-full h-[400px] max-h-[calc(100vh-110px)] bg-[#2f3847] text-white shadow-2xl flex flex-col rounded-xl px-5 pt-4 pb-4 relative overflow-hidden"
        style={{ touchAction: 'pan-y' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hidden file input for importing templates */}
        <input
          type="file"
          ref={fileInputRef}
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleImportJsonFile(file)
            e.target.value = ''
          }}
          className="hidden"
        />

        {/* Drag and Drop Full Overlay */}
        {isDragOver && (
          <div className="absolute inset-0 z-50 bg-[#1e2430]/95 border-2 border-dashed border-[#ff4f28] flex flex-col items-center justify-center p-4 text-center backdrop-blur-sm pointer-events-none">
            <Upload className="w-8 h-8 text-[#ff4f28] mb-2 animate-bounce" />
            <div className="text-xs font-bold text-white mb-0.5">Drop template JSON to import</div>
            <div className="text-[12px] text-white/60">Supports SM Whiteboard board templates & exported JSON</div>
          </div>
        )}

        {/* Feedback notice toast */}
        {feedbackNotice && (
          <div
            className={`px-3 py-1.5 text-[12px] font-semibold text-center shrink-0 rounded mb-1 animate-in fade-in duration-150 ${
              feedbackNotice.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-red-500/20 text-red-300 border border-red-500/30'
            }`}
          >
            {feedbackNotice.message}
          </div>
        )}

        {/* Top Header (drag it to move the panel) */}
        <div
          onPointerDown={drag.onHandlePointerDown}
          title="Drag to move"
          className="flex items-center justify-between mb-3 shrink-0 -mx-5 -mt-4 px-5 pt-4 pb-0.5 cursor-grab active:cursor-grabbing"
        >
          <button
            onClick={handleBack}
            className="flex items-center space-x-1 text-white/95 hover:text-white font-semibold text-[16px] tracking-tight transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-white/80" />
            <span>Back</span>
          </button>
          {activeCategory && (
            <span className="text-[13.5px] font-semibold text-white/70 truncate max-w-[150px]">
              {activeCategory}
            </span>
          )}
          <button
            onClick={() => {
              revert()
              closeTemplatePicker()
            }}
            aria-label="Close"
            className="-mr-1 p-1 rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Search bar (only shown in top-level category list, not inside subdropdowns) */}
        {!activeCategory && (
          <div className="mb-3 shrink-0">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search templates..."
                className="w-full h-9 pl-3 pr-8 rounded-md bg-transparent border border-white/30 text-white placeholder-white/50 text-[14px] outline-none focus:border-white/60 transition-colors"
              />
              <Search className="w-3.5 h-3.5 text-white/60 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}

        {/* Content Area */}
        <div
          ref={contentRef}
          style={{ touchAction: 'pan-y', overscrollBehavior: 'contain' }}
          className="flex-1 min-h-0 overflow-y-auto px-0.5 py-0.5 space-y-[2px]"
        >
          {searchQuery.trim().length > 0 ? (
            /* Search Results */
            <div className="space-y-1.5 py-0.5">
              <div className="text-[12px] font-semibold text-white/50 uppercase tracking-wider px-1 mb-1.5">
                {matchingTemplates.length} results found
              </div>
              {matchingTemplates.map((t) => {
                const isSelected = selectedTemplateId === t.id
                return (
                  <div
                    key={t.id}
                    onClick={() => handleSelectTemplate(t.id)}
                    className={`p-2 rounded border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#ff4f28] bg-white/10 shadow-xs ring-1 ring-[#ff4f28]/50'
                        : 'border-white/10 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <h4 className="text-[14px] text-white leading-tight">{t.title}</h4>
                      {loadingId === t.id ? (
                        <TemplateSpinner />
                      ) : (
                        <span className="text-[11px] uppercase font-semibold text-white/45 tracking-wider">
                          {t.category}
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-white/60 mt-0.5 line-clamp-2 leading-snug">{t.description}</p>
                  </div>
                )
              })}
              {matchingTemplates.length === 0 && (
                <div className="text-center py-6 text-white/40 text-[13px]">
                  No templates found for "{searchQuery}"
                </div>
              )}
            </div>
          ) : activeCategory === 'Your templates' ? (
            /* Dedicated Your Templates View */
            <div className="space-y-2 py-0.5">
              <div className="flex items-center justify-between px-1 mb-0.5">
                <span className="text-[12px] font-semibold text-white/60 uppercase tracking-wider">
                  Your custom templates ({customTemplates.length})
                </span>
              </div>

              {/* Quick Actions Panel */}
              <div className="grid grid-cols-2 gap-1.5 mb-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2 py-1.5 rounded bg-[#343e52] hover:bg-[#3d4960] active:bg-[#2b3343] text-white text-[13px] font-medium border border-white/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <FileUp className="w-3 h-3 text-[#ff4f28]" />
                  <span>Import</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveBoardAsTemplate}
                  className="px-2 py-1.5 rounded bg-[#343e52] hover:bg-[#3d4960] active:bg-[#2b3343] text-white text-[13px] font-medium border border-white/10 flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Plus className="w-3 h-3 text-emerald-400" />
                  <span>Save board</span>
                </button>
              </div>

              {/* Drag and Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragOver(true)
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleFileDrop}
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded border border-dashed border-white/20 hover:border-[#ff4f28]/60 bg-white/[0.02] hover:bg-white/[0.04] transition-all cursor-pointer text-center group"
              >
                <Upload className="w-4 h-4 mx-auto mb-0.5 text-white/40 group-hover:text-[#ff4f28] transition-colors" />
                <div className="text-[12px] font-semibold text-white/90 group-hover:text-white">
                  Drop .json template here
                </div>
                <div className="text-[12px] text-white/45">
                  or click to select file
                </div>
              </div>

              {/* Custom Templates List */}
              <div className="space-y-1.5 mt-1.5">
                {customTemplates.map((t) => {
                  const isSelected = selectedTemplateId === t.id
                  return (
                    <div
                      key={t.id}
                      onClick={() => handleSelectTemplate(t.id)}
                      className={`p-2 rounded border transition-all cursor-pointer group/card ${
                        isSelected
                          ? 'border-[#ff4f28] bg-white/10 shadow-xs ring-1 ring-[#ff4f28]/50'
                          : 'border-white/10 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 overflow-hidden">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: t.headerColor || '#ff4f28' }}
                          />
                          <h4 className="text-[14px] text-white truncate leading-tight">{t.title}</h4>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0">
                          {loadingId === t.id ? (
                            <TemplateSpinner />
                          ) : (
                            isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#ff4f28] mr-1" />
                          )}
                          <button
                            type="button"
                            title="Export template JSON"
                            onClick={(e) => handleExportTemplate(t, e)}
                            className="p-0.5 rounded text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            title="Delete template"
                            onClick={(e) => handleDeleteTemplate(t.id, e)}
                            className="p-0.5 rounded text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <p className="text-[13px] text-white/60 mt-0.5 leading-snug line-clamp-2">
                        {t.description}
                      </p>
                    </div>
                  )
                })}

                {customTemplates.length === 0 && (
                  <div className="text-center py-5 px-3 rounded bg-white/[0.02] border border-white/5">
                    <FolderHeart className="w-6 h-6 text-white/30 mx-auto mb-1" />
                    <div className="text-[12.5px] font-semibold text-white/80 mb-0.5">No custom templates yet</div>
                    <div className="text-[12.5px] text-white/55 leading-relaxed max-w-[230px] mx-auto">
                      Save your board or import JSON to reuse layouts.
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : activeCategory ? (
            /* Category Templates */
            <div className="space-y-[2px] py-0.5">
              {matchingTemplates.map((t) => {
                const isSelected = selectedTemplateId === t.id
                return (
                  <div
                    key={t.id}
                    onClick={() => handleSelectTemplate(t.id)}
                    className={`flex items-center justify-between gap-2 rounded-md px-3 py-[6px] text-[14px] leading-[18px] cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#4a5363] text-white'
                        : 'text-white/90 hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="truncate">{t.title}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {loadingId === t.id ? (
                        <TemplateSpinner />
                      ) : isSelected ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#ff4f28]" />
                      ) : null}
                    </span>
                  </div>
                )
              })}
              {matchingTemplates.length === 0 && (
                <div className="text-center py-6 text-white/40 text-[13px]">
                  Ready to start with an empty board for {activeCategory}.
                </div>
              )}
            </div>
          ) : (
            /* Categories List matching Image 2 typography and padding */
            <div className="space-y-[2px]">
              {/* Pinned "Your templates" section at top */}
 

              {TEMPLATE_CATEGORIES.map((cat) => {
                const current = cat.name === (selectedCategory ?? lastCategory)
                return (
                <button
                  key={cat.name}
                  data-category={cat.name}
                  onClick={() => {
                    setActiveCategory(cat.name)
                  }}
                  className={`w-full py-[6px] px-3 flex items-center justify-between rounded-md text-[14px] leading-[18px] transition-colors text-left group cursor-pointer ${
                    current ? 'bg-white/10 text-white' : 'text-white/85 hover:text-white hover:bg-white/[0.07]'
                  }`}
                >
                  <span className={`text-[14px] group-hover:text-white flex items-center gap-1.5 ${current ? 'text-white' : 'text-white/90'}`}>
                    {cat.name}
                    {current && selectedCategory === cat.name && <span className="w-1.5 h-1.5 rounded-full bg-[#ff4f28]" aria-label="Selected template is here" />}
                  </span>
                  <div className="flex items-center gap-1 text-white/90 group-hover:text-white">
                    <span className="text-[14px]">{cat.count}</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Two action buttons in a single row: Use this template & Your templates */}
        <div className="mt-4 flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleUseTemplate}
            className="flex-1 h-10 rounded-lg bg-[#f4511e] hover:bg-[#e2440f] active:bg-[#cf3d0c] text-white text-[13.5px] font-semibold shadow-xs transition-colors cursor-pointer flex items-center justify-center text-center px-1 leading-tight whitespace-nowrap"
          >
            Use this template
          </button>
          <button
            type="button"
            onClick={() => {
              revert()
              setActiveCategory('Your templates')
              setSelectedTemplateId('')
            }}
            className={`flex-1 h-10 rounded-lg border text-white text-[13.5px] font-semibold shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1 px-1 leading-tight whitespace-nowrap ${
              activeCategory === 'Your templates'
                ? 'bg-[#ff4f28]/25 border-[#ff4f28]/60 text-white'
                : 'bg-white/10 hover:bg-white/15 active:bg-white/20 border-white/15 hover:border-white/25'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#ff4f28] shrink-0" />
            <span>Your templates</span>
          </button>
        </div>

        <label className="mt-3 flex items-center justify-center gap-2 text-[13px] text-white/70 hover:text-white/80 cursor-pointer select-none shrink-0">
          <span
            className={`flex h-3 w-3 items-center justify-center rounded-[2px] border transition-colors ${
              keepExampleContent ? 'bg-white border-white text-[#2f3847]' : 'border-white/50'
            }`}
            aria-hidden="true"
          >
            {keepExampleContent && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
          </span>
          <input
            type="checkbox"
            checked={keepExampleContent}
            onChange={(e) => setKeepExampleContent(e.target.checked)}
            className="sr-only"
          />
          Keep example content
        </label>
      </div>
    </div>
  )
}
