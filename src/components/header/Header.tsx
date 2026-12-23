'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { endCloudSession } from '@/lib/cloud/cloudSession'
import { Logo } from './Logo'
import { WorkspaceSwitcher } from '@/components/workspace/WorkspaceSwitcher'
import { SearchPanel } from '@/components/search/SearchPanel'
import { recordBoardView } from '@/lib/boardSearch'
import { ExportMenu } from '@/components/export/ExportMenu'
import { ExportModal } from '@/components/export/ExportModal'
import { ImportModal } from '@/components/import/ImportModal'
import { ShareBoardModal, LINK_PREVIEW_EVENT } from '@/components/sharing/ShareBoardModal'
import { MigrationModal } from '@/components/migration/MigrationModal'
import { SettingsModal } from '@/components/settings/SettingsModal'
import { KeyboardShortcutsModal } from '@/components/shortcuts/KeyboardShortcutsModal'
import { usePreferences } from '@/lib/preferences'
import { useNotifications } from './NotificationsList'
import { NotificationItem } from './NotificationItem'
import { useT } from '@/lib/i18n'
import { useCanvasStore } from '@/store/canvasStore'
import { getRootBoardId } from '@/lib/persistence'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import {
  ChevronDown,
  Gift,
  Search,
  Bell,
  Share2,
  HelpCircle,
  Home,
  Plus,
  Edit2,
  Copy,
  Trash2,
  ArrowLeft,
  Sparkles,
  Download,
  Upload,
  CloudOff,
  RefreshCw,
  Sun,
  Moon,
  Undo2,
  Redo2,
} from 'lucide-react'
import { ACTION_TOAST_EVENT } from '@/lib/canvasNavigation'
import { useAiStore } from '@/lib/ai/aiStore'
import { userBadgeBackground } from '@/lib/userColor'

