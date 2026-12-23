/**
 * How wheel, touchpad and arrow-key input moves the board.
 * Pure: the canvas passes event fields in and applies the result.
 *
 *  - Touchpad two-finger swipe            -> move the board (any direction)
 *  - Touchpad pinch, Ctrl/Cmd + scroll     -> zoom at the pointer
 *  - Shift + mouse wheel, tilt wheel       -> move left / right
 *  - Plain mouse wheel                     -> move the board up / down
 *  - Arrow keys (Shift = bigger steps)     -> move the board
 */

export interface WheelInput {
  deltaX: number
  deltaY: number
  /** 0 = pixels, 1 = lines, 2 = pages */
  deltaMode: number
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
}

export type WheelAction =
  | { kind: 'zoom'; factor: number }
  /** Amount to move the view by, in screen pixels (positive = towards right / bottom) */
  | { kind: 'pan'; dx: number; dy: number }

const LINE_PX = 16
const PAGE_PX = 800

/**
 * Touchpads send small pixel deltas, usually on both axes; a mouse wheel
 * sends one large step per notch (about 100px in Chrome, 3 lines in Firefox)
 * on the vertical axis only.
 */
const MOUSE_NOTCH_MIN = 40

function toPixels(delta: number, mode: number): number {
  return mode === 1 ? delta * LINE_PX : mode === 2 ? delta * PAGE_PX : delta
}

export function wheelAction(e: WheelInput): WheelAction {
  const dx = toPixels(e.deltaX, e.deltaMode)
  const dy = toPixels(e.deltaY, e.deltaMode)

  // 1. Ctrl/Cmd + mouse wheel zooms. A trackpad pinch also arrives as a
  //    wheel event with ctrlKey: true, so pinching keeps zooming.
  if (e.ctrlKey || e.metaKey) {
    // A mouse wheel notch: one even step per notch
    if (e.deltaMode !== 0 || Math.abs(dy) >= 50) {
      return { kind: 'zoom', factor: dy < 0 ? 1.1 : 1 / 1.1 }
    }
    // Pinch or smooth-scrolling wheel: follow the movement
    const zoomStep = Math.max(-0.25, Math.min(0.25, -dy * 0.018))
    return { kind: 'zoom', factor: Math.exp(zoomStep) }
  }

  // 2. Shift + wheel scrolls sideways
  if (e.shiftKey) {
    return { kind: 'pan', dx: dx !== 0 ? dx : dy, dy: 0 }
  }

  // 3. Plain wheel and two-finger trackpad swipes move the board
  if (dx !== 0 || dy !== 0) {
    return { kind: 'pan', dx, dy }
  }

  return { kind: 'pan', dx: 0, dy: 0 }
}

export const ARROW_STEP = 80
export const ARROW_STEP_LARGE = 400

/** How far an arrow key moves the view, or null for other keys */
export function arrowKeyPan(key: string, shiftKey: boolean): { dx: number; dy: number } | null {
  const step = shiftKey ? ARROW_STEP_LARGE : ARROW_STEP
  switch (key) {
    case 'ArrowLeft':
      return { dx: -step, dy: 0 }
    case 'ArrowRight':
      return { dx: step, dy: 0 }
    case 'ArrowUp':
      return { dx: 0, dy: -step }
    case 'ArrowDown':
      return { dx: 0, dy: step }
    default:
      return null
  }
}

/** Asks the canvas to show its short "Undid action" style message (detail: text) */
export const ACTION_TOAST_EVENT = 'milanote:action-toast'
