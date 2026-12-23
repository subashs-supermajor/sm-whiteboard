/**
 * "Convert to a linear document": turns a board (optionally with its
 * sub-boards) into an ordered outline, rendered as Markdown, plain text or a
 * real Word .docx file. Pure: no browser APIs, so it is unit-testable.
 */

import type { Board } from '../../types/board.ts'
import type { CanvasElement } from '../../types/elements.ts'
import { createZip } from './zip.ts'
import { boardSummary } from '../boardSearch.ts'

// ---------------------------------------------------------------- model
export type InlineText = { text: string; md: string }

export type DocBlock =
  | { kind: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { kind: 'paragraph'; text: string; md: string }
  | { kind: 'list'; ordered: boolean; items: { text: string; md: string; checked?: boolean }[] }
  | { kind: 'link'; title: string; url: string; description?: string }
  | { kind: 'table'; rows: string[][]; header: boolean }
  | { kind: 'meta'; text: string }

export interface LinearDocument {
  title: string
  blocks: DocBlock[]
}

// ---------------------------------------------------------------- HTML -> blocks
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' }

function decodeEntities(s: string): string {
  return s.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+\d*);/gi, (m, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(n) ? String.fromCodePoint(n) : m
    }
    return ENTITIES[code.toLowerCase()] ?? m
  })
}

const clean = (s: string) => s.replace(/[ \t\f\v]+/g, ' ').replace(/ *\n */g, '\n').trim()

/**
 * Converts the HTML stored by the rich-text editor (headings, paragraphs,
 * lists, bold/italic) into blocks. Plain text (no tags) is split into
 * paragraphs and "•"/"-" bullet lists.
 */
export function htmlToBlocks(html: string, baseLevel: 1 | 2 | 3 | 4 = 3): DocBlock[] {
  const source = (html || '').trim()
  if (!source) return []

  if (!/<[a-z][^>]*>/i.test(source)) {
    const blocks: DocBlock[] = []
    for (const chunk of decodeEntities(source).split(/\n\s*\n/)) {
      const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean)
      if (lines.length === 0) continue
      const bullets = lines.filter((l) => /^([•\-*]|\d+[.)])\s+/.test(l))
      if (bullets.length === lines.length) {
        const ordered = /^\d/.test(lines[0])
        blocks.push({
          kind: 'list',
          ordered,
          items: lines.map((l) => {
            const t = l.replace(/^([•\-*]|\d+[.)])\s+/, '')
            return { text: t, md: t }
          }),
        })
      } else if (bullets.length > 0) {
        // Paragraph followed by bullets
        const first = lines.filter((l) => !/^([•\-*]|\d+[.)])\s+/.test(l)).join(' ')
        blocks.push({ kind: 'paragraph', text: first, md: first })
        blocks.push({
          kind: 'list',
          ordered: false,
          items: bullets.map((l) => {
            const t = l.replace(/^([•\-*]|\d+[.)])\s+/, '')
            return { text: t, md: t }
          }),
        })
      } else {
        const t = lines.join(' ')
        blocks.push({ kind: 'paragraph', text: t, md: t })
      }
    }
    return blocks
  }

  const blocks: DocBlock[] = []
  const listStack: { ordered: boolean; items: { text: string; md: string; checked?: boolean }[] }[] = []
  let mode: 'p' | 'h' | 'li' | null = null
  let headingLevel = baseLevel
  let text = ''
  let md = ''

  const flush = () => {
    const t = clean(text)
    const m = clean(md)
    text = ''
    md = ''
    if (!t) return
    if (mode === 'h') blocks.push({ kind: 'heading', level: headingLevel, text: t })
    else if (mode === 'li' && listStack.length) listStack[listStack.length - 1].items.push({ text: t, md: m })
    else blocks.push({ kind: 'paragraph', text: t, md: m })
  }

  for (const token of source.split(/(<[^>]+>)/)) {
    if (!token) continue
    const tag = /^<\s*(\/?)\s*([a-z0-9]+)/i.exec(token)
    if (!tag) {
      const t = decodeEntities(token)
      text += t
      md += t
      continue
    }
    const closing = tag[1] === '/'
    const name = tag[2].toLowerCase()
    if (/^h[1-6]$/.test(name)) {
      flush()
      if (!closing) {
        mode = 'h'
        headingLevel = Math.min(4, Math.max(baseLevel, baseLevel + Number(name[1]) - 1)) as 1 | 2 | 3 | 4
      } else mode = null
    } else if (name === 'p' || name === 'div' || name === 'blockquote') {
      if (mode !== 'li') flush()
      if (!closing && mode !== 'li') mode = 'p'
    } else if (name === 'ul' || name === 'ol') {
      flush()
      if (!closing) listStack.push({ ordered: name === 'ol', items: [] })
      else {
        const list = listStack.pop()
        if (list && list.items.length) blocks.push({ kind: 'list', ordered: list.ordered, items: list.items })
        mode = listStack.length ? 'li' : null
      }
    } else if (name === 'li') {
      flush()
      mode = closing ? (listStack.length ? 'li' : null) : 'li'
    } else if (name === 'br') {
      text += '\n'
      md += '  \n'
    } else if (name === 'strong' || name === 'b') {
      md += '**'
    } else if (name === 'em' || name === 'i') {
      md += '_'
    } else if (name === 'code') {
      md += '`'
    }
  }
  flush()
  while (listStack.length) {
    const list = listStack.pop()!
    if (list.items.length) blocks.push({ kind: 'list', ordered: list.ordered, items: list.items })
  }
  return blocks
}

