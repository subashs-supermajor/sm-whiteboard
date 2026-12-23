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
  opts?: { parentId?: string | null; order?: number; zIndex?: number }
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
    zIndex: opts?.zIndex ?? 1,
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
  imageUrl?: string,
  opts?: { parentId?: string | null; order?: number }
): LinkElement {
  const now = Date.now()
  return {
    id: gid('link'),
    boardId,
    type: 'link',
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
  stroke: string,
  opts?: {
    dash?: 'solid' | 'dashed' | 'dotted'
    path?: 'straight' | 'curved'
    arrowEnd?: boolean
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
      style: {
        stroke,
        strokeWidth: 2,
        dash: opts?.dash ?? 'solid',
        path: opts?.path ?? 'straight',
        arrowEnd: opts?.arrowEnd ?? true,
      },
    },
  }
}

function commentCardHtml(author: string, date: string, body: string): string {
  return `<div style="font-size:12px;line-height:1.45;">
    <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">
      <span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:9999px;background:#e11d48;color:#fff;font-size:10px;font-weight:700;">${author[0]}</span>
      <strong style="color:#111827;">${author}</strong>
      <span style="color:#6b7280;font-size:11px;">${date}</span>
    </div>
    <p style="margin:0 0 6px;color:#374151;">${body}</p>
    <span style="color:#4f46e5;font-size:11px;font-weight:600;">Reply</span>
  </div>`
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

// Custom SVGs for Graphic Design templates
const SKETCHBOOK_FACES_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 320">
  <rect width="360" height="320" fill="#1c1917"/>
  <rect x="45" y="18" width="270" height="284" rx="4" fill="#fafaf9" transform="rotate(-6 180 160)"/>
  <g stroke="#d6d3d1" stroke-width="1" transform="rotate(-6 180 160)">
    <line x1="45" y1="60" x2="315" y2="60"/>
    <line x1="45" y1="95" x2="315" y2="95"/>
    <line x1="45" y1="130" x2="315" y2="130"/>
    <line x1="45" y1="165" x2="315" y2="165"/>
    <line x1="45" y1="200" x2="315" y2="200"/>
    <line x1="45" y1="235" x2="315" y2="235"/>
  </g>
  <g fill="none" stroke="#111827" stroke-width="2.6" stroke-linecap="round">
    <path d="M135,90 C155,65 205,65 220,95 C235,125 225,180 245,220"/>
    <path d="M125,140 C150,120 190,125 198,160 C205,195 190,230 220,255"/>
    <path d="M145,102 C160,96 175,102 180,108"/>
    <path d="M185,115 C195,112 208,116 212,122"/>
    <path d="M165,140 L158,158 L172,162"/>
    <path d="M152,185 C168,180 182,184 190,192"/>
  </g>
  <path d="M138,74 C165,58 212,68 228,108 C210,88 168,80 138,94 Z" fill="#111827"/>
</svg>
`)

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

const ARTHUB_LOGO_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220">
  <rect width="260" height="220" fill="#5200ff"/>
  <circle cx="130" cy="96" r="58" fill="#ff006a"/>
  <polygon points="130,66 184,166 76,166" fill="#e9e4db"/>
</svg>
`)

