import type {
  BoardElement,
  CanvasElement,
  ColorElement,
  ColumnElement,
  FileElement,
  ImageElement,
  LinkElement,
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

function makeNote(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string,
  opts?: { parentId?: string | null; order?: number }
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
    zIndex: 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    createdAt: now,
    updatedAt: now,
    content: {
      text,
      backgroundColor: '#ffffff',
      fontSize: 'small',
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
  opts?: { parentId?: string | null; order?: number }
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
  tasks: TodoTask[],
  opts?: { parentId?: string | null; order?: number }
): TodoElement {
  const now = Date.now()
  return {
    id: gid('todo'),
    boardId,
    type: 'todo',
    parentId: opts?.parentId ?? null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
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

function makeLink(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  url: string,
  title: string,
  description: string,
  imageUrl?: string
): LinkElement {
  const now = Date.now()
  return {
    id: gid('link'),
    boardId,
    type: 'link',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: {
      url,
      title,
      description,
      ...(imageUrl ? { imageUrl } : {}),
      status: 'success',
    },
  }
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

// Project Plan collage SVGs
const CLIMBER_SILHOUETTE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 240">
  <defs>
    <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#9cc5e3"/>
      <stop offset="100%" stop-color="#d7e8f5"/>
    </linearGradient>
  </defs>
  <rect width="280" height="240" fill="url(#sky2)"/>
  <polygon points="155,240 195,85 235,0 280,0 280,240" fill="#3b4952"/>
  <line x1="175" y1="0" x2="108" y2="240" stroke="#3b4952" stroke-width="2"/>
  <g fill="#3b4952">
    <circle cx="96" cy="76" r="14"/>
    <path d="M88,92 L114,96 L122,135 L95,148 L75,135 Z"/>
    <path d="M114,96 L146,84 L158,66 L166,72 L152,96 L120,110 Z"/>
    <path d="M112,138 L148,144 L156,184 L142,188 L136,156 L108,152 Z"/>
    <path d="M90,145 L108,195 L126,216 L114,224 L94,200 L78,152 Z"/>
  </g>
</svg>
`)

const SUNSET_CIRCLE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#facc15"/>
      <stop offset="50%" stop-color="#fb7185"/>
      <stop offset="100%" stop-color="#e11d48"/>
    </linearGradient>
  </defs>
  <circle cx="60" cy="60" r="56" fill="url(#sun)"/>
</svg>
`)

const MOUNTAINS_CUTOUT_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220">
  <polygon points="10,220 95,70 180,220" fill="#d6b4a9"/>
  <polygon points="95,70 76,105 90,112 96,104 106,112 114,104" fill="#ffffff"/>
  <polygon points="75,220 165,25 255,220" fill="#caa498"/>
  <polygon points="165,25 142,72 156,80 165,70 176,82 188,72" fill="#ffffff"/>
</svg>
`)

// Illustrative Moodboard 7 graphic artworks
const ART_1_FLAME_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 280">
  <rect width="220" height="280" fill="#f3ebe3"/>
  <path d="M135,55 C155,48 175,40 192,46 C182,58 195,62 198,70 C182,76 192,86 184,92 C168,94 148,92 135,88 Z" fill="#ef4444"/>
  <path d="M40,80 C40,48 95,48 135,55 L135,88 C105,82 72,82 72,102 C72,118 112,120 130,122 L130,145 L108,145 C128,158 148,170 156,198 L156,245 L112,245 C106,225 96,210 72,210 L72,245 L42,245 L42,145 C42,120 40,105 40,80 Z" fill="#09090b"/>
</svg>
`)

const ART_2_ORANGE_FIGURES_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 340">
  <rect width="280" height="340" fill="#ff7300"/>
  <path d="M22,340 C22,200 45,105 88,105 L88,340 Z" fill="#ffffff"/>
  <path d="M192,340 C192,205 215,145 250,145 C265,145 270,220 270,220 L225,220 L225,340 Z" fill="#e11d48"/>
  <rect x="88" y="88" width="112" height="150" rx="28" fill="#09090b"/>
  <rect x="115" y="232" width="22" height="108" fill="#09090b"/>
  <rect x="148" y="232" width="22" height="108" fill="#09090b"/>
  <circle cx="144" cy="56" r="24" fill="#ffffff"/>
  <path d="M114,52 C114,20 174,20 174,52 Z" fill="#09090b"/>
  <path d="M88,340 C88,235 112,190 145,190 C165,190 172,265 172,265 L125,265 L125,340 Z" fill="#0ea5e9"/>
</svg>
`)

const ART_3_RED_BIRD_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220">
  <rect width="260" height="220" fill="#dc2626"/>
  <path d="M55,205 L72,115 L125,115 L138,205 Z" fill="#09090b"/>
  <circle cx="96" cy="78" r="28" fill="#09090b"/>
  <ellipse cx="96" cy="78" rx="14" ry="7" fill="#f3ebe3"/>
  <circle cx="96" cy="78" r="4" fill="#09090b"/>
  <polygon points="135,205 142,82 148,205" fill="#09090b"/>
  <ellipse cx="182" cy="112" rx="28" ry="34" fill="#09090b"/>
  <circle cx="176" cy="56" r="20" fill="#09090b"/>
  <circle cx="172" cy="54" r="5" fill="#f3ebe3"/>
  <polygon points="194,48 228,54 194,64" fill="#f3ebe3"/>
  <rect x="166" y="146" width="8" height="58" fill="#09090b"/>
  <rect x="194" y="146" width="8" height="58" fill="#09090b"/>
  <rect x="155" y="198" width="58" height="8" fill="#09090b"/>
</svg>
`)

const ART_4_BLACK_WHITE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 180">
  <rect width="200" height="180" fill="#09090b"/>
  <path d="M35,180 C35,105 60,82 100,82 C140,82 165,105 165,180 Z" fill="#ffffff"/>
  <circle cx="100" cy="54" r="24" fill="#ffffff"/>
  <line x1="68" y1="125" x2="68" y2="165" stroke="#09090b" stroke-width="6"/>
  <line x1="132" y1="125" x2="132" y2="165" stroke="#09090b" stroke-width="6"/>
</svg>
`)

const ART_5_RED_DRAGON_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260">
  <rect width="200" height="260" fill="#f3ebe3"/>
  <circle cx="108" cy="148" r="28" fill="#fb923c"/>
  <path d="M40,95 L72,58 L95,72 L52,115 C110,45 178,78 168,155 C160,215 95,235 55,205 C28,184 35,135 68,125 C95,118 110,132 105,155" fill="none" stroke="#ef4444" stroke-width="26" stroke-linecap="round"/>
</svg>
`)

const ART_6_GREEN_BIRD_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 310">
  <rect width="240" height="310" fill="#00c853"/>
  <path d="M120,42 C155,42 172,62 168,95 C164,120 148,130 142,145 C158,175 148,225 110,248 L82,258 C95,220 98,175 102,145 C86,125 84,82 88,62 C92,46 105,42 120,42 Z" fill="#09090b"/>
  <ellipse cx="128" cy="88" rx="22" ry="12" fill="#ffffff"/>
  <circle cx="128" cy="88" r="6" fill="#09090b"/>
  <line x1="115" y1="242" x2="112" y2="288" stroke="#09090b" stroke-width="3"/>
  <line x1="128" y1="242" x2="132" y2="288" stroke="#09090b" stroke-width="3"/>
</svg>
`)

const ART_7_TEAL_PENGUIN_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 130">
  <rect width="200" height="130" fill="#14b8a6"/>
  <path d="M68,130 C68,75 82,42 102,42 C118,42 124,52 124,66 L142,72 L124,78 C126,95 124,115 122,130 Z" fill="#09090b"/>
  <circle cx="112" cy="58" r="2.5" fill="#ffffff"/>
</svg>
`)

