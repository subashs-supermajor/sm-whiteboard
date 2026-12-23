import type {
  BoardElement,
  CanvasElement,
  ColumnElement,
  ColorElement,
  ConnectorAnchor,
  FileElement,
  HeadingElement,
  ImageElement,
  LineElement,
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

function makeHeading(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string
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
    content: { text, size: 'medium' },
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
    compact?: boolean
    parentId?: string | null
    order?: number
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
    zIndex: 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    createdAt: now,
    updatedAt: now,
    content: {
      text,
      backgroundColor: opts?.backgroundColor ?? '#ffffff',
      fontSize: 'small',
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
    parentId?: string | null
    order?: number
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
    zIndex: 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    createdAt: now,
    updatedAt: now,
    content: {
      imageUrl,
      ...(opts?.caption ? { caption: opts.caption, showCaption: true } : {}),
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
  name: string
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
    zIndex: 1,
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

function makeLine(
  boardId: string,
  sourceId: string,
  targetId: string,
  sourceAnchor: ConnectorAnchor,
  targetAnchor: ConnectorAnchor,
  stroke = '#64748b'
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
        strokeWidth: 1.8,
        dash: 'solid',
        path: 'straight',
        arrowEnd: true,
      },
    },
  }
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

const FRUITFIZZ_LOGO_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200">
  <rect width="240" height="200" fill="#fdd03b"/>
  <path d="M120,42 C105,36 94,48 98,64 C102,78 118,86 120,86 C122,86 138,78 142,64 C146,48 135,36 120,42 Z" fill="#e91e8c"/>
  <ellipse cx="130" cy="40" rx="10" ry="6" fill="#22c55e" transform="rotate(-20 130 40)"/>
  <text x="120" y="128" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="36" fill="#e91e8c">FruitFizz</text>
  <text x="120" y="148" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="9" letter-spacing="2" fill="#15803d">SPARKLING FRUIT JUICE</text>
</svg>
`)

const WOMAN_WATERMELON_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <rect width="240" height="240" fill="#d4e1ee"/>
  <path d="M36,125 A84,84 0 0,0 204,125 Z" fill="#166534"/>
  <path d="M42,125 A78,78 0 0,0 198,125 Z" fill="#f87195"/>
  <g fill="#1f2937">
    <circle cx="85" cy="148" r="2.5"/><circle cx="118" cy="166" r="2.5"/><circle cx="152" cy="148" r="2.5"/><circle cx="135" cy="142" r="2.5"/>
  </g>
  <circle cx="134" cy="54" r="11" fill="#f3c6a5"/>
  <path d="M122,52 C122,36 146,36 146,56 C146,66 138,70 132,68 Z" fill="#1e293b"/>
  <rect x="124" y="66" width="22" height="34" rx="4" fill="#166534"/>
  <path d="M124,96 L94,122 L102,162 L114,162 L110,126 L136,112 L132,162 L144,162 L148,100 Z" fill="#93c5fd"/>
</svg>
`)

function watermelonSplashSvg(bgHex: string): string {
  return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 240">
  <rect width="280" height="240" fill="${bgHex}"/>
  <g transform="translate(140,135) rotate(-14)">
    <rect x="-26" y="-20" width="52" height="92" rx="10" fill="#be123c"/>
    <rect x="-24" y="-24" width="48" height="8" rx="3" fill="#d1d5db"/>
    <text x="0" y="24" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="13" fill="#ffffff">Fruit</text>
    <text x="0" y="38" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="13" fill="#ffffff">Fizz</text>
  </g>
  <path d="M90,120 C75,85 110,65 165,78 C205,88 210,128 165,142 C120,154 96,136 90,120 Z" fill="none" stroke="#22c55e" stroke-width="14" opacity="0.85"/>
  <polygon points="145,28 175,92 115,92" fill="#f43f5e" stroke="#16a34a" stroke-width="5"/>
  <rect x="130" y="52" width="12" height="8" rx="2" fill="#18181b"/>
  <rect x="148" y="52" width="12" height="8" rx="2" fill="#18181b"/>
  <line x1="126" y1="68" x2="106" y2="54" stroke="#18181b" stroke-width="2.5"/>
  <line x1="165" y1="68" x2="188" y2="54" stroke="#18181b" stroke-width="2.5"/>
</svg>`)
}

function fruitCanSvg(bgHex: string, canHex: string, label: string): string {
  return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220">
  <rect width="260" height="220" fill="${bgHex}"/>
  <g transform="translate(130,115) rotate(-10)">
    <rect x="-42" y="-72" width="84" height="148" rx="16" fill="${canHex}"/>
    <ellipse cx="0" cy="-70" rx="38" ry="10" fill="#e5e7eb"/>
    <text x="0" y="-8" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="22" fill="#ffffff">Fruit</text>
    <text x="0" y="16" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="22" fill="#ffffff">Fizz</text>
    <text x="0" y="42" text-anchor="middle" font-family="Arial, sans-serif" font-size="7" fill="#ffffff" opacity="0.85">${label}</text>
  </g>
</svg>`)
}

