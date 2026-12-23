// Workspace backup (one user's data -> another user's account), demo-data
// detection for first sign-in, and activity logging wrappers.
// Run: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs scripts/test-workspace-backup.mjs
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

const wb = await import('../src/lib/import/workspaceBackup.ts')
const { createInitialDemoData, isUntouchedDemoData, isUuid } = await import('../src/lib/persistence.ts')
const { useCanvasStore } = await import('../src/store/canvasStore.ts')
const { attachActivityLogging } = await import('../src/lib/activity/storeActivity.ts')
const { logActivity } = await import('../src/lib/activity/activityLog.ts')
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

// A small "user 1" workspace: Home > Projects > Sprint, with notes, a column,
// a line, an image and a file stored on the device
const t0 = 1_700_000_000_000
const b = (id, title, parentId) => ({ id, title, slug: id, parentId, createdAt: t0, updatedAt: t0 })
const el = (id, boardId, type, content, extra = {}) => ({
  id, boardId, type, parentId: null, x: 10, y: 20, width: 100, height: 80, zIndex: 1, createdAt: t0, updatedAt: t0, content, ...extra,
})
const user1 = {
  boards: { h: b('h', 'Home', null), p: b('p', 'Projects', 'h'), s: b('s', 'Sprint', 'p') },
  elements: {
    card1: el('card1', 'h', 'board', { title: 'Projects', childBoardId: 'p', headerColor: '#000' }),
    card2: el('card2', 'p', 'board', { title: 'Sprint', childBoardId: 's', headerColor: '#000' }),
    n1: el('n1', 'p', 'note', { text: '<p>Plan</p>', backgroundColor: '#fff', fontSize: 'medium' }),
    n2: el('n2', 'p', 'note', { text: '<p>Ship</p>', backgroundColor: '#fff', fontSize: 'medium' }),
    l1: el('l1', 'p', 'line', { sourceId: 'n1', targetId: 'n2', style: { stroke: '#000', strokeWidth: 2, dash: 'solid', path: 'straight' } }),
    col: el('col', 's', 'column', { title: 'Todo' }),
    inCol: el('inCol', 's', 'note', { text: '<p>In column</p>', backgroundColor: '#fff', fontSize: 'small' }, { parentId: 'col', order: 0 }),
    img: el('img', 's', 'image', { imageUrl: 'blob:http://x/1', assetId: 'asset-img', storagePath: 'u1board/x.png', cloudAssetId: 'c1' }),
    doc: el('doc', 's', 'file', { fileName: 'Plan.pdf', mimeType: 'application/pdf', size: 3, assetId: 'asset-doc', url: 'blob:http://x/2' }),
    gone: el('gone', 's', 'file', { fileName: 'Elsewhere.pdf', mimeType: 'application/pdf', size: 3, assetId: 'asset-missing' }),
  },
}
const readAsset = async (id) =>
  id === 'asset-missing' ? null : { mimeType: id === 'asset-img' ? 'image/png' : 'application/pdf', base64: Buffer.from(`data-${id}`).toString('base64') }

console.log('====================================================')
console.log('  Workspace backup, first sign-in upload, activity')
console.log('====================================================')

await test('1. Untouched demo data is recognised (not uploaded on first sign-in); edited demo data is not', () => {
  const demo = createInitialDemoData()
  assert.equal(isUntouchedDemoData(demo), true)
  const edited = createInitialDemoData()
  const anyId = Object.keys(edited.elements)[0]
  edited.elements[anyId] = { ...edited.elements[anyId], updatedAt: edited.elements[anyId].createdAt + 1000 }
  assert.equal(isUntouchedDemoData(edited), false, 'an edited card is real work')
  const extra = createInitialDemoData()
  extra.boards.mine = { id: 'mine', title: 'Mine', slug: 'mine', parentId: 'home', createdAt: 1, updatedAt: 1 }
  assert.equal(isUntouchedDemoData(extra), false, 'an added board is real work')
})

let backup
await test('2. Backup holds every board and card, the stored files, and no device- or account-specific links', async () => {
  const res = await wb.buildWorkspaceBackup({ ...user1, rootBoardId: 'h', ownerName: 'Sasikumar', readAsset, now: new Date(t0) })
  backup = res.backup
  assert.equal(backup.format, 'milanote_workspace_backup')
  assert.equal(backup.boards.length, 3)
  assert.equal(backup.elements.length, 10)
  assert.deepEqual(Object.keys(backup.assets).sort(), ['asset-doc', 'asset-img'])
  assert.equal(res.missingAssets, 1, 'a file stored on another device is reported, not silently lost')
  const img = backup.elements.find((e) => e.id === 'img')
  assert.equal(img.content.imageUrl, '', 'blob: URLs only work in the original tab')
  assert.equal(img.content.storagePath, undefined, 'the other account cannot read user 1\'s cloud storage')
  assert.equal(img.content.cloudAssetId, undefined)
  assert.deepEqual(backup.owner, { name: 'Sasikumar' })
  assert.ok(!JSON.stringify(backup).includes('@'), 'no email address in the file')
})

await test('3. Malformed or foreign files are refused before anything is imported', () => {
  assert.equal(wb.validateWorkspaceBackup({ format: 'something_else' }).valid, false)
  assert.equal(wb.validateWorkspaceBackup({ ...backup, rootBoardId: 'nope' }).valid, false)
  assert.equal(wb.validateWorkspaceBackup({ ...backup, version: '9.0.0' }).valid, false)
  assert.equal(wb.validateWorkspaceBackup({ ...backup, elements: [{ id: 1 }] }).valid, false)
  assert.equal(wb.validateWorkspaceBackup(backup).valid, true)
})