// Design Brief SVGs
const HAUS_LOGO_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 210">
  <rect width="240" height="210" fill="#09090b"/>
  <polygon points="120,52 150,74 150,112 90,112 90,74" fill="none" stroke="#ffffff" stroke-width="12" stroke-linejoin="miter"/>
  <line x1="120" y1="52" x2="120" y2="92" stroke="#ffffff" stroke-width="10"/>
  <text x="120" y="162" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" letter-spacing="4" fill="#ffffff">HAUS</text>
</svg>
`)

const DAILY_GRIND_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 200">
  <rect width="220" height="200" fill="#09090b"/>
  <rect x="60" y="45" width="100" height="110" fill="none" stroke="#ffffff" stroke-width="6"/>
  <text x="72" y="78" font-family="Arial, sans-serif" font-weight="700" font-size="18" fill="#ffffff">DAILY</text>
  <text x="72" y="102" font-family="Arial, sans-serif" font-weight="700" font-size="18" fill="#ffffff">GRIND</text>
  <text x="72" y="124" font-family="Arial, sans-serif" font-weight="700" font-size="14" fill="#ffffff">COFFEE</text>
  <text x="72" y="142" font-family="Arial, sans-serif" font-weight="700" font-size="14" fill="#ffffff">CO.</text>
</svg>
`)