const ORANGE_CHAR_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 140">
  <rect width="220" height="140" fill="#fde8d7"/>
  <circle cx="110" cy="65" r="32" fill="#f97316" stroke="#374151" stroke-width="4"/>
  <ellipse cx="105" cy="28" rx="10" ry="6" fill="#22c55e" stroke="#374151" stroke-width="3" transform="rotate(-25 105 28)"/>
  <circle cx="102" cy="58" r="3" fill="#374151"/><circle cx="118" cy="58" r="3" fill="#374151"/>
  <path d="M100,70 Q110,80 120,70" fill="none" stroke="#374151" stroke-width="3"/>
  <path d="M98,95 L88,125 M122,95 L132,125 M80,68 L68,85 M140,68 L152,85" stroke="#374151" stroke-width="4" stroke-linecap="round"/>
</svg>
`)

const WATERMELON_CHAR_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 140">
  <rect width="220" height="140" fill="#c084fc"/>
  <polygon points="110,18 152,96 68,96" fill="#f43f5e" stroke="#16a34a" stroke-width="6"/>
  <circle cx="102" cy="58" r="3" fill="#18181b"/><circle cx="118" cy="58" r="3" fill="#18181b"/>
  <path d="M104,70 Q110,76 116,70" fill="none" stroke="#18181b" stroke-width="2.5"/>
  <path d="M95,96 L88,122 M125,96 L132,122 M84,64 L68,52 M136,64 L152,52" stroke="#18181b" stroke-width="4" stroke-linecap="round"/>
</svg>
`)

const LEMON_CHAR_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 140">
  <rect width="220" height="140" fill="#3b82f6"/>
  <ellipse cx="110" cy="65" rx="28" ry="34" fill="#facc15" stroke="#374151" stroke-width="4"/>
  <rect x="102" y="52" width="4" height="10" fill="#374151"/><rect x="114" y="52" width="4" height="10" fill="#374151"/>
  <path d="M100,72 Q110,82 120,72" fill="#ffffff" stroke="#374151" stroke-width="3"/>
  <path d="M100,98 L92,125 M120,98 L128,125 M82,70 L70,86 M138,70 L150,86" stroke="#374151" stroke-width="4" stroke-linecap="round"/>
</svg>
`)

const SOMMER_DRINKS_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
  <rect width="240" height="160" fill="#22c55e"/>
  <rect x="92" y="28" width="26" height="68" rx="3" fill="#facc15"/>
  <rect x="126" y="48" width="28" height="48" rx="3" fill="#38bdf8"/>
  <text x="120" y="132" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="36" fill="#ffffff">Sommer</text>
</svg>
`)

const ORGANIC_STAMP_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 110">
  <rect width="200" height="110" fill="#ffffff"/>
  <circle cx="100" cy="55" r="42" fill="none" stroke="#15803d" stroke-width="4"/>
  <rect x="24" y="40" width="152" height="30" fill="#ffffff" stroke="#15803d" stroke-width="3" transform="rotate(-8 100 55)"/>
  <text x="100" y="61" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="18" fill="#15803d" transform="rotate(-8 100 55)">ORGANIC</text>
