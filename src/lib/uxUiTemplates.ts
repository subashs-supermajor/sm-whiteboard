import type {
  BoardElement,
  CanvasElement,
  ColumnElement,
  ConnectorAnchor,
  DocumentElement,
  DrawElement,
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
import { websiteProjectPlanTemplate } from './graphicDesignTemplates'
import { customerPersonaTemplate } from './managementStrategyTemplates'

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

function makeDocument(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  html: string,
  opts?: { parentId?: string | null; order?: number }
): DocumentElement {
  const now = Date.now()
  return {
    id: gid('doc'),
    boardId,
    type: 'document',
    parentId: opts?.parentId ?? null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    createdAt: now,
    updatedAt: now,
    content: { title, html, appearance: 'card' },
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
  opts?: {
    stroke?: string
    path?: 'straight' | 'curved'
    dash?: 'solid' | 'dashed'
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
      ...(opts?.label ? { label: opts.label, labelFilled: opts.labelFilled ?? false } : {}),
      style: {
        stroke: opts?.stroke ?? '#334155',
        strokeWidth: 1.8,
        dash: opts?.dash ?? 'solid',
        path: opts?.path ?? 'straight',
        arrowEnd: opts?.arrowEnd ?? true,
      },
    },
  }
}

function makeDrawDivider(
  boardId: string,
  x: number,
  y: number,
  length: number,
  orientation: 'vertical' | 'horizontal',
  strokeColor = '#cbd5e1'
): DrawElement {
  const now = Date.now()
  const isVert = orientation === 'vertical'
  return {
    id: gid('draw'),
    boardId,
    type: 'draw',
    parentId: null,
    x,
    y,
    width: isVert ? 4 : length,
    height: isVert ? length : 4,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: {
      points: isVert
        ? [
            { x: 2, y: 0 },
            { x: 2, y: length },
          ]
        : [
            { x: 0, y: 2 },
            { x: length, y: 2 },
          ],
      strokeColor,
      strokeWidth: 1.5,
    },
  }
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

const ARTHUB_ORANGE_HERO = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 140">
  <rect width="220" height="140" fill="#d97706"/>
  <rect x="0" y="0" width="90" height="140" fill="#f59e0b"/>
  <rect x="90" y="0" width="50" height="140" fill="#b45309"/>
  <circle cx="44" cy="70" r="18" fill="#ffffff"/>
  <polygon points="44,58 55,80 33,80" fill="#0f766e"/>
  <text x="72" y="78" font-family="Arial, sans-serif" font-weight="800" font-size="24" fill="#ffffff">ArtHub</text>
</svg>
`)

const ARTHUB_DARK_HERO = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 140">
  <rect width="220" height="140" fill="#1c1917"/>
  <circle cx="110" cy="60" r="36" fill="#44403c"/>
  <circle cx="48" cy="72" r="18" fill="#ffffff"/>
  <polygon points="48,60 59,82 37,82" fill="#dc2626"/>
  <text x="76" y="80" font-family="Arial, sans-serif" font-weight="800" font-size="24" fill="#ffffff">ArtHub</text>
</svg>
`)

const ARTHUB_SANDY_LOGO = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 95">
  <rect width="220" height="95" fill="#f3efe4"/>
  <circle cx="52" cy="48" r="18" fill="#ff006e"/>
  <polygon points="52,35 64,58 40,58" fill="#6d00ff"/>
  <text x="78" y="55" font-family="Arial, sans-serif" font-weight="800" font-size="22" fill="#2d3138">ArtHub</text>
</svg>
`)

const ARTHUB_PAINT_LOGO = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 95">
  <defs>
    <linearGradient id="p" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f43f5e"/>
      <stop offset="50%" stop-color="#a855f7"/>
      <stop offset="100%" stop-color="#38bdf8"/>
    </linearGradient>
  </defs>
  <rect width="220" height="95" fill="url(#p)"/>
  <circle cx="52" cy="48" r="16" fill="#ffffff"/>
  <polygon points="52,36 62,56 42,56" fill="#38bdf8"/>
  <text x="76" y="55" font-family="Arial, sans-serif" font-weight="800" font-size="22" fill="#ffffff">ArtHub</text>
</svg>
`)

const SWATCH_CARD = (color: string, label: string) =>
  svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120">
  <rect width="90" height="120" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>
  <rect x="6" y="6" width="78" height="78" fill="${color}"/>
  <text x="10" y="104" font-family="Arial, sans-serif" font-size="10" fill="#475569">${label}</text>
</svg>
`)

const TYPOGRAPHY_AG_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 180">
  <rect width="200" height="180" fill="#f1f5f9"/>
  <text x="100" y="106" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="48" fill="#334155">Ag</text>
</svg>
`)

const WIREFRAME_HOMEPAGE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 380">
  <rect width="210" height="380" fill="#ffffff" stroke="#334155" stroke-width="2"/>
  <rect x="2" y="2" width="206" height="95" fill="#5eead4"/>
  <text x="105" y="45" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="11" fill="#0f172a">Hero Banner</text>
  <rect x="82" y="64" width="46" height="14" rx="2" fill="none" stroke="#334155" stroke-width="1.2"/>
  <rect x="14" y="114" width="54" height="42" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>
  <line x1="14" y1="114" x2="68" y2="156" stroke="#94a3b8" stroke-width="1"/>
  <line x1="68" y1="114" x2="14" y2="156" stroke="#94a3b8" stroke-width="1"/>
  <rect x="78" y="114" width="54" height="42" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>
  <line x1="78" y1="114" x2="132" y2="156" stroke="#94a3b8" stroke-width="1"/>
  <line x1="132" y1="114" x2="78" y2="156" stroke="#94a3b8" stroke-width="1"/>
  <rect x="142" y="114" width="54" height="42" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>
  <line x1="142" y1="114" x2="196" y2="156" stroke="#94a3b8" stroke-width="1"/>
  <line x1="196" y1="114" x2="142" y2="156" stroke="#94a3b8" stroke-width="1"/>
  <rect x="14" y="176" width="84" height="58" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>
  <line x1="14" y1="176" x2="98" y2="234" stroke="#94a3b8" stroke-width="1"/>
  <line x1="98" y1="176" x2="14" y2="234" stroke="#94a3b8" stroke-width="1"/>
  <rect x="112" y="176" width="84" height="58" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>
  <line x1="112" y1="176" x2="196" y2="234" stroke="#94a3b8" stroke-width="1"/>
  <line x1="196" y1="176" x2="112" y2="234" stroke="#94a3b8" stroke-width="1"/>
  <line x1="14" y1="265" x2="196" y2="265" stroke="#334155" stroke-width="1"/>
  <rect x="14" y="280" width="56" height="80" fill="#f8fafc" stroke="#cbd5e1"/>
  <rect x="77" y="280" width="56" height="80" fill="#f8fafc" stroke="#cbd5e1"/>
  <rect x="140" y="280" width="56" height="80" fill="#f8fafc" stroke="#cbd5e1"/>
