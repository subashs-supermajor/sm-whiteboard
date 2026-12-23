// "More" tools (Sketch, Color, Document, Audio, Video, Map, Heading, Table)
// and the "New Board" tile -> template flow.
// Run: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs scripts/test-more-tools.mjs
import assert from 'node:assert/strict'

const storage = new Map()
globalThis.window = {
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
  },
  addEventListener() {},
  innerWidth: 1366,
  innerHeight: 860,
}

const { useCanvasStore } = await import('../src/store/canvasStore.ts')
const embeds = await import('../src/lib/embeds.ts')
const { canvasElementToDbElement } = await import('../src/lib/cloud/elementMapping.ts')
const { validateBoardImportPackage } = await import('../src/lib/import/jsonImporter.ts')
const { executeGlobalSearch } = await import('../src/lib/searchEngine.ts')
const S = () => useCanvasStore.getState()

let passed = 0
let total = 0
const test = async (name, fn) => {
  total++
  try {
    await fn()
    passed++
    console.log(`[PASS] ${name}`)
  } catch (err) {
    console.log(`[FAIL] ${name}\n       ${err.message}`)
  }
}
const inBoard = (boardId) => Object.values(S().elements).filter((e) => e.boardId === boardId)
const cardFor = (boardId) => Object.values(S().elements).find((e) => e.type === 'board' && e.content.childBoardId === boardId)

console.log('====================================================')
console.log('MORE TOOLS & NEW BOARD TILE TESTS')
console.log('====================================================\n')

const NEW_TYPES = ['sketch', 'color', 'document', 'audio', 'video', 'map', 'heading', 'table']

await test('1. Every new tool creates a card with sensible defaults', () => {
  for (const type of NEW_TYPES) {
    const id = S().addElement(type, 100, 100)
    const el = S().elements[id]
    assert.ok(el, type)
    assert.equal(el.type, type)
    assert.ok(el.width > 0 && el.height > 0, `${type} size`)
    assert.ok(el.content && typeof el.content === 'object', `${type} content`)
  }
  const ids = NEW_TYPES.map((t) => Object.values(S().elements).find((e) => e.type === t))
  assert.equal(ids.find((e) => e.type === 'table').content.rows.length, 3)
  assert.equal(ids.find((e) => e.type === 'heading').content.text, 'Heading')
  assert.equal(ids.find((e) => e.type === 'sketch').content.strokes.length, 0)
})

await test('2. New cards persist, edit with undo, and survive a reload', async () => {
  const id = S().addElement('table', 0, 0)
  const before = S().elements[id].content
  S().updateElement(id, { content: { ...before, rows: [['A', 'B'], ['1', '2']] } })
  assert.deepEqual(S().elements[id].content.rows, [['A', 'B'], ['1', '2']])
  S().undo()
  assert.deepEqual(S().elements[id].content.rows, before.rows)
  S().redo()
  const saved = JSON.parse(storage.get('milanote_clone_storage_v1'))
  assert.deepEqual(saved.elements[id].content.rows, [['A', 'B'], ['1', '2']])
})

await test('3. Board tool: creates a grey "New Board" tile, no template, picker stays closed', () => {
  const boardId = S().createBoard('New Board', 'empty', undefined, { x: 300, y: 300 }, { pendingTemplate: true })
  const card = cardFor(boardId)
  assert.equal(card.content.pendingTemplate, true)
  assert.equal(card.content.title, 'New Board')
  assert.deepEqual([card.width, card.height], [120, 150])
  assert.equal(inBoard(boardId).length, 0)
  assert.equal(S().isTemplatePickerOpen, false)
})

await test('4. Clicking the tile opens the picker for that board; closing leaves the tile as is', () => {
  const boardId = S().createBoard('New Board', 'empty', undefined, { x: 0, y: 0 }, { pendingTemplate: true })
  S().openTemplatePicker({ x: 0, y: 0 }, boardId)
  assert.equal(S().isTemplatePickerOpen, true)
  assert.equal(S().templatePickerTargetBoardId, boardId)
  S().closeTemplatePicker()
  assert.equal(S().templatePickerTargetBoardId, null)
  assert.equal(cardFor(boardId).content.pendingTemplate, true)
})

