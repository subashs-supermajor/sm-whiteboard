// Phase 2.12 — Board comments
// Exercises the real Zustand store (and the pure comment rules) in Node.
// Run: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs scripts/test-phase2-12-comments.mjs
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

// ---- Browser stand-ins: in-memory localStorage that survives "reloads" ----
const storage = new Map()
globalThis.window = {
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
  },
  addEventListener() {},
  innerWidth: 1272,
  innerHeight: 852,
}

const storeUrl = pathToFileURL(path.resolve('src/store/canvasStore.ts')).href
let reloads = 0
/** A fresh store instance reading what the previous one saved (= page refresh) */
async function loadStore() {
  const mod = await import(`${storeUrl}?reload=${reloads++}`)
  return mod.useCanvasStore
}

const svc = await import('../src/lib/comments/commentService.ts')
const { STORAGE_KEY, LOCAL_USER_KEY } = await import('../src/lib/persistence.ts')

console.log('====================================================')
console.log('PHASE 2.12 BOARD COMMENTS TEST SUITE')
console.log('====================================================\n')

let passed = 0
let total = 0
const queue = []
const test = (name, fn) => queue.push({ name, fn })

let store = await loadStore()
const S = () => store.getState()
const boardComments = (boardId = S().activeBoardId) => svc.commentsForBoard(S().comments, boardId)
const posOf = (id) => svc.resolveCommentPosition(S().comments[id], S().elements)
const ME = () => S().currentUser
const asUser = (user) => S().setCurrentUser(user)
const BOB = { id: 'user-bob', name: 'Bob Builder', avatarUrl: null }

// ---------------------------------------------------------------- placement & creation
test('1. Placement mode toggles; viewers cannot enter it', () => {
  S().setActiveRole('owner')
  S().setCommentPlacementMode(true)
  assert.equal(S().commentPlacementMode, true)
  S().setCommentPlacementMode(false)
  assert.equal(S().commentPlacementMode, false)
  S().setActiveRole('viewer')
  S().setCommentPlacementMode(true)
  assert.equal(S().commentPlacementMode, false, 'viewer cannot start placing comments')
  S().setActiveRole('owner')
})

test('2. Clicking the canvas opens a draft at world coordinates and leaves placement mode', () => {
  S().setCommentPlacementMode(true)
  assert.equal(S().startCommentDraft(420.5, -130.25), true)
  assert.equal(S().commentPlacementMode, false)
  assert.deepEqual(
    { x: S().commentDraft.x, y: S().commentDraft.y, board: S().commentDraft.boardId, att: S().commentDraft.attachedElementId },
    { x: 420.5, y: -130.25, board: S().activeBoardId, att: null }
  )
  assert.equal(boardComments().length, 0, 'a draft is not a comment')
})

test('3. Empty and whitespace-only comments are rejected; draft stays open', () => {
  for (const text of ['', '   ', '\n\t ']) {
    const res = S().postCommentDraft(text)
    assert.equal(res.ok, false)
  }
  assert.ok(S().commentDraft)
  assert.equal(boardComments().length, 0)
})

let c1
test('4. Posting creates exactly one comment with author, time and position', () => {
  const before = Date.now()
  const res = S().postCommentDraft('  First comment  ')
  assert.equal(res.ok, true)
  c1 = res.id
  const c = S().comments[c1]
  assert.equal(c.text, 'First comment', 'trimmed')
  assert.equal(c.authorId, ME().id)
  assert.equal(c.authorName, ME().name)
  assert.equal(c.boardId, S().activeBoardId)
  assert.deepEqual([c.x, c.y], [420.5, -130.25])
  assert.ok(c.createdAt >= before && c.edited === false && c.replies.length === 0)
  assert.equal(S().commentDraft, null, 'draft closed after posting')
  assert.equal(S().selectedCommentId, c1)
  assert.equal(S().postCommentDraft('again').ok, false, 'double submit cannot create a duplicate')
  assert.equal(boardComments().length, 1)
})