</svg>
`)

const WIREFRAME_PRODUCT_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 380">
  <rect width="210" height="380" fill="#ffffff" stroke="#334155" stroke-width="2"/>
  <rect x="2" y="2" width="206" height="65" fill="#ec4899"/>
  <circle cx="172" cy="38" r="18" fill="#ffffff" stroke="#334155" stroke-width="1.2"/>
  <rect x="14" y="84" width="86" height="54" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>
  <line x1="14" y1="84" x2="100" y2="138" stroke="#94a3b8" stroke-width="1"/>
  <line x1="100" y1="84" x2="14" y2="138" stroke="#94a3b8" stroke-width="1"/>
  <rect x="110" y="84" width="86" height="54" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>
  <line x1="110" y1="84" x2="196" y2="138" stroke="#94a3b8" stroke-width="1"/>
  <line x1="196" y1="84" x2="110" y2="138" stroke="#94a3b8" stroke-width="1"/>
  <rect x="14" y="160" width="90" height="65" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>
  <line x1="14" y1="160" x2="104" y2="225" stroke="#94a3b8" stroke-width="1"/>
  <line x1="104" y1="160" x2="14" y2="225" stroke="#94a3b8" stroke-width="1"/>
  <rect x="120" y="165" width="76" height="10" fill="#cbd5e1"/>
  <rect x="120" y="182" width="60" height="10" fill="#cbd5e1"/>
  <rect x="120" y="204" width="44" height="16" rx="2" fill="#e2e8f0" stroke="#475569"/>
</svg>
`)

const STORYBOARD_WIREFRAME = (variant: number) =>
  svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 300">
  <rect x="4" y="4" width="172" height="292" rx="4" fill="#ffffff" stroke="#334155" stroke-width="3"/>
  <line x1="4" y1="34" x2="176" y2="34" stroke="#334155" stroke-width="2.5"/>
  <text x="16" y="24" font-family="Arial, sans-serif" font-weight="700" font-size="16" fill="#334155">&lt;</text>
  <text x="156" y="24" font-family="Arial, sans-serif" font-weight="700" font-size="16" fill="#334155">+</text>
  ${
    variant === 1 || variant === 4
      ? `
    <line x1="4" y1="34" x2="176" y2="165" stroke="#334155" stroke-width="2"/>
    <line x1="176" y1="34" x2="4" y2="165" stroke="#334155" stroke-width="2"/>
    <line x1="4" y1="165" x2="176" y2="165" stroke="#334155" stroke-width="2.5"/>
    <line x1="4" y1="215" x2="176" y2="215" stroke="#334155" stroke-width="2.5"/>
    <line x1="4" y1="215" x2="176" y2="296" stroke="#334155" stroke-width="2"/>
    <line x1="176" y1="215" x2="4" y2="296" stroke="#334155" stroke-width="2"/>
    ${variant === 4 ? '<circle cx="136" cy="190" r="8" fill="none" stroke="#334155" stroke-width="2"/><circle cx="152" cy="190" r="8" fill="none" stroke="#334155" stroke-width="2"/>' : ''}
  `
      : `
    <rect x="42" y="54" width="96" height="58" fill="#ffffff" stroke="#334155" stroke-width="2.5"/>
    <line x1="42" y1="54" x2="138" y2="112" stroke="#334155" stroke-width="2"/>
    <line x1="138" y1="54" x2="42" y2="112" stroke="#334155" stroke-width="2"/>
    <line x1="4" y1="140" x2="176" y2="140" stroke="#334155" stroke-width="2.5"/>
    <circle cx="26" cy="166" r="10" fill="none" stroke="#334155" stroke-width="2.5"/>
    <line x1="46" y1="166" x2="155" y2="166" stroke="#334155" stroke-width="2.5"/>
    ${
      variant === 3
        ? '<circle cx="26" cy="200" r="10" fill="none" stroke="#334155" stroke-width="2.5"/><line x1="46" y1="200" x2="155" y2="200" stroke="#334155" stroke-width="2.5"/><circle cx="26" cy="234" r="10" fill="none" stroke="#334155" stroke-width="2.5"/><line x1="46" y1="234" x2="155" y2="234" stroke="#334155" stroke-width="2.5"/>'
        : '<rect x="16" y="196" width="148" height="44" fill="#ffffff" stroke="#334155" stroke-width="2"/>'
    }
  `
  }
</svg>
`)

const ARTFIX_COMPETITOR_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220">
  <rect width="180" height="220" fill="#4f6ef7"/>
  <rect x="180" y="0" width="180" height="220" fill="#1e293b"/>
  <text x="180" y="110" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="44" fill="#ffffff">ArtFix</text>
  <text x="180" y="138" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#e2e8f0">Affordable original artworks</text>
  <rect x="12" y="176" width="336" height="44" rx="4" fill="#ffffff"/>
</svg>
`)

const ARTSIMPLE_COMPETITOR_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220">
  <rect width="360" height="220" fill="#ffffff"/>
  <circle cx="60" cy="40" r="55" fill="#ef4444"/>
  <circle cx="310" cy="70" r="55" fill="#ef4444"/>
  <circle cx="150" cy="195" r="55" fill="#ef4444"/>
  <rect x="36" y="34" width="288" height="148" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
  <text x="54" y="88" font-family="Arial, sans-serif" font-weight="800" font-size="22" fill="#0f172a">work</text>
  <text x="54" y="110" font-family="Arial, sans-serif" font-weight="800" font-size="22" fill="#0f172a">made</text>
  <text x="54" y="132" font-family="Arial, sans-serif" font-weight="800" font-size="22" fill="#0f172a">simple</text>
  <rect x="172" y="42" width="144" height="132" fill="#334155"/>
  <circle cx="244" cy="96" r="28" fill="#94a3b8"/>
</svg>
`)

const MOODBOARD_BUTTONS_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 140">
  <rect width="210" height="140" fill="#eff6ff" stroke="#bfdbfe"/>
  <rect x="12" y="12" width="104" height="24" rx="3" fill="#64748b"/><text x="20" y="28" font-family="Arial" font-size="9" fill="#fff">Settings</text>
  <rect x="124" y="12" width="32" height="24" rx="3" fill="#64748b"/>
  <rect x="164" y="12" width="32" height="24" rx="3" fill="#94a3b8"/>
  <rect x="12" y="44" width="104" height="24" rx="3" fill="#0ea5e9"/><text x="20" y="60" font-family="Arial" font-size="9" fill="#fff">Sign up today</text>
  <rect x="124" y="44" width="72" height="24" rx="3" fill="#0284c7"/><text x="134" y="60" font-family="Arial" font-size="9" fill="#fff">Menu</text>
  <rect x="12" y="76" width="104" height="24" rx="3" fill="#10b981"/><text x="20" y="92" font-family="Arial" font-size="9" fill="#fff">Confirm</text>
  <rect x="124" y="76" width="72" height="24" rx="3" fill="#14b8a6"/><text x="134" y="92" font-family="Arial" font-size="9" fill="#fff">Share</text>
  <rect x="12" y="108" width="104" height="24" rx="3" fill="#f43f5e"/><text x="20" y="124" font-family="Arial" font-size="9" fill="#fff">Cancel</text>
  <rect x="124" y="108" width="72" height="24" rx="3" fill="#e11d48"/><text x="134" y="124" font-family="Arial" font-size="9" fill="#fff">Junk</text>
</svg>
`)