const ARTHUB_FIGMA_PREVIEW_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 250">
  <rect width="260" height="250" fill="#2c2c2c"/>
  <!-- White ArtHub Webpage Frame -->
  <rect x="44" y="16" width="172" height="234" rx="2" fill="#ffffff"/>
  <!-- Navbar -->
  <circle cx="56" cy="28" r="4" fill="#5200ff"/>
  <text x="64" y="31" font-family="Arial, sans-serif" font-weight="700" font-size="7" fill="#18181b">ArtHub</text>
  <line x1="130" y1="28" x2="144" y2="28" stroke="#9ca3af" stroke-width="1.5"/>
  <line x1="150" y1="28" x2="164" y2="28" stroke="#9ca3af" stroke-width="1.5"/>
  <line x1="170" y1="28" x2="184" y2="28" stroke="#9ca3af" stroke-width="1.5"/>
  <rect x="190" y="24" width="18" height="8" rx="4" fill="#5200ff"/>
  <!-- Hero -->
  <rect x="44" y="38" width="172" height="84" fill="#e9e4db"/>
  <text x="130" y="76" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="13" fill="#78716c">ART FOR EVERYONE</text>
  <rect x="115" y="84" width="30" height="9" rx="4.5" fill="#ff006a"/>
  <!-- Two Feature Blocks -->
  <rect x="44" y="122" width="86" height="82" fill="#5200ff"/>
  <text x="87" y="162" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="6" fill="#ffffff">COMMUNITY CHOICE</text>
  <line x1="62" y1="169" x2="112" y2="169" stroke="#ffffff" stroke-width="1" opacity="0.7"/>
  <line x1="68" y1="174" x2="106" y2="174" stroke="#ffffff" stroke-width="1" opacity="0.7"/>
  <rect x="130" y="122" width="86" height="82" fill="#ff006a"/>
  <text x="173" y="162" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="6" fill="#ffffff">FEATURED ARTISTS</text>
  <line x1="148" y1="169" x2="198" y2="169" stroke="#ffffff" stroke-width="1" opacity="0.7"/>
  <line x1="154" y1="174" x2="192" y2="174" stroke="#ffffff" stroke-width="1" opacity="0.7"/>
  <!-- Figma Expand & Zoom Controls -->
  <rect x="228" y="14" width="20" height="20" rx="3" fill="#ffffff"/>
  <path d="M234,20 L242,20 L242,28 M242,20 L234,28" stroke="#374151" stroke-width="1.5" fill="none"/>
  <rect x="228" y="198" width="20" height="36" rx="3" fill="#ffffff"/>
  <text x="238" y="212" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" fill="#374151">+</text>
  <line x1="232" y1="216" x2="244" y2="216" stroke="#e5e7eb" stroke-width="1"/>
  <text x="238" y="229" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" fill="#374151">−</text>
</svg>
`)

const BRUNSWICK_B_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150">
  <rect width="240" height="150" fill="#ecebe6"/>
  <g transform="translate(96,42)" fill="none" stroke="#111827" stroke-width="5">
    <path d="M6,4 L26,4 C38,4 42,16 32,26 C44,34 40,56 26,56 L6,56 Z"/>
    <path d="M16,16 L24,16 C28,16 28,24 24,24 L16,24 Z"/>
    <path d="M16,34 L26,34 C32,34 32,46 26,46 L16,46 Z"/>
  </g>
</svg>
`)

const CHEVRON_STRIPES_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 260">
  <rect width="220" height="260" fill="#1c1917"/>
  <g fill="#facc15">
    <polygon points="0,35 120,35 70,130 120,225 0,225 45,130"/>
    <polygon points="90,0 165,0 115,130 165,260 90,260 140,130"/>
    <polygon points="180,0 220,0 220,260 180,260 210,130"/>
  </g>
</svg>
`)

const YELLOW_A_POSTER_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 200">
  <rect width="220" height="200" fill="#09090b"/>
  <text x="110" y="158" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="160" fill="#facc15">A</text>
</svg>
`)

const GAMEBOY_YELLOW_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 380">
  <rect width="240" height="380" fill="#facc15"/>
  <rect x="46" y="42" width="148" height="296" rx="18" fill="#eab308" stroke="#ca8a04" stroke-width="3"/>
  <rect x="64" y="64" width="112" height="96" rx="8" fill="#18181b"/>
  <rect x="76" y="76" width="88" height="72" fill="#3f3f46"/>
  <path d="M74,205 L94,205 L94,193 L106,193 L106,205 L126,205 L126,217 L106,217 L106,229 L94,229 L94,217 L74,217 Z" fill="#18181b"/>
  <circle cx="152" cy="216" r="9" fill="#18181b"/>
  <circle cx="172" cy="200" r="9" fill="#18181b"/>
  <rect x="92" y="264" width="22" height="7" rx="3" fill="#18181b"/>
  <rect x="124" y="264" width="22" height="7" rx="3" fill="#18181b"/>
