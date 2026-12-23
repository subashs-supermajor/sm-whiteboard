'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ExternalLink, Search, X, User } from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import { Logo } from '@/components/header/Logo'
import { listBoards, getBoardViews, SORT_LABELS, SECTION_LABELS, type BoardSort, type BoardRow } from '@/lib/boardSearch'
import { executeGlobalSearch, type SearchResult } from '@/lib/searchEngine'
import { allInvitedPeople } from '@/lib/sharing/shareSettings'
import type { SharedBoardsList } from '@/lib/sharing/shareState'

interface SearchPanelProps {
  isOpen: boolean
  onClose: () => void
}

function BoardIcon({ row }: { row: BoardRow }) {
  if (row.isRoot) {
    return (
      <span className="w-11 h-11 rounded-full bg-[#1b2536] flex items-center justify-center shrink-0 overflow-hidden">
        <Logo className="w-7 h-7" />
      </span>
    )
  }
  if (row.headerColor) {
    return (
      <span
        className="w-11 h-11 rounded-[10px] shrink-0 border-2 border-[#1b2536]/80 flex items-center justify-center gap-[3px]"
        style={{ backgroundColor: row.headerColor }}
        aria-hidden="true"
      >
        <span className="w-3 h-3.5 rounded-[2px] bg-[#1b2536]/70" />
        <span className="w-2 h-5 rounded-[2px] bg-white/60" />
      </span>
    )
  }
  return <span className="w-11 h-11 rounded-[10px] bg-[#bcc0c6] shrink-0" aria-hidden="true" />
}

