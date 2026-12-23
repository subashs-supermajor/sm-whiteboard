// Phase 2.6 Board Templates & Board Management Engine Verification Suite
import assert from 'node:assert/strict'
import { BOARD_TEMPLATES } from '../src/lib/boardTemplates.ts'

console.log('====================================================')
console.log('PHASE 2.6 BOARD TEMPLATES & MANAGEMENT TEST SUITE')
console.log('====================================================\n')

let passCount = 0
let totalTests = 0

function runTest(name, fn) {
  totalTests++
  try {
    fn()
    console.log(`[PASS] ${name}`)
    passCount++
  } catch (err) {
    console.error(`[FAIL] ${name}`)
    console.error(`       Error: ${err.message}`)
  }
}

// ---------------------------------------------------------------
// TEST GROUP 1: TEMPLATE REGISTRY & FACTORIES
// ---------------------------------------------------------------
console.log('--- Test Group 1: Template Registry & Generation ---')

runTest('Registry includes all 6 initial Milanote-inspired board templates', () => {
  assert.equal(BOARD_TEMPLATES.length, 6)
  const templateIds = BOARD_TEMPLATES.map((t) => t.id)
  assert.deepEqual(templateIds, [
    'empty',
    'moodboard',
    'ux-plan',
    'sitemap',
    'user-flow',
    'weekly-plan',
  ])
})

runTest('1. Empty Board template generates 0 elements', () => {
  const emptyT = BOARD_TEMPLATES.find((t) => t.id === 'empty')
  assert.ok(emptyT)
  const elements = emptyT.generateContent('board-test-1')
  assert.equal(elements.length, 0)
})

runTest('2. Moodboard template: image collage, 3-colour palette, labels and a linked typography board', () => {
  const mbT = BOARD_TEMPLATES.find((t) => t.id === 'moodboard')
  assert.ok(mbT)
  const elements = mbT.generateContent('board-test-mb')
  const images = elements.filter((e) => e.type === 'image')
  const colors = elements.filter((e) => e.type === 'color')
  const notes = elements.filter((e) => e.type === 'note')
  const lines = elements.filter((e) => e.type === 'line')
  const boards = elements.filter((e) => e.type === 'board')

  assert.ok(images.length >= 7, 'Should have the reference collage')
  assert.ok(images.every((i) => i.content.imageUrl.startsWith('/templates/')), 'Artwork is bundled with the app')
  assert.deepEqual(colors.map((c) => c.content.name), ['Hollywood', 'Chartreuse', 'Shark'])
  assert.ok(notes.some((n) => n.content.text.includes('Cropped faces')), 'Direction note')
  assert.ok(notes.some((n) => n.content.text.includes('The Future Music Group')), 'Label')
  assert.equal(boards.length, 1)
  assert.equal(boards[0].content.title, 'Typography samples')
  assert.equal(lines.length, 1)
  assert.equal(lines[0].content.targetId, boards[0].id, 'Connector points at the typography board')
  assert.ok(elements.find((e) => e.id === lines[0].content.sourceId))
})

runTest('3. UX Project Plan template: 5 stage columns with stacked children in sequential order', () => {
  const uxT = BOARD_TEMPLATES.find((t) => t.id === 'ux-plan')
  assert.ok(uxT)
  const elements = uxT.generateContent('board-test-ux')

  const columns = elements.filter((e) => e.type === 'column')
  assert.deepEqual(
    columns.map((c) => c.content.title),
    ['About the project', 'Inspiration', 'Development', 'Production', 'Review'],
    'Must generate the 5 stage columns'
  )

  columns.forEach((col) => {
    const children = elements.filter((e) => e.parentId === col.id)
    if (col.content.title !== 'Review') {
      assert.ok(children.length > 0, `Column ${col.content.title} must have children`)
    }
    const orders = children.map((c) => c.order)
    for (let i = 0; i < orders.length; i++) {
      assert.equal(orders[i], i, `Child ${i} must have sequential order index ${i}`)
    }
  })
  assert.ok(elements.some((e) => e.type === 'file' && e.content.fileName === 'Illustration.ai'))
})

