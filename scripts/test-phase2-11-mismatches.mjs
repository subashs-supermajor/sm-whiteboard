// Phase 2.11 — app/database model alignment tests
// Run: node --experimental-strip-types scripts/test-phase2-11-mismatches.mjs
import assert from 'node:assert/strict'
import { generateId, isUuid, getRootBoardId } from '../src/lib/persistence.ts'
import { canvasElementToDbElement, dbElementToCanvasElement } from '../src/lib/cloud/elementMapping.ts'
import { computeSyncPlan, createBaseline, sortBoardsParentsFirst } from '../src/lib/cloud/syncPlan.ts'
import { SyncService } from '../src/lib/cloud/syncService.ts'
import { planLocalMigration } from '../src/lib/migration/migrationPlan.ts'
import { resolveEffectiveRole, checkNestedBoardAccess } from '../src/lib/sharing/sharingPermissions.ts'
import { createDefaultShareConfig, addCollaboratorToConfig, changeCollaboratorRoleInConfig } from '../src/lib/sharing/sharingService.ts'
import { dbShareToCollaborator, dbShareToShareLink, buildInviteRow, shareStatus } from '../src/lib/sharing/shareMapping.ts'
import { validateImageFile, assetStoragePath } from '../src/lib/imageStorage.ts'

console.log('====================================================')
console.log('PHASE 2.11 APP / DATABASE MODEL ALIGNMENT TESTS')
console.log('====================================================\n')

let passed = 0
let total = 0
const queue = []
const test = (name, fn) => queue.push({ name, fn })

const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const board = (id, parentId = null, title = id) => ({ id, title, slug: title.toLowerCase(), parentId, createdAt: 1, updatedAt: 1 })
const el = (id, boardId, extra = {}) => ({
  id, boardId, type: 'note', parentId: null, x: 0, y: 0, width: 10, height: 10, zIndex: 1,
  createdAt: 1, updatedAt: 1, content: { text: id }, ...extra,
})

// ---------------------------------------------------------------- IDs
test('1. generateId returns v4 UUIDs (prefix ignored) and they are unique', () => {
  const ids = new Set(Array.from({ length: 500 }, () => generateId('note')))
  assert.equal(ids.size, 500)
  for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  assert.equal(isUuid('note-123'), false)
})

test('2. getRootBoardId finds local "home" or the cloud root', () => {
  assert.equal(getRootBoardId({ home: board('home'), x: board('x', 'home') }), 'home')
  const r = U(1)
  assert.equal(getRootBoardId({ [U(2)]: board(U(2), r), [r]: board(r) }), r)
  assert.equal(getRootBoardId({}), null)
})

// ---------------------------------------------------------------- element mapping
test('3. Column order maps to sort_order and back; legacy content.order still reads', () => {
  const child = el(U(10), U(1), { parentId: U(9), order: 3 })
  const row = canvasElementToDbElement(child)
  assert.equal(row.sort_order, 3)
  assert.equal('order' in row.content, false, 'order must not be duplicated into content')
  assert.equal(dbElementToCanvasElement(row).order, 3)

  const legacy = { ...row, sort_order: null, content: { text: 'x', order: 7 } }
  const back = dbElementToCanvasElement(legacy)
  assert.equal(back.order, 7)
  assert.equal('order' in back.content, false)

  assert.equal(canvasElementToDbElement(el(U(11), U(1))).sort_order, null, 'canvas elements have no sort_order')
})

test('4. blob: image URLs are never written to the database', () => {
  const img = el(U(12), U(1), { type: 'image', content: { imageUrl: 'blob:http://x/abc', assetId: 'img_1', storagePath: `${U(1)}/a.png` } })
  const row = canvasElementToDbElement(img)
  assert.equal(row.content.imageUrl, '')
  assert.equal(row.content.storagePath, `${U(1)}/a.png`)
  const remote = el(U(13), U(1), { type: 'image', content: { imageUrl: 'https://example.com/a.png' } })
  assert.equal(canvasElementToDbElement(remote).content.imageUrl, 'https://example.com/a.png')
})

