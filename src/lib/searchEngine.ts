import type { Board } from '../types/board.ts'
import { getRootBoardId, isRootBoard } from './persistence.ts'
import type { CanvasElement, CanvasElementType } from '../types/elements.ts'

export type SearchResultType = CanvasElementType | 'board'

export interface SearchResult {
  id: string
  type: SearchResultType
  title: string
  snippet?: string
  boardId: string
  boardTitle: string
  breadcrumbPath: string
  elementId?: string
  score: number
  matchedField: 'title' | 'content' | 'url' | 'task' | 'caption' | 'label'
  element?: CanvasElement
}

/**
 * Strips HTML tags safely without requiring DOM/browser APIs,
 * converting paragraphs and line breaks into clean spaces.
 */
export function stripHtml(html: string): string {
  if (!html) return ''
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<\/h[1-6]>/gi, ' ')
    .replace(/<\/li>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Extracts a contextual snippet surrounding the query match with ellipses.
 */
export function extractSnippet(text: string, query: string, maxLength = 80): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  const lowerText = clean.toLowerCase()
  const lowerQuery = query.toLowerCase()

  const matchIdx = lowerText.indexOf(lowerQuery)
  if (matchIdx === -1) {
    return clean.length > maxLength ? `${clean.substring(0, maxLength)}...` : clean
  }

  const queryLen = query.length
  const halfWindow = Math.floor((maxLength - queryLen) / 2)

  let start = Math.max(0, matchIdx - halfWindow)
  let end = Math.min(clean.length, matchIdx + queryLen + halfWindow)

  // Adjust word boundaries
  if (start > 0) {
    const spaceBefore = clean.indexOf(' ', start)
    if (spaceBefore !== -1 && spaceBefore < matchIdx) {
      start = spaceBefore + 1
    }
  }

  if (end < clean.length) {
    const spaceAfter = clean.lastIndexOf(' ', end)
    if (spaceAfter !== -1 && spaceAfter > matchIdx + queryLen) {
      end = spaceAfter
    }
  }

  let snippet = clean.substring(start, end).trim()
  if (start > 0) snippet = `...${snippet}`
  if (end < clean.length) snippet = `${snippet}...`

  return snippet
}

/**
 * Splits text into highlighted chunks for safe React rendering without innerHTML.
 */
export function getHighlightedChunks(
  text: string,
  query: string
): Array<{ text: string; isMatch: boolean }> {
  if (!query || !query.trim() || !text) {
    return [{ text, isMatch: false }]
  }

  const chunks: Array<{ text: string; isMatch: boolean }> = []
  const lowerText = text.toLowerCase()
  const lowerQuery = query.toLowerCase().trim()
  const queryLen = lowerQuery.length

  let cursor = 0
  let matchIndex = lowerText.indexOf(lowerQuery, cursor)

  while (matchIndex !== -1) {
    if (matchIndex > cursor) {
      chunks.push({ text: text.substring(cursor, matchIndex), isMatch: false })
    }
    chunks.push({
      text: text.substring(matchIndex, matchIndex + queryLen),
      isMatch: true,
    })
    cursor = matchIndex + queryLen
    matchIndex = lowerText.indexOf(lowerQuery, cursor)
  }

  if (cursor < text.length) {
    chunks.push({ text: text.substring(cursor), isMatch: false })
  }

  return chunks
}

/**
 * Builds breadcrumb location string for a board, e.g. "Home / Marketing / Campaign"
 */
export function buildBreadcrumbPath(
  boardId: string,
  boards: Record<string, Board>
): string {
  const parts: string[] = []
  let current: Board | undefined = boards[boardId]
  const visited = new Set<string>()

  while (current && !visited.has(current.id)) {
    visited.add(current.id)
    parts.unshift(isRootBoard(boards, current.id) ? 'Home' : current.title)
    if (!current.parentId) break
    current = boards[current.parentId]
  }

  if (parts.length > 0 && parts[0] !== 'Home' && getRootBoardId(boards)) {
    parts.unshift('Home')
  }

  return parts.join(' / ') || 'Home'
}

/**
 * Scores matching relevance
 */
function computeScore(
  title: string,
  contentStr: string,
  query: string,
  isBoard: boolean
): { score: number; matchedField: SearchResult['matchedField'] } {
  const lowerQuery = query.toLowerCase().trim()
  const lowerTitle = title.toLowerCase().trim()
  const lowerContent = contentStr.toLowerCase()

  // 1. Exact board title match
  if (isBoard && lowerTitle === lowerQuery) {
    return { score: 100, matchedField: 'title' }
  }

  // 2. Exact element title match
  if (lowerTitle === lowerQuery) {
    return { score: 90, matchedField: 'title' }
  }

  // 3. Title starts with query
  if (lowerTitle.startsWith(lowerQuery)) {
    return { score: 80, matchedField: 'title' }
  }

  // 4. Word in title starts with query
  const titleWords = lowerTitle.split(/\s+/)
  if (titleWords.some((w) => w.startsWith(lowerQuery))) {
    return { score: 70, matchedField: 'title' }
  }

  // 5. Partial title match
  if (lowerTitle.includes(lowerQuery)) {
    return { score: 60, matchedField: 'title' }
  }

  // 6. Match in content body / tasks / caption
  if (lowerContent.includes(lowerQuery)) {
    const isWholeWord = new RegExp(`\\b${lowerQuery}\\b`, 'i').test(lowerContent)
    return { score: isWholeWord ? 45 : 35, matchedField: 'content' }
  }

  return { score: 0, matchedField: 'title' }
}