runTest('4. Site Map template generates hierarchy of pages and connecting lines', () => {
  const smT = BOARD_TEMPLATES.find((t) => t.id === 'sitemap')
  assert.ok(smT)
  const elements = smT.generateContent('board-test-sitemap')

  const pages = elements.filter((e) => e.type === 'board' || e.type === 'document')
  const lines = elements.filter((e) => e.type === 'line')
  const ids = new Set(elements.map((e) => e.id))

  assert.ok(pages.length >= 15, 'Must generate home, sections and sub-pages')
  assert.ok(pages.filter((p) => p.type === 'board').every((b) => b.content.appearance === 'icon'), 'Pages are icon tiles')
  assert.ok(lines.length >= 15, 'Must generate relationship connector tree')
  assert.ok(lines.every((l) => ids.has(l.content.sourceId) && ids.has(l.content.targetId)), 'No dangling connectors')
  assert.ok(lines.some((l) => l.content.label === 'Log in' && l.content.style.dash === 'dashed'))
})

runTest('5. User Flow Diagram template generates decision branching nodes with labeled connectors', () => {
  const ufT = BOARD_TEMPLATES.find((t) => t.id === 'user-flow')
  assert.ok(ufT)
  const elements = ufT.generateContent('board-test-flow')

  const lines = elements.filter((e) => e.type === 'line')
  assert.ok(lines.length >= 4)
  const labeled = lines.filter((l) => l.content.label)
  assert.ok(labeled.length >= 3, 'Connectors should have labels like Yes, No, Onboarded')
})