// ---------------------------------------------------------------- sync plan
test('5. Sync plan creates new boards parents-first and their elements', () => {
  const root = board(U(1))
  const baseline = createBaseline({ boards: { [U(1)]: root }, elements: {} })
  const grand = board(U(3), U(2))
  const child = board(U(2), U(1))
  const plan = computeSyncPlan(baseline, {
    boards: { [U(1)]: root, [U(3)]: grand, [U(2)]: child },
    elements: { [U(20)]: el(U(20), U(3)) },
  })
  assert.deepEqual(plan.boardCreates.map((b) => b.id), [U(2), U(3)])
  assert.deepEqual(plan.elementUpserts.map((e) => e.id), [U(20)])
})

test('6. Unchanged objects produce an empty plan; renames produce updates', () => {
  const state = { boards: { [U(1)]: board(U(1)) }, elements: { [U(20)]: el(U(20), U(1)) } }
  const baseline = createBaseline(state)
  const same = computeSyncPlan(baseline, state)
  assert.equal(same.boardCreates.length + same.boardUpdates.length + same.elementUpserts.length + same.elementDeletes.length, 0)

  const renamed = computeSyncPlan(baseline, { ...state, boards: { [U(1)]: { ...state.boards[U(1)], title: 'New' } } })
  assert.equal(renamed.boardUpdates.length, 1)
})

test('7. Deletes: elements deleted explicitly, boards top-most only, cascades not repeated', () => {
  const state = {
    boards: { [U(1)]: board(U(1)), [U(2)]: board(U(2), U(1)), [U(3)]: board(U(3), U(2)) },
    elements: { [U(20)]: el(U(20), U(1)), [U(21)]: el(U(21), U(2)), [U(22)]: el(U(22), U(3)) },
  }
  const baseline = createBaseline(state)
  const plan = computeSyncPlan(baseline, { boards: { [U(1)]: state.boards[U(1)] }, elements: {} })
  assert.deepEqual(plan.boardDeletes, [U(2)], 'only the top-most deleted board is sent')
  assert.deepEqual(plan.elementDeletes, [U(20)], 'elements of deleted boards cascade in the database')
  assert.deepEqual(plan.elementsCascaded.sort(), [U(21), U(22)].sort())
})

test('8. Non-UUID IDs are skipped, not sent', () => {
  const baseline = createBaseline({ boards: { [U(1)]: board(U(1)) }, elements: {} })
  const plan = computeSyncPlan(baseline, {
    boards: { [U(1)]: board(U(1)), 'board-legacy': board('board-legacy', U(1)) },
    elements: { 'note-legacy': el('note-legacy', U(1)) },
  })
  assert.equal(plan.boardCreates.length, 0)
  assert.equal(plan.elementUpserts.length, 0)
  assert.equal(plan.skipped.length, 2)
})

test('9. sortBoardsParentsFirst terminates on cycles', () => {
  const sorted = sortBoardsParentsFirst([board('a', 'b'), board('b', 'a'), board('c', 'a')])
  assert.equal(sorted.length, 3)
})

// ---------------------------------------------------------------- sync service
function mockExecutor({ failBoard } = {}) {
  const log = []
  return {
    log,
    async getUserId() { return U(99) },
    async createBoard(b) { log.push(['createBoard', b.id, b.parent_id, b.owner_id, b.workspace_id]); return b.id === failBoard ? { success: false, error: 'denied' } : { success: true } },
    async updateBoard(id) { log.push(['updateBoard', id]); return { success: true } },
    async deleteBoard(id) { log.push(['deleteBoard', id]); return { success: true } },
    async upsertElements(boardId, rows) { log.push(['upsert', boardId, rows.map((r) => r.id)]); return { success: true } },
    async deleteElements(ids) { log.push(['deleteElements', ids]); return { success: true } },
  }
}

test('10. SyncService writes in dependency order with workspace and owner', async () => {
  const exec = mockExecutor()
  const svc = new SyncService(exec, () => true)
  svc.maxRetries = 0
  const root = board(U(1))
  let state = { boards: { [U(1)]: root }, elements: { [U(20)]: el(U(20), U(1)), [U(21)]: el(U(21), U(1)) } }
  svc.startSession(U(50), state, () => state)

  state = {
    boards: { ...state.boards, [U(2)]: board(U(2), U(1)) },
    elements: { [U(20)]: state.elements[U(20)], [U(22)]: el(U(22), U(2)) },
  }
  assert.equal(await svc.flush(), true)
  assert.deepEqual(exec.log, [
    ['createBoard', U(2), U(1), U(99), U(50)],
    ['upsert', U(2), [U(22)]],
    ['deleteElements', [U(21)]],
  ])
  assert.equal(svc.getStatus(), 'synced')

  exec.log.length = 0
  assert.equal(await svc.flush(), true)
  assert.equal(exec.log.length, 0, 'second flush has nothing to send')
})

