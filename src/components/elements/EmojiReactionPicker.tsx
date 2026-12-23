'use client'

import React, { useState, useRef, useMemo, useEffect } from 'react'
import { Search } from 'lucide-react'

export interface EmojiCategory {
  id: string
  name: string
  emojis: string[]
}

const SKIN_TONES = [
  { tone: '', label: 'Default', icon: '👍' },
  { tone: '🏻', label: 'Light', icon: '👍🏻' },
  { tone: '🏼', label: 'Medium-Light', icon: '👍🏼' },
  { tone: '🏽', label: 'Medium', icon: '👍🏽' },
  { tone: '🏾', label: 'Medium-Dark', icon: '👍🏾' },
  { tone: '🏿', label: 'Dark', icon: '👍🏿' },
]

const EMOJI_USAGE_STORAGE_KEY = 'milanote_reaction_usage'

export const STANDARD_EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'smileys',
    name: 'Smileys & Emotions',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
      '🙂', '🙃', '🫠', '😉', '😊', '😇', '🥰', '😍',
      '🤩', '😘', '😗', '😚', '😙', '🥲', '😋', '😛',
      '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🫢', '🫣',
      '🤫', '🤔', '🫡', '🤐', '🤨', '😐', '😑', '😶',
      '🫥', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔',
      '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮',
      '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳',
      '🥸', '😎', '🤓', '🧐', '😕', '🫤', '😟', '🙁',
      '😮', '😯', '😲', '😳', '🥺', '🥹', '😦', '😧',
      '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣',
      '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠',
      '🤬', '😈', '👿', '💀', '💩', '🤡', '👻', '👽',
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
      '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖',
    ],
  },
  {
    id: 'people',
    name: 'People & Body',
    emojis: [
      '👋', '🤚', '🖐️', '✋', '🖖', '🫱', '🫲', '🫳',
      '🫴', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟',
      '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️',
      '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌',
      '🫶', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳',
      '💪', '🦾', '🦿', '🦵', '🦶', '👂', '🦻', '👃',
      '🧠', '🫀', '🫁', '🦷', '🦴', '👀', '👁️', '👅',
      '👄', '🫦', '👶', '🧒', '👦', '👧', '🧑', '👱',
      '👨', '🧔', '👩', '🧓', '👴', '👵', '🧑‍🦰', '🧑‍🦱',
    ],
  },
  {
    id: 'animals',
    name: 'Animals & Nature',
    emojis: [
      '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
      '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵',
      '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤',
      '🐣', '🐥', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗',
      '🐴', '🦄', '🐝', '🪱', '🐛', '🦋', '🐌', '🐞',
      '🐜', '🐢', '🐍', '🦎', '🐙', '🦑', '🦐', '🦞',
      '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈',
      '🌲', '🌳', '🌴', '🌵', '🌾', '🌿', '☘️', '🍀',
      '🍁', '🍂', '🍃', '🍄', '🌰', '⭐', '🌟', '💫',
      '✨', '☀️', '🌤️', '⛅', '☁️', '🌧️', '⛈️', '⚡',
      '🔥', '💥', '❄️', '🌈', '💧', '🌊', '🌍', '🌎',
    ],
  },
  {
    id: 'food',
    name: 'Food & Drink',
    emojis: [
      '🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇',
      '🍓', '🫐', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥',
      '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶️',
      '🌽', '🥕', '🧄', '🧅', '🥔', '🍠', '🥐', '🥯',
      '🍞', '🥖', '🥨', '🧀', '🥚', '🍳', '🥞', '🧇',
      '🥓', '🥩', '🍗', '🍖', '🌭', '🍔', '🍟', '🍕',
      '🥪', '🌮', '🌯', '🥗', '🍝', '🍜', '🍲', '🍛',
      '🍣', '🍱', '🥟', '🍤', '🍙', '🍚', '🍢', '🍡',
      '🍧', '🍨', '🍦', '🥧', '🧁', '🍰', '🎂', '🍮',
      '🍭', '🍬', '🍫', '🍿', '🍩', '🍪', '🥛', '☕',
      '🍵', '🧃', '🥤', '🧋', '🍺', '🍻', '🥂', '🍷',
    ],
  },
  {
    id: 'travel',
    name: 'Travel & Places',
    emojis: [
      '🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑',
      '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🏍️', '🛵',
      '🚲', '🛴', '🛹', '🛼', '🚁', '✈️', '🛫', '🛬',
      '🚀', '🛸', '⛵', '🚤', '🛳️', '⛴️', '🚢', '⚓',
      '🚧', '🚦', '🚥', '🗺️', '🗿', '🗽', '🗼', '🏰',
      '🏯', '🎡', '🎢', '⛲', '🏖️', '🏝️', '🏜️', '🌋',
      '⛰️', '🏔️', '🗻', '🏕️', '⛺', '🏠', '🏡', '🏢',
    ],
  },
  {
    id: 'activities',
    name: 'Activities',
    emojis: [
      '⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉',
      '🎱', '🏓', '🏸', '🏒', '🏑', '🏏', '⛳', '🏹',
      '🎣', '🥊', '🥋', '🛹', '🛼', '🎿', '🏂', '🏋️',
      '🤸', '🧘', '🏄', '🏊', '🚴', '🏆', '🥇', '🥈',
      '🥉', '🏅', '🎖️', '🎫', '🎟️', '🎪', '🎭', '🎨',
      '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🎷', '🎺',
      '🎸', '🎻', '🎲', '♟️', '🎯', '🎳', '🎮', '🧩',
    ],
  },
  {
    id: 'objects',
    name: 'Objects',
    emojis: [
      '📱', '📲', '💻', '🖥️', '🖨️', '⌨️', '🖱️', '📷',
      '📸', '📹', '🎥', '📽️', '📺', '📻', '🎙️', '⏱️',
      '⏲️', '⏰', '🕰️', '⌛', '⏳', '💡', '🔦', '🕯️',
      '💸', '💵', '💴', '💶', '💷', '💰', '💳', '💎',
      '⚖️', '🪜', '🧰', '🔧', '🔨', '⚒️', '🔩', '⚙️',
      '💣', '🔪', '🗡️', '⚔️', '🛡️', '🔮', '💊', '🩺',
      '🩹', '🚪', '🪑', '🛏️', '🛋️', '🛍️', '🛒', '🎁',
      '🎈', '🎉', '🎊', '✉️', '📦', '🏷️', '📄', '📊',
      '📈', '📉', '📋', '📁', '📂', '📖', '📚', '✏️',
      '📝', '📌', '📍', '📎', '🔒', '🔓', '🔑', '🗝️',
    ],
  },
  {
    id: 'symbols',
    name: 'Symbols',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
      '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘',
      '☮️', '✝️', '☪️', '🕉️', '✡️', '🔯', '☯️', '♈',
      '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐',
      '♑', '♒', '♓', '🆔', '⚛️', '☣️', '☢️', '📴',
      '✴️', '🅰️', '🅱️', '🆎', '🅾️', '🆘', '❌', '⭕',
      '🛑', '⛔', '🚫', '💯', '💢', '♨️', '❗', '❕',
      '❓', '❔', '‼️', '⁉️', '⚠️', '⚜️', '♻️', '✅',
      '❇️', '✳️', '🌐', '🌀', '💤', '🏧', '♿', '🅿️',
      '🚹', '🚺', '🚻', '▶️', '⏸️', '⏹️', '⏺️', '⏭️',
      '⏮️', '⏩', '⏪', '🔼', '🔽', '➡️', '⬅️', '⬆️',
      '⬇️', '🔄', '🎵', '🎶', '✔️', '➕', '➖', '✖️',
    ],
  },
  {
    id: 'flags',
    name: 'Flags',
    emojis: [
      '🏁', '🚩', '🎌', '🏴', '🏳️', '🏳️‍🌈', '🏴‍☠️', '🇦🇺',
      '🇦🇹', '🇧🇪', '🇧🇷', '🇨🇦', '🇨🇳', '🇩🇰', '🇫🇮', '🇫🇷',
      '🇩🇪', '🇬🇷', '🇮🇳', '🇮🇩', '🇮🇪', '🇮🇱', '🇮🇹', '🇯🇵',
      '🇲🇽', '🇳🇱', '🇳🇿', '🇳🇴', '🇵🇭', '🇵🇱', '🇵🇹', '🇷🇺',
      '🇸🇬', '🇿🇦', '🇰🇷', '🇪🇸', '🇸🇪', '🇨🇭', '🇹🇼', '🇹🇭',
      '🇹🇷', '🇦🇪', '🇬🇧', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', '🇺🇸', '🇻🇳',
    ],
  },
]