</svg>
`)

function motionSketchSvg(frame: number): string {
  return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 130">
  <rect width="220" height="130" fill="#ffffff"/>
  <g stroke="#374151" stroke-width="2" fill="none" stroke-linecap="round">
    ${frame === 1 ? `<text x="110" y="24" text-anchor="middle" font-family="Comic Sans MS" font-size="13" fill="#374151" stroke="none">FRUIT FIZZ</text><rect x="65" y="42" width="24" height="48" rx="4"/><rect x="98" y="36" width="24" height="54" rx="4"/><rect x="131" y="46" width="24" height="44" rx="4"/><path d="M40,95 Q110,120 180,95"/>` : ''}
    ${frame === 2 ? `<rect x="52" y="34" width="34" height="58" rx="6" transform="rotate(-12 69 63)"/><rect x="128" y="34" width="34" height="58" rx="6" transform="rotate(14 145 63)"/>` : ''}
    ${frame === 3 ? `<polygon points="62,48 88,92 36,92"/><rect x="128" y="36" width="34" height="58" rx="6"/>` : ''}
    ${frame === 4 ? `<rect x="76" y="54" width="68" height="60" rx="6"/><circle cx="110" cy="42" r="24"/>` : ''}
    ${frame === 5 ? `<rect x="92" y="24" width="44" height="68" rx="6" transform="rotate(18 114 58)"/><circle cx="52" cy="96" r="14"/><circle cx="168" cy="92" r="14"/>` : ''}
    ${frame === 6 ? `<polygon points="110,20 132,68 88,68"/><rect x="44" y="76" width="36" height="44" rx="4"/><rect x="92" y="76" width="36" height="44" rx="4"/><rect x="140" y="76" width="36" height="44" rx="4"/>` : ''}
    ${frame === 7 ? `<polygon points="58,42 78,86 38,86"/><circle cx="110" cy="72" r="16"/><circle cx="162" cy="58" r="12"/>` : ''}
    ${frame === 8 ? `<rect x="68" y="34" width="84" height="64" rx="6"/><text x="110" y="58" text-anchor="middle" font-family="Comic Sans MS" font-size="12" fill="#374151" stroke="none">FRUIT FIZZ</text>` : ''}
  </g>
</svg>`)
}

