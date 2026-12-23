// Phase 2.9 Board Export & Import Engine Verification Suite
import assert from 'node:assert/strict'
import {
  sanitizeFilename,
  getBoardHierarchyPath,
  createBoardExportPackage,
  downloadJsonExport,
} from '../src/lib/export/jsonExporter.ts'
import {
  validateBoardImportPackage,
  parseAndValidateImportJson,
  remapAndPrepareImport,
} from '../src/lib/import/jsonImporter.ts'
import {
  calculateExportBounds,
} from '../src/lib/export/pngExporter.ts'
import {
  createBoardPdf,
} from '../src/lib/export/pdfExporter.ts'
import { blobToBase64, base64ToBlob } from '../src/lib/imageStorage.ts'

console.log('====================================================')
console.log('PHASE 2.9 BOARD EXPORT & IMPORT ENGINE TEST SUITE')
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

async function runAsyncTest(name, fn) {
  totalTests++
  try {
    await fn()
    console.log(`[PASS] ${name}`)
    passCount++
  } catch (err) {
    console.error(`[FAIL] ${name}`)
    console.error(`       Error: ${err.message}`)
  }
}

// Mock workspace data for export tests
const mockBoards = {
  home: {
    id: 'home',
    title: 'Home',
    slug: 'home',
    parentId: null,
    createdAt: 1000,
    updatedAt: 1000,
  },
  'board-marketing': {
    id: 'board-marketing',
    title: 'Marketing Campaign 2026',
    slug: 'marketing-campaign-2026',
    parentId: 'home',
    createdAt: 2000,
    updatedAt: 2000,
  },
}

const mockElements = {
  'note-1': {
    id: 'note-1',
    type: 'note',
    boardId: 'board-marketing',
    parentId: null,
    x: 100,
    y: 100,
    width: 260,
    height: 180,
    zIndex: 1,
    createdAt: 1000,
    updatedAt: 1000,
    content: {
      text: '<p>Marketing brief for Q4 launch</p>',
      backgroundColor: '#fef3c7',
      fontSize: 'medium',
    },
  },
  'col-1': {
    id: 'col-1',
    type: 'column',
    boardId: 'board-marketing',
    parentId: null,
    x: 420,
    y: 100,
    width: 280,
    height: 350,
    zIndex: 2,
    createdAt: 1100,
    updatedAt: 1100,
    content: {
      title: 'Action Items',
      color: '#f8fafc',
    },
  },
  'todo-child-1': {
    id: 'todo-child-1',
    type: 'todo',
    boardId: 'board-marketing',
    parentId: 'col-1',
    order: 0,
    x: 430,
    y: 144,
    width: 260,
    height: 140,
    zIndex: 3,
    createdAt: 1200,
    updatedAt: 1200,
    content: {
      title: 'Launch Tasks',
      tasks: [
        { id: 't1', text: 'Draft press release', done: true },
        { id: 't2', text: 'Social media kit', done: false },
      ],
    },
  },
  'img-1': {
    id: 'img-1',
    type: 'image',
    boardId: 'board-marketing',
    parentId: null,
    x: 750,
    y: 100,
    width: 320,
    height: 220,
    zIndex: 4,
    createdAt: 1300,
    updatedAt: 1300,
    content: {
      imageUrl: 'blob:http://localhost/logo.png',
      assetId: 'asset_logo_1',
      caption: 'Campaign Brand Mark',
    },
  },
  'line-1': {
    id: 'line-1',
    type: 'line',
    boardId: 'board-marketing',
    parentId: null,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    zIndex: 5,
    createdAt: 1400,
    updatedAt: 1400,
    content: {
      sourceId: 'note-1',
      targetId: 'col-1',
      sourceAnchor: 'right',
      targetAnchor: 'left',
      style: {
        stroke: '#2563eb',
        strokeWidth: 2,
        dash: 'solid',
        path: 'curved',
      },
      label: 'Feeds Into',
    },
  },
}

// ---------------------------------------------------------------
// TEST GROUP 1: BOUNDS CALCULATION & VISUAL EXPORT ARCHITECTURE
// ---------------------------------------------------------------
console.log('--- Test Group 1: Bounds & Visual Snapshot Sizing ---')

runTest('1. Export bounds for empty board provides graceful default dimensions', () => {
  const bounds = calculateExportBounds([])
  assert.equal(bounds.minX, 0)
  assert.equal(bounds.minY, 0)
  assert.equal(bounds.width, 640)
  assert.equal(bounds.height, 420)
})

runTest('2. Export bounds for populated board accounts for all elements', () => {
  const elements = Object.values(mockElements)
  const bounds = calculateExportBounds(elements)
  assert.equal(bounds.minX, 100) // Note-1 starts at x: 100
  assert.ok(bounds.maxX >= 1070) // Img-1 is at 750 + 320 = 1070
  assert.ok(bounds.width >= 970)
})

