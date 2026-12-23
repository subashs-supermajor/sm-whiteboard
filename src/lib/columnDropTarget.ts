/**
 * Finds the column under the pointer while a canvas card is dragged by mouse
 * (no browser drag-and-drop, so no translucent copy of the card follows the
 * pointer), and the slot the card would be inserted at.
 */

export interface ColumnDropTarget {
  columnId: string
  index: number
}

const HOVER_CLASSES = ['ring-2', 'ring-milanote-blue', 'ring-offset-1']

export function findColumnDropTarget(clientX: number, clientY: number, draggedId: string): ColumnDropTarget | null {
  if (typeof document === 'undefined') return null
  for (const node of document.elementsFromPoint(clientX, clientY)) {
    const column = (node as HTMLElement).closest?.('[data-column-drop-id]') as HTMLElement | null
    if (!column) continue
    const columnId = column.dataset.columnDropId
    if (!columnId || columnId === draggedId) continue
    const children = Array.from(column.querySelectorAll<HTMLElement>('[data-column-child-id]')).filter(
      (c) => c.dataset.columnChildId !== draggedId
    )
    let index = children.length
    for (let i = 0; i < children.length; i++) {
      const r = children[i].getBoundingClientRect()
      if (clientY < r.top + r.height / 2) {
        index = i
        break
      }
    }
    return { columnId, index }
  }
  return null
}

let highlighted: HTMLElement | null = null

/** Outlines the column a dragged card would land in (null clears it) */
export function highlightColumn(columnId: string | null): void {
  if (typeof document === 'undefined') return
  const next = columnId
    ? (document.querySelector(`[data-column-drop-id="${CSS.escape(columnId)}"]`) as HTMLElement | null)
    : null
  if (next === highlighted) return
  highlighted?.classList.remove(...HOVER_CLASSES)
  next?.classList.add(...HOVER_CLASSES)
  highlighted = next
}