await test('4. Import plan: all-new ids, nesting kept, lines and board cards relinked, files remapped, one tile on the target board', () => {
  let n = 0
  const newId = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`
  const plan = wb.planWorkspaceImport(backup, {
    targetBoardId: 'user2-home',
    position: { x: 300, y: 200 },
    title: "Sasikumar's workspace",
    newId,
    now: t0 + 5,
    assetMap: { 'asset-img': { assetId: 'new-img', url: 'blob:new/1' }, 'asset-doc': { assetId: 'new-doc', url: 'blob:new/2' } },
  })
  const oldIds = new Set([...Object.keys(user1.boards), ...Object.keys(user1.elements)])
  assert.ok([...plan.boards, ...plan.elements].every((x) => !oldIds.has(x.id) && isUuid(x.id)), 'every id is a new UUID')
  const root = plan.boards.find((x) => x.id === plan.rootBoardId)
  assert.equal(root.title, "Sasikumar's workspace")
  assert.equal(root.parentId, 'user2-home', 'lands under the importing user\'s board')
  const projects = plan.boards.find((x) => x.title === 'Projects')
  const sprint = plan.boards.find((x) => x.title === 'Sprint')
  assert.equal(projects.parentId, root.id)
  assert.equal(sprint.parentId, projects.id, 'sub-boards keep their nesting')
  const line = plan.elements.find((e) => e.type === 'line')
  const notes = plan.elements.filter((e) => e.type === 'note' && e.boardId === projects.id).map((e) => e.id)
  assert.deepEqual([line.content.sourceId, line.content.targetId].sort(), notes.sort(), 'line joins the copied notes')
  const col = plan.elements.find((e) => e.type === 'column')
  assert.equal(plan.elements.find((e) => e.content.text === '<p>In column</p>').parentId, col.id, 'cards stay in their column')
  const cards = plan.elements.filter((e) => e.type === 'board' && e.id !== plan.cardId)
  assert.ok(cards.every((c) => plan.boards.some((x) => x.id === c.content.childBoardId)), 'board cards open the copied boards')
  assert.equal(plan.elements.find((e) => e.type === 'image').content.assetId, 'new-img')
  assert.equal(plan.elements.find((e) => e.type === 'image').content.imageUrl, 'blob:new/1')
  assert.equal(plan.elements.find((e) => e.content.fileName === 'Elsewhere.pdf').content.assetId, undefined, 'missing file: no broken reference')
  const tile = plan.elements.find((e) => e.id === plan.cardId)
  assert.deepEqual([tile.boardId, tile.x, tile.y, tile.content.childBoardId], ['user2-home', 300, 200, root.id])
  assert.deepEqual(plan.stats, { boards: 3, cards: 10, dropped: 0 })
})

await test('5. Store import: user 2 gets all of user 1\'s boards as their own, in one undoable step', async () => {
  attachActivityLogging()
  attachActivityLogging() // idempotent
  const home = S().activeBoardId
  const boardsBefore = Object.keys(S().boards).length
  const elementsBefore = Object.keys(S().elements).length
  const res = await S().importWorkspaceBackup(backup, { x: 120, y: 60 })
  assert.equal(res.success, true, res.error)
  assert.equal(res.boards, 3)
  assert.equal(Object.keys(S().boards).length, boardsBefore + 3)
  assert.equal(Object.keys(S().elements).length, elementsBefore + 11, '10 cards + the tile')
  const tile = Object.values(S().elements).find((e) => e.type === 'board' && e.content.childBoardId === res.boardId)
  assert.equal(tile.boardId, home)
  assert.equal(S().boards[res.boardId].title, "Sasikumar's workspace")
  assert.deepEqual(S().selectedElementIds, [tile.id])
  // A second import does not collide with the first
  const again = await S().importWorkspaceBackup(backup, { x: 400, y: 60 })
  assert.equal(S().boards[again.boardId].title, "Sasikumar's workspace (2)")
  S().undo()
  assert.equal(S().boards[again.boardId], undefined, 'undo removes the whole second import')
  assert.ok(S().boards[res.boardId], 'the first import stays')
})

await test('6. Importing a backup is refused for read-only viewers and for invalid files', async () => {
  const bad = await S().importWorkspaceBackup({ format: 'milanote_workspace_backup', version: '1.0.0', rootBoardId: 'x', boards: [], elements: [], assets: {} })
  assert.equal(bad.success, false)
  const role = S().activeRole
  useCanvasStore.setState({ activeRole: 'viewer' })
  const ro = await S().importWorkspaceBackup(backup)
  useCanvasStore.setState({ activeRole: role })
  assert.equal(ro.success, false)
})

await test('7. Wrapped store actions behave exactly as before; logging without a signed-in user is a no-op', () => {
  const id = S().createBoard('Logged board', 'empty', S().activeBoardId, { x: 0, y: 0 })
  assert.ok(S().boards[id])
  S().renameBoard(id, 'Renamed board')
  assert.equal(S().boards[id].title, 'Renamed board')
  const cardId = S().addElement('note', 0, 0)
  assert.ok(S().elements[cardId])
  S().deleteElement(cardId)
  assert.equal(S().elements[cardId], undefined)
  assert.equal(S().deleteBoard(id), true)
  assert.doesNotThrow(() => logActivity('board_created', { target_title: 'x'.repeat(500) }))
})

console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`)
console.log('====================================================')
if (passed !== total) process.exit(1)
