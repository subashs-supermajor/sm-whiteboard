import type {
  BoardElement,
  CanvasElement,
  ColorElement,
  ColumnElement,
  ConnectorAnchor,
  DocumentElement,
  FileElement,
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
  title: string,
  color?: string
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
    content: { title, ...(color ? { color } : {}) },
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
    fontSize?: 'small' | 'medium' | 'large'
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
      fontSize: opts?.fontSize ?? 'small',
      ...(opts?.textColor ? { textColor: opts.textColor } : {}),
      ...(opts?.textAlign ? { textAlign: opts.textAlign } : {}),
      ...(opts?.compact ? { compact: opts.compact } : {}),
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
    showCaption?: boolean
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
      ...(opts?.showCaption !== undefined ? { showCaption: opts.showCaption } : {}),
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
  opts?: {
    parentId?: string | null
    order?: number
  }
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
    content: {
      fileName,
      mimeType,
      size,
    },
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

function makeDocument(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  html: string,
  appearance: 'card' | 'icon' = 'icon'
): DocumentElement {
  const now = Date.now()
  return {
    id: gid('doc'),
    boardId,
    type: 'document',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: { title, html, appearance },
  }
}

function makeLine(
  boardId: string,
  sourceId: string,
  targetId: string,
  sourceAnchor: ConnectorAnchor,
  targetAnchor: ConnectorAnchor,
  stroke: string,
  opts?: {
    dash?: 'solid' | 'dashed' | 'dotted'
    path?: 'straight' | 'curved'
    arrowEnd?: boolean
    label?: string
    labelFilled?: boolean
  }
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
      ...(opts?.label ? { label: opts.label } : {}),
      ...(opts?.labelFilled ? { labelFilled: true } : {}),
      style: {
        stroke,
        strokeWidth: 2,
        dash: opts?.dash ?? 'solid',
        path: opts?.path ?? 'straight',
        arrowEnd: opts?.arrowEnd ?? false,
      },
    },
  }
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

const CASTLEDASH_BANNER_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 240">
  <rect width="440" height="240" fill="#2e2926"/>
  <g transform="translate(192,42)">
    <rect x="4" y="10" width="48" height="14" fill="#f8fafc"/>
    <rect x="4" y="2" width="10" height="10" fill="#f8fafc"/>
    <rect x="23" y="2" width="10" height="10" fill="#f8fafc"/>
    <rect x="42" y="2" width="10" height="10" fill="#f8fafc"/>
    <path d="M4,22 L52,22 L52,58 L28,76 L4,58 Z" fill="#e12d39"/>
    <circle cx="28" cy="45" r="10" fill="#ffffff"/>
    <rect x="22" y="45" width="12" height="4" fill="#e12d39"/>
  </g>
  <text x="220" y="178" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="44" fill="#ffffff">CastleDash</text>
</svg>
`)

const CASTLEDASH_COMING_SOON_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 260">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3b536b"/>
      <stop offset="100%" stop-color="#7c96ab"/>
    </linearGradient>
  </defs>
  <rect width="440" height="260" fill="url(#sky)"/>
  <polygon points="0,260 0,165 95,110 190,175 290,95 440,160 440,260" fill="#2b3a4a" opacity="0.7"/>
  <rect x="305" y="45" width="85" height="140" fill="#1e293b" opacity="0.85"/>
  <rect x="300" y="38" width="18" height="15" fill="#1e293b"/>
  <rect x="338" y="38" width="18" height="15" fill="#1e293b"/>
  <rect x="376" y="38" width="18" height="15" fill="#1e293b"/>
  <g transform="translate(198,35)">
    <rect x="4" y="10" width="36" height="10" fill="#f8fafc"/>
    <rect x="4" y="3" width="8" height="8" fill="#f8fafc"/>
    <rect x="18" y="3" width="8" height="8" fill="#f8fafc"/>
    <rect x="32" y="3" width="8" height="8" fill="#f8fafc"/>
    <path d="M4,18 L40,18 L40,46 L22,60 L4,46 Z" fill="#e12d39"/>
    <circle cx="22" cy="36" r="7" fill="#ffffff"/>
    <rect x="17" y="36" width="10" height="3" fill="#e12d39"/>
  </g>
  <text x="220" y="162" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="46" fill="#ffffff">CastleDash</text>
  <polygon points="118,180 322,180 314,194 322,208 118,208 126,194" fill="#e12d39"/>
  <text x="220" y="199" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="13" letter-spacing="2" fill="#ffffff">COMING SOON</text>
</svg>
`)

const CASTLEDASH_BADGE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="56" fill="#e53946"/>
  <g transform="translate(36,28)">
    <rect x="6" y="10" width="36" height="10" fill="#ffffff"/>
    <rect x="6" y="3" width="8" height="8" fill="#ffffff"/>
    <rect x="20" y="3" width="8" height="8" fill="#ffffff"/>
    <rect x="34" y="3" width="8" height="8" fill="#ffffff"/>
    <path d="M6,20 L42,20 L42,50 L24,66 L6,50 Z" fill="#ffffff"/>
    <path d="M16,32 C16,26 32,26 32,32 L32,46 L24,52 L16,46 Z" fill="#e53946"/>
    <rect x="19" y="36" width="10" height="3" fill="#ffffff"/>
  </g>
</svg>
`)

const VIKING_SKULL_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360">
  <rect width="360" height="360" fill="#f1efe9"/>
  <ellipse cx="180" cy="300" rx="110" ry="22" fill="#d6d3cd"/>
  <path d="M105,135 C45,120 32,65 55,48 C58,82 82,102 115,108 Z" fill="#3f362d"/>
  <path d="M255,135 C315,120 328,65 305,48 C302,82 278,102 245,108 Z" fill="#3f362d"/>
  <path d="M105,145 C105,72 255,72 255,145 Z" fill="#474d56"/>
  <rect x="102" y="132" width="156" height="18" rx="4" fill="#6b7280"/>
  <rect x="172" y="132" width="16" height="44" rx="3" fill="#6b7280"/>
  <polygon points="180,55 186,75 174,75" fill="#9ca3af"/>
  <polygon points="135,72 145,88 130,92" fill="#9ca3af"/>
  <polygon points="225,72 230,92 215,88" fill="#9ca3af"/>
  <path d="M115,150 L245,150 L238,225 L180,260 L122,225 Z" fill="#e5dcc8"/>
  <ellipse cx="148" cy="182" rx="18" ry="15" fill="#27211c"/>
  <ellipse cx="212" cy="182" rx="18" ry="15" fill="#27211c"/>
  <polygon points="180,194 170,214 190,214" fill="#27211c"/>
  <path d="M115,212 C115,270 150,295 180,295 C210,295 245,270 245,212 L222,228 L138,228 Z" fill="#7c5634"/>
  <polygon points="265,30 330,45 315,115 245,95" fill="#9b7959"/>
  <polygon points="290,120 350,135 335,195 275,175" fill="#a88462"/>
</svg>
`)

const VALKNUT_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
  <rect width="220" height="220" fill="#ffffff"/>
  <g fill="none" stroke="#111827" stroke-width="11" stroke-linejoin="miter">
    <polygon points="110,42 156,122 64,122"/>
    <polygon points="86,86 132,166 40,166"/>
    <polygon points="134,86 180,166 88,166"/>
  </g>
</svg>
`)

const COIN_BADGE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
  <circle cx="40" cy="40" r="36" fill="#facc15" stroke="#eab308" stroke-width="4"/>
  <circle cx="40" cy="40" r="28" fill="#fde047"/>
  <text x="40" y="51" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="34" fill="#ca8a04">$</text>
</svg>
`)