test('11. A failed board create blocks only its own subtree; retry resends just that', async () => {
  const exec = mockExecutor({ failBoard: U(2) })
  const svc = new SyncService(exec, () => true)
  svc.maxRetries = 0
  let state = { boards: { [U(1)]: board(U(1)) }, elements: {} }
  svc.startSession(U(50), state, () => state)
  state = {
    boards: { ...state.boards, [U(2)]: board(U(2), U(1)), [U(3)]: board(U(3), U(2)), [U(4)]: board(U(4), U(1)) },
    elements: { [U(30)]: el(U(30), U(2)), [U(31)]: el(U(31), U(4)) },
  }
  assert.equal(await svc.flush(), false)
  assert.equal(svc.getStatus(), 'error')
  const created = exec.log.filter((l) => l[0] === 'createBoard').map((l) => l[1])
  assert.deepEqual(created, [U(2), U(4)], 'child of the failed board is not attempted')
  assert.deepEqual(exec.log.filter((l) => l[0] === 'upsert'), [['upsert', U(4), [U(31)]]])

  exec.log.length = 0
  await svc.flush()
  assert.deepEqual(exec.log.filter((l) => l[0] === 'createBoard').map((l) => l[1]), [U(2)], 'already-confirmed boards are not resent')
})

test('12. Board deletion sends one delete and forgets the cascaded subtree', async () => {
  const exec = mockExecutor()
  const svc = new SyncService(exec, () => true)
  let state = {
    boards: { [U(1)]: board(U(1)), [U(2)]: board(U(2), U(1)), [U(3)]: board(U(3), U(2)) },
    elements: { [U(40)]: el(U(40), U(3)) },
  }
  svc.startSession(U(50), state, () => state)
  state = { boards: { [U(1)]: state.boards[U(1)] }, elements: {} }
  await svc.flush()
  assert.deepEqual(exec.log, [['deleteBoard', U(2)]])
  exec.log.length = 0
  await svc.flush()
  assert.equal(exec.log.length, 0)
})

test('13. Inactive service (not configured) never writes', async () => {
  const exec = mockExecutor()
  const svc = new SyncService(exec, () => false)
  const state = { boards: {}, elements: {} }
  svc.startSession(U(50), state, () => ({ boards: { [U(1)]: board(U(1)) }, elements: {} }))
  assert.equal(await svc.flush(), true)
  assert.equal(exec.log.length, 0)
})

// ---------------------------------------------------------------- migration plan
function sampleSnapshot() {
  const boards = {
    'board-child': board('board-child', 'home', 'Child'), // listed before its parent
    home: board('home', null, 'Home'),
    'board-orphan': board('board-orphan', 'missing', 'Orphan'),
  }
  const elements = {
    'col-1': el('col-1', 'home', { type: 'column', content: { title: 'C' } }),
    'note-in-col': el('note-in-col', 'home', { parentId: 'col-1', order: 2 }),
    'note-bad-parent': el('note-bad-parent', 'home', { parentId: 'note-in-col' }),
    'elem-card': el('elem-card', 'home', { type: 'board', content: { title: 'Child', childBoardId: 'board-child', headerColor: '#000' } }),
    'line-1': el('line-1', 'home', { type: 'line', content: { sourceId: 'col-1', targetId: 'elem-card', style: {} } }),
    'img-a-home': el('img-a-home', 'home', { type: 'image', content: { assetId: 'img_a', imageUrl: 'blob:x' } }),
    'img-a-child': el('img-a-child', 'board-child', { type: 'image', content: { assetId: 'img_a', imageUrl: 'blob:y' } }),
    'img-svg': el('img-svg', 'home', { type: 'image', content: { assetId: 'img_svg', imageUrl: 'blob:z' } }),
    'lost-el': el('lost-el', 'no-such-board'),
  }
  const blob = new Blob(['x'], { type: 'image/png' })
  const images = [
    { id: 'img_a', blob, mimeType: 'image/png', createdAt: 1 },
    { id: 'img_svg', blob, mimeType: 'image/svg+xml', createdAt: 1 },
    { id: 'img_unused', blob, mimeType: 'image/png', createdAt: 1 },
  ]
  return { boards, elements, images }
}