// =====================================================================
// 1. Motion Design Project
// =====================================================================
export const motionProjectTemplate: BoardTemplate = {
  id: 'motion-project',
  title: 'Motion Design Project',
  description: 'FruitFizz 30s ad production plan, inspiration, animation trials & renders',
  category: 'Motion Design',
  headerColor: '#e91e8c',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 20, 20, 225, 620, 'About the project')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 205, 175, FRUITFIZZ_LOGO_SVG, { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 205, 95,
      '<p>Fruit Fizz are launching 3 new summer flavours Watermelon, Passionfruit and Wild Berry. We need a 30 second ad showcasing the new range as well as the fruit family characters.</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Brief', '#15803d', 'pen', { parentId: col1.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 205, 115,
      '<h4>Key contact</h4><p><strong>Amanda Huss</strong><br/>Apex Drinks Creative Director: +33 (0)7 39 71 10 27<br/><span style="color:#ea580c;">amanda.huss@apexdrinks.com</span></p>',
      { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 260, 20, 225, 480, 'Inspiration')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 205, 225, WOMAN_WATERMELON_SVG, { caption: 'Women on watermelon', parentId: col2.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Moodboard', '#ec4899', 'palette', { parentId: col2.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Ideas', '#f59e0b', 'lightbulb', { parentId: col2.id, order: 2 }))

    const col3 = makeColumn(boardId, 500, 20, 225, 480, 'The animation')
    els.push(col3)
    els.push(makeFile(boardId, 0, 0, 205, 68, 'FruitFizz-Script.pdf', 'application/pdf', 47104, { parentId: col3.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Storyboard', '#86efac', 'layout', { parentId: col3.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Styleframes', '#fb923c', 'image', { parentId: col3.id, order: 2 }))
    els.push(makeTodo(boardId, 0, 0, 205, 155, 'Animation trials', [
      { id: 'mp-t1', text: 'Try different background colors', done: false },
      { id: 'mp-t2', text: 'Buy surface textures for cans', done: false },
      { id: 'mp-t3', text: 'Render out berry sequence', done: false },
      { id: 'mp-t4', text: 'Try Flip Fluids Simulation Addon', done: false },
      { id: 'mp-t5', text: 'Backdrops', done: false },
    ], { parentId: col3.id, order: 3 }))

    const col4 = makeColumn(boardId, 740, 20, 240, 560, 'Final renders')
    els.push(col4)
    els.push(makeImage(boardId, 0, 0, 220, 215, watermelonSplashSvg('#9333ea'), { parentId: col4.id, order: 0 }))
    els.push(makeImage(boardId, 0, 0, 220, 235, fruitCanSvg('#00c853', '#be123c', 'WATERMELON SODA'), {
      caption: 'Final poster render',
      parentId: col4.id,
      order: 1,
    }))

    return els
  },
}

// =====================================================================
// 2. Brainstorming
// =====================================================================
export const motionBrainstormingTemplate: BoardTemplate = {
  id: 'motion-brainstorming',
  title: 'Brainstorming',
  description: 'Central Fruit Fizz Ad concept branching to Theme, Characters, Style & Messages',
  category: 'Motion Design',
  headerColor: '#06b6d4',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const centerCard = makeNote(boardId, 385, 195, 220, 125,
      '<h4 style="text-align:center;">Fruit Fizz Ad</h4><p style="text-align:center;">Fruit Fizz are launching 3 new summer flavours Watermelon, Passionfruit and Wild Berry. We need a 30 second ad showcasing the new range as well as the fruit family characters.</p>')
    els.push(centerCard)

    // Top-left: Theme
    els.push(makeHeading(boardId, 130, 15, 100, 30, 'Theme'))
    els.push(makeImage(boardId, 20, 50, 130, 145, 'https://images.unsplash.com/photo-1557800636-894a64c1696f?w=400&q=80', { caption: 'Summery' }))
    els.push(makeNote(boardId, 20, 210, 130, 40, 'Warm weather', { compact: true }))
    const wmVid = makeFile(boardId, 165, 50, 185, 145, 'watermelon.mp4', 'video/mp4', 1468006)
    els.push(wmVid)
    els.push(makeNote(boardId, 165, 210, 185, 40, 'Thirst and hydration', { compact: true }))

    // Top-right: Characters
    els.push(makeHeading(boardId, 775, 15, 120, 30, 'Characters'))
    const charLink = makeLink(boardId, 650, 50, 185, 165,
      'https://vimeo.com/204126889',
      'Fruit Box animation',
      'Vimeo animation reference',
      'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=400&q=80')
    els.push(charLink)
    els.push(makeNote(boardId, 850, 50, 120, 40, 'Friendly', { compact: true }))
    els.push(makeNote(boardId, 850, 100, 120, 40, 'Cheeky', { compact: true }))
    els.push(makeNote(boardId, 850, 150, 120, 40, 'Playful', { compact: true }))

    // Bottom-left: Style
    els.push(makeHeading(boardId, 130, 330, 100, 30, 'Style'))
    els.push(makeImage(boardId, 20, 365, 185, 215, 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=400&q=80', {
      caption: 'Mixture of 2D and 3D',
    }))
    els.push(makeNote(boardId, 215, 365, 135, 40, '3D / realistic textures', { compact: true }))
    const styleWm = makeImage(boardId, 215, 415, 135, 155, WATERMELON_CHAR_SVG, { caption: 'Minimal cartoon style' })
    els.push(styleWm)

    // Bottom-right: Messages
    els.push(makeHeading(boardId, 775, 330, 120, 30, 'Messages'))
    const noSugar = makeNote(boardId, 650, 365, 195, 155,
      '<div style="text-align:center;font-family:Georgia,serif;font-style:italic;font-size:24px;color:#ffffff;padding-top:42px;">No Sugar!</div>',
      { backgroundColor: '#dc2626' })
    els.push(noSugar)
    els.push(makeNote(boardId, 715, 530, 130, 40, 'No artificial sweetener', { compact: true }))
    els.push(makeNote(boardId, 860, 365, 125, 40, 'Probiotics', { compact: true }))
    els.push(makeNote(boardId, 860, 415, 125, 40, 'Natural /real flavor', { compact: true }))
    els.push(makeImage(boardId, 860, 465, 125, 95, ORGANIC_STAMP_SVG))

    els.push(makeLine(boardId, centerCard.id, wmVid.id, 'left', 'right'))
    els.push(makeLine(boardId, centerCard.id, charLink.id, 'right', 'left'))
    els.push(makeLine(boardId, centerCard.id, styleWm.id, 'left', 'right'))
    els.push(makeLine(boardId, centerCard.id, noSugar.id, 'right', 'left'))

    return els
  },
}

// =====================================================================
// 3. Design Brief
// =====================================================================
export const motionDesignBriefTemplate: BoardTemplate = {
  id: 'motion-design-brief',
  title: 'Design Brief',
  description: 'Purpose, key messages, deliverables, timeline, audience & audio/visual refs',
  category: 'Motion Design',
  headerColor: '#ec4899',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 20, 20, 225, 460, 'About the project')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 205, 145, fruitCanSvg('#f43f97', '#7c3aed', 'WILD BERRY'), { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 205, 130,
      '<h4>Purpose</h4><p>Fruit Fizz are launching 3 new summer flavours Watermelon, Passionfruit and Wild Berry. We need a 30 second ad showcasing the new range as well as the fruit family characters.</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeFile(boardId, 0, 0, 205, 68, 'Illustration.ai', 'application/postscript', 858112, { parentId: col1.id, order: 2 }))

    const col2 = makeColumn(boardId, 260, 20, 225, 195, 'Creative direction')
    els.push(col2)
    els.push(makeNote(boardId, 0, 0, 205, 120,
      '<h4>Key messages</h4><p style="font-style:italic;border-left:2px solid #9ca3af;padding-left:8px;">"We\'d love to really dial home that our sparkling fruit drinks are 0 calories, contain healthy probiotics and are made from 100% organic fruit."</p>',
      { parentId: col2.id, order: 0 }))

    const col3 = makeColumn(boardId, 260, 230, 225, 290, 'The brand')
    els.push(col3)
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Brand assets', '#fbbf24', 'star', { parentId: col3.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 205, 140,
      '<h4>Brand personality</h4><ul><li>Friendly</li><li>Energetic</li><li>Natural</li><li>Colorful</li></ul>',
      { parentId: col3.id, order: 1 }))

    const col4 = makeColumn(boardId, 500, 20, 225, 340, 'Goals')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 205, 175,
      '<h4>Technical deliverables</h4><p>30 second motion graphics animation to be used on the following platforms:</p><ul><li>Youtube</li><li>Facebook</li><li>Instagram</li></ul><p>Needs to work at <strong>1:1</strong> and <strong>16:9</strong></p>',
      { parentId: col4.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 205, 75,
      '<div style="border-top:3px solid #ef4444;padding-top:6px;"><h4>Timeline</h4><p>March 31st delivery</p></div>',
      { parentId: col4.id, order: 1 }))

    const col5 = makeColumn(boardId, 500, 375, 225, 185, 'Target Audience')
    els.push(col5)
    els.push(makeNote(boardId, 0, 0, 205, 115,
      '<h4>Audience</h4><ul><li>16-40yrs</li><li>Health conscious</li><li>Female 65%, Male 35%</li></ul>',
      { parentId: col5.id, order: 0 }))

    const col6 = makeColumn(boardId, 740, 20, 225, 580, 'References')
    els.push(col6)
    els.push(makeFile(boardId, 0, 0, 205, 95, 'Sound sample: Bearclaw.mp3', 'audio/mpeg', 4718592, { parentId: col6.id, order: 0 }))
    els.push(makeImage(boardId, 0, 0, 205, 160, SOMMER_DRINKS_SVG, { parentId: col6.id, order: 1 }))
    els.push(makeImage(boardId, 0, 0, 205, 215, WOMAN_WATERMELON_SVG, { parentId: col6.id, order: 2 }))

    return els
  },
}

