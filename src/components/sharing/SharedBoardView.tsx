'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, Eye, Lock, MessageSquare, Pencil, X } from 'lucide-react'
import Image from 'next/image'
import { useCanvasStore } from '@/store/canvasStore'
import { Canvas } from '@/components/canvas/Canvas'
import { Toolbar } from '@/components/sidebar/Toolbar'
import { suspendLocalSaving } from '@/lib/persistence'
import { setSharedEditingUploads } from '@/lib/cloud/imageAssets'
import { createClient } from '@/lib/supabase/client'
import { usePreferences } from '@/lib/preferences'
import { CommentAvatar } from '@/components/comments/CommentAvatar'
import type { Board } from '@/types/board'
import type { CanvasElement } from '@/types/elements'
import { createLivePull } from '@/lib/cloud/livePull'
import { syncService } from '@/lib/cloud/syncService'
import { endCloudSession } from '@/lib/cloud/cloudSession'
import { VisitorHeaderActions, VisitorWorkspaceCrumb, rememberRecentShared } from './VisitorWorkspaceBar'

interface SharedBoardResponse {
  role: 'viewer' | 'editor'
  title: string
  ownerName: string
  board: { rootBoardId: string; boards: Board[]; elements: CanvasElement[] }
  viewer: { id: string; email?: string; name: string } | null
  options: { allowComments: boolean; showDownloadLinks: boolean; welcomeMessage: string }
}

type Phase =
  | { kind: 'loading' }
  | { kind: 'password'; title: string; wrong: boolean }
  | { kind: 'signin'; title: string; ownerName: string }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: SharedBoardResponse }

interface SharedComment {
  id: string
  board_id: string
  author_id: string
  author_name: string
  author_avatar: string | null
  body: string
  created_at: string
}

