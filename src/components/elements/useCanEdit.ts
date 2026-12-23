'use client'

import { useCanvasStore } from '@/store/canvasStore'

/** Whether the current role may edit, re-evaluated when the role changes */
export function useCanEdit(): boolean {
  const role = useCanvasStore((s) => s.activeRole)
  return role === 'owner' || role === 'editor'
}

/** Mark interactive regions inside a card so pressing them does not drag the card */
export const NO_DRAG = { 'data-no-drag': true } as const
