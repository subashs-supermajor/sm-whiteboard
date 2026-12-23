'use client'

import React from 'react'
import {
  Folder,
  FolderKanban,
  ArrowUpRight,
  Pencil,
} from 'lucide-react'
import { BOARD_ICON_MAP } from '@/components/sidebar/BoardContextSidebar'

export interface MoodboardCardData {
  id: string
  title: string
  headerColor?: string
  icon?: string | null
  workspaceId: string
  workspaceName: string
  creatorId: string
  creatorName: string
  creatorEmail?: string
  elementCount: number
  typeCounts: Record<string, number>
  updatedAt: string
}

interface MoodboardCardProps {
  moodboard: MoodboardCardData
  onInspect?: () => void
}

export function MoodboardCard({ moodboard, onInspect }: MoodboardCardProps) {
  const IconComponent = moodboard.icon && BOARD_ICON_MAP[moodboard.icon]
    ? BOARD_ICON_MAP[moodboard.icon]
    : Folder
  const bgColor = moodboard.headerColor || '#bcc0c6'

  return (
    <div className="bg-white border border-[#e0dad0] rounded-2xl p-4 flex flex-col justify-between hover:border-[#e8400a]/50 hover:shadow-md transition-all group">
      {/* Top: Actual Milanote-style Moodboard Tile (same icon & color from workspace) */}
      <div className="flex flex-col items-center text-center pt-2 pb-3">
        <a
          href={`/?boardId=${encodeURIComponent(moodboard.id)}`}
          target="_blank"
          rel="noreferrer"
          className="w-20 h-20 rounded-[20px] flex items-center justify-center shadow-[inset_0_-3px_0_rgba(0,0,0,0.08)] group-hover:scale-105 transition-transform mb-3"
          style={{ backgroundColor: bgColor }}
          title={`Open ${moodboard.title}`}
        >
          <IconComponent className="w-9 h-9 text-white drop-shadow-xs" />
        </a>

        <h3
          className="text-[15px] font-bold text-[#1b2536] truncate max-w-full px-2"
          title={moodboard.title}
        >
          {moodboard.title}
        </h3>
        <div className="text-xs text-[#94a3b8] mt-0.5">
          {moodboard.elementCount} {moodboard.elementCount === 1 ? 'card' : 'cards'}
        </div>

        <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#64748b] max-w-full px-2">
          <FolderKanban className="w-3.5 h-3.5 shrink-0 text-[#94a3b8]" />
          <span className="truncate">{moodboard.workspaceName}</span>
        </div>
      </div>

      {/* Footer: Creator + Date + Clean Actions */}
      <div className="mt-2 pt-3 border-t border-[#f1f3f5] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-full bg-[#f4f5f7] border border-[#dfe1e2] text-[#334155] flex items-center justify-center font-semibold text-[10px] shrink-0">
            {moodboard.creatorName.charAt(0).toUpperCase()}
          </div>
          <span
            className="text-xs font-medium text-[#334155] truncate"
            title={moodboard.creatorEmail || moodboard.creatorName}
          >
            {moodboard.creatorName}
          </span>
          <span className="text-[11px] text-[#94a3b8] shrink-0">
            · {new Date(moodboard.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onInspect && (
            <button
              onClick={onInspect}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[#334155] hover:text-[#1b2536] hover:bg-[#f4f5f7] transition cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              Edit
            </button>
          )}
          <a
            href={`/?boardId=${encodeURIComponent(moodboard.id)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[#e8400a] hover:bg-[#e8400a]/10 transition"
          >
            <span>Open</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  )
}
