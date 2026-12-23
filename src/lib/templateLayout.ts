import type { CanvasElement, ElementType, ConnectorAnchor, ConnectorStyle, TodoTask } from '@/types/elements'

/**
 * Element and board ids must be UUIDs: board_elements.id and boards.id are
 * uuid columns, so prefixed ids ("note-…") would be rejected by cloud sync.
 * The prefix argument is kept for call sites and ignored.
 */
export function generateId(_prefix = 'elem'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  // RFC 4122 v4 layout from Math.random (only where crypto is unavailable)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

type LineOptions = {
  from?: ConnectorAnchor
  to?: ConnectorAnchor
  color?: string
  dash?: ConnectorStyle['dash']
  path?: ConnectorStyle['path']
  arrow?: boolean
  label?: string
  /** Solid label tag in the line colour */
  tag?: boolean
  width?: number
}

export function layout(boardId: string) {
  const now = Date.now()
  const elements: CanvasElement[] = []
  let z = 1
  const columnOrder = new Map<string, number>()

  const add = (type: ElementType, x: number, y: number, width: number, height: number, content: unknown): string => {
    const id = generateId(type)
    elements.push({
      id,
      boardId,
      type,
      parentId: null,
      x,
      y,
      width,
      height,
      zIndex: z++,
      createdAt: now,
      updatedAt: now,
      content,
    } as CanvasElement)
    return id
  }

  /** A card stacked inside a column, in the order it is added */
  const inColumn = (columnId: string, type: ElementType, height: number, content: unknown): string => {
    const col = elements.find((e) => e.id === columnId)!
    const order = columnOrder.get(columnId) ?? 0
    columnOrder.set(columnId, order + 1)
    const id = generateId(type)
    elements.push({
      id,
      boardId,
      type,
      parentId: columnId,
      order,
      x: col.x,
      y: col.y,
      width: col.width - 20,
      height,
      zIndex: z++,
      createdAt: now,
      updatedAt: now,
      content,
    } as CanvasElement)
    return id
  }

  const column = (x: number, y: number, width: number, height: number, title: string) =>
    add('column', x, y, width, height, { title, color: '#ffffff' })

  /** Board shown as a coloured icon tile (free on the canvas) */
  const boardTile = (x: number, y: number, title: string, icon: string, color: string) =>
    add('board', x, y, 130, 112, {
      title,
      childBoardId: generateId('board'),
      headerColor: color,
      icon,
      appearance: 'icon',
      cardCount: 0,
    })

  /** Board row inside a column */
  const boardRow = (columnId: string, title: string, icon: string, color: string) =>
    inColumn(columnId, 'board', 58, {
      title,
      childBoardId: generateId('board'),
      headerColor: color,
      icon,
      cardCount: 0,
    })

  const line = (sourceId: string, targetId: string, o: LineOptions = {}) =>
    elements.push({
      id: generateId('line'),
      boardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 0,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId,
        targetId,
        sourceAnchor: o.from ?? 'auto',
        targetAnchor: o.to ?? 'auto',
        style: {
          stroke: o.color ?? '#2e3440',
          strokeWidth: o.width ?? 1.6,
          dash: o.dash ?? 'solid',
          path: o.path ?? 'straight',
          arrowEnd: o.arrow ?? true,
        },
        ...(o.label ? { label: o.label, ...(o.tag ? { labelFilled: true } : {}) } : {}),
      },
    } as CanvasElement)

  const task = (text: string, extra: Partial<TodoTask> = {}): TodoTask => ({
    id: generateId('task'),
    text,
    done: false,
    ...extra,
  })

  return { elements, add, inColumn, column, boardTile, boardRow, line, task }
}

export const image = (url: string, w: number, h: number) => ({
  imageUrl: url,
  caption: '',
  originalWidth: w,
  originalHeight: h,
  aspectRatio: w / h,
  isExample: true,
})
