'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/header/Header'
import { Toolbar } from '@/components/sidebar/Toolbar'
import { Canvas } from '@/components/canvas/Canvas'
import { useCanvasStore } from '@/store/canvasStore'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { startCloudSession } from '@/lib/cloud/cloudSession'
import { BoardLoadingSkeleton } from '@/components/board/BoardLoadingSkeleton'
import { AIPanel } from '@/components/ai/AIPanel'
import { rememberLastBoard } from '@/lib/lastBoard'
import { getRootBoardId } from '@/lib/persistence'
import { saveView } from '@/lib/viewMemory'
import { readPickerMemory, clearPickerMemory } from '@/lib/pickerMemory'

export default function DashboardPage() {
  const router = useRouter()
  const [isClient, setIsClient] = useState(false)
  const [isAuthChecking, setIsAuthChecking] = useState(true)
  const [minLoadingDone, setMinLoadingDone] = useState(false)
  // Why cloud saving is unavailable, when it is
  const [cloudProblem, setCloudProblem] = useState<string | null>(null)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const setActiveBoard = useCanvasStore((s) => s.setActiveBoard)
  const switchingWorkspaceName = useCanvasStore((s) => s.switchingWorkspaceName)
  const workspaceAccess = useCanvasStore((s) => s.workspaceAccess)
  const adminViewing = useCanvasStore((s) => s.adminViewing)

  useEffect(() => {
    setIsClient(true)
    const minTimer = setTimeout(() => {
      setMinLoadingDone(true)
    }, 600)

    const checkAuth = async () => {
      if (!isSupabaseConfigured()) {
        setIsAuthChecking(false)
        return
      }

      try {
        const supabase = createClient()
        if (!supabase) {
          setIsAuthChecking(false)
          return
        }

        const { data } = await supabase.auth.getUser()
        if (!data?.user) {
          router.replace('/login')
          return
        }

        // Comments are authored as the signed-in user
        const meta = (data.user.user_metadata || {}) as Record<string, unknown>
        const pick = (...keys: string[]) => {
          for (const k of keys) if (typeof meta[k] === 'string' && meta[k]) return meta[k] as string
          return null
        }
        useCanvasStore.getState().setCurrentUser({
          id: data.user.id,
          name: pick('full_name', 'name', 'display_name') || data.user.email?.split('@')[0] || 'User',
          avatarUrl: pick('avatar_url', 'picture'),
        })
        // The profile photo and name are kept in the profile
        void loadProfileIntoUser(data.user.id)

        // Open THIS user's cloud workspace and save every change to it.
        // The loading screen stays up until it is loaded, so another
        // account's boards are never shown.
        let storedWs = typeof window !== 'undefined' ? localStorage.getItem('milanote_active_workspace') : null
        // "/?board=<id>" from a notification: open the workspace that board is in
        const requestedBoard = new URLSearchParams(window.location.search).get('board')
        if (requestedBoard) {
          const { data: owner } = await supabase
            .from('boards')
            .select('workspace_id')
            .eq('id', requestedBoard)
            .maybeSingle()
          const wsId = (owner as { workspace_id?: string } | null)?.workspace_id
          if (wsId) {
            storedWs = wsId
            try {
              localStorage.setItem('milanote_active_workspace', wsId)
            } catch {
              // storage unavailable: this visit still opens it
            }
          }
        }
        const session = await startCloudSession({ id: data.user.id, email: data.user.email }, storedWs || undefined)
        if (!session.ok) {
          console.warn('[cloud] working on this device only:', session.error)
          setCloudProblem(session.error || 'Cloud saving is unavailable.')
        }
      } catch (err) {
        console.warn('Auth guard error:', err)
        router.replace('/login')
        return
      }

      openRequestedBoard()
      // The workspace picked on /workspaces is open now
      useCanvasStore.getState().setSwitchingWorkspaceName(null)
      setIsAuthChecking(false)
    }

    // "/?board=<id>" (a reload, a notification) opens that board once the boards are loaded
    const openRequestedBoard = () => {
      const params = new URLSearchParams(window.location.search)
      const boardId = params.get('board')
      if (!boardId) return
      if (useCanvasStore.getState().boards[boardId]) useCanvasStore.getState().setActiveBoard(boardId)
    }

    if (!isSupabaseConfigured()) openRequestedBoard()
    checkAuth()

    const onProfileUpdated = () => {
      const id = useCanvasStore.getState().currentUser.id
      if (id && !id.startsWith('local')) void loadProfileIntoUser(id)
    }
    window.addEventListener('user_profile_updated', onProfileUpdated)
    return () => {
      clearTimeout(minTimer)
      window.removeEventListener('user_profile_updated', onProfileUpdated)
    }
  }, [router])

  // The open board lives in the address ("/?board=<id>"), so a reload stays on it
  // and the browser's Back and Forward buttons move between boards
  useEffect(() => {
    if (isAuthChecking) return
    let fromHistory = false
    const write = (boardId: string, mode: 'push' | 'replace') => {
      const { boards } = useCanvasStore.getState()
      const url = new URL(window.location.href)
      if (!boards[boardId] || !boards[boardId].parentId) url.searchParams.delete('board')
      else url.searchParams.set('board', boardId)
      const next = url.pathname + url.search
      if (next === window.location.pathname + window.location.search) return
      if (mode === 'push') window.history.pushState({ boardId }, '', next)
      else window.history.replaceState({ boardId }, '', next)
    }
    const start = useCanvasStore.getState()
    write(start.activeBoardId, 'replace')

    // The template picker was open on this board before the reload: open it again
    const picker = readPickerMemory()
    if (picker && picker.boardId === start.activeBoardId && start.boards[picker.boardId] && start.canCurrentUserEdit()) {
      start.openTemplatePicker(undefined, picker.boardId)
    } else if (picker) {
      clearPickerMemory()
    }
    if (start.activeWorkspaceId) rememberLastBoard(start.activeWorkspaceId, start.activeBoardId)

    // Zoom and position, saved a moment after the board stops moving
    let viewTimer: ReturnType<typeof setTimeout> | null = null
    const stopView = useCanvasStore.subscribe((state, prev) => {
      if (state.panX === prev.panX && state.panY === prev.panY && state.zoom === prev.zoom) return
      if (state.activeBoardId !== prev.activeBoardId || state.previewingTemplateId) return
      if (viewTimer) clearTimeout(viewTimer)
      viewTimer = setTimeout(() => {
        const s = useCanvasStore.getState()
        saveView(s.activeBoardId, { panX: s.panX, panY: s.panY, zoom: s.zoom })
      }, 300)
    })

    const stop = useCanvasStore.subscribe((state, prev) => {
      if (state.activeBoardId === prev.activeBoardId) return
      if (state.activeWorkspaceId) rememberLastBoard(state.activeWorkspaceId, state.activeBoardId)
      const switchedWorkspace = state.activeWorkspaceId !== prev.activeWorkspaceId
      write(state.activeBoardId, fromHistory || switchedWorkspace ? 'replace' : 'push')
      fromHistory = false
    })
    const onPop = () => {
      const s = useCanvasStore.getState()
      const wanted = new URLSearchParams(window.location.search).get('board')
      const target = wanted && s.boards[wanted] ? wanted : getRootBoardId(s.boards)
      if (target && target !== s.activeBoardId) {
        fromHistory = true
        s.setActiveBoard(target)
      }
    }
    window.addEventListener('popstate', onPop)
    return () => {
      stop()
      stopView()
      if (viewTimer) clearTimeout(viewTimer)
      window.removeEventListener('popstate', onPop)
    }
  }, [isAuthChecking])

  if (!isClient || isAuthChecking || !minLoadingDone) {
    return <BoardLoadingSkeleton />
  }

  return (
    <div className="flex flex-col w-screen h-screen overflow-hidden bg-milanote-canvas">
      {switchingWorkspaceName && (
        <BoardLoadingSkeleton workspaceName={switchingWorkspaceName} />
      )}
      {/* 52px Fixed Top Header with Home & Active Board Breadcrumb */}
      <Header />

      {cloudProblem && (
        <div
          role="alert"
          className="flex items-center justify-center gap-3 px-4 py-1.5 bg-amber-50 border-b border-amber-200 text-[12px] text-amber-800"
        >
          <span>
            Your boards are only saved on this device right now: {cloudProblem}
          </span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="font-semibold underline underline-offset-2 hover:text-amber-950 cursor-pointer"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={() => setCloudProblem(null)}
            aria-label="Dismiss"
            className="text-amber-700 hover:text-amber-950 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {!adminViewing && (
        workspaceAccess === 'viewer' && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 px-4 py-1.5 bg-blue-50 border-b border-blue-200 text-[12px] text-blue-800"
          >
            <span>
              <strong>View only</strong> · Ask the owner if you need to edit.
            </span>
          </div>
        )
      )}

      {/* Main Layout Area: 72px Left Creation Toolbar + Central 2D Canvas */}
      <div className="flex flex-1 min-h-0 relative w-full overflow-hidden">
        {/* 72px Creation Toolbar */}
        <Toolbar unsortedCount={0} />

        {/* Central 2D Snapping Grid Canvas */}
        <main className="flex-1 relative h-full overflow-hidden">
          <Canvas
            onOpenBoard={(childBoardId) => {
              setActiveBoard(childBoardId)
            }}
          />
        </main>

        <AIPanel />
      </div>
    </div>
  )
}

/** Puts the profile's photo and name on the signed-in user (cards, comments, menus) */
async function loadProfileIntoUser(userId: string) {
  try {
    const d = await (await fetch('/api/user/account')).json()
    if (!d?.authenticated || d.user?.id !== userId) return
    const current = useCanvasStore.getState().currentUser
    useCanvasStore.getState().setCurrentUser({
      ...current,
      id: userId,
      name: d.user.displayName || current.name,
      avatarUrl: d.user.avatarUrl || current.avatarUrl || null,
    })
  } catch {
    // keep the name from the sign-in
  }
}
