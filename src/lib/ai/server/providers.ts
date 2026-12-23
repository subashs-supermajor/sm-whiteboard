/**
 * Server-only: sends a conversation to Claude, ChatGPT or Gemini and yields
 * the reply as it is written. API keys are read from the environment here
 * and never reach the browser.
 */
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { GoogleGenAI } from '@google/genai'
import { AI_PROVIDERS, getProvider, type AiChatMessage, type AiProviderId } from '../models'

export function providerKey(id: AiProviderId): string | null {
  const provider = getProvider(id)
  for (const name of provider?.envKeys ?? []) {
    const value = process.env[name]?.trim()
    if (value) return value
  }
  return null
}

export function configuredProviders(): AiProviderId[] {
  return AI_PROVIDERS.filter((p) => providerKey(p.id)).map((p) => p.id)
}

export interface StreamInput {
  provider: AiProviderId
  model: string
  system: string
  messages: AiChatMessage[]
}

// Claude models that support server-side refusal fallbacks
const CLAUDE_FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-fable-5-2'])

const REFUSAL_NOTE = '\n\n_(The model declined to answer this request.)_'

async function* streamClaude(key: string, input: StreamInput): AsyncGenerator<string> {
  const client = new Anthropic({ apiKey: key })
  const base = {
    model: input.model,
    max_tokens: 16000,
    system: input.system,
    messages: input.messages,
    output_config: { effort: 'medium' as const },
  }
  const stream = CLAUDE_FALLBACK_MODELS.has(input.model)
    ? client.beta.messages.stream({ ...base, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
    : client.messages.stream(base)
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      yield event.delta.text
    } else if (event.type === 'message_delta' && event.delta.stop_reason === 'refusal') {
      yield REFUSAL_NOTE
    }
  }
}

async function* streamOpenAI(key: string, input: StreamInput): AsyncGenerator<string> {
  const client = new OpenAI({ apiKey: key })
  const stream = await client.responses.create({
    model: input.model,
    instructions: input.system,
    input: input.messages.map((m) => ({ role: m.role, content: m.content })),
    stream: true,
  })
  for await (const event of stream) {
    if (event.type === 'response.output_text.delta') yield event.delta
    else if (event.type === 'response.refusal.delta') yield event.delta
  }
}

async function* streamGemini(key: string, input: StreamInput): AsyncGenerator<string> {
  const ai = new GoogleGenAI({ apiKey: key })
  const stream = await ai.models.generateContentStream({
    model: input.model,
    contents: input.messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    config: { systemInstruction: input.system },
  })
  for await (const chunk of stream) {
    const text = chunk.text
    if (text) yield text
  }
}

export function streamReply(input: StreamInput): AsyncGenerator<string> {
  const key = providerKey(input.provider)
  if (!key) throw new AiError(`${getProvider(input.provider)?.label ?? 'This AI'} is not set up yet: its API key is missing.`, 503)
  switch (input.provider) {
    case 'anthropic':
      return streamClaude(key, input)
    case 'openai':
      return streamOpenAI(key, input)
    case 'google':
      return streamGemini(key, input)
  }
}

export class AiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

/** A message people can act on, from any provider's error */
export function describeProviderError(err: unknown, providerLabel: string): AiError {
  if (err instanceof AiError) return err
  const status = typeof (err as { status?: unknown })?.status === 'number' ? (err as { status: number }).status : 0
  if (status === 401 || status === 403) {
    return new AiError(`${providerLabel} rejected the API key. Check the key in .env.local and that billing is set up.`, 502)
  }
  if (status === 404) {
    return new AiError(`This ${providerLabel} model is not available on your account. Pick another model.`, 502)
  }
  if (status === 429) {
    return new AiError(`${providerLabel} usage limit reached. Wait a minute, or check the plan's limits and credit.`, 429)
  }
  if (status === 400) {
    const detail = err instanceof Error ? err.message : ''
    return new AiError(`${providerLabel} could not handle this request.${detail ? ` ${detail.slice(0, 300)}` : ''}`, 502)
  }
  if (status >= 500) return new AiError(`${providerLabel} is having problems right now. Try again shortly.`, 502)
  return new AiError(`Could not reach ${providerLabel}. Check the internet connection and try again.`, 502)
}
