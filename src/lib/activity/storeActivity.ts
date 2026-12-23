/**
 * Adds activity logging to the canvas store's board and card actions.
 *
 * Each action is wrapped once: the original runs unchanged, then a record
 * is queued (logActivity only sends anything while a user is signed in).
 */

import { useCanvasStore } from '@/store/canvasStore'
import { logActivity } from './activityLog'

let attached = false

export function attachActivityLogging(): void {
  if (attached) return
  attached = true
  const s = useCanvasStore.getState()
  const original = {
    addElement: s.addElement,
    deleteElement: s.deleteElement,
    createBoard: s.createBoard,
    renameBoard: s.renameBoard,
    deleteBoard: s.deleteBoard,
    duplicateBoard: s.duplicateBoard,
    commitTemplate: s.commitTemplate,
    importBoardPackage: s.importBoardPackage,
    importWorkspaceBackup: s.importWorkspaceBackup,
  }
  const boardTitle = (id: string) => useCanvasStore.getState().boards[id]?.title

  useCanvasStore.setState({
    addElement: (...args) => {
      const id = original.addElement(...args)
      if (id) {
        const el = useCanvasStore.getState().elements[id]
        logActivity('card_added', {
          target_type: el?.type ?? args[0],
          target_id: id,
          target_title: boardTitle(el?.boardId ?? ''),
          details: { board_id: el?.boardId, card_type: el?.type ?? args[0] },
        })
      }
      return id
    },

    deleteElement: (id) => {
      const before = useCanvasStore.getState().elements[id]
      original.deleteElement(id)
      if (before && !useCanvasStore.getState().elements[id]) {
        logActivity('card_deleted', {
          target_type: before.type,
          target_id: id,
          target_title: boardTitle(before.boardId),
          details: { board_id: before.boardId, card_type: before.type },
        })
      }
    },

    createBoard: (...args) => {
      const id = original.createBoard(...args)
      if (id) {
        const pending = args[4]?.pendingTemplate === true
        logActivity('board_created', {
          target_type: 'board',
          target_id: id,
          target_title: boardTitle(id),
          details: { template: pending ? null : args[1] ?? 'empty', parent_board: boardTitle(useCanvasStore.getState().boards[id]?.parentId ?? '') },
        })
      }
      return id
    },

    renameBoard: (boardId, newTitle) => {
      const from = boardTitle(boardId)
      original.renameBoard(boardId, newTitle)
      const to = boardTitle(boardId)
      if (from !== undefined && to !== from) {
        logActivity('board_renamed', { target_type: 'board', target_id: boardId, target_title: to, details: { from, to } })
      }
    },

    deleteBoard: (boardId) => {
      const title = boardTitle(boardId)
      const ok = original.deleteBoard(boardId)
      if (ok) logActivity('board_deleted', { target_type: 'board', target_id: boardId, target_title: title })
      return ok
    },

    duplicateBoard: (...args) => {
      const id = original.duplicateBoard(...args)
      if (id) {
        logActivity('board_duplicated', {
          target_type: 'board',
          target_id: id,
          target_title: boardTitle(id),
          details: { source_board: boardTitle(args[0]) },
        })
      }
      return id
    },

    commitTemplate: (boardId, templateId, options) => {
      const ok = original.commitTemplate(boardId, templateId, options)
      if (ok) {
        logActivity('template_applied', {
          target_type: 'board',
          target_id: boardId,
          target_title: boardTitle(boardId),
          details: { template: templateId, example_content: options?.keepExampleContent !== false },
        })
      }
      return ok
    },

    importBoardPackage: async (pkg, targetParentBoardId) => {
      const result = await original.importBoardPackage(pkg, targetParentBoardId)
      if (result?.success) {
        logActivity('board_imported', {
          target_type: 'board',
          target_id: result.boardId,
          target_title: result.boardId ? boardTitle(result.boardId) : pkg.board?.title,
          details: { cards: result.elementCount ?? pkg.elements?.length ?? 0, source_title: pkg.board?.title },
        })
      }
      return result
    },
    importWorkspaceBackup: async (pkg, position) => {
      const result = await original.importWorkspaceBackup(pkg, position)
      if (result.success) {
        logActivity('workspace_imported', {
          target_type: 'board',
          target_id: result.boardId,
          target_title: result.boardId ? boardTitle(result.boardId) : undefined,
          details: { boards: result.boards, cards: result.cards, files: result.files, from: pkg.owner?.name ?? null },
        })
      }
      return result
    },
  })
}