</svg>
`)

function storyboardSketchSvg(frame: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8): string {
  const drawings: Record<number, string> = {
    1: `<path d="M40,65 C80,45 110,55 135,75 C115,95 85,95 45,85 Z" fill="#f3f4f6" stroke="#374151" stroke-width="2"/>
        <path d="M170,35 C140,48 130,68 150,82 C175,92 200,82 215,65" fill="none" stroke="#374151" stroke-width="2"/>
        <ellipse cx="120" cy="92" rx="75" ry="18" fill="none" stroke="#9ca3af" stroke-width="1.5"/>`,
    2: `<rect x="35" y="70" width="170" height="36" rx="4" fill="#f9fafb" stroke="#4b5563" stroke-width="2"/>
        <path d="M60,30 L85,68 L98,64 L88,28 M135,28 L125,65 L145,72 L162,32" fill="none" stroke="#374151" stroke-width="2"/>
        <line x1="45" y1="82" x2="195" y2="82" stroke="#9ca3af" stroke-width="1.5"/>
        <line x1="45" y1="94" x2="195" y2="94" stroke="#9ca3af" stroke-width="1.5"/>`,
    3: `<polygon points="45,88 180,68 205,104 65,108" fill="#f9fafb" stroke="#4b5563" stroke-width="2"/>
        <path d="M55,30 L88,65 L108,58 L90,26 M135,28 L138,76 L160,74 L172,30" fill="none" stroke="#374151" stroke-width="2"/>`,
    4: `<path d="M90,96 L115,38 L128,44 L105,102 Z" fill="#e5e7eb" stroke="#374151" stroke-width="2"/>
        <path d="M88,42 C100,28 128,28 140,48 C148,68 140,92 125,102" fill="none" stroke="#374151" stroke-width="2"/>`,
    5: `<path d="M60,95 L95,48 L120,70 L145,48 L180,95" fill="none" stroke="#374151" stroke-width="2"/>
        <path d="M85,35 L105,64 M155,35 L135,64" fill="none" stroke="#374151" stroke-width="2.5"/>`,
    6: `<polygon points="40,86 115,28 135,98 55,105" fill="#f9fafb" stroke="#374151" stroke-width="2"/>
        <polygon points="122,30 198,42 185,104 128,96" fill="#f9fafb" stroke="#374151" stroke-width="2"/>
        <line x1="65" y1="60" x2="108" y2="48" stroke="#9ca3af" stroke-width="1.5"/>
        <line x1="142" y1="55" x2="180" y2="60" stroke="#9ca3af" stroke-width="1.5"/>`,
    7: `<rect x="85" y="18" width="66" height="92" rx="8" fill="#f9fafb" stroke="#374151" stroke-width="2" transform="rotate(8 118 64)"/>
        <rect x="94" y="28" width="48" height="64" fill="#e5e7eb" transform="rotate(8 118 64)"/>
        <path d="M40,65 L92,58 M148,72 L195,88" stroke="#374151" stroke-width="2"/>`,
    8: `<path d="M35,55 L95,52 C115,50 135,62 125,78 C110,92 75,88 35,84" fill="#f3f4f6" stroke="#374151" stroke-width="2"/>
        <path d="M205,52 L145,50 C125,52 110,68 122,82 C142,92 175,88 205,82" fill="#e5e7eb" stroke="#374151" stroke-width="2"/>`,
  }
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120"><rect width="240" height="120" fill="#ffffff"/>${drawings[frame]}</svg>`)
}

function acmeLogoCardSvg(color: string, underlineA: boolean): string {
  return svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 190">
  <rect width="360" height="190" fill="#ffffff"/>
  <text x="180" y="118" text-anchor="middle" font-family="Georgia, serif" font-weight="${underlineA ? '400' : '700'}" font-size="78" fill="${color}">Acme</text>
  ${underlineA ? `<line x1="68" y1="136" x2="128" y2="136" stroke="${color}" stroke-width="6"/>` : ''}
</svg>
`)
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
</svg>
`)
}

const GREEN_CHECK_THUMBS_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 150">
  <polyline points="18,45 36,64 74,16" fill="none" stroke="#84cc16" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M22,108 L36,108 L44,86 C47,80 54,82 52,92 L48,104 L68,104 C74,104 75,112 71,118 L68,134 C66,139 60,140 54,140 L34,140 L22,134 Z" fill="none" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
</svg>
`)

const AA_TYPOGRAPHY_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150">
  <rect width="240" height="150" fill="#ffffff"/>
  <text x="120" y="118" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="112" fill="#18181b">Aa</text>
</svg>
`)