export function Header() {
  const aiOpen = useAiStore((s) => s.open)
  const toggleAi = useAiStore((s) => s.toggle)
  const undo = useCanvasStore((s) => s.undo)
  const redo = useCanvasStore((s) => s.redo)
  const canUndo = useCanvasStore((s) => s.past.length > 0)
  const canRedo = useCanvasStore((s) => s.future.length > 0)
  const canEditBoard = useCanvasStore((s) => s.activeRole === 'owner' || s.activeRole === 'editor')
  const showUndoRedo = usePreferences((s) => s.prefs.showUndoRedo)
  const toast = (text: string) => window.dispatchEvent(new CustomEvent(ACTION_TOAST_EVENT, { detail: text }))
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const boards = useCanvasStore((s) => s.boards)
  const setActiveBoard = useCanvasStore((s) => s.setActiveBoard)
  const getBoardHierarchy = useCanvasStore((s) => s.getBoardHierarchy)
  const renameBoard = useCanvasStore((s) => s.renameBoard)
  const duplicateBoard = useCanvasStore((s) => s.duplicateBoard)
  const deleteBoard = useCanvasStore((s) => s.deleteBoard)
  const createBoard = useCanvasStore((s) => s.createBoard)
  const openTemplatePicker = useCanvasStore((s) => s.openTemplatePicker)
  const cloudSyncStatus = useCanvasStore((s) => s.cloudSyncStatus)

  const [isSearchOpen, setIsSearchOpen] = useState(false)
  // Detailed export dialog, opened from the board menu ("Export Board...")
  const [isExportOpen, setIsExportOpen] = useState(false)

  // "Preview the link" (Share dialog): read-only preview with an exit bar
  const [isLinkPreview, setIsLinkPreview] = useState(false)
  const activeRoleForPreview = useCanvasStore((s) => s.activeRole)
  useEffect(() => {
    const onPreview = () => setIsLinkPreview(true)
    window.addEventListener(LINK_PREVIEW_EVENT, onPreview)
    return () => window.removeEventListener(LINK_PREVIEW_EVENT, onPreview)
  }, [])
  useEffect(() => {
    if (activeRoleForPreview !== 'viewer') setIsLinkPreview(false)
  }, [activeRoleForPreview])

  // "Last viewed" in search: remember when each board was opened
  useEffect(() => {
    if (activeBoardId) recordBoardView(activeBoardId)
  }, [activeBoardId])
  const router = useRouter()
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [isShareOpen, setIsShareOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isUserHovered, setIsUserHovered] = useState(false)
  const hoverTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleMouseEnter = () => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current)
    setIsUserHovered(true)
  }

  const handleMouseLeave = () => {
    hoverTimeout.current = setTimeout(() => {
      setIsUserHovered(false)
    }, 250)
  }

  const handleSignOut = async () => {
    const supabase = createClient()
    await endCloudSession()
    if (supabase) {
      await supabase.auth.signOut()
    }
    router.push('/login')
    router.refresh()
  }
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isMigrationOpen, setIsMigrationOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const [isBoardDropdownOpen, setIsBoardDropdownOpen] = useState(false)
  const [isRenaming, setIsRenaming] = useState(false)
  // Double-click the board title in the middle of the header to rename it
  const [isTitleEditing, setIsTitleEditing] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const titleCancelledRef = useRef(false)
  const [renameText, setRenameText] = useState('')
  const [currentUser, setCurrentUser] = useState<SupabaseUser | null>(null)
  // Profile photo (kept in the profile, not in the sign-in token)
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null)
  const notifications = useNotifications(!!currentUser)
  const t = useT()
  const prefs = usePreferences((s) => s.prefs)
  const setPrefs = usePreferences((s) => s.set)
  const isDark = prefs.colorScheme === 'dark'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        setIsShortcutsOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured()) return
    const supabase = createClient()
    if (!supabase) return
    const loadProfileAvatar = () => {
      fetch('/api/user/account')
        .then((r) => r.json())
        .then((d) => setProfileAvatar(d?.authenticated ? d.user?.avatarUrl ?? null : null))
        .catch(() => {})
    }
    loadProfileAvatar()

    supabase.auth.getUser().then((res: { data: { user: SupabaseUser | null } }) => {
      if (res.data?.user) {
        setCurrentUser(res.data.user)
      }
    }).catch(() => {})

    const authListener = supabase.auth.onAuthStateChange(
      (_event: string, session: { user: SupabaseUser | null } | null) => {
        setCurrentUser(session?.user || null)
      }
    )

    const handleProfileUpdate = () => {
      loadProfileAvatar()
      supabase.auth.getUser().then((res: { data: { user: SupabaseUser | null } }) => {
        if (res.data?.user) {
          setCurrentUser(res.data.user)
        }
      }).catch(() => {})
    }
    window.addEventListener('user_profile_updated', handleProfileUpdate)

    return () => {
      authListener.data?.subscription?.unsubscribe()
      window.removeEventListener('user_profile_updated', handleProfileUpdate)
    }
  }, [])

  const dropdownRef = useRef<HTMLDivElement>(null)
  const renameInputRef = useRef<HTMLInputElement>(null)

  const activeBoard = boards[activeBoardId]
  const rootBoardId = getRootBoardId(boards) ?? activeBoardId
  const isHome = activeBoardId === rootBoardId

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        const activeEl = document.activeElement as HTMLElement | null
        const activeTag = (activeEl?.tagName || '').toLowerCase()
        const isEditing =
          activeTag === 'input' ||
          activeTag === 'textarea' ||
          Boolean(activeEl?.isContentEditable) ||
          Boolean(activeEl?.closest('.ProseMirror'))

        // If user is actively typing in an input, textarea, or TipTap ProseMirror editor, do not interrupt
        if (isEditing && !isSearchOpen) {
          return
        }

        e.preventDefault()
        setIsSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSearchOpen])

  // Dynamic board hierarchy breadcrumbs
  const breadcrumbs = useMemo(() => {
    return getBoardHierarchy(activeBoardId)
  }, [getBoardHierarchy, activeBoardId, boards])

  // Sync rename text when renaming initiates
  useEffect(() => {
    if (isRenaming && activeBoard) {
      setRenameText(activeBoard.title)
      setTimeout(() => {
        renameInputRef.current?.focus()
        renameInputRef.current?.select()
      }, 50)
    }
  }, [isRenaming, activeBoard])

  // Close dropdown on outside click
  useEffect(() => {
    if (!isBoardDropdownOpen) return

    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsBoardDropdownOpen(false)
      }
    }

    window.addEventListener('mousedown', handleOutside)
    return () => window.removeEventListener('mousedown', handleOutside)
  }, [isBoardDropdownOpen])

  const handleSelectBoardFromSearch = (boardTitle: string) => {
    const found = Object.values(boards).find(
      (b) => b.title.toLowerCase() === boardTitle.toLowerCase()
    )
    if (found) {
      setActiveBoard(found.id)
    }
  }

  const canRenameTitle = activeRoleForPreview === 'owner' || activeRoleForPreview === 'editor'

  const startTitleEdit = () => {
    if (!canRenameTitle || !activeBoard) return
    titleCancelledRef.current = false
    setTitleDraft(activeBoard.title)
    setIsTitleEditing(true)
  }

  const commitTitleEdit = () => {
    setIsTitleEditing(false)
    if (titleCancelledRef.current) return
    const next = titleDraft.trim()
    if (next && next !== activeBoard?.title) renameBoard(activeBoardId, next)
  }

  // Leaving the board while editing keeps nothing half-done
  useEffect(() => {
    setIsTitleEditing(false)
  }, [activeBoardId])

  const handleRenameSubmit = () => {
    setIsRenaming(false)
    if (renameText.trim() && renameText.trim() !== activeBoard?.title) {
      renameBoard(activeBoardId, renameText.trim())
    }
  }

  const handleDuplicateCurrentBoard = () => {
    setIsBoardDropdownOpen(false)
    duplicateBoard(activeBoardId)
  }

  const handleDeleteCurrentBoard = () => {
    setIsBoardDropdownOpen(false)
    if (isHome) {
      alert('The Home board is the root of your workspace and cannot be deleted.')
      return
    }

    if (
      window.confirm(
        `Are you sure you want to delete board "${activeBoard?.title}" and all its contents?`
      )
    ) {
      deleteBoard(activeBoardId)
    }
  }

  return (
    <>
      <header className="ui-chrome h-[52px] w-full bg-white border-b border-milanote-headerBorder px-2 sm:px-4 flex items-center justify-between shrink-0 z-40 select-none">
        {/* Left Section: Logo, breadcrumbs, then the referral pill (kept on the
            left so it never sits under the centred board title) */}
        <div className="flex items-center min-w-0">
        <div className="flex items-center space-x-2.5">
          <Link
            href="/workspaces"
            className="flex items-center gap-2 hover:opacity-85 transition-opacity cursor-pointer shrink-0"
            title="All Workspaces"
          >
            <Logo className="w-7 h-7" />
            <span className="text-[13.5px] font-bold text-milanote-dark tracking-tight hidden sm:block">SM Whiteboard</span>
          </Link>

          {/* Workspace switcher — only shown when signed in */}
          {currentUser && (
            <>
              <div className="hidden sm:block w-px h-4 bg-gray-200 shrink-0 mx-1" />
              <div className="hidden sm:block">
                <WorkspaceSwitcher userId={currentUser.id} />
              </div>
              <div className="hidden sm:block w-px h-4 bg-gray-200 shrink-0 mx-1" />
            </>
          )}

          {/* Breadcrumb Hierarchy */}
          <nav aria-label="Breadcrumb" className="flex items-center space-x-1 text-xs truncate max-w-[25vw]">
            {breadcrumbs.map((board, index) => {
              const isLast = index === breadcrumbs.length - 1

              if (!isLast) {
                return (
                  <React.Fragment key={board.id}>
                    <button
                      onClick={() => setActiveBoard(board.id === rootBoardId ? rootBoardId : board.id)}
                      className="px-2 py-1 rounded text-milanote-dark font-semibold hover:bg-gray-100 transition-colors cursor-pointer truncate max-w-[120px]"
                      title={`Go to ${board.title}`}
                    >
                      {board.id === rootBoardId ? 'Home' : board.title}
                    </button>
                    <span className="text-gray-300 font-mono text-xs select-none">/</span>
                  </React.Fragment>
                )
              }

              // Current active board (last item) with Dropdown Menu
              return (
                <div key={board.id} className="relative flex items-center" ref={dropdownRef}>
                  {isRenaming ? (
                    <input
                      ref={renameInputRef}
                      type="text"
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      onBlur={handleRenameSubmit}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameSubmit()
                        if (e.key === 'Escape') setIsRenaming(false)
                      }}
                      className="px-2 py-0.5 rounded bg-white text-xs font-semibold text-milanote-dark border border-milanote-blue outline-none shadow-xs w-36"
                    />
                  ) : (
                    <button
                      onClick={() => setIsBoardDropdownOpen((prev) => !prev)}
                      className="flex items-center space-x-2 px-2 py-1 rounded bg-gray-100/90 hover:bg-gray-200/70 text-xs font-semibold text-milanote-dark transition-colors cursor-pointer"
                      title="Board options & hierarchy"
                    >
                      {!isHome && (
                        <span className="w-3.5 h-3.5 rounded-[4px] bg-[#bcc0c6] shrink-0 shadow-xs" />
                      )}
                      <span className="truncate max-w-[160px]">{board.title}</span>
                      {/* <ChevronDown className="w-3 h-3 text-milanote-muted" /> */}
                    </button>
                  )}

                  {/* Active Board Actions Dropdown */}
                  {isBoardDropdownOpen && (
                    <div className="absolute top-8 left-0 z-50 w-52 bg-white rounded-lg shadow-dropdown border border-milanote-border p-1 text-xs animate-in fade-in zoom-in-95 duration-100">
                      <div className="px-2.5 py-1.5 font-semibold text-milanote-dark border-b border-gray-100 mb-1 flex items-center justify-between">
                        <span className="truncate">{board.title}</span>
                        {isHome && (
                          <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">
                            Root
                          </span>
                        )}
                      </div>

                      {!isHome && (
                        <button
                          onClick={() => {
                            setIsBoardDropdownOpen(false)
                            if (board.parentId) {
                              setActiveBoard(board.parentId)
                            } else {
                              setActiveBoard(rootBoardId)
                            }
                          }}
                          className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5 text-milanote-muted" />
                          <span>Back to Parent Board</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setIsBoardDropdownOpen(false)
                          setIsRenaming(true)
                        }}
                        className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-milanote-muted" />
                        <span>Rename Board</span>
                      </button>

                      <button
                        onClick={handleDuplicateCurrentBoard}
                        className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5 text-milanote-muted" />
                        <span>Duplicate Board</span>
                      </button>

                      <button
                        onClick={() => {
                          setIsBoardDropdownOpen(false)
                          openTemplatePicker()
                        }}
                        className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-milanote-muted" />
                        <span>New Sub-board...</span>
                      </button>

                      <div className="h-[1px] bg-gray-100 my-1" />

                      <button
                        onClick={() => {
                          setIsBoardDropdownOpen(false)
                          setIsExportOpen(true)
                        }}
                        className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-milanote-muted" />
                        <span>Export Board...</span>
                      </button>

                      <button
                        onClick={() => {
                          setIsBoardDropdownOpen(false)
                          setIsImportOpen(true)
                        }}
                        className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-milanote-muted" />
                        <span>Import Board...</span>
                      </button>

                      <button
                        onClick={() => {
                          setIsBoardDropdownOpen(false)
                          setIsShareOpen(true)
                        }}
                        className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-gray-100 text-milanote-dark text-left transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-milanote-muted" />
                        <span>Share Board...</span>
                      </button>

                      {!isHome && (
                        <>
                          <div className="h-[1px] bg-gray-100 my-1" />
                          <button
                            onClick={handleDeleteCurrentBoard}
                            className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded hover:bg-red-50 text-red-600 text-left transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Board</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          {/* Plus button next to Home to quickly add or open Moodboard */}
          {/* {isHome && (
            <button
              onClick={() => {
                const existingMoodboard = Object.values(boards).find(
                  (b) => b.title.toLowerCase() === 'moodboard' || b.title.toLowerCase() === 'mood board'
                )
                if (existingMoodboard) {
                  setActiveBoard(existingMoodboard.id)
                } else {
                  const newId = createBoard('Moodboard', 'empty', rootBoardId, undefined, { pendingTemplate: true })
                  if (newId) {
                    setActiveBoard(newId)
                    openTemplatePicker(undefined, newId)
                  }
                }
              }}
              className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-milanote-dark transition-colors cursor-pointer ml-0.5 shrink-0"
              title="Add or open Moodboard"
              aria-label="Add or open Moodboard"
            >
              <Plus className="w-4 h-4" />
            </button>
          )} */}
        </div>

          {/* Growth Incentive Pill */}
          {/* <div className="hidden xl:flex items-center ml-4 shrink-0">
            <button
              onClick={() =>
                alert('Referral program: Invite team members to unlock shared workspace folders and unlimited boards!')
              }
              className="flex items-center space-x-1.5 px-3 py-1 rounded-full border border-milanote-divider hover:border-milanote-blue text-xs font-medium text-[#ff4f28] hover:text-[#e0431f] transition-all bg-white hover:shadow-xs cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5 text-[#ff4f28]" />
              <span>Refer a friend, get more space</span>
            </button>
          </div> */}
        </div>

        {/* Right Action Icons & Profile Cluster */}
        <div className="flex items-center space-x-0.5 sm:space-x-1 shrink-0">

          {/* Templates Trigger - Opens Choose a template */}
          {/* <button
            onClick={() => openTemplatePicker(undefined, activeBoardId)}
            className="flex items-center space-x-1.5 px-3 py-1 mr-1 rounded-md text-xs font-semibold text-milanote-blue hover:text-blue-700 bg-blue-50/80 hover:bg-blue-100/80 border border-blue-200/80 transition-all cursor-pointer shadow-xs"
            title="Choose a template"
          >
            <Sparkles className="w-3.5 h-3.5 text-milanote-blue" />
            <span>Templates</span>
          </button> */}

          {/* Undo / Redo (Settings → Preferences → Show undo/redo arrows) */}
          {showUndoRedo && (
            <div className="hidden sm:flex items-center mr-1 pr-1 border-r border-milanote-border">
              <button
                type="button"
                onClick={() => {
                  undo()
                  toast('Undid action')
                }}
                disabled={!canUndo || !canEditBoard}
                className="flex items-center justify-center w-8 h-8 rounded-lg text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer disabled:text-gray-300 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  redo()
                  toast('Redid action')
                }}
                disabled={!canRedo || !canEditBoard}
                className="flex items-center justify-center w-8 h-8 rounded-lg text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer disabled:text-gray-300 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                title="Redo (Ctrl+Shift+Z)"
                aria-label="Redo"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* AI assistant */}
          <button
            type="button"
            onClick={toggleAi}
            aria-pressed={aiOpen}
            className={`flex items-center gap-1.5 h-8 px-2 sm:px-2.5 sm:mr-1 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
              aiOpen ? 'bg-purple-100 text-purple-700' : 'text-purple-600 hover:bg-purple-50'
            }`}
            title="AI assistant"
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">AI</span>
          </button>

          {/* Search Trigger */}
          <button
            data-search-trigger
            onClick={() => setIsSearchOpen((v) => !v)}
            aria-expanded={isSearchOpen}
            className="flex items-center justify-center w-8 h-8 rounded-lg text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer"
            title="Search (Cmd+K)"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Notifications Trigger */}
          <div className="relative">
            <button
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="relative flex items-center justify-center w-8 h-8 rounded-lg text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {notifications.unread > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-[#f4511e] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none ring-2 ring-white shadow-xs"
                  aria-label={`${notifications.unread} unread notifications`}
                >
                  {notifications.unread > 99 ? '99+' : notifications.unread}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 top-10 w-80 bg-white rounded-xl shadow-dropdown border border-milanote-border p-3 z-50 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-milanote-dark">Notifications</span>
                  {notifications.unread > 0 && (
                    <button type="button" onClick={() => void notifications.markAllRead()} className="text-[11px] text-milanote-blue hover:underline cursor-pointer">
                      Mark all as read
                    </button>
                  )}
                </div>
                {notifications.items.length === 0 ? (
                  <div className="text-milanote-muted py-3 text-center">
                    {currentUser ? 'You are all caught up! No unread notifications.' : 'Sign in to get notified when people edit or comment on boards you share.'}
                  </div>
                ) : (
                  <ul className="max-h-80 overflow-y-auto -mx-1">
                    {notifications.items.map((n) => (
                      <li key={n.id}>
                        <NotificationItem
                          n={n}
                          variant="header"
                          markRead={notifications.markRead}
                          refresh={notifications.refresh}
                          close={() => setIsNotificationsOpen(false)}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Cloud Sync Status Badge (hidden in local-only mode; moving to the
              cloud is still available from the profile menu) */}
          {cloudSyncStatus !== 'local' && (
          <button
            type="button"
            className={`hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-default ${
              cloudSyncStatus === 'synced'
                ? 'bg-green-50 text-green-700 border-green-200'
                : cloudSyncStatus === 'syncing'
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : cloudSyncStatus === 'offline'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : cloudSyncStatus === 'error'
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-gray-300'
            }`}
            title={
              cloudSyncStatus === 'synced'
                ? 'All changes synced to cloud.'
                : cloudSyncStatus === 'syncing'
                ? 'Syncing changes to cloud...'
                : cloudSyncStatus === 'offline'
                ? 'Working offline. Changes queued for sync.'
                : 'Error syncing with cloud.'
            }
          >
            {cloudSyncStatus === 'synced' && (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <span>Synced</span>
              </>
            )}
            {cloudSyncStatus === 'syncing' && (
              <>
                <RefreshCw className="w-3 h-3 text-blue-600 animate-spin" />
                <span>Syncing</span>
              </>
            )}
            {cloudSyncStatus === 'offline' && (
              <>
                <CloudOff className="w-3 h-3 text-amber-600" />
                <span>Offline</span>
              </>
            )}
            {cloudSyncStatus === 'error' && (
              <>
                <CloudOff className="w-3 h-3 text-red-600" />
                <span>Sync Error</span>
              </>
            )}
          </button>
          )}

          <div className="hidden sm:block w-[1px] h-5 bg-milanote-headerBorder mx-1" />

          {/* Export dropdown */}
          <div className="hidden sm:block">
            <ExportMenu boardId={activeBoardId} />
          </div>

          {/* Share Button */}
          <button
            onClick={() => setIsShareOpen(true)}
            className="flex items-center space-x-1.5 px-2 sm:px-3 py-1 rounded-md text-xs font-medium text-milanote-dark hover:bg-gray-100 border border-transparent hover:border-milanote-border transition-all cursor-pointer"
            title="Share board & access permissions"
          >
            <Share2 className="w-3.5 h-3.5 text-milanote-muted" />
            <span className="hidden sm:inline">{t('Share')}</span>
          </button>

          {/* Dark Mode Toggle */}
          {/* <button
            type="button"
            onClick={() => setPrefs({ colorScheme: isDark ? 'light' : 'dark', matchSystemTheme: false })}
            className="flex items-center justify-center w-8 h-8 rounded-lg text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
          </button> */}

          {/* Help & Shortcuts Button */}
          <button
            type="button"
            onClick={() => setIsShortcutsOpen(true)}
            className="hidden sm:flex items-center justify-center w-8 h-8 rounded-lg text-milanote-muted hover:text-milanote-dark hover:bg-gray-100 transition-colors cursor-pointer"
            title="Keyboard Shortcuts (?)"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* User Badge: Displays badge only; on hover shows username with mail id and logout in single row */}
          <div
            className="relative pl-1"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {(() => {
              const displayName =
                currentUser?.user_metadata?.full_name ||
                currentUser?.user_metadata?.name ||
                currentUser?.user_metadata?.display_name ||
                currentUser?.email?.split('@')[0] ||
                'User'
              const userEmail = currentUser?.email || 'local.storage@offline'
              const avatarUrl =
                profileAvatar ||
                currentUser?.user_metadata?.avatar_url ||
                currentUser?.user_metadata?.picture ||
                null
              const initial = displayName
                ? displayName.charAt(0).toUpperCase()
                : currentUser?.email
                ? currentUser.email.charAt(0).toUpperCase()
                : 'U'

              return (
                <>
                  <div
                    style={avatarUrl ? undefined : { background: userBadgeBackground(currentUser?.id) }}
                    className="flex items-center justify-center w-7 h-7 rounded-full text-white font-semibold text-xs border border-white shadow-xs ring-1 ring-gray-200 hover:ring-milanote-blue transition-all cursor-pointer overflow-hidden"
                    title={currentUser ? `${displayName} (${userEmail})` : 'User'}
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName || 'User Avatar'}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      initial
                    )}
                  </div>

                  {isUserHovered && (
                    <div
                      onMouseEnter={handleMouseEnter}
                      onMouseLeave={handleMouseLeave}
                      className="absolute right-0 top-full mt-2 z-50 flex items-center gap-2.5 px-3 py-1.5 bg-white rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-gray-200 text-xs whitespace-nowrap animate-in fade-in zoom-in-95 duration-150 select-none"
                    >
                      <div className="flex items-center gap-1.5 text-[12.5px]">
                        <span className="font-semibold text-milanote-dark">{displayName}</span>
                        <span className="text-gray-400 text-[11px]">({userEmail})</span>
                      </div>
                      <div className="w-px h-3.5 bg-gray-200 shrink-0" />
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="text-[12px] font-semibold text-[#f4511e] hover:text-[#d84315] hover:underline cursor-pointer transition-colors"
                      >
                        Log out
                      </button>
                    </div>
                  )}
                </>
              )
            })()}
          </div>
        </div>
      </header>

      {/* Settings Modal (Milanote full preferences & account settings) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      {isLinkPreview && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 top-[60px] z-[60] flex items-center gap-3 rounded-full bg-milanote-dark text-white pl-4 pr-1.5 py-1.5 shadow-xl text-[12.5px]"
        >
          <span>Previewing the read-only link — this is what clients see</span>
          <button
            type="button"
            onClick={() => useCanvasStore.getState().setActiveRole('owner')}
            className="rounded-full bg-white text-milanote-dark px-3 py-1 font-semibold hover:bg-gray-100 cursor-pointer"
          >
            Exit preview
          </button>
        </div>
      )}

      {/* Board search panel */}
      <SearchPanel isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      <ExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} targetBoardId={activeBoardId} />

      {/* Import Modal */}
      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        targetParentBoardId={activeBoardId}
      />
      <ShareBoardModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        targetBoardId={activeBoardId}
      />

      {/* Local-to-Cloud Migration Modal */}
      <MigrationModal
        isOpen={isMigrationOpen}
        onClose={() => setIsMigrationOpen(false)}
      />

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
    </>
  )
}
