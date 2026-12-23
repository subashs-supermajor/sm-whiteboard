'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUp,
  Check,
  Copy,
  LayoutGrid,
  Loader2,
  MessageSquare,
  Plus,
  Replace,
  RotateCcw,
  Sparkles,
  Square,
  StickyNote,
  X,
} from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import { useAiStore, QUICK_ACTION_PROMPTS, type AiQuickAction, type AiTurn } from '@/lib/ai/aiStore'
import { AI_PROVIDERS, getProvider, type AiProviderId } from '@/lib/ai/models'
import { AI_ERROR_MARKER } from '@/lib/ai/protocol'
import { describeBoard, describeCards } from '@/lib/ai/boardContext'
import { estimateNoteHeight, markdownToHtml } from '@/lib/ai/markdown'

let statusCache: Promise<AiProviderId[] | null> | null = null
function loadStatus(): Promise<AiProviderId[] | null> {
  if (!statusCache) {
    statusCache = fetch('/api/ai/status', { cache: 'no-store' })
      .then(async (res) => (res.ok ? (((await res.json()) as { providers: AiProviderId[] }).providers ?? []) : null))
      .catch(() => null)
      .then((p) => {
        if (!p) statusCache = null
        return p
      })
  }
  return statusCache
}

interface CardsReply {
  title: string
  cards: string[]
}

function parseCards(text: string): CardsReply | null {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    const data = JSON.parse(text.slice(start, end + 1)) as { title?: unknown; cards?: unknown }
    const cards = Array.isArray(data.cards)
      ? data.cards.filter((c): c is string => typeof c === 'string' && c.trim().length > 0).slice(0, 40)
      : []
    if (cards.length === 0) return null
    return { title: typeof data.title === 'string' && data.title.trim() ? data.title.trim().slice(0, 80) : 'AI ideas', cards }
  } catch {
    return null
  }
}

