/** Settings → Preferences → Enable ink effect when drawing */

/** Thickness factor (0.45 to 1.4) for the next ink point: fast strokes thin out, slow or firm ones thicken */
export function inkWidthFactor(prev: number | undefined, speedPxPerMs: number, pressure: number): number {
  const fromSpeed = 1.4 - Math.min(speedPxPerMs, 2) * 0.5
  // Pens report real pressure; a mouse reports 0 or 0.5
  const fromPressure = pressure > 0 && pressure !== 0.5 ? 0.5 + pressure : 1
  const target = Math.min(1.4, Math.max(0.45, fromSpeed * fromPressure))
  return prev === undefined ? target : prev * 0.7 + target * 0.3
}
