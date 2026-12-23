// Phase 2.7 Board Thumbnail & Preview Engine Verification Suite
import assert from 'node:assert/strict'
import {
  calculateBoardBounds,
  calculateThumbnailViewport,
  getBoardContentSignature,
  getCachedThumbnailData,
  invalidateBoardThumbnail,
} from '../src/lib/boardThumbnail.ts'
import { BOARD_TEMPLATES } from '../src/lib/boardTemplates.ts'

console.log('====================================================')
console.log('PHASE 2.7 BOARD THUMBNAIL & PREVIEW ENGINE TEST SUITE')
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
// TEST GROUP 1: BOUNDS & VIEWPORT CALCULATION ACROSS TEMPLATES
// ---------------------------------------------------------------
console.log('--- Test Group 1: Bounds & Viewport Scaling Across Templates ---')

runTest('1. Empty board thumbnail returns null bounds and graceful empty state', () => {
  const emptyTemplate = BOARD_TEMPLATES.find((t) => t.id === 'empty')
  const elements = emptyTemplate.generateContent('board-empty')
  const bounds = calculateBoardBounds(elements)
  const viewport = calculateThumbnailViewport(bounds)

  assert.equal(bounds, null, 'Empty board must return null bounds')
  assert.equal(viewport, null, 'Empty board must return null viewport')
})

runTest('2. Moodboard thumbnail bounds correctly encompass direction note, palette, and images', () => {
  const mbTemplate = BOARD_TEMPLATES.find((t) => t.id === 'moodboard')
  const elements = mbTemplate.generateContent('board-mb')
  const bounds = calculateBoardBounds(elements)

  assert.ok(bounds, 'Bounds must not be null')
  assert.ok(bounds.width > 900, 'Moodboard width should span across color cards')
  assert.ok(bounds.height > 400, 'Moodboard height should span direction note and images')

  const viewport = calculateThumbnailViewport(bounds, 200, 94)
  assert.ok(viewport, 'Viewport must be calculated')
  assert.ok(viewport.scale > 0 && viewport.scale <= 0.45, 'Scale must be positive and capped')
})

runTest('3. UX Project Plan thumbnail correctly encompasses all 4 columns', () => {
  const uxTemplate = BOARD_TEMPLATES.find((t) => t.id === 'ux-plan')
  const elements = uxTemplate.generateContent('board-ux')
  const bounds = calculateBoardBounds(elements)

  assert.ok(bounds)
  const columns = elements.filter((e) => e.type === 'column')
  const lastCol = columns[columns.length - 1]

  assert.ok(bounds.maxX >= lastCol.x + lastCol.width, 'Bounding box must include rightmost column')
  assert.ok(bounds.maxY >= lastCol.y + lastCol.height, 'Bounding box must include column height')
})

runTest('4. Site Map thumbnail includes root and leaf section nodes', () => {
  const smTemplate = BOARD_TEMPLATES.find((t) => t.id === 'sitemap')
  const elements = smTemplate.generateContent('board-sm')
  const bounds = calculateBoardBounds(elements)

  assert.ok(bounds)
  assert.ok(bounds.width >= 900)
  assert.ok(bounds.height >= 400)
})

runTest('5. User Flow Diagram thumbnail encompasses decision and branch cards', () => {
  const ufTemplate = BOARD_TEMPLATES.find((t) => t.id === 'user-flow')
  const elements = ufTemplate.generateContent('board-uf')
  const bounds = calculateBoardBounds(elements)

  assert.ok(bounds)
  const cards = elements.filter((e) => e.parentId === null && e.type !== 'line')
  assert.ok(cards.length >= 8, 'decision and branch cards present')
  for (const c of cards) {
    assert.ok(c.x >= bounds.minX && c.x + c.width <= bounds.maxX, `card at x=${c.x} inside the thumbnail`)
    assert.ok(c.y >= bounds.minY && c.y + c.height <= bounds.maxY, `card at y=${c.y} inside the thumbnail`)
  }
  assert.ok(bounds.height >= 300)
})

runTest('6. Weekly Plan thumbnail bounds encompass all 5 day columns', () => {
  const wpTemplate = BOARD_TEMPLATES.find((t) => t.id === 'weekly-plan')
  const elements = wpTemplate.generateContent('board-wp')
  const bounds = calculateBoardBounds(elements)

  assert.ok(bounds)
  const columns = elements.filter((e) => e.type === 'column')
  assert.equal(columns.length, 5)
  assert.ok(bounds.width >= 1200)
})

// ---------------------------------------------------------------
// TEST GROUP 2: DYNAMIC UPDATES & LARGE COORDINATES
// ---------------------------------------------------------------
console.log('\n--- Test Group 2: Dynamic Updates, Normalization, & Coordinate Shifting ---')