/** A card's text as note HTML: the first line bold when more follows */
function cardHtml(text: string): string {
  const lines = text.replace(/\\n/g, '\n').trim().split('\n')
  if (lines.length > 1 && !/^\s*([-*#]|\d+[.)])/.test(lines[0]) && !lines[0].includes('**')) {
    lines[0] = `**${lines[0].trim()}**`
  }
  return markdownToHtml(lines.join('\n'))
}

const newId = () => Math.random().toString(36).slice(2)

/**
 * A free spot near the middle of the visible board (board coordinates):
 * moves right past any card it would cover.
 */
function freeSpot(width: number, height: number): { x: number; y: number } {
  const { panX, panY, zoom, elements, activeBoardId } = useCanvasStore.getState()
  const rect = document.querySelector('main')?.getBoundingClientRect()
  const w = rect?.width ?? window.innerWidth
  const h = rect?.height ?? window.innerHeight
  let x = (w / 2 - panX) / zoom - width / 2
  const y = (h / 4 - panY) / zoom
  const cards = Object.values(elements).filter(
    (e) => e.boardId === activeBoardId && e.parentId === null && e.type !== 'line'
  )
  for (let i = 0; i < 60; i++) {
    const hit = cards.find((c) => x < c.x + c.width + 20 && x + width + 20 > c.x && y < c.y + c.height + 20 && y + height + 20 > c.y)
    if (!hit) break
    x = hit.x + hit.width + 40
  }
  return { x, y }
}

/** Scrolls the board so a newly added area is in view, if it is not */
function revealArea(x: number, y: number, width: number) {
  const { panX, panY, zoom, setViewport } = useCanvasStore.getState()
  const rect = document.querySelector('main')?.getBoundingClientRect()
  const w = rect?.width ?? window.innerWidth
  const left = x * zoom + panX
  const right = (x + width) * zoom + panX
  const top = y * zoom + panY
  if (left >= 0 && right <= w && top >= 0) return
  setViewport(w / 2 - (x + width / 2) * zoom, Math.min(panY, 80 - y * zoom), zoom)
}

export function AIPanel() {
  const open = useAiStore((s) => s.open)
  const setOpen = useAiStore((s) => s.setOpen)
  const provider = useAiStore((s) => s.provider)
  const model = useAiStore((s) => s.model)
  const setModel = useAiStore((s) => s.setModel)
  const attachedIds = useAiStore((s) => s.attachedIds)
  const setAttached = useAiStore((s) => s.setAttached)
  const turns = useAiStore((s) => s.turns)
  const setTurns = useAiStore((s) => s.setTurns)
  const queued = useAiStore((s) => s.queued)
  const takeQueued = useAiStore((s) => s.takeQueued)

  const elements = useCanvasStore((s) => s.elements)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const canEdit = useCanvasStore((s) => s.canCurrentUserEdit())
  const addNotesAt = useCanvasStore((s) => s.addNotesAt)
  const updateElement = useCanvasStore((s) => s.updateElement)

  const [available, setAvailable] = useState<AiProviderId[] | null | undefined>(undefined)
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'chat' | 'cards'>('chat')
  const [useBoard, setUseBoard] = useState(true)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<Record<string, string>>({})
  const abortRef = useRef<AbortController | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    useAiStore.setState({ enabled: true })
    // Open or closed is kept (a reload brings the panel back); it only shows where the panel is mounted
    return () => useAiStore.setState({ enabled: false })
  }, [])

  // Which providers have a key; switch to one that does
  useEffect(() => {
    if (!open || available !== undefined) return
    void loadStatus().then((p) => {
      setAvailable(p)
      if (p && p.length > 0 && !p.includes(useAiStore.getState().provider)) {
        setModel(p[0], getProvider(p[0])!.defaultModel)
      }
    })
  }, [open, available, setModel])

  // Attached cards that are gone (deleted, another board) are dropped
  const attached = useMemo(
    () => attachedIds.filter((id) => elements[id] && elements[id].boardId === activeBoardId),
    [attachedIds, elements, activeBoardId]
  )
  const singleNote = attached.length === 1 && elements[attached[0]]?.type === 'note' ? attached[0] : null

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [turns])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50)
  }, [open])

  const context = useCallback(() => {
    const { elements: els, boards, activeBoardId: boardId } = useCanvasStore.getState()
    const ids = useAiStore.getState().attachedIds.filter((id) => els[id]?.boardId === boardId)
    if (ids.length > 0) return `Cards the user chose:\n${describeCards(ids, els, boards)}`
    return useBoard ? describeBoard(boardId, els, boards) : ''
  }, [useBoard])

  const send = useCallback(
    async (prompt: string, sendMode: 'chat' | 'cards') => {
      const text = prompt.trim()
      if (!text || busy) return
      const { provider: p, model: m } = useAiStore.getState()
      const userTurn: AiTurn = { id: newId(), role: 'user', content: text, mode: sendMode }
      const replyId = newId()
      const history = [...useAiStore.getState().turns.filter((t) => !t.error && t.content.trim()), userTurn]
      setTurns((t) => [...t, userTurn, { id: replyId, role: 'assistant', content: '', pending: true, mode: sendMode }])
      setInput('')
      setBusy(true)
      const controller = new AbortController()
      abortRef.current = controller
      const patch = (fn: (t: AiTurn) => AiTurn) => setTurns((all) => all.map((t) => (t.id === replyId ? fn(t) : t)))
      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            provider: p,
            model: m,
            mode: sendMode,
            context: context(),
            messages: history.slice(-20).map((t) => ({ role: t.role, content: t.content })),
          }),
        })
        if (!res.ok || !res.body) {
          const err = (await res.json().catch(() => null)) as { error?: string } | null
          patch((t) => ({ ...t, pending: false, error: err?.error || `The AI request failed (${res.status}).` }))
          return
        }
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let full = ''
        for (;;) {
          const { done: finished, value } = await reader.read()
          if (finished) break
          full += decoder.decode(value, { stream: true })
          const marker = full.indexOf(AI_ERROR_MARKER)
          const shown = marker >= 0 ? full.slice(0, marker) : full
          patch((t) => ({ ...t, content: shown }))
        }
        full += decoder.decode()
        const marker = full.indexOf(AI_ERROR_MARKER)
        patch((t) => ({
          ...t,
          pending: false,
          content: marker >= 0 ? full.slice(0, marker).trimEnd() : full,
          error: marker >= 0 ? full.slice(marker + AI_ERROR_MARKER.length) : t.content || full ? undefined : 'The AI sent an empty reply.',
        }))
      } catch (err) {
        const stopped = err instanceof DOMException && err.name === 'AbortError'
        patch((t) => ({ ...t, pending: false, error: stopped ? (t.content ? undefined : 'Stopped.') : 'Could not reach the server.' }))
      } finally {
        setBusy(false)
        abortRef.current = null
      }
    },
    [busy, context, setTurns]
  )

  // A question sent from a card's right-click menu
  useEffect(() => {
    if (!open || !queued || busy || available === undefined) return
    const q = takeQueued()
    if (q) {
      setMode(q.mode)
      void send(q.prompt, q.mode)
    }
  }, [open, queued, busy, available, takeQueued, send])

  const flash = (id: string, label: string) => {
    setDone((d) => ({ ...d, [id]: label }))
    setTimeout(() => setDone((d) => {
      const next = { ...d }
      delete next[id]
      return next
    }), 1800)
  }

  const addReplyAsNote = (turn: AiTurn) => {
    const html = markdownToHtml(turn.content)
    const height = estimateNoteHeight(html)
    const { x, y } = freeSpot(240, height)
    addNotesAt([{ html, height }], x, y)
    revealArea(x, y, 240)
    flash(turn.id, 'Added to board')
  }

  const addCards = (turn: AiTurn, reply: CardsReply) => {
    const notes = reply.cards.map((c) => {
      const html = cardHtml(c)
      return { html, height: estimateNoteHeight(html) }
    })
    const { x, y } = freeSpot(260, Math.min(1200, 90 + notes.reduce((s, n) => s + n.height + 12, 0)))
    addNotesAt(notes, x, y, reply.title)
    revealArea(x, y, 260)
    flash(turn.id, `Added ${notes.length} cards`)
  }

  const replaceNote = (turn: AiTurn) => {
    if (!singleNote) return
    const el = useCanvasStore.getState().elements[singleNote]
    if (!el || el.type !== 'note') return
    const html = markdownToHtml(turn.content)
    updateElement(singleNote, {
      height: Math.max(el.height, estimateNoteHeight(html, el.width)),
      content: { ...el.content, text: html, json: undefined },
    })
    flash(turn.id, 'Card updated')
  }

  const copy = (turn: AiTurn) => {
    void navigator.clipboard?.writeText(turn.content).then(() => flash(turn.id, 'Copied'))
  }

  if (!open) return null

  const configured = available ?? []
  const current = getProvider(provider)
  const noKeys = available !== undefined && available !== null && available.length === 0

  return (
    <aside
      className="w-[380px] shrink-0 h-full border-l border-milanote-border bg-white flex flex-col z-[30]"
      onKeyDown={(e) => e.stopPropagation()}
      aria-label="AI assistant"
    >
      {/* Title */}
      <div className="flex items-center gap-2 px-4 h-12 border-b border-milanote-border shrink-0">
        <Sparkles className="w-4 h-4 text-purple-500" />
        <span className="text-[13px] font-semibold text-milanote-dark flex-1">AI assistant</span>
        {turns.length > 0 && (
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort()
              setTurns(() => [])
            }}
            title="New chat"
            className="flex items-center gap-1 px-2 h-7 rounded-md text-[11.5px] text-milanote-muted hover:bg-gray-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> New chat
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen(false)}
          title="Close"
          className="w-7 h-7 rounded-md flex items-center justify-center text-milanote-muted hover:bg-gray-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* AI and model */}
      <div className="px-4 py-2.5 border-b border-milanote-border shrink-0 flex gap-2">
        <select
          value={provider}
          onChange={(e) => {
            const p = e.target.value as AiProviderId
            setModel(p, getProvider(p)!.defaultModel)
          }}
          className="flex-1 min-w-0 h-8 rounded-md border border-milanote-border bg-white px-2 text-[12.5px] text-milanote-dark cursor-pointer"
          aria-label="AI"
        >
          {AI_PROVIDERS.map((p) => (
            <option key={p.id} value={p.id} disabled={available !== undefined && !configured.includes(p.id)}>
              {p.label}
              {available !== undefined && !configured.includes(p.id) ? ' (no key)' : ''}
            </option>
          ))}
        </select>
        <select
          value={model}
          onChange={(e) => setModel(provider, e.target.value)}
          className="flex-[1.4] min-w-0 h-8 rounded-md border border-milanote-border bg-white px-2 text-[12.5px] text-milanote-dark cursor-pointer"
          aria-label="Model"
        >
          {current?.models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label} · {m.hint}
            </option>
          ))}
        </select>
      </div>

      {/* Conversation */}
      <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
        {available === undefined && (
          <div className="flex items-center gap-2 text-[12px] text-milanote-muted">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking which AIs are set up…
          </div>
        )}
        {available === null && (
          <div className="text-[12px] text-red-600">Could not check the AI setup. Make sure you are signed in, then reopen this panel.</div>
        )}
        {noKeys && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900 leading-relaxed">
            <p className="font-semibold mb-1">No AI is set up yet</p>
            <p>
              Add at least one API key to <code className="bg-white/70 px-1 rounded">.env.local</code>, then restart the app:
            </p>
            <ul className="mt-1.5 space-y-0.5">
              <li><code>ANTHROPIC_API_KEY</code> for Claude</li>
              <li><code>OPENAI_API_KEY</code> for ChatGPT</li>
              <li><code>GEMINI_API_KEY</code> for Gemini</li>
            </ul>
          </div>
        )}

        {turns.length === 0 && !noKeys && available !== undefined && (
          <div className="text-[12.5px] text-milanote-muted leading-relaxed space-y-2 pt-1">
            <p>Ask about this board, get ideas, or have cards written for you.</p>
            <div className="flex flex-wrap gap-1.5">
              {[
                ['What is missing from this board?', 'chat'],
                ['Summarise this board', 'chat'],
                ['Ideas for next steps', 'cards'],
              ].map(([q, m]) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setMode(m as 'chat' | 'cards')
                    void send(q, m as 'chat' | 'cards')
                  }}
                  className="px-2.5 py-1 rounded-full border border-milanote-border text-[11.5px] text-milanote-dark hover:bg-gray-50 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn) =>
          turn.role === 'user' ? (
            <div key={turn.id} className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-milanote-blue text-white px-3 py-2 text-[12.5px] whitespace-pre-wrap break-words">
                {turn.mode === 'cards' && <span className="block text-[10px] uppercase tracking-wide opacity-75 mb-0.5">Create cards</span>}
                {turn.content}
              </div>
            </div>
          ) : (
            <AssistantTurn
              key={turn.id}
              turn={turn}
              canEdit={canEdit}
              canReplace={!!singleNote}
              doneLabel={done[turn.id]}
              onAddNote={() => addReplyAsNote(turn)}
              onAddCards={(reply) => addCards(turn, reply)}
              onReplace={() => replaceNote(turn)}
              onCopy={() => copy(turn)}
            />
          )
        )}
      </div>

      {/* What the AI sees, and quick actions */}
      <div className="px-4 pt-2 shrink-0 border-t border-milanote-border">
        {attached.length > 0 ? (
          <div className="flex items-center gap-1.5 text-[11.5px] text-milanote-dark">
            <StickyNote className="w-3.5 h-3.5 text-purple-500" />
            <span className="flex-1">
              About {attached.length} chosen card{attached.length === 1 ? '' : 's'}
            </span>
            <button type="button" onClick={() => setAttached([])} className="text-milanote-muted hover:text-milanote-dark cursor-pointer">
              Use whole board
            </button>
          </div>
        ) : (
          <label className="flex items-center gap-1.5 text-[11.5px] text-milanote-muted cursor-pointer select-none">
            <input type="checkbox" checked={useBoard} onChange={(e) => setUseBoard(e.target.checked)} className="accent-milanote-blue" />
            Let the AI read this board
          </label>
        )}
        {attached.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {(Object.keys(QUICK_ACTION_PROMPTS) as AiQuickAction[]).map((a) => (
              <button
                key={a}
                type="button"
                disabled={busy || noKeys}
                onClick={() => {
                  const m = a === 'ideas' ? 'cards' : 'chat'
                  setMode(m)
                  void send(QUICK_ACTION_PROMPTS[a].prompt, m)
                }}
                className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[11px] hover:bg-purple-100 disabled:opacity-50 cursor-pointer"
              >
                {QUICK_ACTION_PROMPTS[a].label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Message box */}
      <div className="p-3 shrink-0">
        <div className="rounded-xl border border-milanote-border focus-within:border-milanote-blue bg-white">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void send(input, mode)
              }
            }}
            rows={3}
            disabled={noKeys}
            placeholder={mode === 'cards' ? 'Describe the cards you want, e.g. "Moodboard ideas for a coffee brand"' : 'Ask anything…'}
            className="w-full resize-none bg-transparent px-3 pt-2.5 text-[12.5px] text-milanote-dark outline-none placeholder:text-gray-400"
          />
          <div className="flex items-center gap-1 px-2 pb-2">
            <div className="flex rounded-md bg-gray-100 p-0.5">
              {([
                ['chat', 'Chat', MessageSquare],
                ['cards', 'Create cards', LayoutGrid],
              ] as const).map(([m, label, Icon]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`flex items-center gap-1 px-2 h-6 rounded text-[11px] cursor-pointer ${
                    mode === m ? 'bg-white shadow-xs text-milanote-dark font-semibold' : 'text-milanote-muted'
                  }`}
                >
                  <Icon className="w-3 h-3" /> {label}
                </button>
              ))}
            </div>
            <span className="flex-1" />
            {busy ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                title="Stop"
                className="w-7 h-7 rounded-full bg-milanote-dark text-white flex items-center justify-center cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void send(input, mode)}
                disabled={!input.trim() || noKeys}
                title="Send (Enter)"
                className="w-7 h-7 rounded-full bg-milanote-blue text-white flex items-center justify-center cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
        <p className="mt-1.5 text-[10.5px] text-gray-400 text-center">
          {current?.label} can make mistakes. Check important facts.
        </p>
      </div>
    </aside>
  )
}

