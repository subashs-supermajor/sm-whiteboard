'use client'

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Plus, Minus, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import type { HeadingElement, TableElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { useCanEdit, NO_DRAG } from './useCanEdit'
import { usePreferences, effectiveLocale } from '@/lib/preferences'
import { formatCell } from '@/lib/tableFormat'

// ---------------------------------------------------------------- heading
/** Large free-standing heading. Press-and-drag moves it; double-click edits. */
export function HeadingElementView({ element }: { element: HeadingElement }) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const canEdit = useCanEdit()
  const { text, size } = element.content
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(text)
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => setDraft(text), [text])

  useLayoutEffect(() => {
    const el = ref.current
    if (!editing || !el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [editing, draft])

  useLayoutEffect(() => {
    if (editing && ref.current) {
      ref.current.focus()
      ref.current.select()
    }
  }, [editing])

  const commit = () => {
    setEditing(false)
    const next = draft.trim() || 'Heading'
    setDraft(next)
    if (next !== text) updateElement(element.id, { content: { ...element.content, text: next } })
  }

  const baseHeadingPx = size === 'medium' ? 22 : 30
  const headingScale = Math.min(1.6, Math.max(0.65, (element.width || 360) / 360))
  const responsiveHeadingPx = Math.round(baseHeadingPx * headingScale * 10) / 10
  const textClass =
    size === 'medium'
      ? 'leading-tight font-bold'
      : 'leading-[1.15] font-bold tracking-tight'

  return (
    <div
      className="w-full px-1 py-1 text-milanote-dark"
      style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: `${responsiveHeadingPx}px` }}
      onDoubleClick={(e) => {
        if (!canEdit) return
        e.stopPropagation()
        setEditing(true)
      }}
    >
      {editing ? (
        <textarea
          ref={ref}
          {...NO_DRAG}
          value={draft}
          rows={1}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              commit()
            } else if (e.key === 'Escape') {
              setDraft(text)
              setEditing(false)
            }
          }}
          aria-label="Heading text"
          className={`w-full resize-none overflow-hidden bg-white/70 outline-none rounded ring-2 ring-milanote-blue/40 px-1 ${textClass}`}
          style={{ fontFamily: 'inherit' }}
        />
      ) : (
        <div className={`whitespace-pre-wrap break-words px-1 ${textClass}`} title={canEdit ? 'Double-click to edit' : undefined}>
          {text || 'Heading'}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- table
const MAX_ROWS = 50
const MAX_COLS = 12

/** Editable grid. Cells save on blur; Enter moves down a row. */
export function TableElementView({ element }: { element: TableElement }) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const canEdit = useCanEdit()
  const rows = element.content.rows?.length ? element.content.rows : [['']]
  const headerRow = element.content.headerRow !== false
  const cols = Math.max(...rows.map((r) => r.length))
  const [focus, setFocus] = useState<{ r: number; c: number } | null>(null)
  const [sortState, setSortState] = useState<{ col: number; dir: 'asc' | 'desc' } | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  const save = (nextRows: string[][]) =>
    updateElement(element.id, { content: { ...element.content, rows: nextRows, headerRow } })

  const handleSortColumn = (col: number) => {
    if (rows.length <= (headerRow ? 2 : 1)) return
    const nextDir: 'asc' | 'desc' = sortState?.col === col && sortState.dir === 'asc' ? 'desc' : 'asc'
    setSortState({ col, dir: nextDir })

    const header = headerRow ? rows[0] : null
    const bodyRows = (headerRow ? rows.slice(1) : [...rows]).sort((a, b) => {
      const valA = (a[col] ?? '').trim().toLowerCase()
      const valB = (b[col] ?? '').trim().toLowerCase()
      const numA = parseFloat(valA)
      const numB = parseFloat(valB)
      if (!isNaN(numA) && !isNaN(numB)) {
        return nextDir === 'asc' ? numA - numB : numB - numA
      }
      return nextDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA)
    })

    save(header ? [header, ...bodyRows] : bodyRows)
  }

  const setCell = (r: number, c: number, value: string) => {
    if ((rows[r]?.[c] ?? '') === value) return
    const next = rows.map((row) => [...row])
    while (next[r].length < cols) next[r].push('')
    next[r][c] = value
    save(next)
  }

  const addRow = () => {
    if (rows.length >= MAX_ROWS) return
    const nextRowNum = headerRow ? rows.length : rows.length + 1
    const newRow = [`Row ${nextRowNum}`, ...Array(Math.max(0, cols - 1)).fill('')]
    save([...rows.map((r) => [...r]), newRow])
  }
  const addCol = () => {
    if (cols >= MAX_COLS) return
    const nextColNum = cols + 1
    save(
      rows.map((r, rIdx) => [
        ...r,
        ...Array(cols - r.length).fill(''),
        rIdx === 0 && headerRow ? `Column ${nextColNum}` : '',
      ])
    )
  }
  const removeRow = () => {
    if (rows.length <= 1) return
    const idx = focus?.r ?? rows.length - 1
    save(rows.filter((_, i) => i !== idx))
    setFocus(null)
  }
  const removeCol = () => {
    if (cols <= 1) return
    const idx = focus?.c ?? cols - 1
    save(rows.map((r) => r.filter((_, i) => i !== idx)))
    setFocus(null)
  }

  const focusCell = (r: number, c: number) => {
    const input = gridRef.current?.querySelector<HTMLInputElement>(`[data-cell="${r}-${c}"]`)
    input?.focus()
  }

  const btn = 'h-6 px-1.5 inline-flex items-center gap-0.5 rounded text-[10.5px] text-milanote-muted hover:bg-gray-200 hover:text-milanote-dark disabled:opacity-30 cursor-pointer'

  return (
    <div className="w-full bg-white rounded-md border border-milanote-border shadow-xs overflow-hidden">
      <div className="h-8 flex items-center gap-0.5 px-2 border-b border-milanote-border/70 bg-gray-50/80">
        <span className="text-[11px] font-medium text-milanote-muted mr-auto">Table</span>
        {canEdit && (
          <>
            <button type="button" className={btn} onClick={addRow} disabled={rows.length >= MAX_ROWS} title="Add row">
              <Plus className="w-3 h-3" />
              Row
            </button>
            <button type="button" className={btn} onClick={addCol} disabled={cols >= MAX_COLS} title="Add column">
              <Plus className="w-3 h-3" />
              Col
            </button>
            <button
              type="button"
              className={btn}
              onMouseDown={(e) => e.preventDefault()}
              onClick={removeRow}
              disabled={rows.length <= 1}
              title={focus ? `Delete row ${focus.r + 1}` : 'Delete last row'}
            >
              <Minus className="w-3 h-3" />
              Row
            </button>
            <button
              type="button"
              className={btn}
              onMouseDown={(e) => e.preventDefault()}
              onClick={removeCol}
              disabled={cols <= 1}
              title={focus ? `Delete column ${focus.c + 1}` : 'Delete last column'}
            >
              <Minus className="w-3 h-3" />
              Col
            </button>
          </>
        )}
      </div>
      <div
        ref={gridRef}
        role="table"
        aria-label="Table"
        className="grid w-full min-w-0 max-w-full overflow-x-auto"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {rows.map((row, r) =>
          Array.from({ length: cols }, (_, c) => {
            const isHeader = headerRow && r === 0
            const placeholder = isHeader
              ? `Column ${c + 1}`
              : c === 0
              ? `Row ${headerRow ? r : r + 1}`
              : ''
            return (
              <TableCell
                key={`${r}-${c}`}
                id={`${r}-${c}`}
                value={row[c] ?? ''}
                placeholder={placeholder}
                isHeader={isHeader}
                sortDir={isHeader && sortState?.col === c ? sortState.dir : null}
                onSort={isHeader ? () => handleSortColumn(c) : undefined}
                readOnly={!canEdit}
                isLastCol={c === cols - 1}
                isLastRow={r === rows.length - 1}
                onFocus={() => setFocus({ r, c })}
                onCommit={(v) => setCell(r, c, v)}
                onEnter={() => (r + 1 < rows.length ? focusCell(r + 1, c) : undefined)}
              />
            )
          })
        )}
      </div>
    </div>
  )
}