const MOODBOARD_PLAYER_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 340">
  <rect width="280" height="340" fill="#0267ff"/>
  <rect x="60" y="18" width="160" height="304" rx="18" fill="#ffffff"/>
  <text x="140" y="42" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="11" fill="#1e293b">Now Playing</text>
  <rect x="92" y="62" width="96" height="96" rx="4" fill="#d9c6a5"/>
  <circle cx="140" cy="158" r="12" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="140" y="190" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="11" fill="#0f172a">Freak In Me</text>
  <text x="140" y="204" text-anchor="middle" font-family="Arial" font-size="8" fill="#64748b">Mild High Club</text>
  <line x1="84" y1="226" x2="196" y2="226" stroke="#fda4af" stroke-width="3"/>
  <circle cx="140" cy="254" r="12" fill="#ffe4e6"/>
  <text x="140" y="302" text-anchor="middle" font-family="Arial" font-size="9" fill="#334155">Lyrics</text>
</svg>
`)

const MOODBOARD_SWATCHES_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 140">
  <rect width="330" height="140" fill="#ffffff"/>
  <rect x="4" y="4" width="104" height="106" fill="#0077ff"/><text x="10" y="128" font-family="Arial" font-size="8" fill="#475569">Azure Radiance</text>
  <rect x="113" y="4" width="104" height="106" fill="#ff3b47"/><text x="119" y="128" font-family="Arial" font-size="8" fill="#475569">Coral Red</text>
  <rect x="222" y="4" width="104" height="106" fill="#68cfc2"/><text x="228" y="128" font-family="Arial" font-size="8" fill="#475569">Downy</text>
</svg>
`)

const MOODBOARD_COLOR_TYPE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 200">
  <rect width="260" height="200" fill="#ef4436"/>
  <circle cx="170" cy="85" r="56" fill="#e5e7c9"/>
  <text x="170" y="102" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="54" fill="#d4d7b0">03</text>
  <text x="20" y="160" font-family="Arial, sans-serif" font-weight="800" font-size="22" fill="#ffffff">color &amp; type</text>
</svg>
`)

const USER_JOURNEY_SCREEN_SVG = (label: string) =>
  svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 150">
  <rect width="180" height="150" fill="#ffffff" stroke="#e2e8f0"/>
  <rect x="0" y="0" width="180" height="18" fill="#f8fafc"/>
  <circle cx="14" cy="9" r="5" fill="#65a30d"/>
  <rect x="10" y="26" width="160" height="114" fill="#f1f5f9"/>
  <rect x="30" y="44" width="120" height="72" rx="4" fill="#65a30d" opacity="0.85"/>
  <text x="90" y="84" text-anchor="middle" font-family="Arial" font-size="10" font-weight="700" fill="#ffffff">${label}</text>
</svg>
`)

// =====================================================================
// 1. Website Plan (reuses ArtHub Website Plan)
// =====================================================================
export const uxWebsitePlanTemplate: BoardTemplate = {
  ...websiteProjectPlanTemplate,
  id: 'ux-website-plan',
  title: 'Website Plan',
  category: 'UX/UI/Product Design',
}

// =====================================================================
// 2. Website Design Brief
// =====================================================================
export const websiteDesignBriefTemplate: BoardTemplate = {
  id: 'ux-website-design-brief',
  title: 'Website Design Brief',
  description: 'Client overview, goals & deliverables, target audience, brand assets & competitors',
  category: 'UX/UI/Product Design',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 15, 15, 185, 580, 'Client')
    const col2 = makeColumn(boardId, 215, 15, 185, 420, 'Goals & Deliverables')
    const col3 = makeColumn(boardId, 415, 15, 185, 580, 'Target Audience')
    const col4 = makeColumn(boardId, 615, 15, 185, 470, 'Brand')
    const col5 = makeColumn(boardId, 815, 15, 200, 390, 'Competitors')
    els.push(col1, col2, col3, col4, col5)

    // Column 1: Client
    els.push(
      makeImage(boardId, 0, 0, 165, 130, ARTHUB_ORANGE_HERO, {
        parentId: col1.id,
        order: 0,
        caption:
          'ArtHub was founded by Trey Simms. They wanted to give new artists a simple platform to sell their artwork fairly to admirers and collectors.',
      }),
      makeNote(
        boardId,
        0,
        0,
        165,
        175,
        '**Brand personality**\n• Artistic\n• Inspiring\n• Authentic\n\n**Key people**\nTrey Simms, Founder\ntrey@arthub.com',
        { parentId: col1.id, order: 1 }
      )
    )

    // Column 2: Goals & Deliverables
    els.push(
      makeNote(
        boardId,
        0,
        0,
        165,
        225,
        '**Goals**\n1. Create an affordable way to sell and own art online. Our goal is to increase awareness from 5% to 50%\n2. Help artists establish a name for themselves online\n3. Build a community where people can follow artists, browse and purchase art',
        { parentId: col2.id, order: 0 }
      ),
      makeTodo(
        boardId,
        0,
        0,
        165,
        120,
        'Deliverables',
        [
          {
            id: gid('task'),
            text: '20 page ecommerce website @Marc',
            done: false,
            dueDate: '2022-03-23',
          },
          { id: gid('task'), text: 'Content and imagery', done: false },
        ],
        { parentId: col2.id, order: 1 }
      )
    )

    // Column 3: Target Audience
    els.push(
      makeImage(
        boardId,
        0,
        0,
        165,
        195,
        'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=600&q=80',
        { parentId: col3.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        165,
        180,
        '**Young and upcoming artists**\n\n**About them:** 25-40 year olds, interested in buying and selling art\n\n**Looking for:** Undiscovered artists selling affordable artwork.\n\n**Frustrated by:** The price to buy and ship art around the world',
        { parentId: col3.id, order: 1 }
      ),
      makeBoard(boardId, 0, 0, 165, 72, 'Target audience', '#ea580c', 'Target', {
        parentId: col3.id,
        order: 2,
      })
    )

    // Column 4: Brand
    els.push(
      makeImage(boardId, 0, 0, 165, 130, ARTHUB_DARK_HERO, {
        parentId: col4.id,
        order: 0,
      }),
      makeBoard(boardId, 0, 0, 165, 75, 'Brand assets', '#3b82f6', 'Tag', {
        parentId: col4.id,
        order: 1,
      }),
      makeFile(
        boardId,
        0,
        0,
        165,
        75,
        'Brand-Pattern.ai',
        'application/postscript',
        1468006,
        { parentId: col4.id, order: 2 }
      )
    )

    // Column 5: Competitors
    els.push(
      makeLink(
        boardId,
        0,
        0,
        180,
        150,
        'https://www.artspace.com',
        'ArtSpace.com',
        'Online contemporary art marketplace',
        'https://images.unsplash.com/photo-1541961017774-22349e4a1262?auto=format&fit=crop&w=500&q=80',
        { parentId: col5.id, order: 0 }
      ),
      makeLink(
        boardId,
        0,
        0,
        180,
        155,
        'https://digitalart.com.au',
        'digitalart.com.au',
        'Digital artists & custom prints',
        'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=500&q=80',
        { parentId: col5.id, order: 1 }
      )
    )

    return els
  },
}

