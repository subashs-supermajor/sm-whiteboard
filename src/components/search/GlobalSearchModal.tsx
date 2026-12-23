'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import {
  Search,
  X,
  Folder,
  FileText,
  CheckSquare,
  Link as LinkIcon,
  Image as ImageIcon,
  Layout,
  GitCommit,
  Clock,
  ArrowRight,
  CornerDownLeft,
  Trash2,
  Sparkles,
} from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import {
  executeGlobalSearch,
  getHighlightedChunks,
  SearchResult,
} from '@/lib/searchEngine'
import { CanvasElementType } from '@/types/elements'

const RECENT_SEARCHES_STORAGE_KEY = 'milanote_recent_searches_v1'
const MAX_RECENT_SEARCHES = 5

interface GlobalSearchModalProps {
  isOpen: boolean
  onClose: () => void
}

function getTypeIcon(type: CanvasElementType | 'board') {
  switch (type) {
    case 'board':
      return <Folder className="w-4 h-4 text-amber-600" />
    case 'note':
      return <FileText className="w-4 h-4 text-amber-500" />
    case 'todo':
      return <CheckSquare className="w-4 h-4 text-emerald-600" />
    case 'link':
      return <LinkIcon className="w-4 h-4 text-blue-500" />
    case 'image':
      return <ImageIcon className="w-4 h-4 text-purple-500" />
    case 'column':
      return <Layout className="w-4 h-4 text-indigo-500" />
    case 'line':
      return <GitCommit className="w-4 h-4 text-slate-500" />
    default:
      return <FileText className="w-4 h-4 text-gray-500" />
  }
}

