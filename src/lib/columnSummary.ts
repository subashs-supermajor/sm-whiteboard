/**
 * Column header summary, as Milanote writes it: boards and files are named,
 * everything else counts as a card. "3 boards, 1 card", "1 board, 1 file",
 * "4 cards", "0 cards".
 */

import type { CanvasElement } from '../types/elements.ts'

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

export function columnSummary(children: Pick<CanvasElement, 'type'>[]): string {
  let boards = 0
  let files = 0
  let cards = 0
  for (const c of children) {
    if (c.type === 'line') continue
    if (c.type === 'board') boards++
    else if (c.type === 'file') files++
    else cards++
  }
  const parts: string[] = []
  if (boards) parts.push(plural(boards, 'board'))
  if (files) parts.push(plural(files, 'file'))
  if (cards || parts.length === 0) parts.push(plural(cards, 'card'))
  return parts.join(', ')
}
