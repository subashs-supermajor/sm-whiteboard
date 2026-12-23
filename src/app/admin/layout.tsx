'use client'

import React, { Suspense, useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { AdminNavbar } from '@/components/admin/AdminNavbar'
import { Logo } from '@/components/header/Logo'
import AdminDashboardPage from './dashboard/page'
import AdminUsersPage from './users/page'
import AdminWorkspacesPage from './workspaces/page'
import AdminBoardsPage from './boards/page'
import AdminMoodboardsPage from './moodboards/page'
import AdminAssetsPage from './assets/page'
import AdminActivityPage from './activity/page'
import AdminRolesPage from './roles/page'
import AdminSettingsPage from './settings/page'
import AdminProfilePage from './profile/page'

const ADMIN_PANELS: Array<{ href: string; render: () => React.ReactNode }> = [
  { href: '/admin/dashboard', render: () => <AdminDashboardPage /> },
  { href: '/admin/users', render: () => <AdminUsersPage /> },
  { href: '/admin/workspaces', render: () => <AdminWorkspacesPage /> },
  {
    href: '/admin/boards',
    render: () => (
      <Suspense fallback={<div className="p-6 text-xs text-[#64748b]">Loading boards…</div>}>
        <AdminBoardsPage />
      </Suspense>
    ),
  },
  { href: '/admin/moodboards', render: () => <AdminMoodboardsPage /> },
  { href: '/admin/assets', render: () => <AdminAssetsPage /> },
  { href: '/admin/activity', render: () => <AdminActivityPage /> },
  { href: '/admin/roles', render: () => <AdminRolesPage /> },
  { href: '/admin/settings', render: () => <AdminSettingsPage /> },
  { href: '/admin/profile', render: () => <AdminProfilePage /> },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activePath, setActivePath] = useState<string>(pathname || '/admin/dashboard')
  const [visitedPaths, setVisitedPaths] = useState<string[]>(() => [pathname || '/admin/dashboard'])

  useEffect(() => {
    if (pathname) {
      setActivePath(pathname)
      setVisitedPaths((prev) => (prev.includes(pathname) ? prev : [...prev, pathname]))
    }
  }, [pathname])

  // Mark body so CSS can unlock vertical scrolling on admin pages
  // (canvas app uses `body:not(.admin-layout) { position: fixed }` to prevent iOS bounce)
  useEffect(() => {
    document.body.classList.add('admin-layout')
    return () => { document.body.classList.remove('admin-layout') }
  }, [])

  useEffect(() => {
    const onPopState = () => {
      const next = window.location.pathname
      setActivePath(next)
      setVisitedPaths((prev) => (prev.includes(next) ? prev : [...prev, next]))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const handleNavigate = useCallback((href: string) => {
    setActivePath(href)
    setVisitedPaths((prev) => (prev.includes(href) ? prev : [...prev, href]))
    if (typeof window !== 'undefined' && window.location.pathname !== href) {
      window.history.pushState(null, '', href)
    }
  }, [])

  // Auth pages (login, forgot-password, change-password) use standalone centered layout
  const isAuthPage =
    pathname === '/admin/login' ||
    pathname === '/admin/forgot-password' ||
    pathname === '/admin/change-password'

  if (isAuthPage) {
    return (
      <div className="min-h-screen w-full bg-[#f4f0ea] flex flex-col justify-between items-center p-6 text-[#151210] font-sans">
        <header className="w-full max-w-md flex items-center justify-between py-2">
          <div className="flex items-center space-x-2.5">
            <Logo className="w-7 h-7 shrink-0" />
            <span className="font-bold text-sm text-[#151210] tracking-tight">SM Whiteboard Admin</span>
          </div>
          <span className="text-[10px] uppercase font-semibold tracking-wider px-2.5 py-0.5 rounded-full bg-white text-[#e8400a] border border-[#e0dad0] shadow-2xs">
            Control Portal
          </span>
        </header>

        <main className="w-full flex items-center justify-center py-6">{children}</main>

        <footer className="w-full text-center py-2 text-[11px] text-[#6e6863]">
          SM Whiteboard &bull; Administrative Access Only
        </footer>
      </div>
    )
  }

  const isKnownPanel = ADMIN_PANELS.some((p) => activePath === p.href || activePath.startsWith(p.href + '/'))

  // Dashboard & Admin Management layout
  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#f4f0ea] text-[#151210] font-sans">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-full shrink-0">
        <AdminSidebar activePath={activePath} onNavigate={handleNavigate} />
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-64 h-full bg-[#ede8df] shadow-2xl animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <AdminSidebar
              activePath={activePath}
              onNavigate={handleNavigate}
              onCloseMobile={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        <AdminNavbar activePath={activePath} onToggleMobile={() => setMobileOpen(!mobileOpen)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#f4f0ea]">
          {isKnownPanel ? (
            ADMIN_PANELS.map((panel) => {
              const isCurrent = activePath === panel.href || activePath.startsWith(panel.href + '/')
              const hasVisited = isCurrent || visitedPaths.some((v) => v === panel.href || v.startsWith(panel.href + '/'))
              if (!hasVisited) return null
              return (
                <div key={panel.href} className={isCurrent ? 'block' : 'hidden'}>
                  {panel.render()}
                </div>
              )
            })
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  )
}