// =====================================================================
// 1. Design Project Plan
// =====================================================================
export const designProjectPlanTemplate: BoardTemplate = {
  id: 'graphic-design-project-plan',
  title: 'Design Project Plan',
  description: 'Client brief, inspiration, work-in-progress boards & visual references',
  category: 'Graphic Design',
  headerColor: '#78716c',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 30, 35, 250, 445, 'About the project')
    els.push(col1)
    els.push(makeTodo(boardId, 0, 0, 230, 85, 'Next steps', [
      { id: 'dpp-t1', text: 'Talk to printers about color foils', done: false },
    ], { parentId: col1.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 230, 68, 'Creative brief', '#a89a8c', 'pen', { parentId: col1.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 230, 68, 'Tasks', '#9ca3af', 'check', { parentId: col1.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 230, 68, 'Documents from client', '#c99393', 'folder', { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 305, 35, 255, 340, 'Inspiration')
    els.push(col2)
    els.push(makeNote(boardId, 0, 0, 235, 85,
      '<p>Draw inspiration from the classic single lines drawing of early Picasso works</p>',
      { parentId: col2.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 235, 68, 'Moodboard', '#b57b45', 'palette', { parentId: col2.id, order: 1 }))
    els.push(makeFile(boardId, 0, 0, 235, 70, 'Portrait-drawings.pdf', 'application/pdf', 356352, { parentId: col2.id, order: 2 }))

    const col3 = makeColumn(boardId, 585, 35, 250, 240, 'Design')
    els.push(col3)
    els.push(makeBoard(boardId, 0, 0, 230, 68, 'Ideas', '#9ca3af', 'lightbulb', { parentId: col3.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 230, 68, 'Work in progress', '#787158', 'brush', { parentId: col3.id, order: 1 }))

    const michaelNote = makeNote(boardId, 895, 70, 240, 125,
      commentCardHtml('Michael', '11 June 2020', 'The client just sent these through as some styles they like. They\'d want to explore a monochromatic design too.'),
      { backgroundColor: '#f8fafc' })
    els.push(michaelNote)
    els.push(makeLine(boardId, michaelNote.id, col3.id, 'left', 'right', '#334155', { arrowEnd: true }))

    els.push(makeImage(boardId, 340, 395, 350, 310, SKETCHBOOK_FACES_SVG))
    els.push(makeNote(boardId, 185, 485, 235, 75,
      '<p>Black illustration that looks like it\'s taken straight out of an artist\'s sketchbook.</p>',
      { zIndex: 2 }))
    els.push(makeImage(boardId, 710, 395, 350, 290, 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600&q=80', {
      caption: 'Photo styling with dark bottles creates a sense of luxury',
    }))

    return els
  },
}

// =====================================================================
// 2. Logo Project Plan
// =====================================================================
export const logoProjectPlanTemplate: BoardTemplate = {
  id: 'graphic-logo-project-plan',
  title: 'Logo Project Plan',
  description: 'Acme Co. logo brief, inspiration moodboards, color swatches & concepts',
  category: 'Graphic Design',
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
      { id: 'lpp-t1', text: 'Run brainstorm session', done: true },
      { id: 'lpp-t2', text: 'Create 2 moodboards', done: true },
      { id: 'lpp-t3', text: 'Organise contract animator', done: false },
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
      commentCardHtml('Sonia', '25 July 2025', '@Broc, these are the colours we\'re leaning towards. Let us know what you think.'),
      { backgroundColor: '#f8fafc' })
    els.push(soniaNote)

    const dazzle = makeColor(boardId, 595, 465, 115, 130, '#FF4D4D', 'Dazzle Rose', 1)
    const picton = makeColor(boardId, 680, 505, 115, 130, '#3B9EFF', 'Picton Blue', 2)
    els.push(dazzle, picton)
    els.push(makeImage(boardId, 535, 565, 100, 95, OUTLINE_A_SVG, { backgroundRemoved: true, zIndex: 3 }))
    els.push(makeLine(boardId, soniaNote.id, picton.id, 'bottom', 'right', '#334155', { arrowEnd: true }))

    return els
  },
}

// =====================================================================
// 3. Website Project Plan
// =====================================================================
export const websiteProjectPlanTemplate: BoardTemplate = {
  id: 'graphic-website-project-plan',
  title: 'Website Project Plan',
  description: 'ArtHub UX research, sitemap, accessibility standards & Figma concepts',
  category: 'Graphic Design',
  headerColor: '#5200ff',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 30, 35, 235, 425, 'About the project')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 215, 175, ARTHUB_LOGO_SVG, { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 215, 75,
      '<p><strong>ArtHub</strong>—Original artworks from upcoming artists for any price, style and space.</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 215, 65, 'Brief', '#a855f7', 'pen', { parentId: col1.id, order: 2 }))

    els.push(makeTodo(boardId, 30, 480, 235, 150, 'To do', [
      { id: 'wpp-t1', text: 'Complete brief with client', done: true },
      { id: 'wpp-t2', text: 'Present Moodboard', done: false, dueDate: '2022-03-03', tag: { label: '@Marc', color: '#3b82f6' } },
      { id: 'wpp-t3', text: 'Create website content plan', done: false },
    ]))

    const col2 = makeColumn(boardId, 290, 35, 235, 460, 'Research')
    els.push(col2)
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Personas', '#6d28d9', 'user', { parentId: col2.id, order: 0 }))
    els.push(makeFile(boardId, 0, 0, 215, 68, 'Customer Insights.pdf', 'application/pdf', 192512, { parentId: col2.id, order: 1 }))
    els.push(makeFile(boardId, 0, 0, 215, 180, 'User interviews.mp4', 'video/mp4', 17720934, { parentId: col2.id, order: 2 }))

    const col3 = makeColumn(boardId, 550, 35, 235, 385, 'Design')
    els.push(col3)
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Moodboard', '#64748b', 'palette', { parentId: col3.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Sitemap', '#ec4899', 'layout', { parentId: col3.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'UI sketches', '#3b82f6', 'pen', { parentId: col3.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 215, 85,
      '<p>We need to make sure all pages are accessible via screen readers and contrast ratios pass AAA standards.</p>',
      { parentId: col3.id, order: 3 }))

    const figmaLink = makeLink(boardId, 815, 35, 250, 355,
      'https://www.figma.com/file/hDnuiO1E8mShWmvV',
      'ArtHub Page Designs',
      'ArtHub Page Designs · Page 1 · Edited 3 years ago',
      ARTHUB_FIGMA_PREVIEW_SVG)
    const soniaNote = makeNote(boardId, 665, 470, 235, 120,
      commentCardHtml('Sonia', '24 July 2025', 'Here\'s a link to the website concepts we presented today. Let us know what you think!'),
      { backgroundColor: '#f8fafc' })
    els.push(figmaLink, soniaNote)
    els.push(makeLine(boardId, soniaNote.id, figmaLink.id, 'top', 'bottom', '#334155', { path: 'curved', arrowEnd: true }))

    return els
  },
}