// =====================================================================
// 4. Moodboard
// =====================================================================
export const motionMoodboardTemplate: BoardTemplate = {
  id: 'motion-moodboard',
  title: 'Moodboard',
  description: 'Vibrant fruit character sketches, 3D liquid splash cans & color palette',
  category: 'Motion Design',
  headerColor: '#5c20da',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 20, 45, 235, 155, ORANGE_CHAR_SVG))
    els.push(makeLink(boardId, 20, 215, 235, 195,
      'https://youtu.be/5lobejCfNcc',
      'Funny Fruit Animation Test',
      'YouTube animation reference',
      WATERMELON_CHAR_SVG))
    els.push(makeFile(boardId, 20, 425, 235, 95, 'Sound sample: Bearclaw.mp3', 'audio/mpeg', 4718592))

    els.push(makeImage(boardId, 270, 10, 420, 215, fruitCanSvg('#5c20da', '#f59e0b', 'PASSIONFRUIT')))
    els.push(makeImage(boardId, 270, 240, 315, 195, fruitCanSvg('#00c853', '#be123c', 'WATERMELON')))
    els.push(makeColor(boardId, 270, 450, 78, 120, '#F74A87', '#F74A87'))
    els.push(makeColor(boardId, 355, 450, 78, 120, '#FFB81A', '#FFB81A'))
    els.push(makeColor(boardId, 440, 450, 145, 120, '#5C20DA', '#5C20DA'))

    els.push(makeImage(boardId, 705, 70, 225, 155, LEMON_CHAR_SVG))
    els.push(makeImage(boardId, 600, 240, 245, 165, fruitCanSvg('#f43f97', '#7c3aed', 'WILD BERRY')))
    els.push(makeColor(boardId, 860, 240, 82, 125, '#19C171', '#19C171'))

    return els
  },
}

