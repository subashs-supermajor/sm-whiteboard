'use client'

import React, { useState } from 'react'
import { Eye, Shield, Edit3, Lock, ChevronDown, Check, Info } from 'lucide-react'
import { useCanvasStore } from '@/store/canvasStore'
import { BoardRole } from '@/types/sharing'

export function BoardViewerBanner() {
  const activeRole = useCanvasStore((s) => s.activeRole)
  const setActiveRole = useCanvasStore((s) => s.setActiveRole)
  const activeBoardId = useCanvasStore((s) => s.activeBoardId)
  const boards = useCanvasStore((s) => s.boards)

  const activeBoard = boards[activeBoardId]
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  const roles: { id: BoardRole; label: string; icon: React.ComponentType<{ className?: string }>; description: string }[] = [
    {
      id: 'owner',
      label: 'Owner',
      icon: Shield,
      description: 'Full workspace permissions: edit, create, share, and manage boards.',
    },
    {
      id: 'editor',
      label: 'Editor',
      icon: Edit3,
      description: 'Can add, edit, move, resize, and connect cards and elements.',
    },
    {
      id: 'viewer',
      label: 'Viewer (Read-Only)',
      icon: Lock,
      description: 'Read-only access. Element dragging, editing, and tool additions are blocked.',
    },
  ]

  const currentRoleObj = roles.find((r) => r.id === activeRole) || roles[0]

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center shadow-card rounded-full bg-white/95 backdrop-blur-md border border-milanote-border px-3 py-1.5 space-x-2.5 transition-all text-xs select-none">
      {/* Role Indicator Badge */}
      <div className="flex items-center space-x-1.5">
        {activeRole === 'viewer' ? (
          <div className="flex items-center space-x-1.5 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/80 font-medium">
            <Lock className="w-3 h-3 text-amber-600 shrink-0" />
            <span>Read-Only Viewer</span>
          </div>
        ) : activeRole === 'editor' ? (
          <div className="flex items-center space-x-1.5 text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/80 font-medium">
            <Edit3 className="w-3 h-3 text-blue-600 shrink-0" />
            <span>Editor Mode</span>
          </div>
        ) : (
          <div className="flex items-center space-x-1.5 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80 font-medium">
            <Shield className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>Owner</span>
          </div>
        )}
      </div>

      <div className="w-[1px] h-3.5 bg-gray-200" />

      {/* Role Simulator Switcher Dropdown */}
      <div className="relative">
        <button
          onClick={() => setIsDropdownOpen((prev) => !prev)}
          className="flex items-center space-x-1 text-milanote-dark hover:text-black font-medium cursor-pointer py-0.5 px-1.5 rounded hover:bg-gray-100 transition-colors"
          title="Switch active role to test permission enforcement"
        >
          <span className="text-[11px] text-milanote-muted mr-1">Preview as:</span>
          <span>{currentRoleObj.label}</span>
          <ChevronDown className="w-3 h-3 text-milanote-muted" />
        </button>

        {isDropdownOpen && (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 w-64 bg-white rounded-xl shadow-dropdown border border-milanote-border p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
            <div className="px-2.5 py-1 text-[11px] font-semibold text-milanote-muted border-b border-gray-100 mb-1">
              Switch Permission Role
            </div>

            {roles.map((role) => {
              const Icon = role.icon
              const isSelected = activeRole === role.id
              return (
                <button
                  key={role.id}
                  onClick={() => {
                    setActiveRole(role.id)
                    setIsDropdownOpen(false)
                  }}
                  className={`w-full flex items-start space-x-2.5 p-2 rounded-lg text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-gray-100 text-milanote-dark font-medium' : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isSelected ? 'text-milanote-blue' : 'text-milanote-muted'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">{role.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-milanote-blue" />}
                    </div>
                    <p className="text-[10px] text-milanote-muted mt-0.5 leading-tight">
                      {role.description}
                    </p>
                  </div>
                </button>
              )
            })}

            <div className="mt-1 pt-1 border-t border-gray-100 px-2 py-1 text-[10px] text-milanote-muted flex items-center space-x-1">
              <Info className="w-3 h-3 shrink-0" />
              <span>Permission controls are enforced in-memory.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
