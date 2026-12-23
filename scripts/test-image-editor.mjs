// Image editor: crop / rotate / flip maths, background detection, diagonal wipe.
// Run: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs scripts/test-image-editor.mjs
import assert from 'node:assert/strict'

const ie = await import('../src/lib/imageEditing.ts')

let passed = 0
let total = 0
const test = (name, fn) => {
  total++
  try {
    fn()
    passed++
    console.log(`[PASS] ${name}`)
  } catch (err) {
    console.log(`[FAIL] ${name}\n       ${err.message}`)
  }
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`)

test('1. A fresh edit counts as unchanged; any rotate, flip or crop is a change', () => {
  assert.equal(ie.isUnchanged(ie.INITIAL_EDIT), true)
  assert.equal(ie.isUnchanged(ie.rotateLeft(ie.INITIAL_EDIT)), false)
  assert.equal(ie.isUnchanged(ie.flipDisplayedHorizontally(ie.INITIAL_EDIT)), false)
  assert.equal(ie.isUnchanged({ ...ie.INITIAL_EDIT, crop: { x: 0.1, y: 0, w: 0.9, h: 1 } }), false)
})

test('2. Four left turns, or two flips, bring the picture and its crop box back', () => {
  const start = { ...ie.INITIAL_EDIT, crop: { x: 0.1, y: 0.2, w: 0.5, h: 0.3 } }
  let s = start
  for (let i = 0; i < 4; i++) s = ie.rotateLeft(s)
  assert.equal(s.rotation, 0)
  for (const k of ['x', 'y', 'w', 'h']) close(s.crop[k], start.crop[k])
  const f = ie.flipDisplayedHorizontally(ie.flipDisplayedHorizontally(start))
  assert.deepEqual([f.rotation, f.flipH, f.flipV], [0, false, false])
  for (const k of ['x', 'y', 'w', 'h']) close(f.crop[k], start.crop[k])
})

test('3. A left turn moves the crop box with the picture', () => {
  // Top-left quarter of the picture ends up bottom-left after turning left
  const s = ie.rotateLeft({ ...ie.INITIAL_EDIT, crop: { x: 0, y: 0, w: 0.5, h: 0.5 } })
  assert.equal(s.rotation, 270)
  assert.deepEqual(s.crop, { x: 0, y: 0.5, w: 0.5, h: 0.5 })
})

test('4. Flipping a sideways picture mirrors it the way it is shown', () => {
  const sideways = ie.rotateLeft(ie.INITIAL_EDIT)
  const h = ie.flipDisplayedHorizontally(sideways)
  assert.equal(h.flipV, true, 'left-right on screen is top-bottom of the source')
  assert.equal(h.flipH, false)
})

test('5. Saved size: turned pictures swap width and height; crops shrink them', () => {
  assert.deepEqual(ie.outputSize(1200, 600, ie.INITIAL_EDIT), { width: 1200, height: 600 })
  assert.deepEqual(ie.outputSize(1200, 600, ie.rotateLeft(ie.INITIAL_EDIT)), { width: 600, height: 1200 })
  assert.deepEqual(ie.outputSize(1200, 600, { ...ie.INITIAL_EDIT, crop: { x: 0, y: 0, w: 0.5, h: 0.5 } }), { width: 600, height: 300 })
})

test('6. Crop handles stay inside the picture and never collapse the box', () => {
  const start = { x: 0.2, y: 0.2, w: 0.6, h: 0.6 }
  const moved = ie.dragCrop(start, 'move', 0.5, -0.5)
  close(moved.x, 0.4)
  close(moved.y, 0)
  const squashed = ie.dragCrop(start, 'e', -2, 0)
  close(squashed.w, ie.MIN_CROP)
  const grown = ie.dragCrop(start, 'nw', -1, -1)
  assert.deepEqual([grown.x, grown.y], [0, 0])
  close(grown.w, 0.8)
})

// A 40 x 30 picture: light background with a soft gradient, a dark square in the middle
function picture() {
  const w = 40
  const h = 30
  const d = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const inside = x >= 12 && x < 28 && y >= 8 && y < 22
      const g = 200 + Math.round((x / w) * 40) // gradient left to right
      d.set(inside ? [30, 40, 120, 255] : [g, g, 250, 255], i)
    }
  }
  return { d, w, h }
}

test('7. Background removal keeps the subject and removes a gradient background', () => {
  const { d, w, h } = picture()
  const mask = ie.computeBackgroundMask(d, w, h)
  assert.equal(mask[0], 0, 'corner is background')
  assert.equal(mask[15 * w + 39], 0, 'gradient edge is background')
  assert.equal(mask[15 * w + 20], 255, 'subject kept')
  close(ie.keptShare(mask), (16 * 14) / (40 * 30))
})

test('7b. A subject touching the edge of the picture is kept', () => {
  const { d, w, h } = picture()
  // Orange disc cut off by the right edge
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((x - 39) ** 2 + (y - 5) ** 2 <= 25) d.set([255, 90, 31, 255], (y * w + x) * 4)
    }
  }
  const mask = ie.computeBackgroundMask(d, w, h)
  assert.equal(mask[5 * w + 39], 255, 'disc on the edge kept')
  assert.equal(mask[5 * w + 37], 255)
  assert.equal(mask[29 * w + 0], 0, 'background still removed')
})

test('7c. Light parts of the subject (a silver laptop, a white pot) are not taken for background', () => {
  const w = 60
  const h = 40
  const d = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Silver block with a soft 3px edge on a near-white background
      const inset = Math.min(x - 15, 45 - x, y - 10, 30 - y)
      const t = Math.max(0, Math.min(1, (inset + 1) / 3))
      const bg = [248, 250, 255]
      const silver = [200, 204, 212]
      d.set([0, 1, 2].map((c) => Math.round(bg[c] + (silver[c] - bg[c]) * t)).concat(255), (y * w + x) * 4)
    }
  }
  const mask = ie.computeBackgroundMask(d, w, h)
  assert.equal(mask[20 * w + 30], 255, 'silver middle kept')
  assert.equal(mask[20 * w + 17], 255, 'near its soft edge kept too')
  assert.equal(mask[2 * w + 2], 0, 'background removed')
})

test('8. A picture that is all subject (no clear background) keeps almost everything', () => {
  const w = 20
  const h = 20
  const d = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < w * h; i++) d.set([(i * 97) % 256, (i * 57) % 256, (i * 31) % 256, 255], i * 4)
  const mask = ie.computeBackgroundMask(d, w, h)
  assert.ok(ie.keptShare(mask) > 0.8, 'busy pictures are not wiped out')
})

test('9. The cut edge is softened, the inside stays solid', () => {
  const { d, w, h } = picture()
  const soft = ie.featherMask(ie.computeBackgroundMask(d, w, h), w, h, 1)
  assert.equal(soft[15 * w + 20], 255)
  assert.ok(soft[15 * w + 12] > 0 && soft[15 * w + 12] < 255, 'edge is in between')
  assert.equal(soft[0], 0)
})

test('10. Diagonal wipe: removing starts top-left, restoring starts bottom-right', () => {
  assert.equal(ie.wipeMask('remove', 0), `linear-gradient(135deg, transparent -${ie.WIPE_BAND}.00%, #000 0.00%)`)
  assert.equal(ie.wipeMask('remove', 1), 'linear-gradient(135deg, transparent 100.00%, #000 114.00%)')
  assert.ok(ie.wipeMask('restore', 0.5).startsWith('linear-gradient(315deg, #000'))
  assert.equal(ie.easeInOut(0), 0)
  assert.equal(ie.easeInOut(1), 1)
  assert.ok(ie.easeInOut(0.25) < 0.25 && ie.easeInOut(0.75) > 0.75)
})

test('11. First wipes take 3-5 seconds in total; repeats are quick', () => {
  const t = ie.WIPE_TIMING
  const firstRemove = t.firstRemoveProcessingMs + t.firstRemoveMs
  assert.ok(firstRemove >= 3000 && firstRemove <= 5000)
  assert.ok(t.firstRestoreMs >= 2000)
  assert.ok(t.repeatMs < 1000)
})

console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`)
console.log('====================================================')
if (passed !== total) process.exit(1)