function plan() {
  let n = 100
  return planLocalMigration({ ...sampleSnapshot(), workspaceId: U(50), userId: U(99), newId: () => U(n++) })
}

test('14. Migration plan: boards parents-first; dangling parent becomes top-level', () => {
  const p = plan()
  const ids = p.boards.map((b) => b.id)
  const home = p.idMappings.home
  const child = p.boards.find((b) => b.title === 'Child')
  assert.ok(ids.indexOf(home) < ids.indexOf(child.id))
  assert.equal(child.parent_id, home)
  assert.equal(p.boards.find((b) => b.title === 'Orphan').parent_id, null)
  assert.ok(p.boards.every((b) => b.workspace_id === U(50) && b.owner_id === U(99) && isUuid(b.id)))
})

test('15. Migration plan: every image is uploaded into the folder of the board that shows it', () => {
  const p = plan()
  assert.equal(p.assets.length, 2, 'img_a once per board; SVG skipped')
  for (const a of p.assets) {
    assert.ok(a.storagePath.startsWith(`${a.cloudBoardId}/`))
    assert.equal(a.storagePath, assetStoragePath(a.cloudBoardId, a.cloudAssetId, 'image/png'))
  }
  assert.notEqual(p.assets[0].cloudBoardId, p.assets[1].cloudBoardId)

  const rows = Object.values(p.elementsByBoard).flat()
  const childImg = rows.find((r) => r.id === p.idMappings['img-a-child'])
  const asset = p.assets.find((a) => a.cloudBoardId === childImg.board_id)
  assert.equal(childImg.content.storagePath, asset.storagePath)
  assert.equal(childImg.content.imageUrl, '', 'blob URL stripped')
  assert.ok(p.warnings.some((w) => w.includes('image/svg+xml')))
  assert.ok(p.warnings.some((w) => w.includes('not used by any card')))
})

test('16. Migration plan: references remapped, invalid parents cleared, order kept', () => {
  const p = plan()
  const rows = Object.fromEntries(Object.values(p.elementsByBoard).flat().map((r) => [r.id, r]))
  const m = p.idMappings
  assert.equal(rows[m['note-in-col']].parent_id, m['col-1'])
  assert.equal(rows[m['note-in-col']].sort_order, 2)
  assert.equal(rows[m['note-bad-parent']].parent_id, null, 'a note cannot be a parent')
  assert.equal(rows[m['elem-card']].content.childBoardId, m['board-child'])
  assert.equal(rows[m['line-1']].content.sourceId, m['col-1'])
  assert.equal(rows[m['line-1']].content.targetId, m['elem-card'])
  assert.equal(m['lost-el'], undefined)
  assert.ok(Object.values(rows).every((r) => isUuid(r.id) && isUuid(r.board_id)))
})

test('17. Migration plan: ID mappings carry the correct entity types', () => {
  const p = plan()
  const type = (local) => p.mappings.find((x) => x.local_id === local)?.entity_type
  assert.equal(type('home'), 'board')
  assert.equal(type('img-a-home'), 'element', 'image cards are elements')
  assert.equal(type('col-1'), 'element')
  assert.equal(type('img_a@home'), 'asset')
  const keys = p.mappings.map((x) => `${x.entity_type}:${x.local_id}`)
  assert.equal(new Set(keys).size, keys.length, 'no duplicate mapping keys')
})

// ---------------------------------------------------------------- permissions
test('18. Invited editor cannot create nested boards; owner can', () => {
  let config = createDefaultShareConfig('b1', 'owner-1')
  config = addCollaboratorToConfig(config, 'ed@example.com', 'editor').config
  const b = board('b1')
  const editor = resolveEffectiveRole({ userEmail: 'ed@example.com', targetBoardId: 'b1' }, config, b)
  assert.equal(editor.effectiveRole, 'editor')
  assert.equal(editor.source, 'invite')
  assert.ok(editor.permissions.includes('board:edit_element'))
  assert.ok(!editor.permissions.includes('board:create_nested_board'))

  const owner = resolveEffectiveRole({ userId: 'owner-1', targetBoardId: 'b1' }, config, b)
  assert.ok(owner.permissions.includes('board:create_nested_board'))
})

