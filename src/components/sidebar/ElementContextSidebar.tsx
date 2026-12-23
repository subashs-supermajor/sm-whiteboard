'use client'

import React, { useState, useRef, useEffect } from 'react'
import { CanvasElement, NoteElement, ImageElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { saveImageBlob } from '@/lib/imageStorage'
import { CustomColorPicker, isDarkHex } from './CustomColorPicker'
import { ImageEditorOverlay, type ImageEditorMode } from '@/components/elements/ImageEditorOverlay'
import { EmojiReactionPicker } from '@/components/elements/EmojiReactionPicker'
import {
  ArrowLeft,
  Tag,
  Smile,
  MessageSquarePlus,
  PenTool,
  Crop,
  ImageIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  MoreHorizontal,
  Copy,
  Trash2,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  Check,
  ExternalLink,
  Upload,
  Link as LinkIcon,
  RotateCcw,
  Info,
  Edit3,
  FileText,
  Download,
} from 'lucide-react'

interface ElementContextSidebarProps {
  element: CanvasElement
  onBack: () => void
}

const NOTE_COLORS = [
  { name: 'Cream Yellow', hex: '#fffde6' },
  { name: 'Soft Green', hex: '#eaf7ed' },
  { name: 'Sky Blue', hex: '#e8f2fe' },
  { name: 'Mauve Pink', hex: '#fbe8ec' },
  { name: 'Lavender Purple', hex: '#f3e8ff' },
  { name: 'Warm Peach', hex: '#ffedd5' },
  { name: 'Mint Teal', hex: '#d1fae5' },
  { name: 'Powder Cyan', hex: '#cffafe' },
  { name: 'Buttercup', hex: '#fef08a' },
  { name: 'Coral Rose', hex: '#fecdd3' },
  { name: 'Periwinkle', hex: '#c7d2fe' },
  { name: 'Apricot', hex: '#fed7aa' },
  { name: 'Clean White', hex: '#ffffff' },
  { name: 'Slate Gray', hex: '#f1f5f9' },
  { name: 'Charcoal Dark', hex: '#1e293b' },
  { name: 'Obsidian', hex: '#2c2c2c' },
]

export const IMAGE_BACKGROUND_COLORS = [
  { name: 'Transparent', hex: 'transparent' },
  { name: 'White Frame', hex: '#ffffff' },
  { name: 'Soft Gray', hex: '#f8fafc' },
  { name: 'Cream Accent', hex: '#fffde6' },
  { name: 'Soft Green', hex: '#eaf7ed' },
  { name: 'Blue Accent', hex: '#e8f2fe' },
  { name: 'Mauve Accent', hex: '#fbe8ec' },
  { name: 'Lavender', hex: '#f3e8ff' },
  { name: 'Warm Peach', hex: '#ffedd5' },
  { name: 'Mint Teal', hex: '#d1fae5' },
  { name: 'Powder Cyan', hex: '#cffafe' },
  { name: 'Buttercup', hex: '#fef08a' },
  { name: 'Coral Rose', hex: '#fecdd3' },
  { name: 'Periwinkle', hex: '#c7d2fe' },
  { name: 'Dark Slate', hex: '#1e293b' },
  { name: 'Deep Navy', hex: '#0f172a' },
]

export const QUICK_REACTIONS = ['❤️', '👍', '🔥', '😍', '💡', '🚀', '🎉']

export const PRESET_LABELS = [
  { text: 'In Progress', color: '#f59e0b' },
  { text: 'Approved', color: '#10b981' },
  { text: 'In Review', color: '#3b82f6' },
  { text: 'Urgent', color: '#ef4444' },
  { text: 'Ideas', color: '#8b5cf6' },
]

export function ElementContextSidebar({ element, onBack }: ElementContextSidebarProps) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const deleteElement = useCanvasStore((s) => s.deleteElement)
  const duplicateElement = useCanvasStore((s) => s.duplicateElement)
  const updateZIndex = useCanvasStore((s) => s.updateZIndex)
  const canEdit = useCanvasStore((s) => s.canCurrentUserEdit())
  const setDrawingMode = useCanvasStore((s) => s.setDrawingMode)
  const startCommentDraft = useCanvasStore((s) => s.startCommentDraft)
  const panX = useCanvasStore((s) => s.panX)
  const panY = useCanvasStore((s) => s.panY)
  const zoom = useCanvasStore((s) => s.zoom)

  const [activeMenu, setActiveMenu] = useState<
    'color' | 'labels' | 'reactions' | 'comment' | 'edit' | 'background' | 'caption' | 'fileinfo' | 'title' | 'textstyle' | 'link' | 'more' | null
  >(null)

  const [textStyleMode, setTextStyleMode] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [captionInput, setCaptionInput] = useState('')
  const [linkInput, setLinkInput] = useState('')
  const [sectionTitleInput, setSectionTitleInput] = useState('')
  const [descriptionInput, setDescriptionInput] = useState('')
  const [copiedLink, setCopiedLink] = useState(false)
  const [isReplacingImage, setIsReplacingImage] = useState(false)
  // Full-screen image editor (Edit: crop/rotate/flip, Background: remove background)
  const [editorMode, setEditorMode] = useState<ImageEditorMode | null>(null)

  const sidebarRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isImage = element.type === 'image'
  const isVideo = element.type === 'video'
  const isNote = element.type === 'note'

  // Read synced values from element and element.content
  const content = (element.content || {}) as any
  const isLocked = Boolean(element.locked || content.locked)
  const activeLabels: string[] = Array.isArray(content.labels) ? content.labels : []
  const activeReactions: string[] = Array.isArray(content.reactions) ? content.reactions : []
  const comments: Array<{ id: string; text: string; author?: string; createdAt?: number }> = Array.isArray(
    content.comments
  )
    ? content.comments
    : []

  // Extract current color / background
  const currentColor = (() => {
    if (isNote) {
      return (element as NoteElement).content.backgroundColor || '#ffffff'
    }
    return content.backgroundColor || content.color || 'transparent'
  })()

  // Initialize caption, title, and description on element change
  useEffect(() => {
    setCaptionInput(content.caption || '')
    setSectionTitleInput(content.title || '')
    setDescriptionInput(content.description || '')
    setLinkInput(content.captionLink || '')
  }, [element.id, isImage, isVideo, content.caption, content.title, content.description, content.captionLink])

  // Automatically switch into textStyleMode when user focuses/edits caption on the card
  useEffect(() => {
    const handleCaptionEditingStart = (e: Event) => {
      const { elementId } = (e as CustomEvent).detail || {}
      if (elementId === element.id) {
        setTextStyleMode(true)
        setActiveMenu(null)
      }
    }
    window.addEventListener('caption-editing-start', handleCaptionEditingStart)
    return () => window.removeEventListener('caption-editing-start', handleCaptionEditingStart)
  }, [element.id])

  // Close menus when clicking outside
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

  // --- Handlers ---

  const handleSelectColor = (hex: string, closeMenu = true) => {
    if (!canEdit) return
    if (isNote) {
      updateElement(element.id, {
        content: {
          ...element.content,
          backgroundColor: hex,
          textColor: isDarkHex(hex) ? '#ffffff' : '#181f2c',
        },
      } as any)
    } else {
      updateElement(element.id, {
        content: {
          ...element.content,
          backgroundColor: hex,
        },
      } as any)
    }
    if (closeMenu) setActiveMenu(null)
  }

  const handleToggleReaction = (emoji: string) => {
    if (!canEdit) return
    const nextReactions = activeReactions.includes(emoji)
      ? activeReactions.filter((e) => e !== emoji)
      : [...activeReactions, emoji]
    updateElement(element.id, {
      content: {
        ...element.content,
        reactions: nextReactions,
      },
    } as any)
  }

  const handleToggleLabel = (labelText: string) => {
    if (!canEdit) return
    const nextLabels = activeLabels.includes(labelText)
      ? activeLabels.filter((l) => l !== labelText)
      : [...activeLabels, labelText]
    updateElement(element.id, {
      content: {
        ...element.content,
        labels: nextLabels,
      },
    } as any)
  }

  const handleAddComment = () => {
    if (!canEdit || !commentText.trim()) return
    const newCommentItem = {
      id: `comment-${Date.now()}`,
      text: commentText.trim(),
      author: 'You',
      createdAt: Date.now(),
    }
    updateElement(element.id, {
      content: {
        ...element.content,
        comments: [...comments, newCommentItem],
      },
    } as any)
    setCommentText('')
  }

  const handleDeleteComment = (commentId: string) => {
    if (!canEdit) return
    updateElement(element.id, {
      content: {
        ...element.content,
        comments: comments.filter((c) => c.id !== commentId),
      },
    } as any)
  }

  const handlePinCommentOnCanvas = () => {
    startCommentDraft(element.x + element.width + 16, element.y + 16, element.id)
    setActiveMenu(null)
  }

  const handleDrawOn = () => {
    setDrawingMode(true)
    setActiveMenu(null)
  }

  const handleSaveSectionTitle = () => {
    if (!canEdit) return
    updateElement(element.id, {
      content: {
        ...element.content,
        title: sectionTitleInput.trim(),
      },
    } as any)
    setActiveMenu(null)
  }

  const handleSaveFileInfo = () => {
    if (!canEdit) return
    updateElement(element.id, {
      content: {
        ...element.content,
        title: sectionTitleInput.trim(),
        description: descriptionInput.trim(),
        showCaption: true,
      },
    } as any)
    setActiveMenu(null)
  }

  const handleCaptionClick = () => {
    if (!canEdit) return
    updateElement(element.id, {
      content: {
        ...element.content,
        showCaption: true,
      },
    } as any)
    setTextStyleMode(true)
    setActiveMenu(null)
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('focus-image-caption', { detail: { elementId: element.id } }))
    }, 50)
  }

  const handleSaveCaption = () => {
    if (!canEdit) return
    updateElement(element.id, {
      content: {
        ...element.content,
        caption: captionInput.trim(),
      },
    } as any)
    setActiveMenu(null)
  }

  const handleClearCaption = () => {
    if (!canEdit) return
    updateElement(element.id, {
      content: {
        ...element.content,
        caption: '',
      },
    } as any)
    setCaptionInput('')
    setActiveMenu(null)
  }

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !canEdit) return
    setIsReplacingImage(true)
    try {
      const { assetId, objectUrl, width, height, aspectRatio } = await saveImageBlob(file)
      const computedHeight = Math.round(element.width / (aspectRatio || 1)) + 40
      updateElement(element.id, {
        height: Math.max(120, computedHeight),
        content: {
          ...element.content,
          assetId,
          imageUrl: objectUrl,
          originalWidth: width,
          originalHeight: height,
          aspectRatio,
          caption: content.caption || '',
        },
      } as any)
      setActiveMenu(null)
    } catch (err) {
      console.error('Failed to replace image', err)
    } finally {
      setIsReplacingImage(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleResetAspectRatio = () => {
    if (!canEdit || !content.aspectRatio) return
    const naturalHeight =
      Math.round(element.width / content.aspectRatio) + (content.caption && !content.backgroundRemoved ? 40 : 0)
    updateElement(element.id, {
      height: Math.max(100, naturalHeight),
    })
    setActiveMenu(null)
  }

  const handleToggleLock = () => {
    if (!canEdit) return
    const nextLocked = !isLocked
    updateElement(element.id, {
      locked: nextLocked,
      content: {
        ...element.content,
        locked: nextLocked,
      },
    } as any)
    setActiveMenu(null)
  }

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${window.location.pathname}?element=${element.id}`
      navigator.clipboard.writeText(url).catch(() => {})
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    }
  }

  return (
    <aside
      ref={sidebarRef}
      className="ui-chrome ui-chrome-fill w-[72px] bg-[#f4f5f7] border-r border-[#e2e5e9] flex flex-col items-center py-2 z-30 select-none relative overflow-y-auto overflow-x-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Hidden file input for Image replacement */}
      {isImage && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageFileChange}
          className="hidden"
        />
      )}

      {textStyleMode ? (
        /* TEXT STYLE TOOLBAR (IMAGE 3) */
        <div className="flex flex-col items-center w-full">
          {/* Top: Back arrow to return to standard element tools */}
          <button
            onClick={() => {
              setTextStyleMode(false)
              setActiveMenu(null)
            }}
            title="Back to element tools"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#5a6474] hover:text-[#181f2c] hover:bg-black/5 transition-colors cursor-pointer mb-2 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {/* Text Style: [T 🌈] with 'Text style' label underneath */}
          <div className="flex flex-col items-center mb-3 shrink-0">
            <button
              onClick={() => setActiveMenu(activeMenu === 'textstyle' ? null : 'textstyle')}
              title="Text style"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer relative ${
                activeMenu === 'textstyle' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-[#e2e5e9] flex items-center justify-center relative">
                <span className="font-serif font-bold text-[18px] text-[#334155] leading-none">T</span>
                {/* Rainbow gradient dot badge at bottom-right */}
                <div
                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border border-white shadow-xs"
                  style={{
                    background: 'conic-gradient(from 0deg, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)',
                  }}
                />
              </div>
            </button>
            <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">Text style</span>
          </div>

          {/* Bold: B */}
          <div className="flex flex-col items-center mb-3 shrink-0">
            <button
              onClick={() => {
                if (!canEdit) return
                updateElement(element.id, {
                  content: {
                    ...element.content,
                    captionBold: !content.captionBold,
                  },
                } as any)
              }}
              title="Bold"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                content.captionBold
                  ? 'ring-2 ring-blue-500 bg-white shadow-xs text-blue-600 font-extrabold'
                  : 'text-[#334155] hover:bg-black/5 font-bold'
              }`}
            >
              <span className="text-[20px] leading-none font-bold">B</span>
            </button>
          </div>

          {/* Italic: I */}
          <div className="flex flex-col items-center mb-3 shrink-0">
            <button
              onClick={() => {
                if (!canEdit) return
                updateElement(element.id, {
                  content: {
                    ...element.content,
                    captionItalic: !content.captionItalic,
                  },
                } as any)
              }}
              title="Italic"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                content.captionItalic
                  ? 'ring-2 ring-blue-500 bg-white shadow-xs text-blue-600'
                  : 'text-[#334155] hover:bg-black/5'
              }`}
            >
              <span className="text-[20px] leading-none italic font-serif font-bold">I</span>
            </button>
          </div>

          {/* Strikethrough: S */}
          <div className="flex flex-col items-center mb-3 shrink-0">
            <button
              onClick={() => {
                if (!canEdit) return
                updateElement(element.id, {
                  content: {
                    ...element.content,
                    captionStrike: !content.captionStrike,
                  },
                } as any)
              }}
              title="Strikethrough"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                content.captionStrike
                  ? 'ring-2 ring-blue-500 bg-white shadow-xs text-blue-600'
                  : 'text-[#334155] hover:bg-black/5'
              }`}
            >
              <span className="text-[20px] leading-none line-through font-bold">S</span>
            </button>
          </div>

          {/* Underline: U */}
          <div className="flex flex-col items-center mb-3 shrink-0">
            <button
              onClick={() => {
                if (!canEdit) return
                updateElement(element.id, {
                  content: {
                    ...element.content,
                    captionUnderline: !content.captionUnderline,
                  },
                } as any)
              }}
              title="Underline"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                content.captionUnderline
                  ? 'ring-2 ring-blue-500 bg-white shadow-xs text-blue-600'
                  : 'text-[#334155] hover:bg-black/5'
              }`}
            >
              <span className="text-[20px] leading-none underline font-bold">U</span>
            </button>
          </div>

          {/* Link: 🔗 */}
          <div className="flex flex-col items-center mb-3 shrink-0">
            <button
              onClick={() => setActiveMenu(activeMenu === 'link' ? null : 'link')}
              title="Link"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer relative ${
                activeMenu === 'link' || Boolean(content.captionLink)
                  ? 'ring-2 ring-blue-500 bg-white shadow-xs text-blue-600'
                  : 'text-[#5a6474] hover:bg-black/5'
              }`}
            >
              <LinkIcon className="w-5 h-5 rotate-45" />
            </button>
          </div>

          {/* Alignment: ☰ */}
          <div className="flex flex-col items-center mb-3 shrink-0">
            <button
              onClick={() => {
                if (!canEdit) return
                const currentAlign = content.captionAlign || 'left'
                const nextAlign = currentAlign === 'left' ? 'center' : currentAlign === 'center' ? 'right' : 'left'
                updateElement(element.id, {
                  content: {
                    ...element.content,
                    captionAlign: nextAlign,
                  },
                } as any)
              }}
              title={`Alignment: ${content.captionAlign || 'left'}`}
              className="w-11 h-11 rounded-xl flex items-center justify-center text-[#5a6474] hover:bg-black/5 transition-all cursor-pointer"
            >
              {content.captionAlign === 'center' ? (
                <AlignCenter className="w-5 h-5" />
              ) : content.captionAlign === 'right' ? (
                <AlignRight className="w-5 h-5" />
              ) : (
                <AlignLeft className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      ) : (
        /* NORMAL ELEMENT PALETTE */
        <>
          {/* Top: Back arrow to return to standard tools palette */}
          <button
            onClick={onBack}
            title="Back to tools"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#5a6474] hover:text-[#181f2c] hover:bg-black/5 transition-colors cursor-pointer mb-1 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

      {/* Section Name display and edit pill for Image and Video */}
      {/* {(isImage || isVideo) && (
        <div className="flex flex-col items-center mb-2 px-1 w-full shrink-0">
          <button
            onClick={() => {
              setSectionTitleInput(content.title || '')
              setActiveMenu(activeMenu === 'title' ? null : 'title')
            }}
            title="Click to edit section name"
            className="w-[62px] py-1 px-1 rounded-md text-[10.5px] font-semibold text-milanote-dark bg-white border border-[#d2d5d9] hover:border-blue-500 shadow-2xs truncate text-center cursor-pointer flex items-center justify-center gap-1 group/title transition-colors"
          >
            <span className="truncate">{content.title || (isImage ? 'Image' : 'Video')}</span>
            <Edit3 className="w-2.5 h-2.5 text-gray-400 group-hover/title:text-blue-500 shrink-0" />
          </button>
        </div>
      )} */}

      {/* 1. Color Button (Notes and general elements) */}
      <div className="flex flex-col items-center mb-2.5 shrink-0">
        <button
          onClick={() => setActiveMenu(activeMenu === 'color' ? null : 'color')}
          title="Change Color"
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            activeMenu === 'color' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
          }`}
        >
          <div
            style={{ backgroundColor: currentColor }}
            className="w-7 h-7 rounded-lg shadow-xs border border-black/15 flex items-center justify-center"
          >
            {currentColor === 'transparent' && <span className="text-[10px] text-gray-400 font-bold">∅</span>}
          </div>
        </button>
        <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">Color</span>
      </div>

      {/* 2. Labels Button */}
      <div className="flex flex-col items-center mb-2.5 shrink-0">
        <button
          onClick={() => setActiveMenu(activeMenu === 'labels' ? null : 'labels')}
          title="Labels"
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer relative ${
            activeMenu === 'labels' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
          }`}
        >
          <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
            <Tag className="w-4 h-4" />
          </div>
          {activeLabels.length > 0 && (
            <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-blue-600 rounded-full" />
          )}
        </button>
        <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">Labels</span>
      </div>

      {/* 3. Reactions Button */}
      <div className="flex flex-col items-center mb-2.5 shrink-0">
        <button
          onClick={() => setActiveMenu(activeMenu === 'reactions' ? null : 'reactions')}
          title="Reactions"
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer relative ${
            activeMenu === 'reactions' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
          }`}
        >
          <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
            <Smile className="w-4 h-4" />
          </div>
          {activeReactions.length > 0 && (
            <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-blue-600 rounded-full" />
          )}
        </button>
        <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">Reactions</span>
      </div>

      {/* 4. Comment Button */}
      <div className="flex flex-col items-center mb-2.5 shrink-0">
        <button
          onClick={() => {
            startCommentDraft(element.x + element.width + 16, element.y + 16, element.id)
            setActiveMenu(null)
          }}
          title="Comment (automatically pins to this card)"
          className="w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer hover:bg-black/5 relative"
        >
          <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
            <MessageSquarePlus className="w-4 h-4" />
          </div>
          {comments.length > 0 && (
            <span className="absolute top-1 right-1 px-1 min-w-[14px] h-3.5 bg-blue-600 text-[9px] text-white font-bold rounded-full flex items-center justify-center">
              {comments.length}
            </span>
          )}
        </button>
        <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">Comment</span>
      </div>

      {/* Image-Specific Tools: Draw on, Edit, Background, Caption */}
      {isImage && (
        <>
          {/* 5. Draw on Button */}
          <div className="flex flex-col items-center mb-2.5 shrink-0">
            <button
              onClick={handleDrawOn}
              title="Draw / sketch on canvas"
              className="w-11 h-11 rounded-xl flex items-center justify-center hover:bg-black/5 transition-all cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
                <PenTool className="w-4 h-4" />
              </div>
            </button>
            <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">Draw on</span>
          </div>

          {/* 6. Edit Button */}
          <div className="flex flex-col items-center mb-2.5 shrink-0">
            <button
              onClick={() => {
                setActiveMenu(null)
                setEditorMode('edit')
              }}
              disabled={!canEdit}
              title="Edit image: crop, rotate, flip"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 ${
                editorMode === 'edit' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
              }`}
            >
              <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
                <Crop className="w-4 h-4" />
              </div>
            </button>
            <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">Edit</span>
          </div>

          {/* 7. Background Button */}
          <div className="flex flex-col items-center mb-2.5 shrink-0">
            <button
              onClick={() => {
                setActiveMenu(null)
                setEditorMode('background')
              }}
              disabled={!canEdit}
              title="Remove the image background"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 ${
                editorMode === 'background' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
              }`}
            >
              <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
                <ImageIcon className="w-4 h-4" />
              </div>
            </button>
            <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">Background</span>
          </div>
        </>
      )}

      {/* Media Tools for both Image and Video: Caption and File info */}
      {(isImage || isVideo) && (
        <>
          {/* Caption Button */}
          <div className="flex flex-col items-center mb-2.5 shrink-0">
            <button
              onClick={handleCaptionClick}
              title="Add or edit caption"
              className="w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer relative hover:bg-black/5"
            >
              <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
                <AlignLeft className="w-4 h-4" />
              </div>
              {Boolean(content.caption || content.showCaption) && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-blue-600 rounded-full" />
              )}
            </button>
            <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">Caption</span>
          </div>

          {/* File info Button */}
          <div className="flex flex-col items-center mb-2.5 shrink-0">
            <button
              onClick={() => setActiveMenu(activeMenu === 'fileinfo' ? null : 'fileinfo')}
              title="File info and description"
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer relative ${
                activeMenu === 'fileinfo' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
              }`}
            >
              <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
                <Info className="w-4 h-4" />
              </div>
              {Boolean(content.description) && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-blue-600 rounded-full" />
              )}
            </button>
            <span className="text-[11px] font-medium text-[#5a6474] mt-0.5">File info</span>
          </div>
        </>
      )}

      {/* 9 (or 5 for Note): More (•••) Action Button - NOTE: No text displayed below per user request */}
      <div className="flex flex-col items-center mb-2 shrink-0">
        <button
          onClick={() => setActiveMenu(activeMenu === 'more' ? null : 'more')}
          title="More actions"
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            activeMenu === 'more' ? 'ring-2 ring-blue-500 bg-white shadow-xs' : 'hover:bg-black/5'
          }`}
        >
          <div className="w-7 h-7 rounded-lg bg-[#e2e5e9] flex items-center justify-center text-[#475569]">
            <MoreHorizontal className="w-4 h-4" />
          </div>
        </button>
      </div>
      </>
      )}

      {/* Popover: Reactions (Full Milanote Emoji Picker) */}
      {activeMenu === 'reactions' && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            left: '80px',
            top: '70px',
          }}
          className="z-50 animate-in fade-in zoom-in-95 duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          <EmojiReactionPicker
            activeReactions={activeReactions}
            onSelectEmoji={handleToggleReaction}
          />
        </div>
      )}

      {/* Popover: Edit Section Name */}
      {activeMenu === 'title' && (isImage || isVideo) && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            left: '80px',
            top: '40px',
            width: '260px',
            zIndex: 60,
          }}
          className="bg-white rounded-xl shadow-2xl border border-gray-200 p-3 text-[#181f2c] animate-in fade-in zoom-in-95 duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">
            Section Name
          </div>
          <input
            type="text"
            autoFocus
            placeholder={isImage ? 'Image title...' : 'Video title...'}
            value={sectionTitleInput}
            onChange={(e) => setSectionTitleInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveSectionTitle()
              if (e.key === 'Escape') setActiveMenu(null)
            }}
            className="w-full text-[12px] px-2.5 py-1.5 border border-gray-300 rounded-lg outline-none focus:border-blue-500 mb-2.5"
          />
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setActiveMenu(null)}
              className="px-2.5 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveSectionTitle}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* Popover: Text Style (Size and Color) */}
      {activeMenu === 'textstyle' && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            left: '80px',
            top: '70px',
            width: '240px',
            zIndex: 60,
          }}
          className="bg-white rounded-xl shadow-2xl border border-gray-200 p-3 text-[#181f2c] animate-in fade-in zoom-in-95 duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-[11px] font-bold text-gray-500 mb-2 uppercase tracking-wider">
            Text Style
          </div>
          <div className="space-y-1 mb-3">
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">Size</div>
            <div className="grid grid-cols-3 gap-1 bg-gray-100 p-0.5 rounded-lg text-xs">
              {[
                { id: 'small', label: 'Small' },
                { id: 'medium', label: 'Normal' },
                { id: 'large', label: 'Large' },
              ].map((s) => {
                const isSelected = (content.captionSize || 'medium') === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      if (!canEdit) return
                      updateElement(element.id, {
                        content: {
                          ...element.content,
                          captionSize: s.id,
                        },
                      } as any)
                    }}
                    className={`py-1 rounded text-center font-medium cursor-pointer transition-colors ${
                      isSelected ? 'bg-white shadow-xs text-blue-600 font-semibold' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {s.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Color</div>
            <div className="grid grid-cols-5 gap-1.5">
              {[
                { name: 'Dark Slate', hex: '#181f2c' },
                { name: 'Muted Gray', hex: '#64748b' },
                { name: 'Red', hex: '#ef4444' },
                { name: 'Orange', hex: '#f97316' },
                { name: 'Amber', hex: '#f59e0b' },
                { name: 'Green', hex: '#10b981' },
                { name: 'Blue', hex: '#3b82f6' },
                { name: 'Indigo', hex: '#6366f1' },
                { name: 'Purple', hex: '#8b5cf6' },
                { name: 'Pink', hex: '#ec4899' },
              ].map((col) => {
                const isSelected = (content.captionTextColor || '#181f2c') === col.hex
                return (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => {
                      if (!canEdit) return
                      updateElement(element.id, {
                        content: {
                          ...element.content,
                          captionTextColor: col.hex,
                        },
                      } as any)
                    }}
                    style={{ backgroundColor: col.hex }}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 cursor-pointer shadow-xs ${
                      isSelected ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                    }`}
                    title={col.name}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Popover: Link */}
      {activeMenu === 'link' && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            left: '80px',
            top: '240px',
            width: '260px',
            zIndex: 60,
          }}
          className="bg-white rounded-xl shadow-2xl border border-gray-200 p-3 text-[#181f2c] animate-in fade-in zoom-in-95 duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-[11px] font-bold text-gray-500 mb-2 uppercase tracking-wider flex items-center gap-1.5">
            <LinkIcon className="w-3.5 h-3.5 text-blue-600" />
            Add Link
          </div>
          <input
            type="text"
            autoFocus
            placeholder="https://example.com"
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (!canEdit) return
                updateElement(element.id, {
                  content: {
                    ...element.content,
                    captionLink: linkInput.trim(),
                  },
                } as any)
                setActiveMenu(null)
              }
              if (e.key === 'Escape') setActiveMenu(null)
            }}
            className="w-full text-xs p-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500 mb-2 font-mono"
          />
          <div className="flex justify-between items-center">
            {content.captionLink ? (
              <button
                type="button"
                onClick={() => {
                  if (!canEdit) return
                  updateElement(element.id, {
                    content: {
                      ...element.content,
                      captionLink: '',
                    },
                  } as any)
                  setLinkInput('')
                  setActiveMenu(null)
                }}
                className="text-xs text-red-600 hover:text-red-700 cursor-pointer"
              >
                Remove link
              </button>
            ) : (
              <div />
            )}
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setActiveMenu(null)}
                className="px-2.5 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canEdit) return
                  updateElement(element.id, {
                    content: {
                      ...element.content,
                      captionLink: linkInput.trim(),
                    },
                  } as any)
                  setActiveMenu(null)
                }}
                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popover: File Info & Description anchored beside left sidebar */}
      {activeMenu === 'fileinfo' && (isImage || isVideo) && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            left: '80px',
            top: '200px',
            width: '290px',
            zIndex: 60,
          }}
          className="bg-white rounded-xl shadow-2xl border border-gray-200 p-3.5 text-[#181f2c] animate-in fade-in zoom-in-95 duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-blue-600" />
              File Info & Description
            </span>
          </div>

          {/* Section / File Name */}
          <div className="mb-2.5">
            <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block mb-1">
              {isImage ? 'Image Name' : 'Video Name'}
            </label>
            <input
              type="text"
              placeholder={isImage ? 'Image title...' : 'Video title...'}
              value={sectionTitleInput}
              onChange={(e) => setSectionTitleInput(e.target.value)}
              className="w-full text-[12px] px-2.5 py-1.5 border border-gray-300 rounded-lg outline-none focus:border-blue-500"
            />
          </div>

          {/* Description */}
          <div className="mb-2.5">
            <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block mb-1">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Add description or notes about this file..."
              value={descriptionInput}
              onChange={(e) => setDescriptionInput(e.target.value)}
              className="w-full text-[12px] p-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500 resize-none"
            />
          </div>

          {/* File Metadata Summary */}
          <div className="bg-gray-50 rounded-lg p-2 mb-3 text-[11px] space-y-1 text-gray-600 border border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-400">Type</span>
              <span className="font-medium text-gray-700">{isImage ? 'Image' : 'Video'}</span>
            </div>
            {isImage && content.originalWidth && content.originalHeight && (
              <div className="flex justify-between">
                <span className="text-gray-400">Dimensions</span>
                <span className="font-medium text-gray-700">{content.originalWidth} × {content.originalHeight}px</span>
              </div>
            )}
            {content.assetId && (
              <div className="flex justify-between">
                <span className="text-gray-400">Storage</span>
                <span className="font-medium text-gray-700">Device Local Asset</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setActiveMenu(null)}
              className="px-2.5 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveFileInfo}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer transition-colors"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* Popovers anchored to sidebar (Color, Labels, Comment, Edit, Background, More) */}
      {activeMenu && activeMenu !== 'reactions' && activeMenu !== 'caption' && activeMenu !== 'title' && activeMenu !== 'fileinfo' && activeMenu !== 'textstyle' && activeMenu !== 'link' && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            left: '80px',
            top: '80px',
          }}
          className="bg-white rounded-xl shadow-xl border border-gray-200 p-3 z-50 text-[#181f2c] min-w-[220px] max-w-[280px] animate-in fade-in duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Color Menu */}
          {activeMenu === 'color' && (
            <div className="w-[228px]">
              <div className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">
                Select Color
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(isImage ? IMAGE_BACKGROUND_COLORS : NOTE_COLORS).map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => handleSelectColor(c.hex)}
                    title={c.name}
                    className="w-full h-9 rounded-lg border border-black/15 flex items-center justify-center hover:scale-105 transition-transform cursor-pointer relative"
                    style={{ backgroundColor: c.hex }}
                  >
                    {c.hex === 'transparent' && currentColor !== 'transparent' && (
                      <span className="text-[11px] text-gray-400 font-bold">∅</span>
                    )}
                    {currentColor.toLowerCase() === c.hex.toLowerCase() && (
                      <Check
                        className={`w-4 h-4 ${
                          isDarkHex(c.hex) ? 'text-white' : 'text-gray-800'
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

          {/* Labels Menu */}
          {activeMenu === 'labels' && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">
                Labels
              </div>
              {PRESET_LABELS.map((lbl) => {
                const isActive = activeLabels.includes(lbl.text)
                return (
                  <button
                    key={lbl.text}
                    onClick={() => handleToggleLabel(lbl.text)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center space-x-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: lbl.color }}
                      />
                      <span className="text-xs font-medium text-gray-800">{lbl.text}</span>
                    </div>
                    {isActive && <Check className="w-3.5 h-3.5 text-blue-600" />}
                  </button>
                )
              })}
            </div>
          )}


          {/* Comment Menu */}
          {activeMenu === 'comment' && (
            <div className="space-y-2.5 w-64">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Comments
                </span>
                <button
                  onClick={handlePinCommentOnCanvas}
                  className="text-[11px] text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                  title="Pin a comment badge next to this card on the canvas"
                >
                  + Pin on board
                </button>
              </div>

              {comments.length > 0 ? (
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="text-xs p-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-gray-700 flex items-start justify-between group/com"
                    >
                      <div className="flex-1 pr-1.5">
                        <span className="font-semibold text-gray-900 block text-[10px]">
                          {c.author || 'User'}
                        </span>
                        <span className="leading-tight break-words">{c.text}</span>
                      </div>
                      <button
                        onClick={() => handleDeleteComment(c.id)}
                        className="text-gray-400 hover:text-red-500 opacity-0 group-hover/com:opacity-100 transition-opacity p-0.5"
                        title="Delete comment"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-gray-400 italic py-1">No comments yet</div>
              )}

              <div className="flex gap-1.5 pt-1 border-t border-gray-100">
                <input
                  type="text"
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                  className="flex-1 text-xs px-2.5 py-1.5 border border-gray-300 rounded-lg outline-none focus:border-blue-500"
                />
                <button
                  onClick={handleAddComment}
                  className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Post
                </button>
              </div>
            </div>
          )}

          {/* More Menu (•••) */}
          {activeMenu === 'more' && (
            <div className="space-y-1 w-48 text-xs font-medium">
              {isImage && canEdit && (
                <>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isReplacingImage}
                    className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 text-gray-800 transition-colors cursor-pointer text-left"
                  >
                    <Upload className="w-3.5 h-3.5 text-gray-500" />
                    <span>{isReplacingImage ? 'Uploading...' : 'Replace image'}</span>
                  </button>
                  <button
                    onClick={handleResetAspectRatio}
                    className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 text-gray-800 transition-colors cursor-pointer text-left"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                    <span>Reset aspect ratio</span>
                  </button>
                </>
              )}
              <button
                onClick={() => {
                  duplicateElement(element.id)
                  setActiveMenu(null)
                }}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 text-gray-800 transition-colors cursor-pointer text-left"
              >
                <Copy className="w-3.5 h-3.5 text-gray-500" />
                <span>Duplicate</span>
              </button>
              <button
                onClick={() => {
                  handleCopyLink()
                  setActiveMenu(null)
                }}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 text-gray-800 transition-colors cursor-pointer text-left"
              >
                <ExternalLink className="w-3.5 h-3.5 text-gray-500" />
                <span>{copiedLink ? 'Copied link!' : 'Copy link'}</span>
              </button>
              <button
                onClick={handleToggleLock}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 text-gray-800 transition-colors cursor-pointer text-left"
              >
                {isLocked ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-gray-500" />
                    <span>Unlock element</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-gray-500" />
                    <span>Lock element</span>
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  updateZIndex(element.id, 'bringForward')
                  setActiveMenu(null)
                }}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 text-gray-800 transition-colors cursor-pointer text-left"
              >
                <ArrowUp className="w-3.5 h-3.5 text-gray-500" />
                <span>Bring forward</span>
              </button>
              <button
                onClick={() => {
                  updateZIndex(element.id, 'sendBackward')
                  setActiveMenu(null)
                }}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg hover:bg-gray-100 text-gray-800 transition-colors cursor-pointer text-left"
              >
                <ArrowDown className="w-3.5 h-3.5 text-gray-500" />
                <span>Send backward</span>
              </button>
              <div className="border-t border-gray-100 my-1" />
              <button
                onClick={() => {
                  deleteElement(element.id)
                  setActiveMenu(null)
                  onBack()
                }}
                className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded-lg hover:bg-red-50 text-red-600 transition-colors cursor-pointer text-left"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      )}
      {editorMode && isImage && (
        <ImageEditorOverlay element={element as ImageElement} mode={editorMode} onClose={() => setEditorMode(null)} />
      )}
    </aside>
  )
}