/** Someone else's board opened from a share link: read-only (v) or editable (e) */
export function SharedBoardView({ kind, token }: { kind: 'v' | 'e'; token: string }) {
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' })
  const [password, setPassword] = useState('')
  const [showWelcome, setShowWelcome] = useState(false)
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved')
  const [saveError, setSaveError] = useState('')
  const [commentsOpen, setCommentsOpen] = useState(false)
  const embed = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1'
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const boards = useCanvasStore((s) => s.boards)
  const current = boards[activeBoardId]

  // This page must never overwrite the visitor's own saved boards
  useEffect(() => {
    // Opened from inside the visitor's own workspace: save what they had and
    // stop that sync, or loading this board would look like deleting theirs
    if (syncService.isActive()) void endCloudSession()
    suspendLocalSaving(true)
    setSharedEditingUploads(kind === 'e')
    return () => {
      suspendLocalSaving(false)
      setSharedEditingUploads(false)
    }
  }, [kind])

  const open = useCallback(
    async (pw?: string) => {
      setPhase({ kind: 'loading' })
      try {
        const res = await fetch(`/api/share/links/${token}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            password: pw,
            embed,
            countView: !pw && usePreferences.getState().prefs.saveViewingHistory,
            visitorName: useCanvasStore.getState().currentUser?.name || undefined,
          }),
        })
        const data = await res.json().catch(() => ({}))
        if (res.status === 401 && data.passwordRequired) {
          // A saved password that no longer works is forgotten; it only counts as wrong when typed
          const fromSaved = !!pw && pw === savedSharePassword(token)
          if (fromSaved) forgetSharePassword(token)
          setPhase({ kind: 'password', title: data.title, wrong: !!data.wrongPassword && !fromSaved })
          return
        }
        if (res.status === 401 && data.signInRequired) {
          setPhase({ kind: 'signin', title: data.title, ownerName: data.ownerName })
          return
        }
        if (!res.ok) {
          setPhase({ kind: 'error', message: data.error || 'This board could not be opened.' })
          return
        }
        if ((kind === 'v') !== (data.role === 'viewer')) {
          setPhase({ kind: 'error', message: 'This link is no longer active. Ask the owner for a new one.' })
          return
        }
        // A reload in this browser tab does not ask for the password again
        if (pw) rememberSharePassword(token, pw)
        const loaded = data as SharedBoardResponse
        if (loaded.viewer && !embed) {
          rememberRecentShared(loaded.viewer.id, {
            url: window.location.pathname,
            boardId: loaded.board.rootBoardId,
            title: loaded.title,
            ownerName: loaded.ownerName,
            role: loaded.role,
            openedAt: Date.now(),
          })
        }
        loadIntoStore(loaded)
        setShowWelcome(!!data.options?.welcomeMessage)
        setPhase({ kind: 'ready', data })
      } catch {
        setPhase({ kind: 'error', message: 'Could not reach the server. Check your connection and try again.' })
      }
    },
    [token, kind, embed]
  )

  // Arriving from an invitation email: Supabase puts the sign-in in the address
  useEffect(() => {
    void (async () => {
      const hash = new URLSearchParams(window.location.hash.slice(1))
      const access_token = hash.get('access_token')
      const refresh_token = hash.get('refresh_token')
      if (access_token && refresh_token) {
        const supabase = createClient()
        await supabase?.auth.setSession({ access_token, refresh_token }).catch(() => null)
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
      }
      await open(savedSharePassword(token) ?? undefined)
    })()
  }, [open])

  // Editors save their changes back to the owner's board, and everyone with
  // the link sees the owner's (and other editors') changes within seconds
  const ready = phase.kind === 'ready'
  const editing = ready && phase.data.role === 'editor'
  const rootId = ready ? phase.data.board.rootBoardId : null
  const passwordRef = useRef('')
  passwordRef.current = password
  useEffect(() => {
    if (!ready || !rootId) return
    let timer: ReturnType<typeof setTimeout> | null = null
    let inFlight = false
    let again = false
    let applyingRemote = false
    let saves = 0

    // Only what this page changed since it last read or saved the board
    const pendingChanges = () => {
      const { boards: b, elements: e } = useCanvasStore.getState()
      const upserts = Object.values(e).filter((el) => shareBaseline.elements.get(el.id) !== el)
      const deletes = [...shareBaseline.elements.keys()].filter((id) => !e[id])
      const boardsChanged = Object.values(b).filter((x) => shareBaseline.boards.get(x.id) !== x)
      return { b, upserts, deletes, boardsChanged }
    }

    const save = async () => {
      if (inFlight) {
        again = true
        return
      }
      const { b, upserts, deletes, boardsChanged } = pendingChanges()
      if (upserts.length === 0 && deletes.length === 0 && boardsChanged.length === 0) {
        setSaveState('saved')
        return
      }
      inFlight = true
      setSaveState('saving')
      try {
        const res = await fetch(`/api/share/links/${token}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            boards: Object.values(b).map((x) => ({ id: x.id, title: x.title, parentId: x.parentId })),
            upserts,
            deletes,
          }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'Saving failed')
        // Saved: these versions are now what the cloud holds
        for (const el of upserts) shareBaseline.elements.set(el.id, el)
        for (const id of deletes) shareBaseline.elements.delete(id)
        for (const x of boardsChanged) shareBaseline.boards.set(x.id, x)
        saves++
        setSaveState('saved')
        setSaveError('')
      } catch (err) {
        setSaveState('error')
        setSaveError(err instanceof Error ? err.message : 'Saving failed')
      } finally {
        inFlight = false
        if (again) {
          again = false
          void save()
        }
      }
    }

    // Bring in changes others saved (only the cards that changed). Cards
    // changed here and not saved yet are left as they are.
    const pw = () => (passwordRef.current ? `&password=${encodeURIComponent(passwordRef.current)}` : '')
    const live = createLivePull({
      source: {
        async versions(boardId) {
          const res = await fetch(`/api/share/links/${token}?versions=${encodeURIComponent(boardId)}${pw()}`, { cache: 'no-store' })
          if (!res.ok) return null
          const data = (await res.json()) as { boards: SharedBoardResponse['board']['boards']; versions: Record<string, number> }
          return { boards: toStoreMaps({ rootBoardId: rootId, boards: data.boards, elements: [] }).boards, versions: data.versions }
        },
        async rows(ids) {
          const res = await fetch(`/api/share/links/${token}?ids=${ids.join(',')}${pw()}`, { cache: 'no-store' })
          if (!res.ok) return null
          return ((await res.json()) as { elements: CanvasElement[] }).elements
        },
      },
      getLocal: () => useCanvasStore.getState(),
      getBaseline: () => shareBaseline,
      canApply: () => !inFlight && !timer,
      saveCount: () => saves,
      apply: (merged) => {
        applyingRemote = true
        useCanvasStore.getState().applyRemoteChanges(merged, rootId)
        applyingRemote = false
      },
    })
    live.start()

    const unsub = editing
      ? useCanvasStore.subscribe((state, prev) => {
          if (applyingRemote) return
          if (state.elements === prev.elements && state.boards === prev.boards) return
          if (timer) clearTimeout(timer)
          setSaveState('saving')
          timer = setTimeout(() => {
            timer = null
            void save()
          }, 1200)
        })
      : () => {}
    const beforeUnload = (ev: BeforeUnloadEvent) => {
      if (timer || inFlight) {
        ev.preventDefault()
        ev.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => {
      live.stop()
      unsub()
      if (timer) clearTimeout(timer)
      window.removeEventListener('beforeunload', beforeUnload)
    }
  }, [ready, editing, rootId, token])

  // Handle navigating into child boards / moodboards with URL persistence
  const handleOpenBoard = useCallback(
    (childBoardId: string) => {
      useCanvasStore.getState().setActiveBoard(childBoardId)
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href)
        if (phase.kind === 'ready' && childBoardId === phase.data.board.rootBoardId) {
          url.searchParams.delete('board')
          url.searchParams.delete('b')
        } else {
          url.searchParams.set('board', childBoardId)
        }
        window.history.pushState({ boardId: childBoardId }, '', url.toString())
      }
    },
    [phase]
  )

  const handleBackBoard = useCallback(() => {
    if (phase.kind !== 'ready') return
    const targetBoardId = current?.parentId || phase.data.board.rootBoardId
    useCanvasStore.getState().setActiveBoard(targetBoardId)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      if (targetBoardId === phase.data.board.rootBoardId) {
        url.searchParams.delete('board')
        url.searchParams.delete('b')
      } else {
        url.searchParams.set('board', targetBoardId)
      }
      window.history.pushState({ boardId: targetBoardId }, '', url.toString())
    }
  }, [phase, current?.parentId])

  // Support browser Back/Forward between boards
  useEffect(() => {
    if (phase.kind !== 'ready') return
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search)
      const qBoard = params.get('board') || params.get('b')
      const target = qBoard && boards[qBoard] ? qBoard : phase.data.board.rootBoardId
      useCanvasStore.getState().setActiveBoard(target)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [phase, boards])

  if (phase.kind === 'loading') return <SharedLoadingScreen />

  if (phase.kind === 'error') {
    return (
      <Centered>
        <p className="text-[14px] text-milanote-dark font-semibold mb-1">This board can&apos;t be opened</p>
        <p className="text-[13px] text-milanote-muted max-w-sm">{phase.message}</p>
        <a href="/" className="mt-4 inline-block text-[13px] text-milanote-blue hover:underline">Go to your boards</a>
      </Centered>
    )
  }

  if (phase.kind === 'password') {
    return (
      <Centered>
        <Lock className="w-6 h-6 text-milanote-muted mx-auto mb-2" />
        <p className="text-[15px] font-semibold text-milanote-dark">{phase.title}</p>
        <p className="text-[13px] text-milanote-muted mb-3">This board is protected with a password.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (password) void open(password)
          }}
          className="flex gap-2 justify-center"
        >
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            aria-label="Board password"
            className="w-56 px-3 py-2 text-[13px] rounded-md border border-milanote-border outline-none focus:border-milanote-blue"
          />
          <button type="submit" className="px-4 rounded-md bg-[#f4511e] text-white text-[13px] font-semibold cursor-pointer">
            Open
          </button>
        </form>
        {phase.wrong && <p role="alert" className="mt-2 text-[12px] text-red-600">That password is not right.</p>}
      </Centered>
    )
  }

  if (phase.kind === 'signin') {
    const next = encodeURIComponent(window.location.pathname + window.location.search)
    return (
      <Centered>
        <Pencil className="w-6 h-6 text-milanote-muted mx-auto mb-2" />
        <p className="text-[15px] font-semibold text-milanote-dark">{phase.ownerName} invited you to edit “{phase.title}”</p>
        <p className="text-[13px] text-milanote-muted mb-4">Sign in or create a free account to start editing.</p>
        <div className="flex gap-2 justify-center">
          <a href={`/login?next=${next}`} className="px-4 py-2 rounded-md bg-[#f4511e] text-white text-[13px] font-semibold">
            Sign in
          </a>
          <a href={`/register?next=${next}`} className="px-4 py-2 rounded-md border border-milanote-border text-[13px] font-semibold text-milanote-dark bg-white">
            Create account
          </a>
        </div>
      </Centered>
    )
  }

  const { data } = phase
  const atRoot = activeBoardId === data.board.rootBoardId

  return (
    <div className={`flex flex-col w-screen h-screen overflow-hidden bg-milanote-canvas ${data.options.showDownloadLinks ? '' : 'share-hide-downloads'}`}>
      {!embed && (
        <header className="ui-chrome h-[52px] w-full shrink-0 bg-white border-b border-milanote-headerBorder px-4 flex items-center gap-3 z-40">
          {/* Brand lockup: logo + name */}
          <a href={data.viewer ? '/workspaces' : '/'} className="flex items-center gap-2 shrink-0 mr-1">
            <Image src="/fav-icon.png" alt="SM Whiteboard" width={28} height={28} className="rounded-md object-contain" />
            <span className="text-[13.5px] font-bold text-milanote-dark tracking-tight block">SM Whiteboard</span>
          </a>
          {/* Divider */}
          <div className="w-px h-5 bg-gray-200 shrink-0" />
          {data.viewer && (
            <>
              <VisitorWorkspaceCrumb />
              <span className="hidden sm:inline text-gray-300" aria-hidden>
                /
              </span>
              <a href="/workspaces#shared" className="hidden md:inline text-[13px] text-milanote-muted hover:text-milanote-dark px-1">
                Shared with me
              </a>
              <span className="hidden md:inline text-gray-300" aria-hidden>
                /
              </span>
            </>
          )}
          {!atRoot && (
            <button
              type="button"
              onClick={handleBackBoard}
              className="p-1.5 rounded-md text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 cursor-pointer"
              aria-label="Back"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-milanote-dark truncate">{current?.title || data.title}</div>
            <div className="text-[11px] text-milanote-muted truncate">Shared by {data.ownerName}</div>
          </div>
          <span
            className={`ml-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              data.role === 'editor' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-milanote-muted'
            }`}
          >
            {data.role === 'editor' ? <Pencil className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            {data.role === 'editor' ? 'You can edit' : 'View only'}
          </span>
          {data.role === 'editor' && (
            <span
              role="status"
              title={saveState === 'error' ? saveError : undefined}
              className={`text-[11px] ${saveState === 'error' ? 'text-red-600' : 'text-milanote-muted'}`}
            >
              {saveState === 'saving' ? 'Saving…' : saveState === 'error' ? `Not saved: ${saveError}` : 'All changes saved'}
            </span>
          )}
          <div className="ml-auto flex items-center gap-2">
            {data.options.allowComments && (
              <button
                type="button"
                onClick={() => setCommentsOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[12.5px] text-milanote-dark hover:bg-gray-100 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                Comments
              </button>
            )}
            {data.viewer ? (
              <VisitorHeaderActions userId={data.viewer.id} name={data.viewer.name} />
            ) : (
              <a href="/" className="px-3 py-1.5 rounded-md bg-milanote-dark text-white text-[12.5px] font-semibold">
                Try it free
              </a>
            )}
          </div>
        </header>
      )}

      <div className="flex flex-1 min-h-0 relative w-full overflow-hidden">
        {data.role === 'editor' && <Toolbar trashCount={0} unsortedCount={0} />}
        <main className="flex-1 relative h-full overflow-hidden">
          <Canvas onOpenBoard={handleOpenBoard} />
        </main>
        {commentsOpen && data.options.allowComments && (
          <CommentsPanel
            token={token}
            password={password}
            boardId={activeBoardId}
            signedIn={!!data.viewer}
            viewerName={data.viewer?.name}
            onClose={() => setCommentsOpen(false)}
          />
        )}
      </div>

      {showWelcome && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/30 p-4" onMouseDown={(e) => e.target === e.currentTarget && setShowWelcome(false)}>
          <div role="dialog" aria-modal="true" aria-label="Welcome" className="w-full max-w-md bg-white rounded-xl shadow-2xl p-6">
            <p className="text-[12px] font-semibold text-milanote-muted mb-1">A message from {data.ownerName}</p>
            <p className="text-[14px] text-milanote-dark whitespace-pre-wrap leading-relaxed">{data.options.welcomeMessage}</p>
            <button
              type="button"
              autoFocus
              onClick={() => setShowWelcome(false)}
              className="mt-5 px-4 py-2 rounded-md bg-[#f4511e] text-white text-[13px] font-semibold cursor-pointer"
            >
              View board
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * What this page last read from or saved to the cloud. Saving sends only
 * cards that differ from it; refreshing brings in other people's changes to
 * cards that still match it (see lib/cloud/remoteMerge).
 */
let shareBaseline = { boards: new Map<string, Board>(), elements: new Map<string, CanvasElement>() }

function toStoreMaps(board: SharedBoardResponse['board']) {
  const boards: Record<string, Board> = {}
  for (const b of board.boards) {
    boards[b.id] = { id: b.id, title: b.title, slug: b.id, parentId: b.parentId, createdAt: b.createdAt, updatedAt: b.updatedAt }
  }
  const elements: Record<string, CanvasElement> = {}
  for (const e of board.elements) elements[e.id] = e
  return { boards, elements }
}

const passwordKey = (token: string) => `sm-share-pw:${token}`

function savedSharePassword(token: string): string | null {
  try {
    return sessionStorage.getItem(passwordKey(token))
  } catch {
    return null
  }
}

function rememberSharePassword(token: string, pw: string) {
  try {
    sessionStorage.setItem(passwordKey(token), pw)
  } catch {}
}

function forgetSharePassword(token: string) {
  try {
    sessionStorage.removeItem(passwordKey(token))
  } catch {}
}

function loadIntoStore(data: SharedBoardResponse) {
  // Never let the visitor's own workspace sync see this board
  if (syncService.isActive()) syncService.endSession()
  const { boards, elements } = toStoreMaps(data.board)
  // The visitor is who their cursor, comments and new cards are shown as
  if (data.viewer) {
    const me = useCanvasStore.getState().currentUser
    useCanvasStore.getState().setCurrentUser({
      ...me,
      id: data.viewer.id,
      name: data.viewer.name,
      avatarUrl: me.id === data.viewer.id ? me.avatarUrl : null,
    })
  }
  shareBaseline = { boards: new Map(Object.entries(boards)), elements: new Map(Object.entries(elements)) }

  // Check if a sub-board / moodboard was requested in URL query (persists on hard refresh)
  let targetBoardId = data.board.rootBoardId
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search)
    const qBoard = params.get('board') || params.get('b')
    if (qBoard && boards[qBoard]) {
      targetBoardId = qBoard
    }
  }

  useCanvasStore.setState({
    boards,
    elements,
    activeBoardId: targetBoardId,
    viewports: {},
    panX: 0,
    panY: 0,
    zoom: 1,
    selectedElementIds: [],
    past: [],
    future: [],
    comments: {},
    activeRole: data.role === 'editor' ? 'editor' : 'viewer',
    isTemplatePickerOpen: false,
  })
}

function SharedLoadingScreen() {
  const [progress, setProgress] = React.useState(8)
  const [dots, setDots] = React.useState('')
  React.useEffect(() => {
    const steps = [
      { target: 35, delay: 300 },
      { target: 60, delay: 700 },
      { target: 80, delay: 1400 },
      { target: 92, delay: 2200 },
    ]
    const timers: ReturnType<typeof setTimeout>[] = []
    steps.forEach(({ target, delay }) => {
      timers.push(setTimeout(() => setProgress(target), delay))
    })
    return () => timers.forEach(clearTimeout)
  }, [])
  React.useEffect(() => {
    let i = 0
    const id = setInterval(() => { i = (i + 1) % 4; setDots('.'.repeat(i)) }, 420)
    return () => clearInterval(id)
  }, [])

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center select-none overflow-hidden"
      style={{
        background: 'rgba(247, 247, 248, 0.72)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(244,81,30,0.07) 0%, transparent 70%)' }}
      />
      <div className="relative flex flex-col items-center gap-5 px-12 py-10 rounded-2xl bg-white/80 shadow-[0_8px_40px_rgba(0,0,0,0.10)] border border-white/60">
        <div className="relative">
          <div className="absolute inset-0 rounded-2xl bg-[#f4511e]/15 blur-xl scale-110" />
          <Image src="/fav-icon.png" alt="SM Whiteboard" width={72} height={72} className="relative rounded-2xl object-contain drop-shadow-md" priority />
        </div>
        <div className="text-center">
          <div className="text-[22px] font-bold text-[#181f2c] tracking-tight leading-tight">SM Whiteboard</div>
          <div className="text-[13px] text-gray-400 mt-0.5 font-medium min-w-[120px]">Opening board{dots}</div>
        </div>
        <div className="w-48 h-[3px] bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #f4511e, #ff8a65)' }}
          />
        </div>
      </div>
    </div>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-screen h-screen flex items-center justify-center bg-milanote-canvas p-6">
      <div className="bg-white rounded-xl shadow-card border border-milanote-border px-8 py-7 text-center max-w-lg">
        <div className="flex justify-center mb-4">
          <Image src="/fav-icon.png" alt="SM Whiteboard" width={36} height={36} className="rounded-lg object-contain" />
        </div>
        {children}
      </div>
    </div>
  )
}

function CommentsPanel({
  token,
  password,
  boardId,
  signedIn,
  viewerName,
  onClose,
}: {
  token: string
  password: string
  boardId: string
  signedIn: boolean
  viewerName?: string
  onClose: () => void
}) {
  const [comments, setComments] = useState<SharedComment[] | null>(null)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const pw = useRef(password)

  useEffect(() => {
    fetch(`/api/share/links/${token}/comments?password=${encodeURIComponent(pw.current)}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d.error || 'Comments could not be loaded.')
        setComments(d.comments)
      })
      .catch((e) => setError(e.message))
  }, [token])

  const post = async () => {
    const text = draft.trim()
    if (!text || busy) return

    const tempId = `optimistic-${Date.now()}`
    const myName = viewerName || useCanvasStore.getState().currentUser?.name || 'You'
    const optimisticComment: SharedComment = {
      id: tempId,
      board_id: boardId,
      author_id: useCanvasStore.getState().currentUser?.id || '',
      author_name: myName,
      author_avatar: useCanvasStore.getState().currentUser?.avatarUrl || null,
      body: text,
      created_at: new Date().toISOString(),
    }

    // Immediately show the comment in UI and clear draft without freezing or lag
    setComments((c) => [optimisticComment, ...(c ?? [])])
    setDraft('')
    setError('')
    setBusy(true)

    try {
      const r = await fetch(`/api/share/links/${token}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ boardId, body: text, password: pw.current }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Comment not posted.')
      setComments((c) => (c ?? []).map((x) => (x.id === tempId ? d.comment : x)))
    } catch (e) {
      // Revert optimistic comment on failure and restore draft
      setComments((c) => (c ?? []).filter((x) => x.id !== tempId))
      setDraft(text)
      setError(e instanceof Error ? e.message : 'Comment not posted.')
    } finally {
      setBusy(false)
    }
  }

  const here = (comments ?? []).filter((c) => c.board_id === boardId)
  return (
    <aside className="ui-chrome w-[300px] shrink-0 border-l border-milanote-border bg-white flex flex-col z-30">
      <div className="h-11 px-4 flex items-center justify-between border-b border-milanote-border">
        <span className="text-[13px] font-semibold text-milanote-dark">Comments</span>
        <button type="button" onClick={onClose} aria-label="Close comments" className="p-1 rounded hover:bg-gray-100 cursor-pointer">
          <X className="w-4 h-4 text-milanote-muted" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {comments === null && !error && <p className="text-[12px] text-milanote-muted">Loading…</p>}
        {comments !== null && here.length === 0 && <p className="text-[12px] text-milanote-muted">No comments on this board yet.</p>}
        {here.map((c) => (
          <div key={c.id} className="rounded-lg border border-milanote-border p-2.5">
            <div className="flex items-center gap-2 mb-1">
              {/* Their profile photo, or their coloured badge with the initial */}
              <CommentAvatar name={c.author_name} seed={c.author_id} avatarUrl={c.author_avatar} size={24} />
              <div className="min-w-0">
                <div className="text-[11.5px] font-semibold text-milanote-dark truncate">{c.author_name}</div>
                <div className="text-[10.5px] text-milanote-muted">{new Date(c.created_at).toLocaleString()}</div>
              </div>
            </div>
            <p className="text-[12.5px] text-milanote-dark whitespace-pre-wrap break-words">{c.body}</p>
          </div>
        ))}
      </div>
      <div className="p-3 border-t border-milanote-border">
        {error && <p role="alert" className="text-[11.5px] text-red-600 mb-1.5">{error}</p>}
        {signedIn ? (
          <>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, 5000))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void post()
                }
              }}
              rows={3}
              placeholder="Write a comment… (Press Enter to post)"
              aria-label="Comment"
              className="w-full resize-none rounded-md border border-milanote-border px-2.5 py-1.5 text-[12.5px] outline-none focus:border-milanote-blue"
            />
            <button
              type="button"
              disabled={busy || !draft.trim()}
              onClick={() => void post()}
              className="mt-1.5 w-full py-1.5 rounded-md bg-[#f4511e] text-white text-[12.5px] font-semibold disabled:opacity-40 cursor-pointer"
            >
              {busy ? 'Posting…' : 'Post comment'}
            </button>
          </>
        ) : (
          <p className="text-[12px] text-milanote-muted">
            <a href={`/login?next=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/')}`} className="text-milanote-blue hover:underline">
              Sign in
            </a>{' '}
            to leave a comment.
          </p>
        )}
      </div>
    </aside>
  )
}