test('19. Per-board grants do not extend into nested boards; owner access does', () => {
  let config = createDefaultShareConfig('b1', 'owner-1')
  config = addCollaboratorToConfig(config, 'ed@example.com', 'editor').config
  const parent = board('b1')
  const child = board('b2', 'b1')
  const viaInvite = resolveEffectiveRole({ userEmail: 'ed@example.com', targetBoardId: 'b1' }, config, parent)
  const denied = checkNestedBoardAccess(viaInvite, null, child, { userEmail: 'ed@example.com', targetBoardId: 'b2' })
  assert.equal(denied.hasAccess, false)

  const viaOwner = resolveEffectiveRole({ userId: 'owner-1', targetBoardId: 'b1' }, config, parent)
  const inherited = checkNestedBoardAccess(viaOwner, null, child, { userId: 'owner-1', targetBoardId: 'b2' })
  assert.equal(inherited.hasAccess, true)
  assert.equal(inherited.effectiveRole, 'owner')
})

test('20. Invitations and role changes cannot grant ownership', () => {
  let config = createDefaultShareConfig('b1', 'owner-1')
  assert.equal(addCollaboratorToConfig(config, 'x@example.com', 'owner').success, false)
  const added = addCollaboratorToConfig(config, 'x@example.com', 'viewer')
  config = added.config
  assert.equal(changeCollaboratorRoleInConfig(config, added.collaborator.userId, 'owner').success, false)
})

// ---------------------------------------------------------------- cloud shares
test('21. board_shares rows map to collaborators and links without tokens', () => {
  const now = Date.parse('2026-11-20T00:00:00Z')
  const row = {
    id: U(60), board_id: U(1), user_id: U(61), role: 'owner', access_type: 'invite',
    invited_email: null, invited_by: U(99), accepted_at: null, expires_at: null, revoked_at: null,
    created_at: '2026-11-01T00:00:00Z',
  }
  const c = dbShareToCollaborator(row, { display_name: 'Ana' }, now)
  assert.equal(c.role, 'editor', 'legacy owner share rows grant editor')
  assert.equal(c.status, 'pending')
  assert.equal(c.name, 'Ana')
  assert.equal(shareStatus({ ...row, revoked_at: '2026-11-02T00:00:00Z' }, now), 'revoked')
  assert.equal(shareStatus({ ...row, expires_at: '2026-11-10T00:00:00Z' }, now), 'expired')
  const emailOnly = dbShareToCollaborator({ ...row, user_id: null, invited_email: 'a@b.co' }, null, now)
  assert.equal(emailOnly.userId, `invite:${U(60)}`)

  const link = dbShareToShareLink({ ...row, access_type: 'link', role: 'viewer' }, now)
  assert.equal(link.token, null)
  assert.equal(link.url, null)
})

test('22. buildInviteRow enforces the database rules', () => {
  const now = Date.now()
  assert.equal(buildInviteRow({ boardId: U(1), userId: U(2), role: 'owner' }).ok, false)
  assert.equal(buildInviteRow({ boardId: U(1), role: 'viewer' }).ok, false)
  assert.equal(buildInviteRow({ boardId: U(1), email: 'bad', role: 'viewer' }).ok, false)
  assert.equal(buildInviteRow({ boardId: U(1), userId: U(2), role: 'viewer', expiresAt: now - 1 }, now).ok, false)
  const ok = buildInviteRow({ boardId: U(1), email: '  Ana@Example.COM ', role: 'editor' })
  assert.equal(ok.ok, true)
  assert.equal(ok.row.invited_email, 'ana@example.com')
  assert.equal(ok.row.access_type, 'invite')
  assert.equal('token_hash' in ok.row, false)
})

// ---------------------------------------------------------------- images
test('23. SVG uploads are rejected; PNG accepted', () => {
  const svg = new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' })
  const png = new File(['x'], 'a.png', { type: 'image/png' })
  assert.equal(validateImageFile(svg).valid, false)
  assert.match(validateImageFile(svg).error, /SVG/)
  assert.equal(validateImageFile(png).valid, true)
})

// ---------------------------------------------------------------- runner
for (const { name, fn } of queue) {
  total++
  try {
    await fn()
    passed++
    console.log(`[PASS] ${name}`)
  } catch (err) {
    console.log(`[FAIL] ${name}\n       ${err.message}`)
  }
}
console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`)
console.log('====================================================')
if (passed !== total) process.exit(1)
