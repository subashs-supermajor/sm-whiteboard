import type {
  BoardElement,
  CanvasElement,
  ColorElement,
  ColumnElement,
  ConnectorAnchor,
  FileElement,
  HeadingElement,
  ImageElement,
  LineElement,
  NoteElement,
  TodoElement,
  TodoTask,
} from '@/types/elements'
import type { BoardTemplate } from './boardTemplates'

function gid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function makeColumn(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string
): ColumnElement {
  const now = Date.now()
  return {
    id: gid('column'),
    boardId,
    type: 'column',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: { title },
  }
}

function makeHeading(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string,
  size: 'large' | 'medium' = 'medium'
): HeadingElement {
  const now = Date.now()
  return {
    id: gid('heading'),
    boardId,
    type: 'heading',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: { text, size },
  }
}

function makeNote(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string,
  opts?: {
    backgroundColor?: string
    textColor?: string
    textAlign?: 'left' | 'center'
    compact?: boolean
    parentId?: string | null
    order?: number
    zIndex?: number
  }
): NoteElement {
  const now = Date.now()
  return {
    id: gid('note'),
    boardId,
    type: 'note',
    parentId: opts?.parentId ?? null,
    x,
    y,
    width,
    height,
    zIndex: opts?.zIndex ?? 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    createdAt: now,
    updatedAt: now,
    content: {
      text,
      backgroundColor: opts?.backgroundColor ?? '#ffffff',
      fontSize: 'small',
      ...(opts?.textColor ? { textColor: opts.textColor } : {}),
      ...(opts?.textAlign ? { textAlign: opts.textAlign } : {}),
      ...(opts?.compact ? { compact: true } : {}),
    },
  }
}

function makeImage(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  imageUrl: string,
  opts?: {
    caption?: string
    backgroundRemoved?: boolean
    parentId?: string | null
    order?: number
    zIndex?: number
  }
): ImageElement {
  const now = Date.now()
  return {
    id: gid('image'),
    boardId,
    type: 'image',
    parentId: opts?.parentId ?? null,
    x,
    y,
    width,
    height,
    zIndex: opts?.zIndex ?? 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    createdAt: now,
    updatedAt: now,
    content: {
      imageUrl,
      ...(opts?.caption ? { caption: opts.caption, showCaption: true } : {}),
      ...(opts?.backgroundRemoved ? { backgroundRemoved: true } : {}),
    },
  }
}

function makeBoard(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  headerColor: string,
  icon: string,
  opts?: {
    appearance?: 'card' | 'icon'
    parentId?: string | null
    order?: number
  }
): BoardElement {
  const now = Date.now()
  return {
    id: gid('board'),
    boardId,
    type: 'board',
    parentId: opts?.parentId ?? null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    createdAt: now,
    updatedAt: now,
    content: {
      title,
      childBoardId: gid('child'),
      headerColor,
      cardCount: 0,
      icon,
      ...(opts?.appearance ? { appearance: opts.appearance } : {}),
    },
  }
}

function makeFile(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  fileName: string,
  mimeType: string,
  size: number,
  opts?: { parentId?: string | null; order?: number }
): FileElement {
  const now = Date.now()
  return {
    id: gid('file'),
    boardId,
    type: 'file',
    parentId: opts?.parentId ?? null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    createdAt: now,
    updatedAt: now,
    content: { fileName, mimeType, size },
  }
}

function makeTodo(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  tasks: TodoTask[]
): TodoElement {
  const now = Date.now()
  return {
    id: gid('todo'),
    boardId,
    type: 'todo',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: { title, tasks },
  }
}

function makeColor(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  hex: string,
  name: string,
  zIndex = 1
): ColorElement {
  const now = Date.now()
  return {
    id: gid('color'),
    boardId,
    type: 'color',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex,
    createdAt: now,
    updatedAt: now,
    content: { hex, name },
  }
}

