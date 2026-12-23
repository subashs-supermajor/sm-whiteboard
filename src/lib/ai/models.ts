/**
 * The AI providers and models people can pick in the AI panel. Shared by
 * the browser and the server (the server only accepts models listed here).
 * To offer another model, add it to its provider's list.
 */

export type AiProviderId = 'anthropic' | 'openai' | 'google'

export interface AiModel {
  id: string
  label: string
  hint: string
}

export interface AiProvider {
  id: AiProviderId
  label: string
  /** Environment variables that may hold this provider's key (first set wins) */
  envKeys: string[]
  /** Where to create a key */
  keyUrl: string
  models: AiModel[]
  defaultModel: string
}

export const AI_PROVIDERS: AiProvider[] = [
  {
    id: 'anthropic',
    label: 'Claude',
    envKeys: ['ANTHROPIC_API_KEY'],
    keyUrl: 'https://console.anthropic.com/settings/keys',
    defaultModel: 'claude-opus-5-5',
    models: [
      { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', hint: 'Best all-round quality' },
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', hint: 'Fast and capable' },
      { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', hint: 'Fastest, lowest cost' },
      { id: 'claude-fable-5-2', label: 'Claude Fable 5.2', hint: 'Most capable, highest cost' },
    ],
  },
  {
    id: 'openai',
    label: 'ChatGPT',
    envKeys: ['OPENAI_API_KEY'],
    keyUrl: 'https://platform.openai.com/api-keys',
    defaultModel: 'gpt-6.2-sol',
    models: [
      { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', hint: 'Everyday default' },
      { id: 'gpt-6.2-astra', label: 'GPT-6.2 Astra', hint: 'Most capable' },
      { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', hint: 'Fast, good writing' },
      { id: 'gpt-6-luna', label: 'GPT-6 Luna', hint: 'Lowest cost' },
    ],
  },
  {
    id: 'google',
    label: 'Gemini',
    envKeys: ['GEMINI_API_KEY', 'GOOGLE_AI_API_KEY'],
    keyUrl: 'https://aistudio.google.com/apikey',
    defaultModel: 'gemini-4-hydrogen',
    models: [
      { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', hint: 'Everyday default, free tier' },
      { id: 'gemini-4-neon', label: 'Gemini 4 Neon', hint: 'Stronger reasoning' },
      { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', hint: 'Most capable' },
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', hint: 'Fastest, lowest cost' },
    ],
  },
]

export function getProvider(id: string): AiProvider | undefined {
  return AI_PROVIDERS.find((p) => p.id === id)
}

export function isKnownModel(providerId: string, modelId: string): boolean {
  return !!getProvider(providerId)?.models.some((m) => m.id === modelId)
}

export interface AiChatMessage {
  role: 'user' | 'assistant'
  content: string
}

/** What the browser sends to /api/ai/chat */
export interface AiChatRequest {
  provider: AiProviderId
  model: string
  messages: AiChatMessage[]
  /** Text describing the board or the chosen cards */
  context?: string
  /** 'cards' asks for JSON cards to put on the board */
  mode?: 'chat' | 'cards'
}

/** Limits that keep one request (and the bill) in check */
export const AI_LIMITS = {
  maxMessages: 40,
  maxMessageChars: 20000,
  maxContextChars: 60000,
}