function AssistantTurn({
  turn,
  canEdit,
  canReplace,
  doneLabel,
  onAddNote,
  onAddCards,
  onReplace,
  onCopy,
}: {
  turn: AiTurn
  canEdit: boolean
  canReplace: boolean
  doneLabel?: string
  onAddNote: () => void
  onAddCards: (reply: CardsReply) => void
  onReplace: () => void
  onCopy: () => void
}) {
  const cards = turn.mode === 'cards' && !turn.pending ? parseCards(turn.content) : null
  const html = useMemo(() => (turn.mode === 'cards' ? '' : markdownToHtml(turn.content)), [turn.content, turn.mode])

  return (
    <div className="text-[12.5px] text-milanote-dark">
      {turn.pending && !turn.content && (
        <div className="flex items-center gap-2 text-milanote-muted">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Thinking…
        </div>
      )}

      {turn.mode === 'cards' ? (
        cards ? (
          <div className="rounded-lg border border-milanote-border bg-gray-50 p-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-milanote-muted mb-1.5">{cards.title}</div>
            <ul className="space-y-1">
              {cards.cards.map((c, i) => (
                <li key={i} className="rounded-md bg-[#fffde6] border border-amber-100 px-2 py-1.5 text-[12px] whitespace-pre-wrap">
                  {c.replace(/\\n/g, '\n')}
                </li>
              ))}
            </ul>
          </div>
        ) : turn.content && turn.pending ? (
          <div className="flex items-center gap-2 text-milanote-muted">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Writing cards…
          </div>
        ) : turn.content ? (
          <div className="ai-reply whitespace-pre-wrap">{turn.content}</div>
        ) : null
      ) : (
        turn.content && <div className="ai-reply" dangerouslySetInnerHTML={{ __html: html }} />
      )}

      {turn.error && <div className="mt-1.5 rounded-md bg-red-50 text-red-700 px-2.5 py-1.5 text-[12px]">{turn.error}</div>}

      {!turn.pending && turn.content && (
        <div className="flex flex-wrap items-center gap-1 mt-1.5">
          {doneLabel ? (
            <span className="flex items-center gap-1 text-[11px] text-emerald-600">
              <Check className="w-3.5 h-3.5" /> {doneLabel}
            </span>
          ) : (
            <>
              {canEdit && cards && (
                <ActionButton onClick={() => onAddCards(cards)} icon={<Plus className="w-3.5 h-3.5" />}>
                  Add {cards.cards.length} cards to board
                </ActionButton>
              )}
              {canEdit && !cards && (
                <ActionButton onClick={onAddNote} icon={<Plus className="w-3.5 h-3.5" />}>
                  Add as note
                </ActionButton>
              )}
              {canEdit && canReplace && !cards && (
                <ActionButton onClick={onReplace} icon={<Replace className="w-3.5 h-3.5" />}>
                  Replace card text
                </ActionButton>
              )}
              <ActionButton onClick={onCopy} icon={<Copy className="w-3.5 h-3.5" />}>
                Copy
              </ActionButton>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function ActionButton({ onClick, icon, children }: { onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1 px-2 h-6 rounded-md border border-milanote-border text-[11px] text-milanote-dark hover:bg-gray-50 cursor-pointer"
    >
      {icon}
      {children}
    </button>
  )
}