function makeLine(
  boardId: string,
  sourceId: string,
  targetId: string,
  sourceAnchor: ConnectorAnchor,
  targetAnchor: ConnectorAnchor,
  stroke: string,
  path: 'straight' | 'curved' = 'straight'
): LineElement {
  const now = Date.now()
  return {
    id: gid('line'),
    boardId,
    type: 'line',
    parentId: null,
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    zIndex: 0,
    createdAt: now,
    updatedAt: now,
    content: {
      sourceId,
      targetId,
      sourceAnchor,
      targetAnchor,
      style: {
        stroke,
        strokeWidth: 2,
        dash: 'solid',
        path,
        arrowEnd: true,
      },
    },
  }
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

function commentHtml(author: string, date: string, body: string): string {
  return `<div style="font-size:12px;line-height:1.45;">
    <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
      <span style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:9999px;background:#e11d48;color:#fff;font-size:10px;font-weight:700;">${author[0]}</span>
      <strong>${author}</strong>
      <span style="color:#6b7280;font-size:11px;">${date}</span>
    </div>
    <p style="margin:0 0 4px;">${body}</p>
    <span style="color:#4f46e5;font-size:11px;font-weight:600;">Reply</span>
  </div>`
}

const ACME_BLUE_CIRCLE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="56" fill="#4aa3ff"/>
  <text x="60" y="69" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="30" fill="#ffffff">Acme</text>
</svg>
`)

const OUTLINE_A_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <text x="50" y="80" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="82" fill="none" stroke="#1f2937" stroke-width="3">A</text>
</svg>
`)

const POSITIONING_AXES_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 540">
  <line x1="450" y1="35" x2="450" y2="505" stroke="#6b7280" stroke-width="2" stroke-dasharray="6,6"/>
  <line x1="115" y1="270" x2="785" y2="270" stroke="#6b7280" stroke-width="2" stroke-dasharray="6,6"/>
  <text x="450" y="22" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="16" fill="#374151">Playful</text>
  <text x="450" y="528" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="16" fill="#374151">Formal</text>
  <text x="60" y="275" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="16" fill="#374151">Affordable</text>
  <text x="840" y="275" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="16" fill="#374151">Highend</text>
  <!-- Competitor logos -->
  <text x="235" y="135" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" fill="#71717a">placeit</text>
  <text x="335" y="220" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="34" fill="#71717a">Hype</text>
  <text x="155" y="348" text-anchor="middle" font-family="Arial, sans-serif" letter-spacing="8" font-size="14" fill="#71717a">NOMAD</text>
  <text x="295" y="425" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" fill="#71717a">HERITAGE</text>
  <rect x="520" y="335" width="98" height="32" fill="none" stroke="#71717a" stroke-width="2"/>
  <text x="569" y="357" text-anchor="middle" font-family="Arial, sans-serif" letter-spacing="3" font-size="14" fill="#71717a">MINIMUM</text>
  <text x="720" y="410" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="#71717a">HAUS</text>
  <polygon points="690,175 720,205 690,235 660,205" fill="none" stroke="#71717a" stroke-width="3"/>
</svg>
`)

const SIREN_BANNER_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 120">
  <rect width="280" height="120" fill="#ffd11a"/>
  <text x="140" y="78" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="52" fill="#2f63f7">Siren</text>
</svg>
`)

const NOTO_SERIF_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 150">
  <rect width="280" height="150" fill="#0d52d6"/>
  <text x="140" y="84" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#bfdbfe">Noto Serif JP</text>
</svg>
`)

const ALMOST_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 85">
  <rect width="280" height="85" fill="#ffffff"/>
  <text x="140" y="60" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="44" fill="#18181b">Almost</text>
</svg>
`)

const BAUHAUS_A_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 340">
  <rect width="220" height="130" fill="#ea783a"/>
  <circle cx="52" cy="52" r="22" fill="#facc15"/>
  <text x="142" y="96" text-anchor="middle" font-family="Georgia, serif" font-size="96" fill="none" stroke="#27272a" stroke-width="2">á</text>
  <rect x="0" y="130" width="220" height="105" fill="#ffffff"/>
  <path d="M0,130 L130,130 C180,130 220,175 220,235 L0,235 Z" fill="#ffffff"/>
  <rect x="0" y="235" width="220" height="105" fill="#2563eb"/>
  <path d="M0,340 C0,275 55,235 120,235 L220,235 L220,340 Z" fill="#2563eb"/>