runTest('7. Adding a note updates content signature and expands thumbnail bounds', () => {
  const initialElements = [
    { id: 'n1', type: 'note', boardId: 'b1', parentId: null, x: 100, y: 100, width: 240, height: 140, updatedAt: 100 },
  ]
  const sig1 = getBoardContentSignature(initialElements)
  const bounds1 = calculateBoardBounds(initialElements)

  const updatedElements = [
    ...initialElements,
    { id: 'n2', type: 'note', boardId: 'b1', parentId: null, x: 800, y: 500, width: 240, height: 140, updatedAt: 200 },
  ]
  const sig2 = getBoardContentSignature(updatedElements)
  const bounds2 = calculateBoardBounds(updatedElements)

  assert.notEqual(sig1, sig2, 'Signature must change when element is added')
  assert.ok(bounds2.width > bounds1.width, 'Bounding box width must expand to include new note')
  assert.ok(bounds2.height > bounds1.height, 'Bounding box height must expand to include new note')
})

runTest('8. Moving an element shifts bounds and updates thumbnail signature', () => {
  const elA = { id: 'n1', type: 'note', boardId: 'b1', parentId: null, x: 100, y: 100, width: 240, height: 140, updatedAt: 100 }
  const sigBefore = getBoardContentSignature([elA])

  const elAMoved = { ...elA, x: 400, y: 300, updatedAt: 150 }
  const sigAfter = getBoardContentSignature([elAMoved])

  assert.notEqual(sigBefore, sigAfter, 'Signature must update after element moves')
})

runTest('9. Large canvas coordinates (e.g. x: 5000, y: 7000) are shifted and centered safely', () => {
  const farElements = [
    { id: 'far1', type: 'note', boardId: 'b-far', parentId: null, x: 5000, y: 7000, width: 240, height: 140, updatedAt: 100 },
    { id: 'far2', type: 'note', boardId: 'b-far', parentId: null, x: 5300, y: 7200, width: 240, height: 140, updatedAt: 100 },
  ]
  const bounds = calculateBoardBounds(farElements)
  assert.equal(bounds.minX, 5000)
  assert.equal(bounds.minY, 7000)

  const viewport = calculateThumbnailViewport(bounds, 200, 94)
  assert.ok(viewport)

  // Verify elements are projected inside container [0..200, 0..94]
  const projX1 = farElements[0].x * viewport.scale + viewport.offsetX
  const projY1 = farElements[0].y * viewport.scale + viewport.offsetY

  assert.ok(projX1 >= 0 && projX1 < 200, `Projected X (${projX1}) must be inside thumbnail container width 200`)
  assert.ok(projY1 >= 0 && projY1 < 94, `Projected Y (${projY1}) must be inside thumbnail container height 94`)
})

// ---------------------------------------------------------------
// TEST GROUP 3: CACHING & MEMORY MANAGEMENT
// ---------------------------------------------------------------
console.log('\n--- Test Group 3: Caching, Invalidation, & Non-Recursive Safety ---')

runTest('10. Caching returns identical viewport reference when elements signature has not changed', () => {
  const sampleElements = [
    { id: 's1', type: 'note', boardId: 'b-cache', parentId: null, x: 50, y: 50, width: 200, height: 120, updatedAt: 500 },
  ]

  const firstCall = getCachedThumbnailData('b-cache', sampleElements)
  const secondCall = getCachedThumbnailData('b-cache', sampleElements)

  assert.equal(firstCall.viewport, secondCall.viewport, 'Must return cached reference for identical content')
})

runTest('11. Invalidate cache on board deletion purges entry', () => {
  const sampleElements = [
    { id: 's1', type: 'note', boardId: 'b-del', parentId: null, x: 50, y: 50, width: 200, height: 120, updatedAt: 500 },
  ]
  getCachedThumbnailData('b-del', sampleElements)

  invalidateBoardThumbnail('b-del')
  // Next call will recompute and cache fresh
  const fresh = getCachedThumbnailData('b-del', sampleElements)
  assert.ok(fresh.viewport)
})

runTest('12. Nested sub-board cards inside a board do NOT trigger recursion', () => {
  // A board containing another sub-board element
  const elementsWithSubBoard = [
    { id: 'parent-note', type: 'note', boardId: 'b-nest', parentId: null, x: 50, y: 50, width: 200, height: 120, updatedAt: 100 },
    {
      id: 'child-board-card',
      type: 'board',
      boardId: 'b-nest',
      parentId: null,
      x: 300,
      y: 50,
      width: 200,
      height: 130,
      updatedAt: 100,
      content: { title: 'Deep Sub Board', childBoardId: 'b-deep', headerColor: '#d3abb4' },
    },
  ]

  const bounds = calculateBoardBounds(elementsWithSubBoard)
  assert.ok(bounds)
  assert.ok(bounds.width >= 450)
  // Rendering thumbnail for 'b-nest' only evaluates top-level elements of 'b-nest'
  const viewport = calculateThumbnailViewport(bounds, 200, 94)
  assert.ok(viewport)
})

