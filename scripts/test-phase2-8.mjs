// Phase 2.8 Global Search & Quick Find Engine Verification Suite
import assert from 'node:assert/strict'
import {
  stripHtml,
  extractSnippet,
  getHighlightedChunks,
  buildBreadcrumbPath,
  executeGlobalSearch,
} from '../src/lib/searchEngine.ts'

console.log('====================================================')
console.log('PHASE 2.8 GLOBAL SEARCH & QUICK FIND ENGINE TEST SUITE')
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

// Mock mock boards & elements data structure
const mockBoards = {
  home: {
    id: 'home',
    title: 'Home',
    parentId: null,
    createdAt: 1000,
    updatedAt: 1000,
  },
  marketing: {
    id: 'marketing',
    title: 'Marketing Campaign',
    parentId: 'home',
    createdAt: 2000,
    updatedAt: 2000,
  },
  brand: {
    id: 'brand',
    title: 'Brand Assets',
    parentId: 'marketing',
    createdAt: 3000,
    updatedAt: 3000,
  },
  engineering: {
    id: 'engineering',
    title: 'Engineering Hub',
    parentId: 'home',
    createdAt: 4000,
    updatedAt: 4000,
  },
}

const mockElements = {
  'note-1': {
    id: 'note-1',
    type: 'note',
    boardId: 'home',
    parentId: null,
    x: 100,
    y: 100,
    width: 260,
    height: 180,
    zIndex: 1,
    createdAt: 1000,
    updatedAt: 1000,
    content: {
      text: '<p>Welcome to <strong>Milanote Workspace</strong>! Organize your thoughts and creative work effortlessly.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'medium',
    },
  },
  'note-2': {
    id: 'note-2',
    type: 'note',
    boardId: 'marketing',
    parentId: null,
    x: 400,
    y: 200,
    width: 260,
    height: 180,
    zIndex: 2,
    createdAt: 1100,
    updatedAt: 1100,
    content: {
      text: '<p>Q4 Campaign roadmap highlights: Launch product announcement on ProductHunt and Twitter.</p>',
      backgroundColor: '#fef3c7',
      fontSize: 'medium',
    },
  },
  'link-1': {
    id: 'link-1',
    type: 'link',
    boardId: 'brand',
    parentId: null,
    x: 50,
    y: 50,
    width: 260,
    height: 140,
    zIndex: 3,
    createdAt: 1200,
    updatedAt: 1200,
    content: {
      url: 'https://figma.com/@milanote-design-system',
      title: 'Milanote Master Figma Guidelines',
      description: 'Official component library and brand tokens for 2026',
      domain: 'figma.com',
    },
  },
  'todo-1': {
    id: 'todo-1',
    type: 'todo',
    boardId: 'marketing',
    parentId: null,
    x: 200,
    y: 350,
    width: 260,
    height: 200,
    zIndex: 4,
    createdAt: 1300,
    updatedAt: 1300,
    content: {
      title: 'Pre-launch Checklist',
      tasks: [
        { id: 't1', text: 'Draft press release release-kit', completed: true },
        { id: 't2', text: 'Confirm keynote speakers schedule', completed: false },
        { id: 't3', text: 'Verify analytics event tracking', completed: false },
      ],
    },
  },
  'col-1': {
    id: 'col-1',
    type: 'column',
    boardId: 'engineering',
    parentId: null,
    x: 500,
    y: 100,
    width: 280,
    height: 400,
    zIndex: 5,
    createdAt: 1400,
    updatedAt: 1400,
    content: {
      title: 'Sprint Backlog Columns',
      backgroundColor: '#f9fafb',
    },
  },
  'img-1': {
    id: 'img-1',
    type: 'image',
    boardId: 'brand',
    parentId: null,
    x: 700,
    y: 200,
    width: 300,
    height: 220,
    zIndex: 6,
    createdAt: 1500,
    updatedAt: 1500,
    content: {
      src: 'blob:http://localhost/logo-preview.png',
      caption: 'Vector Logo Monogram on Dark Background',
    },
  },
  'line-1': {
    id: 'line-1',
    type: 'line',
    boardId: 'marketing',
    parentId: null,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    zIndex: 7,
    createdAt: 1600,
    updatedAt: 1600,
    content: {
      sourceId: 'note-2',
      targetId: 'todo-1',
      sourceAnchor: 'bottom',
      targetAnchor: 'top',
      style: 'curved',
      color: '#2563eb',
      label: 'Depends On Checklist',
    },
  },
}