test('5. Cancelling a draft creates nothing', () => {
  S().startCommentDraft(0, 0)
  S().cancelCommentDraft()
  assert.equal(S().commentDraft, null)
  assert.equal(boardComments().length, 1)
})

// ---------------------------------------------------------------- editing
test('6. Editing updates the same comment, marks it edited, keeps author and creation time', async () => {
  const original = S().comments[c1]
  await new Promise((r) => setTimeout(r, 5))
  const res = S().editComment(c1, 'First comment (edited)')
  assert.equal(res.ok, true)
  const c = S().comments[c1]
  assert.equal(boardComments().length, 1, 'no new comment')
  assert.equal(c.text, 'First comment (edited)')
  assert.equal(c.edited, true)
  assert.ok(c.updatedAt > original.updatedAt)
  assert.equal(c.createdAt, original.createdAt)
  assert.equal(c.authorId, original.authorId)
})

test('7. Saving unchanged text does not mark a comment edited; empty edits are rejected', () => {
  const id = S().startCommentDraft(10, 10) && S().postCommentDraft('Unchanged').id
  assert.equal(S().editComment(id, 'Unchanged  ').ok, true)
  assert.equal(S().comments[id].edited, false)
  assert.equal(S().editComment(id, '   ').ok, false)
  assert.equal(S().comments[id].text, 'Unchanged')
  S().deleteComment(id)
})

// ---------------------------------------------------------------- replies
let r1, r2
test('8. Replies are added in order and counted', () => {
  r1 = S().addReply(c1, 'Reply one').id
  r2 = S().addReply(c1, 'Reply two').id
  const replies = S().comments[c1].replies
  assert.deepEqual(replies.map((r) => r.text), ['Reply one', 'Reply two'])
  assert.ok(replies[0].createdAt <= replies[1].createdAt)
  assert.equal(replies[0].commentId, c1)
  assert.equal(replies[0].authorId, ME().id)
  assert.equal(S().addReply(c1, '  ').ok, false, 'empty reply rejected')
  assert.equal(S().comments[c1].replies.length, 2)
})

test('9. Replies can be edited and deleted; counts update', () => {
  assert.equal(S().editReply(c1, r1, 'Reply one (edited)').ok, true)
  const edited = S().comments[c1].replies.find((r) => r.id === r1)
  assert.equal(edited.edited, true)
  assert.equal(edited.text, 'Reply one (edited)')
  assert.equal(S().deleteReply(c1, r2).ok, true)
  assert.equal(S().comments[c1].replies.length, 1)
  r2 = S().addReply(c1, 'Reply two again').id
  assert.equal(S().comments[c1].replies.length, 2)
})

// ---------------------------------------------------------------- undo / redo
test('10. Undo/redo covers create, edit, reply and delete', () => {
  const id = S().startCommentDraft(50, 50) && S().postCommentDraft('Undo me').id
  S().undo()
  assert.equal(S().comments[id], undefined, 'undo create')
  S().redo()
  assert.equal(S().comments[id].text, 'Undo me', 'redo create')

  S().editComment(id, 'Edited once')
  S().undo()
  assert.equal(S().comments[id].text, 'Undo me', 'undo edit')
  S().redo()
  assert.equal(S().comments[id].text, 'Edited once', 'redo edit')

  const rid = S().addReply(id, 'r').id
  S().undo()
  assert.equal(S().comments[id].replies.length, 0, 'undo reply')
  S().redo()
  assert.equal(S().comments[id].replies[0].id, rid, 'redo reply')

  S().deleteReply(id, rid)
  S().undo()
  assert.equal(S().comments[id].replies.length, 1, 'undo reply delete')

  S().deleteComment(id)
  assert.equal(S().comments[id], undefined)
  S().undo()
  assert.equal(S().comments[id].replies.length, 1, 'undo delete restores comment and replies')
  S().redo()
  assert.equal(S().comments[id], undefined, 'redo delete')
})

