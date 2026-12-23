'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Bold,
  Italic,
  List,
  ListOrdered,
  Link2,
  MessageSquarePlus,
  MoreHorizontal,
  ListPlus,
  Table as TableIcon,
  TextQuote,
  Code2,
  Minus,
  Underline as UnderlineIcon,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  RemoveFormatting,
} from 'lucide-react'
import type { NoteElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import type { ActiveNoteEditor } from '@/lib/activeNoteEditor'

/** Keeps the note's text focused when a tool is pressed */
const keepFocus = (e: React.MouseEvent) => e.preventDefault()

function Tool({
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
    <div className="flex flex-col items-center shrink-0">
      <button
        type="button"
        aria-label={label}
        title={label}
        disabled={disabled}
        onMouseDown={keepFocus}
        onClick={onClick}
        className={`flex items-center justify-center transition-colors ${
          boxed ? 'w-10 h-10 rounded-lg' : 'w-10 h-9 rounded-md'
        } ${
          disabled
            ? 'text-[#c3c8cf] cursor-default'
            : active
              ? 'bg-white ring-2 ring-blue-500 text-[#1f2937] cursor-pointer'
              : boxed
                ? 'bg-[#e2e5e9] text-[#334155] hover:bg-[#d8dce1] cursor-pointer'
                : 'text-[#334155] hover:bg-black/5 cursor-pointer'
        }`}
      >
        {children}
      </button>
      {caption && <span className="text-[11.5px] text-[#5a6474] mt-1 leading-none">{caption}</span>}
    </div>
  )
}

function Menu({ children }: { children: React.ReactNode }) {
  return (
    <div
      onMouseDown={keepFocus}
      className="absolute left-full top-0 ml-2 w-[210px] bg-white rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.14)] border border-gray-100 p-1.5 z-50"
    >
      {children}
    </div>
  )
}

function Row({ onClick, active, children }: { onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onMouseDown={keepFocus}
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-left text-[13px] text-gray-700 cursor-pointer ${
        active ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'
      }`}
    >
      {children}
    </button>
  )
}

const Divider = () => <div className="h-px bg-gray-100 my-1" />

/** The left sidebar while a note's text is being edited (Text style, Insert, B, I, lists, link, comment, more) */
export function NoteTextSidebar({
  active,
  element,
  footer,
}: {
  active: ActiveNoteEditor
  element: NoteElement
  footer?: React.ReactNode
}) {
  const { editor } = active
  const updateElement = useCanvasStore((s) => s.updateElement)
  const startCommentDraft = useCanvasStore((s) => s.startCommentDraft)
  const [menu, setMenu] = useState<null | 'style' | 'insert' | 'more'>(null)
  const rootRef = useRef<HTMLElement>(null)
  const [, rerender] = useState(0)

  // Reflect bold/italic/list state as the cursor moves
  useEffect(() => {
    const update = () => rerender((n) => n + 1)
    editor.on('transaction', update)
    editor.on('selectionUpdate', update)
    return () => {
      editor.off('transaction', update)
      editor.off('selectionUpdate', update)
    }
  }, [editor])

  useEffect(() => {
    if (!menu) return
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setMenu(null)
    }
    window.addEventListener('mousedown', onDown)
    return () => window.removeEventListener('mousedown', onDown)
  }, [menu])

  const chain = () => editor.chain().focus()
  const run = (fn: () => void) => {
    fn()
    setMenu(null)
  }
  const setContent = (patch: Partial<NoteElement['content']>) =>
    updateElement(element.id, { content: { ...element.content, ...patch } } as Partial<NoteElement>)

  const hasSelection = !editor.state.selection.empty
  const onLink = editor.isActive('link')
  const setLink = () => {
    const prev = (editor.getAttributes('link').href as string | undefined) ?? ''
    const url = window.prompt('Link address', prev || 'https://')
    if (url === null) return
    const href = url.trim()
    if (!href || href === 'https://') chain().extendMarkRange('link').unsetLink().run()
    else chain().extendMarkRange('link').setLink({ href: /^[a-z]+:/i.test(href) ? href : `https://${href}` }).run()
  }

  const size = element.content.fontSize || 'medium'
  const centered = element.content.textAlign === 'center'

  return (
    <aside
      ref={rootRef}
      className="ui-chrome ui-chrome-fill w-[72px] bg-[#f4f5f7] border-r border-[#e2e5e9] flex flex-col items-center py-2 z-30 select-none relative shrink-0"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      aria-label="Text tools"
    >
      <button
        type="button"
        onClick={active.stop}
        title="Done editing"
        aria-label="Done editing"
        className="w-10 h-10 flex items-center justify-center rounded-lg text-[#5a6474] hover:text-[#181f2c] hover:bg-black/5 cursor-pointer mb-1 shrink-0"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>

      <div className="flex flex-col items-center gap-3 w-full">
        <div className="relative">
          <Tool label="Text style" caption="Text style" boxed active={menu === 'style'} onClick={() => setMenu(menu === 'style' ? null : 'style')}>
            <span className="relative">
              <span className="font-serif font-bold text-[19px] leading-none">T</span>
              <span
                className="absolute -right-2 -bottom-0.5 w-2.5 h-2.5 rounded-full border border-white"
                style={{ background: 'conic-gradient(#ef4444,#eab308,#22c55e,#06b6d4,#3b82f6,#a855f7,#ef4444)' }}
              />
            </span>
          </Tool>
          {menu === 'style' && (
            <Menu>
              <Row active={editor.isActive('heading', { level: 1 })} onClick={() => run(() => chain().setHeading({ level: 1 }).run())}>
                <span className="text-[17px] font-bold">Heading 1</span>
              </Row>
              <Row active={editor.isActive('heading', { level: 2 })} onClick={() => run(() => chain().setHeading({ level: 2 }).run())}>
                <span className="text-[15px] font-bold">Heading 2</span>
              </Row>
              <Row active={editor.isActive('paragraph')} onClick={() => run(() => chain().setParagraph().run())}>
                Normal text
              </Row>
              <Divider />
              <div className="px-2.5 pt-1 pb-1 text-[11px] text-gray-400">Size</div>
              <div className="flex gap-1 px-1.5 pb-1">
                {(['small', 'medium', 'large'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => setContent({ fontSize: s })}
                    className={`flex-1 py-1 rounded-md text-[12px] capitalize cursor-pointer ${
                      size === s ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Menu>
          )}
        </div>

        <div className="relative">
          <Tool label="Insert" caption="Insert" boxed active={menu === 'insert'} onClick={() => setMenu(menu === 'insert' ? null : 'insert')}>
            <ListPlus className="w-5 h-5" />
          </Tool>
          {menu === 'insert' && (
            <Menu>
              <Row onClick={() => run(() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}>
                <TableIcon className="w-4 h-4" /> Table
              </Row>
              <Row active={editor.isActive('blockquote')} onClick={() => run(() => chain().toggleBlockquote().run())}>
                <TextQuote className="w-4 h-4" /> Quote
              </Row>
              <Row active={editor.isActive('codeBlock')} onClick={() => run(() => chain().toggleCodeBlock().run())}>
                <Code2 className="w-4 h-4" /> Code block
              </Row>
              <Row onClick={() => run(() => chain().setHorizontalRule().run())}>
                <Minus className="w-4 h-4" /> Divider
              </Row>
            </Menu>
          )}
        </div>

        <Tool label="Bold (Ctrl+B)" active={editor.isActive('bold')} onClick={() => chain().toggleBold().run()}>
          <Bold className="w-5 h-5" strokeWidth={2.8} />
        </Tool>
        <Tool label="Italic (Ctrl+I)" active={editor.isActive('italic')} onClick={() => chain().toggleItalic().run()}>
          <Italic className="w-5 h-5" />
        </Tool>
        <Tool label="Bulleted list" active={editor.isActive('bulletList')} onClick={() => chain().toggleBulletList().run()}>
          <List className="w-5 h-5" />
        </Tool>
        <Tool label="Numbered list" active={editor.isActive('orderedList')} onClick={() => chain().toggleOrderedList().run()}>
          <ListOrdered className="w-5 h-5" />
        </Tool>
        <Tool
          label={hasSelection || onLink ? 'Link' : 'Link (select some text first)'}
          active={onLink}
          disabled={!hasSelection && !onLink}
          onClick={setLink}
        >
          <Link2 className="w-5 h-5" />
        </Tool>
        <Tool
          label="Comment"
          onClick={() => {
            active.stop()
            startCommentDraft(element.x + element.width + 16, element.y + 16, element.id)
          }}
        >
          <MessageSquarePlus className="w-5 h-5" />
        </Tool>

        <div className="relative">
          <Tool label="More" active={menu === 'more'} onClick={() => setMenu(menu === 'more' ? null : 'more')}>
            <span className="w-8 h-5 rounded-md bg-[#e2e5e9] flex items-center justify-center">
              <MoreHorizontal className="w-4 h-4" />
            </span>
          </Tool>
          {menu === 'more' && (
            <Menu>
              <Row active={editor.isActive('underline')} onClick={() => run(() => chain().toggleUnderline().run())}>
                <UnderlineIcon className="w-4 h-4" /> Underline
              </Row>
              <Row active={editor.isActive('strike')} onClick={() => run(() => chain().toggleStrike().run())}>
                <Strikethrough className="w-4 h-4" /> Strikethrough
              </Row>
              <Row onClick={() => run(() => setContent({ textAlign: centered ? 'left' : 'center' }))}>
                {centered ? <AlignLeft className="w-4 h-4" /> : <AlignCenter className="w-4 h-4" />}
                {centered ? 'Align left' : 'Align center'}
              </Row>
              <Divider />
              <Row onClick={() => run(() => chain().unsetAllMarks().clearNodes().run())}>
                <RemoveFormatting className="w-4 h-4" /> Clear formatting
              </Row>
            </Menu>
          )}
        </div>
      </div>

      {footer && <div className="mt-auto pt-3 w-full flex justify-center">{footer}</div>}
    </aside>
  )
}