const TAKEAWAY_VECTOR_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 180">
  <rect width="220" height="180" fill="#e5d9cc"/>
  <rect x="120" y="34" width="64" height="114" fill="#2d423c"/>
  <path d="M138,34 C138,14 166,14 166,34" fill="none" stroke="#2d423c" stroke-width="5"/>
  <circle cx="152" cy="86" r="16" fill="#ffffff"/>
  <polygon points="104,76 138,76 132,148 110,148" fill="#ffffff"/>
  <rect x="102" y="68" width="38" height="10" rx="2" fill="#2d423c"/>
  <rect x="106" y="100" width="30" height="22" fill="#9a5c3c"/>
  <rect x="35" y="114" width="62" height="34" fill="#ffffff"/>
</svg>
`)

// =====================================================================
// 1. Project Plan (Illustration)
// =====================================================================
export const illustrationProjectPlanTemplate: BoardTemplate = {
  id: 'illus-project-plan',
  title: 'Project Plan',
  description: 'Illustration workflow columns, next steps & layered mountain artwork',
  category: 'Illustration',
  headerColor: '#0284c7',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 25, 30, 225, 555, 'About the project')
    els.push(col1)
    els.push(makeTodo(boardId, 0, 0, 205, 195, 'Next steps', [
      { id: 'ipp-t1', text: 'Project kickoff', done: true },
      { id: 'ipp-t2', text: 'Brainstorming & idea generation', done: false },
      { id: 'ipp-t3', text: 'Color exploration and experimentation with shapes', done: false },
      { id: 'ipp-t4', text: 'Creative review on Friday', done: false, dueDate: '2019-11-08' },
    ], { parentId: col1.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Creative brief', '#75b8d4', 'pen', { parentId: col1.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Tasks', '#7b8494', 'check', { parentId: col1.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Documents from client', '#4f5d6b', 'folder', { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 265, 30, 225, 165, 'Inspiration')
    els.push(col2)
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Moodboard', '#2b333d', 'palette', { parentId: col2.id, order: 0 }))

    const col3 = makeColumn(boardId, 505, 30, 225, 250, 'Development')
    els.push(col3)
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Ideas', '#f59e0b', 'lightbulb', { parentId: col3.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Work in progress', '#f97316', 'brush', { parentId: col3.id, order: 1 }))

    const col4 = makeColumn(boardId, 745, 30, 225, 165, 'Production')
    els.push(col4)
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Design', '#ec4899', 'pen', { parentId: col4.id, order: 0 }))

    const col5 = makeColumn(boardId, 985, 30, 225, 155, 'Review')
    els.push(col5)

    // Center-bottom climbing & mountain graphic collage
    els.push(makeImage(boardId, 345, 335, 320, 285, 'https://images.unsplash.com/photo-1522163182402-834f871fd851?w=600&q=80', { zIndex: 1 }))
    els.push(makeImage(boardId, 610, 445, 255, 215, CLIMBER_SILHOUETTE_SVG, { zIndex: 2 }))
    els.push(makeImage(boardId, 585, 365, 95, 95, SUNSET_CIRCLE_SVG, { backgroundRemoved: true, zIndex: 3 }))
    els.push(makeImage(boardId, 465, 500, 220, 185, MOUNTAINS_CUTOUT_SVG, { backgroundRemoved: true, zIndex: 4 }))

    return els
  },
}

// =====================================================================
// 2. Illustrative Moodboard
// =====================================================================
export const illustrativeMoodboardTemplate: BoardTemplate = {
  id: 'illus-moodboard',
  title: 'Illustrative Moodboard',
  description: 'Bold flat-color character & graphic illustration references',
  category: 'Illustration',
  headerColor: '#ff7300',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 30, 185, 225, 290, ART_1_FLAME_SVG))
    els.push(makeImage(boardId, 270, 25, 285, 365, ART_2_ORANGE_FIGURES_SVG))
    els.push(makeImage(boardId, 310, 405, 245, 240, ART_3_RED_BIRD_SVG))
    els.push(makeImage(boardId, 570, 95, 190, 185, ART_4_BLACK_WHITE_SVG))
    els.push(makeImage(boardId, 570, 295, 190, 245, ART_5_RED_DRAGON_SVG))
    els.push(makeImage(boardId, 775, 175, 265, 315, ART_6_GREEN_BIRD_SVG))
    els.push(makeImage(boardId, 775, 505, 170, 110, ART_7_TEAL_PENGUIN_SVG))

    return els
  },
}

// =====================================================================
// 3. Design Brief (Illustration)
// =====================================================================
export const illustrationDesignBriefTemplate: BoardTemplate = {
  id: 'illus-design-brief',
  title: 'Design Brief',
  description: 'Caldo Bakehouse takeaway cup illustration brief, palette & references',
  category: 'Illustration',
  headerColor: '#3d5a55',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 25, 30, 200, 620, 'About the client')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 180, 285, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&q=80', { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 180, 95,
      '<h4>Caldo Bakehouse</h4><ul><li>Established 1979</li><li>Family owned independent bakery</li></ul>',
      { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 180, 110,
      '<h4>Key people</h4><p>Nikander Damianos, Director<br/>+61 412 7284 394<br/><span style="color:#ea580c;">nik@caldobakehouse.com</span></p>',
      { parentId: col1.id, order: 2 }))

    const col2 = makeColumn(boardId, 240, 30, 200, 390, 'The brand')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 180, 180, HAUS_LOGO_SVG, { parentId: col2.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 180, 115,
      '<h4>Brand personality</h4><ul><li>Cool</li><li>Casual</li><li>Caring</li></ul>',
      { parentId: col2.id, order: 1 }))

    els.push(makeColor(boardId, 240, 435, 115, 130, '#282421', '#282421', 1))
    els.push(makeColor(boardId, 265, 455, 115, 130, '#3D5A55', '#3D5A55', 2))
    els.push(makeColor(boardId, 290, 475, 115, 130, '#E8D7C5', '#E8D7C5', 3))

    const col3 = makeColumn(boardId, 455, 30, 205, 175, 'Goals')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 185, 105,
      '<h4>Objective</h4><p>The goal of this project is to develop three artwork concepts for the takeaway coffee cups.</p>',
      { parentId: col3.id, order: 0 }))

    const col4 = makeColumn(boardId, 455, 220, 205, 240, 'Creative direction')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 185, 105,
      '<h4>Product concept</h4><ul><li>Simple</li><li>Honest</li><li>Elegant</li></ul>',
      { parentId: col4.id, order: 0 }))
    els.push(makeFile(boardId, 0, 0, 185, 65, 'Caldo-Logo.ai', 'application/postscript', 845824, { parentId: col4.id, order: 1 }))

    const col5 = makeColumn(boardId, 455, 475, 205, 165, 'Target Audience')
    els.push(col5)
    els.push(makeNote(boardId, 0, 0, 185, 95,
      '<p>Coffee lovers who value variety of coffee types in a trendy and welcoming atmosphere.</p>',
      { parentId: col5.id, order: 0 }))

    const col6 = makeColumn(boardId, 675, 30, 210, 620, 'References')
    els.push(col6)
    els.push(makeImage(boardId, 0, 0, 190, 175, DAILY_GRIND_SVG, { parentId: col6.id, order: 0 }))
    els.push(makeImage(boardId, 0, 0, 190, 165, TAKEAWAY_VECTOR_SVG, { parentId: col6.id, order: 1 }))
    els.push(makeImage(boardId, 0, 0, 190, 175, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&q=80', { parentId: col6.id, order: 2 }))

    els.push(makeImage(boardId, 905, 100, 235, 195, 'https://images.unsplash.com/photo-1511920170033-f8396924c348?w=500&q=80'))
    els.push(makeLink(boardId, 905, 315, 235, 265,
      'https://mockup-design.com/free-mug-mockup-4/',
      'Free Mug Mockup',
      'https://mockup-design.com/free-mug-mockup-4/',
      'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=500&q=80'))

    return els
  },
}

export const ALL_ILLUSTRATION_TEMPLATES: BoardTemplate[] = [
  illustrationProjectPlanTemplate,
  illustrativeMoodboardTemplate,
  illustrationDesignBriefTemplate,
]