test('11. Dragging is one undo step that restores the start position', () => {
  const start = { ...S().comments[c1] }
  S().moveComment(c1, 500, -100)
  S().moveComment(c1, 600, -50)
  S().moveComment(c1, 700, 0)
  S().commitCommentMove(c1, start)
  assert.deepEqual([S().comments[c1].x, S().comments[c1].y], [700, 0])
  S().undo()
  assert.deepEqual([S().comments[c1].x, S().comments[c1].y], [start.x, start.y])
  S().redo()
  assert.deepEqual([S().comments[c1].x, S().comments[c1].y], [700, 0])
})

test('12. Undo does not drop element history: element edits and comments interleave correctly', () => {
  const noteId = S().addElement('note', 120, 120)
  const id = S().startCommentDraft(0, 300) && S().postCommentDraft('After note').id
  S().undo() // removes the comment only
  assert.ok(S().elements[noteId])
  assert.equal(S().comments[id], undefined)
  S().undo() // removes the note
  assert.equal(S().elements[noteId], undefined)
  S().redo()
  S().redo()
  assert.ok(S().elements[noteId] && S().comments[id])
  S().deleteComment(id)
  S().deleteElement(noteId)
})

// ---------------------------------------------------------------- deletion
test('13. Deleting a comment removes its replies', () => {
  const id = S().startCommentDraft(0, 0) && S().postCommentDraft('Doomed').id
  S().addReply(id, 'a')
  S().addReply(id, 'b')
  assert.equal(S().deleteComment(id).ok, true)
  assert.equal(S().comments[id], undefined)
  assert.equal(JSON.stringify(S().comments).includes('Doomed'), false)
})

// ---------------------------------------------------------------- attachment
let noteId, attachedId
test('14. Commenting on a card pins the comment beside it; it follows the card', () => {
  noteId = S().addElement('note', 600, 240)
  const note = S().elements[noteId]
  assert.equal(S().startCommentDraft(note.x + 10, note.y + 20, noteId), true)
  attachedId = S().postCommentDraft('About this note').id
  const c = S().comments[attachedId]
  assert.equal(c.attachedElementId, noteId)
  assert.equal(posOf(attachedId).attachment, 'attached')
  const before = posOf(attachedId)
  assert.equal(before.x, note.x + note.width + 16, 'placed to the right of the card')

  S().moveElement(noteId, note.x + 300, note.y + 120, true)
  const moved = S().elements[noteId]
  const after = posOf(attachedId)
  assert.deepEqual([after.x - moved.x, after.y - moved.y], [before.x - note.x, before.y - note.y], 'same offset')
})

test('15. Dragging an attached comment keeps it pinned with a new offset', () => {
  const start = { ...S().comments[attachedId] }
  const el = S().elements[noteId]
  S().moveComment(attachedId, el.x - 300, el.y + 50)
  S().commitCommentMove(attachedId, start)
  assert.equal(S().comments[attachedId].attachedElementId, noteId)
  assert.deepEqual(S().comments[attachedId].attachOffset, { x: -300, y: 50 })
  S().undo()
  assert.deepEqual(S().comments[attachedId].attachOffset, start.attachOffset)
})

test('16. Deleting the attached card keeps the comment, marks the attachment missing, keeps its place', () => {
  const lastPos = posOf(attachedId)
  S().deleteElement(noteId)
  const c = S().comments[attachedId]
  assert.ok(c, 'comment preserved')
  assert.equal(c.attachedElementId, noteId, 'attachment reference kept (undo can restore it)')
  const pos = posOf(attachedId)
  assert.equal(pos.attachment, 'missing')
  assert.deepEqual([pos.x, pos.y], [lastPos.x, lastPos.y], 'stays where it was')
  S().undo()
  assert.equal(posOf(attachedId).attachment, 'attached', 'undo of the card deletion re-attaches')
  S().redo()
  assert.equal(posOf(attachedId).attachment, 'missing')
})

