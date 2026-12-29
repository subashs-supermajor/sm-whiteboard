'use client'

import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import type { CanvasElement, NoteElement } from '@/types/elements'
import { usePreferences } from '@/lib/preferences'
import { setActiveNoteEditor, clearActiveNoteEditor } from '@/lib/activeNoteEditor'

/** Plain-text length at which a note is offered as a document */
const NOTE_TOO_LONG = 1200
import { useCanvasStore } from '@/store/canvasStore'

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function parseMarkdownTable(lines: string[]): string {
  if (lines.length === 0) return ''
  const isDelimiter = (l: string) => /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(l)

  const rows: string[][] = []
  for (const line of lines) {
    if (isDelimiter(line)) continue
    let cells: string[] = []
    if (line.includes('|')) {
      const trimmed = line.replace(/^\s*\|/, '').replace(/\|\s*$/, '')
      cells = trimmed.split('|').map((c) => c.trim())
    } else if (line.includes('\t')) {
      cells = line.split('\t').map((c) => c.trim())
    }
    if (cells.length > 0) {
      rows.push(cells)
    }
  }

  if (rows.length === 0) return ''

  let html = '<table>'
  const hasHeader = rows.length > 1
  if (hasHeader) {
    html += '<thead><tr>'
    rows[0].forEach((c) => {
      html += `<th>${escapeHtml(c)}</th>`
    })
    html += '</tr></thead>'
  }

  html += '<tbody>'
  const bodyRows = hasHeader ? rows.slice(1) : rows
  bodyRows.forEach((r) => {
    html += '<tr>'
    r.forEach((c) => {
      html += `<td>${escapeHtml(c)}</td>`
    })
    html += '</tr>'
  })
  html += '</tbody></table>'
  return html
}