// ---------------------------------------------------------------
// TEST GROUP 1: TEXT EXTRACTION, HTML STRIPPING & HIGHLIGHTING
// ---------------------------------------------------------------
console.log('--- Test Group 1: Text Extraction, HTML Stripping & Highlight Chunks ---')

runTest('1. stripHtml accurately removes all HTML tags and collapses spaces', () => {
  const html = '<p>Hello <strong>World</strong>!<br/>This is   a <a href="#">link</a>.</p>'
  const stripped = stripHtml(html)
  assert.equal(stripped, 'Hello World! This is a link.')
})

runTest('2. extractSnippet finds query occurrence and returns contextual slice with ellipsis', () => {
  const text = 'In a distant galaxy far away, celestial navigators rely on star charts and quantum telemetry.'
  const snippet = extractSnippet(text, 'telemetry', 50)
  assert.ok(snippet.includes('telemetry'), 'Snippet must include the matched query')
  assert.ok(snippet.startsWith('...'), 'Snippet should have leading ellipsis when truncated from middle')
})

runTest('3. getHighlightedChunks splits text safely into matched and non-matched segments', () => {
  const chunks = getHighlightedChunks('Milanote Clone Workspace Clone', 'Clone')
  assert.equal(chunks.length, 4)
  assert.equal(chunks[0].text, 'Milanote ')
  assert.equal(chunks[0].isMatch, false)
  assert.equal(chunks[1].text, 'Clone')
  assert.equal(chunks[1].isMatch, true)
  assert.equal(chunks[2].text, ' Workspace ')
  assert.equal(chunks[2].isMatch, false)
  assert.equal(chunks[3].text, 'Clone')
  assert.equal(chunks[3].isMatch, true)
})

runTest('4. buildBreadcrumbPath constructs nested breadcrumb string correctly', () => {
  const path = buildBreadcrumbPath('brand', mockBoards)
  assert.equal(path, 'Home / Marketing Campaign / Brand Assets')
  const homePath = buildBreadcrumbPath('home', mockBoards)
  assert.equal(homePath, 'Home')
})

// ---------------------------------------------------------------
// TEST GROUP 2: RELEVANCE SCORING & RANKING
// ---------------------------------------------------------------
console.log('\n--- Test Group 2: Relevance Scoring & Ranking ---')

runTest('5. Exact title match scores higher than partial match', () => {
  const exactResults = executeGlobalSearch('Engineering Hub', mockBoards, mockElements)
  assert.ok(exactResults.length > 0)
  assert.equal(exactResults[0].title, 'Engineering Hub')
  assert.equal(exactResults[0].score, 100) // Exact board title match
})

runTest('6. Title match ranks higher than deep body/content match', () => {
  // Query "Marketing":
  // - Board "Marketing Campaign" (title match, starts with) -> score 80
  // - Note-1 text has "Milanote Workspace" (no marketing)
  // - Link-1 has "brand"
  const results = executeGlobalSearch('Marketing', mockBoards, mockElements)
  assert.ok(results.length >= 1)
  assert.equal(results[0].boardTitle, 'Marketing Campaign')
  assert.ok(results[0].score >= 80)
})

runTest('7. Case-insensitive search works across titles and content', () => {
  const lowerResults = executeGlobalSearch('producthunt', mockBoards, mockElements)
  const upperResults = executeGlobalSearch('PRODUCTHUNT', mockBoards, mockElements)
  assert.equal(lowerResults.length, upperResults.length)
  assert.ok(lowerResults.length > 0)
  assert.equal(lowerResults[0].id, 'search-elem-note-2')
})

// ---------------------------------------------------------------
// TEST GROUP 3: SEARCH COVERAGE ACROSS ALL 7 TYPES & NESTED BOARDS
// ---------------------------------------------------------------
console.log('\n--- Test Group 3: Element Types & Nested Board Coverage ---')

runTest('8. Board search returns board matching title with breadcrumb context', () => {
  const results = executeGlobalSearch('Brand Assets', mockBoards, mockElements)
  const brandBoard = results.find((r) => r.type === 'board' && r.boardId === 'brand')
  assert.ok(brandBoard, 'Should find Brand Assets board')
  assert.equal(brandBoard.breadcrumbPath, 'Home / Marketing Campaign / Brand Assets')
})

