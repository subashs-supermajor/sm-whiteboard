/**
 * Turns board cards into plain text the AI can read: the cards someone
 * chose, or everything on the open board. Images and videos are described
 * by their captions and titles only.
 */
import type { CanvasElement } from '@/types/elements'
import type { Board } from '@/types/board'
import { AI_LIMITS } from './models'

export function htmlToText(html: string): string {
  return html
    .replace(/<\/(p|h[1-6]|li|div|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n\s*\n(?=- )/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** One card as text, or '' for cards with nothing to read (drawings, lines) */
export function describeElement(el: CanvasElement, boards: Record<string, Board>): string {
  const c = el.content as unknown as Record<string, unknown>
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  switch (el.type) {
    case 'note':
      return htmlToText(str(c.text)) ? `Note: ${htmlToText(str(c.text))}` : ''
    case 'heading':
      return str(c.text) ? `Heading: ${str(c.text)}` : ''
    case 'todo': {
      const tasks = Array.isArray(c.tasks) ? (c.tasks as { text: string; done: boolean }[]) : []
      const lines = tasks.map((t) => `  [${t.done ? 'x' : ' '}] ${htmlToText(t.text || '')}`)
      return [`To-do list: ${str(c.title) || 'Untitled'}`, ...lines].join('\n')
    }
    case 'link':
      return [`Link: ${str(c.title) || str(c.url)}`, str(c.url), str(c.description)].filter(Boolean).join(' | ')
    case 'image':
      return str(c.caption) || str(c.title) ? `Image: ${str(c.caption) || str(c.title)}` : 'Image (no caption)'
    case 'video':
      return `Video: ${str(c.title) || str(c.caption) || str(c.url) || 'untitled'}`
    case 'audio':
      return `Audio: ${str(c.title) || 'untitled'}`
    case 'board': {
      const child = boards[str(c.childBoardId)]
      return `Board: ${child?.title || str(c.title) || 'Untitled board'}`
    }
    case 'document':
      return `Document "${str(c.title) || 'Untitled'}": ${htmlToText(str(c.html)).slice(0, 4000)}`
    case 'table': {
      const rows = Array.isArray(c.rows) ? (c.rows as string[][]) : []
      return ['Table:', ...rows.map((r) => `  ${r.join(' | ')}`)].join('\n')
    }
    case 'color':
      return `Colour swatch: ${str(c.name)} ${str(c.hex)}`.trim()
    case 'map':
      return str(c.query) ? `Map: ${str(c.query)}` : ''
    case 'file':
      return `File: ${str(c.fileName)}`
    default:
      return ''
  }
}

/**
 * The given cards as text. A column brings its cards along, listed under
 * its title.
 */
export function describeCards(
  ids: string[],
  elements: Record<string, CanvasElement>,
  boards: Record<string, Board>
): string {
  const seen = new Set<string>()
  const out: string[] = []
  const childrenOf = (columnId: string) =>
    Object.values(elements)
      .filter((e) => e.parentId === columnId)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

  for (const id of ids) {
    const el = elements[id]
    if (!el || seen.has(id)) continue
    seen.add(id)
    if (el.type === 'column') {
      out.push(`Column "${(el.content as { title?: string }).title || 'Untitled'}":`)
      for (const child of childrenOf(id)) {
        seen.add(child.id)
        const text = describeElement(child, boards)
        if (text) out.push(text.replace(/^/gm, '  '))
      }
    } else {
      const text = describeElement(el, boards)
      if (text) out.push(text)
    }
  }
  return out.join('\n').slice(0, AI_LIMITS.maxContextChars)
}

/** Everything on the board, top to bottom and left to right */
export function describeBoard(
  boardId: string,
  elements: Record<string, CanvasElement>,
  boards: Record<string, Board>
): string {
  const top = Object.values(elements)
    .filter((e) => e.boardId === boardId && e.parentId === null)
    .sort((a, b) => (Math.abs(a.y - b.y) > 60 ? a.y - b.y : a.x - b.x))
    .map((e) => e.id)
  const title = boards[boardId]?.title || 'Untitled board'
  const body = describeCards(top, elements, boards)
  return `Board "${title}"\n${body || '(the board is empty)'}`
}
