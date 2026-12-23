// Generates the real example files behind the file cards in templates
// (public/templates/files) and src/lib/templateExampleFiles.ts.
// Run after adding a template with new file cards:
//   node scripts/generate-template-example-files.cjs
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const root = path.join(__dirname, '..')
const jiti = require('jiti')(__filename, { alias: { '@': path.join(root, 'src') } })
const lib = jiti(path.join(root, 'src/lib/boardTemplates.ts'))
const seenIds = new Set()
const all = []
for (const t of [...lib.BOARD_TEMPLATES, ...lib.ALL_GALLERY_TEMPLATES]) {
  if (seenIds.has(t.id)) continue
  seenIds.add(t.id)
  all.push({ id: t.id, title: t.title, els: t.generateContent('B') })
}
const outDir = path.join(root, 'public/templates/files')
fs.mkdirSync(outDir, { recursive: true })

// fileName -> template titles
const names = new Map()
for (const t of all)
  for (const e of t.els)
    if (e.type === 'file') {
      const n = e.content.fileName
      if (!names.has(n)) names.set(n, new Set())
      names.get(n).add(t.title)
    }

const slug = (s) => s.toLowerCase().replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'file'
const extOf = (n) => (/\.([a-z0-9]{1,5})$/i.exec(n)?.[1] || '').toLowerCase()
const titleOf = (n) => n.replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[-_]+/g, ' ').replace(/\s*\(.*\)\s*$/, '').trim()

function bodyLines(name, templates) {
  const t = [...templates]
  return [
    titleOf(name),
    `Example file from the ${t.length > 1 ? `${t.slice(0, -1).join(', ')} and ${t[t.length - 1]}` : t[0]} template${t.length > 1 ? 's' : ''}.`,
    'This file shows how documents sit on a board next to your notes, images and links.',
    'Replace it with your own file: drag a file onto the board, or use Upload in the left toolbar.',
    'Summary',
    'Key points, decisions and next steps for the project go here.',
    'Owner: Project team',
    'Status: Draft',
  ]
}

const TABLE = [
  ['Item', 'Owner', 'Status', 'Due'],
  ['Research', 'Sonia', 'Done', '05/03'],
  ['Concepts', 'Broc', 'In progress', '12/03'],
  ['Review', 'Paul', 'Not started', '19/03'],
  ['Launch', 'Team', 'Not started', '26/03'],
]

// ---------- PDF ----------
function pdf(lines) {
  const esc = (s) => s.replace(/[\\()]/g, (c) => '\\' + c).replace(/[^\x20-\x7e]/g, '?')
  let y = 760
  const ops = []
  lines.forEach((l, i) => {
    const size = i === 0 ? 22 : i === 4 ? 14 : 11
    const font = i === 0 || i === 4 ? 'F2' : 'F1'
    if (i === 4) y -= 10
    ops.push(`BT /${font} ${size} Tf 60 ${y} Td (${esc(l)}) Tj ET`)
    y -= i === 0 ? 46 : 20
  })
  ops.push('0.8 0.84 0.88 RG 60 744 m 535 744 l S')
  const stream = ops.join('\n')
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ]
  let out = '%PDF-1.4\n'
  const offs = []
  objs.forEach((o, i) => {
    offs.push(Buffer.byteLength(out))
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = Buffer.byteLength(out)
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`
  for (const o of offs) out += `${String(o).padStart(10, '0')} 00000 n \n`
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}

// ---------- ZIP (stored) ----------
function zip(files) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const [name, data] of files) {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8')
    const nameBuf = Buffer.from(name, 'utf8')
    const crc = zlib.crc32(buf) >>> 0
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0, 6)
    local.writeUInt16LE(0, 8)
    local.writeUInt16LE(0, 10)
    local.writeUInt16LE(0x21, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(buf.length, 18)
    local.writeUInt32LE(buf.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    local.writeUInt16LE(0, 28)
    locals.push(local, nameBuf, buf)
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0)
    c.writeUInt16LE(20, 4)
    c.writeUInt16LE(20, 6)
    c.writeUInt16LE(0, 8)
    c.writeUInt16LE(0, 10)
    c.writeUInt16LE(0, 12)
    c.writeUInt16LE(0x21, 14)
    c.writeUInt32LE(crc, 16)
    c.writeUInt32LE(buf.length, 20)
    c.writeUInt32LE(buf.length, 24)
    c.writeUInt16LE(nameBuf.length, 28)
    c.writeUInt32LE(offset, 42)
    centrals.push(c, nameBuf)
    offset += 30 + nameBuf.length + buf.length
  }
  const cd = Buffer.concat(centrals)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(cd.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, cd, end])
}

const x = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function docx(lines) {
  const para = (t, style) =>
    `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r>${style ? '<w:rPr><w:b/><w:sz w:val="' + (style === 'Title' ? 40 : 28) + '"/></w:rPr>' : ''}<w:t xml:space="preserve">${x(t)}</w:t></w:r></w:p>`
  const body = lines.map((l, i) => para(l, i === 0 ? 'Title' : i === 4 ? 'Heading1' : null)).join('')
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr/></w:body></w:document>`],
  ])
}