// ---------------------------------------------------------------- board -> outline
/** Reading order: rows top to bottom (cards within 40px count as one row), then left to right */
export function readingOrder<T extends { x: number; y: number }>(items: T[]): T[] {
  const sorted = [...items].sort((a, b) => a.y - b.y)
  const rows: T[][] = []
  for (const it of sorted) {
    const row = rows[rows.length - 1]
    if (row && Math.abs(it.y - row[0].y) <= 40) row.push(it)
    else rows.push([it])
  }
  return rows.flatMap((r) => r.sort((a, b) => a.x - b.x))
}

const lvl = (n: number) => Math.min(4, Math.max(1, n)) as 1 | 2 | 3 | 4

function elementBlocks(
  el: CanvasElement,
  level: number,
  ctx: BuildContext
): DocBlock[] {
  const c = el.content as unknown as Record<string, unknown>
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  switch (el.type) {
    case 'note':
      return htmlToBlocks(str(c.text), lvl(level + 1))
    case 'heading':
      return str(c.text) ? [{ kind: 'heading', level: lvl(level + 1), text: str(c.text) }] : []
    case 'document': {
      const out: DocBlock[] = [{ kind: 'heading', level: lvl(level + 1), text: str(c.title) || 'Untitled document' }]
      return out.concat(htmlToBlocks(str(c.html), lvl(level + 2)))
    }
    case 'todo': {
      const tasks = Array.isArray(c.tasks) ? (c.tasks as { text?: string; done?: boolean }[]) : []
      const out: DocBlock[] = []
      if (str(c.title)) out.push({ kind: 'heading', level: lvl(level + 1), text: str(c.title) })
      const items = tasks
        .filter((t) => (t.text || '').trim())
        .map((t) => ({ text: t.text as string, md: t.text as string, checked: !!t.done }))
      if (items.length) out.push({ kind: 'list', ordered: false, items })
      return out
    }
    case 'link': {
      const url = str(c.url)
      if (!url) return []
      return [{ kind: 'link', title: str(c.title) || url, url, description: str(c.description) || undefined }]
    }
    case 'file': {
      const name = str(c.fileName) || 'File'
      const url = str(c.url)
      // blob: URLs only work in the tab that created them
      return /^https?:\/\//i.test(url)
        ? [{ kind: 'link', title: name, url }]
        : [{ kind: 'meta', text: `File: ${name}` }]
    }
    case 'image': {
      const caption = str(c.caption) || 'Image'
      const url = str(c.imageUrl)
      if (url && !url.startsWith('blob:') && !url.startsWith('data:')) {
        return [{ kind: 'paragraph', text: `[Image: ${caption}]`, md: `![${caption}](${url})` }]
      }
      return [{ kind: 'meta', text: `Image: ${caption}` }]
    }
    case 'sketch': {
      const strokes = Array.isArray(c.strokes) ? c.strokes : []
      return [{ kind: 'meta', text: `Sketch (${strokes.length} strokes)` }]
    }
    case 'draw': {
      const strokes = Array.isArray(c.strokes) ? c.strokes : Array.isArray(c.points) ? [c.points] : []
      return [{ kind: 'meta', text: `Drawing (${strokes.length} strokes)` }]
    }
    case 'table': {
      const rows = Array.isArray(c.rows) ? (c.rows as string[][]).map((r) => r.map((x) => String(x ?? ''))) : []
      return rows.length ? [{ kind: 'table', rows, header: c.headerRow !== false }] : []
    }
    case 'color':
      return [{ kind: 'paragraph', text: `${str(c.name) || 'Colour'}: ${str(c.hex)}`, md: `**${str(c.name) || 'Colour'}**: \`${str(c.hex)}\`` }]
    case 'map':
      return str(c.query)
        ? [{ kind: 'link', title: `Map: ${str(c.query)}`, url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(str(c.query))}` }]
        : []
    case 'audio':
    case 'video': {
      const url = str(c.url)
      const label = `${el.type === 'audio' ? 'Audio' : 'Video'}: ${str(c.title) || 'untitled'}`
      return url && !url.startsWith('blob:')
        ? [{ kind: 'link', title: label, url }]
        : [{ kind: 'meta', text: `${label} (file)` }]
    }
    case 'column': {
      const out: DocBlock[] = [{ kind: 'heading', level: lvl(level + 1), text: str(c.title) || 'Column' }]
      const children = ctx.elements
        .filter((e) => e.parentId === el.id)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      for (const child of children) out.push(...elementBlocks(child, level + 1, ctx))
      return out
    }
    case 'board': {
      const childId = str(c.childBoardId)
      const child = ctx.boards[childId]
      const title = child?.title || str(c.title) || 'Board'
      if (ctx.includeSubBoards && child && !ctx.visited.has(childId)) {
        return [{ kind: 'heading', level: lvl(level + 1), text: title }, ...boardBlocks(childId, level + 1, ctx)]
      }
      return [{ kind: 'meta', text: `Board: ${title} (${boardSummary(childId, ctx.elements)})` }]
    }
    default:
      return []
  }
}

interface BuildContext {
  boards: Record<string, Board>
  elements: CanvasElement[]
  includeSubBoards: boolean
  visited: Set<string>
}

function boardBlocks(boardId: string, level: number, ctx: BuildContext): DocBlock[] {
  ctx.visited.add(boardId) // cycle guard
  const top = ctx.elements.filter((e) => e.boardId === boardId && e.parentId === null && e.type !== 'line')
  return readingOrder(top).flatMap((el) => elementBlocks(el, level, ctx))
}

export function buildLinearDocument(
  boardId: string,
  boards: Record<string, Board>,
  elements: Record<string, CanvasElement> | CanvasElement[],
  options: { includeSubBoards: boolean }
): LinearDocument {
  const list = Array.isArray(elements) ? elements : Object.values(elements)
  const title = boards[boardId]?.title || 'Board'
  const ctx: BuildContext = { boards, elements: list, includeSubBoards: options.includeSubBoards, visited: new Set() }
  return { title, blocks: boardBlocks(boardId, 1, ctx) }
}

// ---------------------------------------------------------------- Markdown
const mdEscapeCell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')

export function toMarkdown(doc: LinearDocument): string {
  const out: string[] = [`# ${doc.title}`, '']
  for (const b of doc.blocks) {
    if (b.kind === 'heading') out.push(`${'#'.repeat(Math.min(6, b.level + 1))} ${b.text}`, '')
    else if (b.kind === 'paragraph') out.push(b.md || b.text, '')
    else if (b.kind === 'meta') out.push(`_${b.text}_`, '')
    else if (b.kind === 'link') {
      out.push(`[${b.title.replace(/[[\]]/g, '')}](${b.url.replace(/[()\s]/g, encodeURIComponent)})${b.description ? ` — ${b.description}` : ''}`, '')
    } else if (b.kind === 'list') {
      b.items.forEach((it, i) => {
        const marker = it.checked !== undefined ? `- [${it.checked ? 'x' : ' '}]` : b.ordered ? `${i + 1}.` : '-'
        out.push(`${marker} ${it.md || it.text}`)
      })
      out.push('')
    } else if (b.kind === 'table') {
      const width = Math.max(...b.rows.map((r) => r.length))
      const pad = (r: string[]) => Array.from({ length: width }, (_, i) => mdEscapeCell(r[i] ?? ''))
      const [head, ...body] = b.header ? b.rows : [Array(width).fill(''), ...b.rows]
      out.push(`| ${pad(head).join(' | ')} |`, `| ${Array(width).fill('---').join(' | ')} |`)
      body.forEach((r) => out.push(`| ${pad(r).join(' | ')} |`))
      out.push('')
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

// ---------------------------------------------------------------- plain text
export function toPlainText(doc: LinearDocument): string {
  const out: string[] = [doc.title.toUpperCase(), '='.repeat(Math.min(60, doc.title.length || 1)), '']
  for (const b of doc.blocks) {
    if (b.kind === 'heading') {
      out.push(b.level <= 2 ? b.text.toUpperCase() : b.text)
      out.push(b.level <= 2 ? '-'.repeat(Math.min(60, b.text.length)) : '')
      if (b.level <= 2) out.push('')
    } else if (b.kind === 'paragraph') out.push(b.text, '')
    else if (b.kind === 'meta') out.push(`[${b.text}]`, '')
    else if (b.kind === 'link') out.push(`${b.title}: ${b.url}${b.description ? `\n  ${b.description}` : ''}`, '')
    else if (b.kind === 'list') {
      b.items.forEach((it, i) => {
        const marker = it.checked !== undefined ? (it.checked ? '[x]' : '[ ]') : b.ordered ? `${i + 1}.` : '-'
        out.push(`${marker} ${it.text}`)
      })
      out.push('')
    } else if (b.kind === 'table') {
      const width = Math.max(...b.rows.map((r) => r.length))
      const widths = Array.from({ length: width }, (_, i) => Math.min(30, Math.max(3, ...b.rows.map((r) => (r[i] ?? '').length))))
      b.rows.forEach((r, ri) => {
        out.push(widths.map((w, i) => (r[i] ?? '').slice(0, w).padEnd(w)).join(' | ').trimEnd())
        if (ri === 0 && b.header) out.push(widths.map((w) => '-'.repeat(w)).join('-+-'))
      })
      out.push('')
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

// ---------------------------------------------------------------- Word (.docx)
function xml(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const run = (text: string, props = '') =>
  text
    .split('\n')
    .map((line, i) => `${i ? '<w:r><w:br/></w:r>' : ''}<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(line)}</w:t></w:r>`)
    .join('')

const para = (inner: string, pPr = '') => `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${inner}</w:p>`

function docxBody(doc: LinearDocument): string {
  const parts: string[] = [para(run(doc.title), '<w:pStyle w:val="Title"/>')]
  for (const b of doc.blocks) {
    if (b.kind === 'heading') parts.push(para(run(b.text), `<w:pStyle w:val="Heading${b.level}"/>`))
    else if (b.kind === 'paragraph') parts.push(para(run(b.text)))
    else if (b.kind === 'meta') parts.push(para(run(b.text, '<w:i/><w:color w:val="6B7280"/>')))
    else if (b.kind === 'link') {
      parts.push(para(run(b.title, '<w:b/>') + run(`  ${b.url}`, '<w:color w:val="2F5FD0"/><w:u w:val="single"/>')))
      if (b.description) parts.push(para(run(b.description, '<w:color w:val="6B7280"/>')))
    } else if (b.kind === 'list') {
      b.items.forEach((it, i) => {
        const marker = it.checked !== undefined ? (it.checked ? '☑' : '☐') : b.ordered ? `${i + 1}.` : '•'
        parts.push(para(run(`${marker}\t${it.text}`), '<w:tabs><w:tab w:val="left" w:pos="360"/></w:tabs><w:ind w:left="360" w:hanging="360"/>'))
      })
    } else if (b.kind === 'table') {
      const width = Math.max(...b.rows.map((r) => r.length))
      const border = (side: string) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="C7CCD3"/>`
      const rows = b.rows
        .map((r, ri) => {
          const cells = Array.from({ length: width }, (_, ci) => {
            const bold = b.header && ri === 0
            return `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/>${bold ? '<w:shd w:val="clear" w:color="auto" w:fill="F1F3F5"/>' : ''}</w:tcPr>${para(run(r[ci] ?? '', bold ? '<w:b/>' : ''))}</w:tc>`
          }).join('')
          return `<w:tr>${cells}</w:tr>`
        })
        .join('')
      parts.push(
        `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders></w:tblPr>` +
          `<w:tblGrid>${Array.from({ length: width }, () => '<w:gridCol/>').join('')}</w:tblGrid>${rows}</w:tbl>`,
        para('')
      )
    }
  }
  return parts.join('')
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:spacing w:after="240"/></w:pPr><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:b/><w:sz w:val="48"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="36"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading4"><w:name w:val="heading 4"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="180" w:after="60"/><w:outlineLvl w:val="3"/></w:pPr><w:rPr><w:b/><w:i/><w:sz w:val="24"/></w:rPr></w:style>
</w:styles>`

export function toDocx(doc: LinearDocument): Uint8Array {
  const enc = new TextEncoder()
  const documentXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    `<w:body>${docxBody(doc)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`
  const files: [string, string][] = [
    [
      '[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
    ],
    [
      '_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ],
    [
      'word/_rels/document.xml.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    ],
    ['word/document.xml', documentXml],
    ['word/styles.xml', STYLES_XML],
  ]
  return createZip(files.map(([name, content]) => ({ name, data: enc.encode(content) })))
}