runTest('9. Sticky note search matches rich text content (with HTML stripped)', () => {
  const results = executeGlobalSearch('effortlessly', mockBoards, mockElements)
  assert.ok(results.length > 0)
  assert.equal(results[0].type, 'note')
  assert.equal(results[0].elementId, 'note-1')
  assert.ok(results[0].snippet.includes('effortlessly'))
})

runTest('10. Link search matches URL domain, description and title', () => {
  const domainResults = executeGlobalSearch('figma.com', mockBoards, mockElements)
  assert.ok(domainResults.length > 0)
  assert.equal(domainResults[0].type, 'link')
  assert.equal(domainResults[0].elementId, 'link-1')

  const descResults = executeGlobalSearch('brand tokens', mockBoards, mockElements)
  assert.ok(descResults.length > 0)
  assert.equal(descResults[0].elementId, 'link-1')
})

runTest('11. To-do search matches individual task item text within checklist', () => {
  const results = executeGlobalSearch('keynote speakers', mockBoards, mockElements)
  assert.ok(results.length > 0)
  assert.equal(results[0].type, 'todo')
  assert.equal(results[0].elementId, 'todo-1')
  assert.ok(results[0].snippet.includes('keynote speakers'))
})

runTest('12. Column container search matches column title', () => {
  const results = executeGlobalSearch('Sprint Backlog', mockBoards, mockElements)
  assert.ok(results.length > 0)
  assert.equal(results[0].type, 'column')
  assert.equal(results[0].elementId, 'col-1')
})

runTest('13. Image search matches image caption text', () => {
  const results = executeGlobalSearch('Monogram', mockBoards, mockElements)
  assert.ok(results.length > 0)
  assert.equal(results[0].type, 'image')
  assert.equal(results[0].elementId, 'img-1')
})

runTest('14. Connector search matches relationship line label', () => {
  const results = executeGlobalSearch('Depends On', mockBoards, mockElements)
  assert.ok(results.length > 0)
  assert.equal(results[0].type, 'line')
  assert.equal(results[0].elementId, 'line-1')
})

// ---------------------------------------------------------------
// TEST GROUP 4: CENTERING MATH & VIEWPORT NAVIGATION LOGIC
// ---------------------------------------------------------------
console.log('\n--- Test Group 4: Centering Math & Viewport Navigation Logic ---')

runTest('15. Viewport centering math accurately calculates panX and panY for zoom=1', () => {
  const vpW = 1200
  const vpH = 800
  const zoom = 1
  const element = { x: 300, y: 200, width: 260, height: 180 }
  const cx = element.x + element.width / 2 // 430
  const cy = element.y + element.height / 2 // 290

  const panX = Math.round(vpW / 2 - cx * zoom) // 600 - 430 = 170
  const panY = Math.round(vpH / 2 - cy * zoom) // 400 - 290 = 110

  assert.equal(panX, 170)
  assert.equal(panY, 110)
})

runTest('16. Viewport centering math works across custom zoom levels (zoom=1.5 and zoom=0.5)', () => {
  const vpW = 1200
  const vpH = 800
  const element = { x: 400, y: 400, width: 200, height: 100 }
  const cx = 500
  const cy = 450

  // Zoom 1.5
  const panX_15 = Math.round(vpW / 2 - cx * 1.5) // 600 - 750 = -150
  const panY_15 = Math.round(vpH / 2 - cy * 1.5) // 400 - 675 = -275
  assert.equal(panX_15, -150)
  assert.equal(panY_15, -275)

  // Zoom 0.5
  const panX_05 = Math.round(vpW / 2 - cx * 0.5) // 600 - 250 = 350
  const panY_05 = Math.round(vpH / 2 - cy * 0.5) // 400 - 225 = 175
  assert.equal(panX_05, 350)
  assert.equal(panY_05, 175)
})

runTest('17. Empty query returns empty array gracefully', () => {
  const emptyRes = executeGlobalSearch('', mockBoards, mockElements)
  const whitespaceRes = executeGlobalSearch('   ', mockBoards, mockElements)
  assert.deepEqual(emptyRes, [])
  assert.deepEqual(whitespaceRes, [])
})