// =====================================================================
// 4. Design Brief
// =====================================================================
export const designBriefTemplate: BoardTemplate = {
  id: 'graphic-design-brief',
  title: 'Design Brief',
  description: 'Client background, brand personality, target audience, goals & packaging references',
  category: 'Graphic Design',
  headerColor: '#2a4257',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 25, 35, 200, 625, 'About the client')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 180, 220, 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=500&q=80', { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 180, 175,
      '<h4>Brunswick Coffee Co.</h4><ul><li>Established 1982</li><li>Family owned award-winning independent coffeeshop</li><li>Uses specially sourced organic coffee beans</li><li>Small-batch private blend launch</li></ul>',
      { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 180, 110,
      '<h4>Key people</h4><p>Sarah Wilde, Director<br/>+61 412 7284 394<br/><span style="color:#ea580c;">sarah@brunswickcoffee.co</span></p>',
      { parentId: col1.id, order: 2 }))

    const col2 = makeColumn(boardId, 240, 35, 195, 285, 'The brand')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 175, 110, BRUNSWICK_B_SVG, { parentId: col2.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 175, 105,
      '<h4>Brand personality</h4><ul><li>Friendly</li><li>Casual</li><li>Authentic</li></ul>',
      { parentId: col2.id, order: 1 }))

    els.push(makeColor(boardId, 240, 335, 92, 110, '#F0EFE8', 'Cararra'))
    els.push(makeColor(boardId, 342, 335, 92, 110, '#2A4257', 'Rhino'))
    els.push(makeFile(boardId, 240, 460, 195, 65, 'Oswald-font.zip', 'application/zip', 202))
    els.push(makeNote(boardId, 240, 540, 195, 45,
      '<strong>Due date: Thursday 25th August.</strong>',
      { backgroundColor: '#fda4af', compact: true }))

    const col3 = makeColumn(boardId, 450, 35, 200, 395, 'Target Audience')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 180, 155,
      '<h4>Terri H.</h4><p>28 years old<br/>Freelance Designer<br/>Has bought her coffee at BCC every morning for years.</p><p><em>"BCC is my little morning ritual. I\'ve been a regular for years and I won\'t buy my coffee anywhere else. On weekends I brew up at home, but store-bought is never the same."</em></p>',
      { parentId: col3.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 180, 150,
      '<h4>Peter T.</h4><p>41 years old<br/>Dentist<br/>Buys coffee here 2-3 times a week.</p><p><em>"I don\'t have time every morning, but I love their coffee. I\'d love to keep some in the cupboard for busier days."</em></p>',
      { parentId: col3.id, order: 1 }))

    const col4 = makeColumn(boardId, 665, 35, 200, 235, 'Goals')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 180, 165,
      '<h4>Objective</h4><p>Brunswick Coffee Co. (BCC) is launching its long-awaited private blend for sale in its 5 coffeeshop locations, as well as 3 independent restaurants in the Melbourne area.</p><p>The goal of this project is to develop three packaging concepts for the private blend that will draw the eye and work cohesively with the BCC branding.</p>',
      { parentId: col4.id, order: 0 }))

    const col5 = makeColumn(boardId, 665, 285, 200, 315, 'Creative direction')
    els.push(col5)
    els.push(makeNote(boardId, 0, 0, 180, 85,
      '<h4>Product concept</h4><p>Life\'s too short for bad coffee. Enjoy the BCC private blend at home and at the office.</p>',
      { parentId: col5.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 180, 105,
      '<h4>Things to include</h4><ul><li>Coffee\'s origin and producer</li><li>How the coffee was processed</li><li>Information about the roaster (name, roast date, tasting notes)</li></ul>',
      { parentId: col5.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 180, 48,
      '<strong>Packaging must be fully compostable</strong>',
      { backgroundColor: '#bfdbfe', compact: true, parentId: col5.id, order: 2 }))

    const col6 = makeColumn(boardId, 880, 35, 200, 680, 'References')
    els.push(col6)
    els.push(makeImage(boardId, 0, 0, 180, 195, 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=500&q=80', {
      caption: 'I really like the minimal branding here',
      parentId: col6.id,
      order: 0,
    }))
    els.push(makeImage(boardId, 0, 0, 180, 180, 'https://images.unsplash.com/photo-1611854779393-1b2da9d400fe?w=500&q=80', {
      parentId: col6.id,
      order: 1,
    }))
    els.push(makeImage(boardId, 0, 0, 180, 205, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&q=80', {
      parentId: col6.id,
      order: 2,
    }))

    els.push(makeImage(boardId, 1100, 105, 210, 250, 'https://images.unsplash.com/photo-1587734195503-904fca47e0e9?w=500&q=80', {
      caption: 'Love the bold hand made type',
    }))

    return els
  },
}