// =====================================================================
// 3. Site Map
// =====================================================================
export const siteMapTemplate: BoardTemplate = {
  id: 'ux-site-map',
  title: 'Site Map',
  description: 'Visual website hierarchy connecting Home, Artworks, Artists, About & My Account',
  category: 'UX/UI/Product Design',
  headerColor: '#7c3aed',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const bHome = makeBoard(boardId, 415, 15, 110, 95, 'Home', '#6d00ff', 'Home')
    const bSearch = makeBoard(boardId, 25, 180, 110, 95, 'Search Results', '#ef4444', 'Search')
    const bArtworks = makeBoard(boardId, 215, 180, 110, 95, 'Artworks', '#22d3ee', 'Image')
    const bArtists = makeBoard(boardId, 415, 180, 110, 95, 'Artists', '#f59e0b', 'List')
    const bAbout = makeBoard(boardId, 615, 180, 110, 95, 'About', '#6d00ff', 'Info')
    const bAccount = makeBoard(boardId, 825, 180, 110, 95, 'My Account', '#60a5fa', 'Settings')

    const bArtStyle = makeBoard(boardId, 215, 315, 110, 95, 'Style', '#22d3ee', 'Brush')
    const dPriceList = makeDocument(boardId, 215, 445, 110, 95, 'Price list', '')

    const bArtistStyle = makeBoard(boardId, 415, 315, 110, 95, 'Style', '#f59e0b', 'List')
    const bLocation = makeBoard(boardId, 415, 445, 110, 95, 'Location', '#f59e0b', 'List')
    const bFeatured = makeBoard(boardId, 415, 575, 110, 95, 'Featured', '#f59e0b', 'List')

    const bContact = makeBoard(boardId, 615, 315, 110, 95, 'Contact Us', '#6d00ff', 'Phone')
    const dTeam = makeDocument(boardId, 615, 445, 110, 95, 'Team profiles', '')

    const bBuyer = makeBoard(boardId, 775, 315, 100, 95, 'Buyer', '#60a5fa', 'User')
    const bArtistUser = makeBoard(boardId, 905, 315, 100, 95, 'Artist', '#60a5fa', 'User')
    const nBuyerNote = makeNote(
      boardId,
      765,
      465,
      215,
      125,
      'This is where customers can log in and check the status of their order, make payments and upload information.'
    )

    els.push(
      bHome,
      bSearch,
      bArtworks,
      bArtists,
      bAbout,
      bAccount,
      bArtStyle,
      dPriceList,
      bArtistStyle,
      bLocation,
      bFeatured,
      bContact,
      dTeam,
      bBuyer,
      bArtistUser,
      nBuyerNote
    )

    els.push(
      makeLine(boardId, bHome.id, bSearch.id, 'left', 'top', { path: 'curved' }),
      makeLine(boardId, bHome.id, bArtworks.id, 'left', 'top', { path: 'curved' }),
      makeLine(boardId, bHome.id, bArtists.id, 'bottom', 'top'),
      makeLine(boardId, bHome.id, bAbout.id, 'right', 'top', { path: 'curved' }),
      makeLine(boardId, bHome.id, bAccount.id, 'right', 'top', {
        path: 'curved',
        dash: 'dashed',
        label: 'Log in',
        labelFilled: true,
      }),
      makeLine(boardId, bArtworks.id, bArtStyle.id, 'bottom', 'top', { stroke: '#0891b2' }),
      makeLine(boardId, bArtStyle.id, dPriceList.id, 'bottom', 'top', {
        stroke: '#0891b2',
        arrowEnd: false,
      }),
      makeLine(boardId, bArtists.id, bArtistStyle.id, 'bottom', 'top', { stroke: '#f59e0b' }),
      makeLine(boardId, bArtistStyle.id, bLocation.id, 'bottom', 'top', {
        stroke: '#f59e0b',
        arrowEnd: false,
      }),
      makeLine(boardId, bLocation.id, bFeatured.id, 'bottom', 'top', {
        stroke: '#f59e0b',
        arrowEnd: false,
      }),
      makeLine(boardId, bAbout.id, bContact.id, 'bottom', 'top', { stroke: '#6d00ff' }),
      makeLine(boardId, bContact.id, dTeam.id, 'bottom', 'top', {
        stroke: '#6d00ff',
        arrowEnd: false,
      }),
      makeLine(boardId, bAccount.id, bBuyer.id, 'bottom', 'top', { stroke: '#38bdf8' }),
      makeLine(boardId, bAccount.id, bArtistUser.id, 'bottom', 'top', { stroke: '#38bdf8' }),
      makeLine(boardId, nBuyerNote.id, bBuyer.id, 'top', 'bottom', { dash: 'dashed' })
    )

    return els
  },
}

// =====================================================================
// 4. Customer Persona (reuses official Customer Persona)
// =====================================================================
export const uxCustomerPersonaTemplate: BoardTemplate = {
  ...customerPersonaTemplate,
  id: 'ux-customer-persona',
  title: 'Customer Persona',
  category: 'UX/UI/Product Design',
}

// =====================================================================
// 5. Interface Sketches
// =====================================================================
export const interfaceSketchesTemplate: BoardTemplate = {
  id: 'ux-interface-sketches',
  title: 'Interface Sketches',
  description: 'Annotated low-fidelity wireframes for Homepage and Product page layouts',
  category: 'UX/UI/Product Design',
  headerColor: '#14b8a6',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const hHome = makeHeading(boardId, 240, 15, 130, 30, 'Homepage')
    const hProduct = makeHeading(boardId, 580, 15, 140, 30, 'Product page')
    const imgHome = makeImage(boardId, 185, 50, 200, 480, WIREFRAME_HOMEPAGE_SVG)
    const imgProduct = makeImage(boardId, 525, 50, 200, 480, WIREFRAME_PRODUCT_SVG)

    const nHero = makeNote(
      boardId,
      10,
      70,
      130,
      90,
      'ArtHub—Original artworks from upcoming artists for any price, style and space.',
      { backgroundColor: '#fde047' }
    )
    const fIllus = makeFile(
      boardId,
      25,
      210,
      90,
      85,
      'Illustration.ai',
      'application/postscript',
      858112
    )
    const nSignup = makeNote(
      boardId,
      365,
      415,
      130,
      75,
      'Signup option for new members with option to subscribe to newsletter',
      { backgroundColor: '#fde047', zIndex: 2 }
    )
    const dAboutArtist = makeDocument(boardId, 410, 260, 95, 85, 'About the artist', '')
    const nCohesive = makeNote(
      boardId,
      790,
      65,
      195,
      65,
      'We need both pages to feel cohesive but showcase the artwork in different ways.'
    )
    const nCarousel = makeNote(
      boardId,
      765,
      165,
      130,
      115,
      'Carousel that suggests new artists each month based on buyers location\n• Cheaper shipping\n• Supporting locals',
      { backgroundColor: '#fde047' }
    )
    const imgBg = makeImage(
      boardId,
      790,
      370,
      195,
      145,
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=600&q=80',
      { caption: 'Background imagery' }
    )

    els.push(
      hHome,
      hProduct,
      imgHome,
      imgProduct,
      nHero,
      fIllus,
      nSignup,
      dAboutArtist,
      nCohesive,
      nCarousel,
      imgBg,
      makeLine(boardId, nHero.id, imgHome.id, 'right', 'left'),
      makeLine(boardId, fIllus.id, imgHome.id, 'right', 'left'),
      makeLine(boardId, nSignup.id, imgHome.id, 'left', 'bottom'),
      makeLine(boardId, dAboutArtist.id, imgProduct.id, 'right', 'left'),
      makeLine(boardId, nCarousel.id, imgProduct.id, 'left', 'right', { path: 'curved' }),
      makeLine(boardId, imgBg.id, imgProduct.id, 'left', 'right', { path: 'curved' })
    )

    return els
  },
}