</svg>
`)

function acmeLogoCardSvg(color: string, underlineA: boolean): string {
  return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 190">
  <rect width="360" height="190" fill="#ffffff"/>
  <text x="180" y="118" text-anchor="middle" font-family="Georgia, serif" font-weight="${underlineA ? '400' : '700'}" font-size="78" fill="${color}">Acme</text>
  ${underlineA ? `<line x1="68" y1="136" x2="128" y2="136" stroke="${color}" stroke-width="6"/>` : ''}
</svg>`)
}

function acmeMockupBagSvg(bgColor: string, label: string): string {
  return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 200">
  <rect width="170" height="200" fill="#d4d4d8"/>
  <polygon points="48,68 118,56 128,142 58,158" fill="${bgColor}"/>
  <polygon points="118,56 142,66 150,144 128,142" fill="${bgColor}" opacity="0.8"/>
  <path d="M78,62 C78,40 100,40 100,58" fill="none" stroke="#ffffff" stroke-width="2"/>
  <text x="92" y="114" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="20" fill="#ffffff" transform="rotate(-10 92 114)">Acme</text>
  <rect x="170" y="0" width="170" height="200" fill="#27272a"/>
  <rect x="205" y="34" width="104" height="124" fill="#09090b" stroke="#3f3f46" stroke-width="2"/>
  <text x="257" y="112" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="60" fill="${bgColor}">${label}</text>
  ${label === 'A' ? `<line x1="233" y1="124" x2="281" y2="124" stroke="${bgColor}" stroke-width="5"/>` : ''}
</svg>`)
}

const GREEN_CHECK_THUMBS_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 150">
  <polyline points="18,45 36,64 74,16" fill="none" stroke="#84cc16" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M22,108 L36,108 L44,86 C47,80 54,82 52,92 L48,104 L68,104 C74,104 75,112 71,118 L68,134 C66,139 60,140 54,140 L34,140 L22,134 Z" fill="none" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
</svg>`)

const PAINT_STROKE_A_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 260">
  <rect width="380" height="260" fill="#0b1f24"/>
  <path d="M120,0 C150,80 185,180 175,260" stroke="#14b8a6" stroke-width="75" opacity="0.55" fill="none"/>
  <path d="M42,80 C58,140 52,205 62,250" stroke="#f97316" stroke-width="18" stroke-linecap="round" fill="none"/>
  <path d="M235,42 C255,105 245,175 235,235" stroke="#ea580c" stroke-width="26" stroke-linecap="round" fill="none"/>
  <text x="190" y="178" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="138" fill="#ffffff">A.</text>
</svg>`)

const WRAPPING_PAPER_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 130">
  <rect width="220" height="130" fill="#ef4444"/>
  <g font-family="Georgia, serif" font-weight="700" font-size="22" fill="#ffffff" transform="rotate(-18 110 65)">
    <text x="-10" y="25">AcmeAcmeAcmeAcme</text>
    <text x="-20" y="55">AcmeAcmeAcmeAcme</text>
    <text x="-15" y="85">AcmeAcmeAcmeAcme</text>
    <text x="-25" y="115">AcmeAcmeAcmeAcme</text>
  </g>
</svg>`)

