/**
 * The note whose text is being edited right now, shared with the left sidebar
 * so it can show the text tools (Text style, Insert, Bold, ...) for that note.
 */
import { useSyncExternalStore } from 'react'
import type { Editor } from '@tiptap/react'

export type ActiveNoteEditor = {
  elementId: string
  editor: Editor
  /** Leaves editing mode (the card stays selected) */
  stop: () => void
}

let active: ActiveNoteEditor | null = null
const listeners = new Set<() => void>()
const notify = () => {
  for (const l of listeners) l()
}

export function setActiveNoteEditor(next: ActiveNoteEditor) {
  active = next
  notify()
}

export function clearActiveNoteEditor(elementId: string) {
  if (active?.elementId !== elementId) return
  active = null
  notify()
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useActiveNoteEditor(): ActiveNoteEditor | null {
  return useSyncExternalStore(
    subscribe,
    () => active,
    () => null
  )
}