// =====================================================================
// 6. Website Ideas
// =====================================================================
export const websiteIdeasTemplate: BoardTemplate = {
  id: 'ux-website-ideas',
  title: 'Website Ideas',
  description: '4-category UX feature brainstorming mindmap: Searching, Shopping, Checkout & Account',
  category: 'UX/UI/Product Design',
  headerColor: '#3b82f6',
  iconName: 'Network',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const center = makeNote(
      boardId,
      340,
      225,
      195,
      100,
      '**Website ideas**\n\nWhat moments of joy can we bring to the experience?'
    )

    const hSearch = makeHeading(boardId, 85, 10, 120, 28, 'Searching')
    const s1 = makeNote(boardId, 15, 45, 240, 64, 'Upload a photo of your wall and add artwork to it', {
      backgroundColor: '#fde047',
    })
    const s2 = makeNote(boardId, 35, 118, 195, 52, 'Search by genre, style, period', {
      backgroundColor: '#fde047',
    })
    const s3 = makeNote(boardId, 20, 178, 240, 52, 'AR app to view the artwork in your home', {
      backgroundColor: '#fde047',
    })

    const hShop = makeHeading(boardId, 665, 10, 120, 28, 'Shopping')
    const sh1 = makeNote(
      boardId,
      575,
      45,
      240,
      78,
      'The ability to find the artist on instagram or their other socials\n\n👍 1   ❤️ 1',
      { backgroundColor: '#4f7df3' }
    )
    const sh2 = makeNote(boardId, 590, 132, 240, 52, 'Ability to see buyers comments on artwork', {
      backgroundColor: '#4f7df3',
    })
    const sh3 = makeNote(boardId, 580, 192, 205, 52, 'Viewed and bookmarked counters', {
      backgroundColor: '#4f7df3',
    })

    const hCheck = makeHeading(boardId, 95, 310, 120, 28, 'Checkout')
    const c1 = makeNote(boardId, 20, 345, 240, 72, 'Make cart light up on homepage carousel\n\n🔥 1', {
      backgroundColor: '#ff5c5c',
    })
    const c2 = makeNote(boardId, 15, 425, 240, 52, 'Suggest a delivery time based on location', {
      backgroundColor: '#ff5c5c',
    })
    const c3 = makeNote(boardId, 15, 485, 205, 64, 'Change the navigation to include location selector', {
      backgroundColor: '#ff5c5c',
    })

    const hAcc = makeHeading(boardId, 680, 310, 120, 28, 'Account')
    const a1 = makeNote(
      boardId,
      595,
      345,
      240,
      64,
      'Reporting for artists to see which artworks sell best',
      { backgroundColor: '#cbd5e1' }
    )
    const a2 = makeNote(boardId, 590, 418, 240, 52, 'Ability to upload a profile header image', {
      backgroundColor: '#cbd5e1',
    })
    const a3 = makeNote(
      boardId,
      595,
      478,
      240,
      72,
      'Ability for artists to see parcel tracking\n\n❤️ 1',
      { backgroundColor: '#cbd5e1' }
    )

    els.push(
      center,
      hSearch,
      s1,
      s2,
      s3,
      hShop,
      sh1,
      sh2,
      sh3,
      hCheck,
      c1,
      c2,
      c3,
      hAcc,
      a1,
      a2,
      a3,
      makeLine(boardId, center.id, s3.id, 'left', 'right'),
      makeLine(boardId, center.id, sh3.id, 'right', 'left'),
      makeLine(boardId, center.id, c1.id, 'left', 'right'),
      makeLine(boardId, center.id, a1.id, 'right', 'left')
    )

    return els
  },
}

// =====================================================================
// 7. UX Storyboard
// =====================================================================
export const uxStoryboardTemplate: BoardTemplate = {
  id: 'ux-ux-storyboard',
  title: 'UX Storyboard',
  description: '4-screen interactive mobile flow storyboard with purple transition cues & animations',
  category: 'UX/UI/Product Design',
  headerColor: '#6d28d9',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const h1 = makeHeading(boardId, 45, 25, 130, 28, '1. Landing page')
    const h2 = makeHeading(boardId, 285, 25, 130, 28, '2. Invite user')
    const h3 = makeHeading(boardId, 515, 25, 160, 28, '3. Updated user list')
    const h4 = makeHeading(boardId, 745, 25, 180, 28, '4. Updated landing page')

    const w1 = makeImage(boardId, 20, 65, 175, 295, STORYBOARD_WIREFRAME(1))
    const w2 = makeImage(boardId, 260, 65, 175, 295, STORYBOARD_WIREFRAME(2))
    const w3 = makeImage(boardId, 500, 65, 175, 295, STORYBOARD_WIREFRAME(3))
    const w4 = makeImage(boardId, 740, 65, 175, 295, STORYBOARD_WIREFRAME(4))

    const n1 = makeNote(
      boardId,
      20,
      380,
      175,
      85,
      'Tapping the share link in the header sends the user to the share screen.\n\nAnimation: Screen slides left',
      { backgroundColor: 'transparent' }
    )
    const n2 = makeNote(
      boardId,
      260,
      380,
      175,
      85,
      'Text field prompts the user to add an email address.\n\nAnimation: None',
      { backgroundColor: 'transparent' }
    )
    const n3 = makeNote(
      boardId,
      500,
      380,
      175,
      95,
      "New people get added to the bottom of the list. Hitting 'X' or 'Save' closes this screen.\n\nAnimation: Username fades in",
      { backgroundColor: 'transparent' }
    )
    const n4 = makeNote(
      boardId,
      740,
      380,
      175,
      85,
      'User is taken back to the feed where the new images are displayed.\n\nAnimation: Screen slide right',
      { backgroundColor: 'transparent' }
    )

    const sonia = makeNote(boardId, 835, 145, 160, 78, '**Sonia** 25 July 2025\n\nLooks amazing @Sonia E 🔥')

    els.push(
      h1,
      h2,
      h3,
      h4,
      w1,
      w2,
      w3,
      w4,
      n1,
      n2,
      n3,
      n4,
      sonia,
      makeLine(boardId, w1.id, w2.id, 'right', 'left', {
        stroke: '#6d28d9',
        path: 'curved',
        label: 'Go to share screen',
        labelFilled: true,
      }),
      makeLine(boardId, w2.id, w3.id, 'right', 'left', {
        stroke: '#6d28d9',
        path: 'curved',
        label: 'New user appears',
        labelFilled: true,
      }),
      makeLine(boardId, w3.id, w4.id, 'right', 'top', {
        stroke: '#6d28d9',
        path: 'curved',
        label: 'Back to board screen',
        labelFilled: true,
      })
    )

    return els
  },
}

