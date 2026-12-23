/**
 * After a long press has opened a menu, lifting the finger must not count as
 * a tap: the browser would send a click that closes the menu again (or
 * presses the item under the finger). Cancelling the touchend stops the
 * browser from sending those mouse events.
 */
export function ignoreNextTouchRelease() {
  if (typeof window === 'undefined') return
  const stop = (e: TouchEvent) => {
    if (e.cancelable) e.preventDefault()
  }
  window.addEventListener('touchend', stop, { capture: true, passive: false, once: true })
}