// =====================================================================
// 5. Moodboard
// =====================================================================
export const graphicMoodboardTemplate: BoardTemplate = {
  id: 'graphic-moodboard',
  title: 'Moodboard',
  description: 'High-contrast yellow & black visual direction, typography & industrial textures',
  category: 'Graphic Design',
  headerColor: '#facc15',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 110, 45, 235, 165, 'https://images.unsplash.com/photo-1511556532299-8f662fc26c06?w=500&q=80'))
    els.push(makeImage(boardId, 360, 20, 240, 165, 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500&q=80'))
    els.push(makeImage(boardId, 35, 225, 235, 320, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500&q=80'))
    els.push(makeNote(boardId, 75, 560, 195, 55, 'Technology meets gritty', {
      backgroundColor: '#facc15', fontSize: 'small', textAlign: 'center', compact: true,
    }))

    els.push(makeImage(boardId, 285, 200, 315, 215, 'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?w=600&q=80'))
    els.push(makeImage(boardId, 285, 430, 235, 255, 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=500&q=80'))
    els.push(makeColor(boardId, 530, 430, 72, 130, '#FFD100', 'Butternut'))

    els.push(makeNote(boardId, 615, 95, 195, 52, 'Textural and gritty typography', {
      backgroundColor: '#18181b', textColor: '#ffffff', fontSize: 'small', textAlign: 'center', compact: true,
    }))
    els.push(makeImage(boardId, 615, 160, 195, 285, CHEVRON_STRIPES_SVG))
    els.push(makeImage(boardId, 615, 460, 195, 190, YELLOW_A_POSTER_SVG))
    els.push(makeImage(boardId, 825, 110, 235, 430, GAMEBOY_YELLOW_SVG))

    return els
  },
}

// =====================================================================
// 6. Storyboard
// =====================================================================
export const graphicStoryboardTemplate: BoardTemplate = {
  id: 'graphic-storyboard',
  title: 'Storyboard',
  description: '8-frame sequential pencil storyboard with camera notes & scene cut',
  category: 'Graphic Design',
  headerColor: '#1f2937',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeNote(boardId, 30, 20, 915, 50,
      '<strong style="font-size:15px;">Scene 22: Robert nervously awaits the text</strong>',
      { backgroundColor: '#1f2937', textColor: '#ffffff', compact: true }))

    const frames: Array<{ num: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; caption: string }> = [
      { num: 1, caption: 'Camera tracks across backyard to reveal washing hands in the basin. Sound of water splashes in the background' },
      { num: 2, caption: 'The camera stops on Robert\'s fingers as he\'s quickly typing on the keyboard' },
      { num: 3, caption: 'His hands shift over to a pile of papers. He sorts through them frantically' },
      { num: 4, caption: 'Finds a pen to make some notes. Clicks the pen but it won\'t work properly *sigh' },
      { num: 5, caption: 'He begins to nervously adjust his collar waiting for Sonia\'s call' },
      { num: 6, caption: 'Looks down at the documents again and realizes how many pages there are' },
      { num: 7, caption: 'Sends a text to Sonia asking where she is and what\'s taking so long to reply' },
      { num: 8, caption: 'Camera cuts to Sonia shaking hands with Bob as she closes the deal' },
    ]

    const colIds: string[] = []
    frames.forEach((f, idx) => {
      const row = idx < 4 ? 0 : 1
      const colIdx = idx % 4
      const x = 30 + colIdx * 235
      const y = 90 + row * 280
      const col = makeColumn(boardId, x, y, 215, 255, String(f.num))
      els.push(col)
      colIds.push(col.id)
      els.push(makeImage(boardId, 0, 0, 195, 105, storyboardSketchSvg(f.num), { parentId: col.id, order: 0 }))
      els.push(makeNote(boardId, 0, 0, 195, 85, `<p>${f.caption}</p>`, { parentId: col.id, order: 1 }))
    })

    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7]]) {
      els.push(makeLine(boardId, colIds[a], colIds[b], 'top', 'top', '#4b5563', { path: 'curved', arrowEnd: true }))
    }

    const nextScene = makeNote(boardId, 995, 470, 185, 75,
      '<div style="border-top:3px solid #1f2937;padding-top:6px;"><strong>Cut to scene 23:</strong><br/>Sonia\'s meeting with Bob</div>')
    els.push(nextScene)
    els.push(makeLine(boardId, colIds[7], nextScene.id, 'right', 'left', '#1f2937', { arrowEnd: true }))

    return els
  },
}