const WALK_SKETCH_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220">
  <rect width="360" height="220" fill="#ffffff"/>
  <line x1="20" y1="185" x2="340" y2="185" stroke="#9ca3af" stroke-width="1.5" stroke-dasharray="6,4"/>
  <g stroke="#1f2937" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="168,26 188,22 192,48 172,52"/>
    <path d="M188,28 L194,36 L189,40"/>
    <path d="M174,52 L160,110 L185,112 L192,52 Z" fill="#f8fafc"/>
    <path d="M172,60 L152,92 L145,116"/>
    <path d="M190,62 L214,88 L222,110"/>
    <path d="M160,110 L152,140 L172,142 L175,124 L184,142 L202,136 L185,112 Z" fill="#f1f5f9"/>
    <path d="M160,141 L142,162 L134,185 L146,185"/>
    <path d="M190,139 L200,162 L206,185 L218,185"/>
  </g>
</svg>
`)

const LEVELS_SKETCH_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 400">
  <rect width="360" height="400" fill="#ffffff"/>
  <line x1="35" y1="36" x2="105" y2="36" stroke="#374151" stroke-width="2"/>
  <text x="180" y="42" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" font-size="24" letter-spacing="3" fill="#374151">LEVELS</text>
  <line x1="255" y1="36" x2="325" y2="36" stroke="#374151" stroke-width="2"/>
  <rect x="26" y="65" width="308" height="312" rx="18" fill="none" stroke="#374151" stroke-width="2.2"/>
  <line x1="26" y1="168" x2="334" y2="168" stroke="#374151" stroke-width="1.8"/>
  <line x1="26" y1="270" x2="334" y2="270" stroke="#374151" stroke-width="1.8"/>
  <g transform="translate(52,85)" fill="none" stroke="#374151" stroke-width="2">
    <ellipse cx="32" cy="52" rx="30" ry="9"/>
    <path d="M14,50 L28,8 L48,50"/>
  </g>
  <text x="135" y="124" font-family="Comic Sans MS, cursive, sans-serif" font-size="16" fill="#374151">WITCHES HUNT</text>
  <circle cx="296" cy="118" r="11" fill="none" stroke="#374151" stroke-width="2"/>
  <polyline points="290,118 295,123 303,113" fill="none" stroke="#374151" stroke-width="2"/>
  <g transform="translate(52,184)" fill="none" stroke="#374151" stroke-width="2">
    <path d="M30,68 L30,36 L14,20 M30,36 L46,20"/>
    <circle cx="14" cy="18" r="12"/>
    <circle cx="48" cy="18" r="12"/>
  </g>
  <text x="135" y="222" font-family="Comic Sans MS, cursive, sans-serif" font-size="16" fill="#374151">CROOKED TREE</text>
  <g transform="translate(52,282)" fill="none" stroke="#374151" stroke-width="2">
    <path d="M15,60 L15,24 L48,30 L34,42 L48,52 L24,52"/>
    <polygon points="15,24 6,12 22,20"/>
    <circle cx="32" cy="30" r="2" fill="#374151"/>
  </g>
  <text x="135" y="314" font-family="Comic Sans MS, cursive, sans-serif" font-size="16" fill="#374151">DRAGON'S LAIR</text>
  <rect x="135" y="328" width="76" height="28" rx="14" fill="#e5e7eb" stroke="#374151" stroke-width="2"/>
  <text x="173" y="347" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" font-size="14" font-weight="bold" fill="#374151">BUY</text>
</svg>
`)

function pixelSceneSvg(sceneNum: 1 | 2 | 3 | 4 | 5 | 6): string {
  if (sceneNum === 1) {
    return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" shape-rendering="crispEdges">
  <rect width="320" height="200" fill="#091124"/>
  <rect x="0" y="0" width="320" height="120" fill="#0f172a"/>
  <rect x="20" y="20" width="60" height="100" fill="#1e293b"/>
  <rect x="240" y="15" width="70" height="110" fill="#1e293b"/>
  <rect x="105" y="70" width="110" height="130" fill="#1d4ed8"/>
  <rect x="125" y="75" width="70" height="125" fill="#1e3a8a"/>
  <rect x="140" y="42" width="40" height="36" fill="#f3c6a5"/>
  <ellipse cx="160" cy="40" rx="64" ry="18" fill="#1d4ed8"/>
  <rect x="104" y="135" width="22" height="45" fill="#f3c6a5"/>
  <rect x="194" y="135" width="22" height="45" fill="#f3c6a5"/>
</svg>`)
  }
  if (sceneNum === 2) {
    return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" shape-rendering="crispEdges">
  <rect width="320" height="200" fill="#171923"/>
  <rect x="10" y="40" width="14" height="50" fill="#f59e0b" opacity="0.6"/>
  <rect x="115" y="18" width="56" height="56" fill="#eab308"/>
  <rect x="122" y="24" width="42" height="44" fill="#d97706"/>
  <rect x="92" y="70" width="110" height="130" fill="#ea580c"/>
  <rect x="105" y="88" width="84" height="22" fill="#c2410c"/>
  <rect x="130" y="85" width="64" height="24" fill="#1f2937"/>
  <rect x="85" y="120" width="32" height="80" fill="#ea580c"/>
  <rect x="185" y="110" width="36" height="90" fill="#c2410c"/>
</svg>`)
  }
  if (sceneNum === 3) {
    return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" shape-rendering="crispEdges">
  <rect width="320" height="200" fill="#1e293b"/>
  <circle cx="150" cy="110" r="75" fill="#94a3b8" opacity="0.25"/>
  <circle cx="215" cy="95" r="55" fill="#cbd5e1" opacity="0.2"/>
  <g transform="translate(80,25)">
    <rect x="55" y="20" width="75" height="32" fill="#111827"/>
    <rect x="10" y="32" width="55" height="18" fill="#111827"/>
    <rect x="120" y="14" width="28" height="24" fill="#f3c6a5"/>
    <ellipse cx="134" cy="12" rx="34" ry="10" fill="#0f172a"/>
  </g>
  <rect x="75" y="135" width="76" height="65" fill="#ea580c"/>
  <rect x="95" y="112" width="34" height="28" fill="#f3c6a5"/>
</svg>`)
  }
  if (sceneNum === 4) {
    return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" shape-rendering="crispEdges">
  <rect width="320" height="200" fill="#1e293b"/>
  <rect x="0" y="168" width="320" height="32" fill="#0f172a"/>
  <rect x="64" y="75" width="38" height="95" fill="#ea580c"/>
  <rect x="72" y="45" width="24" height="28" fill="#f3c6a5"/>
  <rect x="98" y="82" width="26" height="14" fill="#111827"/>
  <rect x="200" y="78" width="44" height="92" fill="#111827"/>
  <rect x="208" y="48" width="24" height="28" fill="#f3c6a5"/>
  <ellipse cx="220" cy="46" rx="36" ry="11" fill="#334155"/>
  <rect x="172" y="82" width="30" height="12" fill="#111827"/>
</svg>`)
  }
  if (sceneNum === 5) {
    return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" shape-rendering="crispEdges">
  <rect width="320" height="200" fill="#0f172a"/>
  <rect x="170" y="10" width="130" height="130" fill="#1d4ed8" opacity="0.4"/>
  <rect x="66" y="78" width="36" height="96" fill="#ea580c"/>
  <rect x="98" y="88" width="48" height="18" fill="#ea580c"/>
  <rect x="72" y="46" width="24" height="28" fill="#f3c6a5"/>
  <rect x="175" y="112" width="56" height="44" fill="#090d16"/>
  <rect x="165" y="150" width="18" height="28" fill="#090d16"/>
  <rect x="225" y="148" width="18" height="30" fill="#090d16"/>
</svg>`)
  }
  return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" shape-rendering="crispEdges">
  <rect width="320" height="200" fill="#020617"/>
  <rect x="15" y="15" width="40" height="30" fill="#1d4ed8" opacity="0.6"/>
  <polygon points="40,180 180,25 310,95 270,195" fill="#1e3a8a"/>
  <rect x="115" y="95" width="85" height="65" fill="#f3c6a5"/>
  <rect x="128" y="112" width="18" height="10" fill="#38bdf8"/>
  <rect x="168" y="112" width="18" height="10" fill="#38bdf8"/>
  <rect x="195" y="70" width="60" height="24" fill="#f3c6a5"/>
</svg>`)
}