// =====================================================================
// 8. User Interview Notes
// =====================================================================
export const userInterviewNotesTemplate: BoardTemplate = {
  id: 'ux-user-interview-notes',
  title: 'User Interview Notes',
  description: 'Participant profile, observations, task findings, quotes & interview highlights',
  category: 'UX/UI/Product Design',
  headerColor: '#10b981',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(
      makeImage(
        boardId,
        15,
        15,
        195,
        205,
        'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=600&q=80'
      ),
      makeNote(
        boardId,
        15,
        235,
        195,
        135,
        '**Participant: Sonya**\n• Runs a food Co-op in Brooklyn\n• Art collector from NYC (originally from Pretoria, South Africa)\n• Genres of interest: Post-Modern painting, sculpture, embroidery and silk screen prints.'
      ),
      makeFile(
        boardId,
        70,
        395,
        90,
        90,
        'Interview-transcription.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        8192
      )
    )

    const col2 = makeColumn(boardId, 225, 15, 195, 510, 'Their process')
    const col3 = makeColumn(boardId, 435, 15, 195, 480, 'Task 1: Find an artwork')
    const col4 = makeColumn(boardId, 645, 15, 195, 315, 'Task 2: Find an artist')
    els.push(col2, col3, col4)

    els.push(
      makeImage(
        boardId,
        0,
        0,
        175,
        155,
        'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=600&q=80',
        { parentId: col2.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        175,
        170,
        '**Observations**\n\nExplained Hub was the site she browsed and purchased artwork from the most.\nChecks the site twice a week and has notifications turned on for the app.\n\n**Pro:** Enjoys the regular newsletter suggesting new artists and sales\n**Con:** Dislikes that most of the artists recommended to her are from Europe and would rather support local people',
        { parentId: col2.id, order: 1 }
      ),
      makeNote(
        boardId,
        0,
        0,
        175,
        105,
        '**Quotes**\n\n*"I\'d expect to see a variety of art not just from the people I follow!"*\n\n*"Not everyone has an enormous budget to buy art!"*',
        { parentId: col2.id, order: 2 }
      )
    )

    els.push(
      makeNote(
        boardId,
        0,
        0,
        175,
        85,
        '**Things that worked**\n• Navigated the filtering features easily\n• Was able to add artwork to the cart',
        { parentId: col3.id, order: 0 }
      ),
      makeImage(
        boardId,
        0,
        0,
        175,
        145,
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80',
        {
          parentId: col3.id,
          order: 1,
          caption: 'Sonya asked Troy why some the sorting categories were hidden',
        }
      ),
      makeNote(
        boardId,
        0,
        0,
        175,
        75,
        '**Problems**\n• Missed the search artwork by color dropdown menu',
        { parentId: col3.id, order: 2 }
      ),
      makeNote(
        boardId,
        0,
        0,
        175,
        90,
        '**Quotes**\n\n*"This is great! I love that the site is suggesting art styles I haven\'t thought of before!"*',
        { parentId: col3.id, order: 3 }
      )
    )

    els.push(
      makeNote(
        boardId,
        0,
        0,
        175,
        85,
        '**Things that worked**\n• Was able to add artwork to the cart\n• Found the map view easily',
        { parentId: col4.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        175,
        100,
        '**Problems**\n• Participant paused while looking for the location search field\n• Didn\'t see the "followed" confirmation alert at the bottom of the screen',
        { parentId: col4.id, order: 1 }
      ),
      makeNote(
        boardId,
        0,
        0,
        175,
        75,
        '**Quotes**\n\n*"I really love the big previews and ability to zoom in and see details"*',
        { parentId: col4.id, order: 2 }
      )
    )

    els.push(
      makeNote(
        boardId,
        855,
        325,
        155,
        80,
        '*"This page looks so inspiring. I want to buy art now!"*',
        { backgroundColor: '#cbd5e1' }
      ),
      makeFile(boardId, 665, 415, 220, 175, 'Highlights.mp4', 'video/mp4', 44354764)
    )

    return els
  },
}

// =====================================================================
// 9. Brand Assets (with vertical divider lines between all 4 columns!)
// =====================================================================
export const uxBrandAssetsTemplate: BoardTemplate = {
  id: 'ux-brand-assets',
  title: 'Brand Assets',
  description: 'Brand guidelines with Primary/Secondary Colors, Logo variations, Typography & Photo Style',
  category: 'UX/UI/Product Design',
  headerColor: '#ec4899',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    // Column 1: Primary Colors & Secondary Colors
    els.push(
      makeHeading(boardId, 15, 20, 180, 28, 'Primary Colors'),
      makeImage(boardId, 15, 60, 58, 86, SWATCH_CARD('#2d3138', 'Tuna')),
      makeImage(boardId, 79, 60, 58, 86, SWATCH_CARD('#ff006e', 'Rose')),
      makeImage(boardId, 143, 60, 58, 86, SWATCH_CARD('#6d00ff', 'Electric')),
      makeNote(
        boardId,
        15,
        160,
        185,
        45,
        'Secondary palette are used as background colors to support the primary palette',
        { backgroundColor: 'transparent' }
      ),
      makeHeading(boardId, 15, 235, 180, 28, 'Secondary Colors'),
      makeImage(boardId, 15, 275, 58, 86, SWATCH_CARD('#f2efe4', 'Sandy')),
      makeImage(boardId, 79, 275, 58, 86, SWATCH_CARD('#ffffff', 'White')),
      makeNote(
        boardId,
        15,
        375,
        185,
        45,
        'Secondary palette are used as background colors to support the primary palette',
        { backgroundColor: 'transparent' }
      )
    )

    // Vertical divider 1 (between Primary Colors and Logo)
    els.push(makeDrawDivider(boardId, 218, 20, 540, 'vertical', '#cbd5e1'))

    // Column 2: Logo
    els.push(
      makeHeading(boardId, 235, 20, 140, 28, 'Logo'),
      makeImage(boardId, 235, 60, 190, 95, ARTHUB_SANDY_LOGO),
      makeImage(boardId, 235, 170, 190, 95, ARTHUB_PAINT_LOGO),
      makeImage(boardId, 235, 280, 190, 95, ARTHUB_DARK_HERO),
      makeImage(boardId, 235, 390, 190, 95, ARTHUB_ORANGE_HERO)
    )

    // Vertical divider 2 (between Logo and Typography)
    els.push(makeDrawDivider(boardId, 442, 20, 540, 'vertical', '#cbd5e1'))

    // Column 3: Typography
    els.push(
      makeHeading(boardId, 460, 20, 140, 28, 'Typography'),
      makeLink(
        boardId,
        460,
        60,
        185,
        165,
        'https://www.cadsondewak.com/medias/read',
        'Alternate Characters',
        'Alternative characters for fonts',
        'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=500&q=80'
      ),
      makeImage(boardId, 460, 240, 185, 165, TYPOGRAPHY_AG_SVG),
      makeFile(boardId, 460, 410, 185, 65, 'Kanit-ExtraBold.ttf', 'font/ttf', 178176)
    )

    // Vertical divider 3 (between Typography and Photographic Style)
    els.push(makeDrawDivider(boardId, 662, 20, 540, 'vertical', '#cbd5e1'))

    // Column 4: Photographic Style
    els.push(
      makeHeading(boardId, 680, 20, 180, 28, 'Photographic Style'),
      makeImage(
        boardId,
        680,
        60,
        225,
        320,
        'https://images.unsplash.com/photo-1549490349-8643362247b5?auto=format&fit=crop&w=600&q=80'
      ),
      makeImage(
        boardId,
        815,
        260,
        185,
        215,
        'https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=600&q=80',
        { zIndex: 2 }
      )
    )

    return els
  },
}