function getTypeLabel(type: CanvasElementType | 'board') {
  switch (type) {
    case 'board':
      return 'Board'
    case 'note':
      return 'Note'
    case 'todo':
      return 'To-do'
    case 'link':
      return 'Link'
    case 'image':
      return 'Image'
    case 'column':
      return 'Column'
    case 'line':
      return 'Connector'
    case 'draw':
      return 'Drawing'
    case 'sketch':
      return 'Sketch'
    case 'color':
      return 'Colour'
    case 'document':
      return 'Document'
    case 'audio':
      return 'Audio'
    case 'video':
      return 'Video'
    case 'map':
      return 'Map'
    case 'heading':
      return 'Heading'
    case 'table':
      return 'Table'
    case 'file':
      return 'File'
    default:
      return 'Card'
  }
}

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const boards = useCanvasStore((s) => s.boards)
  const elements = useCanvasStore((s) => s.elements)
  const navigateToElement = useCanvasStore((s) => s.navigateToElement)

  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [recentSearches, setRecentSearches] = useState<string[]>([])

  const inputRef = useRef<HTMLInputElement>(null)
  const resultsContainerRef = useRef<HTMLDivElement>(null)

  // Load recent searches on mount / open
  useEffect(() => {
    if (!isOpen) return
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.slice(0, MAX_RECENT_SEARCHES))
        }
      }
    } catch {
      // Ignore localStorage failures
    }
    // Focus search input on open
    setTimeout(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    }, 50)
  }, [isOpen])

  // Reset query and selected index on open/close
  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
    }
  }, [isOpen])

  // Save recent search helper
  const saveRecentSearch = (searchTerm: string) => {
    const term = searchTerm.trim()
    if (!term) return
    try {
      const updated = [term, ...recentSearches.filter((s) => s !== term)].slice(
        0,
        MAX_RECENT_SEARCHES
      )
      setRecentSearches(updated)
      localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(updated))
    } catch {
      // Ignore
    }
  }

  // Clear recent searches
  const clearRecentSearches = (e: React.MouseEvent) => {
    e.stopPropagation()
    setRecentSearches([])
    try {
      localStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY)
    } catch {
      // Ignore
    }
  }

  // Execute Search
  const results = useMemo(() => {
    return executeGlobalSearch(query, boards, elements)
  }, [query, boards, elements])

  // Reset selected index when results change
  useEffect(() => {
    setSelectedIndex(0)
  }, [results])

  // Scroll active item into view
  useEffect(() => {
    if (!resultsContainerRef.current) return
    const activeItem = resultsContainerRef.current.querySelector(
      `[data-search-index="${selectedIndex}"]`
    )
    if (activeItem) {
      activeItem.scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIndex])

  // Safe close that restores focus to the canvas viewport for keyboard shortcuts
  const handleClose = () => {
    onClose()
    setTimeout(() => {
      const canvasEl = document.getElementById('milanote-canvas-viewport')
      canvasEl?.focus()
    }, 50)
  }

  // Navigation action
  const handleSelectResult = (result: SearchResult) => {
    saveRecentSearch(query || result.title)
    const targetId = result.elementId || result.boardId || result.id
    navigateToElement(targetId)
    handleClose()
  }

  // Direct board navigation from initial quick-links
  const handleSelectBoardDirectly = (boardId: string) => {
    navigateToElement(boardId)
    handleClose()
  }

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        handleClose()
        return
      }

      if (results.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          setSelectedIndex((prev) => (prev + 1) % results.length)
        } else if (e.key === 'ArrowUp') {
          e.preventDefault()
          setSelectedIndex((prev) => (prev - 1 + results.length) % results.length)
        } else if (e.key === 'Enter') {
          e.preventDefault()
          if (results[selectedIndex]) {
            handleSelectResult(results[selectedIndex])
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, results, selectedIndex])

  if (!isOpen) return null

  const isQueryEmpty = query.trim() === ''
  const allBoards = Object.values(boards)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-milanote-border overflow-hidden flex flex-col max-h-[75vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-milanote-border shrink-0 bg-white">
          <Search className="w-5 h-5 text-milanote-muted shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all boards, notes, cards, and tasks... (Esc to close)"
            className="w-full text-base text-milanote-dark placeholder-milanote-muted bg-transparent outline-none"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              className="p-1 rounded-md text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 mr-1.5 transition-colors"
              title="Clear input"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-milanote-muted bg-gray-100 border border-gray-200 rounded">
            ESC
          </kbd>
        </div>

        {/* Content Area */}
        <div
          ref={resultsContainerRef}
          className="overflow-y-auto flex-1 p-2 space-y-1"
        >
          {isQueryEmpty ? (
            /* Initial State: Recent Searches & All Boards */
            <div className="p-2 space-y-4">
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-milanote-muted uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3" />
                      Recent Searches
                    </span>
                    <button
                      onClick={clearRecentSearches}
                      className="text-gray-400 hover:text-red-500 flex items-center gap-1 normal-case text-[11px] font-normal transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear
                    </button>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {recentSearches.map((term, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setQuery(term)
                          inputRef.current?.focus()
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-sm text-milanote-dark hover:bg-gray-100 transition-colors group"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Search className="w-3.5 h-3.5 text-milanote-muted group-hover:text-milanote-blue" />
                          <span className="truncate">{term}</span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Jump to Board */}
              <div>
                <div className="px-2 py-1 text-[11px] font-semibold text-milanote-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Folder className="w-3 h-3 text-amber-500" />
                  Jump to Board
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-1">
                  {allBoards.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => handleSelectBoardDirectly(b.id)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs text-milanote-dark hover:bg-gray-100 transition-colors group border border-transparent hover:border-gray-200"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Folder className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate font-medium">
                          {!b.parentId ? 'Home' : b.title}
                        </span>
                      </div>
                      <span className="text-[10px] text-milanote-muted shrink-0 pl-1">
                        {!b.parentId ? 'Root' : 'Board'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Tips */}
              <div className="px-3 py-2.5 rounded-lg bg-gray-50 border border-gray-100 flex items-start gap-2.5 text-xs text-milanote-muted">
                <Sparkles className="w-4 h-4 text-milanote-blue shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-milanote-dark">Quick Tip:</span> Search
                  works across all nested boards, note bodies, link URLs, to-do checklist items,
                  column headers, and connector labels.
                </div>
              </div>
            </div>
          ) : results.length === 0 ? (
            /* Empty State */
            <div className="py-12 px-4 text-center space-y-2">
              <Search className="w-8 h-8 text-gray-300 mx-auto" />
              <div className="text-sm font-medium text-milanote-dark">
                No results found for &ldquo;{query}&rdquo;
              </div>
              <p className="text-xs text-milanote-muted max-w-sm mx-auto">
                Try searching with different keywords, check for typos, or browse the boards listed on
                the Home canvas.
              </p>
            </div>
          ) : (
            /* Search Results */
            <div className="space-y-0.5">
              <div className="px-3 py-1 text-[11px] font-semibold text-milanote-muted uppercase tracking-wider flex items-center justify-between">
                <span>Results ({results.length})</span>
                <span className="text-[10px] lowercase text-gray-400">
                  ranked by relevance
                </span>
              </div>

              {results.map((result, index) => {
                const isSelected = index === selectedIndex
                const titleChunks = getHighlightedChunks(result.title, query)
                const snippetChunks = result.snippet
                  ? getHighlightedChunks(result.snippet, query)
                  : []

                return (
                  <div
                    key={result.id}
                    data-search-index={index}
                    onClick={() => handleSelectResult(result)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`flex items-start justify-between px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors group ${
                      isSelected
                        ? 'bg-blue-50/80 ring-1 ring-milanote-blue/30'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start space-x-3 min-w-0 flex-1">
                      {/* Icon */}
                      <div
                        className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 transition-colors mt-0.5 ${
                          isSelected ? 'bg-white shadow-xs' : 'bg-gray-100'
                        }`}
                      >
                        {getTypeIcon(result.type)}
                      </div>

                      {/* Text & Snippet */}
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-milanote-dark flex items-center gap-2 truncate">
                          <span className="truncate">
                            {titleChunks.map((chunk, ci) =>
                              chunk.isMatch ? (
                                <mark
                                  key={ci}
                                  className="bg-yellow-200 text-milanote-dark rounded-xs px-0.5 font-semibold"
                                >
                                  {chunk.text}
                                </mark>
                              ) : (
                                <span key={ci}>{chunk.text}</span>
                              )
                            )}
                          </span>
                        </div>

                        {/* Match Snippet */}
                        {snippetChunks.length > 0 && (
                          <div className="text-xs text-gray-600 mt-0.5 line-clamp-2">
                            {snippetChunks.map((chunk, ci) =>
                              chunk.isMatch ? (
                                <mark
                                  key={ci}
                                  className="bg-yellow-200 text-milanote-dark rounded-xs px-0.5 font-semibold"
                                >
                                  {chunk.text}
                                </mark>
                              ) : (
                                <span key={ci}>{chunk.text}</span>
                              )
                            )}
                          </div>
                        )}

                        {/* Breadcrumb Path */}
                        <div className="text-[11px] text-milanote-muted mt-0.5 flex items-center gap-1 truncate">
                          <span className="truncate">in {result.breadcrumbPath}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right side: Type badge & enter indicator */}
                    <div className="flex items-center space-x-2 shrink-0 ml-3 self-center">
                      <span className="text-[10px] font-medium text-milanote-muted bg-gray-100 px-2 py-0.5 rounded uppercase tracking-wider">
                        {getTypeLabel(result.type)}
                      </span>
                      {isSelected ? (
                        <span className="flex items-center text-[10px] text-milanote-blue font-mono font-medium">
                          <CornerDownLeft className="w-3.5 h-3.5 ml-1" />
                        </span>
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-milanote-border bg-gray-50 flex items-center justify-between text-[11px] text-milanote-muted shrink-0 select-none">
          <div className="flex items-center space-x-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-white border border-gray-200 rounded text-[10px]">↑</kbd>
              <kbd className="px-1 py-0.5 bg-white border border-gray-200 rounded text-[10px]">↓</kbd>
              <span>to navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-white border border-gray-200 rounded text-[10px]">↵</kbd>
              <span>to select</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-white border border-gray-200 rounded text-[10px]">esc</kbd>
              <span>to close</span>
            </span>
          </div>

          <span className="hidden sm:inline">SM Whiteboard Quick Find</span>
        </div>
      </div>
    </div>
  )
}
