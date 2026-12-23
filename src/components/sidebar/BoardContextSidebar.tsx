'use client'

import React, { useState, useRef, useEffect } from 'react'
import { BoardElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { CustomColorPicker, isDarkHex } from './CustomColorPicker'
import {
  ArrowLeft,
  Folder,
  Star,
  Sparkles,
  Rocket,
  Heart,
  Lightbulb,
  Code,
  Camera,
  Music,
  Book,
  Coffee,
  CheckSquare,
  Globe,
  Smile,
  Layout,
  Palette,
  ExternalLink,
  Copy,
  Link as LinkIcon,
  Bookmark,
  Lock,
  Unlock,
  Layers,
  ArrowUp,
  ArrowDown,
  Check,
  Search,
  Image as ImageIcon,
  List,
  Info,
  Phone,
  Settings,
  User,
  Brush,
  PenTool,
  Clock,
  House,
  Hand,
  FileText,
  Type,
  Smartphone,
} from 'lucide-react'

interface BoardContextSidebarProps {
  boardElement: BoardElement
  onBack: () => void
  onStartRename?: () => void
  onOpenBoard?: (childBoardId: string, title: string) => void
}

const PRESET_COLORS = [
  { name: 'Default Gray', hex: '#bcc0c6' },
  { name: 'Super Major Blue', hex: '#3b82f6' },
  { name: 'Mauve Pink', hex: '#d3abb4' },
  { name: 'Soft Green', hex: '#eaf7ed' },
  { name: 'Cream Yellow', hex: '#fffde6' },
  { name: 'Sky Blue', hex: '#e8f2fe' },
  { name: 'Lavender', hex: '#f3e8ff' },
  { name: 'Warm Peach', hex: '#ffedd5' },
  { name: 'Mint Teal', hex: '#d1fae5' },
  { name: 'Powder Cyan', hex: '#cffafe' },
  { name: 'Coral Rose', hex: '#fecdd3' },
  { name: 'Periwinkle', hex: '#c7d2fe' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Violet', hex: '#8b5cf6' },
  { name: 'Dark Slate', hex: '#1e293b' },
  { name: 'Deep Navy', hex: '#0f172a' },
]

export const BOARD_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  folder: Folder,
  star: Star,
  sparkles: Sparkles,
  rocket: Rocket,
  heart: Heart,
  lightbulb: Lightbulb,
  code: Code,
  camera: Camera,
  music: Music,
  book: Book,
  coffee: Coffee,
  check: CheckSquare,
  globe: Globe,
  smile: Smile,
  layout: Layout,
  palette: Palette,
  search: Search,
  image: ImageIcon,
  list: List,
  info: Info,
  phone: Phone,
  settings: Settings,
  user: User,
  brush: Brush,
  pen: PenTool,
  clock: Clock,
  home: House,
  hand: Hand,
  file: FileText,
  type: Type,
  mobile: Smartphone,
}

export function BoardContextSidebar({
  boardElement,
  onBack,
  onStartRename,
  onOpenBoard,
}: BoardContextSidebarProps) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const renameBoard = useCanvasStore((s) => s.renameBoard)
  const updateZIndex = useCanvasStore((s) => s.updateZIndex)
  const boards = useCanvasStore((s) => s.boards)

  const [activeMenu, setActiveMenu] = useState<'color' | 'icon' | 'menu' | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isLocked, setIsLocked] = useState(false)

  const sidebarRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const currentColor = boardElement.content.headerColor || '#bcc0c6'
  const currentIconName = boardElement.content.icon || 'folder'
  const CurrentIcon = BOARD_ICON_MAP[currentIconName] || Folder

  // Close popup menus on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target as Node) &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node)
      ) {
        setActiveMenu(null)
      }
    }
    window.addEventListener('mousedown', handleClickOutside)
    return () => window.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelectColor = (hex: string, closeMenu = true) => {
    updateElement(boardElement.id, {
      content: {
        ...boardElement.content,
        headerColor: hex,
      },
    })
    if (closeMenu) setActiveMenu(null)
  }

  const handleSelectIcon = (iconKey: string) => {
    updateElement(boardElement.id, {
      content: {
        ...boardElement.content,
        icon: iconKey,
      },
    })
    setActiveMenu(null)
  }

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/b/${boardElement.content.childBoardId}`
      navigator.clipboard.writeText(url).catch(() => {})
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    }
  }

  const handleOpenInNewTab = () => {
    if (typeof window !== 'undefined') {
      window.open(`/b/${boardElement.content.childBoardId}`, '_blank')
    }
  }

  return (
    <aside
      ref={sidebarRef}
      className="ui-chrome ui-chrome-fill w-[72px] bg-[#f4f5f7] border-r border-[#e2e5e9] flex flex-col items-center py-2.5 z-40 select-none relative"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top: Back arrow to return to standard tools */}
      <button
        onClick={onBack}
        title="Back to tools"
        className="w-10 h-10 flex items-center justify-center rounded-lg text-[#5a6474] hover:text-[#181f2c] hover:bg-black/5 transition-colors cursor-pointer mb-2"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>

      {/* Color Swatch Button */}
      <div className="flex flex-col items-center mb-3">
        <button
          onClick={() => setActiveMenu(activeMenu === 'color' ? null : 'color')}
          title="Change Color"
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            activeMenu === 'color' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
          }`}
        >
          <div
            style={{ backgroundColor: currentColor }}
            className="w-7 h-7 rounded-lg shadow-xs border border-black/10"
          />
        </button>
        <span className="text-[11px] font-medium text-[#5a6474] mt-1">Color</span>
      </div>

      {/* Icon Button */}
      <div className="flex flex-col items-center mb-3">
        <button
          onClick={() => setActiveMenu(activeMenu === 'icon' ? null : 'icon')}
          title="Change Icon"
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            activeMenu === 'icon' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
          }`}
        >
          <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
            <CurrentIcon className="w-4 h-4" />
          </div>
        </button>
        <span className="text-[11px] font-medium text-[#5a6474] mt-1">Icon</span>
      </div>

      {/* Rename Button [A] */}
      <div className="flex flex-col items-center mb-3">
        <button
          onClick={() => {
            setActiveMenu(null)
            if (onStartRename) {
              onStartRename()
            } else {
              const newName = window.prompt('Rename board:', boardElement.content.title)
              if (newName && newName.trim()) {
                renameBoard(boardElement.content.childBoardId, newName.trim())
                updateElement(boardElement.id, {
                  content: {
                    ...boardElement.content,
                    title: newName.trim(),
                  },
                })
              }
            }
          }}
          title="Rename Board"
          className="w-11 h-11 rounded-xl flex items-center justify-center hover:bg-black/5 transition-all cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg border-2 border-[#475569] flex items-center justify-center text-[#475569] font-bold text-xs">
            A
          </div>
        </button>
        <span className="text-[11px] font-medium text-[#5a6474] mt-1">Rename</span>
      </div>

      {/* Three Dots Button (...) */}
      <div className="flex flex-col items-center mb-2">
        <button
          onClick={() => setActiveMenu(activeMenu === 'menu' ? null : 'menu')}
          title="More Options"
          className={`w-11 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
            activeMenu === 'menu' ? 'bg-[#d8dce2] text-black' : 'text-[#475569] hover:bg-black/5'
          }`}
        >
          <div className="flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
          </div>
        </button>
      </div>

      {/* ----------------- Popover Menus (Appearing on the right) ----------------- */}

      {/* Color Palette Popover */}
      {activeMenu === 'color' && (
        <div
          ref={menuRef}
          onClick={(e) => e.stopPropagation()}
          className="absolute left-[78px] top-12 w-[252px] bg-white rounded-xl shadow-xl border border-[#e2e5e9] p-3 z-50 animate-in fade-in slide-in-from-left-2 duration-150 select-none"
        >
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Select Color
          </div>
          <div className="grid grid-cols-4 gap-2">
            {PRESET_COLORS.map((col) => (
              <button
                key={col.hex}
                onClick={() => handleSelectColor(col.hex)}
                style={{ backgroundColor: col.hex }}
                title={col.name}
                className={`w-full h-9 rounded-lg transition-transform hover:scale-105 cursor-pointer flex items-center justify-center border border-black/15 ${
                  currentColor.toLowerCase() === col.hex.toLowerCase() ? 'ring-2 ring-blue-500 scale-105' : ''
                }`}
              >
                {currentColor.toLowerCase() === col.hex.toLowerCase() && (
                  <Check
                    className={`w-4 h-4 ${
                      isDarkHex(col.hex) ? 'text-white drop-shadow-xs' : 'text-gray-800'
                    }`}
                  />
                )}
              </button>
            ))}
          </div>
          <CustomColorPicker
            color={currentColor}
            onChange={(hex) => handleSelectColor(hex, false)}
          />
        </div>
      )}

      {/* Icon Picker Popover */}
      {activeMenu === 'icon' && (
        <div
          ref={menuRef}
          className="absolute left-[78px] top-24 w-52 bg-white rounded-xl shadow-xl border border-[#e2e5e9] p-3 z-50 animate-in fade-in slide-in-from-left-2 duration-150 select-none"
        >
          <div className="text-[11px] font-bold text-[#64748b] uppercase tracking-wider mb-2">
            Board Icon
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Object.entries(BOARD_ICON_MAP).map(([key, IconComp]) => (
              <button
                key={key}
                onClick={() => handleSelectIcon(key)}
                title={key}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                  currentIconName === key
                    ? 'bg-blue-50 text-blue-600 ring-2 ring-blue-500'
                    : 'text-[#475569] hover:bg-gray-100 hover:text-black'
                }`}
              >
                <IconComp className="w-4 h-4" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Three Dots Context Menu Popover */}
      {activeMenu === 'menu' && (
        <div
          ref={menuRef}
          className="absolute left-[78px] top-32 w-64 bg-white rounded-xl shadow-2xl border border-[#e2e5e9] py-1.5 z-50 animate-in fade-in slide-in-from-left-2 duration-150 text-[13px] text-[#334155] select-none"
        >
          <button
            onClick={() => {
              setActiveMenu(null)
              handleOpenInNewTab()
            }}
            className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Open in New Tab</span>
            <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
          </button>

          <button
            onClick={() => {
              setActiveMenu(null)
              alert(`Shortcut to "${boardElement.content.title}" created.`)
            }}
            className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Create a Shortcut to This Board</span>
            <Bookmark className="w-3.5 h-3.5 text-gray-400" />
          </button>

          <button
            onClick={() => {
              handleCopyLink()
            }}
            className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>{copiedLink ? 'Link Copied!' : 'Copy a Link to This Board'}</span>
            <LinkIcon className="w-3.5 h-3.5 text-gray-400" />
          </button>

          <button
            onClick={() => {
              setActiveMenu(null)
              alert(`Board "${boardElement.content.title}" converted to reusable template.`)
            }}
            className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Convert to Template</span>
            <Layout className="w-3.5 h-3.5 text-gray-400" />
          </button>

          <div className="h-[1px] bg-gray-100 my-1" />

          <button
            onClick={() => {
              setIsLocked(!isLocked)
              setActiveMenu(null)
            }}
            className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>{isLocked ? 'Unlock Position' : 'Lock Position'}</span>
            {isLocked ? <Unlock className="w-3.5 h-3.5 text-gray-400" /> : <Lock className="w-3.5 h-3.5 text-gray-400" />}
          </button>

          <div className="h-[1px] bg-gray-100 my-1" />

          <button
            onClick={() => {
              updateZIndex(boardElement.id, 'bringToFront')
              setActiveMenu(null)
            }}
            className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Bring to Front</span>
            <ArrowUp className="w-3.5 h-3.5 text-gray-400" />
          </button>

          <button
            onClick={() => {
              updateZIndex(boardElement.id, 'sendToBack')
              setActiveMenu(null)
            }}
            className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span>Send to Back</span>
            <ArrowDown className="w-3.5 h-3.5 text-gray-400" />
          </button>

          <div className="h-[1px] bg-gray-100 my-1" />

          {/* Created by info */}
          <div className="px-4 py-2 flex items-center space-x-2.5 text-xs text-[#64748b] bg-gray-50/50">
            <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
              SM
            </div>
            <div className="truncate">
              <div>Created by you</div>
              <div className="text-[10px] text-gray-400">Just now</div>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