// =====================================================================
// 5. Storyboard
// =====================================================================
export const motionStoryboardTemplate: BoardTemplate = {
  id: 'motion-storyboard',
  title: 'Storyboard',
  description: '8-scene animated commercial storyboard with pencil frames & VO script',
  category: 'Motion Design',
  headerColor: '#334155',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const scenes: Array<{ title: string; action: string; vo: string }> = [
      { title: '1. Logo intro', action: '3 new cans appear from bottom of screen in a wave of fruit juice and fly up in front of FF logo', vo: '"Inside every can of Fruit Fizz"' },
      { title: '2. Animated cans', action: 'Can appear to bulge and shake as if they contain something moving and slowly the lids begin to pop', vo: '"Is real fruit just waiting to jump out"' },
      { title: '3. Watermelon', action: 'Shot of watermelon can popping open with watermelon character appearing to be ducking for cover from the soda', vo: '"Refreshing watermelon"' },
      { title: '4. Passionfruit', action: 'Shot of passionfruit can popping open with passionfruit character squeezing out through the opening', vo: '"Tropical Passionfruit"' },
      { title: '5. Wild Berry', action: 'Shot of berry characters throwing the can to one another as if it\'s about to pop. Can pops and they disappear', vo: '"And tangy wild berry"' },
      { title: '6. Dancing fruit', action: 'Shot of 3 cans together as soda escapes and the fruit characters are riding the top of the juice like a fountain', vo: '"100% real organic fruit soda"' },
      { title: '7. Falling shot', action: 'Cans stop fizzing and fruits characters fall to the ground and bounce up on to their legs.', vo: '"Naturally sweet with no caffeine "' },
      { title: '8. Fruit with cans', action: 'Still shot of cans together with characters in amongst them. Sitting on lid, hidden behind can and leaning against them.', vo: '"Try our 3 new summer flavours "' },
    ]

    const colIds: string[] = []
    scenes.forEach((sc, idx) => {
      const col = makeColumn(boardId, 20 + idx * 235, 35, 215, 365, sc.title)
      els.push(col)
      colIds.push(col.id)
      els.push(makeImage(boardId, 0, 0, 195, 115, motionSketchSvg(idx + 1), { parentId: col.id, order: 0 }))
      els.push(makeNote(boardId, 0, 0, 195, 125, `<p>${sc.action}</p>`, { parentId: col.id, order: 1 }))
      els.push(makeNote(boardId, 0, 0, 195, 48,
        `<p style="font-style:italic;border-left:2px solid #475569;padding-left:6px;">${sc.vo}</p>`,
        { parentId: col.id, order: 2 }))
    })

    for (let i = 0; i < colIds.length - 1; i++) {
      els.push(makeLine(boardId, colIds[i], colIds[i + 1], 'right', 'left'))
    }

    return els
  },
}

// =====================================================================
// 6. Style Frames
// =====================================================================
export const styleFramesTemplate: BoardTemplate = {
  id: 'motion-style-frames',
  title: 'Style Frames',
  description: '3 color-background style frame options (Blue, Green, Purple) with rationale',
  category: 'Motion Design',
  headerColor: '#00c853',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const frames = [
      {
        title: 'Style frame 1: Blue',
        bg: '#1c85b8',
        body: 'Blue puts more focus back on the central character and the can but it does feel a little less \'summery\' compared to the other options',
      },
      {
        title: 'Style frame 2: Green',
        bg: '#00c853',
        body: 'Green makes the composition feel more uniform by using the same colour as the liquid though some details could get lost in the animation',
      },
      {
        title: 'Style frame 3: Purple',
        bg: '#9333ea',
        body: 'Using purple would allow us to transition to the berry animation sequence easily and it works well as a contrast to the green liquid.',
      },
    ]

    frames.forEach((f, idx) => {
      const x = 25 + idx * 335
      els.push(makeImage(boardId, x, 25, 315, 285, watermelonSplashSvg(f.bg)))
      els.push(makeNote(boardId, x, 320, 315, 95, `<h4>${f.title}</h4><p>${f.body}</p>`))
    })

    return els
  },
}

export const ALL_MOTION_DESIGN_TEMPLATES: BoardTemplate[] = [
  motionProjectTemplate,
  motionBrainstormingTemplate,
  motionDesignBriefTemplate,
  motionMoodboardTemplate,
  motionStoryboardTemplate,
  styleFramesTemplate,
]
