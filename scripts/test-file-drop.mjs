// Drag-and-drop of files and links onto the board: which card each becomes,
// layout of multi-drops, CSV/text previews, Word/Excel/PowerPoint previews,
// the File card in the store, cloud mapping, import, search and ZIP export.
// Run: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs scripts/test-file-drop.mjs
import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'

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

const fd = await import('../src/lib/fileDrop.ts')
const office = await import('../src/lib/officePreview.ts')
const { createZip, crc32 } = await import('../src/lib/export/zip.ts')
const { toDocx, buildLinearDocument } = await import('../src/lib/export/documentExporter.ts')
const { useCanvasStore } = await import('../src/store/canvasStore.ts')
const { canvasElementToDbElement } = await import('../src/lib/cloud/elementMapping.ts')
const { validateBoardImportPackage } = await import('../src/lib/import/jsonImporter.ts')
const { executeGlobalSearch } = await import('../src/lib/searchEngine.ts')
const { listBundleItems } = await import('../src/lib/export/assetBundle.ts')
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

/** ZIP with DEFLATE-compressed entries, like Word/Excel/PowerPoint write them */
function deflatedZip(files) {
  const enc = new TextEncoder()
  const locals = []
  const centrals = []
  let offset = 0
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = enc.encode(name)
    const data = enc.encode(text)
    const comp = deflateRawSync(data)
    const crc = crc32(data)
    const lh = Buffer.alloc(30)
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8)
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22)
    lh.writeUInt16LE(nameBytes.length, 26)
    const ch = Buffer.alloc(46)
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10)
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24)
    ch.writeUInt16LE(nameBytes.length, 28); ch.writeUInt32LE(offset, 42)
    locals.push(lh, nameBytes, comp)
    centrals.push(ch, nameBytes)
    offset += 30 + nameBytes.length + comp.length
  }
  const cd = Buffer.concat(centrals)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(Object.keys(files).length, 8); eocd.writeUInt16LE(Object.keys(files).length, 10)
  eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(offset, 16)
  return new Uint8Array(Buffer.concat([...locals, cd, eocd]))
}

console.log('====================================================')
console.log('  Drag & drop: files, links and previews')
console.log('====================================================')