function TableCell({
  id,
  value,
  placeholder,
  isHeader,
  sortDir,
  onSort,
  readOnly,
  isLastCol,
  isLastRow,
  onFocus,
  onCommit,
  onEnter,
}: {
  id: string
  value: string
  placeholder?: string
  isHeader: boolean
  sortDir?: 'asc' | 'desc' | null
  onSort?: () => void
  readOnly: boolean
  isLastCol: boolean
  isLastRow: boolean
  onFocus: () => void
  onCommit: (value: string) => void
  onEnter: () => void
}) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const [editing, setEditing] = useState(false)
  const locale = usePreferences((s) => effectiveLocale(s.prefs))
  const currency = usePreferences((s) => s.prefs.currency)
  return (
    <div className={`relative flex items-center min-w-0 ${isLastCol ? '' : 'border-r'} ${isLastRow ? '' : 'border-b'} border-milanote-border/70 ${isHeader ? 'bg-gray-50' : 'bg-white'}`}>
      <input
        {...NO_DRAG}
        data-cell={id}
        role="cell"
        value={editing || isHeader ? draft : formatCell(draft, locale, currency)}
        placeholder={placeholder}
        readOnly={readOnly}
        onFocus={() => {
          setEditing(true)
          onFocus()
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setEditing(false)
          onCommit(draft)
        }}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter') {
            e.preventDefault()
            onCommit(draft)
            onEnter()
          } else if (e.key === 'Escape') {
            setDraft(value)
            ;(e.target as HTMLInputElement).blur()
          }
        }}
        aria-label={isHeader ? 'Header cell' : 'Cell'}
        className={`w-full min-w-0 px-2 py-1.5 text-[12px] outline-none bg-transparent focus:bg-blue-50/60 focus:ring-1 focus:ring-inset focus:ring-milanote-blue/50 ${
          isHeader ? 'font-semibold text-milanote-dark pr-6' : 'text-milanote-dark'
        }`}
      />
      {isHeader && onSort && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onSort()
          }}
          className="absolute right-1 top-1/2 -translate-y-1/2 p-0.5 rounded text-gray-400 hover:text-milanote-blue hover:bg-gray-200/80 transition-colors cursor-pointer"
          title="Sort column"
        >
          {sortDir === 'asc' ? (
            <ArrowUp className="w-3 h-3 text-milanote-blue" />
          ) : sortDir === 'desc' ? (
            <ArrowDown className="w-3 h-3 text-milanote-blue" />
          ) : (
            <ArrowUpDown className="w-3 h-3 opacity-40 hover:opacity-100" />
          )}
        </button>
      )}
    </div>
  )
}