// ---------------------------------------------------------------- boards & viewport
let otherBoard
test('17. Comments stay on their own board across navigation', () => {
  const home = S().activeBoardId
  const homeCount = boardComments(home).length
  otherBoard = S().createBoard('Comment Board', 'empty', home)
  S().setActiveBoard(otherBoard)
  assert.equal(boardComments(otherBoard).length, 0)
  const id = S().startCommentDraft(5, 5) && S().postCommentDraft('On the other board').id
  assert.equal(S().comments[id].boardId, otherBoard)
  S().setActiveBoard(home)
  assert.equal(boardComments(home).length, homeCount)
  assert.equal(boardComments(otherBoard).length, 1)
  S().setActiveBoard(otherBoard)
  assert.equal(boardComments().length, 1)
  S().setActiveBoard(home)
})

test('18. Zoom and pan do not change comment world positions', () => {
  const before = posOf(c1)
  S().setViewport(-812, 391, 1.9)
  S().setViewport(37, -12, 0.45)
  assert.deepEqual(posOf(c1), before)
  S().setViewport(0, 0, 1)
})

test('19. focusComment switches board, centres the comment and highlights it', () => {
  const id = boardComments(otherBoard)[0].id
  S().focusComment(id)
  assert.equal(S().activeBoardId, otherBoard)
  assert.equal(S().selectedCommentId, id)
  assert.equal(S().highlightedCommentId, id)
  const c = S().comments[id]
  const screenX = c.x * S().zoom + S().panX
  assert.ok(Math.abs(screenX + (272 / 2) * S().zoom - (1272 - 72) / 2) < 1, 'horizontally centred')
  S().setActiveBoard(S().getBoardHierarchy(otherBoard)[0].id)
})

test('20. Deleting a board removes its comments; undo restores them', () => {
  const id = boardComments(otherBoard)[0].id
  assert.equal(S().deleteBoard(otherBoard), true)
  assert.equal(S().comments[id], undefined, 'no orphaned comments')
  const saved = JSON.parse(storage.get(STORAGE_KEY))
  assert.equal(saved.comments[id], undefined, 'not in storage either')
  S().undo()
  assert.ok(S().comments[id])
})

// ---------------------------------------------------------------- persistence
test('21. Comments survive a reload (new store instance from storage)', async () => {
  const snapshot = JSON.stringify(S().comments)
  store = await loadStore()
  assert.equal(JSON.stringify(S().comments), snapshot)
  assert.equal(S().comments[c1].replies.length, 2)
  assert.equal(S().comments[c1].edited, true)
  assert.equal(ME().id, JSON.parse(storage.get(LOCAL_USER_KEY)).id, 'same local identity after reload')
})

test('22. Storage saved before comments existed loads unchanged, with no comments', async () => {
  const saved = JSON.parse(storage.get(STORAGE_KEY))
  const backup = storage.get(STORAGE_KEY)
  delete saved.comments
  storage.set(STORAGE_KEY, JSON.stringify(saved))
  store = await loadStore()
  assert.deepEqual(S().comments, {})
  assert.equal(Object.keys(S().boards).length, Object.keys(saved.boards).length, 'boards untouched')
  storage.set(STORAGE_KEY, backup)
  store = await loadStore()
})

test('23. A corrupt comment entry is dropped without losing the others', async () => {
  const saved = JSON.parse(storage.get(STORAGE_KEY))
  const count = Object.keys(saved.comments).length
  saved.comments.bad1 = { id: 'bad1', text: 42 }
  saved.comments.bad2 = null
  const backup = storage.get(STORAGE_KEY)
  storage.set(STORAGE_KEY, JSON.stringify(saved))
  store = await loadStore()
  assert.equal(Object.keys(S().comments).length, count)
  storage.set(STORAGE_KEY, backup)
  store = await loadStore()
})

