/**
 * Settings → Localization: how numbers and amounts in table cells are shown
 * (the typed value is stored unchanged and shown again while editing).
 *   "1234.5"  -> "1,234.5" (en-US) / "1.234,5" (de-DE)
 *   "$1200", "€1200", "1200 USD" -> 1200 in the chosen currency
 */

const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/
const MONEY = /^(?:[$€£₹¥]\s?(-?\d+(?:\.\d+)?)|(-?\d+(?:\.\d+)?)\s?(?:[$€£₹¥]|[A-Z]{3}))$/

export function formatCell(raw: string, locale: string | undefined, currency: string): string {
  const text = (raw || '').trim()
  if (!text) return raw
  try {
    if (PLAIN_NUMBER.test(text)) {
      return new Intl.NumberFormat(locale, { maximumFractionDigits: 10 }).format(Number(text))
    }
    const m = MONEY.exec(text)
    if (m) {
      const amount = Number(m[1] ?? m[2])
      return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount)
    }
  } catch {
    // unknown locale or currency: show as typed
  }
  return raw
}
