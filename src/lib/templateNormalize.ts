/**
 * Makes every card a template places on a board work like one the user made:
 * example files get a real file to open and download, video/audio cards get
 * the address their player reads, board cards get a board to open, and
 * documents get their text in the field the editor reads.
 */
import type { CanvasElement } from '@/types/elements'
import { TEMPLATE_EXAMPLE_FILES } from './templateExampleFiles'
import { generateId } from './templateLayout'
import { fixSampleMediaUrl, fixSampleImageUrl } from './sampleMedia'

const SAMPLE_AUDIO = [
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
]

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

type Loose = Record<string, unknown>

/** Inline markdown in one escaped line: **bold** and *italic* */
const inlineMd = (line: string) =>
  escapeHtml(line)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>')

/**
 * Note text written as plain text or light markdown (**bold**, "• " / "- "
 * bullets, "1. " steps, blank lines between paragraphs) becomes the HTML
 * notes are edited in, so it shows formatted instead of with raw asterisks.
 */
export function noteTextToHtml(text: string): string {
  if (/<[a-z][^>]*>/i.test(text)) return text
  const out: string[] = []
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null
  const flush = () => {
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li><p>${i}</p></li>`).join('')}</${list.tag}>`)
    list = null
  }
  for (const raw of text.split(String.fromCharCode(10))) {
    const line = raw.trim()
    const bullet = /^[•\-–]\s+(.*)$/.exec(line)
    const step = /^\d+[.)]\s+(.*)$/.exec(line)
    if (bullet || step) {
      const tag = bullet ? 'ul' : 'ol'
      if (!list || list.tag !== tag) {
        flush()
        list = { tag, items: [] }
      }
      list.items.push(inlineMd((bullet || step)![1]))
    } else {
      flush()
      if (line) out.push(`<p>${inlineMd(line)}</p>`)
    }
  }
  flush()
  return out.join('')
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Cloud sync only stores cards and boards whose ids are UUIDs; older templates
 * used ids like "column-123-abc", so their cards vanished after a reload.
 * Every such id gets a UUID, and the columns, lines and board cards that
 * point at it are updated to match.
 */
function withUuids<T extends CanvasElement>(elements: T[]): T[] {
  const map = new Map<string, string>()
  const fix = (id: unknown) => {
    if (typeof id !== 'string' || !id || UUID_RE.test(id)) return id
    let next = map.get(id)
    if (!next) {
      next = generateId()
      map.set(id, next)
    }
    return next
  }
  return elements.map((el) => {
    const c = (el.content ?? {}) as unknown as Loose
    const content: Loose = { ...c }
    if (el.type === 'line') {
      content.sourceId = fix(c.sourceId)
      content.targetId = fix(c.targetId)
    }
    if (el.type === 'board' && c.childBoardId) content.childBoardId = fix(c.childBoardId)
    return { ...el, id: fix(el.id), parentId: el.parentId ? fix(el.parentId) : el.parentId, content } as T
  })
}

export function normalizeTemplateElements<T extends CanvasElement>(input: T[]): T[] {
  let audioIndex = 0
  const elements = withUuids(input)
  return elements.map((el) => {
    const c = (el.content ?? {}) as unknown as Loose
    switch (el.type) {
      case 'file': {
        if (c.url || c.assetId || c.storagePath) return el
        const example = TEMPLATE_EXAMPLE_FILES[String(c.fileName ?? '')]
        if (!example) return el
        const { fileUrl: _unused, ...rest } = c
        void _unused
        return { ...el, content: { ...rest, url: example.url, ...(example.preview && !c.preview ? { preview: example.preview } : {}) } }
      }
      case 'video': {
        if (c.assetId || c.storagePath) return el
        const url = fixSampleMediaUrl((c.url as string) || (c.videoUrl as string) || '')
        return url && url !== c.url ? { ...el, content: { ...c, url } } : el
      }
      case 'audio': {
        if (c.url || c.assetId || c.storagePath) return el
        const url = (c.audioUrl as string) || SAMPLE_AUDIO[audioIndex++ % SAMPLE_AUDIO.length]
        return { ...el, content: { ...c, url } }
      }
      case 'board': {
        if (c.childBoardId) return el
        return {
          ...el,
          content: {
            ...c,
            childBoardId: generateId('board'),
            headerColor: (c.headerColor as string) || (c.color as string) || '#94a3b8',
            icon: (c.icon as string) || 'layout',
            cardCount: 0,
          },
        }
      }
      case 'image': {
        const url = typeof c.imageUrl === 'string' ? fixSampleImageUrl(c.imageUrl) : c.imageUrl
        return url === c.imageUrl ? el : { ...el, content: { ...c, imageUrl: url } }
      }
            case 'line': {
        if (c.style) return el
        return {
          ...el,
          content: {
            ...c,
            sourceAnchor: c.sourceAnchor ?? 'auto',
            targetAnchor: c.targetAnchor ?? 'auto',
            style: {
              stroke: (c.color as string) || '#2e3440',
              strokeWidth: 1.6,
              dash: 'solid',
              path: 'straight',
              arrowEnd: c.arrowEnd !== false,
              ...(c.arrowStart ? { arrowStart: true } : {}),
            },
          },
        }
      }
            case 'note': {
        const text = typeof c.text === 'string' ? c.text : ''
        if (!text || c.json) return el
        const html = noteTextToHtml(text)
        return html === text ? el : { ...el, content: { ...c, text: html } }
      }
            case 'document': {
        if (typeof c.html === 'string') return el
        const text = typeof c.text === 'string' ? c.text : ''
        return { ...el, content: { ...c, html: text ? `<p>${escapeHtml(text)}</p>` : '' } }
      }
      default:
        return el
    }
  }) as T[]
}
