const USER_COLORS = ['#4f6bed', '#e0457b', '#10a37f', '#d97706', '#8b5cf6', '#0e9bb5', '#dc4a38', '#6366f1', '#16a34a', '#c026d3']

/** Each person's badge colour, the same on every screen and for every viewer */
export function userColor(id: string | null | undefined): string {
  const seed = id || '?'
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return USER_COLORS[Math.abs(h) % USER_COLORS.length]
}

export function userBadgeBackground(id: string | null | undefined): string {
  const c = userColor(id)
  return `linear-gradient(to top right, ${c}, ${c}b3)`
}
