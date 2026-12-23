'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Logo } from '@/components/header/Logo'
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  Layers,
  FileBox,
  Activity,
  ShieldCheck,
  Settings,
  UserCheck,
  LogOut,
  ExternalLink,
  Shield,
  Sparkles,
  Palette,
} from 'lucide-react'

interface AdminSidebarProps {
  onCloseMobile?: () => void
  activePath?: string
  onNavigate?: (href: string) => void
}

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'Workspaces', href: '/admin/workspaces', icon: FolderKanban },
  { label: 'Boards', href: '/admin/boards', icon: Layers },
  { label: 'Moodboards', href: '/admin/moodboards', icon: Palette },
  { label: 'Assets & Storage', href: '/admin/assets', icon: FileBox },
  { label: 'Audit Activity', href: '/admin/activity', icon: Activity },
  { label: 'Roles & Access', href: '/admin/roles', icon: ShieldCheck },
  { label: 'App Settings', href: '/admin/settings', icon: Settings },
  { label: 'Admin Profile', href: '/admin/profile', icon: UserCheck },
]

export function AdminSidebar({ onCloseMobile, activePath, onNavigate }: AdminSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [pendingHref, setPendingHref] = useState<string | null>(null)
  const currentPath = activePath || pathname

  useEffect(() => {
    setPendingHref(null)
  }, [currentPath])

  const handleSignOut = async () => {
    try {
      const supabase = createClient()
      if (supabase) {
        await supabase.auth.signOut()
      }
      router.push('/admin/login')
      router.refresh()
    } catch (err) {
      console.error('Sign out failed:', err)
    }
  }

  return (
    <aside className="w-64 bg-[#ede8df] text-[#151210] border-r border-[#e0dad0] flex flex-col h-full select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 shrink-0 border-b border-[#e0dad0] bg-[#faf7f2] flex items-center justify-between">
        <Link
          href="/admin/dashboard"
          onClick={onCloseMobile}
          className="flex items-center space-x-2.5 text-[#151210] hover:opacity-90 transition-opacity min-w-0"
        >
          <Logo className="w-8 h-8 shrink-0" />
          <div className="min-w-0">
            <div className="font-bold text-[13px] tracking-tight flex items-center space-x-1.5">
              <span className="truncate">SM Whiteboard</span>
            </div>
            <div className="text-[10px] text-[#e8400a] font-semibold uppercase tracking-wider">Admin Control</div>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-[#6e6863]">
          Management
        </div>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = pendingHref
            ? pendingHref === item.href
            : currentPath === item.href || currentPath?.startsWith(item.href + '/')

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault()
                  onNavigate(item.href)
                } else {
                  setPendingHref(item.href)
                }
                onCloseMobile?.()
              }}
              className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-white text-[#e8400a] font-semibold shadow-xs border border-[#e0dad0]'
                  : 'text-[#524e4a] hover:text-[#151210] hover:bg-white/60'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#e8400a]' : 'text-[#6e6863]'}`} />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Bottom Footer Section */}
      <div className="p-3 border-t border-[#e0dad0] space-y-1 bg-[#faf7f2]/70">
        <Link
          href="/workspaces"
          target="_blank"
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#524e4a] hover:text-[#151210] hover:bg-white transition-colors"
          title="Open your workspaces in the canvas app"
        >
          <div className="flex items-center space-x-2.5">
            <Sparkles className="w-3.5 h-3.5 text-[#e8400a]" />
            <span>Open Canvas App</span>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-[#8a8480]" />
        </Link>

        <button
          onClick={handleSignOut}
          className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer text-left"
        >
          <LogOut className="w-3.5 h-3.5 text-rose-500" />
          <span>Sign Out Admin</span>
        </button>
      </div>
    </aside>
  )
}
