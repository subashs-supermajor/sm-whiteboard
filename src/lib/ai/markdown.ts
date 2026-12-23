/**
 * The small part of Markdown AI replies use (headings, lists, bold, italic,
 * inline code), as HTML for the panel and for note cards. Text is escaped
 * before any tag is added, so a reply can never inject markup.
 */

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function inline(s: string): string {
  return escapeHtml(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
}

export function markdownToHtml(md: string): string {
  const out: string[] = []
  let list: 'ul' | 'ol' | null = null
  const closeList = () => {
    if (list) out.push(`</${list}>`)
    list = null
  }
  for (const raw of md.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd()
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line)
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line)
    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (bullet || numbered) {
      const kind = bullet ? 'ul' : 'ol'
      if (list !== kind) {
        closeList()
        out.push(`<${kind}>`)
        list = kind
      }
      out.push(`<li><p>${inline((bullet ?? numbered)![1])}</p></li>`)
      continue
    }
    closeList()
    if (heading) out.push(`<h${heading[1].length <= 1 ? 1 : 2}>${inline(heading[2])}</h${heading[1].length <= 1 ? 1 : 2}>`)
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`)
  }
  closeList()
  return out.join('') || '<p></p>'
}

/** Rough card height for HTML made by markdownToHtml */
export function estimateNoteHeight(html: string, width = 240): number {
  const text = html.replace(/<[^>]+>/g, ' ')
  const blocks = (html.match(/<(p|h1|h2|li)>/g) ?? []).length
  const charsPerLine = Math.max(20, Math.floor((width - 32) / 7.5))
  const lines = Math.ceil(text.length / charsPerLine) + blocks
  return Math.max(80, Math.min(900, 32 + lines * 21))
}