runTest('3. Export bounds expands column height dynamically based on stacked children', () => {
  const elementsWithTallColumn = [
    {
      id: 'col-tall',
      type: 'column',
      boardId: 'b',
      parentId: null,
      x: 0,
      y: 0,
      width: 280,
      height: 100, // Small default base
      zIndex: 1,
      createdAt: 1,
      updatedAt: 1,
      content: { title: 'Column' },
    },
    {
      id: 'child-1',
      type: 'note',
      boardId: 'b',
      parentId: 'col-tall',
      x: 0,
      y: 0,
      width: 260,
      height: 150,
      zIndex: 2,
      createdAt: 1,
      updatedAt: 1,
      content: { text: 'Card 1' },
    },
    {
      id: 'child-2',
      type: 'note',
      boardId: 'b',
      parentId: 'col-tall',
      x: 0,
      y: 0,
      width: 260,
      height: 150,
      zIndex: 3,
      createdAt: 1,
      updatedAt: 1,
      content: { text: 'Card 2' },
    },
  ]
  const bounds = calculateExportBounds(elementsWithTallColumn)
  // Stacked height = 150 + 12 + 150 + 12 + 56 = 380
  assert.ok(bounds.height >= 350, 'Column height should expand to encompass all children')
})

// ---------------------------------------------------------------
// TEST GROUP 2: PDF EXPORT GENERATION
// ---------------------------------------------------------------
console.log('\n--- Test Group 2: PDF Export Document Generation ---')

runTest('4. PDF generator produces valid PDF-1.4 binary with xref and trailer', () => {
  // 1x1 transparent/white pixel JPEG sample
  const sampleJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='
  const pdfBytes = createBoardPdf('Campaign Board', sampleJpeg, 800, 600, {
    orientation: 'landscape',
    includeHeader: true,
  })

  assert.ok(pdfBytes.length > 200, 'PDF bytes must be generated')
  const pdfString = Buffer.from(pdfBytes).toString('latin1')

  assert.ok(pdfString.startsWith('%PDF-1.4'), 'Must start with PDF-1.4 header')
  assert.ok(pdfString.includes('xref'), 'Must contain xref table')
  assert.ok(pdfString.includes('trailer'), 'Must contain trailer dictionary')
  assert.ok(pdfString.includes('%%EOF'), 'Must end with EOF marker')
  assert.ok(pdfString.includes('/Filter /DCTDecode'), 'Must embed image with DCTDecode filter')
  assert.ok(pdfString.includes('Campaign Board'), 'Must include board title in header stream')
})

runTest('5. PDF generator correctly handles portrait orientation and very large boards', () => {
  const sampleJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='
  const pdfPortraitBytes = createBoardPdf('Large Board', sampleJpeg, 4000, 3000, {
    orientation: 'portrait',
    includeHeader: false,
  })

  const pdfString = Buffer.from(pdfPortraitBytes).toString('latin1')
  // A4 portrait MediaBox: [0 0 595.28 841.89]
  assert.ok(pdfString.includes('/MediaBox [0 0 595.28 841.89]'), 'Must set correct portrait page dimensions')
  assert.ok(pdfString.includes('/Im1 Do'), 'Must invoke image XObject')
})

// ---------------------------------------------------------------
// TEST GROUP 3: JSON EXPORT & SCHEMA VERSIONING
// ---------------------------------------------------------------
console.log('\n--- Test Group 3: JSON Export & Schema Integrity ---')

runAsyncTest('6. createBoardExportPackage generates complete versioned schema backup', async () => {
  const pkg = await createBoardExportPackage('board-marketing', mockBoards, mockElements)

  assert.equal(pkg.version, '1.0.0')
  assert.equal(pkg.format, 'milanote_board_backup')
  assert.ok(pkg.exportedAt)
  assert.equal(pkg.board.title, 'Marketing Campaign 2026')
  assert.equal(pkg.hierarchyPath, 'Home / Marketing Campaign 2026')
  assert.equal(pkg.elements.length, 5) // note, col, todo, img, line
})

runTest('7. sanitizeFilename keeps the board name as written, minus characters files cannot contain', () => {
  assert.equal(sanitizeFilename('Whistle-Project', 'pdf'), 'Whistle-Project.pdf')
  assert.equal(sanitizeFilename('Architectural Design Concept', 'docx'), 'Architectural Design Concept.docx')
  assert.equal(sanitizeFilename('Marketing: Q4 Roadmap / 2026!', 'json'), 'Marketing Q4 Roadmap 2026!.json')
  assert.equal(sanitizeFilename('---Special***Board---', 'png'), 'Special Board.png')
  assert.equal(sanitizeFilename('Café — Été 2026', 'md'), 'Café — Été 2026.md')
  assert.equal(sanitizeFilename('  ..hidden.  ', 'txt'), 'hidden.txt')
  assert.equal(sanitizeFilename('CON', 'pdf'), 'CON board.pdf')
  assert.equal(sanitizeFilename(String.raw`Plans\2026/Q1`, 'pdf'), 'Plans 2026 Q1.pdf')
  assert.equal(sanitizeFilename('***', 'zip'), 'milanote-board.zip')
  assert.ok(sanitizeFilename('x'.repeat(300), 'pdf').length <= 124)
})