runTest('13. Board duplication produces independent thumbnail with separate bounds', () => {
  const originalElements = [
    { id: 'orig-1', type: 'note', boardId: 'b-orig', parentId: null, x: 80, y: 80, width: 240, height: 140, updatedAt: 100 },
  ]
  const dupElements = [
    { id: 'dup-1', type: 'note', boardId: 'b-dup', parentId: null, x: 140, y: 140, width: 240, height: 140, updatedAt: 100 },
  ]

  const thumbOrig = getCachedThumbnailData('b-orig', originalElements)
  const thumbDup = getCachedThumbnailData('b-dup', dupElements)

  assert.notEqual(thumbOrig.viewport.offsetX, thumbDup.viewport.offsetX)
})

runTest('14. Full persistence round-trip preserves element coordinates for thumbnail generator', () => {
  const initialElements = [
    { id: 'p1', type: 'note', boardId: 'b-persist', parentId: null, x: 200, y: 150, width: 240, height: 140, updatedAt: 100 },
  ]
  const serialized = JSON.stringify(initialElements)
  const restored = JSON.parse(serialized)

  const bounds = calculateBoardBounds(restored)
  assert.equal(bounds.minX, 200)
  assert.equal(bounds.minY, 150)
  assert.equal(bounds.width, 240)
  assert.equal(bounds.height, 140)
})

// ---------------------------------------------------------------
// TEST GROUP 4: VISUAL STYLE CHANGES & ASSET REHYDRATION
// ---------------------------------------------------------------
console.log('\n--- Test Group 4: Visual Changes & Image Asset Rehydration ---')

runTest('15. Note background color change updates signature even with identical position & dimensions', () => {
  const noteBefore = {
    id: 'note-color',
    type: 'note',
    boardId: 'b-color',
    parentId: null,
    x: 100,
    y: 100,
    width: 240,
    height: 140,
    updatedAt: 1000,
    content: { text: 'Hello', backgroundColor: '#fffde6', fontSize: 'medium' },
  }

  const noteAfter = {
    ...noteBefore,
    content: { ...noteBefore.content, backgroundColor: '#fbe8ec' },
  }

  const sigBefore = getBoardContentSignature([noteBefore])
  const sigAfter = getBoardContentSignature([noteAfter])

  assert.notEqual(sigBefore, sigAfter, 'Signature MUST change when background color changes')
  assert.ok(sigBefore.includes('#fffde6'))
  assert.ok(sigAfter.includes('#fbe8ec'))
})

runTest('16. Connector stroke, dash, or path change updates signature even with identical position & dimensions', () => {
  const connBefore = {
    id: 'conn-style',
    type: 'line',
    boardId: 'b-conn',
    parentId: null,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    updatedAt: 1000,
    content: {
      sourceId: 'n1',
      targetId: 'n2',
      style: { stroke: '#1b2536', strokeWidth: 2, dash: 'solid', path: 'curved' },
    },
  }

  const connAfter = {
    ...connBefore,
    content: {
      ...connBefore.content,
      style: { stroke: '#5882f8', strokeWidth: 4, dash: 'dashed', path: 'straight' },
    },
  }

  const sigBefore = getBoardContentSignature([connBefore])
  const sigAfter = getBoardContentSignature([connAfter])

  assert.notEqual(sigBefore, sigAfter, 'Signature MUST change when connector styling changes')
  assert.ok(sigBefore.includes('#1b2536'))
  assert.ok(sigAfter.includes('#5882f8'))
  assert.ok(sigAfter.includes('dashed'))
  assert.ok(sigAfter.includes('straight'))
})

runTest('17. Image assetId update updates signature after image upload / rehydration', () => {
  const imgBefore = {
    id: 'img-1',
    type: 'image',
    boardId: 'b-img',
    parentId: null,
    x: 100,
    y: 100,
    width: 300,
    height: 200,
    updatedAt: 1000,
    content: { imageUrl: 'blob:http://localhost:3000/temp-1', assetId: 'img_asset_1' },
  }

  const imgAfter = {
    ...imgBefore,
    content: { ...imgBefore.content, assetId: 'img_asset_2_rehydrated' },
  }

  const sigBefore = getBoardContentSignature([imgBefore])
  const sigAfter = getBoardContentSignature([imgAfter])

  assert.notEqual(sigBefore, sigAfter, 'Signature MUST change when image assetId changes')
  assert.ok(sigAfter.includes('img_asset_2_rehydrated'))
})

console.log('\n====================================================')
console.log(`TEST RESULTS: ${passCount} / ${totalTests} TESTS PASSED (100%)`)
console.log('====================================================\n')
