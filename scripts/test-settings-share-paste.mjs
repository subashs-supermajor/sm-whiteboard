// Settings (preferences), card overlap, number/time formatting, pasted links.
// Run: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs scripts/test-settings-share-paste.mjs
import assert from 'node:assert/strict'

const storage = new Map()
globalThis.window = {
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
  },
  addEventListener() {},
}

const prefs = await import('../src/lib/preferences.ts')
const { pushDownForGrowth } = await import('../src/lib/overlap.ts')
const { formatCell } = await import('../src/lib/tableFormat.ts')
const { formatDueDate, formatDueTime } = await import('../src/lib/todoDates.ts')
const fileDrop = await import('../src/lib/fileDrop.ts')
const { translate } = await import('../src/lib/i18n.ts')
const { inkWidthFactor } = await import('../src/lib/ink.ts')
const { shareEmbedCode, shareLinkUrl } = await import('../src/lib/sharing/shareState.ts')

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

await test('1. Preferences: malformed or unknown values fall back to defaults', () => {
  const p = prefs.sanitizePreferences({
    interfaceSize: 'huge',
    colorScheme: 'dark',
    toolbarTools: ['note', 'note', 'evil', 'draw'],
    numberLocale: '<script>',
    currency: 'usd',
    notifications: { invites: { desktop: 'yes', email: false } },
  })
  assert.equal(p.interfaceSize, 'medium')
  assert.equal(p.colorScheme, 'dark')
  assert.deepEqual(p.toolbarTools, ['note', 'draw'], 'duplicates and unknown tools dropped')
  assert.equal(p.numberLocale, 'auto')
  assert.equal(p.currency, 'USD')
  assert.deepEqual(p.notifications.invites, { desktop: false, email: false })
})

await test('2. Preferences: saved in this browser, and only changes from the defaults go to the account', () => {
  const store = prefs.usePreferences.getState()
  store.set({ showGrid: false, language: 'fr' })
  const saved = JSON.parse(storage.get(prefs.PREFERENCES_KEY))
  assert.equal(saved.showGrid, false)
  assert.equal(saved.language, 'fr')
  const diff = prefs.preferencesDiff(prefs.getPreferences())
  assert.deepEqual(Object.keys(diff).sort(), ['language', 'showGrid', 'updatedAt'])
  store.reset(['showGrid', 'language'])
  assert.equal(prefs.getPreferences().showGrid, true)
})

await test('3. Preferences: the account copy wins only when it is newer', () => {
  const store = prefs.usePreferences.getState()
  store.set({ timeFormat: '24h' })
  const localTime = prefs.getPreferences().updatedAt
  store.adoptAccountCopy({ timeFormat: '12h', updatedAt: localTime - 1000 })
  assert.equal(prefs.getPreferences().timeFormat, '24h', 'older account copy ignored')
  store.adoptAccountCopy({ timeFormat: '12h', updatedAt: localTime + 1000 })
  assert.equal(prefs.getPreferences().timeFormat, '12h', 'newer account copy adopted')
})

await test('4. Interface size steps and stops at the ends', () => {
  assert.equal(prefs.nextInterfaceSize('medium', 1), 'large')
  assert.equal(prefs.nextInterfaceSize('large', 1), 'large')
  assert.equal(prefs.nextInterfaceSize('small', -1), 'small')
})

await test('5. Overlap: cards below a growing card move down, and so do cards below them; cards beside it stay', () => {
  const grown = { id: 'a', x: 0, y: 0, width: 200, height: 300 }
  const others = [
    { id: 'b', x: 50, y: 120, width: 200, height: 100 }, // just under the old bottom (100)
    { id: 'c', x: 50, y: 240, width: 200, height: 100 }, // under b
    { id: 'd', x: 400, y: 120, width: 200, height: 100 }, // beside, not below
    { id: 'e', x: 0, y: 900, width: 200, height: 100 }, // far below, untouched
  ]
  const moved = pushDownForGrowth(grown, 100, others)
  assert.equal(moved.get('b'), 320, 'b sits 20px under the new bottom')
  assert.equal(moved.get('c'), 440, 'c moves under b')
  assert.equal(moved.has('d'), false)
  assert.equal(moved.has('e'), false)
  assert.equal(pushDownForGrowth(grown, 400, others).size, 0, 'shrinking moves nothing')
})