await test('5. Choosing a template fills THAT board, renames it and keeps its tile on the parent', () => {
  const boardCountBefore = Object.keys(S().boards).length
  const boardId = S().createBoard('New Board', 'empty', undefined, { x: 0, y: 0 }, { pendingTemplate: true })
  S().openTemplatePicker(undefined, boardId)
  assert.equal(S().applyTemplateToBoard(boardId, 'weekly-plan', { keepExampleContent: false }), true)
  // The new board, plus only the template's own sub-boards (each backed by a card on it)
  const subBoards = Object.values(S().elements).filter((e) => e.type === 'board' && e.boardId === boardId).length
  assert.equal(Object.keys(S().boards).length, boardCountBefore + 1 + subBoards, 'no extra board created')
  assert.equal(S().boards[boardId].title, 'Weekly Plan')
  const card = cardFor(boardId)
  assert.equal(card.content.pendingTemplate, false)
  assert.equal(card.content.title, 'Weekly Plan')
  assert.deepEqual([card.width, card.height], [120, 150], 'stays a tile (name and card count below), not a header card')
  assert.deepEqual(
    inBoard(boardId).filter((e) => e.type === 'column').map((e) => e.content.title),
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  )
  assert.equal(S().isTemplatePickerOpen, false)
})

await test('6. Undo after choosing a template returns to the empty "New Board" tile', () => {
  const boardId = S().createBoard('New Board', 'empty', undefined, { x: 0, y: 0 }, { pendingTemplate: true })
  S().applyTemplateToBoard(boardId, 'ux-plan', { keepExampleContent: true })
  assert.ok(inBoard(boardId).length > 0)
  S().undo()
  assert.equal(inBoard(boardId).length, 0)
  assert.equal(cardFor(boardId).content.pendingTemplate, true)
  assert.equal(S().boards[boardId].title, 'New Board')
})

await test('7. "Empty board" keeps the name; a custom name is never overwritten; existing cards are kept', () => {
  const a = S().createBoard('New Board', 'empty', undefined, { x: 0, y: 0 }, { pendingTemplate: true })
  S().applyTemplateToBoard(a, 'empty')
  assert.equal(S().boards[a].title, 'New Board')
  assert.equal(cardFor(a).content.pendingTemplate, false)

  const b = S().createBoard('New Board', 'empty', undefined, { x: 0, y: 0 }, { pendingTemplate: true })
  S().renameBoard(b, 'Client brief')
  S().setActiveBoard(b)
  S().addElement('note', 10, 10)
  S().setActiveBoard(S().boards[b].parentId)
  S().applyTemplateToBoard(b, 'moodboard', { keepExampleContent: true })
  assert.equal(S().boards[b].title, 'Client brief')
  assert.ok(inBoard(b).filter((e) => e.type === 'note').length > 1, 'own note kept + template notes')
})

await test('8. Viewers cannot create tiles or apply templates', () => {
  const b = S().createBoard('New Board', 'empty', undefined, { x: 0, y: 0 }, { pendingTemplate: true })
  S().setActiveRole('viewer')
  assert.equal(S().createBoard('New Board', 'empty', undefined, { x: 0, y: 0 }, { pendingTemplate: true }), '')
  assert.equal(S().applyTemplateToBoard(b, 'weekly-plan'), false)
  assert.equal(S().addElement('table', 0, 0), '')
  S().setActiveRole('owner')
  assert.equal(cardFor(b).content.pendingTemplate, true)
})

await test('9. Video links: YouTube, Vimeo and files recognised; unsafe or unknown links rejected', () => {
  const yt = 'dQw4w9WgXcQ'
  for (const url of [
    `https://www.youtube.com/watch?v=${yt}`,
    `https://youtu.be/${yt}`,
    `youtube.com/shorts/${yt}`,
    `https://m.youtube.com/watch?v=${yt}&t=10`,
    `https://www.youtube.com/embed/${yt}`,
  ]) {
    const r = embeds.parseVideoUrl(url)
    assert.equal(r.kind, 'youtube', url)
    assert.equal(r.embedUrl, `https://www.youtube-nocookie.com/embed/${yt}`)
  }
  assert.equal(embeds.parseVideoUrl('https://vimeo.com/76979871').embedUrl, 'https://player.vimeo.com/video/76979871')
  assert.equal(embeds.parseVideoUrl('https://example.com/clip.mp4').kind, 'file')
  assert.equal(embeds.parseVideoUrl('javascript:alert(1)').kind, 'invalid')
  assert.equal(embeds.parseVideoUrl('https://example.com/page').kind, 'invalid')
  assert.equal(embeds.parseVideoUrl('https://www.youtube.com/watch?v=bad').kind, 'invalid')
  assert.equal(embeds.parseAudioUrl('data:audio/mp3;base64,AAAA').ok, false)
  assert.equal(embeds.parseAudioUrl('https://example.com/a.mp3').ok, true)
})

