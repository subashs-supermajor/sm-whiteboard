'use client'

import { create } from 'zustand'
import { AI_PROVIDERS, getProvider, isKnownModel, type AiChatMessage, type AiProviderId } from './models'

/** Quick actions offered on cards */
export type AiQuickAction = 'improve' | 'summarize' | 'expand' | 'translate' | 'ideas'

export const QUICK_ACTION_PROMPTS: Record<AiQuickAction, { label: string; prompt: string }> = {
  improve: { label: 'Improve writing', prompt: 'Improve the writing of these cards: clearer, tighter, same meaning. Reply with the improved text only.' },
  summarize: { label: 'Summarise', prompt: 'Summarise these cards in a few short bullet points.' },
  expand: { label: 'Expand idea', prompt: 'Expand on these cards with more detail, examples and next steps.' },
  translate: { label: 'Translate to English', prompt: 'Translate these cards into English. Reply with the translation only.' },
  ideas: { label: 'Suggest more ideas', prompt: 'Suggest more ideas that fit with these cards.' },
}

export interface AiTurn extends AiChatMessage {
  id: string
  /** Still being written */
  pending?: boolean
  error?: string
  /** Asked in "create cards" mode */
  mode?: 'chat' | 'cards'
}

interface AiState {
  /** The AI panel is on this page (not on share links) */
  enabled: boolean
  open: boolean
  provider: AiProviderId
  model: string
  /** Cards attached to the next question; empty = the whole board */
  attachedIds: string[]
  turns: AiTurn[]
  /** A question to send as soon as the panel opens */
  queued: { prompt: string; mode: 'chat' | 'cards' } | null
  setOpen: (open: boolean) => void
  toggle: () => void
  setModel: (provider: AiProviderId, model: string) => void
  setAttached: (ids: string[]) => void
  setTurns: (update: (turns: AiTurn[]) => AiTurn[]) => void
  /** Opens the panel about these cards, optionally sending a question */
  askAbout: (ids: string[], prompt?: string, mode?: 'chat' | 'cards') => void
  takeQueued: () => { prompt: string; mode: 'chat' | 'cards' } | null
}

const PREF_KEY = 'super-major-ai-model'

function loadPref(): { provider: AiProviderId; model: string } {
  try {
    const saved = JSON.parse(localStorage.getItem(PREF_KEY) || 'null') as { provider?: string; model?: string } | null
    if (saved?.provider && saved.model && isKnownModel(saved.provider, saved.model)) {
      return { provider: saved.provider as AiProviderId, model: saved.model }
    }
  } catch {
    // storage blocked: use the default
  }
  return { provider: AI_PROVIDERS[0].id, model: AI_PROVIDERS[0].defaultModel }
}

function rememberAiOpen(open: boolean) {
  try {
    sessionStorage.setItem('sm-ai-open', open ? '1' : '0')
  } catch {}
}

export const useAiStore = create<AiState>((set, get) => ({
  enabled: false,
  // The AI panel stays open across a reload in this tab
  open: typeof window !== 'undefined' && (() => {
    try {
      return sessionStorage.getItem('sm-ai-open') === '1'
    } catch {
      return false
    }
  })(),
  ...(typeof window === 'undefined' ? { provider: AI_PROVIDERS[0].id, model: AI_PROVIDERS[0].defaultModel } : loadPref()),
  attachedIds: [],
  turns: [],
  queued: null,
  setOpen: (open) => {
    rememberAiOpen(open)
    set({ open })
  },
  toggle: () => {
    rememberAiOpen(!get().open)
    set((s) => ({ open: !s.open }))
  },
  setModel: (provider, model) => {
    const next = isKnownModel(provider, model) ? model : getProvider(provider)?.defaultModel ?? model
    set({ provider, model: next })
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ provider, model: next }))
    } catch {
      // not remembered this time
    }
  },
  setAttached: (attachedIds) => set({ attachedIds }),
  setTurns: (update) => set((s) => ({ turns: update(s.turns) })),
  askAbout: (ids, prompt, mode = 'chat') =>
    set({ open: true, attachedIds: ids, queued: prompt ? { prompt, mode } : null }),
  takeQueued: () => {
    const q = get().queued
    if (q) set({ queued: null })
    return q
  },
}))