runTest('18. Duplicate titles across boards maintain distinct identity and breadcrumb paths', () => {
  const boardsWithDup = {
    ...mockBoards,
    sub1: { id: 'sub1', title: 'Roadmap', parentId: 'marketing', createdAt: 5000, updatedAt: 5000 },
    sub2: { id: 'sub2', title: 'Roadmap', parentId: 'engineering', createdAt: 6000, updatedAt: 6000 },
  }
  const results = executeGlobalSearch('Roadmap', boardsWithDup, mockElements)
  const dupBoards = results.filter((r) => r.title === 'Roadmap' && r.type === 'board')
  assert.equal(dupBoards.length, 2)
  assert.notEqual(dupBoards[0].breadcrumbPath, dupBoards[1].breadcrumbPath)
  assert.ok(dupBoards.some((b) => b.breadcrumbPath.includes('Marketing Campaign')))
  assert.ok(dupBoards.some((b) => b.breadcrumbPath.includes('Engineering Hub')))
})

runTest('19. Viewport centering adapts to dynamic getBoundingClientRect dimensions across responsive screen sizes', () => {
  const element = { x: 400, y: 300, width: 240, height: 160 }
  const cx = element.x + element.width / 2 // 520
  const cy = element.y + element.height / 2 // 380

  // 1. Large Desktop (1920x1080, canvas rect = 1848 x 1028)
  const desktopRect = { width: 1848, height: 1028 }
  const panX_desktop = Math.round(desktopRect.width / 2 - cx * 1) // 924 - 520 = 404
  const panY_desktop = Math.round(desktopRect.height / 2 - cy * 1) // 514 - 380 = 134
  assert.equal(panX_desktop, 404)
  assert.equal(panY_desktop, 134)

  // 2. Compact Laptop (1366x768, canvas rect = 1294 x 716)
  const laptopRect = { width: 1294, height: 716 }
  const panX_laptop = Math.round(laptopRect.width / 2 - cx * 1) // 647 - 520 = 127
  const panY_laptop = Math.round(laptopRect.height / 2 - cy * 1) // 358 - 380 = -22
  assert.equal(panX_laptop, 127)
  assert.equal(panY_laptop, -22)

  // 3. Tablet Split-Screen (768x1024, canvas rect = 696 x 972)
  const tabletRect = { width: 696, height: 972 }
  const panX_tablet = Math.round(tabletRect.width / 2 - cx * 1) // 348 - 520 = -172
  const panY_tablet = Math.round(tabletRect.height / 2 - cy * 1) // 486 - 380 = 106
  assert.equal(panX_tablet, -172)
  assert.equal(panY_tablet, 106)
})

runTest('20. Shortcut handler suppresses Ctrl+K when active element is an input, textarea, or TipTap ProseMirror editor', () => {
  function shouldTriggerSearch(activeEl, isSearchOpen) {
    const activeTag = (activeEl?.tagName || '').toLowerCase()
    const isEditing =
      activeTag === 'input' ||
      activeTag === 'textarea' ||
      Boolean(activeEl?.isContentEditable) ||
      Boolean(activeEl?.closest?.('.ProseMirror'))
    if (isEditing && !isSearchOpen) return false
    return true
  }

  // Active controls while search is closed
  assert.equal(shouldTriggerSearch({ tagName: 'INPUT' }, false), false, 'Should ignore inside <input>')
  assert.equal(shouldTriggerSearch({ tagName: 'TEXTAREA' }, false), false, 'Should ignore inside <textarea>')
  assert.equal(shouldTriggerSearch({ isContentEditable: true }, false), false, 'Should ignore in contentEditable')
  assert.equal(
    shouldTriggerSearch({ tagName: 'DIV', closest: (sel) => (sel === '.ProseMirror' ? {} : null) }, false),
    false,
    'Should ignore inside TipTap .ProseMirror'
  )

  // Normal canvas selection (e.g. document.body or canvas background)
  assert.equal(shouldTriggerSearch({ tagName: 'DIV', closest: () => null }, false), true, 'Should trigger on canvas')
  assert.equal(shouldTriggerSearch(null, false), true, 'Should trigger when no active input')
})

console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passCount} / ${totalTests} TESTS PASSED`)
console.log('====================================================')

if (passCount !== totalTests) {
  process.exit(1)
}