// ---------------------------------------------------------------- permissions
test('24. Viewer: can read, cannot create, edit, reply, move, delete or undo', () => {
  S().setActiveRole('viewer')
  const snapshot = JSON.stringify(S().comments)
  assert.equal(S().startCommentDraft(0, 0), false)
  assert.equal(S().postCommentDraft('x').ok, false)
  assert.equal(S().editComment(c1, 'viewer edit').ok, false)
  assert.equal(S().addReply(c1, 'viewer reply').ok, false)
  assert.equal(S().deleteComment(c1).ok, false)
  assert.equal(S().deleteReply(c1, r1).ok, false)
  S().moveComment(c1, 9999, 9999)
  S().undo()
  assert.equal(JSON.stringify(S().comments), snapshot, 'nothing changed')
  assert.ok(boardComments().length > 0, 'still visible')
  S().setActiveRole('owner')
})

test('26. Signing in re-attributes this browser\'s offline comments to the account', () => {
  const local = ME()
  const mineBefore = Object.values(S().comments).filter((c) => c.authorId === local.id).length
  assert.ok(mineBefore > 0)
  S().setCurrentUser({ id: 'supabase-user-1', name: 'Real Name', avatarUrl: null })
  const mineAfter = Object.values(S().comments).filter((c) => c.authorId === 'supabase-user-1')
  assert.equal(mineAfter.length, mineBefore)
  assert.equal(mineAfter[0].authorName, 'Real Name')
  assert.equal(S().editComment(c1, 'Still editable after sign-in').ok, true)
  // A second account signing in on this browser cannot take them over
  S().setCurrentUser({ id: 'someone-else', name: 'Someone Else', avatarUrl: null })
  assert.equal(Object.values(S().comments).filter((c) => c.authorId === 'someone-else').length, 0)
  S().setCurrentUser({ id: 'supabase-user-1', name: 'Real Name', avatarUrl: null })
})

test('26. Another editor cannot edit, move or delete my comment, but can reply', () => {
  const mine = ME()
  asUser(BOB)
  S().setActiveRole('editor')
  assert.equal(S().editComment(c1, 'Bob was here').ok, false)
  assert.equal(S().deleteComment(c1).ok, false)
  assert.equal(S().editReply(c1, r1, 'Bob edit').ok, false)
  assert.equal(S().deleteReply(c1, r1).ok, false)
  const x = S().comments[c1].x
  S().moveComment(c1, x + 50, 0)
  assert.equal(S().comments[c1].x, x)
  const bobReply = S().addReply(c1, 'Bob replies')
  assert.equal(bobReply.ok, true)
  assert.equal(S().comments[c1].replies.at(-1).authorName, 'Bob Builder')
  assert.equal(S().editReply(c1, bobReply.id, 'Bob edits his reply').ok, true)

  // A board owner manages all comments but does not rewrite others' words
  S().setActiveRole('owner')
  assert.equal(S().editComment(c1, 'Owner rewrite').ok, false)
  asUser(mine) // back to the signed-in account
  assert.equal(ME().id, mine.id)
  S().setActiveRole('owner')
  assert.equal(S().deleteReply(c1, bobReply.id).ok, true, 'owner may delete anyone\'s reply')
})

// ---------------------------------------------------------------- pure rules
test('27. Permission matrix (pure rules)', () => {
  const own = { authorId: 'u1' }
  const other = { authorId: 'u2' }
  const ctx = (role) => ({ role, userId: 'u1' })
  assert.deepEqual(
    ['owner', 'editor', 'viewer'].map((r) => [
      svc.canCreateComments(ctx(r)),
      svc.canEditComment(ctx(r), own),
      svc.canEditComment(ctx(r), other),
      svc.canDeleteComment(ctx(r), own),
      svc.canDeleteComment(ctx(r), other),
    ]),
    [
      [true, true, false, true, true],
      [true, true, false, true, false],
      [false, false, false, false, false],
    ]
  )
})

test('28. Over-long comments are rejected', () => {
  assert.equal(svc.normalizeCommentText('x'.repeat(5001)).ok, false)
  assert.equal(svc.normalizeCommentText('x'.repeat(5000)).ok, true)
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