// =====================================================================
// 1. Logo Project Plan
// =====================================================================
export const logoDesignProjectPlanTemplate: BoardTemplate = {
  id: 'logo-project-plan',
  title: 'Logo Project Plan',
  description: 'Acme Co. logo workflow, brief, moodboards, swatches & concepts',
  category: 'Logo Design',
  headerColor: '#3b9eff',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 25, 35, 250, 315, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80'))
    els.push(makeImage(boardId, 165, 20, 115, 115, ACME_BLUE_CIRCLE_SVG, { backgroundRemoved: true, zIndex: 3 }))
    els.push(makeNote(boardId, 25, 365, 250, 125,
      '<h4>Design a logo for Acme Co.</h4><p>Established in 2022, Acme is an upcoming clothing brand that seeks to establish a visual identity to reflect its classic Scandinavian style and focus on sustainability.</p>'))

    const col1 = makeColumn(boardId, 300, 35, 240, 295, 'About the project')
    els.push(col1)
    els.push(makeBoard(boardId, 0, 0, 220, 68, 'Brief', '#c2a878', 'pen', { parentId: col1.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 220, 68, 'Brand Positioning Map', '#64748b', 'search', { parentId: col1.id, order: 1 }))
    els.push(makeFile(boardId, 0, 0, 220, 68, 'Brand values.doc', 'application/msword', 8192, { parentId: col1.id, order: 2 }))

    els.push(makeTodo(boardId, 300, 350, 240, 130, 'To do', [
      { id: 'lpp2-t1', text: 'Run brainstorm session', done: true },
      { id: 'lpp2-t2', text: 'Create 2 moodboards', done: true },
      { id: 'lpp2-t3', text: 'Organise contract animator', done: false },
    ]))

    const col2 = makeColumn(boardId, 565, 35, 240, 395, 'Inspiration & Ideas')
    els.push(col2)
    els.push(makeNote(boardId, 0, 0, 220, 95,
      '<p>The logo needs to feel premium but accessible buy everyone. One approach may be the finish e.g. a gold emboss.</p>',
      { parentId: col2.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 220, 68, 'Moodboard - Playful', '#3b82f6', 'palette', { parentId: col2.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 220, 68, 'Moodboard - Highend', '#ef4444', 'palette', { parentId: col2.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 220, 68, 'Logo Ideas', '#374151', 'lightbulb', { parentId: col2.id, order: 3 }))

    els.push(makeHeading(boardId, 885, 35, 160, 40, 'Concepts', 'medium'))
    els.push(makeBoard(boardId, 845, 95, 110, 95, 'Design Concepts', '#473d36', 'sparkles', { appearance: 'icon' }))
    els.push(makeBoard(boardId, 965, 95, 110, 95, 'Brand Assets', '#788496', 'check', { appearance: 'icon' }))

    const soniaNote = makeNote(boardId, 840, 255, 240, 110,
      commentHtml('Sonia', '25 July 2025', '@Broc, these are the colours we\'re leaning towards. Let us know what you think.'),
      { backgroundColor: '#f8fafc' })
    els.push(soniaNote)

    const dazzle = makeColor(boardId, 595, 465, 115, 130, '#FF4D4D', 'Dazzle Rose', 1)
    const picton = makeColor(boardId, 680, 505, 115, 130, '#3B9EFF', 'Picton Blue', 2)
    els.push(dazzle, picton)
    els.push(makeImage(boardId, 535, 565, 100, 95, OUTLINE_A_SVG, { backgroundRemoved: true, zIndex: 3 }))
    els.push(makeLine(boardId, soniaNote.id, picton.id, 'bottom', 'right', '#334155'))

    return els
  },
}

// =====================================================================
// 2. Logo Brief
// =====================================================================
export const logoBriefTemplate: BoardTemplate = {
  id: 'logo-brief',
  title: 'Logo Brief',
  description: 'Client details, brand personality, deliverables, audience & signage references',
  category: 'Logo Design',
  headerColor: '#4b9ceb',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 25, 25, 215, 620, 'About the client')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 195, 145, 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=500&q=80', {
      caption: '100% sustainable',
      parentId: col1.id,
      order: 0,
    }))
    els.push(makeNote(boardId, 0, 0, 195, 240,
      '<h4>Acme Co.</h4><p>Established in 2022, Acme is an upcoming clothing brand that seeks to establish a visual identity to reflect its classic Scandinavian style and focus on sustainability.</p><p>Acme makes clothes that last. They\'re not designed to be worn a few times then discarded. They get better over time.</p><p>Acme proudly uses only organic cotton that\'s sustainably sourced.</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 195, 105,
      '<h4>Key people</h4><p>Javvd Olson, Owner<br/>+61 412 7284 394<br/><span style="color:#ea580c;">hello@acme.co</span></p>',
      { parentId: col1.id, order: 2 }))

    const col2 = makeColumn(boardId, 255, 25, 225, 200, 'The brand')
    els.push(col2)
    els.push(makeNote(boardId, 0, 0, 205, 130,
      '<h4>Brand personality</h4><ul><li>Youthful</li><li>Timeless</li><li>Unpretentious</li></ul>',
      { parentId: col2.id, order: 0 }))

    const col3 = makeColumn(boardId, 255, 240, 225, 215, 'Creative direction')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 205, 145,
      '<ul><li>Sleek and playful line animation</li><li>Ideally in the brands primary colors</li><li>Rounded and friendly</li><li>Logo can be made up of different patterns and colours</li></ul>',
      { parentId: col3.id, order: 0 }))

    els.push(makeColor(boardId, 255, 470, 108, 125, '#4B9CEB', 'Picton Blue'))
    els.push(makeColor(boardId, 372, 470, 108, 125, '#704E36', 'Shingle Fawn'))

    const col4 = makeColumn(boardId, 495, 25, 225, 325, 'Goals')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 205, 105,
      '<h4>Objective</h4><p>Develop a logo for the clothing brand with a static version for store collateral and an animated version for online.</p>',
      { parentId: col4.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 205, 140,
      '<h4>Deliverables</h4><ul><li>Full-color logo (plus executions)<ul><li>Example on store packaging</li><li>Example store signage</li></ul></li><li>1 animated version of the logo</li></ul>',
      { parentId: col4.id, order: 1 }))

    const col5 = makeColumn(boardId, 495, 365, 225, 290, 'Target Audience')
    els.push(col5)
    els.push(makeImage(boardId, 0, 0, 205, 215, 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&q=80', {
      caption: 'Fashion-conscious young professionals who seek elegant, sustainable clothing to reflect their taste.',
      parentId: col5.id,
      order: 0,
    }))

    const col6 = makeColumn(boardId, 735, 25, 225, 620, 'References')
    els.push(col6)
    const signageImg = makeImage(boardId, 0, 0, 205, 145, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&q=80', { parentId: col6.id, order: 0 })
    els.push(signageImg)
    els.push(makeImage(boardId, 0, 0, 205, 145, 'https://images.unsplash.com/photo-1513519245088-02929401500b?w=500&q=80', { parentId: col6.id, order: 1 }))
    els.push(makeImage(boardId, 0, 0, 205, 145, 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=500&q=80', { parentId: col6.id, order: 2 }))
    els.push(makeFile(boardId, 0, 0, 205, 65, 'Vector-Shapes.ai', 'application/postscript', 845824, { parentId: col6.id, order: 3 }))

    const thread = makeNote(boardId, 980, 95, 220, 275,
      commentHtml('Marc', '11 May 2022', 'Thanks for the meeting today @acme. I\'ve updated this brief board as per our discussion. Here\'s the example signage I mentioned.') +
      '<hr style="margin:8px 0;border-color:#e5e7eb;"/>' +
      commentHtml('Sonia', '11 May 2022', 'Thank you @Marc. It was lovely to meet the team and we really love your approach. I\'ll have Monica upload some photos of the store interior for you too.'),
      { backgroundColor: '#f8fafc' })
    els.push(thread)
    els.push(makeLine(boardId, thread.id, col6.id, 'left', 'right', '#6366f1'))

    return els
  },
}

// =====================================================================
// 3. Brand Positioning Map
// =====================================================================
export const brandPositioningMapTemplate: BoardTemplate = {
  id: 'logo-brand-positioning',
  title: 'Brand Positioning Map',
  description: '2x2 market matrix mapping Playful/Formal vs Affordable/Highend',
  category: 'Logo Design',
  headerColor: '#2f8df7',
  iconName: 'Network',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 30, 20, 900, 540, POSITIONING_AXES_SVG, { backgroundRemoved: true, zIndex: 1 }))
    const acmeBox = makeNote(boardId, 525, 105, 130, 54,
      '<strong style="font-family:Georgia,serif;font-size:15px;">Acme Co.</strong>',
      { backgroundColor: '#2f8df7', textColor: '#ffffff', textAlign: 'center', compact: true, zIndex: 2 })
    const soniaNote = makeNote(boardId, 725, 35, 225, 90,
      commentHtml('Sonia', '24 July 2025', 'This is where we want to position our brand'),
      { backgroundColor: '#f8fafc', zIndex: 2 })

    els.push(acmeBox, soniaNote)
    els.push(makeLine(boardId, soniaNote.id, acmeBox.id, 'left', 'top', '#f472b6', 'curved'))

    return els
  },
}