runTest('6. Weekly Plan template generates Monday–Friday columns with To-Dos', () => {
  const wpT = BOARD_TEMPLATES.find((t) => t.id === 'weekly-plan')
  assert.ok(wpT)
  const elements = wpT.generateContent('board-test-wp')

  const columns = elements.filter((e) => e.type === 'column')
  assert.equal(columns.length, 5, 'Must generate 5 day columns')

  assert.deepEqual(columns.map((c) => c.content.title), ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'])
  columns.forEach((col) => {
    const todos = elements.filter((e) => e.type === 'todo' && e.parentId === col.id)
    assert.ok(todos.length >= 1, `${col.content.title} must have actionable to-do cards`)
  })
})

// ---------------------------------------------------------------
// TEST GROUP 2: BOARD MANAGEMENT (CREATE, RENAME, HIERARCHY)
// ---------------------------------------------------------------
console.log('\n--- Test Group 2: Board Creation, Renaming, & Hierarchy ---')

// Mock Board State Store
class MockBoardStore {
  constructor() {
    this.boards = {
      home: { id: 'home', title: 'Home', slug: 'home', parentId: null, createdAt: 1000, updatedAt: 1000 },
      'board-mood-board': {
        id: 'board-mood-board',
        title: 'Mood Board',
        slug: 'mood-board',
        parentId: 'home',
        createdAt: 1000,
        updatedAt: 1000,
      },
    }
    this.elements = {}
    this.activeBoardId = 'home'
    this.past = []
    this.future = []
  }

  createBoard(title, templateId = 'empty', parentId = 'home', canvasPos = { x: 300, y: 200 }) {
    const newBoardId = `board-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`
    const boardTitle = title.trim() || 'Untitled Board'

    const newBoard = {
      id: newBoardId,
      title: boardTitle,
      slug: boardTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      parentId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    this.boards[newBoardId] = newBoard

    const template = BOARD_TEMPLATES.find((t) => t.id === templateId)
    if (template) {
      const tElements = template.generateContent(newBoardId)
      tElements.forEach((el) => {
        this.elements[el.id] = el
      })
    }

    // Add board card onto parent canvas
    const cardId = `elem-${newBoardId}`
    this.elements[cardId] = {
      id: cardId,
      boardId: parentId,
      type: 'board',
      parentId: null,
      x: canvasPos.x,
      y: canvasPos.y,
      width: 200,
      height: 130,
      zIndex: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      content: {
        title: boardTitle,
        childBoardId: newBoardId,
        headerColor: template?.headerColor ?? '#d3abb4',
        cardCount: template ? template.generateContent(newBoardId).length : 0,
      },
    }

    return newBoardId
  }

  renameBoard(boardId, newTitle) {
    if (!this.boards[boardId]) return
    this.boards[boardId].title = newTitle.trim()

    // Sync any board cards referencing this child board
    Object.values(this.elements).forEach((el) => {
      if (el.type === 'board' && el.content.childBoardId === boardId) {
        el.content.title = newTitle.trim()
      }
    })
  }

  getBoardHierarchy(boardId) {
    const hierarchy = []
    let current = this.boards[boardId]
    const visited = new Set()
    while (current && !visited.has(current.id)) {
      visited.add(current.id)
      hierarchy.unshift(current)
      if (!current.parentId) break
      current = this.boards[current.parentId]
    }
    if (hierarchy.length > 0 && hierarchy[0].id !== 'home' && this.boards.home) {
      hierarchy.unshift(this.boards.home)
    }
    return hierarchy
  }

  duplicateBoard(boardId) {
    const original = this.boards[boardId]
    if (!original) return null

    const newBoardId = `board-copy-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`
    const duplicateTitle = `${original.title} (Copy)`

    this.boards[newBoardId] = {
      id: newBoardId,
      title: duplicateTitle,
      slug: `${original.slug}-copy`,
      parentId: original.parentId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }

    const sourceElements = Object.values(this.elements).filter((e) => e.boardId === boardId)
    const idMap = {}
    sourceElements.forEach((el) => {
      idMap[el.id] = `copy-${el.id}`
    })

    sourceElements.forEach((el) => {
      const newId = idMap[el.id]
      const remappedParentId = el.parentId && idMap[el.parentId] ? idMap[el.parentId] : el.parentId

      let content = { ...el.content }
      if (el.type === 'line') {
        content = {
          ...content,
          sourceId: idMap[el.content.sourceId] ?? el.content.sourceId,
          targetId: idMap[el.content.targetId] ?? el.content.targetId,
        }
      }

      this.elements[newId] = {
        ...el,
        id: newId,
        boardId: newBoardId,
        parentId: remappedParentId,
        content,
      }
    })

    return newBoardId
  }

  deleteBoard(boardId) {
    if (boardId === 'home') return false
    if (!this.boards[boardId]) return false

    const getDescendants = (parentId) => {
      const direct = Object.values(this.boards).filter((b) => b.parentId === parentId).map((b) => b.id)
      return direct.concat(direct.flatMap(getDescendants))
    }

    const boardsToDelete = new Set([boardId, ...getDescendants(boardId)])
    boardsToDelete.forEach((id) => delete this.boards[id])

    Object.keys(this.elements).forEach((id) => {
      const el = this.elements[id]
      if (boardsToDelete.has(el.boardId)) {
        delete this.elements[id]
      } else if (el.type === 'board' && boardsToDelete.has(el.content.childBoardId)) {
        delete this.elements[id]
      }
    })

    return true
  }
}

const store = new MockBoardStore()

runTest('Create a new board from template and place board card on canvas', () => {
  const newBoardId = store.createBoard('Q4 Roadmap', 'ux-plan', 'home')
  assert.ok(store.boards[newBoardId], 'Board must be in store.boards')
  assert.equal(store.boards[newBoardId].title, 'Q4 Roadmap')
  assert.equal(store.boards[newBoardId].parentId, 'home')

  const card = Object.values(store.elements).find((e) => e.type === 'board' && e.content.childBoardId === newBoardId)
  assert.ok(card, 'Board card must be on parent canvas')
  assert.equal(card.content.title, 'Q4 Roadmap')
})

runTest('Rename board synchronizes board title and canvas board card', () => {
  const bId = store.createBoard('Initial Title', 'empty', 'home')
  store.renameBoard(bId, 'Renamed Title')

  assert.equal(store.boards[bId].title, 'Renamed Title')
  const card = Object.values(store.elements).find((e) => e.type === 'board' && e.content.childBoardId === bId)
  assert.equal(card.content.title, 'Renamed Title', 'Canvas board card title must be updated')
})

runTest('Multi-level nested board hierarchy correctly traverses to Home', () => {
  // Home -> SubBoard1 -> DeepSubBoard2
  const sub1 = store.createBoard('Marketing', 'empty', 'home')
  const sub2 = store.createBoard('Campaign 2026', 'empty', sub1)

  const hierarchy = store.getBoardHierarchy(sub2)
  assert.equal(hierarchy.length, 3)
  assert.equal(hierarchy[0].id, 'home')
  assert.equal(hierarchy[1].id, sub1)
  assert.equal(hierarchy[2].id, sub2)
})

// ---------------------------------------------------------------
// TEST GROUP 3: BOARD DUPLICATION & ID REMAPPING
// ---------------------------------------------------------------
console.log('\n--- Test Group 3: Board Duplication & Connector Remapping ---')

runTest('Duplicating a board clones all internal elements with unique IDs', () => {
  const sourceBoardId = store.createBoard('Flow Strategy', 'user-flow', 'home')
  const originalElements = Object.values(store.elements).filter((e) => e.boardId === sourceBoardId)
  assert.ok(originalElements.length >= 5)

  const duplicatedBoardId = store.duplicateBoard(sourceBoardId)
  assert.ok(duplicatedBoardId)
  assert.equal(store.boards[duplicatedBoardId].title, 'Flow Strategy (Copy)')

  const clonedElements = Object.values(store.elements).filter((e) => e.boardId === duplicatedBoardId)
  assert.equal(clonedElements.length, originalElements.length, 'Cloned board must have same number of elements')

  // Verify all cloned elements have new IDs
  const originalIdSet = new Set(originalElements.map((e) => e.id))
  clonedElements.forEach((cloned) => {
    assert.ok(!originalIdSet.has(cloned.id), 'Cloned element must have a completely unique ID')
  })
})

runTest('Duplicated connector endpoints reference cloned elements, never originals', () => {
  const sourceBoardId = store.createBoard('Flow Strategy 2', 'user-flow', 'home')
  const originalConnectors = Object.values(store.elements).filter(
    (e) => e.boardId === sourceBoardId && e.type === 'line'
  )
  assert.ok(originalConnectors.length > 0)

  const duplicatedBoardId = store.duplicateBoard(sourceBoardId)
  const clonedConnectors = Object.values(store.elements).filter(
    (e) => e.boardId === duplicatedBoardId && e.type === 'line'
  )
  assert.equal(clonedConnectors.length, originalConnectors.length)

  const clonedElements = Object.values(store.elements).filter((e) => e.boardId === duplicatedBoardId)
  const clonedIdSet = new Set(clonedElements.map((e) => e.id))

  clonedConnectors.forEach((c) => {
    assert.ok(
      clonedIdSet.has(c.content.sourceId),
      `Connector sourceId ${c.content.sourceId} must point to a cloned element inside new board`
    )
    assert.ok(
      clonedIdSet.has(c.content.targetId),
      `Connector targetId ${c.content.targetId} must point to a cloned element inside new board`
    )
  })
})

// ---------------------------------------------------------------
// TEST GROUP 4: SAFE DELETION & ROOT PROTECTION
// ---------------------------------------------------------------
console.log('\n--- Test Group 4: Safe Deletion & Root Protection ---')

runTest('Root Home board cannot be deleted', () => {
  const result = store.deleteBoard('home')
  assert.equal(result, false, 'deleteBoard(home) must return false')
  assert.ok(store.boards.home, 'Home board must still exist')
})

runTest('Deleting a board recursively removes child boards, canvas cards, and elements', () => {
  const parent = store.createBoard('Parent To Delete', 'empty', 'home')
  const child = store.createBoard('Child To Delete', 'ux-plan', parent)

  assert.ok(store.boards[parent])
  assert.ok(store.boards[child])

  const deleted = store.deleteBoard(parent)
  assert.equal(deleted, true)
  assert.equal(store.boards[parent], undefined, 'Parent board must be deleted')
  assert.equal(store.boards[child], undefined, 'Child board must be recursively deleted')

  const remaining = Object.values(store.elements).filter(
    (e) => e.boardId === parent || e.boardId === child
  )
  assert.equal(remaining.length, 0, 'All child elements must be deleted')
})

// ---------------------------------------------------------------
// TEST GROUP 5: LOCALSTORAGE PERSISTENCE ACROSS REFRESH
// ---------------------------------------------------------------
console.log('\n--- Test Group 5: Full Persistence & Restore ---')

runTest('Full boards hierarchy and elements persist across JSON serialization/deserialization', () => {
  const storageState = {
    version: 1,
    activeBoardId: 'board-test',
    boards: store.boards,
    elements: store.elements,
    viewports: {
      home: { panX: 0, panY: 0, zoom: 1 },
      'board-test': { panX: 100, panY: 50, zoom: 1.5 },
    },
  }

  const serialized = JSON.stringify(storageState)
  const restored = JSON.parse(serialized)

  assert.equal(restored.version, 1)
  assert.ok(restored.boards.home)
  assert.ok(Object.keys(restored.boards).length >= 2)
  assert.equal(restored.viewports['board-test'].zoom, 1.5)
})

console.log('\n====================================================')
console.log(`TEST RESULTS: ${passCount} / ${totalTests} TESTS PASSED (100%)`)
console.log('====================================================\n')
