'use client'

import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useEditor, EditorContent, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  IndentIncrease,
  IndentDecrease,
  Link2,
  MoreHorizontal,
  ChevronDown,
  X,
  Type,
  TextQuote,
  Table as TableIcon,
  Minus,
  Code2,
  Underline as UnderlineIcon,
  Strikethrough,
  RemoveFormatting,
  RectangleHorizontal,
  RectangleVertical,
  ListPlus,
} from 'lucide-react'
import type { DocumentElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { useCanEdit } from './useCanEdit'

// ---------------------------------------------------------------------------
// Export helpers
// ---------------------------------------------------------------------------

const safeName = (title: string) => (title || 'document').replace(/[/\\?%*:|"<>]/g, '_').trim() || 'document'

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

const PRINT_CSS = `body{font-family:Inter,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2937;font-size:12pt;line-height:1.5;max-width:720px;margin:40px auto;padding:0 24px}
h1{font-size:20pt;margin:0 0 16px}h2{font-size:15pt}h3{font-size:13pt}p{margin:0 0 8px}ul,ol{margin:0 0 10px;padding-left:28px}li{margin:0 0 4px}li p{margin:0}
blockquote{border-left:3px solid #d1d5db;margin:0 0 10px;padding-left:12px;color:#4b5563}table{border-collapse:collapse;margin:0 0 12px}td,th{border:1px solid #d1d5db;padding:4px 8px}
mark{background:#d9f99d}hr{border:0;border-top:1px solid #e5e7eb;margin:16px 0}`

function downloadBlob(content: string, type: string, fileName: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Parses into an inert document, so nothing in the HTML can run */
const parseHtml = (html: string): Element => new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body

function htmlToText(html: string): string {
  const root = parseHtml(html)
  const out: string[] = []
  const walk = (node: Element, listDepth = 0) => {
    for (const child of Array.from(node.children)) {
      const tag = child.tagName
      if (tag === 'UL' || tag === 'OL') {
        Array.from(child.children).forEach((li, i) => {
          const mark = tag === 'OL' ? `${i + 1}.` : '•'
          const own = Array.from(li.childNodes)
            .filter((n) => !(n instanceof Element && (n.tagName === 'UL' || n.tagName === 'OL')))
            .map((n) => n.textContent)
            .join(' ')
            .trim()
          out.push(`${'  '.repeat(listDepth)}${mark} ${own}`)
          walk(li as Element, listDepth + 1)
        })
        if (listDepth === 0) out.push('')
      } else if (tag === 'LI' || tag === 'P' || /^H[1-6]$/.test(tag) || tag === 'BLOCKQUOTE' || tag === 'PRE') {
        if (listDepth > 0) continue
        out.push((child.textContent || '').trim(), '')
      } else if (tag === 'TABLE') {
        for (const row of Array.from(child.querySelectorAll('tr'))) {
          out.push(Array.from(row.children).map((c) => (c.textContent || '').trim()).join('\t'))
        }
        out.push('')
      } else if (tag === 'HR') {
        out.push('---', '')
      } else {
        walk(child, listDepth)
      }
    }
  }
  walk(root)
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

function inlineMd(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent || ''
  if (!(node instanceof Element)) return ''
  const inner = Array.from(node.childNodes).map(inlineMd).join('')
  switch (node.tagName) {
    case 'STRONG':
    case 'B':
      return inner.trim() ? `**${inner}**` : inner
    case 'EM':
    case 'I':
      return inner.trim() ? `*${inner}*` : inner
    case 'S':
      return `~~${inner}~~`
    case 'CODE':
      return `\`${inner}\``
    case 'A':
      return `[${inner}](${node.getAttribute('href') || ''})`
    case 'BR':
      return '  \n'
    default:
      return inner
  }
}

function htmlToMarkdown(html: string): string {
  const root = parseHtml(html)
  const out: string[] = []
  const list = (el: Element, depth: number) => {
    Array.from(el.children).forEach((li, i) => {
      const bullet = el.tagName === 'OL' ? `${i + 1}.` : '-'
      const text = Array.from(li.childNodes)
        .filter((n) => !(n instanceof Element && (n.tagName === 'UL' || n.tagName === 'OL')))
        .map(inlineMd)
        .join(' ')
        .trim()
      out.push(`${'  '.repeat(depth)}${bullet} ${text}`)
      for (const sub of Array.from(li.children)) if (sub.tagName === 'UL' || sub.tagName === 'OL') list(sub, depth + 1)
    })
  }
  for (const el of Array.from(root.children)) {
    const tag = el.tagName
    if (/^H[1-6]$/.test(tag)) out.push(`${'#'.repeat(Number(tag[1]))} ${inlineMd(el).trim()}`, '')
    else if (tag === 'UL' || tag === 'OL') {
      list(el, 0)
      out.push('')
    } else if (tag === 'BLOCKQUOTE') out.push(...inlineMd(el).trim().split('\n').map((l) => `> ${l}`), '')
    else if (tag === 'PRE') out.push('```', el.textContent || '', '```', '')
    else if (tag === 'HR') out.push('---', '')
    else if (tag === 'TABLE') {
      const rows = Array.from(el.querySelectorAll('tr')).map((r) => Array.from(r.children).map((c) => inlineMd(c).trim().replace(/\|/g, '\\|')))
      if (rows.length) {
        out.push(`| ${rows[0].join(' | ')} |`, `| ${rows[0].map(() => '---').join(' | ')} |`)
        for (const r of rows.slice(1)) out.push(`| ${r.join(' | ')} |`)
        out.push('')
      }
    } else out.push(inlineMd(el).trim(), '')
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

export function exportDocument(kind: 'pdf' | 'word' | 'markdown' | 'text', title: string, html: string) {
  const name = safeName(title)
  const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${PRINT_CSS}</style></head><body><h1>${escapeHtml(title)}</h1>${html}</body></html>`
  if (kind === 'word') return downloadBlob(page, 'application/msword;charset=utf-8', `${name}.doc`)
  if (kind === 'markdown') return downloadBlob(`# ${title}\n\n${htmlToMarkdown(html)}`, 'text/markdown;charset=utf-8', `${name}.md`)
  if (kind === 'text') return downloadBlob(`${title}\n\n${htmlToText(html)}`, 'text/plain;charset=utf-8', `${name}.txt`)
  // PDF: the browser's print dialog, where "Save as PDF" is the destination
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  if (!doc) return
  doc.open()
  doc.write(page)
  doc.close()
  setTimeout(() => {
    frame.contentWindow?.focus()
    frame.contentWindow?.print()
    setTimeout(() => frame.remove(), 1000)
  }, 150)
}

// ---------------------------------------------------------------------------
// Small UI pieces
// ---------------------------------------------------------------------------

function useOutsideClose(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close()
    }
    window.addEventListener('mousedown', onDown)
    return () => window.removeEventListener('mousedown', onDown)
  }, [open, close])
  return ref
}

const PdfIcon = () => (
  <svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true">
    <path d="M1 1h9l5 5v13H1z" fill="#fff" stroke="#9ca3af" />
    <rect x="0" y="9" width="8" height="5" rx="1" fill="#e5484d" />
  </svg>
)
const WordIcon = () => (
  <svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true">
    <path d="M1 1h9l5 5v13H1z" fill="#fff" stroke="#9ca3af" />
    <text x="8" y="15" textAnchor="middle" fontSize="7" fontWeight={700} fill="#3b82f6" fontFamily="sans-serif">W</text>
  </svg>
)
const TextFileIcon = () => (
  <svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true">
    <path d="M1 1h9l5 5v13H1z" fill="#fff" stroke="#9ca3af" />
    <path d="M4 9h8M4 12h8M4 15h6" stroke="#9ca3af" strokeWidth="1.2" />
  </svg>
)

function ExportMenu({ title, getHtml }: { title: string; getHtml: () => string }) {
  const [open, setOpen] = useState(false)
  const ref = useOutsideClose(open, () => setOpen(false))
  const item = (label: string, Icon: () => React.ReactElement, kind: 'pdf' | 'word' | 'markdown' | 'text') => (
    <button
      type="button"
      onClick={() => {
        setOpen(false)
        exportDocument(kind, title || 'Untitled document', getHtml())
      }}
      className="w-full flex items-center gap-3.5 px-3 py-2 rounded-md text-[15px] text-gray-700 hover:bg-gray-100 cursor-pointer text-left"
    >
      <Icon />
      {label}
    </button>
  )
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[15px] text-gray-700 hover:bg-gray-100 cursor-pointer"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        Export <ChevronDown className="w-4 h-4" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full mt-2 w-[270px] bg-white rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.14)] border border-gray-100 p-4 z-10">
          <div className="text-[16px] font-semibold text-gray-700 px-3 pb-2">Export as...</div>
          {item('PDF', PdfIcon, 'pdf')}
          {item('Word document', WordIcon, 'word')}
          {item('Markdown', TextFileIcon, 'markdown')}
          {item('Plain text', TextFileIcon, 'text')}
        </div>
      )}
    </div>
  )
}

function SideButton({
  label,
  caption,
  boxed,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string
  caption?: string
  boxed?: boolean
  active?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        aria-label={label}
        title={label}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
        className={`flex items-center justify-center rounded-md transition-colors ${
          boxed ? 'w-12 h-12 border border-gray-200 shadow-[0_1px_2px_rgba(0,0,0,0.05)] bg-white' : 'w-10 h-10'
        } ${
          disabled
            ? 'text-gray-300 cursor-default'
            : active
              ? 'bg-gray-200 text-gray-900 cursor-pointer'
              : 'text-gray-800 hover:bg-gray-100 cursor-pointer'
        }`}
      >
        {children}
      </button>
      {caption && <span className="mt-1 text-[12.5px] text-gray-500">{caption}</span>}
    </div>
  )
}

function Popover({ open, children }: { open: boolean; children: React.ReactNode }) {
  if (!open) return null
  return (
    <div className="absolute left-full top-0 ml-3 w-[220px] bg-white rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.14)] border border-gray-100 p-2 z-10">
      {children}
    </div>
  )
}

function MenuRow({ onClick, active, children }: { onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-left text-gray-700 cursor-pointer ${active ? 'bg-gray-100' : 'hover:bg-gray-100'}`}
    >
      {children}
    </button>
  )
}

function Toolbar({ editor }: { editor: Editor }) {
  const [menu, setMenu] = useState<null | 'style' | 'insert' | 'more'>(null)
  const ref = useOutsideClose(menu !== null, () => setMenu(null))
  const [, force] = useState(0)
  useEffect(() => {
    const update = () => force((n) => n + 1)
    editor.on('selectionUpdate', update)
    editor.on('transaction', update)
    return () => {
      editor.off('selectionUpdate', update)
      editor.off('transaction', update)
    }
  }, [editor])

  const run = (fn: () => void) => {
    fn()
    setMenu(null)
  }
  const chain = () => editor.chain().focus()
  const inList = editor.isActive('listItem')

  const setLink = () => {
    const prev = (editor.getAttributes('link').href as string | undefined) ?? ''
    const url = window.prompt('Link address', prev || 'https://')
    if (url === null) return
    if (!url.trim() || url.trim() === 'https://') chain().extendMarkRange('link').unsetLink().run()
    else chain().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }

  return (
    <div ref={ref} className="flex flex-col items-center gap-3 pt-1">
      <div className="relative">
        <SideButton label="Text style" caption="Text style" boxed active={menu === 'style'} onClick={() => setMenu(menu === 'style' ? null : 'style')}>
          <span className="relative">
            <Type className="w-5 h-5" strokeWidth={2.4} />
            <span className="absolute -right-1.5 -bottom-1 w-2.5 h-2.5 rounded-full" style={{ background: 'conic-gradient(#ef4444,#f59e0b,#22c55e,#3b82f6,#a855f7,#ef4444)' }} />
          </span>
        </SideButton>
        <Popover open={menu === 'style'}>
          <MenuRow active={editor.isActive('heading', { level: 1 })} onClick={() => run(() => chain().setHeading({ level: 1 }).run())}>
            <span className="text-[20px] font-bold">Heading 1</span>
          </MenuRow>
          <MenuRow active={editor.isActive('heading', { level: 2 })} onClick={() => run(() => chain().setHeading({ level: 2 }).run())}>
            <span className="text-[17px] font-bold">Heading 2</span>
          </MenuRow>
          <MenuRow active={editor.isActive('heading', { level: 3 })} onClick={() => run(() => chain().setHeading({ level: 3 }).run())}>
            <span className="text-[15px] font-semibold">Heading 3</span>
          </MenuRow>
          <MenuRow active={editor.isActive('paragraph')} onClick={() => run(() => chain().setParagraph().run())}>
            <span className="text-[15px]">Normal text</span>
          </MenuRow>
          <MenuRow active={editor.isActive('code')} onClick={() => run(() => chain().toggleCode().run())}>
            <span className="text-[14px] font-mono">Code</span>
          </MenuRow>
        </Popover>
      </div>

      <div className="relative">
        <SideButton label="Insert" caption="Insert" boxed active={menu === 'insert'} onClick={() => setMenu(menu === 'insert' ? null : 'insert')}>
          <ListPlus className="w-5 h-5" />
        </SideButton>
        <Popover open={menu === 'insert'}>
          <MenuRow onClick={() => run(() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}>
            <TableIcon className="w-4 h-4" /> Table
          </MenuRow>
          <MenuRow onClick={() => run(() => chain().toggleBlockquote().run())} active={editor.isActive('blockquote')}>
            <TextQuote className="w-4 h-4" /> Quote
          </MenuRow>
          <MenuRow onClick={() => run(() => chain().toggleCodeBlock().run())} active={editor.isActive('codeBlock')}>
            <Code2 className="w-4 h-4" /> Code block
          </MenuRow>
          <MenuRow onClick={() => run(() => chain().setHorizontalRule().run())}>
            <Minus className="w-4 h-4" /> Divider
          </MenuRow>
        </Popover>
      </div>

      <SideButton label="Bold" active={editor.isActive('bold')} onClick={() => chain().toggleBold().run()}>
        <Bold className="w-5 h-5" strokeWidth={2.8} />
      </SideButton>
      <SideButton label="Italic" active={editor.isActive('italic')} onClick={() => chain().toggleItalic().run()}>
        <Italic className="w-5 h-5" />
      </SideButton>
      <SideButton label="Bulleted list" active={editor.isActive('bulletList')} onClick={() => chain().toggleBulletList().run()}>
        <List className="w-5 h-5" />
      </SideButton>
      <SideButton label="Numbered list" active={editor.isActive('orderedList')} onClick={() => chain().toggleOrderedList().run()}>
        <ListOrdered className="w-5 h-5" />
      </SideButton>
      <SideButton label="Indent" disabled={!inList || !editor.can().sinkListItem('listItem')} onClick={() => chain().sinkListItem('listItem').run()}>
        <IndentIncrease className="w-5 h-5" />
      </SideButton>
      <SideButton label="Link" active={editor.isActive('link')} onClick={setLink}>
        <Link2 className="w-5 h-5" />
      </SideButton>

      <div className="relative">
        <SideButton label="More" active={menu === 'more'} onClick={() => setMenu(menu === 'more' ? null : 'more')}>
          <MoreHorizontal className="w-5 h-5" />
        </SideButton>
        <Popover open={menu === 'more'}>
          <MenuRow active={editor.isActive('underline')} onClick={() => run(() => chain().toggleUnderline().run())}>
            <UnderlineIcon className="w-4 h-4" /> Underline
          </MenuRow>
          <MenuRow active={editor.isActive('strike')} onClick={() => run(() => chain().toggleStrike().run())}>
            <Strikethrough className="w-4 h-4" /> Strikethrough
          </MenuRow>
          <MenuRow onClick={() => run(() => chain().liftListItem('listItem').run())}>
            <IndentDecrease className="w-4 h-4" /> Outdent
          </MenuRow>
          <MenuRow onClick={() => run(() => chain().unsetAllMarks().clearNodes().run())}>
            <RemoveFormatting className="w-4 h-4" /> Clear formatting
          </MenuRow>
        </Popover>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// The document page
// ---------------------------------------------------------------------------

/** A document opened full screen: title on top, Export menu, tools down the left */
export function DocumentEditorDialog({ element, onClose }: { element: DocumentElement; onClose: () => void }) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const canEdit = useCanEdit()
  const [title, setTitle] = useState(element.content.title || '')
  const htmlRef = useRef(element.content.html || '')

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true },
      }),
      Placeholder.configure({ placeholder: 'Start writing…' }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: element.content.html || '',
    editable: canEdit,
    immediatelyRender: false,
    editorProps: { attributes: { class: 'doc-page outline-none min-h-[60vh]' } },
    onUpdate: ({ editor }) => {
      htmlRef.current = editor.getHTML()
    },
  })

  const currentOrientation: 'portrait' | 'landscape' =
    element.content.orientation ?? (element.width > element.height ? 'landscape' : 'portrait')

  const toggleOrientation = () => {
    if (!canEdit) return
    const next: 'portrait' | 'landscape' = currentOrientation === 'landscape' ? 'portrait' : 'landscape'
    const size = next === 'landscape' ? { width: 480, height: 340 } : { width: 340, height: 480 }
    updateElement(element.id, {
      ...size,
      content: { ...element.content, orientation: next },
    })
  }

  // One undo step per editing session: saved when the page closes
  const saveAndClose = () => {
    const nextTitle = title.trim() || 'Untitled document'
    const html = htmlRef.current === '<p></p>' ? '' : htmlRef.current
    if (canEdit && (nextTitle !== element.content.title || html !== (element.content.html || ''))) {
      updateElement(element.id, { content: { ...element.content, title: nextTitle, html } })
    }
    onClose()
  }
  const saveRef = useRef(saveAndClose)
  saveRef.current = saveAndClose

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        saveRef.current()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-[90] bg-black/30 backdrop-blur-[2px] flex items-center justify-center"
      onMouseDown={(e) => {
        e.stopPropagation()
        if (e.target === e.currentTarget) saveAndClose()
      }}
      onWheel={(e) => e.stopPropagation()}
    >
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Document: ${title || 'Untitled document'}`}
      className="w-[70vw] min-w-[min(640px,96vw)] h-[94vh] bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden"
    >
      <header className="relative z-20 shrink-0 h-[60px] flex items-center justify-center border-b border-gray-200 px-4">
        <input
          value={title}
          readOnly={!canEdit}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') editor?.commands.focus('start')
          }}
          placeholder="Untitled document"
          aria-label="Document title"
          size={Math.max(8, Math.min(60, (title || 'Untitled document').length + 1))}
          className="max-w-[45vw] text-center text-[17px] font-semibold text-gray-800 bg-transparent outline-none rounded-md px-2 py-1 hover:bg-gray-50 focus:bg-gray-50 placeholder:text-gray-300"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {canEdit && (
            <button
              type="button"
              onClick={toggleOrientation}
              title={`Switch to ${currentOrientation === 'landscape' ? 'Portrait' : 'Landscape'} card`}
              aria-label={`Switch to ${currentOrientation === 'landscape' ? 'Portrait' : 'Landscape'}`}
              className="hidden sm:flex items-center gap-1 px-2.5 h-8 rounded-md text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
            >
              {currentOrientation === 'landscape' ? (
                <>
                  <RectangleVertical className="w-3.5 h-3.5" />
                  <span>Portrait</span>
                </>
              ) : (
                <>
                  <RectangleHorizontal className="w-3.5 h-3.5" />
                  <span>Landscape</span>
                </>
              )}
            </button>
          )}
          <ExportMenu title={title} getHtml={() => (editor ? editor.getHTML() : htmlRef.current)} />
          <button
            type="button"
            onClick={saveAndClose}
            aria-label="Close document"
            title="Close (Esc)"
            className="w-9 h-9 flex items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="flex gap-8 px-6 sm:px-10 pt-10 pb-24">
          <aside className="hidden sm:block w-16 shrink-0">
            <div className="sticky top-12">{canEdit && editor && <Toolbar editor={editor} />}</div>
          </aside>
          <div className="flex-1 min-w-0 max-w-[860px]">
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>
    </div>
    </div>,
    document.body
  )
}