function formatNoteContentForDocument(rawText: string): { title: string; html: string } {
  if (!rawText || !rawText.trim()) {
    return { title: 'Untitled document', html: '' }
  }

  let text = rawText

  // Preserve existing HTML tables if present
  const htmlTables: string[] = []
  text = text.replace(/<table[\s\S]*?<\/table>/gi, (match) => {
    const idx = htmlTables.length
    htmlTables.push(match)
    return `\n___HTML_TABLE_${idx}___\n`
  })

  // Check if it already has other rich formatting tags
  const hasRichTags = /<(h[1-6]|ul|ol|pre|blockquote)[\s>]/i.test(text)
  if (hasRichTags && htmlTables.length === 0) {
    const plainFirst = text.split(/<\/p>|<br\s*\/?>|<\/h[1-6]>\n/)[0].replace(/<[^>]*>/g, '').trim()
    return {
      title: plainFirst.slice(0, 80) || 'Untitled document',
      html: text,
    }
  }

  // Normalize HTML paragraphs / breaks into lines
  text = text
    .replace(/<\/p>\s*<p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?p>/gi, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')

  const rawLines = text.split(/\r?\n/)
  const lines = rawLines.map((l) => l.trim())

  // Find first non-empty line as title
  const titleIndex = lines.findIndex((l) => l.length > 0)
  let title = 'Untitled document'
  if (titleIndex !== -1) {
    title = lines[titleIndex].replace(/^[#\s—–\-]+/, '').slice(0, 80).trim() || 'Untitled document'
  }

  // Body lines (skipping the first line so it is not duplicated right below title)
  const bodyLines = titleIndex !== -1 ? lines.slice(titleIndex + 1) : lines

  const htmlParts: string[] = []
  let inList: 'ul' | 'ol' | null = null
  let inCodeBlock = false
  let codeBuffer: string[] = []
  let inTable = false
  let tableBuffer: string[] = []

  const closeList = () => {
    if (inList) {
      htmlParts.push(`</${inList}>`)
      inList = null
    }
  }

  const closeCode = () => {
    if (inCodeBlock) {
      htmlParts.push(`<pre><code>${codeBuffer.map(escapeHtml).join('\n')}</code></pre>`)
      codeBuffer = []
      inCodeBlock = false
    }
  }

  const closeTable = () => {
    if (inTable) {
      const tableHtml = parseMarkdownTable(tableBuffer)
      if (tableHtml) htmlParts.push(tableHtml)
      tableBuffer = []
      inTable = false
    }
  }

  for (let i = 0; i < bodyLines.length; i++) {
    const line = bodyLines[i]

    if (!line) {
      closeList()
      closeCode()
      closeTable()
      if (htmlParts.length > 0 && htmlParts[htmlParts.length - 1] !== '<p></p>') {
        htmlParts.push('<p></p>')
      }
      continue
    }

    // 0. Detect preserved HTML Table token
    const tableTokenMatch = line.match(/^___HTML_TABLE_(\d+)___$/)
    if (tableTokenMatch) {
      closeList()
      closeCode()
      closeTable()
      const tIdx = parseInt(tableTokenMatch[1], 10)
      if (htmlTables[tIdx]) {
        htmlParts.push(htmlTables[tIdx])
      }
      continue
    }

    // 1. Detect Markdown / Pipe-separated table row: e.g. "| Col 1 | Col 2 |" or "Col 1 | Col 2 | Col 3"
    const isPipeTable = (line.startsWith('|') && line.endsWith('|')) || (line.match(/\|/g) || []).length >= 2
    if (isPipeTable) {
      closeList()
      closeCode()
      inTable = true
      tableBuffer.push(line)
      continue
    } else if (inTable) {
      closeTable()
    }

    // 2. Detect code lines: environment variables or API keys (e.g. ANTHROPIC_API_KEY=..., OPENAI_API_KEY=...)
    if (/^[A-Z0-9_]{3,}\s*=\s*.+/.test(line) || /^sk-[a-zA-Z0-9_-]+/.test(line)) {
      closeList()
      inCodeBlock = true
      codeBuffer.push(line)
      continue
    } else if (inCodeBlock) {
      closeCode()
    }

    // 3. Detect numbered list: e.g. "1. ..." or "1) ..."
    const numMatch = line.match(/^(\d+)[\.\)]\s+(.+)/)
    if (numMatch) {
      closeCode()
      if (inList !== 'ol') {
        closeList()
        htmlParts.push('<ol>')
        inList = 'ol'
      }
      htmlParts.push(`<li>${escapeHtml(numMatch[2])}</li>`)
      continue
    }

    // 4. Detect bullet points: e.g. "- ...", "* ...", "• ..."
    const bulletMatch = line.match(/^[-*•]\s+(.+)/)
    if (bulletMatch) {
      closeCode()
      if (inList !== 'ul') {
        closeList()
        htmlParts.push('<ul>')
        inList = 'ul'
      }
      htmlParts.push(`<li>${escapeHtml(bulletMatch[1])}</li>`)
      continue
    }

    // Close any open list
    closeList()

    // 5. Detect H2 Section Headings: e.g. "Step 2 — ...", "Reference 1 – ...", "Feature Detail", "What to do now"
    const isStepHeading = /^(Step\s+\d+|Phase\s+\d+|Part\s+\d+|Section\s+\d+|Reference\s+\d+|Ref\s+\d+|Example\s+\d+|Option\s+\d+)\s*[—–\-:]/i.test(line)
    const isNamedHeading = /^(Feature Detail|What to do now|Overview|Summary|Prerequisites|Requirements|Installation|Usage|Configuration|Next Steps|Instructions|Background|Objectives|Scope|Deliverables|Timeline|Milestones)\b/i.test(line)
    const isMarkdownH2 = line.startsWith('## ')

    if (isStepHeading || isNamedHeading || isMarkdownH2) {
      const cleanHeading = line.replace(/^##\s*/, '')
      htmlParts.push(`<h2>${escapeHtml(cleanHeading)}</h2>`)
      continue
    }

    // 6. Detect H3 Sub-headings: e.g. "Claude (Anthropic)", "Navbar", "Hero Banner", "Services", "Industries", "Regions", "Live Jobs", "Insights", "Contact CTA", "Footer"
    const isProviderHeading = /^(Claude|ChatGPT|OpenAI|Gemini|Anthropic)\b/i.test(line) && line.length < 65
    const isCommonSection = /^(Navbar|Hero Banner|Services|Industries|Regions|Live Jobs|Insights|Contact CTA|Footer|Contact Team|Details|Notes)\b/i.test(line) && line.length < 40
    const isMarkdownH3 = line.startsWith('### ')
    const isStandaloneTitle = line.length <= 32 && !/[.,;:!?]$/.test(line) && !line.includes('http') && !line.includes('/') && !line.includes('@') && !line.includes('=') && !inList

    if (isProviderHeading || isCommonSection || isMarkdownH3 || isStandaloneTitle) {
      const cleanHeading = line.replace(/^###\s*/, '')
      htmlParts.push(`<h3>${escapeHtml(cleanHeading)}</h3>`)
      continue
    }

    // 7. Standard paragraph with clean text
    htmlParts.push(`<p>${escapeHtml(line)}</p>`)
  }

  closeList()
  closeCode()
  closeTable()

  // Remove trailing empty paragraphs
  while (htmlParts.length > 0 && htmlParts[htmlParts.length - 1] === '<p></p>') {
    htmlParts.pop()
  }

  return {
    title,
    html: htmlParts.join('') || '<p></p>',
  }
}

// 8 Verified Pastel Colors from research
export const PASTEL_PALETTE = [
  { name: 'Pale Cream', color: '#fffde6', dark: false },
  { name: 'Soft Pink', color: '#fbe8ec', dark: false },
  { name: 'Sky Blue', color: '#e8f2fe', dark: false },
  { name: 'Mint Green', color: '#eaf7ed', dark: false },
  { name: 'Warm Peach', color: '#feede5', dark: false },
  { name: 'Slate Gray', color: '#f0f1f3', dark: false },
  { name: 'Crisp White', color: '#ffffff', dark: false },
  { name: 'Dark Charcoal', color: '#2c2c2c', dark: true },
]

interface NoteElementViewProps {
  element: NoteElement
  isInsideColumn?: boolean
}

export function NoteElementView({ element, isInsideColumn = false }: NoteElementViewProps) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const isSelected = useCanvasStore((s) => s.selectedElementIds.includes(element.id))
  const canCurrentUserEdit = useCanvasStore((s) => s.canCurrentUserEdit)
  // Subscribe to the role itself: the function above is a stable reference,
  // so without this the component would not re-render when the role changes.
  useCanvasStore((s) => s.activeRole)
  useCanvasStore((s) => s.previewingTemplateId)
  useCanvasStore((s) => s.isTemplatePickerOpen)
  const canEdit = canCurrentUserEdit()
  const helperConvertToDocument = usePreferences((s) => s.prefs.helperConvertToDocument)
  // Settings → Preferences → helpers: a very long note is offered as a document
  const plainLength = (element.content.text || '').replace(/<[^>]*>/g, '').length
  const offerDocument = canEdit && helperConvertToDocument && !isInsideColumn && isSelected && plainLength > NOTE_TOO_LONG
  const convertToDocument = (e: React.MouseEvent) => {
    e.stopPropagation()
    const { title, html } = formatNoteContentForDocument(element.content.text || '')
    updateElement(element.id, {
      type: 'document',
      content: {
        title: title || 'Untitled document',
        html,
        appearance: 'card',
      },
      width: Math.max(element.width, 360),
      height: 580,
    } as Partial<CanvasElement>)
  }

  const [isEditing, setIsEditing] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const isDarkNote = element.content.backgroundColor === '#2c2c2c'
  const customTextColor = element.content.textColor
  // A custom colour is set on the card and inherited by the editor
  const textColorClass = customTextColor ? 'text-inherit' : isDarkNote ? 'text-white' : 'text-milanote-dark'
  const fontClass = element.content.fontFamily === 'serif' ? 'font-serif' : 'font-sans'

  const fontSizeClasses = {
    small: 'text-[11px] leading-relaxed',
    medium: 'text-[13px] leading-relaxed',
    large: 'text-[15px] leading-relaxed',
  }

  const baseNotePx =
    element.content.fontSize === 'small' ? 11 : element.content.fontSize === 'large' ? 15 : 13
  const widthScale = Math.min(1.45, Math.max(0.78, (element.width || 240) / 240))
  const responsiveFontPx = Math.round(baseNotePx * widthScale * 10) / 10

  // Initialize TipTap Editor
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2],
        },
        link: { openOnClick: false, autolink: true },
      }),
      Table.configure({
        resizable: false,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder: 'Write a note...',
        emptyEditorClass: 'is-editor-empty',
      }),
    ],
    content: element.content.json || element.content.text || '',
    editable: canEdit && isEditing,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: `outline-none ${element.content.compact ? 'min-h-0' : 'min-h-[60px]'} ${fontClass} ${textColorClass} ${
          fontSizeClasses[element.content.fontSize || 'medium']
        } milanote-note-editor`,
      },
    },
    onUpdate: ({ editor }) => {
      // Real-time store update with grouped transaction (do not flood undo stack on every keystroke)
      const html = editor.getHTML()
      const json = editor.getJSON()
      updateElement(
        element.id,
        {
          content: {
            ...element.content,
            text: html,
            json,
          },
        },
        false // commitToHistory: false during typing
      )
    },
    onBlur: ({ editor }) => {
      // Commit transaction to undo history on blur
      const html = editor.getHTML()
      const json = editor.getJSON()
      const minH = element.content.compact ? 40 : 120
      const scrollH = containerRef.current ? Math.max(minH, containerRef.current.scrollHeight) : element.height
      updateElement(
        element.id,
        {
          height: scrollH,
          content: {
            ...element.content,
            text: html,
            json,
          },
        },
        true // commitToHistory: true on blur
      )
    },
  })

  // Synchronize editor editable state
  useEffect(() => {
    if (editor) {
      const targetEditable = canEdit && isEditing
      if (editor.isEditable !== targetEditable) {
        editor.setEditable(targetEditable)
        if (targetEditable) {
          editor.commands.focus('end')
        }
      }
    }
  }, [editor, isEditing, canEdit])

  // Text changed elsewhere (AI, undo, a teammate) shows here, except while typing
  useEffect(() => {
    if (!editor || editor.isDestroyed || isEditing) return
    const next = element.content.json || element.content.text || ''
    const same =
      typeof next === 'string' ? next === editor.getHTML() : JSON.stringify(next) === JSON.stringify(editor.getJSON())
    if (!same) editor.commands.setContent(next, { emitUpdate: false })
  }, [editor, isEditing, element.content.json, element.content.text])

  // While typing, the left sidebar shows this note's text tools
  useEffect(() => {
    if (!editor || !isEditing || !canEdit) return
    setActiveNoteEditor({ elementId: element.id, editor, stop: () => setIsEditing(false) })
    return () => clearActiveNoteEditor(element.id)
  }, [editor, isEditing, canEdit, element.id])

  // Deselect editing when element is no longer selected
  useEffect(() => {
    if (!isSelected && isEditing) {
      setIsEditing(false)
    }
  }, [isSelected, isEditing])

  return (
    <div
      ref={containerRef}
      style={{
        backgroundColor: element.content.backgroundColor || '#fffde6',
        ...(customTextColor ? { color: customTextColor } : {}),
        ...(element.content.textAlign === 'center' ? { textAlign: 'center' as const } : {}),
      }}
      className={`relative w-full h-full max-w-full overflow-hidden break-words rounded-md flex flex-col shadow-xs select-text cursor-text border border-black/5 transition-colors ${
        element.content.compact ? 'px-3 py-2.5 justify-center min-h-[inherit]' : 'p-3.5 justify-between'
      } ${isInsideColumn && !element.content.compact ? 'min-h-[90px]' : ''}`}
      onDoubleClick={(e) => {
        if (!canEdit) return
        e.stopPropagation()
        setIsEditing(true)
      }}
      onClick={(e) => {
        if (canEdit && !isEditing) {
          e.stopPropagation()
          setIsEditing(true)
        }
      }}
    >
      {offerDocument && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute left-0 -bottom-9 z-40 flex items-center gap-2 rounded-md bg-milanote-dark text-white text-[11px] px-2.5 py-1.5 shadow-card whitespace-nowrap"
        >
          <span>This note is getting long. Convert to a document?</span>
          <button type="button" onClick={convertToDocument} className="font-semibold text-[#8fb0ff] hover:underline cursor-pointer">
            Convert
          </button>
        </div>
      )}

      {/* Editor Content */}
      <div
        className="w-full h-full"
        style={{ fontSize: `${responsiveFontPx}px`, lineHeight: 1.5 }}
        onMouseDown={(e) => {
          if (isEditing) {
            e.stopPropagation()
          }
        }}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