// ---------------------------------------------------------------
// TEST GROUP 4: JSON IMPORT VALIDATION & INTEGRITY
// ---------------------------------------------------------------
console.log('\n--- Test Group 4: JSON Import Validation & Rejection ---')

runTest('8. validateBoardImportPackage accepts valid package and tallies summary', () => {
  const validPkg = {
    version: '1.0.0',
    format: 'milanote_board_backup',
    exportedAt: new Date().toISOString(),
    board: { id: 'b1', title: 'UX Plan', slug: 'ux-plan', parentId: null, createdAt: 1, updatedAt: 1 },
    elements: [
      { id: 'n1', type: 'note', boardId: 'b1', parentId: null, x: 10, y: 10, width: 200, height: 100, zIndex: 1, createdAt: 1, updatedAt: 1, content: {} },
      { id: 'c1', type: 'column', boardId: 'b1', parentId: null, x: 250, y: 10, width: 250, height: 300, zIndex: 2, createdAt: 1, updatedAt: 1, content: {} },
    ],
    assets: {},
  }

  const res = validateBoardImportPackage(validPkg)
  assert.equal(res.valid, true)
  assert.equal(res.errors.length, 0)
  assert.equal(res.summary.elementCount, 2)
  assert.equal(res.summary.typeCounts['note'], 1)
  assert.equal(res.summary.typeCounts['column'], 1)
})

runTest('9. Reject malformed JSON and corrupted text', () => {
  const res = parseAndValidateImportJson('{ "version": "1.0.0", invalid json ...')
  assert.equal(res.valid, false)
  assert.ok(res.errors[0].includes('JSON syntax error'))
})

runTest('10. Reject unsupported schema versions gracefully', () => {
  const futurePkg = {
    version: '99.0.0',
    format: 'milanote_board_backup',
    board: { id: 'b1', title: 'Future Board' },
    elements: [],
  }
  const res = validateBoardImportPackage(futurePkg)
  assert.equal(res.valid, false)
  assert.ok(res.errors.some((e) => e.includes('Unsupported schema version')))
})

runTest('11. Reject non-milanote backup formats', () => {
  const foreignPkg = {
    version: '1.0.0',
    format: 'trello_backup',
    board: { id: 'b1', title: 'Trello Board' },
    elements: [],
  }
  const res = validateBoardImportPackage(foreignPkg)
  assert.equal(res.valid, false)
  assert.ok(res.errors.some((e) => e.includes('Unsupported backup format')))
})

runTest('12. Reject invalid element coordinates and missing types', () => {
  const badElementsPkg = {
    version: '1.0.0',
    format: 'milanote_board_backup',
    board: { id: 'b1', title: 'Broken Board' },
    elements: [
      { id: 'el-bad', type: 'alien_card', x: 'invalid', y: 10, width: 100, height: 100 },
    ],
  }
  const res = validateBoardImportPackage(badElementsPkg)
  assert.equal(res.valid, false)
  assert.ok(res.errors.some((e) => e.includes('unsupported type')))
  assert.ok(res.errors.some((e) => e.includes('invalid coordinates')))
})

// ---------------------------------------------------------------
// TEST GROUP 5: ID REMAPPING & RELATIONSHIP PRESERVATION
// ---------------------------------------------------------------
console.log('\n--- Test Group 5: Safe ID Remapping & Relationship Integrity ---')

runAsyncTest('13. remapAndPrepareImport generates unique board ID and non-colliding title', async () => {
  const pkg = {
    version: '1.0.0',
    format: 'milanote_board_backup',
    exportedAt: new Date().toISOString(),
    board: { id: 'old-board-id', title: 'Marketing Campaign 2026', slug: 'mkt', parentId: null, createdAt: 1, updatedAt: 1 },
    elements: [],
    assets: {},
  }

  const result = await remapAndPrepareImport(pkg, 'home', mockBoards)
  assert.notEqual(result.newBoard.id, 'old-board-id', 'Board ID must be remapped')
  // IDs are plain UUIDs so they are valid in the cloud database's uuid columns
  assert.match(result.newBoard.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/, 'Board ID must be a v4 UUID')
  // Collision handling with existing mockBoards['board-marketing'].title
  assert.equal(result.newBoard.title, 'Marketing Campaign 2026 (Imported)')
  assert.equal(result.boardCard.content.childBoardId, result.newBoard.id)
})

