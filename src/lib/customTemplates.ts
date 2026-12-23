'use client'

import { useCanvasStore } from '@/store/canvasStore'
import type { BoardTemplate } from '@/lib/boardTemplates'

export function getCustomTemplates(): BoardTemplate[] {
  return useCanvasStore.getState().customTemplates
}

export function saveCurrentBoardAsTemplate(name?: string, description?: string): BoardTemplate | null {
  const store = useCanvasStore.getState()
  const activeBoardId = store.activeBoardId
  if (!activeBoardId) return null
  return store.saveCurrentBoardAsTemplate(activeBoardId, name, description)
}

export function deleteCustomTemplate(templateId: string): boolean {
  return useCanvasStore.getState().deleteCustomTemplate(templateId)
}
