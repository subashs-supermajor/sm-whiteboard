'use client'

import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  Menu,
  Shield,
  Activity,
  CheckCircle2,
  RefreshCw,
  Bell,
  Search,
} from 'lucide-react'

interface AdminNavbarProps {
  onToggleMobile: () => void
  activePath?: string
}

export function AdminNavbar({ onToggleMobile, activePath }: AdminNavbarProps) {
  const pathname = usePathname()
  const [adminEmail, setAdminEmail] = useState<string>('admin@supermajor.in')

  useEffect(() => {
    const supabase = createClient()
    if (supabase) {
      supabase.auth.getUser().then((res: { data: { user: any } }) => {
        if (res.data?.user?.email) {
          setAdminEmail(res.data.user.email)
        }
      })
    }
  }, [])

  // Format page title from pathname
  const segments = ((activePath || pathname) || '').split('/').filter(Boolean)
  const currentSection = segments[1] || 'dashboard'
  const title = currentSection.charAt(0).toUpperCase() + currentSection.slice(1).replace('-', ' ')

  return (
    <header className="h-16 bg-[#faf7f2] border-b border-[#e0dad0] px-4 sm:px-6 flex items-center justify-between z-20 shrink-0">
      {/* Left: Mobile Trigger & Breadcrumbs */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onToggleMobile}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          title="Toggle Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-400">Admin</span>
          <span className="text-slate-300">/</span>
          <h1 className="text-sm font-bold text-slate-900 tracking-tight">{title}</h1>
        </div> */}
      </div>

      {/* Right: Status Indicators & Profile Pill */}
      <div className="flex items-center space-x-3">
        {/* System Health Badge */}
        {/* <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/70 text-[11px] font-medium text-emerald-700">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>System Healthy</span>
        </div> */}

        {/* Super Admin Identity Badge */}
        <div className="flex items-center space-x-2 pl-2 border-l border-[#e0dad0]">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#e8400a] to-[#ff6a38] flex items-center justify-center text-white font-bold text-xs shadow-xs">
            SA
          </div>
          <div className="hidden md:block text-left">
            <div className="text-xs font-semibold text-[#151210] leading-tight truncate max-w-[150px]">
              {adminEmail}
            </div>
            <div className="text-[10px] text-[#e8400a] font-medium">Super Administrator</div>
          </div>
        </div>
      </div>
    </header>
  )
}