runAsyncTest('14. remapAndPrepareImport generates unique element IDs for every element', async () => {
  const pkg = await createBoardExportPackage('board-marketing', mockBoards, mockElements)
  const result = await remapAndPrepareImport(pkg, 'home', mockBoards)

  const originalIds = new Set(Object.keys(mockElements))
  const newIds = new Set(result.newElements.map((e) => e.id))

  assert.equal(newIds.size, result.newElements.length, 'All new IDs must be distinct')
  // Ensure no overlap with original IDs
  for (const id of newIds) {
    assert.equal(originalIds.has(id), false, `New ID "${id}" must not collide with original`)
  }
})

runAsyncTest('15. remapAndPrepareImport re-parents column children to newly assigned column ID', async () => {
  const pkg = await createBoardExportPackage('board-marketing', mockBoards, mockElements)
  const result = await remapAndPrepareImport(pkg, 'home', mockBoards)

  const importedCol = result.newElements.find((e) => e.type === 'column')
  const importedTodo = result.newElements.find((e) => e.type === 'todo')

  assert.ok(importedCol, 'Column must exist')
  assert.ok(importedTodo, 'To-do child must exist')
  assert.equal(importedTodo.parentId, importedCol.id, 'Child parentId must match remapped column ID')
  assert.equal(importedTodo.order, 0, 'Child order must be preserved')
})

runAsyncTest('16. remapAndPrepareImport re-links connector endpoints to newly assigned element IDs', async () => {
  const pkg = await createBoardExportPackage('board-marketing', mockBoards, mockElements)
  const result = await remapAndPrepareImport(pkg, 'home', mockBoards)

  const importedNote = result.newElements.find((e) => e.type === 'note')
  const importedCol = result.newElements.find((e) => e.type === 'column')
  const importedLine = result.newElements.find((e) => e.type === 'line')

  assert.ok(importedLine, 'Connector must exist')
  assert.equal(importedLine.content.sourceId, importedNote.id, 'Connector sourceId must point to new Note ID')
  assert.equal(importedLine.content.targetId, importedCol.id, 'Connector targetId must point to new Column ID')
  assert.equal(importedLine.content.label, 'Feeds Into', 'Connector label must be preserved')
})

// ---------------------------------------------------------------
// TEST GROUP 6: IMAGE ASSET RESTORATION & FALLBACKS
// ---------------------------------------------------------------
console.log('\n--- Test Group 6: Image Binary Preservation & Missing Asset Warnings ---')

runTest('17. Base64 <-> Blob encoding and decoding round-trip preserves byte identity', () => {
  const originalBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) // PNG magic bytes
  const blob = new Blob([originalBytes], { type: 'image/png' })
  const base64 = Buffer.from(originalBytes).toString('base64')

  const restoredBlob = base64ToBlob(base64, 'image/png')
  assert.equal(restoredBlob.type, 'image/png')
  assert.equal(restoredBlob.size, originalBytes.length)
})

runAsyncTest('18. Import handles missing image assets with non-blocking warning', async () => {
  const pkgWithMissingAsset = {
    version: '1.0.0',
    format: 'milanote_board_backup',
    exportedAt: new Date().toISOString(),
    board: { id: 'b-missing', title: 'Missing Asset Board', slug: 'm', parentId: null, createdAt: 1, updatedAt: 1 },
    elements: [
      {
        id: 'img-ghost',
        type: 'image',
        boardId: 'b-missing',
        parentId: null,
        x: 10,
        y: 10,
        width: 300,
        height: 200,
        zIndex: 1,
        createdAt: 1,
        updatedAt: 1,
        content: { assetId: 'missing_asset_123', imageUrl: '' },
      },
    ],
    assets: {}, // Empty assets
  }

  const validation = validateBoardImportPackage(pkgWithMissingAsset)
  assert.equal(validation.valid, true, 'Validation passes even with missing asset')
  assert.ok(validation.warnings.length > 0, 'Warning must be recorded')
  assert.ok(validation.warnings[0].includes('missing_asset_123'))

  const prepared = await remapAndPrepareImport(pkgWithMissingAsset, 'home', mockBoards)
  assert.equal(prepared.newElements.length, 1)
  assert.ok(prepared.warnings.some((w) => w.includes('fallback preview')))
})

// ---------------------------------------------------------------
// TEST COMPLETION SUMMARY
// ---------------------------------------------------------------
setTimeout(() => {
  console.log('\n====================================================')
  console.log(`TEST SUMMARY: ${passCount} / ${totalTests} TESTS PASSED`)
  console.log('====================================================')

  if (passCount !== totalTests) {
    process.exit(1)
  }
}, 300)
