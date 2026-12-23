'use client'

import React, { useState, useEffect, useRef } from 'react'
import { endCloudSession } from '@/lib/cloud/cloudSession'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import { Camera, Loader2 } from 'lucide-react'
import { shrinkAvatar } from '@/lib/avatar'

interface UserMenuProps {
  isOpen: boolean
  onClose: () => void
  onOpenSettings: () => void
  onOpenMigration?: () => void
}

export function UserMenu({ isOpen, onClose, onOpenSettings, onOpenMigration }: UserMenuProps) {
  const router = useRouter()
  const ref = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)

  const isConfigured = isSupabaseConfigured()

  const loadUser = () => {
    if (!isConfigured) return
    const supabase = createClient()
    if (!supabase) return

    supabase.auth
      .getUser()
      .then((res: { data: { user: SupabaseUser | null } }) => {
        const u = res.data?.user || null
        setUser(u)
        if (u) {
          const img =
            u.user_metadata?.avatar_url ||
            u.user_metadata?.picture ||
            null
          setAvatarUrl(img)

          if (u.app_metadata?.app_role === 'super_admin') setIsSuperAdmin(true)
          // The photo is kept in the profile
          supabase
            .from('profiles')
            .select('app_role, avatar_url')
            .eq('id', u.id)
            .single()
            .then((pRes: { data: { app_role?: string; avatar_url?: string } | null }) => {
              if (pRes.data?.app_role === 'super_admin') setIsSuperAdmin(true)
              if (pRes.data?.avatar_url) setAvatarUrl(pRes.data.avatar_url)
            })
            .catch(() => {})
        }
      })
      .catch(() => {
        setUser(null)
      })
  }

  useEffect(() => {
    loadUser()

    const handleProfileUpdate = () => {
      loadUser()
    }
    window.addEventListener('user_profile_updated', handleProfileUpdate)
    return () => window.removeEventListener('user_profile_updated', handleProfileUpdate)
  }, [isConfigured])

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onClose()
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleSignOut = async () => {
    onClose()
    const supabase = createClient()
    // Save anything not yet synced, then stop syncing this account
    await endCloudSession()
    if (supabase) {
      await supabase.auth.signOut()
    }
    router.push('/login')
    router.refresh()
  }

  // Handle direct photo change from file input
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    e.target.value = ''
    setIsUploadingPhoto(true)
    void (async () => {
      try {
        const dataUrl = await shrinkAvatar(file)
        const res = await fetch('/api/user/account', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ avatarUrl: dataUrl }),
        })
        if (res.ok) {
          setAvatarUrl(dataUrl)
          window.dispatchEvent(new CustomEvent('user_profile_updated'))
        } else {
          console.warn('Failed to save avatar:', (await res.json().catch(() => ({}))).error)
        }
      } catch (err) {
        console.warn('Failed to save avatar:', err)
      } finally {
        setIsUploadingPhoto(false)
      }
    })()
  }

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.user_metadata?.display_name ||
    user?.email?.split('@')[0] ||
    'Guest User'

  const userEmail = user?.email || 'local.storage@offline'
  const initial = displayName.charAt(0).toUpperCase() || 'U'

  return (
    <div
      ref={ref}
      className="absolute right-0 top-10 w-[290px] bg-white rounded-xl shadow-dropdown border border-gray-200/90 p-4 z-50 animate-in fade-in slide-in-from-top-1 duration-150 select-none text-left"
    >
      {/* Hidden File Input for Avatar Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoSelect}
        className="hidden"
      />

      {/* User Avatar + Name & Email */}
      <div className="flex items-center space-x-3.5">
        {/* Clickable & Editable User Avatar */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="relative w-11 h-11 rounded-full overflow-hidden bg-gradient-to-tr from-milanote-blue to-purple-400 text-white font-bold text-base flex items-center justify-center shrink-0 cursor-pointer shadow-xs group ring-1 ring-black/5 hover:ring-2 hover:ring-[#ff4f28] transition-all"
          title="Click to change profile photo"
        >
          {isUploadingPhoto ? (
            <Loader2 className="w-5 h-5 animate-spin text-white" />
          ) : avatarUrl ? (
            <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
          ) : (
            <span>{initial}</span>
          )}

          {/* Hover overlay with camera icon */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
            <Camera className="w-4 h-4 text-white drop-shadow-sm" />
          </div>
        </div>

        {/* User Details */}
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[15px] text-[#2c343f] leading-snug truncate">
            {displayName}
          </div>
          <div className="text-[12px] text-gray-500 truncate mt-0.5">
            {userEmail}
          </div>
        </div>
      </div>

      {/* Action Links: Settings | Log out */}
      <div className="mt-3.5 flex items-center space-x-5 pt-0.5 border-t border-gray-100/80">
        <button
          type="button"
          onClick={() => {
            onClose()
            onOpenSettings()
          }}
          className="text-[13px] font-medium text-[#ff4f28] hover:text-[#e0431f] hover:underline cursor-pointer transition-colors"
        >
          Settings
        </button>

        {user ? (
          <button
            type="button"
            onClick={handleSignOut}
            className="text-[13px] font-medium text-[#ff4f28] hover:text-[#e0431f] hover:underline cursor-pointer transition-colors"
          >
            Log out
          </button>
        ) : (
          <Link
            href="/login"
            onClick={onClose}
            className="text-[13px] font-medium text-[#ff4f28] hover:text-[#e0431f] hover:underline cursor-pointer transition-colors"
          >
            Log in
          </Link>
        )}
      </div>

      {/* Super Admin Dashboard Link */}
      {user && isSuperAdmin && (
        <div className="mt-2.5 pt-2 border-t border-gray-100">
          <Link
            href="/admin/dashboard"
            prefetch={false}
            onClick={onClose}
            className="text-[11.5px] font-medium text-indigo-600 hover:text-indigo-800 hover:underline block"
          >
            Admin Portal &rarr;
          </Link>
        </div>
      )}
    </div>
  )
}
