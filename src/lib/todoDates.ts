/**
 * Due dates on to-do tasks are stored as plain calendar dates (YYYY-MM-DD),
 * so they read the same in every time zone.
 */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function parse(date: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '')
  if (!m) return null
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null
  return { y, m: mo, d }
}

/**
 * "2027-07-08" -> "8 July 2027" (or in the given locale, e.g. "July 8, 2027"
 * for en-US); unreadable values are shown as they are
 */
export function formatDueDate(date: string, locale?: string): string {
  const p = parse(date)
  if (!p) return date
  if (locale) {
    try {
      return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        new Date(Date.UTC(p.y, p.m - 1, p.d))
      )
    } catch {
      // unknown locale: fall through
    }
  }
  return `${p.d} ${MONTHS[p.m - 1]} ${p.y}`
}

/** "22:10" -> "10:10pm" (12-hour) or "22:10" (24-hour); other text unchanged */
export function formatDueTime(time: string, format: '12h' | '24h'): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec((time || '').trim())
  if (!m) return time
  const h = Number(m[1])
  if (h > 23 || Number(m[2]) > 59) return time
  if (format === '24h') return `${String(h).padStart(2, '0')}:${m[2]}`
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]}${h < 12 ? 'am' : 'pm'}`
}

/** True when the date is before today (local calendar day) */
export function isOverdue(date: string, today: Date = new Date()): boolean {
  const p = parse(date)
  if (!p) return false
  const t = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()
  return p.y * 10000 + p.m * 100 + p.d < t
}