// =====================================================================
// 4. Logo Brainstorm
// =====================================================================
export const logoBrainstormTemplate: BoardTemplate = {
  id: 'logo-brainstorm',
  title: 'Logo Brainstorm',
  description: 'Mind-map branching into Color, Style & Typography explorations',
  category: 'Logo Design',
  headerColor: '#475866',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const centerBox = makeNote(boardId, 375, 25, 235, 115,
      '<h4 style="color:#ffffff;text-align:center;">Acme Clothing</h4><p style="color:#e2e8f0;text-align:center;">Redefining a Scandinavian fashion. Combining sustainability with timelessness. Acme Clothing is made for you and for the planet.</p>',
      { backgroundColor: '#475866', textColor: '#ffffff' })

    const colorHeading = makeHeading(boardId, 155, 105, 120, 35, 'Color', 'medium')
    const styleHeading = makeHeading(boardId, 465, 235, 120, 35, 'Style', 'medium')
    const typeHeading = makeHeading(boardId, 825, 130, 140, 35, 'Typography', 'medium')

    els.push(centerBox, colorHeading, styleHeading, typeHeading)

    // Color branch
    els.push(makeNote(boardId, 40, 150, 150, 48, 'Cool colours', { compact: true }))
    els.push(makeNote(boardId, 20, 205, 150, 48, 'Bright contemporary palette', { compact: true }))
    els.push(makeFile(boardId, 135, 155, 175, 175, 'Scandinavian landscape.mp4', 'video/mp4', 27577548))
    els.push(makeColor(boardId, 145, 345, 70, 100, '#A5836A', 'Sandal'))
    els.push(makeColor(boardId, 205, 315, 85, 125, '#3D6BD6', 'Royal Blue', 2))
    els.push(makeFile(boardId, 235, 450, 75, 80, 'shapes.pdf', 'application/pdf', 356352))

    // Style branch
    els.push(makeImage(boardId, 345, 340, 205, 170, 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=500&q=80'))
    els.push(makeNote(boardId, 520, 275, 130, 48, 'Modern look and feel', { compact: true }))
    els.push(makeNote(boardId, 540, 335, 125, 48, 'Adapts to web easily', { compact: true }))
    els.push(makeNote(boardId, 365, 425, 125, 48, 'Can be embroidered', { compact: true, zIndex: 2 }))
    els.push(makeNote(boardId, 395, 480, 115, 48, 'Timeless Scandi', { compact: true, zIndex: 2 }))
    els.push(makeImage(boardId, 495, 395, 140, 165, BAUHAUS_A_SVG, { caption: 'Geometric', zIndex: 3 }))

    // Typography branch
    els.push(makeFile(boardId, 745, 165, 125, 165, 'Ultra.ttf', 'font/ttf', 54272))
    els.push(makeNote(boardId, 845, 195, 155, 48, 'Flourishes on letters', { compact: true, zIndex: 2 }))
    els.push(makeImage(boardId, 845, 285, 155, 135, NOTO_SERIF_SVG, { caption: 'Serif typeface' }))
    els.push(makeNote(boardId, 815, 445, 145, 48, 'Serif typeface with character', { compact: true, zIndex: 2 }))
    els.push(makeImage(boardId, 925, 370, 145, 95, OUTLINE_A_SVG, { zIndex: 2 }))

    els.push(makeLine(boardId, centerBox.id, colorHeading.id, 'left', 'right', '#64748b'))
    els.push(makeLine(boardId, centerBox.id, styleHeading.id, 'bottom', 'top', '#64748b'))
    els.push(makeLine(boardId, centerBox.id, typeHeading.id, 'right', 'left', '#64748b'))

    return els
  },
}

// =====================================================================
// 5. Logo Moodboard
// =====================================================================
export const logoMoodboardTemplate: BoardTemplate = {
  id: 'logo-moodboard',
  title: 'Logo Moodboard',
  description: 'Playful contrasting color palette, typography & geometric mark inspiration',
  category: 'Logo Design',
  headerColor: '#2f63f7',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeNote(boardId, 20, 75, 165, 225,
      '<h4>Direction 01</h4><p>Show the playful side of the brand. Contrasting primary colors give the concept a youthful energy. The typography would include timeless and understated fonts.</p><ul><li>Youthful</li><li>Timeless</li><li>Unpretentious</li></ul>',
      { backgroundColor: 'transparent' }))

    els.push(makeImage(boardId, 210, 65, 225, 100, SIREN_BANNER_SVG))
    els.push(makeColor(boardId, 210, 180, 72, 115, '#2F63F7', 'Electric'))
    els.push(makeColor(boardId, 285, 180, 72, 115, '#FFD11A', 'Sunglow'))
    els.push(makeColor(boardId, 360, 180, 72, 115, '#2D3135', 'Dusk'))
    els.push(makeImage(boardId, 210, 310, 225, 175, 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=500&q=80'))

    els.push(makeColor(boardId, 450, 20, 105, 130, '#2F63F7', 'Electric'))
    els.push(makeColor(boardId, 565, 20, 78, 130, '#FF1E38', 'Torch Red'))
    els.push(makeImage(boardId, 450, 165, 195, 130, NOTO_SERIF_SVG))
    els.push(makeImage(boardId, 450, 310, 195, 70, ALMOST_SVG))
    els.push(makeImage(boardId, 450, 395, 195, 125, 'https://images.unsplash.com/photo-1557683316-973673baf926?w=500&q=80'))

    els.push(makeImage(boardId, 660, 50, 170, 275, BAUHAUS_A_SVG))
    els.push(makeImage(boardId, 660, 340, 170, 170, 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=500&q=80'))

    els.push(makeImage(boardId, 845, 75, 140, 140, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&q=80'))
    els.push(makeImage(boardId, 845, 230, 140, 190, 'https://images.unsplash.com/photo-1513519245088-02929401500b?w=400&q=80'))
    els.push(makeNote(boardId, 845, 435, 140, 55, '<strong style="font-family:Georgia,serif;font-size:20px;">Fortune</strong>', {
      backgroundColor: '#27272a', textColor: '#ffffff', textAlign: 'center', compact: true,
    }))

    return els
  },
}

// =====================================================================
// 6. Design Presentation (Logo)
// =====================================================================
export const logoDesignPresentationTemplate: BoardTemplate = {
  id: 'logo-design-presentation',
  title: 'Design Presentation',
  description: 'Side-by-side Concept 1 vs Concept 2 logo mockups & client sign-off',
  category: 'Logo Design',
  headerColor: '#2563eb',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeHeading(boardId, 25, 25, 160, 38, 'Concept 1', 'medium'))
    els.push(makeImage(boardId, 25, 75, 360, 220, acmeLogoCardSvg('#ef4444', true), {
      caption: 'The emphasized A has a solid stance and sleek feel',
    }))
    els.push(makeImage(boardId, 25, 315, 360, 215, acmeMockupBagSvg('#ef4444', 'A')))
    els.push(makeNote(boardId, 25, 550, 360, 75,
      '<p>This has an under score to ground the letter A and make it feel confident and weighted. Warmth is added through the use of red from the Swiss flag.</p>'))

    els.push(makeHeading(boardId, 460, 25, 160, 38, 'Concept 2', 'medium'))
    els.push(makeImage(boardId, 460, 75, 360, 220, acmeLogoCardSvg('#2563eb', false), {
      caption: 'The weight of this logo feels confident and friendly',
    }))
    const c2Mockup = makeImage(boardId, 460, 315, 360, 215, acmeMockupBagSvg('#2563eb', 'A.'))
    els.push(c2Mockup)
    els.push(makeNote(boardId, 460, 550, 360, 75,
      '<p>This captures the deep blue color of the North Atlantic ocean with an element of friendliness added by the swashes on both the c and e.</p>'))

    els.push(makeImage(boardId, 795, 75, 75, 130, GREEN_CHECK_THUMBS_SVG, { backgroundRemoved: true, zIndex: 3 }))
    els.push(makeFile(boardId, 910, 95, 140, 110, 'Logo-mockups.pdf', 'application/pdf', 356352))

    const soniaNote = makeNote(boardId, 865, 255, 220, 125,
      commentHtml('Sonia', '24 July 2025', 'Our preference is concept 2. We love the understated typeface and Scandinavian blue 💙'),
      { backgroundColor: '#f8fafc' })
    els.push(soniaNote)
    els.push(makeLine(boardId, soniaNote.id, c2Mockup.id, 'bottom', 'right', '#334155', 'curved'))

    return els
  },
}

// =====================================================================
// 7. Assets Handover
// =====================================================================
export const assetsHandoverTemplate: BoardTemplate = {
  id: 'logo-assets-handover',
  title: 'Assets Handover',
  description: 'Final brand color palette, master logo files & supporting collateral',
  category: 'Logo Design',
  headerColor: '#4ea6f5',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeHeading(boardId, 20, 20, 140, 32, 'Colors', 'medium'))
    els.push(makeNote(boardId, 20, 55, 210, 30, 'This is the brand colour palette', { backgroundColor: 'transparent', compact: true }))
    els.push(makeColor(boardId, 20, 100, 90, 125, '#4EA6F5', 'Electric'))
    els.push(makeColor(boardId, 112, 100, 70, 125, '#449E9D', 'Hippie'))
    els.push(makeColor(boardId, 184, 100, 70, 125, '#FF3B30', 'Orange'))

    els.push(makeHeading(boardId, 20, 245, 160, 30, 'Secondary colors', 'medium'))
    els.push(makeColor(boardId, 20, 285, 90, 125, '#878787', 'Dust'))
    els.push(makeColor(boardId, 112, 285, 70, 125, '#D8D8D8', 'Alto'))
    els.push(makeNote(boardId, 20, 425, 210, 75,
      '<p>The colours can be used in combination but the primary palette should always be the dominant colors on the page.</p>'))

    els.push(makeHeading(boardId, 290, 20, 140, 32, 'Logo', 'medium'))
    els.push(makeNote(boardId, 290, 55, 210, 30, 'Master logo mockups and artwork file', { backgroundColor: 'transparent', compact: true }))
    els.push(makeImage(boardId, 290, 95, 160, 160, ACME_BLUE_CIRCLE_SVG, { backgroundRemoved: true }))
    els.push(makeHeading(boardId, 290, 275, 160, 30, 'Secondary logo', 'medium'))
    els.push(makeImage(boardId, 290, 315, 150, 75, acmeLogoCardSvg('#111827', false)))
    els.push(makeFile(boardId, 290, 415, 110, 95, 'Logo.ai', 'application/postscript', 856064))

    els.push(makeHeading(boardId, 535, 20, 220, 32, 'Supporting elements', 'medium'))
    els.push(makeNote(boardId, 535, 55, 360, 30, 'Examples of the branding extension applied to signage and store merchandise', { backgroundColor: 'transparent', compact: true }))
    els.push(makeImage(boardId, 535, 100, 380, 260, PAINT_STROKE_A_SVG))
    els.push(makeNote(boardId, 835, 165, 205, 65,
      'Paint strokes portray a sense of energy and movement in the branding.',
      { backgroundColor: '#0e7490', textColor: '#ffffff', compact: true, zIndex: 2 }))
    els.push(makeImage(boardId, 535, 375, 175, 145, PAINT_STROKE_A_SVG, { caption: 'Business card' }))
    els.push(makeImage(boardId, 725, 375, 205, 145, WRAPPING_PAPER_SVG, { caption: 'Store wrapping paper' }))

    return els
  },
}

export const ALL_LOGO_DESIGN_TEMPLATES: BoardTemplate[] = [
  logoDesignProjectPlanTemplate,
  logoBriefTemplate,
  brandPositioningMapTemplate,
  logoBrainstormTemplate,
  logoMoodboardTemplate,
  logoDesignPresentationTemplate,
  assetsHandoverTemplate,
]