/** Board search dropdown: sort (Last viewed / Last modified / Relevance) and "Shared with" filter */
export function SearchPanel({ isOpen, onClose }: SearchPanelProps) {
  const boards = useCanvasStore((s) => s.boards)
  const elements = useCanvasStore((s) => s.elements)
  const setActiveBoard = useCanvasStore((s) => s.setActiveBoard)
  const navigateToElement = useCanvasStore((s) => s.navigateToElement)

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<BoardSort>('last-viewed')
  const [sortOpen, setSortOpen] = useState(false)
  const [sharedOpen, setSharedOpen] = useState(false)
  const [userQuery, setUserQuery] = useState('')
  const [sharedWith, setSharedWith] = useState<{ email: string; boardIds: string[] } | null>(null)
  const [active, setActive] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!isOpen) return
    setQuery('')
    setActive(0)
    setSortOpen(false)
    setSharedOpen(false)
    setTimeout(() => inputRef.current?.focus(), 0)
  }, [isOpen])

  // Typing switches to relevance; clearing goes back to last viewed
  useEffect(() => {
    setActive(0)
  }, [query, sort, sharedWith])

  const views = useMemo(() => (isOpen ? getBoardViews() : {}), [isOpen])
  // Shared boards from the server (yours and other people's), loaded when the menu opens
  const [shared, setShared] = useState<SharedBoardsList | null>(null)
  const [sharedError, setSharedError] = useState('')
  useEffect(() => {
    if (!isOpen || !sharedOpen || shared) return
    let alive = true
    fetch('/api/share/mine')
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d.error || 'Shared boards could not be loaded.')
        if (alive) setShared(d)
      })
      .catch((e) => alive && setSharedError(e instanceof Error ? e.message : 'Shared boards could not be loaded.'))
    return () => {
      alive = false
    }
  }, [isOpen, sharedOpen, shared])
  useEffect(() => {
    if (!isOpen) {
      setShared(null)
      setSharedError('')
    }
  }, [isOpen])

  // People to filter by: everyone invited to your boards (server list, plus this browser's)
  const people = useMemo(() => {
    if (!isOpen) return []
    const map = new Map<string, Set<string>>()
    for (const p of allInvitedPeople()) map.set(p.email, new Set(p.boardIds))
    for (const b of shared?.sharedByMe ?? []) {
      for (const person of b.people) {
        if (!person.email) continue
        if (!map.has(person.email)) map.set(person.email, new Set())
        map.get(person.email)!.add(b.boardId)
      }
    }
    return [...map].map(([email, ids]) => ({ email, boardIds: [...ids] })).sort((a, b) => a.email.localeCompare(b.email))
  }, [isOpen, shared])

  const rows = useMemo(
    () => listBoards({ boards, elements, views, query, sort, sharedWithBoardIds: sharedWith?.boardIds ?? null }),
    [boards, elements, views, query, sort, sharedWith]
  )

  const cards: SearchResult[] = useMemo(() => {
    if (!query.trim()) return []
    return executeGlobalSearch(query, boards, elements)
      .filter((r) => r.elementId && r.element?.type !== 'board')
      .filter((r) => !sharedWith || sharedWith.boardIds.includes(r.boardId))
      .slice(0, 8)
  }, [query, boards, elements, sharedWith])

  const total = rows.length + cards.length

  const openBoard = (id: string) => {
    setActiveBoard(id)
    onClose()
  }
  const openCard = (r: SearchResult) => {
    if (r.elementId) navigateToElement(r.elementId)
    onClose()
  }

  // Outside click / keys
  useEffect(() => {
    if (!isOpen) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (panelRef.current?.contains(t) || t.closest('[data-search-trigger]')) return
      onClose()
    }
    window.addEventListener('pointerdown', onDown, true)
    return () => window.removeEventListener('pointerdown', onDown, true)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      if (sortOpen || sharedOpen) {
        setSortOpen(false)
        setSharedOpen(false)
      } else onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, Math.max(0, total - 1)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (active < rows.length) rows[active] && openBoard(rows[active].id)
      else cards[active - rows.length] && openCard(cards[active - rows.length])
    }
  }

  const uq = userQuery.trim().toLowerCase()
  const filteredPeople = people.filter((p) => p.email.includes(uq))
  const matches = (...texts: string[]) => !uq || texts.some((t) => t.toLowerCase().includes(uq))
  const byMe = (shared?.sharedByMe ?? []).filter((b) => matches(b.title, ...b.people.map((p) => p.label)))
  const withMe = (shared?.sharedWithMe ?? []).filter((b) => matches(b.title, b.ownerName))
  /** Shared boards open in a new tab */
  const openInNewTab = (url: string) => {
    window.open(url, '_blank', 'noopener')
    setSharedOpen(false)
    onClose()
  }
  const effectiveSort: BoardSort = sort

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Search boards"
      onKeyDown={onKeyDown}
      className="fixed right-3 sm:right-24 top-[50px] z-[70] w-[min(550px,calc(100vw-1.5rem))] bg-white rounded-xl shadow-dropdown border border-milanote-border overflow-hidden select-none"
    >
      <div className="px-5 pt-5 pb-3">
        <div className="relative">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              if (e.target.value && sort === 'last-viewed') setSort('relevance')
              if (!e.target.value && sort === 'relevance') setSort('last-viewed')
            }}
            aria-label="Search boards and cards"
            className="w-full h-11 px-3 pr-9 rounded-md border border-[#b9bec6] text-[15px] text-milanote-dark outline-none focus:border-milanote-blue focus:ring-2 focus:ring-milanote-blue/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setSort('last-viewed')
                inputRef.current?.focus()
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-milanote-muted hover:bg-gray-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center gap-5 text-[13.5px]">
          {/* Sort */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSortOpen((v) => !v)
                setSharedOpen(false)
              }}
              aria-haspopup="listbox"
              aria-expanded={sortOpen}
              className="flex items-center gap-1.5 font-semibold text-milanote-dark cursor-pointer"
            >
              {SORT_LABELS[effectiveSort]}
              <ChevronDown className="w-3.5 h-3.5 text-milanote-muted" />
            </button>
            {sortOpen && (
              <ul role="listbox" aria-label="Sort by" className="absolute left-0 top-7 z-10 w-40 bg-white border border-[#b9bec6] shadow-lg py-0.5">
                {(Object.keys(SORT_LABELS) as BoardSort[]).map((key) => (
                  <li key={key}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={sort === key}
                      onClick={() => {
                        setSort(key)
                        setSortOpen(false)
                        inputRef.current?.focus()
                      }}
                      className={`w-full text-left px-2.5 py-1.5 text-[13.5px] cursor-pointer ${
                        sort === key ? 'bg-[#4f7cf7] text-white' : 'text-milanote-dark hover:bg-[#4f7cf7] hover:text-white'
                      }`}
                    >
                      {SORT_LABELS[key]}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Shared with */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSharedOpen((v) => !v)
                setSortOpen(false)
                setUserQuery('')
              }}
              aria-haspopup="dialog"
              aria-expanded={sharedOpen}
              className="flex items-center gap-1.5 font-semibold text-milanote-dark cursor-pointer max-w-[230px]"
            >
              <span className="truncate">{sharedWith ? `Shared with ${sharedWith.email}` : 'Shared with'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-milanote-muted shrink-0" />
            </button>
            {sharedOpen && (
              <div className="absolute left-0 top-8 z-10 w-[340px] bg-white rounded-lg shadow-dropdown border border-milanote-border p-3">
                <div className="relative">
                  <input
                    autoFocus
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Search shared boards or people..."
                    aria-label="Search shared boards or people"
                    className="w-full h-10 pl-3 pr-9 rounded-md border border-[#b9bec6] text-[14px] outline-none focus:border-milanote-blue"
                  />
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-milanote-muted" />
                </div>
                <div className="mt-2 max-h-[min(55vh,420px)] overflow-y-auto">
                  {!shared && !sharedError && <p className="px-2 py-2 text-[12px] text-milanote-muted">Loading shared boards…</p>}
                  {sharedError && <p role="alert" className="px-2 py-2 text-[12px] text-red-600">{sharedError}</p>}
                  {byMe.length > 0 && (
                    <SharedSection title="Boards you shared">
                      {byMe.map((b) => (
                        <SharedRow
                          key={b.boardId}
                          title={b.title}
                          detail={[
                            b.people.length ? `With ${b.people.map((p) => p.label + (p.joined ? '' : ' (pending)')).join(', ')}` : '',
                            b.editorLink ? 'Editor link on' : '',
                            b.readOnlyLink ? 'Read-only link on' : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                          onOpen={() => openInNewTab(b.url)}
                        />
                      ))}
                    </SharedSection>
                  )}
                  {withMe.length > 0 && (
                    <SharedSection title="Shared with you">
                      {withMe.map((b) => (
                        <SharedRow
                          key={b.boardId}
                          title={b.title}
                          detail={b.url ? `Shared by ${b.ownerName}` : `Shared by ${b.ownerName} · links are turned off`}
                          onOpen={b.url ? () => openInNewTab(b.url!) : undefined}
                        />
                      ))}
                    </SharedSection>
                  )}
                  {shared && byMe.length === 0 && withMe.length === 0 && filteredPeople.length === 0 && (
                    <p className="px-2 py-2 text-[12px] text-milanote-muted">
                      {uq ? 'Nothing shared matches your search.' : 'No boards are shared yet. Invite people or turn on a link from Share.'}
                    </p>
                  )}
                <ul className="mt-1">
                  {filteredPeople.length > 0 && (
                    <li className="px-2 pt-2 pb-1 text-[10.5px] font-semibold uppercase tracking-wide text-milanote-muted">Filter by person</li>
                  )}
                  {sharedWith && (
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          setSharedWith(null)
                          setSharedOpen(false)
                        }}
                        className="w-full text-left px-2 py-1.5 rounded text-[12.5px] text-milanote-blue hover:bg-gray-50 cursor-pointer"
                      >
                        Anyone (clear filter)
                      </button>
                    </li>
                  )}
                  {filteredPeople.map((p) => (
                    <li key={p.email}>
                      <button
                        type="button"
                        onClick={() => {
                          setSharedWith(p)
                          setSharedOpen(false)
                        }}
                        className={`w-full flex items-center gap-2 text-left px-2 py-1.5 rounded text-[13px] hover:bg-gray-50 cursor-pointer ${
                          sharedWith?.email === p.email ? 'text-milanote-blue font-medium' : 'text-milanote-dark'
                        }`}
                      >
                        <User className="w-3.5 h-3.5 text-milanote-muted" />
                        <span className="truncate flex-1">{p.email}</span>
                        <span className="text-[11px] text-milanote-muted">{p.boardIds.length} board{p.boardIds.length === 1 ? '' : 's'}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-h-[min(60vh,520px)] overflow-y-auto border-t border-milanote-border/70">
        {rows.length > 0 && (
          <>
            <div className="px-5 py-2 bg-gray-50 text-[13px] font-semibold text-milanote-muted border-b border-milanote-border/60">
              {query.trim() ? 'Boards' : SECTION_LABELS[effectiveSort]}
            </div>
            <ul>
              {rows.map((row, i) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => openBoard(row.id)}
                    className={`w-full text-left px-5 py-3.5 border-b border-milanote-border/60 cursor-pointer ${
                      active === i ? 'bg-gray-50' : 'bg-white'
                    }`}
                  >
                    {row.path && <div className="mb-1.5 text-[12.5px] text-milanote-muted truncate">{row.path}</div>}
                    <div className="flex items-center gap-4">
                      <BoardIcon row={row} />
                      <div className="min-w-0">
                        <div className="text-[15px] font-semibold text-milanote-dark truncate">{row.title}</div>
                        <div className="text-[13px] text-milanote-muted truncate">{row.summary}</div>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {cards.length > 0 && (
          <>
            <div className="px-5 py-2 bg-gray-50 text-[13px] font-semibold text-milanote-muted border-b border-milanote-border/60">Cards</div>
            <ul>
              {cards.map((r, ci) => {
                const i = rows.length + ci
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onClick={() => openCard(r)}
                      className={`w-full text-left px-5 py-3 border-b border-milanote-border/60 cursor-pointer ${active === i ? 'bg-gray-50' : 'bg-white'}`}
                    >
                      <div className="text-[12px] text-milanote-muted truncate">{r.breadcrumbPath}</div>
                      <div className="text-[14px] font-medium text-milanote-dark truncate">{r.title}</div>
                      {r.snippet && <div className="text-[12.5px] text-milanote-muted truncate">{r.snippet}</div>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {total === 0 && (
          <p className="px-5 py-8 text-center text-[13px] text-milanote-muted">
            {sharedWith ? `No boards shared with ${sharedWith.email}${query ? ' match your search' : ''}.` : `No boards or cards match "${query}".`}
          </p>
        )}
      </div>
    </div>
  )
}

function SharedSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <div className="px-2 pt-1 pb-1 text-[10.5px] font-semibold uppercase tracking-wide text-milanote-muted">{title}</div>
      <ul>{children}</ul>
    </div>
  )
}

function SharedRow({ title, detail, onOpen }: { title: string; detail: string; onOpen?: () => void }) {
  return (
    <li>
      <button
        type="button"
        disabled={!onOpen}
        onClick={onOpen}
        title={onOpen ? 'Open in a new tab' : 'The owner has turned the links off'}
        className="w-full flex items-start gap-2 text-left px-2 py-1.5 rounded hover:bg-gray-50 cursor-pointer disabled:cursor-default disabled:hover:bg-transparent"
      >
        <span className="mt-0.5 w-6 h-6 shrink-0 rounded bg-[#d3abb4]/60 flex items-center justify-center text-[10px] font-bold text-milanote-dark">
          {(title.trim()[0] || 'B').toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium text-milanote-dark truncate">{title}</span>
          {detail && <span className="block text-[11px] text-milanote-muted line-clamp-2">{detail}</span>}
        </span>
        {onOpen && <ExternalLink className="mt-1 w-3.5 h-3.5 shrink-0 text-milanote-muted" aria-hidden="true" />}
      </button>
    </li>
  )
}
