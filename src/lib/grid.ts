export const GRID_SIZE = 60

/**
 * Snaps a 1D scalar value to the nearest 60px grid line.
 */
export function snapToGrid(value: number): number {
  return Math.round(value / GRID_SIZE) * GRID_SIZE
}

/**
 * Snaps a 2D coordinate point to the nearest 60px grid coordinate.
 */
export function snapPoint(x: number, y: number): { x: number; y: number } {
  return {
    x: snapToGrid(x),
    y: snapToGrid(y),
  }
}