await test('6. Table cells: numbers and amounts follow Localization; text is unchanged', () => {
  assert.equal(formatCell('1234.5', 'en-US', 'USD'), '1,234.5')
  assert.equal(formatCell('1234.5', 'de-DE', 'EUR'), '1.234,5')
  assert.equal(formatCell('$1200', 'en-US', 'INR'), '₹1,200.00')
  assert.equal(formatCell('1200 USD', 'en-GB', 'GBP'), '£1,200.00')
  assert.equal(formatCell('Tuesday', 'en-US', 'USD'), 'Tuesday')
  assert.equal(formatCell('12a', 'en-US', 'USD'), '12a')
})

await test('7. Due dates and times follow the chosen locale and 12/24 hour clock', () => {
  assert.equal(formatDueDate('2027-07-08'), '8 July 2027', 'unchanged default')
  assert.equal(formatDueDate('2027-07-08', 'en-US'), 'July 8, 2027')
  assert.equal(formatDueTime('22:10', '12h'), '10:10pm')
  assert.equal(formatDueTime('00:05', '12h'), '12:05am')
  assert.equal(formatDueTime('9:30', '24h'), '09:30')
  assert.equal(formatDueTime('soon', '24h'), 'soon')
})

await test('8. Pasted Google Docs/Sheets/Slides/Drive links become file cards with Google\'s preview page', () => {
  const doc = fileDrop.googleFileLink('https://docs.google.com/document/d/1AbCdEfGhIjKlMnOp/edit?usp=sharing')
  assert.deepEqual(doc, { fileName: 'Google Doc.docx', embedUrl: 'https://docs.google.com/document/d/1AbCdEfGhIjKlMnOp/preview' })
  assert.equal(fileDrop.googleFileLink('https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOp/edit').fileName, 'Google Sheet.xlsx')
  assert.equal(
    fileDrop.googleFileLink('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view').embedUrl,
    'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/preview'
  )
  assert.equal(fileDrop.googleFileLink('http://docs.google.com/document/d/1AbCdEfGhIjKlMnOp/edit'), null, 'https only')
  assert.equal(fileDrop.googleFileLink('https://docs.google.com.evil.com/document/d/1AbCdEfGhIjKlMnOp/edit'), null)
  assert.equal(fileDrop.classifyUrl('https://docs.google.com/presentation/d/1AbCdEfGhIjKlMnOp/edit'), 'file')
})

await test('9. Linked PDF/Word/Excel/PowerPoint files get a viewer; other files and unsafe links do not', () => {
  assert.equal(
    fileDrop.documentViewerUrl('https://example.com/a b.pdf', 'a b.pdf'),
    'https://docs.google.com/viewer?url=https%3A%2F%2Fexample.com%2Fa%20b.pdf&embedded=true'
  )
  assert.ok(fileDrop.documentViewerUrl('https://example.com/x.xlsx', 'x.xlsx'))
  assert.equal(fileDrop.documentViewerUrl('https://example.com/x.zip', 'x.zip'), null)
  assert.equal(fileDrop.documentViewerUrl('javascript:alert(1)//x.pdf', 'x.pdf'), null)
  assert.equal(fileDrop.classifyUrl('https://example.com/report.docx'), 'file')
})

await test('10. Interface language: toolbar words are translated, unknown text stays English', () => {
  assert.equal(translate('fr', 'Note'), 'Note')
  assert.equal(translate('es', 'Board'), 'Tablero')
  assert.equal(translate('de', 'Drag me'), 'Zieh mich')
  assert.equal(translate('ja', 'Something else'), 'Something else')
})

await test('11. Ink effect: fast strokes are thinner than slow ones, within limits', () => {
  const slow = inkWidthFactor(undefined, 0.05, 0.5)
  const fast = inkWidthFactor(undefined, 3, 0.5)
  assert.ok(slow > fast)
  assert.ok(fast >= 0.45 && slow <= 1.4)
})

await test('12. Share links and embed code', () => {
  const t = 'a'.repeat(64)
  assert.equal(shareLinkUrl('https://x.app', t, 'view'), `https://x.app/share/v/${t}`)
  assert.equal(shareLinkUrl('https://x.app', t, 'edit'), `https://x.app/share/e/${t}`)
  assert.equal(shareLinkUrl('https://x.app', null, 'view'), '', 'no link while turned off')
  const code = shareEmbedCode('https://x.app/share/v/abc', 'Q4 "<plan>"')
  assert.ok(code.startsWith('<iframe src="https://x.app/share/v/abc?embed=1"'))
  assert.ok(!code.includes('<plan>') && !code.includes('"<'), 'title cannot break out of the attribute')
})

console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`)
console.log('====================================================')
if (passed !== total) process.exit(1)