// =====================================================================
// 10. User Flow Diagram
// =====================================================================
export const uxUserFlowDiagramTemplate: BoardTemplate = {
  id: 'ux-user-flow-diagram',
  title: 'User Flow Diagram',
  description: 'End-to-end ArtHub user flow from Home page & Shop to Signup, Payment & SMS',
  category: 'UX/UI/Product Design',
  headerColor: '#10b981',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const home = makeNote(boardId, 20, 20, 190, 56, 'Home page')
    const shop = makeNote(boardId, 780, 20, 190, 56, 'Shop by category')
    const detail = makeNote(boardId, 780, 150, 190, 56, 'Artwork detail page')
    const buy = makeNote(boardId, 400, 150, 190, 56, 'Buy artwork')
    const register = makeNote(boardId, 20, 150, 190, 56, 'Register')
    const name = makeNote(boardId, 20, 280, 190, 56, 'Enter name & email')
    const payment = makeNote(boardId, 20, 410, 190, 56, 'Enter payment details')
    const profile = makeNote(boardId, 400, 410, 190, 56, 'Create a profile')
    const sms = makeNote(
      boardId,
      780,
      400,
      190,
      72,
      'Text message with temporary password',
      { backgroundColor: '#5b85f7' }
    )
    const welcome = makeNote(boardId, 20, 540, 190, 72, 'Welcome to ArtHub email', {
      backgroundColor: '#3dbb82',
    })
    const phone = makeImage(
      boardId,
      845,
      275,
      64,
      64,
      svgUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="30" fill="#10b981"/>
        <rect x="21" y="14" width="22" height="36" rx="3" fill="#1e293b"/>
        <rect x="26" y="22" width="18" height="14" rx="2" fill="#e2e8f0"/>
      </svg>
    `)
    )

    els.push(
      home,
      shop,
      detail,
      buy,
      register,
      name,
      payment,
      profile,
      sms,
      welcome,
      phone,
      makeLine(boardId, home.id, shop.id, 'right', 'left', {
        label: 'Explore artists',
        labelFilled: true,
      }),
      makeLine(boardId, shop.id, detail.id, 'bottom', 'top', {
        label: 'Clicks on genre',
        labelFilled: true,
      }),
      makeLine(boardId, detail.id, buy.id, 'left', 'right', {
        label: 'Clicks on artwork',
        labelFilled: true,
      }),
      makeLine(boardId, buy.id, register.id, 'left', 'right', {
        label: 'Taken to signup',
        labelFilled: true,
      }),
      makeLine(boardId, register.id, name.id, 'bottom', 'top', {
        label: 'Step 1',
        labelFilled: true,
      }),
      makeLine(boardId, name.id, payment.id, 'bottom', 'top', {
        label: 'Step 2',
        labelFilled: true,
      }),
      makeLine(boardId, payment.id, profile.id, 'right', 'left'),
      makeLine(boardId, payment.id, welcome.id, 'bottom', 'top', {
        stroke: '#3dbb82',
        label: 'Automated email',
        labelFilled: true,
      }),
      makeLine(boardId, welcome.id, profile.id, 'right', 'bottom', {
        stroke: '#3dbb82',
        path: 'curved',
        label: 'Link to site',
        labelFilled: true,
      }),
      makeLine(boardId, profile.id, sms.id, 'right', 'left', {
        stroke: '#5b85f7',
        dash: 'dashed',
        label: 'Recover account',
        labelFilled: true,
      }),
      makeLine(boardId, sms.id, phone.id, 'top', 'bottom', {
        stroke: '#5b85f7',
        dash: 'dashed',
      })
    )

    return els
  },
}

// =====================================================================
// 11. User Journey Map
// =====================================================================
export const userJourneyMapTemplate: BoardTemplate = {
  id: 'ux-user-journey-map',
  title: 'User Journey Map',
  description: '5-stage customer booking journey with persona, UI screens & drop-off metrics',
  category: 'UX/UI/Product Design',
  headerColor: '#65a30d',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col = makeColumn(boardId, 15, 15, 165, 615, 'About the customer')
    els.push(col)
    els.push(
      makeImage(
        boardId,
        0,
        0,
        145,
        185,
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
        { parentId: col.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        145,
        245,
        "**Marcus**\nAge: 33\nMarital status: Married (3 yrs)\nChildren: 1 girl (5 months)\nOccupation: Sales\nLocation: Wimbledon\n\n**Description**\nMarcus has recently moved to Wimbledon from Southampton for a new job. He's a keen football player and has decided to set up an after-work 5-a-side game with his new colleagues.",
        { parentId: col.id, order: 1 }
      ),
      makeNote(
        boardId,
        0,
        0,
        145,
        85,
        '*"I\'m new to the area and don\'t really know where there are good pitches nearby open to the public."*',
        { parentId: col.id, order: 2 }
      )
    )

    const s1 = makeNote(
      boardId,
      195,
      15,
      155,
      95,
      '**Stage: Find a club**\nVisits www.goalsfootball.co.uk and selects his local club.'
    )
    const s2 = makeNote(
      boardId,
      365,
      15,
      155,
      95,
      "**Stage: Book now**\nSelects a date for the first game and selects 'Book now'."
    )
    const s3 = makeNote(
      boardId,
      535,
      15,
      155,
      95,
      '**Stage: Game details**\nSelects a 5-a-side pitch and books his slot for 18.30.'
    )
    const s4 = makeNote(
      boardId,
      705,
      15,
      155,
      95,
      '**Stage: Sign up**\nMarcus can enter his email address to sign up, log in or continue as a guest.'
    )
    const s5 = makeNote(
      boardId,
      875,
      15,
      155,
      95,
      '**Stage: Payment details**\nEnters payment details to finalise booking.'
    )

    els.push(
      s1,
      s2,
      s3,
      s4,
      s5,
      makeLine(boardId, s1.id, s2.id, 'right', 'left'),
      makeLine(boardId, s2.id, s3.id, 'right', 'left'),
      makeLine(boardId, s3.id, s4.id, 'right', 'left'),
      makeLine(boardId, s4.id, s5.id, 'right', 'left'),
      makeImage(boardId, 195, 125, 155, 255, USER_JOURNEY_SCREEN_SVG('Find a club')),
      makeImage(boardId, 365, 125, 155, 130, USER_JOURNEY_SCREEN_SVG('Book now')),
      makeImage(boardId, 535, 125, 155, 215, USER_JOURNEY_SCREEN_SVG('5-a-side Pitch')),
      makeImage(boardId, 705, 125, 155, 235, USER_JOURNEY_SCREEN_SVG('Sign up')),
      makeNote(
        boardId,
        705,
        375,
        155,
        65,
        '33% of people drop off at this stage, despite option to continue as guest.'
      ),
      makeImage(boardId, 875, 125, 155, 120, USER_JOURNEY_SCREEN_SVG('Payment')),
      makeNote(
        boardId,
        875,
        260,
        155,
        65,
        '27% of people drop off before confirming their payment details.'
      )
    )

    return els
  },
}

// =====================================================================
// 12. Website Competitor Analysis
// =====================================================================
export const websiteCompetitorAnalysisTemplate: BoardTemplate = {
  id: 'ux-website-competitor-analysis',
  title: 'Website Competitor Analysis',
  description: 'Side-by-side competitor breakdown with screenshots, key metrics, Pros & Cons',
  category: 'UX/UI/Product Design',
  headerColor: '#4f46e5',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(
      makeHeading(boardId, 145, 20, 140, 28, 'Competitor #1'),
      makeImage(boardId, 15, 65, 340, 225, ARTFIX_COMPETITOR_SVG),
      makeNote(
        boardId,
        295,
        150,
        165,
        105,
        '**ArtFix**\n• Ranks #3 in Google\n• 20,000+ artworks uploaded\n• 50,000+ members\n\nwww.artfix.co',
        { zIndex: 2 }
      ),
      makeNote(
        boardId,
        15,
        325,
        165,
        95,
        '**Pros**\n• Ranks well in Google\n• A wide range of artists',
        { backgroundColor: '#86efac' }
      ),
      makeNote(
        boardId,
        190,
        325,
        165,
        95,
        '**Cons**\n• Lacks detailed photos of artwork\n• Hard to find artists in your area',
        { backgroundColor: '#fbcfe8' }
      ),

      makeHeading(boardId, 650, 20, 140, 28, 'Competitor #2'),
      makeImage(boardId, 520, 65, 340, 225, ARTSIMPLE_COMPETITOR_SVG),
      makeNote(
        boardId,
        805,
        150,
        165,
        105,
        '**Art Simple**\n• Ranks #5 in Google\n• 10,000+ artworks uploaded\n• 20,000+ members\n\nwww.artsimple.co',
        { zIndex: 2 }
      ),
      makeNote(
        boardId,
        520,
        325,
        165,
        115,
        '**Pros**\n• Lots of community created content\n• Has a better selection of artists\n• Higher price bracket',
        { backgroundColor: '#86efac' }
      ),
      makeNote(
        boardId,
        695,
        325,
        165,
        115,
        '**Cons**\n• Payment process is confusing\n• Feels too exclusive\n• Still too many steps involved',
        { backgroundColor: '#fbcfe8' }
      )
    )

    return els
  },
}

// =====================================================================
// 13. Website Content Plan
// =====================================================================
export const websiteContentPlanTemplate: BoardTemplate = {
  id: 'ux-website-content-plan',
  title: 'Website Content Plan',
  description: 'Site content architecture linking Homepage, Brand pages, Spectacles & Checkout',
  category: 'UX/UI/Product Design',
  headerColor: '#0d9488',
  iconName: 'Network',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const bAbout = makeBoard(boardId, 15, 15, 85, 80, 'About', '#d8b4b4', 'Info')
    const bStore = makeBoard(boardId, 15, 145, 85, 80, 'Store finder', '#d8b4b4', 'Store')
    const bHome = makeBoard(boardId, 190, 85, 85, 80, 'Homepage', '#d8b4b4', 'Home')
    const nBrand = makeNote(
      boardId,
      110,
      250,
      200,
      90,
      '**Brand pages**\n\nThese are the parts of the site which are designed to inspire people and communicate our brand values.'
    )
    const bCampaign = makeBoard(boardId, 115, 385, 95, 80, 'Current campaign', '#38bdf8', 'User')
    const bLookbook = makeBoard(boardId, 235, 385, 95, 80, 'Look books', '#d8b4b4', 'BookOpen')

    const colSpectacles = makeColumn(boardId, 360, 15, 200, 175, 'Spectacles')
    const bFrameFinder = makeBoard(boardId, 415, 330, 90, 80, 'Frame finder', '#4db6ac', 'Glasses')
    const lShopify = makeLink(
      boardId,
      625,
      65,
      200,
      85,
      'https://www.shopify.com/',
      'Shopping cart / checkout',
      "This is the e-commerce platform we've chosen."
    )
    const imgModel = makeImage(
      boardId,
      625,
      225,
      200,
      310,
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=600&q=80',
      { caption: 'Love this photograph.' }
    )
    const lTypekit = makeLink(
      boardId,
      790,
      430,
      200,
      85,
      'https://typekit.com/fonts/minion',
      'Minion | Typekit',
      "Here's a link to the typeface we're using."
    )

    els.push(
      bAbout,
      bStore,
      bHome,
      nBrand,
      bCampaign,
      bLookbook,
      colSpectacles,
      makeNote(boardId, 0, 0, 180, 48, 'Man', { parentId: colSpectacles.id, order: 0 }),
      makeNote(boardId, 0, 0, 180, 48, 'Woman', { parentId: colSpectacles.id, order: 1 }),
      bFrameFinder,
      lShopify,
      imgModel,
      lTypekit,
      makeLine(boardId, bHome.id, bAbout.id, 'left', 'right'),
      makeLine(boardId, bHome.id, bStore.id, 'left', 'right'),
      makeLine(boardId, bHome.id, nBrand.id, 'bottom', 'top'),
      makeLine(boardId, nBrand.id, bCampaign.id, 'bottom', 'top'),
      makeLine(boardId, nBrand.id, bLookbook.id, 'bottom', 'top'),
      makeLine(boardId, bHome.id, colSpectacles.id, 'right', 'left'),
      makeLine(boardId, colSpectacles.id, bFrameFinder.id, 'bottom', 'top'),
      makeLine(boardId, colSpectacles.id, lShopify.id, 'right', 'left')
    )

    return els
  },
}

// =====================================================================
// 14. Moodboard
// =====================================================================
export const uxMoodboardTemplate: BoardTemplate = {
  id: 'ux-moodboard',
  title: 'Moodboard',
  description: 'UI visual direction: tactile buttons, mobile player, color swatches & typography',
  category: 'UX/UI/Product Design',
  headerColor: '#0284c7',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(
      makeNote(boardId, 115, 15, 175, 42, 'Large friendly and tactile looking buttons'),
      makeImage(boardId, 95, 70, 200, 140, MOODBOARD_BUTTONS_SVG),
      makeImage(boardId, 15, 225, 280, 215, MOODBOARD_COLOR_TYPE_SVG, {
        caption: 'Website illustration style',
      }),
      makeImage(boardId, 305, 10, 295, 355, MOODBOARD_PLAYER_SVG, {
        caption: 'Music player',
      }),
      makeImage(boardId, 615, 10, 315, 205, ARTSIMPLE_COMPETITOR_SVG),
      makeImage(boardId, 615, 230, 345, 150, MOODBOARD_SWATCHES_SVG),
      makeNote(
        boardId,
        305,
        405,
        195,
        125,
        '**Message Us**\n\nElevated pill CTA button states',
        { backgroundColor: '#0284c7' }
      ),
      makeBoard(boardId, 520, 405, 85, 80, 'Typography', '#94a3b8', 'Type'),
      makeBoard(boardId, 520, 495, 85, 80, 'Icons', '#14b8a6', 'Smile'),
      makeNote(
        boardId,
        615,
        405,
        180,
        55,
        'Use subtle shadows to elevate and call out certain areas of the site.'
      )
    )

    return els
  },
}

export const ALL_UX_UI_TEMPLATES: BoardTemplate[] = [
  uxWebsitePlanTemplate,
  websiteDesignBriefTemplate,
  siteMapTemplate,
  uxCustomerPersonaTemplate,
  interfaceSketchesTemplate,
  websiteIdeasTemplate,
  uxStoryboardTemplate,
  userInterviewNotesTemplate,
  uxBrandAssetsTemplate,
  uxUserFlowDiagramTemplate,
  userJourneyMapTemplate,
  websiteCompetitorAnalysisTemplate,
  websiteContentPlanTemplate,
  uxMoodboardTemplate,
]