/**
 * Searches across all boards and elements with ranking and contextual snippets.
 */
export function executeGlobalSearch(
  query: string,
  boards: Record<string, Board>,
  elements: Record<string, CanvasElement>
): SearchResult[] {
  const cleanQuery = query.trim()
  if (!cleanQuery) return []

  const results: SearchResult[] = []

  // 1. Search Boards
  Object.values(boards).forEach((board) => {
    const { score, matchedField } = computeScore(board.title, '', cleanQuery, true)
    if (score > 0) {
      results.push({
        id: `search-board-${board.id}`,
        type: 'board',
        title: board.title,
        boardId: board.id,
        boardTitle: board.title,
        breadcrumbPath: buildBreadcrumbPath(board.id, boards),
        score,
        matchedField,
      })
    }
  })

  // 2. Search Elements across all boards
  Object.values(elements).forEach((el) => {
    // Only search elements belonging to a valid, existing board
    const parentBoard = boards[el.boardId]
    if (!parentBoard) return

    let elementTitle = ''
    let searchableContent = ''
    let matchedField: SearchResult['matchedField'] = 'content'

    if (el.type === 'note') {
      searchableContent = stripHtml(el.content.text || '')
      // First sentence or first 4 words as title if no explicit title
      elementTitle = searchableContent.slice(0, 40).split('\n')[0] || 'Sticky Note'
    } else if (el.type === 'link') {
      elementTitle = el.content.title || el.content.url || 'Link'
      searchableContent = `${el.content.url || ''} ${el.content.description || ''} ${el.content.domain || ''}`
    } else if (el.type === 'todo') {
      elementTitle = el.content.title || 'To-do List'
      searchableContent = (el.content.tasks || []).map((t) => t.text).join(' ')
    } else if (el.type === 'column') {
      elementTitle = el.content.title || 'Column'
      searchableContent = el.content.title || ''
    } else if (el.type === 'image') {
      elementTitle = el.content.caption || 'Image'
      searchableContent = `${el.content.caption || ''}`
    } else if (el.type === 'board') {
      elementTitle = el.content.title || 'Sub-board'
      searchableContent = el.content.title || ''
    } else if (el.type === 'line') {
      elementTitle = el.content.label ? `Connector: "${el.content.label}"` : 'Relationship Line'
      searchableContent = el.content.label || ''
    } else if (el.type === 'heading') {
      elementTitle = el.content.text || 'Heading'
      searchableContent = el.content.text || ''
    } else if (el.type === 'document') {
      elementTitle = el.content.title || 'Document'
      searchableContent = `${el.content.title || ''} ${stripHtml(el.content.html || '')}`
    } else if (el.type === 'file') {
      elementTitle = el.content.fileName || 'File'
      const p = el.content.preview
      const previewText = !p ? '' : p.kind === 'text' ? p.lines.join(' ') : p.rows.map((r) => r.join(' ')).join(' ')
      searchableContent = `${el.content.fileName || ''} ${previewText}`
    } else if (el.type === 'table') {
      elementTitle = (el.content.rows?.[0] || []).filter(Boolean).join(' · ') || 'Table'
      searchableContent = (el.content.rows || []).map((r) => r.join(' ')).join(' ')
    } else if (el.type === 'color') {
      elementTitle = el.content.name || el.content.hex || 'Colour'
      searchableContent = `${el.content.name || ''} ${el.content.hex || ''}`
    } else if (el.type === 'map') {
      elementTitle = el.content.query || 'Map'
      searchableContent = el.content.query || ''
    } else if (el.type === 'audio' || el.type === 'video') {
      elementTitle = el.content.title || (el.type === 'audio' ? 'Audio' : 'Video')
      searchableContent = el.content.title || ''
    } else if (el.type === 'sketch') {
      elementTitle = 'Sketch'
      searchableContent = 'sketch drawing'
    }

    const { score, matchedField: field } = computeScore(
      elementTitle,
      searchableContent,
      cleanQuery,
      false
    )

    if (score > 0) {
      // Determine snippet
      let snippet: string | undefined
      if (searchableContent && searchableContent.toLowerCase().includes(cleanQuery.toLowerCase())) {
        snippet = extractSnippet(searchableContent, cleanQuery)
      }

      results.push({
        id: `search-elem-${el.id}`,
        type: el.type,
        title: elementTitle,
        snippet,
        boardId: el.boardId,
        boardTitle: parentBoard.title,
        breadcrumbPath: buildBreadcrumbPath(el.boardId, boards),
        elementId: el.id,
        score,
        matchedField: field,
        element: el,
      })
    }
  })

  // 3. Sort by relevance score descending, then title alphabetically
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    return a.title.localeCompare(b.title)
  })

  return results
}
