// Board template picker: "Keep example content"
// Run: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs scripts/test-board-templates.mjs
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
const { BOARD_TEMPLATES, stripExampleContent } = await import('../src/lib/boardTemplates.ts')
const { isFreshBoard } = await import('../src/store/canvasStore.ts')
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

const boardElements = (boardId) => Object.values(S().elements).filter((e) => e.boardId === boardId)
const create = (templateId, keepExampleContent) =>
  S().createBoard('T', templateId, S().activeBoardId, { x: 0, y: 0 }, { keepExampleContent })

console.log('====================================================')
console.log('BOARD TEMPLATE PICKER TESTS')
console.log('====================================================\n')

await test('1. Default (no option) keeps the full example content, as before', () => {
  for (const t of BOARD_TEMPLATES) {
    const id = S().createBoard('T', t.id, S().activeBoardId, { x: 0, y: 0 })
    assert.equal(boardElements(id).length, t.generateContent('x').length, t.id)
  }
})

await test('2. Keep example content = true matches the template exactly', () => {
  for (const t of BOARD_TEMPLATES) {
    const id = create(t.id, true)
    assert.equal(boardElements(id).length, t.generateContent('x').length, t.id)
  }
})

await test('3. Column templates keep their headed columns; cards inside become empty placeholders', () => {
  for (const tid of ['weekly-plan', 'ux-plan']) {
    const id = create(tid, false)
    const els = boardElements(id)
    const full = BOARD_TEMPLATES.find((t) => t.id === tid).generateContent('x')
    const fullCols = full.filter((e) => e.type === 'column').map((e) => e.content.title)
    assert.deepEqual(els.filter((e) => e.type === 'column').map((e) => e.content.title), fullCols, tid)
    // Example text never survives: notes are emptied, to-dos reset to
    // placeholders, links and images are dropped
    const children = els.filter((e) => e.parentId)
    assert.ok(children.every((e) => e.type !== 'link' && e.type !== 'image'), `${tid}: no example links/images`)
    assert.ok(children.filter((e) => e.type === 'note').every((e) => e.content.text === ''), `${tid}: notes emptied`)
    assert.ok(
      children
        .filter((e) => e.type === 'todo')
        .every((e) => e.content.tasks.every((t) => t.text === 'Add a task...' && !t.done)),
      `${tid}: to-dos reset`
    )
  }
})

await test('4. Diagram templates keep empty boxes and the connectors between them', () => {
  for (const tid of ['sitemap', 'user-flow']) {
    const id = create(tid, false)
    const els = boardElements(id)
    const full = BOARD_TEMPLATES.find((t) => t.id === tid).generateContent('x')
    assert.equal(els.filter((e) => e.type === 'note').length, full.filter((e) => e.type === 'note').length, tid)
    assert.ok(els.filter((e) => e.type === 'note').every((e) => e.content.text === '' && !e.content.json), `${tid}: notes emptied`)
    assert.equal(els.filter((e) => e.type === 'line').length, full.filter((e) => e.type === 'line').length, tid)
    const ids = new Set(els.map((e) => e.id))
    assert.ok(els.filter((e) => e.type === 'line').every((l) => ids.has(l.content.sourceId) && ids.has(l.content.targetId)), 'no dangling connectors')
  }
})

await test('5. Moodboard without examples drops images and links; no dangling connectors', () => {
  const id = create('moodboard', false)
  const els = boardElements(id)
  assert.equal(els.filter((e) => e.type === 'image' || e.type === 'link').length, 0)
  const ids = new Set(els.map((e) => e.id))
  assert.ok(els.filter((e) => e.type === 'line').every((l) => ids.has(l.content.sourceId) && ids.has(l.content.targetId)))
})

await test('6. Empty board stays empty either way; a board card is placed on the parent', () => {
  const parent = S().activeBoardId
  const before = boardElements(parent).filter((e) => e.type === 'board').length
  const id = create('empty', false)
  assert.equal(boardElements(id).length, 0)
  assert.equal(boardElements(parent).filter((e) => e.type === 'board').length, before + 1)
})

await test('7. stripExampleContent never mutates the template output', () => {
  const full = BOARD_TEMPLATES.find((t) => t.id === 'sitemap').generateContent('x')
  const snapshot = JSON.stringify(full)
  stripExampleContent(full)
  assert.equal(JSON.stringify(full), snapshot)
})

await test('8. Creating a board closes the picker; undo removes board and card together', () => {
  S().openTemplatePicker({ x: 10, y: 10 })
  const parent = S().activeBoardId
  const cards = boardElements(parent).filter((e) => e.type === 'board').length
  const id = create('weekly-plan', false)
  assert.equal(S().isTemplatePickerOpen, false)
  S().undo()
  assert.equal(S().boards[id], undefined)
  assert.equal(boardElements(parent).filter((e) => e.type === 'board').length, cards)
})

await test('9. Choosing a template inside a fresh "New Board" renames THAT board, no sub-board', () => {
  const home = S().activeBoardId
  const boardId = S().createBoard('New Board', 'empty', home, { x: 0, y: 0 }, { pendingTemplate: true })
  S().setActiveBoard(boardId)
  assert.equal(isFreshBoard(S().boards, S().elements, boardId), true)
  const boardsBefore = Object.keys(S().boards).length
  // What the Board tool does inside a fresh board: target the current board
  S().openTemplatePicker(undefined, boardId)
  S().previewTemplate(boardId, 'ux-plan')
  assert.equal(S().commitTemplate(boardId, 'ux-plan', { keepExampleContent: false }), true)
  // The only new boards are the template's own sub-boards (Creative brief, Tasks…),
  // each backed by a card on this board
  const cardTargets = new Set(
    Object.values(S().elements).filter((e) => e.type === 'board' && e.boardId === boardId).map((e) => e.content.childBoardId)
  )
  assert.equal(Object.keys(S().boards).length, boardsBefore + cardTargets.size, 'no extra board created')
  assert.ok([...cardTargets].every((id) => S().boards[id]?.parentId === boardId), 'sub-boards have records under this board')
  assert.equal(S().boards[boardId].title, 'UX Project Plan', 'the board itself is renamed')
  const card = Object.values(S().elements).find((e) => e.type === 'board' && e.content.childBoardId === boardId)
  assert.equal(card.content.title, 'UX Project Plan', 'its card on the parent board is renamed too')
  assert.ok(
    Object.values(S().boards).filter((b) => b.parentId === boardId).every((b) => cardTargets.has(b.id)),
    'only the template sub-boards'
  )
  S().setActiveBoard(home)
})

await test('10. A board with content or a real name is not "fresh"', () => {
  const home = S().activeBoardId
  assert.equal(isFreshBoard(S().boards, S().elements, home), false, 'root is never fresh')
  const named = S().createBoard('Client brief', 'empty', home, { x: 0, y: 0 })
  assert.equal(isFreshBoard(S().boards, S().elements, named), false)
  const filled = S().createBoard('New Board', 'weekly-plan', home, { x: 0, y: 0 })
  assert.equal(isFreshBoard(S().boards, S().elements, filled), false)
})

console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`)
console.log('====================================================')
if (passed !== total) process.exit(1)