// =====================================================================
// 7. Design Presentation
// =====================================================================
export const designPresentationTemplate: BoardTemplate = {
  id: 'graphic-design-presentation',
  title: 'Design Presentation',
  description: 'Side-by-side logo concept presentation with mockups, feedback & sign-off',
  category: 'Graphic Design',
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
      commentCardHtml('Sonia', '24 July 2025', 'Our preference is concept 2. We love the understated typeface and Scandinavian blue 💙'),
      { backgroundColor: '#f8fafc' })
    els.push(soniaNote)
    els.push(makeLine(boardId, soniaNote.id, c2Mockup.id, 'bottom', 'right', '#334155', { path: 'curved', arrowEnd: true }))

    return els
  },
}

// =====================================================================
// 8. Design Agency Hub
// =====================================================================
export const designAgencyHubTemplate: BoardTemplate = {
  id: 'graphic-design-agency-hub',
  title: 'Design Agency Hub',
  description: 'Agency mission, brand assets, client accounts, operations & departments',
  category: 'Graphic Design',
  headerColor: '#18181b',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 25, 30, 200, 560, 'The agency')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 180, 115, AA_TYPOGRAPHY_SVG, { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 180, 115,
      '<p><em>"We make brands matter. We believe ideas with impact will not only increase our clients\' bottom line, they can also change the world."</em></p><p><strong>Our Mission Statement</strong></p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeImage(boardId, 0, 0, 180, 130, 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=500&q=80', { parentId: col1.id, order: 2 }))
    els.push(makeFile(boardId, 0, 0, 180, 65, 'Values and manifesto.pdf', 'application/pdf', 4096, { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 240, 30, 200, 445, 'Brand')
    els.push(col2)
    els.push(makeBoard(boardId, 0, 0, 180, 62, 'Brand', '#d6bfb0', 'sparkles', { parentId: col2.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 180, 62, 'Fonts', '#475569', 'book', { parentId: col2.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 180, 62, 'Illustrations', '#658354', 'brush', { parentId: col2.id, order: 2 }))
    els.push(makeLink(boardId, 0, 0, 180, 145, 'https://vimeo.com/71977557', 'Agency Showreel', 'Vimeo Showreel', 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=500&q=80', { parentId: col2.id, order: 3 }))

    const col3 = makeColumn(boardId, 455, 30, 200, 490, 'Client accounts')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 180, 38, '<strong>Key accounts</strong>', { compact: true, parentId: col3.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'Haus', '#18181b', 'layout', { parentId: col3.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'Craft', '#18181b', 'star', { parentId: col3.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'Hype', '#18181b', 'sparkles', { parentId: col3.id, order: 3 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'Daily Grind', '#18181b', 'coffee', { parentId: col3.id, order: 4 }))
    els.push(makeNote(boardId, 0, 0, 180, 42, '<strong>Small clients and one-off projects</strong>', { compact: true, parentId: col3.id, order: 5 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'Client roster', '#d6c7b2', 'list', { parentId: col3.id, order: 6 }))

    const col4 = makeColumn(boardId, 670, 30, 200, 275, 'Operations & guides')
    els.push(col4)
    els.push(makeBoard(boardId, 0, 0, 180, 62, 'Operations & finance', '#65a30d', 'settings', { parentId: col4.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 180, 62, 'Pitches', '#8c7258', 'rocket', { parentId: col4.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 180, 62, 'Meetings & presentations', '#d6d3c9', 'calendar', { parentId: col4.id, order: 2 }))

    const col5 = makeColumn(boardId, 885, 30, 200, 455, 'Departments')
    els.push(col5)
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'Management team', '#475569', 'user', { parentId: col5.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'Creative team', '#7c3aed', 'user', { parentId: col5.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'Strategy team', '#0f172a', 'user', { parentId: col5.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'Production team', '#0284c7', 'user', { parentId: col5.id, order: 3 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'New business', '#eab308', 'user', { parentId: col5.id, order: 4 }))
    els.push(makeBoard(boardId, 0, 0, 180, 58, 'HR and talent', '#64748b', 'user', { parentId: col5.id, order: 5 }))

    els.push(makeTodo(boardId, 610, 525, 220, 115, 'New office project', [
      { id: 'dah-t1', text: 'Create new board for new office space', done: false },
      { id: 'dah-t2', text: 'Assign a team lead from creative', done: false },
      { id: 'dah-t3', text: 'Brief architects on new floor plan', done: false },
    ], { zIndex: 2 }))
    els.push(makeImage(boardId, 770, 580, 220, 145, 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=500&q=80'))

    return els
  },
}

export const ALL_GRAPHIC_DESIGN_TEMPLATES: BoardTemplate[] = [
  designProjectPlanTemplate,
  logoProjectPlanTemplate,
  websiteProjectPlanTemplate,
  designBriefTemplate,
  graphicMoodboardTemplate,
  graphicStoryboardTemplate,
  designPresentationTemplate,
  designAgencyHubTemplate,
]