await test('1. Files become the right card: image / video / audio / file (SVG stays a file)', () => {
  const c = (name, type) => fd.classifyFile({ name, type })
  assert.equal(c('photo.jpg', 'image/jpeg'), 'image')
  assert.equal(c('shot.webp', 'image/webp'), 'image')
  assert.equal(c('clip.mp4', 'video/mp4'), 'video')
  assert.equal(c('movie.mov', 'video/quicktime'), 'video')
  assert.equal(c('song.mp3', 'audio/mpeg'), 'audio')
  assert.equal(c('logo.svg', 'image/svg+xml'), 'file', 'SVG can carry scripts: shown as a file, never rendered')
  assert.equal(c('report.pdf', 'application/pdf'), 'file')
  assert.equal(c('budget.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), 'file')
  assert.equal(c('notes.docx', ''), 'file')
  // No MIME type from the OS: fall back to the extension
  assert.equal(c('IMG_0001.PNG', ''), 'image')
  assert.equal(c('voice.m4a', ''), 'audio')
})

await test('2. File kinds: badge label, name and colour for PDF, Word, Excel, PowerPoint, CSV, other', () => {
  const k = (n, m) => fd.fileKindInfo(n, m)
  assert.deepEqual([k('a.pdf').family, k('a.pdf').label], ['pdf', 'PDF'])
  assert.deepEqual([k('a.docx').family, k('a.docx').label, k('a.doc').family], ['word', 'DOCX', 'word'])
  assert.deepEqual([k('a.xlsx').family, k('a.xls').family, k('a.csv').family], ['excel', 'excel', 'csv'])
  assert.equal(k('deck.pptx').family, 'powerpoint')
  assert.equal(k('deck.pptx').name, 'PowerPoint presentation')
  assert.equal(k('archive.zip').family, 'archive')
  assert.equal(k('blob', 'application/pdf').family, 'pdf', 'MIME type used when there is no extension')
  assert.equal(k('weird.qqq').family, 'other')
  assert.notEqual(k('a.pdf').color, k('a.docx').color)
})

await test('3. Links: YouTube/Vimeo → video, image/audio/document links → their cards, pages → link', () => {
  assert.equal(fd.classifyUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'video')
  assert.equal(fd.classifyUrl('https://vimeo.com/76979871'), 'video')
  assert.equal(fd.classifyUrl('https://example.com/a/cat.JPG?w=200'), 'image')
  assert.equal(fd.classifyUrl('https://example.com/pod/ep1.mp3'), 'audio')
  assert.equal(fd.classifyUrl('https://example.com/files/Q3%20report.pdf'), 'file')
  assert.equal(fd.classifyUrl('https://example.com/data/budget.xlsx'), 'file')
  assert.equal(fd.classifyUrl('https://example.com/blog/post'), 'link')
  assert.equal(fd.classifyUrl('https://example.com/style.css'), 'link', 'code/text files are web pages here')
  assert.equal(fd.fileNameFromUrl('https://example.com/files/Q3%20report.pdf'), 'Q3 report.pdf')
})

await test('4. Dropped URL data: uri-list comments skipped, plain-text URL, www. gets https, unsafe schemes refused', () => {
  assert.deepEqual(fd.extractDroppedUrls('# comment\r\nhttps://a.com/x\r\nhttps://b.com', ''), ['https://a.com/x', 'https://b.com'])
  assert.deepEqual(fd.extractDroppedUrls('', 'https://a.com/page'), ['https://a.com/page'])
  assert.deepEqual(fd.extractDroppedUrls('', 'www.example.com/about'), ['https://www.example.com/about'])
  assert.deepEqual(fd.extractDroppedUrls('', 'https://a.com\nhttps://b.com'), ['https://a.com', 'https://b.com'])
  assert.deepEqual(fd.extractDroppedUrls('javascript:alert(1)', 'javascript:alert(1)'), [])
  assert.deepEqual(fd.extractDroppedUrls('', 'just some words'), [], 'ordinary text is not a link')
  assert.deepEqual(fd.extractDroppedUrls('https://a.com', 'https://a.com'), ['https://a.com'], 'no duplicates')
})

await test('5. Image dragged from a web page: <img src> read from the HTML (http/https only)', () => {
  assert.equal(fd.imageSrcFromHtml('<meta charset="utf-8"><img src="https://cdn.x.com/p?id=1&amp;s=2" alt="">'), 'https://cdn.x.com/p?id=1&s=2')
  assert.equal(fd.imageSrcFromHtml("<img alt='x' src='http://a.com/b'>"), 'http://a.com/b')
  assert.equal(fd.imageSrcFromHtml('<img src="data:image/png;base64,AAA">'), null)
  assert.equal(fd.imageSrcFromHtml('<p>no image</p>'), null)
})

await test('6. External vs internal drags: card moves and toolbar tools are never treated as uploads', () => {
  assert.equal(fd.isExternalDrag(['Files']), true)
  assert.equal(fd.isExternalDrag(['text/uri-list', 'text/plain']), true)
  assert.equal(fd.isExternalDrag(['application/milanote-element-id', 'text/plain']), false)
  assert.equal(fd.isExternalDrag(['application/milanote-tool']), false)
  assert.equal(fd.isExternalDrag([]), false)
})

await test('7. Several files are laid out in a grid from the drop point, 4 per row', () => {
  const p = fd.dropGridPositions(6, 100, 50)
  assert.equal(p.length, 6)
  assert.deepEqual(p[0], { x: 100, y: 50 })
  assert.deepEqual(p[3], { x: 100 + 3 * 300, y: 50 })
  assert.deepEqual(p[4], { x: 100, y: 50 + 280 }, 'fifth item starts a new row')
  assert.equal(new Set(p.map((q) => `${q.x},${q.y}`)).size, 6, 'no two items overlap')
})

await test('8. CSV/TSV preview: quotes, commas and line breaks inside fields, limited to 8×6', () => {
  const csv = 'Name,Note,Amount\r\n"Smith, J","said ""hi""",10\n"Multi\nline",x,20\n'
  const rows = fd.parseDelimited(csv)
  assert.deepEqual(rows[1], ['Smith, J', 'said "hi"', '10'])
  assert.equal(rows[2][0], 'Multi\nline')
  const big = Array.from({ length: 30 }, (_, r) => Array.from({ length: 12 }, (_, c) => `r${r}c${c}`).join(',')).join('\n')
  const prev = fd.previewFromText('big.csv', big)
  assert.equal(prev.kind, 'table')
  assert.equal(prev.rows.length, fd.PREVIEW_MAX_ROWS)
  assert.equal(prev.rows[0].length, fd.PREVIEW_MAX_COLS)
  const tsv = fd.previewFromText('a.tsv', 'a\tb\n1\t2')
  assert.deepEqual(tsv.rows, [['a', 'b'], ['1', '2']])
})

await test('9. Text preview: skips blank lines, strips BOM, keeps first 10 lines, clips long lines', () => {
  const prev = fd.previewFromText('notes.txt', '﻿Title\n\n\nline 2\n' + 'x'.repeat(500) + '\n' + 'more\n'.repeat(20))
  assert.equal(prev.kind, 'text')
  assert.equal(prev.lines[0], 'Title')
  assert.equal(prev.lines.length, fd.PREVIEW_MAX_LINES)
  assert.ok(prev.lines[2].length <= 160 && prev.lines[2].endsWith('…'))
  assert.equal(fd.previewFromText('empty.txt', '\n\n  \n'), undefined)
})

await test('10. Word preview from a deflated .docx: paragraphs, entities and tabs', async () => {
  const docx = deflatedZip({
    '[Content_Types].xml': '<Types/>',
    'word/document.xml':
      '<w:document><w:body>' +
      '<w:p><w:r><w:t>Project </w:t></w:r><w:r><w:t xml:space="preserve">brief</w:t></w:r></w:p>' +
      '<w:p></w:p>' +
      '<w:p><w:r><w:t>Costs &amp; risks &lt;draft&gt;</w:t></w:r></w:p>' +
      '<w:p><w:r><w:t>A</w:t><w:tab/><w:t>B</w:t></w:r></w:p>' +
      '</w:body></w:document>',
  })
  const prev = await office.officePreview('brief.docx', docx)
  assert.deepEqual(prev, { kind: 'text', lines: ['Project brief', 'Costs & risks <draft>', 'A B'] })
})

await test('11. Word preview also reads the app\'s own exported .docx (stored entries)', async () => {
  const doc = buildLinearDocument('b1', { b1: { id: 'b1', title: 'Launch plan', slug: 'b1', parentId: 'home', createdAt: 0, updatedAt: 0 } }, [
    { id: 'n1', boardId: 'b1', type: 'note', parentId: null, x: 0, y: 0, width: 100, height: 100, zIndex: 1, createdAt: 0, updatedAt: 0, content: { text: '<p>Ship on Friday</p>' } },
  ], false)
  const bytes = toDocx(doc)
  const prev = await office.officePreview('Launch plan.docx', bytes)
  assert.ok(prev && prev.kind === 'text', 'preview produced')
  assert.ok(prev.lines.some((l) => l.includes('Ship on Friday')), JSON.stringify(prev))
})

await test('12. Excel preview: shared strings, inline strings, numbers, booleans, gaps and sheet name', async () => {
  const xlsx = deflatedZip({
    'xl/workbook.xml': '<workbook><sheets><sheet name="Budget 2026" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/sharedStrings.xml': '<sst><si><t>Item</t></si><si><t>Cost</t></si><si><r><t>Rent </t></r><r><t>&amp; bills</t></r></si></sst>',
    'xl/worksheets/sheet1.xml':
      '<worksheet><sheetData>' +
      '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>' +
      '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>1200.5</v></c><c r="D2" t="b"><v>1</v></c></row>' +
      '<row r="3"><c r="A3" t="inlineStr"><is><t>Food</t></is></c><c r="B3"/></row>' +
      '</sheetData></worksheet>',
    'xl/worksheets/sheet2.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Other sheet</t></is></c></row></sheetData></worksheet>',
  })
  const prev = await office.officePreview('budget.xlsx', xlsx)
  assert.equal(prev.kind, 'table')
  assert.equal(prev.sheetName, 'Budget 2026')
  assert.deepEqual(prev.rows, [
    ['Item', 'Cost', '', ''],
    ['Rent & bills', '1200.5', '', 'TRUE'],
    ['Food', '', '', ''],
  ])
})

await test('13. PowerPoint preview: text of the first slide', async () => {
  const pptx = deflatedZip({
    'ppt/slides/slide1.xml': '<p:sld><a:p><a:r><a:t>Quarterly review</a:t></a:r></a:p><a:p><a:r><a:t>Revenue up 12%</a:t></a:r></a:p></p:sld>',
    'ppt/slides/slide2.xml': '<p:sld><a:p><a:r><a:t>Not shown</a:t></a:r></a:p></p:sld>',
  })
  const prev = await office.officePreview('deck.pptx', pptx)
  assert.deepEqual(prev, { kind: 'text', lines: ['Quarterly review', 'Revenue up 12%'] })
})

await test('14. Corrupt, non-ZIP or unsupported Office files give no preview instead of an error', async () => {
  assert.equal(await office.officePreview('broken.docx', new Uint8Array([1, 2, 3, 4, 5])), undefined)
  assert.equal(await office.officePreview('empty.xlsx', createZip([{ name: 'x.txt', data: new TextEncoder().encode('x') }])), undefined)
  assert.equal(await office.officePreview('old.doc', new Uint8Array(100)), undefined, '.doc (binary) has no preview')
})

await test('15. File card in the store: defaults, size by content, cloud row drops blob: URL, keeps preview', () => {
  const id = S().addElement('file', 40, 40, {
    fileName: 'Q3 report.pdf', mimeType: 'application/pdf', size: 52_000, assetId: 'media_1', url: 'blob:http://localhost/abc',
  })
  S().updateElement(id, fd.fileCardSize('pdf', undefined), false)
  const el = S().elements[id]
  assert.equal(el.type, 'file')
  assert.deepEqual([el.width, el.height], [300, 380], 'PDF cards are tall enough to read the first page')
  assert.equal(el.content.fileName, 'Q3 report.pdf')
  const row = canvasElementToDbElement(el)
  assert.equal(row.type, 'file')
  assert.equal(row.content.url, '', 'blob: URLs never reach the cloud')
  assert.equal(row.content.assetId, 'media_1')
  assert.deepEqual(fd.fileCardSize('excel', { kind: 'table', rows: [['a']] }), { width: 320, height: 250 })
  assert.deepEqual(fd.fileCardSize('word', undefined), { width: 240, height: 150 })
})

await test('16. File cards survive board import, are found by search (name and preview) and go in the ZIP export', () => {
  const boardId = S().activeBoardId
  const id = S().addElement('file', 0, 0, {
    fileName: 'Budget.xlsx', mimeType: '', size: 900, assetId: 'media_2',
    preview: { kind: 'table', rows: [['Item', 'Cost'], ['Hosting', '40']] },
  })
  const el = S().elements[id]
  const pkg = {
    format: 'milanote_board_backup',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    board: { id: 'b', title: 'B', slug: 'b', parentId: null, createdAt: 1, updatedAt: 1 },
    elements: [{ ...el, boardId: 'b' }],
    assets: {},
  }
  const v = validateBoardImportPackage(pkg)
  assert.ok(v.valid !== false && !(v.errors && v.errors.length), `import rejected file card: ${JSON.stringify(v.errors ?? v.error)}`)
  const byName = JSON.stringify(executeGlobalSearch('Budget', S().boards, S().elements))
  assert.ok(byName.includes(id), 'found by file name')
  const byCell = JSON.stringify(executeGlobalSearch('Hosting', S().boards, S().elements))
  assert.ok(byCell.includes(id), 'found by preview text')
  const items = listBundleItems(boardId, S().boards, S().elements, false)
  const item = items.find((it) => it.elementId === id)
  assert.ok(item, 'file listed in "download all files"')
  assert.equal(item.kind, 'file')
  assert.equal(item.name, 'Budget.xlsx', 'keeps its own name and extension')
})

console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`)
console.log('====================================================')
if (passed !== total) process.exit(1)