function xlsx(rows) {
  const col = (i) => String.fromCharCode(65 + i)
  const sheetRows = rows
    .map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => `<c r="${col(ci)}${ri + 1}" t="inlineStr"><is><t>${x(v)}</t></is></c>`).join('')}</row>`)
    .join('')
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`],
  ])
}

function rtf(lines) {
  const e = (s) => s.replace(/[\\{}]/g, (c) => '\\' + c).replace(/[^\x20-\x7e]/g, '?')
  return Buffer.from(`{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Calibri;}}\\f0\\fs22 ${lines.map((l, i) => (i === 0 ? `{\\b\\fs40 ${e(l)}}` : i === 4 ? `{\\b\\fs28 ${e(l)}}` : e(l))).join('\\par\\par ')}\\par}`, 'latin1')
}

const FONT = fs.readFileSync(path.join(root, 'node_modules/pdfjs-dist/standard_fonts/LiberationSans-Bold.ttf'))
const MP4 = 'https://www.w3schools.com/html/mov_bbb.mp4'
const MP3 = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'

const manifest = {}
for (const [name, templates] of names) {
  const ext = extOf(name)
  const lines = bodyLines(name, templates)
  const base = slug(name)
  let file = null
  let data = null
  let preview = { kind: 'text', lines }
  if (ext === 'pdf' || ext === 'ai') [file, data] = [`${base}.pdf`, pdf(lines)]
  else if (ext === 'docx') [file, data] = [`${base}.docx`, docx(lines)]
  else if (ext === 'doc') [file, data] = [`${base}.rtf`, rtf(lines)]
  else if (ext === 'xlsx' || ext === 'xls' || ext === 'xl') {
    ;[file, data] = [`${base}.xlsx`, xlsx(TABLE)]
    preview = { kind: 'table', rows: TABLE }
  } else if (ext === 'csv') {
    ;[file, data] = [`${base}.csv`, Buffer.from(TABLE.map((r) => r.join(',')).join('\n') + '\n')]
    preview = { kind: 'table', rows: TABLE }
  } else if (ext === 'ttf') [file, data] = [`${base}.ttf`, FONT]
  else if (ext === 'zip') [file, data] = [`${base}.zip`, zip([['README.txt', lines.join('\n') + '\n'], ['Font-Bold.ttf', FONT]])]
  else if (ext === 'mp4') {
    manifest[name] = { url: MP4 }
    continue
  } else if (ext === 'mp3') {
    manifest[name] = { url: MP3 }
    continue
  } else [file, data] = [`${base}.txt`, Buffer.from(lines.join('\n\n') + '\n')]
  fs.writeFileSync(path.join(outDir, file), data)
  manifest[name] = { url: `/templates/files/${file}`, preview }
}

const ts = `/**
 * Real example files behind the file cards in templates (generated into
 * public/templates/files), with the preview shown on the card and in the viewer.
 */
import type { FilePreview } from '@/types/elements'

export const TEMPLATE_EXAMPLE_FILES: Record<string, { url: string; preview?: FilePreview }> = ${JSON.stringify(manifest, null, 2)}
`
fs.writeFileSync(path.join(root, 'src/lib/templateExampleFiles.ts'), ts)
console.log('files', fs.readdirSync(outDir).length, 'manifest', Object.keys(manifest).length)