interface EmojiReactionPickerProps {
  activeReactions: string[]
  onSelectEmoji: (emoji: string) => void
}

export function EmojiReactionPicker({ activeReactions, onSelectEmoji }: EmojiReactionPickerProps) {
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>({})
  const [selectedCategory, setSelectedCategory] = useState<string>('smileys')
  const [searchQuery, setSearchQuery] = useState('')
  const [skinToneIndex, setSkinToneIndex] = useState(0)
  const [showSkinTones, setShowSkinTones] = useState(false)

  const contentScrollRef = useRef<HTMLDivElement>(null)
  const categoryRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // Load reaction usage counts from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(EMOJI_USAGE_STORAGE_KEY)
      if (saved) {
        setUsageCounts(JSON.parse(saved))
      }
    } catch {
      // ignore
    }
  }, [])

  // Only show in Frequently Used if used MORE than 3 times (useCount > 3)
  const frequentEmojis = useMemo(() => {
    return Object.entries(usageCounts)
      .filter(([_, count]) => count > 3)
      .sort((a, b) => b[1] - a[1])
      .map(([emoji]) => emoji)
  }, [usageCounts])

  // Combine Frequently used (if any emoji > 3 uses) with standard categories
  const allCategories: EmojiCategory[] = useMemo(() => {
    if (frequentEmojis.length > 0) {
      return [
        {
          id: 'frequent',
          name: 'Frequently used',
          emojis: frequentEmojis,
        },
        ...STANDARD_EMOJI_CATEGORIES,
      ]
    }
    return STANDARD_EMOJI_CATEGORIES
  }, [frequentEmojis])

  // Default to 'frequent' if available, otherwise 'smileys'
  useEffect(() => {
    if (frequentEmojis.length > 0 && selectedCategory === 'smileys' && !searchQuery) {
      setSelectedCategory('frequent')
    }
  }, [frequentEmojis.length])

  // Increment usage count and save to localStorage
  const handleEmojiClick = (emoji: string) => {
    const updated = {
      ...usageCounts,
      [emoji]: (usageCounts[emoji] || 0) + 1,
    }
    setUsageCounts(updated)
    try {
      localStorage.setItem(EMOJI_USAGE_STORAGE_KEY, JSON.stringify(updated))
    } catch {
      // ignore
    }
    onSelectEmoji(emoji)
  }

  const currentSkinTone = SKIN_TONES[skinToneIndex]

  const handleCategoryClick = (id: string) => {
    setSelectedCategory(id)
    const el = categoryRefs.current[id]
    if (el && contentScrollRef.current) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  // Filter emojis based on search
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return allCategories
    const q = searchQuery.toLowerCase()
    return allCategories
      .map((cat) => ({
        ...cat,
        emojis: cat.emojis.filter((e) => {
          return e.includes(q) || cat.name.toLowerCase().includes(q)
        }),
      }))
      .filter((cat) => cat.emojis.length > 0)
  }, [searchQuery, allCategories])

  return (
    <div
      className="flex bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden text-[#222834] select-none"
      style={{ width: '510px', height: '420px' }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* LEFT COLUMN: Categories list, skin tone, search bar */}
      <div className="w-[165px] bg-[#f8f9fa] border-r border-gray-200 flex flex-col justify-between p-2.5 shrink-0">
        {/* Categories Navigation */}
        <div className="space-y-0.5 overflow-y-auto pr-1">
          {allCategories.map((cat) => {
            const isSelected = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryClick(cat.id)}
                className={`w-full text-left px-2.5 py-1.5 rounded-md text-[12px] transition-colors cursor-pointer truncate ${
                  isSelected
                    ? 'bg-white text-gray-900 font-semibold shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200/60 font-normal'
                }`}
              >
                {cat.name}
              </button>
            )
          })}
        </div>

        {/* Bottom Area: Change Skin Tone + Search Bar */}
        <div className="pt-2 border-t border-gray-200 relative">
          {/* Skin Tone Selector Popover */}
          {showSkinTones && (
            <div className="absolute bottom-16 left-2 bg-white rounded-lg shadow-xl border border-gray-200 p-1.5 flex gap-1 z-50 animate-in fade-in zoom-in-95 duration-100">
              {SKIN_TONES.map((st, i) => (
                <button
                  key={st.label}
                  onClick={() => {
                    setSkinToneIndex(i)
                    setShowSkinTones(false)
                  }}
                  title={st.label}
                  className={`w-7 h-7 text-base rounded flex items-center justify-center cursor-pointer transition-all ${
                    skinToneIndex === i ? 'bg-blue-100 ring-1 ring-blue-500 scale-110' : 'hover:bg-gray-100'
                  }`}
                >
                  {st.icon}
                </button>
              ))}
            </div>
          )}

          {/* Change Skin Tone Button */}
          <button
            onClick={() => setShowSkinTones(!showSkinTones)}
            className="w-full flex items-center space-x-1.5 px-2 py-1 mb-2 rounded hover:bg-gray-200/60 text-[11px] text-gray-600 hover:text-gray-900 transition-colors cursor-pointer text-left"
          >
            <span className="text-sm">{currentSkinTone.icon}</span>
            <span className="underline font-medium">Change skin tone</span>
          </button>

          {/* Search Box */}
          <div className="relative flex items-center">
            <input
              type="text"
              placeholder="Search emojis..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-2.5 pr-7 py-1.5 text-xs bg-white rounded-md border border-gray-300 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
            <Search className="w-3.5 h-3.5 text-gray-400 absolute right-2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Emojis Grid categorized */}
      <div
        ref={contentScrollRef}
        className="flex-1 overflow-y-auto p-3.5 space-y-4"
        style={{ scrollBehavior: 'smooth' }}
      >
        {filteredCategories.length > 0 ? (
          filteredCategories.map((cat) => (
            <div
              key={cat.id}
              ref={(el) => {
                categoryRefs.current[cat.id] = el
              }}
            >
              <div className="text-[13px] font-semibold text-gray-700 mb-2 sticky top-0 bg-white/95 backdrop-blur-xs py-0.5 z-10">
                {cat.name}
              </div>
              <div className="grid grid-cols-8 gap-1">
                {cat.emojis.map((emoji, idx) => {
                  const isActive = activeReactions.includes(emoji)
                  return (
                    <button
                      key={`${emoji}-${idx}`}
                      onClick={() => handleEmojiClick(emoji)}
                      className={`w-9 h-9 rounded-lg text-xl flex items-center justify-center transition-all cursor-pointer ${
                        isActive
                          ? 'bg-blue-100 ring-2 ring-blue-500 scale-110 shadow-2xs'
                          : 'hover:bg-gray-100 hover:scale-115'
                      }`}
                    >
                      {emoji}
                    </button>
                  )
                })}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12 text-gray-400 text-xs italic">
            No emojis match &quot;{searchQuery}&quot;
          </div>
        )}
      </div>
    </div>
  )
}
