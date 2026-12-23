// Moving the board with a touchpad, mouse wheel and arrow keys.
// Run: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs scripts/test-canvas-navigation.mjs
import assert from 'node:assert/strict'

const { wheelAction, arrowKeyPan, ARROW_STEP, ARROW_STEP_LARGE } = await import('../src/lib/canvasNavigation.ts')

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
const ev = (o) => ({ deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, metaKey: false, shiftKey: false, ...o })

console.log('====================================================')
console.log('  Board navigation: touchpad, wheel, arrow keys')
console.log('====================================================')

test('1. Touchpad two-finger swipe left/right moves the board sideways', () => {
  assert.deepEqual(wheelAction(ev({ deltaX: 24 })), { kind: 'pan', dx: 24, dy: 0 })
  assert.deepEqual(wheelAction(ev({ deltaX: -18, deltaY: 2 })), { kind: 'pan', dx: -18, dy: 2 })
})

test('2. Touchpad swipe up/down (small steps) moves the board vertically', () => {
  assert.deepEqual(wheelAction(ev({ deltaY: 12 })), { kind: 'pan', dx: 0, dy: 12 })
  assert.deepEqual(wheelAction(ev({ deltaY: -6.5 })), { kind: 'pan', dx: 0, dy: -6.5 })
})

test('3. Pinch (ctrlKey) and Ctrl/Cmd + wheel zoom at the pointer', () => {
  const pinchIn = wheelAction(ev({ deltaY: -10, ctrlKey: true }))
  assert.equal(pinchIn.kind, 'zoom')
  assert.ok(pinchIn.factor > 1)
  const cmd = wheelAction(ev({ deltaY: 100, metaKey: true }))
  assert.equal(cmd.kind, 'zoom')
  assert.ok(cmd.factor < 1)
})

test('4. Plain mouse wheel notches still zoom ("Scroll to zoom")', () => {
  assert.deepEqual(wheelAction(ev({ deltaY: -100 })), { kind: 'zoom', factor: 1.08 })
  assert.deepEqual(wheelAction(ev({ deltaY: 100 })), { kind: 'zoom', factor: 0.92 })
  // Firefox reports mouse wheels in lines
  assert.deepEqual(wheelAction(ev({ deltaY: 3, deltaMode: 1 })), { kind: 'zoom', factor: 0.92 })
})

test('5. Shift + wheel and tilt wheels move left/right', () => {
  assert.deepEqual(wheelAction(ev({ deltaY: 100, shiftKey: true })), { kind: 'pan', dx: 100, dy: 0 })
  // Some browsers already put Shift+wheel on the horizontal axis
  assert.deepEqual(wheelAction(ev({ deltaX: -100, shiftKey: true })), { kind: 'pan', dx: -100, dy: 0 })
  // Tilt wheel: horizontal steps in lines
  assert.deepEqual(wheelAction(ev({ deltaX: 3, deltaMode: 1 })), { kind: 'pan', dx: 48, dy: 0 })
})

test('6. Arrow keys move the board; Shift makes bigger steps; other keys ignored', () => {
  assert.deepEqual(arrowKeyPan('ArrowLeft', false), { dx: -ARROW_STEP, dy: 0 })
  assert.deepEqual(arrowKeyPan('ArrowRight', false), { dx: ARROW_STEP, dy: 0 })
  assert.deepEqual(arrowKeyPan('ArrowUp', false), { dx: 0, dy: -ARROW_STEP })
  assert.deepEqual(arrowKeyPan('ArrowDown', true), { dx: 0, dy: ARROW_STEP_LARGE })
  assert.equal(arrowKeyPan('a', false), null)
  assert.equal(arrowKeyPan('Enter', false), null)
})

console.log('\n====================================================')
console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`)
console.log('====================================================')
if (passed !== total) process.exit(1)
