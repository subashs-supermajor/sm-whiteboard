'use client'

import React, { useRef, useEffect } from 'react'
import { Check, Settings, CreditCard, Keyboard, LogOut, Plus, User } from 'lucide-react'

interface ProfileDropdownProps {
  isOpen: boolean
  onClose: () => void
}

export function ProfileDropdown({ isOpen, onClose }: ProfileDropdownProps) {
  const ref = useRef<HTMLDivElement>(null)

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

  return (
    <div
      ref={ref}
      className="absolute right-0 top-12 w-64 bg-white rounded-xl shadow-dropdown border border-milanote-border py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
    >
      {/* User Information */}
      <div className="px-4 py-2.5 border-b border-milanote-border">
        <div className="font-semibold text-sm text-milanote-dark">Alex Developer</div>
        <div className="text-xs text-milanote-muted truncate">alex@example.com</div>
      </div>

      {/* Workspaces Section */}
      <div className="py-1.5 border-b border-milanote-border">
        <div className="px-4 py-1 text-[11px] font-semibold text-milanote-muted uppercase tracking-wider">
          Workspaces
        </div>
        <button className="w-full flex items-center justify-between px-4 py-1.5 text-xs text-milanote-dark hover:bg-milanote-canvas transition-colors">
          <span className="font-medium">Personal Workspace</span>
          <Check className="w-3.5 h-3.5 text-milanote-blue" />
        </button>
        <button className="w-full flex items-center justify-between px-4 py-1.5 text-xs text-milanote-muted hover:text-milanote-dark hover:bg-milanote-canvas transition-colors">
          <span>Design Studio Team</span>
        </button>
        <button className="w-full flex items-center space-x-2 px-4 py-1.5 text-xs text-milanote-blue hover:bg-blue-50/50 transition-colors">
          <Plus className="w-3.5 h-3.5" />
          <span>New workspace</span>
        </button>
      </div>

      {/* Navigation Links */}
      <div className="py-1 border-b border-milanote-border text-xs text-milanote-dark">
        <button
          onClick={onClose}
          className="w-full flex items-center space-x-2.5 px-4 py-2 hover:bg-milanote-canvas transition-colors text-left"
        >
          <Settings className="w-3.5 h-3.5 text-milanote-muted" />
          <span>Account Settings</span>
        </button>
        <button
          onClick={onClose}
          className="w-full flex items-center space-x-2.5 px-4 py-2 hover:bg-milanote-canvas transition-colors text-left"
        >
          <CreditCard className="w-3.5 h-3.5 text-milanote-muted" />
          <span>Plan & Storage</span>
        </button>
        <button
          onClick={onClose}
          className="w-full flex items-center space-x-2.5 px-4 py-2 hover:bg-milanote-canvas transition-colors text-left"
        >
          <Keyboard className="w-3.5 h-3.5 text-milanote-muted" />
          <span>Keyboard Shortcuts</span>
        </button>
      </div>

      {/* Sign Out */}
      <div className="pt-1">
        <button
          onClick={onClose}
          className="w-full flex items-center space-x-2.5 px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors text-left"
        >
          <LogOut className="w-3.5 h-3.5 text-red-500" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )
}