// =====================================================================
// 1. Game Design Document
// =====================================================================
export const gameDesignDocumentTemplate: BoardTemplate = {
  id: 'game-gdd',
  title: 'Game Design Document',
  description: 'CastleDash concept, level design, character design & core assets',
  category: 'Game Design',
  headerColor: '#e12d39',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 50, 40, 260, 620, 'Concept')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 240, 130, CASTLEDASH_BANNER_SVG, { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 240, 125,
      '<p>Make your way through the Gozom to the Medieval Castle and it\'s many hidden tunnels and traps to rescue the King\'s daughter who has been kidnapped and kept imprisoned in a hidden tower.</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 240, 70, 'Brainstorming', '#86efac', 'lightbulb', { parentId: col1.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 240, 70, 'Moodboard', '#64748b', 'palette', { parentId: col1.id, order: 3 }))
    els.push(makeTodo(boardId, 0, 0, 240, 85, 'Things to do', [
      { id: 'gdd-t1', text: 'Create character profile for Hanna', done: true },
    ], { parentId: col1.id, order: 4 }))

    const col2 = makeColumn(boardId, 340, 40, 270, 660, 'Level design')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 250, 320, 'https://images.unsplash.com/photo-1533154683836-84ea7a0bc310?w=600&q=80', { parentId: col2.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 250, 70, 'World building', '#529972', 'globe', { parentId: col2.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 250, 70, 'Level design', '#94a3b8', 'layout', { parentId: col2.id, order: 2 }))
    els.push(makeFile(boardId, 0, 0, 250, 70, 'Building-model.3ds', 'application/octet-stream', 2936012, { parentId: col2.id, order: 3 }))

    const col3 = makeColumn(boardId, 640, 40, 270, 640, 'Character design')
    els.push(col3)
    els.push(makeImage(boardId, 0, 0, 250, 280, 'https://images.unsplash.com/photo-1519074069444-1ba4fff66d16?w=600&q=80', {
      caption: 'King Hordos Gozom',
      parentId: col3.id,
      order: 0,
    }))
    els.push(makeBoard(boardId, 0, 0, 250, 70, 'Character Map', '#d6b4ad', 'user', { parentId: col3.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 250, 70, 'Siriis Calea (Bounty)', '#3f4f3c', 'user', { parentId: col3.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 250, 70, 'Borks', '#4b4237', 'sparkles', { parentId: col3.id, order: 3 }))

    els.push(makeImage(boardId, 935, 110, 310, 310, VIKING_SKULL_SVG, { zIndex: 1 }))
    els.push(makeImage(boardId, 880, 65, 96, 96, CASTLEDASH_BADGE_SVG, { backgroundRemoved: true, zIndex: 2 }))

    return els
  },
}

// =====================================================================
// 2. Game Moodboard
// =====================================================================
export const gameMoodboardTemplate: BoardTemplate = {
  id: 'game-moodboard',
  title: 'Game Moodboard',
  description: 'Visual atmosphere, color palette, video & soundtrack references',
  category: 'Game Design',
  headerColor: '#3a4a5a',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 30, 50, 240, 290, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&q=80', { caption: 'Muted colors' }))
    els.push(makeImage(boardId, 40, 360, 230, 260, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&q=80', { caption: 'Armour · Muted colors · King' }))
    els.push(makeImage(boardId, 285, 20, 250, 310, 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&q=80', { caption: 'King' }))
    els.push(makeImage(boardId, 220, 25, 100, 100, CASTLEDASH_BADGE_SVG, { backgroundRemoved: true, zIndex: 3 }))

    els.push(makeColor(boardId, 285, 345, 120, 125, '#3A4A5A', '#3A4A5A'))
    els.push(makeColor(boardId, 415, 345, 120, 125, '#5C6A48', '#5C6A48'))
    els.push(makeImage(boardId, 285, 485, 250, 200, 'https://images.unsplash.com/photo-1599423300746-b62533397364?w=600&q=80', { caption: 'Armour' }))

    els.push(makeFile(boardId, 555, 25, 240, 175, 'Castle-Waving-Flag.mp4', 'video/mp4', 5138022))
    els.push(makeImage(boardId, 555, 215, 240, 245, 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&q=80', {
      caption: 'Sacred site — Floating pieces of the earth',
    }))

    els.push(makeColor(boardId, 555, 475, 74, 130, '#B4A88C', '#B4A88C'))
    els.push(makeColor(boardId, 637, 475, 74, 130, '#D69057', '#D69057'))
    els.push(makeColor(boardId, 719, 475, 74, 130, '#71523D', '#71523D'))

    els.push(makeImage(boardId, 815, 115, 230, 340, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&q=80', {
      caption: 'Princess · Armour',
    }))
    els.push(makeFile(boardId, 815, 470, 230, 100, 'lust-giants-aeph-musicbed.mp3', 'audio/mpeg', 2411724))

    return els
  },
}

// =====================================================================
// 3. Game Character Profile
// =====================================================================
export const gameCharacterProfileTemplate: BoardTemplate = {
  id: 'game-character-profile',
  title: 'Game Character Profile',
  description: 'Character bio, backstory, appearance, gameplay & weapon references',
  category: 'Game Design',
  headerColor: '#3f4f3c',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 30, 35, 235, 415, 'https://images.unsplash.com/photo-1519074069444-1ba4fff66d16?w=600&q=80', {
      caption: 'Siriis Calea (bounty)',
    }))

    const col1 = makeColumn(boardId, 285, 35, 255, 620, 'Profile')
    els.push(col1)
    els.push(makeNote(boardId, 0, 0, 235, 200,
      '<p><strong>Name:</strong> Siriis Calea Jnr</p><p><strong>Parents:</strong> King Jøs Calea &amp; Mades Calea</p><p><strong>Species:</strong> Human/Eagle</p><p><strong>Powers:</strong> Can hear and sight movement from 20 miles away</p><p><strong>Occupation:</strong> Engineer who turned to crime when the village was taken over by Gozom and his occupation was considered too divisive and illegal.</p>',
      { parentId: col1.id, order: 0 }))
    els.push(makeFile(boardId, 0, 0, 235, 68, 'Family-Crest.pdf', 'application/pdf', 63488, { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 235, 200,
      '<h4>Backstory</h4><p>According to the traditional literature, Siriis Calea distinguished himself by conducting many raids against the British Isles and the Holy Roman Empire during the 9th century. He also appears in Norse legends, and according to the legendary sagas <em>Ragnarssona þáttr</em> and <em>Sögubrot af nokkrum fornkonungum</em>, Siriis Calea\'s father was the legendary king of the Swedes, Sigurd Ring.</p>',
      { parentId: col1.id, order: 2 }))

    const col2 = makeColumn(boardId, 560, 35, 255, 270, 'Appearance')
    els.push(col2)
    els.push(makeNote(boardId, 0, 0, 235, 195,
      '<h4>Athletic &amp; Muscular</h4><ul><li><strong>Face:</strong> Defined features, blue eyes, shoulder length hair, strong eyebrows, beard, large scars across his chest and back</li><li><strong>Height:</strong> 6\'1", 220lb muscular frame.</li></ul>',
      { parentId: col2.id, order: 0 }))

    els.push(makeNote(boardId, 560, 325, 255, 190,
      '<h4>Game play</h4><p>Siriis can build a raiding party by recruiting non-player characters and creatures to assist with tasks. He\'s able to create a Viking group that can be used to rescue the princess from Gozom.</p><p>The player gains additional in-game rewards (weapons) for successful missions like making his way through the villages and forests to the Gozom\'s castle.</p>'))

    els.push(makeLink(boardId, 575, 535, 285, 180,
      'https://skfb.ly/6SOuB',
      'Pirate Sword by LarkArt Store — Siriis Weapon of Choice',
      '3D Model on Sketchfab',
      'https://images.unsplash.com/photo-1589656966895-2f33e7653819?w=500&q=80'))

    els.push(makeImage(boardId, 835, 35, 220, 190, 'https://images.unsplash.com/photo-1590540179852-2110a54f813a?w=500&q=80', { caption: 'Tribal tattoo' }))
    els.push(makeImage(boardId, 855, 245, 130, 155, VALKNUT_SVG, { caption: 'Neck tattoo' }))
    els.push(makeImage(boardId, 1005, 85, 215, 290, 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&q=80'))
    els.push(makeImage(boardId, 970, 390, 180, 210, 'https://images.unsplash.com/photo-1542280756-74b2f55e73ab?w=500&q=80', { caption: 'Worn leather' }))

    return els
  },
}

// =====================================================================
// 4. Game Storyboard
// =====================================================================
export const gameStoryboardTemplate: BoardTemplate = {
  id: 'game-storyboard',
  title: 'Game Storyboard',
  description: '6-scene sequential combat storyboard with action notes & camera tags',
  category: 'Game Design',
  headerColor: '#2563eb',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []
    const scenes: Array<{
      num: 1 | 2 | 3 | 4 | 5 | 6
      colTitle: string
      cardTitle: string
      body: string
      tags: string[]
    }> = [
      { num: 1, colTitle: 'Scene 1', cardTitle: 'Start', body: 'Rokyu: "I didn\'t want to have to be the last person you see"', tags: ['Front view', 'Character select'] },
      { num: 2, colTitle: 'Scene 2', cardTitle: 'Sonya responds', body: 'Sonya: "Petty threats won\'t get you anywhere Rokyu"', tags: ['Front view', 'Character select'] },
      { num: 3, colTitle: 'Scene 3', cardTitle: 'Rokyu jump kick', body: '<strong>Action shot</strong> of Rokyu launching over Sonya as she ducks', tags: ['Side view', 'Battle mode'] },
      { num: 4, colTitle: 'Scene 4', cardTitle: 'Boxing and deflecting', body: 'Cuts back to Rokyu throwing a series of punches at Sonya', tags: ['Side view', 'Battle mode'] },
      { num: 5, colTitle: 'Scene 5', cardTitle: 'Kick & backflip', body: 'Sonya forward kicks as Rokyu backflips out of the way', tags: ['Close combat', 'Battle mode'] },
      { num: 6, colTitle: 'Scene 6', cardTitle: 'End', body: 'Closeup of Rokyu\'s face shows extreme anger and frustration', tags: ['Front view', 'Victory pose'] },
    ]

    const colIds: string[] = []
    scenes.forEach((sc, idx) => {
      const col = makeColumn(boardId, 30 + idx * 245, 50, 220, 390, sc.colTitle)
      els.push(col)
      colIds.push(col.id)

      els.push(makeImage(boardId, 0, 0, 200, 145, pixelSceneSvg(sc.num), { parentId: col.id, order: 0 }))

      const tagHtml = sc.tags
        .map((t, ti) => {
          const bg = ti === 0 ? (sc.num <= 2 ? '#64748b' : '#b45309') : (sc.num <= 2 ? '#93c5fd' : sc.num === 6 ? '#fde68a' : '#2563eb')
          const fg = ti === 1 && (sc.num <= 2 || sc.num === 6) ? '#1e293b' : '#ffffff'
          return `<span style="display:inline-block;padding:2px 7px;border-radius:4px;background:${bg};color:${fg};font-size:10px;font-weight:600;margin-right:4px;">${t}</span>`
        })
        .join('')

      els.push(makeNote(boardId, 0, 0, 200, 130,
        `<h4>${sc.cardTitle}</h4><p>${sc.body}</p><div style="margin-top:8px;">${tagHtml}</div>`,
        { parentId: col.id, order: 1 }))
    })

    for (let i = 0; i < colIds.length - 1; i++) {
      els.push(makeLine(boardId, colIds[i], colIds[i + 1], 'right', 'left', '#64748b'))
    }

    return els
  },
}

// =====================================================================
// 5. Game Level Design
// =====================================================================
export const gameLevelDesignTemplate: BoardTemplate = {
  id: 'game-level-design',
  title: 'Game Level Design',
  description: 'Aerial level map with start/finish path, rewards, challenges & hazards',
  category: 'Game Design',
  headerColor: '#0ea5e9',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const intro = makeNote(boardId, 30, 40, 250, 145,
      '<h3>Level 1: Shawshank Village</h3><p>Collect supplies for your journey to the castle while the village sleeps. Move through the tents quietly and be sure not to wake the guards dogs.</p>')
    els.push(intro)

    const forestImg = makeImage(boardId, 75, 225, 235, 160, 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=600&q=80')
    const startNote = makeNote(boardId, 75, 400, 235, 135,
      '<h4>Start</h4><p><strong>Game starts at the edge of Gozom forest</strong><br/>Climb the tree to scope out the village</p><p style="color:#0284c7;">Gain points for spotting the watchman</p>')
    els.push(forestImg, startNote)

    const mapImg = makeImage(boardId, 375, 175, 440, 355, 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80')
    els.push(mapImg)

    const reward1 = makeNote(boardId, 320, 25, 230, 125,
      '<div style="border-top:3px solid #38bdf8;padding-top:6px;"><h4>Reward: Scale the wall</h4><p>Build a ladder to scale the village wall</p><p style="color:#0284c7;">Gain points for bringing the ladder with you</p></div>')
    const coin1 = makeImage(boardId, 505, 5, 52, 52, COIN_BADGE_SVG, { backgroundRemoved: true, zIndex: 3 })
    const challenge1 = makeNote(boardId, 575, 25, 240, 125,
      '<div style="border-top:3px solid #ef4444;padding-top:6px;"><h4>Challenge: Don\'t wake the animals</h4><p>Tiptoe through the animal enclosure</p><p style="color:#dc2626;">Lose points for making sounds</p></div>')
    els.push(reward1, coin1, challenge1)

    const reward2 = makeNote(boardId, 855, 150, 240, 125,
      '<div style="border-top:3px solid #38bdf8;padding-top:6px;"><h4>Reward: Take the guards weapons</h4><p>Empty the chest while the guards sleep</p><p style="color:#0284c7;">Gain points for taking every item</p></div>')
    const coin2 = makeImage(boardId, 1050, 130, 52, 52, COIN_BADGE_SVG, { backgroundRemoved: true, zIndex: 3 })
    const watchman = makeBoard(boardId, 915, 310, 130, 105, 'Avoid the watchman', '#ef4444', 'info', { appearance: 'icon' })
    const challenge2 = makeNote(boardId, 855, 445, 240, 125,
      '<div style="border-top:3px solid #ef4444;padding-top:6px;"><h4>Challenge: Scale the village gates</h4><p>Use the ladder to scale the gates</p><p style="color:#dc2626;">Lose points if you\'ve forgotten the ladder</p></div>')
    els.push(reward2, coin2, watchman, challenge2)

    const castleImg = makeImage(boardId, 375, 575, 240, 160, 'https://images.unsplash.com/photo-1533154683836-84ea7a0bc310?w=600&q=80')
    const finishNote = makeNote(boardId, 575, 595, 245, 135,
      '<h4>Finish</h4><p><strong>Leave via the castle entry road (Level 2)</strong><br/>Hide ladder away from guards</p><p style="color:#0284c7;">Bonus points for leaving unnoticed</p>',
      { zIndex: 2 })
    els.push(castleImg, finishNote)

    const lines: Array<[string, string, string, ConnectorAnchor, ConnectorAnchor]> = [
      [forestImg.id, mapImg.id, '#38bdf8', 'right', 'left'],
      [reward1.id, mapImg.id, '#38bdf8', 'bottom', 'top'],
      [challenge1.id, mapImg.id, '#ef4444', 'bottom', 'top'],
      [reward2.id, mapImg.id, '#38bdf8', 'left', 'right'],
      [watchman.id, mapImg.id, '#ef4444', 'left', 'right'],
      [challenge2.id, mapImg.id, '#ef4444', 'left', 'right'],
      [finishNote.id, mapImg.id, '#38bdf8', 'top', 'bottom'],
    ]
    for (const [src, tgt, stroke, sa, ta] of lines) {
      els.push(makeLine(boardId, src, tgt, sa, ta, stroke, { arrowEnd: true }))
    }

    return els
  },
}

// =====================================================================
// 6. Game World Building
// =====================================================================
export const gameWorldBuildingTemplate: BoardTemplate = {
  id: 'game-world-building',
  title: 'Game World Building',
  description: 'Geography, climate, inhabitants, politics, culture & visual props',
  category: 'Game Design',
  headerColor: '#529972',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 40, 40, 265, 680, 'Place')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 245, 165, 'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?w=600&q=80', { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 245, 415,
      '<p><strong>Geography</strong><br/>Scandinavian Peninsula. Theassus sits in the coastline near the sea inlets between steep cliffs surrounded by glaciers.</p><p><strong>Climate</strong><br/>Marine climate, with comparatively cool summers, mild winters. Temp: 65 degrees</p><p><strong>Resources</strong><br/>Water, gold, silver, iron, redwood, wheat, corn, rice</p><p><strong>Architecture</strong><br/>Viking Longhouse and Icelandic mud turf houses and shacks.</p><p><strong>Transport &amp; infrastructure</strong><br/>Ships, walking, oxen driven buggies, skis or sledges. Carriages were used in the areas where the terrain allowed.</p>',
      { parentId: col1.id, order: 1 }))

    const col2 = makeColumn(boardId, 330, 40, 275, 720, 'Inhabitants')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 255, 165, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&q=80', { parentId: col2.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 255, 195,
      '<p><strong>Inhabitants</strong><br/>Vikings: Male, female,<br/>Fighters: Bounties, Huntress, Falconer<br/>Creatures: Fire Star, Nautis, Borks</p><p><strong>Social structure</strong><br/>Thrall (Theassus &amp; Gozom) Karl (Middle class), and Jarl (Slaves &amp; servants)</p>',
      { parentId: col2.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 255, 270,
      '<p><strong>Politics</strong><br/>King Gozom rules the land. The throne was stolen from Erk Theassus. Under Gozom there is no offical political party.</p><p><strong>Religion</strong><br/>Norse Gods (Christianity) Helvits (Genetic Magical Powers) Borks (Létts)</p><p><strong>Education</strong><br/>Education is given at home, with a parent, nurse, or visitor acting as teacher.</p><p><strong>Industries</strong><br/>Transport, fishing, farming, weaponry, royal family servants and field workers.</p>',
      { parentId: col2.id, order: 2 }))

    const col3 = makeColumn(boardId, 630, 40, 275, 720, 'Culture')
    els.push(col3)
    els.push(makeImage(boardId, 0, 0, 255, 165, 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=600&q=80', { parentId: col3.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 255, 225,
      '<p><strong>Food</strong><br/>Meat, fish, vegetables, cereals and milk products. Sweet food is consumed in the form of berries, fruit and honey.</p><p><strong>Fashion</strong><br/>Vikings dressed according to sex, age and economic status. Men prefer trousers and tunics, whilst the women dressed in strap dresses worn over undergarments.</p>',
      { parentId: col3.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 255, 145,
      '<p><strong>Technology</strong><br/>Watermills, wind turbine machinery</p><p><strong>The Arts</strong><br/>Borks Challenges, Elves Theatre, Music, Farming Festivals</p>',
      { parentId: col3.id, order: 2 }))
    els.push(makeFile(boardId, 0, 0, 255, 70, 'Population.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 8192, { parentId: col3.id, order: 3 }))

    els.push(makeImage(boardId, 930, 40, 260, 285, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=500&q=80', { caption: 'Transport buggy' }))
    els.push(makeImage(boardId, 1075, 185, 215, 200, 'https://images.unsplash.com/photo-1610375461246-83df859d849d?w=500&q=80', { caption: 'Silver currency', zIndex: 2 }))
    els.push(makeImage(boardId, 930, 380, 260, 280, 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&q=80', { caption: 'Fur dress' }))
    els.push(makeImage(boardId, 1075, 455, 215, 180, 'https://images.unsplash.com/photo-1534943441045-1009d7c0ac9b?w=500&q=80', { caption: 'Staple food: pickled herring', zIndex: 2 }))

    return els
  },
}

// =====================================================================
// 7. RPG Campaign Map
// =====================================================================
export const rpgCampaignMapTemplate: BoardTemplate = {
  id: 'game-rpg-campaign',
  title: 'RPG Campaign Map',
  description: 'Encounter tables (1d6) & connected fantasy campaign locations',
  category: 'Game Design',
  headerColor: '#ca8a04',
  iconName: 'Network',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeNote(boardId, 25, 25, 225, 65,
      '<div style="border-top:4px solid #d97706;padding-top:8px;"><strong>Civilised</strong></div>',
      { backgroundColor: '#f8fafc' }))
    els.push(makeNote(boardId, 25, 105, 225, 255,
      '<div style="border-top:4px solid #84cc16;padding-top:8px;"><strong>Safe</strong><br/><strong>Encounters (1d6)</strong><ol style="padding-left:18px;margin-top:6px;"><li>Farmers</li><li>Woodcutters</li><li>Traveling merchant &amp; 1d6 guards</li><li>Plague leper</li><li>Group of 1d6 plague lepers</li><li>Animated tree, scouting for witch</li></ol></div>',
      { backgroundColor: '#f8fafc' }))
    els.push(makeNote(boardId, 25, 375, 225, 215,
      '<div style="border-top:4px solid #eab308;padding-top:8px;"><strong>Moderate</strong><br/><strong>Encounters (1d6)</strong><ol style="padding-left:18px;margin-top:6px;"><li>1d4 bandits</li><li>1d6 bandits</li><li>1d8 bandits</li><li>Giant spider</li><li>1d3 giant spiders</li><li>Forest guardian</li></ol></div>',
      { backgroundColor: '#f8fafc' }))
    els.push(makeNote(boardId, 25, 605, 225, 215,
      '<div style="border-top:4px solid #ef4444;padding-top:8px;"><strong>Dangerous</strong><br/><strong>Encounters (1d6)</strong><ol style="padding-left:18px;margin-top:6px;"><li>Cursed Ent</li><li>1d4 Cursed Ents</li><li>1d6 Cursed Ents</li><li>1d8 Skelton knights</li><li>Skelton Lord, 1d6 knights</li><li>Witch</li></ol></div>',
      { backgroundColor: '#f8fafc' }))

    const hommlet = makeBoard(boardId, 370, 355, 140, 100, 'Village of Hommlet', '#ea580c', 'folder', { appearance: 'icon' })
    const witches = makeBoard(boardId, 705, 30, 130, 100, 'Witches hut', '#ef4444', 'sparkles', { appearance: 'icon' })
    const tree = makeBoard(boardId, 705, 240, 130, 100, 'Crooked tree', '#ca8a04', 'globe', { appearance: 'icon' })
    const dock = makeBoard(boardId, 705, 495, 130, 100, 'Lakeside dock', '#84cc16', 'globe', { appearance: 'icon' })
    const monastery = makeBoard(boardId, 705, 695, 140, 100, 'Island Monastery', '#ca8a04', 'book', { appearance: 'icon' })
    const pass = makeBoard(boardId, 980, 240, 135, 100, 'Mountain pass', '#ca8a04', 'layout', { appearance: 'icon' })
    const dragon = makeBoard(boardId, 1145, 125, 130, 100, 'Dragon\'s lair', '#ef4444', 'rocket', { appearance: 'icon' })
    const mine = makeBoard(boardId, 1145, 345, 145, 100, 'Abandoned copper mine', '#ca8a04', 'search', { appearance: 'icon' })
    els.push(hommlet, witches, tree, dock, monastery, pass, dragon, mine)

    els.push(makeNote(boardId, 780, 155, 185, 65, '<p><strong>Note:</strong> 50% chance of getting lost unless guided</p>', { backgroundColor: 'transparent', compact: true }))
    els.push(makeNote(boardId, 785, 635, 150, 45, '<p><strong>Note:</strong> requires boat</p>', { backgroundColor: 'transparent', compact: true }))

    const routes: Array<[string, string, string, ConnectorAnchor, ConnectorAnchor, 'curved' | 'straight']> = [
      [hommlet.id, tree.id, '#84cc16', 'right', 'left', 'curved'],
      [hommlet.id, dock.id, '#84cc16', 'right', 'left', 'curved'],
      [witches.id, tree.id, '#ef4444', 'bottom', 'top', 'straight'],
      [tree.id, dock.id, '#eab308', 'bottom', 'top', 'straight'],
      [dock.id, monastery.id, '#eab308', 'bottom', 'top', 'straight'],
      [tree.id, pass.id, '#eab308', 'right', 'left', 'straight'],
      [pass.id, dragon.id, '#ef4444', 'right', 'left', 'straight'],
      [pass.id, mine.id, '#eab308', 'right', 'left', 'straight'],
    ]
    for (const [src, tgt, stroke, sa, ta, path] of routes) {
      els.push(makeLine(boardId, src, tgt, sa, ta, stroke, { path }))
    }

    return els
  },
}

// =====================================================================
// 8. RPG Dungeon Map
// =====================================================================
export const rpgDungeonMapTemplate: BoardTemplate = {
  id: 'game-rpg-dungeon',
  title: 'RPG Dungeon Map',
  description: 'Room-by-room dungeon crawl flowchart with traps, secrets & treasure',
  category: 'Game Design',
  headerColor: '#f97316',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const r1 = makeNote(boardId, 30, 30, 230, 200,
      '<h4>1. Entry hallway</h4><ul><li>A truly ancient hallway, freshly revealed by a landslide</li><li>Ends in a huge stone door, twice as tall as a man, barred with a large piece of iron sitting on two pegs.</li><li>Doorway is <strong>trapped</strong>. If iron bar is lifted from the pegs, a huge behind the door smashes all standing in front.</li></ul>')
    const caveImg = makeImage(boardId, 280, 30, 250, 200, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&q=80')
    const r2 = makeNote(boardId, 30, 275, 230, 265,
      '<h4>2. Sorcerer\'s chamber</h4><ul><li>High, arched ceilings, two statues of ancient kings, doorway to west.</li><li>The <mark style="background:#fef08a;">mummified head of Braxas</mark>, a sorcerer sits on a pedestal.<ul><li>It is able to talk, but quite mad. Believes it is still a powerful sorcerer and will threaten with curses.<ul><li>If players do not appease it, the head will spout black smoke from it\'s mouth (save or d 6 damage)</li></ul></li></ul></li><li>A golden amulet (worth 15gp) is beneath its tongue.</li></ul>')
    const r2a = makeNote(boardId, 30, 625, 230, 145,
      '<h4>2a. Secret burial chamber</h4><ul><li>Three enchanted <mark style="background:#fef08a;">skeletons</mark> (1 HD, 1d6 swords), propped up against the walls.<ul><li>Will rise to fight as players enter.</li></ul></li><li>Each has two golden coins over their eyes worth 1gp each.</li></ul>')
    const tunnelImg = makeImage(boardId, 280, 625, 205, 225, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&q=80')
    const r3 = makeNote(boardId, 360, 275, 230, 235,
      '<h4>3. Skeleton trap</h4><ul><li>Large, high-roofed chamber, with 20\' chasm in center.<ul><li>Drawbridge at the sits over the chasm, currently raised. Chains link the drawbridge to a winch.</li><li>12 oubliettes with an enchanted <mark style="background:#fef08a;">skeleton</mark> (1HD, 1d6 swords) in each hang from the roof.</li><li>If the drawbridge is lowed using the winch, the skeletons will drop from the oubliettes.</li></ul></li></ul>')
    const r4 = makeNote(boardId, 690, 275, 230, 205,
      '<h4>4. Lich\'s laboratory</h4><ul><li>At the entrance to the laboratory are several human-like husks.</li><li>Powerful <mark style="background:#fef08a;">Lich, Zauxz</mark> is working in his laboratory.</li><li>He has kidnapped traveling merchant\'s son, and is sapping the boy\'s life essence with a magical device.</li><li>He is quite friendly to the players, unless they try to take away his source of life.</li></ul>')
    const r5 = makeNote(boardId, 690, 520, 230, 230,
      '<h4>5. Treasure cave</h4><ul><li>Zauxz\'s workshop storehouse, glimmering with gold and magical treasure</li><li>1500gp of coin and artwork</li><li>Cursed sword of the Western Witch<ul><li>+1 to attack</li><li>Whoever uses it takes loses 1d4 Wisdom each morning, or until the curse is lifted. If reduced to zero, they become a Lich.</li></ul></li></ul>')
    const mazeImg = makeImage(boardId, 950, 210, 270, 340, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&q=80')

    els.push(r1, caveImg, r2, r2a, tunnelImg, r3, r4, r5, mazeImg)

    els.push(makeLine(boardId, r1.id, r2.id, 'bottom', 'top', '#374151', { arrowEnd: true }))
    els.push(makeLine(boardId, r2.id, r3.id, 'right', 'left', '#374151', { arrowEnd: true }))
    els.push(makeLine(boardId, r3.id, r4.id, 'right', 'left', '#374151', { arrowEnd: true }))
    els.push(makeLine(boardId, r4.id, r5.id, 'bottom', 'top', '#374151', { arrowEnd: true }))
    els.push(makeLine(boardId, r2.id, r2a.id, 'bottom', 'top', '#f97316', { arrowEnd: true, label: 'Hidden door, behind statue' }))
    els.push(makeLine(boardId, r2a.id, r4.id, 'right', 'left', '#f97316', { arrowEnd: true }))

    return els
  },
}

// =====================================================================
// 9. Game Mechanics
// =====================================================================
export const gameMechanicsTemplate: BoardTemplate = {
  id: 'game-mechanics',
  title: 'Game Mechanics',
  description: 'Character movement, inventory store & currency systems',
  category: 'Game Design',
  headerColor: '#475569',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 40, 35, 290, 740, 'Character movement', '#64748b')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 270, 195, WALK_SKETCH_SVG, {
      caption: 'Example of slow weighted walking movement',
      parentId: col1.id,
      order: 0,
    }))
    els.push(makeNote(boardId, 0, 0, 270, 115,
      '<h4>Run</h4><p>Siriis can start and finish his run movement very quickly. The more armor he wears the slower he runs</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 270, 115,
      '<h4>Jump</h4><p>He can jump one body height at a time. He gains extra distance by running and jumping at the same time.</p>',
      { parentId: col1.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 270, 145,
      '<h4>Attack</h4><p>Siriis attacks opponents when he is facing them. He swings with his right arm using the current weapon of choice. Players can switch to any weapon in their inventory using the A key or via inventory menu.</p>',
      { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 370, 35, 290, 460, 'Inventory', '#9ca3af')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 270, 250, 'https://images.unsplash.com/photo-1599423300746-b62533397364?w=600&q=80', { parentId: col2.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 270, 115,
      '<h4>The store</h4><p>Players can buy and collect a variety of clothing and weapons in the store with coins they collect.</p>',
      { parentId: col2.id, order: 1 }))

    const swordImg = makeImage(boardId, 475, 535, 280, 225, 'https://images.unsplash.com/photo-1589656966895-2f33e7653819?w=600&q=80', {
      caption: 'Inventory and weapons ideas',
    })
    els.push(swordImg)

    const col3 = makeColumn(boardId, 705, 35, 290, 440, 'Currency', '#f59e0b')
    els.push(col3)
    els.push(makeImage(boardId, 0, 0, 270, 230, 'https://images.unsplash.com/photo-1610375461246-83df859d849d?w=600&q=80', { parentId: col3.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 270, 115,
      '<h4>Coins</h4><p>Players can collect coins each time they complete a level. Coins let them buy anything in the store.</p>',
      { parentId: col3.id, order: 1 }))

    els.push(makeLine(boardId, col3.id, col2.id, 'left', 'right', '#334155', { arrowEnd: true }))
    els.push(makeLine(boardId, swordImg.id, col2.id, 'top', 'bottom', '#334155', { arrowEnd: true }))

    return els
  },
}

// =====================================================================
// 10. Game Flow Diagram
// =====================================================================
export const gameFlowDiagramTemplate: BoardTemplate = {
  id: 'game-flow-diagram',
  title: 'Game Flow Diagram',
  description: 'Title, levels menu, gameplay loop, settings & monetization flow',
  category: 'Game Design',
  headerColor: '#a855f7',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const titleBox = makeNote(boardId, 40, 130, 180, 75, 'Title', {
      backgroundColor: '#fcd34d', fontSize: 'large', textAlign: 'center', compact: true,
    })
    const levelsBox = makeNote(boardId, 295, 130, 180, 75, 'Levels menu', {
      backgroundColor: '#cbd5e1', fontSize: 'large', textAlign: 'center', compact: true,
    })
    const gameplayBox = makeNote(boardId, 550, 130, 180, 75, 'Gameplay', {
      backgroundColor: '#a855f7', fontSize: 'large', textColor: '#ffffff', textAlign: 'center', compact: true,
    })
    const saveExitBox = makeNote(boardId, 805, 130, 180, 75, 'Save / Exit', {
      backgroundColor: '#18181b', fontSize: 'large', textColor: '#ffffff', textAlign: 'center', compact: true,
    })
    const settingsBox = makeNote(boardId, 40, 265, 180, 75, 'Settings / Account', {
      backgroundColor: '#fcd34d', fontSize: 'medium', textAlign: 'center', compact: true,
    })

    const levelsSketch = makeImage(boardId, 165, 390, 290, 325, LEVELS_SKETCH_SVG)
    const purchaseNote = makeNote(boardId, 505, 560, 240, 110,
      '<h4>Purchase extra levels</h4><p>Links off to the Appstore where players can buy individual levels.</p>')

    const changeChar = makeNote(boardId, 550, 265, 180, 75, 'Change character', {
      backgroundColor: '#a855f7', fontSize: 'medium', textColor: '#ffffff', textAlign: 'center', compact: true,
    })
    const inventoryBox = makeNote(boardId, 550, 355, 180, 75, 'Inventory', {
      backgroundColor: '#a855f7', fontSize: 'medium', textColor: '#ffffff', textAlign: 'center', compact: true,
    })
    const tutorialBox = makeNote(boardId, 550, 445, 180, 75, 'Tutorial', {
      backgroundColor: '#a855f7', fontSize: 'medium', textColor: '#ffffff', textAlign: 'center', compact: true,
    })
    const charsBoard = makeBoard(boardId, 845, 365, 130, 105, 'Characters', '#a855f7', 'smile', { appearance: 'icon' })

    els.push(
      titleBox, levelsBox, gameplayBox, saveExitBox,
      settingsBox, levelsSketch, purchaseNote,
      changeChar, inventoryBox, tutorialBox, charsBoard
    )

    els.push(makeLine(boardId, titleBox.id, levelsBox.id, 'right', 'left', '#334155', { arrowEnd: true }))
    els.push(makeLine(boardId, levelsBox.id, gameplayBox.id, 'right', 'left', '#334155', { arrowEnd: true }))
    els.push(makeLine(boardId, gameplayBox.id, saveExitBox.id, 'right', 'left', '#334155', { arrowEnd: true }))
    els.push(makeLine(boardId, saveExitBox.id, titleBox.id, 'top', 'top', '#334155', {
      dash: 'dashed', path: 'curved', arrowEnd: true, label: 'Exit game', labelFilled: true,
    }))
    els.push(makeLine(boardId, titleBox.id, settingsBox.id, 'bottom', 'top', '#f59e0b', { arrowEnd: true }))
    els.push(makeLine(boardId, levelsBox.id, levelsSketch.id, 'bottom', 'top', '#64748b', { arrowEnd: true }))
    els.push(makeLine(boardId, purchaseNote.id, levelsSketch.id, 'left', 'right', '#334155', { path: 'curved', arrowEnd: true }))
    els.push(makeLine(boardId, gameplayBox.id, changeChar.id, 'bottom', 'top', '#a855f7', { arrowEnd: true }))
    els.push(makeLine(boardId, changeChar.id, inventoryBox.id, 'bottom', 'top', '#a855f7'))
    els.push(makeLine(boardId, inventoryBox.id, tutorialBox.id, 'bottom', 'top', '#a855f7'))
    els.push(makeLine(boardId, charsBoard.id, changeChar.id, 'left', 'right', '#334155', { path: 'curved', arrowEnd: true }))

    return els
  },
}

// =====================================================================
// 11. Game Marketing Plan (Animated GIF above Launching 28th February 🚀)
// =====================================================================
export const gameMarketingPlanTemplate: BoardTemplate = {
  id: 'game-marketing-plan',
  title: 'Game Marketing Plan',
  description: 'Launch messaging, goals, budget, promotion channels & animated launch GIF',
  category: 'Game Design',
  headerColor: '#e12d39',
  iconName: 'Calendar',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 35, 35, 250, 620, 'Game overview')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 230, 140, CASTLEDASH_COMING_SOON_SVG, { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 230, 160,
      '<p><strong>Key Messaging:</strong></p><p style="font-style:italic;border-left:3px solid #cbd5e1;padding-left:10px;">"Story-driven adventure where players need to outsmart guards, take back the castle and navigate traps to rescue the princess."</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 230, 70, 'Brand assets', '#ef4444', 'sparkles', { parentId: col1.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 230, 70, 'Target audience', '#a18262', 'user', { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 310, 35, 260, 410, 'Goals & positioning')
    els.push(col2)
    els.push(makeNote(boardId, 0, 0, 240, 255,
      '<p><strong>Goals:</strong></p><ol style="padding-left:18px;"><li>Build a Discord community of <strong>500 members</strong> pre-launch by actively promoting the server on social platforms.</li><li>Secure <strong>1,000 wishlist</strong> additions on Steam by launch day through influencer partnerships.</li><li><strong>5000 game downloads</strong> / plays in the first week</li></ol>',
      { parentId: col2.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 240, 70, 'Positioning map', '#271c19', 'search', { parentId: col2.id, order: 1 }))

    const budgetCol = makeColumn(boardId, 310, 465, 260, 250, 'Marketing budget')
    els.push(budgetCol)
    els.push(makeNote(boardId, 0, 0, 240, 185,
      `<table style="width:100%;border-collapse:collapse;font-size:12px;">
        <thead><tr style="background:#e12d39;color:#ffffff;"><th style="text-align:left;padding:5px 6px;">Stage</th><th style="text-align:right;padding:5px 6px;">Cost</th></tr></thead>
        <tbody>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Research and planning</td><td style="text-align:right;padding:4px 6px;">$2,500</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Creative development</td><td style="text-align:right;padding:4px 6px;">$15,000</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Pre-launch testing and feedback</td><td style="text-align:right;padding:4px 6px;">$3,500</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Game launch promotion</td><td style="text-align:right;padding:4px 6px;">$11,000</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Post-launch evaluation</td><td style="text-align:right;padding:4px 6px;">$1,500</td></tr>
          <tr><td style="padding:5px 6px;font-weight:700;">Total cost</td><td style="text-align:right;padding:5px 6px;font-weight:700;">$33,500</td></tr>
        </tbody>
      </table>`,
      { parentId: budgetCol.id, order: 0 }))

    const col3 = makeColumn(boardId, 595, 35, 250, 320, 'Promotion')
    els.push(col3)
    els.push(makeBoard(boardId, 0, 0, 230, 70, 'App store listing', '#6366f1', 'globe', { parentId: col3.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 230, 70, 'Social media calendar', '#4d8b6f', 'star', { parentId: col3.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 230, 70, 'Launch day campaign', '#7c8a9e', 'rocket', { parentId: col3.id, order: 2 }))

    els.push(makeTodo(boardId, 595, 380, 250, 210, 'To do', [
      { id: 'gmp-t1', text: 'Roll out pre-launch campaign', done: false },
      { id: 'gmp-t2', text: 'Prepare discord posts', done: false },
      { id: 'gmp-t3', text: 'Contact gaming bloggers', done: false },
      { id: 'gmp-t4', text: 'Design launch day campaign', done: false },
      { id: 'gmp-t5', text: 'Analyze post launch survey results', done: false },
    ]))

    // Right side: Animated GIF right above "Launching 28th February 🚀"
    els.push(makeImage(boardId, 880, 35, 280, 280, '/templates/game-launch.gif'))

    els.push(makeNote(boardId, 880, 330, 280, 70,
      '<div style="text-align:center;font-family:Georgia,serif;font-weight:700;font-size:18px;color:#111827;">Launching 28th February 🚀<div style="width:155px;height:4px;background:#ef4444;border-radius:4px;margin:4px auto 0;"></div></div>',
      { backgroundColor: 'transparent', fontSize: 'medium', compact: true }))

    els.push(makeDocument(boardId, 945, 425, 155, 110, 'Post-launch survey', '', 'icon'))

    return els
  },
}

// =====================================================================
// 12. Story Outline
// =====================================================================
export const storyOutlineTemplate: BoardTemplate = {
  id: 'game-story-outline',
  title: 'Story Outline',
  description: 'Four-act narrative arc: Opening, Rising action, Climax & Resolution',
  category: 'Game Design',
  headerColor: '#7c3aed',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 25, 30, 285, 225, 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=600&q=80'))

    const col1 = makeColumn(boardId, 45, 230, 245, 515, 'Opening')
    els.push(col1)
    els.push(makeNote(boardId, 0, 0, 225, 55, '<h4>The vast desert</h4>', { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 225, 95,
      '<p>A hooded character travels atop a camel through the twilight desert, when he encounters a lush oasis.</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 225, 110,
      '<p>Sunrise approaches. Removing the hood of his cloak, we discover our Wizard, who refreshes himself with water from the oasis.</p>',
      { parentId: col1.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 225, 115,
      '<p>As he drinks, the plants and flowers around him start to wilt. The water is cursed! Suddenly, he is teleported to the Skeleton King\'s dungeon.</p>',
      { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 330, 145, 245, 455, 'Rising action')
    els.push(col2)
    els.push(makeNote(boardId, 0, 0, 225, 55, '<h4>Deep inside the dungeon</h4>', { parentId: col2.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 225, 95,
      '<p>The wizard lands in his small dungeon cell. Reaching into the pocket of his robe, he finds a scroll.</p>',
      { parentId: col2.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 225, 95,
      '<p>The scroll informs him of the adventure he must undertake in order to escape the dungeon.</p>',
      { parentId: col2.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 225, 105,
      '<p>On his way through the cavernous dungeons, the Wizard meets friends and foes who impact his journey.</p>',
      { parentId: col2.id, order: 3 }))

    els.push(makeImage(boardId, 320, 560, 260, 210, 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&q=80'))

    const col3 = makeColumn(boardId, 615, 35, 245, 330, 'Climax')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 225, 55, '<h4>Escape the castle</h4>', { parentId: col3.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 225, 85,
      '<p>Finally, our Wizard escapes from the dungeon and emerges into the castle.</p>',
      { parentId: col3.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 225, 85,
      '<p>He faces the Skeleton King and captures the Teleportation Stone.</p>',
      { parentId: col3.id, order: 2 }))

    els.push(makeImage(boardId, 630, 345, 225, 330, 'https://images.unsplash.com/photo-1533154683836-84ea7a0bc310?w=600&q=80'))

    const col4 = makeColumn(boardId, 900, 155, 245, 240, 'Resolution')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 225, 55, '<h4>Home again</h4>', { parentId: col4.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 225, 85,
      '<p>The Wizard uses the teleportation stone to rescue the Princess and teleports home</p>',
      { parentId: col4.id, order: 1 }))

    els.push(makeImage(boardId, 885, 380, 275, 210, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&q=80'))

    els.push(makeLine(boardId, col1.id, col2.id, 'right', 'left', '#8b5cf6', { arrowEnd: true }))
    els.push(makeLine(boardId, col2.id, col3.id, 'right', 'left', '#8b5cf6', { arrowEnd: true }))
    els.push(makeLine(boardId, col3.id, col4.id, 'right', 'left', '#8b5cf6', { arrowEnd: true }))

    return els
  },
}

export const ALL_GAME_DESIGN_TEMPLATES: BoardTemplate[] = [
  gameDesignDocumentTemplate,
  gameMoodboardTemplate,
  gameCharacterProfileTemplate,
  gameStoryboardTemplate,
  gameLevelDesignTemplate,
  gameWorldBuildingTemplate,
  rpgCampaignMapTemplate,
  rpgDungeonMapTemplate,
  gameMechanicsTemplate,
  gameFlowDiagramTemplate,
  gameMarketingPlanTemplate,
  storyOutlineTemplate,
]
