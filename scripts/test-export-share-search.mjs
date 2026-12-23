// Export menu (PDF/PNG/Word/Markdown/Text/ZIP), Share dialog settings, board search panel.
// Run: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs scripts/test-export-share-search.mjs
// Optional: set PY_DOCX_PATH to a folder containing python-docx to validate .docx files with it.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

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

const { createZip, crc32, uniqueZipNames, formatBytes } = await import('../src/lib/export/zip.ts')
const docx = await import('../src/lib/export/documentExporter.ts')
const { listBundleItems } = await import('../src/lib/export/assetBundle.ts')
const share = await import('../src/lib/sharing/shareSettings.ts')
const search = await import('../src/lib/boardSearch.ts')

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

/** Runs Python with the bytes on stdin; returns stdout (throws on failure) */
function py(code, input) {
  const env = { ...process.env }
  if (process.env.PY_DOCX_PATH) env.PYTHONPATH = process.env.PY_DOCX_PATH
  const r = spawnSync('python', ['-c', code], { input: Buffer.from(input), env, encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`python: ${r.stderr}`)
  return r.stdout.trim()
}

// ---------------------------------------------------------------- fixtures
const t0 = 1_700_000_000_000
const board = (id, title, parentId, updatedAt = t0) => ({ id, title, slug: id, parentId, createdAt: t0, updatedAt })
const el = (id, boardId, type, content, extra = {}) => ({
  id, boardId, type, parentId: null, x: 0, y: 0, width: 100, height: 100, zIndex: 1, createdAt: t0, updatedAt: t0, content, ...extra,
})
const boards = {
  home: board('home', 'Home', null),
  proj: board('proj', 'Project Plan', 'home'),
  sub: board('sub', 'Research', 'proj'),
  other: board('other', 'Mood Board', 'home'),
}
const elements = Object.fromEntries(
  [
    el('h1', 'proj', 'heading', { text: 'Launch & Goals', size: 'large' }, { y: 0 }),
    el('n1', 'proj', 'note', { text: '<h1>Overview</h1><p>We <strong>ship</strong> in Q1.</p><ul><li>Design</li><li>Build</li></ul>' }, { y: 100 }),
    el('t1', 'proj', 'todo', { title: 'Next steps', tasks: [{ id: 'a', text: 'Kickoff', done: true }, { id: 'b', text: 'Review', done: false }] }, { y: 200 }),
    el('c1', 'proj', 'column', { title: 'Backlog' }, { y: 300, x: 0 }),
    el('c1a', 'proj', 'note', { text: 'Second in column' }, { parentId: 'c1', order: 1 }),
    el('c1b', 'proj', 'note', { text: 'First in column' }, { parentId: 'c1', order: 0 }),
    el('l1', 'proj', 'link', { url: 'https://example.com/a?b=(1)', title: 'Spec [v2]', description: 'The spec' }, { y: 300, x: 400 }),
    el('tb', 'proj', 'table', { rows: [['Owner', 'Due'], ['Priya | QA', 'Fri']], headerRow: true }, { y: 500 }),
    el('bc', 'proj', 'board', { title: 'Research', childBoardId: 'sub', headerColor: '#5882f8' }, { y: 600 }),
    el('doc', 'proj', 'document', { title: 'Brief', html: '<p>Client <em>brief</em></p>' }, { y: 700 }),
    el('img', 'proj', 'image', { caption: 'Hero', assetId: 'img_1', imageUrl: 'blob:x' }, { y: 800 }),
    el('s1', 'sub', 'note', { text: 'Interview notes' }),
    el('back', 'sub', 'board', { title: 'Project Plan', childBoardId: 'proj', headerColor: '#000' }), // cycle
    el('vid', 'sub', 'video', { title: 'Demo', url: 'https://cdn.example.com/demo.mp4' }),
    el('yt', 'sub', 'video', { title: 'YT', url: 'https://youtu.be/dQw4w9WgXcQ' }),
    el('m1', 'other', 'note', { text: 'x' }),
  ].map((e) => [e.id, e])
)

console.log('====================================================')
console.log('EXPORT / SHARE / SEARCH TESTS')
console.log('====================================================\n')

// ---------------------------------------------------------------- ZIP
await test('1. ZIP files open in Python with correct names, content and CRC', () => {
  const enc = new TextEncoder()
  const zip = createZip([
    { name: 'hello.txt', data: enc.encode('Hello ZIP') },
    { name: 'images/photo.png', data: new Uint8Array([137, 80, 78, 71, 0, 1, 2, 3]) },
    { name: 'images/photo.png', data: enc.encode('dup') },
    { name: '../evil/ünïcode.txt', data: enc.encode('safe path') },
  ])
  const out = py(
    "import sys,zipfile,io,json\nz=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))\nassert z.testzip() is None\nprint(json.dumps({n:z.read(n).hex() for n in z.namelist()}))",
    zip
  )
  const files = JSON.parse(out)
  assert.deepEqual(Object.keys(files), ['hello.txt', 'images/photo.png', 'images/photo (2).png', 'evil/ünïcode.txt'])
  assert.equal(Buffer.from(files['hello.txt'], 'hex').toString(), 'Hello ZIP')
  assert.equal(crc32(enc.encode('123456789')), 0xcbf43926, 'standard CRC-32 check value')
  assert.equal(formatBytes(6_186_598), '5.9 MB')
  assert.deepEqual(uniqueZipNames(['a.png', 'A.png']), ['a.png', 'A (2).png'])
})

// ---------------------------------------------------------------- linear document
await test('2. Note HTML becomes headings, paragraphs and lists; plain text bullets too', () => {
  const blocks = docx.htmlToBlocks('<h2>Title</h2><p>Hello <strong>bold</strong> &amp; more</p><ol><li>One</li><li>Two</li></ol>')
  assert.deepEqual(blocks.map((b) => b.kind), ['heading', 'paragraph', 'list'])
  assert.equal(blocks[1].text, 'Hello bold & more')
  assert.equal(blocks[1].md, 'Hello **bold** & more')
  assert.equal(blocks[2].ordered, true)
  const plain = docx.htmlToBlocks('Intro line\n\n• a\n• b')
  assert.deepEqual(plain.map((b) => b.kind), ['paragraph', 'list'])
})

await test('3. Board is read in order; columns keep their card order; sub-boards only when asked', () => {
  const without = docx.buildLinearDocument('proj', boards, elements, { includeSubBoards: false })
  const md = docx.toMarkdown(without)
  const order = ['Launch & Goals', 'Overview', 'Kickoff', 'Backlog', 'First in column', 'Second in column', 'Spec']
  let pos = -1
  for (const s of order) {
    const p = md.indexOf(s)
    assert.ok(p > pos, `"${s}" out of order`)
    pos = p
  }
  assert.ok(md.includes('- [x] Kickoff') && md.includes('- [ ] Review'), 'task checkboxes')
  assert.ok(md.includes('We **ship** in Q1.'), 'bold kept in Markdown')
  assert.ok(md.includes('| Owner | Due |') && md.includes('Priya \\| QA'), 'table with escaped pipe')
  assert.ok(md.includes('_Board: Research (1 board and 3 cards)_'), 'sub-board listed, not expanded')
  assert.ok(!md.includes('Interview notes'))

  const withSubs = docx.toMarkdown(docx.buildLinearDocument('proj', boards, elements, { includeSubBoards: true }))
  assert.ok(withSubs.includes('Interview notes'), 'sub-board expanded')
  assert.equal((withSubs.match(/Launch & Goals/g) || []).length, 1, 'cycle back to the parent is not expanded again')
  assert.ok(withSubs.includes('[Video: Demo](https://cdn.example.com/demo.mp4)'))
})

await test('4. Plain text export is readable', () => {
  const txt = docx.toPlainText(docx.buildLinearDocument('proj', boards, elements, { includeSubBoards: false }))
  assert.ok(txt.startsWith('PROJECT PLAN\n============'))
  assert.ok(txt.includes('[x] Kickoff'))
  assert.ok(txt.includes('Spec [v2]: https://example.com/a?b=(1)'))
  assert.ok(!/<[a-z]/i.test(txt), 'no HTML tags left')
})

await test('5. Word export is a valid .docx (opened with python-docx when available)', () => {
  const bytes = docx.toDocx(docx.buildLinearDocument('proj', boards, elements, { includeSubBoards: true }))
  // Every XML part is well-formed
  py(
    "import sys,zipfile,io\nfrom xml.dom import minidom\nz=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))\nassert set(['[Content_Types].xml','_rels/.rels','word/document.xml','word/styles.xml']).issubset(z.namelist())\n[minidom.parseString(z.read(n)) for n in z.namelist() if n.endswith('.xml') or n.endswith('.rels')]\nprint('ok')",
    bytes
  )
  if (process.env.PY_DOCX_PATH) {
    const out = py(
      "import sys,io,json,docx\nd=docx.Document(io.BytesIO(sys.stdin.buffer.read()))\nprint(json.dumps({'paras':[(p.style.name,p.text) for p in d.paragraphs],'tables':[[c.text for c in r.cells] for t in d.tables for r in t.rows]}))",
      bytes
    )
    const parsed = JSON.parse(out)
    const paras = parsed.paras
    assert.deepEqual(paras[0], ['Title', 'Project Plan'])
    assert.ok(paras.some(([s, t]) => s.startsWith('Heading') && t === 'Backlog'), 'column heading uses a Heading style')
    assert.ok(paras.some(([, t]) => t.includes('☑') && t.includes('Kickoff')), 'checked task')
    assert.deepEqual(parsed.tables[0], ['Owner', 'Due'])
    assert.ok(paras.some(([, t]) => t === 'Interview notes'), 'sub-board content included')
  } else {
    console.log('       (python-docx not available: checked ZIP structure and XML only)')
  }
})

await test('6. ZIP bundle lists images and files; YouTube links are not files', () => {
  const only = listBundleItems('proj', boards, elements, false)
  assert.deepEqual(only.map((i) => i.elementId), ['img'])
  const all = listBundleItems('proj', boards, elements, true)
  assert.deepEqual(all.map((i) => i.elementId).sort(), ['img', 'vid'])
  assert.ok(all.find((i) => i.elementId === 'vid').name.startsWith('Research/'), 'sub-board files in a folder')
})

// ---------------------------------------------------------------- share settings
await test('7. Invites: several emails, names with <email>, invalid and duplicates reported', () => {
  const r = share.parseInviteInput('Ana <ANA@x.com>, bob@y.co; not-an-email, ana@x.com', ['old@z.com'])
  assert.deepEqual(r.emails, ['ana@x.com', 'bob@y.co'])
  assert.deepEqual(r.invalid, ['not-an-email'])
  assert.deepEqual(r.duplicates, ['ana@x.com'])
  assert.deepEqual(share.parseInviteInput('old@z.com', ['old@z.com']).duplicates, ['old@z.com'])
})

await test('8. Links get a random token once; turning off and on keeps the same link', () => {
  let s = share.defaultShareSettings('proj')
  s = share.setReadOnlyLink(s, true)
  const token = s.readOnlyLink.token
  assert.ok(token && token.length >= 32)
  s = share.setReadOnlyLink(share.setReadOnlyLink(s, false), true)
  assert.equal(s.readOnlyLink.token, token)
  s = share.setEditorLink(s, true)
  assert.notEqual(s.editorLink.token, token, 'editor and viewer links differ')
  assert.equal(share.shareUrl('https://app.test', token, 'view'), `https://app.test/share/v/${token}`)
})

await test('9. Settings persist per board; passwords are stored only as a hash', async () => {
  let s = share.defaultShareSettings('proj')
  s = { ...s, editors: [{ email: 'ana@x.com', invitedAt: 1 }], notifyOnEdit: false }
  const hash = await share.hashPassword('secret-1')
  s = { ...s, readOnlyLink: { ...s.readOnlyLink, password: { enabled: true, hash } } }
  share.saveShareSettings(s)
  const back = share.loadShareSettings('proj')
  assert.equal(back.notifyOnEdit, false)
  assert.equal(back.editors[0].email, 'ana@x.com')
  assert.equal(back.readOnlyLink.password.hash, hash)
  assert.match(hash, /^[0-9a-f]{64}$/)
  assert.ok(!storage.get(share.SHARE_SETTINGS_KEY).includes('secret-1'), 'plain password never stored')
  assert.deepEqual(share.loadShareSettings('other').editors, [], 'other boards unaffected')
  assert.deepEqual(share.allInvitedPeople(), [{ email: 'ana@x.com', boardIds: ['proj'] }])
})

await test('10. Embed code is a safe iframe', () => {
  const code = share.embedCode('https://app.test/share/v/abc', 'Board "x" <script>')
  assert.ok(code.startsWith('<iframe src="https://app.test/share/v/abc"'))
  assert.ok(!code.includes('<script>'))
})

// ---------------------------------------------------------------- search
await test('11. Board summaries read like "3 boards, 2 cards and 1 doc"', () => {
  const list = Object.values(elements)
  assert.equal(search.boardSummary('proj', list), '1 board, 9 cards and 1 doc') // column children count as cards
  assert.equal(search.boardSummary('other', list), '1 card')
  assert.equal(search.boardSummary('empty', list), '0 cards')
  const two = [el('a', 'z', 'board', {}), el('b', 'z', 'board', {}), el('c', 'z', 'note', {}), el('d', 'z', 'document', {})]
  assert.equal(search.boardSummary('z', two), '2 boards, 1 card and 1 doc')
})

await test('12. Sorting: last viewed, last modified (includes card edits), relevance', () => {
  const views = { other: 300, proj: 200 }
  const viewed = search.listBoards({ boards, elements, views, query: '', sort: 'last-viewed' }).map((r) => r.id)
  assert.deepEqual(viewed.slice(0, 2), ['other', 'proj'])
  const els2 = { ...elements, s1: { ...elements.s1, updatedAt: t0 + 5000 } }
  const modified = search.listBoards({ boards, elements: els2, views, query: '', sort: 'last-modified' }).map((r) => r.id)
  assert.equal(modified[0], 'sub', 'editing a card makes its board "last modified"')
  const rel = search.listBoards({ boards, elements, views, query: 'res', sort: 'relevance' })
  assert.deepEqual(rel.map((r) => r.id), ['sub'])
  const row = search.listBoards({ boards, elements, views, query: '', sort: 'last-viewed' }).find((r) => r.id === 'sub')
  assert.equal(row.path, 'Home / Project Plan')
  assert.equal(row.headerColor, '#5882f8')
})

await test('13. "Shared with" filter limits boards to those shared with that person', () => {
  const rows = search.listBoards({ boards, elements, views: {}, query: '', sort: 'last-viewed', sharedWithBoardIds: ['proj'] })
  assert.deepEqual(rows.map((r) => r.id), ['proj'])
})

await test('14. Opening a board records the view time', () => {
  search.recordBoardView('sub', 42)
  assert.equal(search.getBoardViews().sub, 42)
})

console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`)
console.log('====================================================')
if (passed !== total) process.exit(1)