await test('10. Map and colour helpers', () => {
  assert.equal(embeds.mapEmbedUrl(' Eiffel Tower, Paris '), 'https://maps.google.com/maps?q=Eiffel%20Tower%2C%20Paris&z=14&output=embed')
  assert.equal(embeds.normalizeHex('abc'), '#AABBCC')
  assert.equal(embeds.normalizeHex('#5882f8'), '#5882F8')
  assert.equal(embeds.normalizeHex('blue'), null)
  assert.equal(embeds.readableTextOn('#FFFFFF'), '#1b2536')
  assert.equal(embeds.readableTextOn('#1B2536'), '#ffffff')
  assert.equal(embeds.hexToRgb('#5882F8'), '88, 130, 248')
})

await test('11. Device-only media URLs are not synced to the cloud', () => {
  const id = S().addElement('audio', 0, 0)
  S().updateElement(id, { content: { title: 'memo', url: 'blob:http://x/1', assetId: 'media_1' } })
  const row = canvasElementToDbElement(S().elements[id])
  assert.equal(row.content.url, '')
  assert.equal(row.content.assetId, 'media_1')
  const v = S().addElement('video', 0, 0)
  S().updateElement(v, { content: { title: 'yt', url: 'https://youtu.be/dQw4w9WgXcQ' } })
  assert.equal(canvasElementToDbElement(S().elements[v]).content.url, 'https://youtu.be/dQw4w9WgXcQ')
})

await test('12. Import accepts the new card types; search finds their text', () => {
  const pkg = {
    format: 'milanote_board_backup',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    board: { id: 'b', title: 'B', slug: 'b', parentId: null, createdAt: 1, updatedAt: 1 },
    elements: NEW_TYPES.map((type, i) => ({ id: `e${i}`, boardId: 'b', type, parentId: null, x: 0, y: 0, width: 10, height: 10, zIndex: 1, content: {} })),
    assets: {},
  }
  const v = validateBoardImportPackage(pkg)
  assert.equal(v.valid, true, JSON.stringify(v.errors))

  const h = S().addElement('heading', 0, 0)
  S().updateElement(h, { content: { text: 'Quarterly roadmap', size: 'large' } })
  const t = S().addElement('table', 0, 0)
  S().updateElement(t, { content: { rows: [['Owner', 'Due'], ['Priya', 'Friday']], headerRow: true } })
  const results = executeGlobalSearch('roadmap', S().boards, S().elements)
  assert.ok(results.some((r) => r.id?.includes?.(h) || JSON.stringify(r).includes(h)), 'heading found')
  const results2 = executeGlobalSearch('Priya', S().boards, S().elements)
  assert.ok(JSON.stringify(results2).includes(t), 'table cell found')
})

await test('13. Leaving a board while a template is previewed keeps it; leaving with nothing chosen changes nothing', () => {
  const home = S().activeBoardId
  const kept = S().createBoard('Moodboard', 'empty', home, { x: 0, y: 0 }, { pendingTemplate: true })
  S().setActiveBoard(kept)
  S().openTemplatePicker(undefined, kept)
  S().previewTemplate(kept, 'ux-plan')
  S().setActiveBoard(home) // back to Home without pressing "Use this template"
  assert.equal(S().activeBoardId, home)
  assert.equal(S().isTemplatePickerOpen, false)
  assert.equal(S().boards[kept].title, 'UX Project Plan', 'board renamed after the template')
  assert.ok(inBoard(kept).filter((e) => e.type === 'column').length === 5, 'template content saved')
  assert.equal(cardFor(kept).content.title, 'UX Project Plan', 'its tile on Home shows the template name')
  assert.equal(cardFor(kept).content.pendingTemplate, false)
  assert.ok(inBoard(kept).some((e) => e.type === 'image'), 'saved as shown, example content included')

  const untouched = S().createBoard('Moodboard', 'empty', home, { x: 0, y: 0 }, { pendingTemplate: true })
  S().setActiveBoard(untouched)
  S().openTemplatePicker(undefined, untouched)
  S().setActiveBoard(home)
  assert.equal(S().isTemplatePickerOpen, false, 'picker closed')
  assert.equal(inBoard(untouched).length, 0)
  assert.equal(cardFor(untouched).content.pendingTemplate, true, 'still waiting for a template')
})

console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`)
console.log('====================================================')
if (passed !== total) process.exit(1)
