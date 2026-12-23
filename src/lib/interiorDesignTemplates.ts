import type {
  BoardElement,
  CanvasElement,
  ColorElement,
  ColumnElement,
  ConnectorAnchor,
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
  opts?: {
    backgroundColor?: string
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
  size: number
): FileElement {
  const now = Date.now()
  return {
    id: gid('file'),
    boardId,
    type: 'file',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: 1,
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

const ROOSTER_LOGO_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 175">
  <rect width="260" height="175" fill="#1c404d"/>
  <g transform="translate(115,24)" fill="#f4b6bc">
    <path d="M12,10 C12,4 20,2 22,8 C25,4 30,8 28,14 L28,34 L8,34 L8,16 Z"/>
    <polygon points="28,18 35,21 28,24"/>
    <circle cx="22" cy="18" r="2" fill="#1c404d"/>
  </g>
  <text x="130" y="114" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="38" fill="#f4b6bc">Rooster</text>
  <text x="130" y="136" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" letter-spacing="3" fill="#e2e8f0">BAR &amp; BISTRO</text>
</svg>
`)

const FLOORPLAN_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 270">
  <rect width="440" height="270" fill="#ffffff"/>
  <g stroke="#111827" stroke-width="4" fill="none">
    <rect x="24" y="24" width="335" height="205"/>
    <line x1="115" y1="24" x2="115" y2="229"/>
    <line x1="24" y1="128" x2="115" y2="128"/>
    <line x1="168" y1="54" x2="345" y2="54"/>
    <rect x="359" y="24" width="52" height="205" stroke-width="2" stroke-dasharray="4,3"/>
  </g>
  <!-- Red highlighted dining zone -->
  <path d="M126,162 L182,162 L182,88 L302,88 L302,216 L126,216 Z" fill="none" stroke="#f4b6bc" stroke-width="3" rx="8"/>
  <!-- Tables & chairs -->
  <g stroke="#374151" stroke-width="1.5" fill="none">
    <circle cx="152" cy="188" r="8"/><circle cx="182" cy="188" r="8"/>
    <circle cx="212" cy="188" r="8"/><circle cx="242" cy="188" r="8"/><circle cx="272" cy="188" r="8"/>
    <circle cx="212" cy="152" r="8"/><circle cx="242" cy="152" r="8"/><circle cx="272" cy="152" r="8"/>
    <circle cx="212" cy="118" r="8"/><circle cx="242" cy="118" r="8"/><circle cx="272" cy="118" r="8"/>
    <circle cx="326" cy="96" r="8"/><circle cx="326" cy="126" r="8"/><circle cx="326" cy="156" r="8"/><circle cx="326" cy="186" r="8"/>
    <circle cx="385" cy="70" r="9"/><circle cx="385" cy="105" r="9"/><circle cx="385" cy="140" r="9"/><circle cx="385" cy="175" r="9"/>
  </g>
</svg>
`)

const TERRAZZO_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 170">
  <rect width="200" height="170" fill="#f3d5d8"/>
  <polygon points="28,32 48,24 54,48 34,52" fill="#ffffff"/>
  <polygon points="95,18 118,22 112,42 88,36" fill="#d97757"/>
  <polygon points="152,42 178,34 182,62 158,64" fill="#ffffff"/>
  <polygon points="64,88 86,82 92,108 68,116" fill="#1f2937"/>
  <polygon points="122,102 146,96 154,118 128,128" fill="#ffffff"/>
  <polygon points="34,126 56,118 62,144 38,148" fill="#e2a898"/>
  <polygon points="164,128 186,120 190,146 168,150" fill="#6b7280"/>
</svg>
`)

const HERRINGBONE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 280">
  <rect width="280" height="280" fill="#cfd2ce"/>
  <g stroke="#27272a" stroke-width="1.6" fill="none">
    <rect x="44" y="20" width="44" height="80"/>
    <rect x="88" y="42" width="80" height="44"/>
    <rect x="44" y="100" width="80" height="44"/>
    <rect x="124" y="86" width="44" height="80"/>
    <rect x="82" y="144" width="80" height="44"/>
  </g>
  <text x="155" y="195" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" font-size="18" fill="#18181b" transform="rotate(-14 155 195)">Herringbone</text>
  <text x="165" y="218" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" font-size="18" fill="#18181b" transform="rotate(-14 165 218)">pattern</text>
</svg>
`)

// =====================================================================
// 1. Interior Design Project Plan
// =====================================================================
export const interiorProjectPlanTemplate: BoardTemplate = {
  id: 'interior-project-plan',
  title: 'Interior Design Project Plan',
  description: 'Rooster Bistro planning, floorplan, moodboards, palette & furniture budget',
  category: 'Interior Design',
  headerColor: '#1c404d',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 25, 30, 235, 420, 'Planning')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 215, 130, ROOSTER_LOGO_SVG, { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 215, 55, '<p><strong>Rooster Bistro:</strong> Modern French-inspired</p>', { parentId: col1.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Interior design brief', '#2b3e36', 'lightbulb', { parentId: col1.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Product shopping list', '#d8a1a7', 'list', { parentId: col1.id, order: 3 }))

    els.push(makeTodo(boardId, 25, 470, 235, 135, 'Next steps', [
      { id: 'ipp-t1', text: 'Explore color palettes', done: true },
      { id: 'ipp-t2', text: 'Decide on dining chair fabrics', done: false },
      { id: 'ipp-t3', text: 'Project review on Friday', done: false, dueDate: '2025-07-25' },
    ]))

    const barBoard = makeBoard(boardId, 345, 25, 120, 95, 'Bar moodboard', '#9ca3af', 'coffee', { appearance: 'icon' })
    const diningBoard = makeBoard(boardId, 535, 25, 130, 95, 'Dining area moodboard', '#fb7185', 'star', { appearance: 'icon' })
    const floorplan = makeImage(boardId, 295, 145, 415, 290, FLOORPLAN_SVG, { caption: 'Restaurant floor Plan' })
    const outdoorBoard = makeBoard(boardId, 775, 285, 120, 95, 'Outdoor moodboard', '#47684a', 'globe', { appearance: 'icon' })
    const wallpaperPdf = makeFile(boardId, 905, 285, 110, 105, 'Wallpaper.pdf', 'application/pdf', 356352)

    els.push(barBoard, diningBoard, floorplan, outdoorBoard, wallpaperPdf)

    els.push(makeColor(boardId, 295, 470, 120, 130, '#1C404D', 'Blue Dianne', 1))
    els.push(makeColor(boardId, 395, 495, 120, 130, '#475C41', 'Lunar Green', 2))
    const terrazzo = makeImage(boardId, 555, 485, 155, 125, TERRAZZO_SVG)
    els.push(terrazzo)

    els.push(makeImage(boardId, 745, 20, 290, 215, 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80', {
      caption: 'Velvet banquette booths',
    }))

    els.push(makeNote(boardId, 745, 425, 355, 215,
      `<h4 style="text-align:center;margin-bottom:8px;">Furniture purchase plan</h4>
      <table style="width:100%;border-collapse:collapse;font-size:11px;">
        <thead><tr style="background:#47684a;color:#ffffff;"><th style="text-align:left;padding:4px 6px;">Item</th><th style="text-align:left;padding:4px 6px;">Location</th><th style="text-align:right;padding:4px 6px;">Amount</th><th style="text-align:right;padding:4px 6px;">Price</th></tr></thead>
        <tbody>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Jason Whistler Dining Tables</td><td style="padding:4px 6px;">Dining area</td><td style="text-align:right;padding:4px 6px;">14</td><td style="text-align:right;padding:4px 6px;">$3,080.00</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Velvet Ava Green Dining Chairs</td><td style="padding:4px 6px;">Dining area</td><td style="text-align:right;padding:4px 6px;">56</td><td style="text-align:right;padding:4px 6px;">$14,224.00</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Kin Design Barstool Matt Black</td><td style="padding:4px 6px;">Bar</td><td style="text-align:right;padding:4px 6px;">20</td><td style="text-align:right;padding:4px 6px;">$8,900.00</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Jason Whistler Oak High Tables</td><td style="padding:4px 6px;">Bar</td><td style="text-align:right;padding:4px 6px;">8</td><td style="text-align:right;padding:4px 6px;">$2,400.00</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:4px 6px;">Trape 4 Person Dining Set</td><td style="padding:4px 6px;">Outdoor</td><td style="text-align:right;padding:4px 6px;">5</td><td style="text-align:right;padding:4px 6px;">$13,660.00</td></tr>
          <tr><td colspan="3"></td><td style="padding:5px 6px;text-align:right;font-weight:700;">$42,264.00</td></tr>
        </tbody>
      </table>`))

    els.push(makeLine(boardId, barBoard.id, floorplan.id, 'bottom', 'top', '#374151'))
    els.push(makeLine(boardId, diningBoard.id, floorplan.id, 'bottom', 'top', '#374151'))
    els.push(makeLine(boardId, outdoorBoard.id, floorplan.id, 'left', 'right', '#374151'))
    els.push(makeLine(boardId, terrazzo.id, floorplan.id, 'top', 'bottom', '#374151', 'curved'))

    return els
  },
}

// =====================================================================
// 2. Interior Design Brief
// =====================================================================
export const interiorDesignBriefTemplate: BoardTemplate = {
  id: 'interior-design-brief',
  title: 'Interior Design Brief',
  description: 'Client background, deliverables, creative direction, goals & mood visuals',
  category: 'Interior Design',
  headerColor: '#d37378',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 25, 30, 225, 595, 'The client')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 205, 130, ROOSTER_LOGO_SVG, { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 205, 210,
      '<h4>Rooster Bistro</h4><p>The House Cafes group have asked us to present our high-level vision for their new French inspired cocktail bar and eatery Rooster Bar &amp; Bistro</p><p>The site was refurbished in 2012 and still houses some the orignial cabinetry built-in 1955 (which they\'d love to maintain)</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 205, 120,
      '<h4>Key people</h4><p>Greta Simmons, Director<br/>+1 555 238 394<br/><span style="color:#ea580c;">greta.simmons@rooster.co</span></p>',
      { parentId: col1.id, order: 2 }))

    const col2 = makeColumn(boardId, 265, 30, 235, 225, 'About the project')
    els.push(col2)
    els.push(makeNote(boardId, 0, 0, 215, 155,
      '<h4>Deliverables</h4><ul><li>Architectural and construction plans of the interior (including the courtyard) and front exterior of the building</li><li>Moodboard concepts for the 3 primary dining areas and bar</li></ul>',
      { parentId: col2.id, order: 0 }))

    const col3 = makeColumn(boardId, 265, 270, 235, 215, 'Creative direction')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 215, 145,
      '<h4>Dining zones</h4><ul><li>Restaurant to seat 52 patrons</li><li>Bar dining to seat 12 people</li><li>Separate landscaped outdoor courtyard area seating 24 people</li></ul>',
      { parentId: col3.id, order: 0 }))

    els.push(makeColor(boardId, 265, 500, 112, 125, '#1C404D', 'Blue Dianne'))
    els.push(makeColor(boardId, 388, 500, 112, 125, '#D37378', 'New York Pink'))

    const col4 = makeColumn(boardId, 515, 30, 235, 295, 'Goals')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 215, 95,
      '<h4>Objective</h4><p>Develop a modern french interior style that\'s playful and suits the brand.</p>',
      { parentId: col4.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 215, 115,
      '<ul><li>Dark and moody with a sense of familiarity to local diners</li><li>A mix of leather banquette and velvet couches as well as marble tables and classic No. 18 bentwood chairs.</li></ul>',
      { parentId: col4.id, order: 1 }))

    els.push(makeImage(boardId, 515, 345, 235, 265, 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=500&q=80', {
      caption: 'Audience: Fashion-conscious young professionals who seek an intimate European inspired eatery',
    }))

    els.push(makeImage(boardId, 770, 30, 260, 285, 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500&q=80', { zIndex: 1 }))
    els.push(makeImage(boardId, 860, 240, 210, 180, 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500&q=80', { zIndex: 2 }))
    els.push(makeImage(boardId, 810, 355, 165, 175, TERRAZZO_SVG, { zIndex: 3 }))
    els.push(makeFile(boardId, 1005, 480, 115, 105, 'Floorplan.pdf', 'application/pdf', 356352))

    return els
  },
}

// =====================================================================
// 3. Interior Design Moodboard
// =====================================================================
export const interiorMoodboardTemplate: BoardTemplate = {
  id: 'interior-moodboard',
  title: 'Interior Design Moodboard',
  description: 'Materials, textures, hardware, lighting & color swatch collage',
  category: 'Interior Design',
  headerColor: '#5c6a48',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const fabricBoard = makeBoard(boardId, 30, 115, 115, 100, 'European fabric samples', '#d6b48e', 'palette', { appearance: 'icon' })
    const corduroyImg = makeImage(boardId, 160, 80, 235, 320, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500&q=80')
    const handleImg = makeImage(boardId, 25, 285, 225, 275, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&q=80', {
      caption: 'Entry door handles',
      zIndex: 2,
    })

    els.push(fabricBoard, corduroyImg, handleImg)

    els.push(makeImage(boardId, 375, 20, 280, 280, HERRINGBONE_SVG))
    els.push(makeImage(boardId, 600, 50, 225, 155, 'https://images.unsplash.com/photo-1513519245088-02929401500b?w=500&q=80', { zIndex: 2 }))
    els.push(makeColor(boardId, 745, 135, 140, 130, '#333537', 'Wengi spruce', 3))

    const lampImg = makeImage(boardId, 420, 275, 285, 345, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&q=80', { zIndex: 2 })
    const oakStool = makeImage(boardId, 335, 385, 135, 185, 'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?w=400&q=80', {
      backgroundRemoved: true,
      zIndex: 3,
    })
    const stoolLabel = makeNote(boardId, 265, 595, 110, 35, 'Oak side tables', { backgroundColor: 'transparent', compact: true })

    const hemlock = makeColor(boardId, 625, 480, 125, 125, '#5C6A48', 'Hemlock', 3)
    const oakVeneer = makeImage(boardId, 655, 165, 350, 260, 'https://images.unsplash.com/photo-1541123437800-1bb1317badc2?w=600&q=80', { zIndex: 1 })
    const ceramicBottles = makeImage(boardId, 690, 345, 240, 195, 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=500&q=80', { zIndex: 2 })
    const veneerLabel = makeNote(boardId, 915, 465, 155, 38, 'Bar top oak veneer finish', { backgroundColor: 'transparent', compact: true })

    els.push(lampImg, oakStool, stoolLabel, hemlock, oakVeneer, ceramicBottles, veneerLabel)

    els.push(makeLine(boardId, fabricBoard.id, corduroyImg.id, 'right', 'left', '#64748b'))
    els.push(makeLine(boardId, stoolLabel.id, oakStool.id, 'top', 'bottom', '#374151'))
    els.push(makeLine(boardId, veneerLabel.id, oakVeneer.id, 'top', 'bottom', '#374151'))

    return els
  },
}

// =====================================================================
// 4. Interior Design Product List
// =====================================================================
export const interiorProductListTemplate: BoardTemplate = {
  id: 'interior-product-list',
  title: 'Interior Design Product List',
  description: 'Furniture, tableware, bar supplies & lighting product links',
  category: 'Interior Design',
  headerColor: '#ffcb0f',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 25, 25, 225, 650, 'Furniture')
    els.push(col1)
    els.push(makeTodo(boardId, 0, 0, 205, 145, 'Furniture', [
      { id: 'ipl-f1', text: 'Babela Chair velveteen 44 Moss Green', done: true },
      { id: 'ipl-f2', text: '44 Moss Green', done: true, indent: 1 },
      { id: 'ipl-f3', text: '22 176 Table in American Oak', done: false },
      { id: 'ipl-f4', text: '6 W & B Bunker Chairs', done: false },
    ], { parentId: col1.id, order: 0 }))
    els.push(makeLink(boardId, 0, 0, 205, 200,
      'https://www.stylecraft.com.au/product/bunker-chair',
      'Willow & Blake bunker chair',
      'Stylecraft Furniture',
      'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=500&q=80',
      { parentId: col1.id, order: 1 }))
    els.push(makeLink(boardId, 0, 0, 205, 200,
      'https://www.stylecraft.com.au/product/babela-chair',
      'Babela Chair',
      'Stylecraft Furniture',
      'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=500&q=80',
      { parentId: col1.id, order: 2 }))

    const col2 = makeColumn(boardId, 265, 25, 225, 535, 'Tableware')
    els.push(col2)
    els.push(makeTodo(boardId, 0, 0, 205, 165, 'Tableware', [
      { id: 'ipl-t1', text: 'Amalfi 40 piece cutlery sets', done: false },
      { id: 'ipl-t2', text: 'Churchill Accents - Jasper', done: true },
      { id: 'ipl-t3', text: '80 large plates', done: true, indent: 1 },
      { id: 'ipl-t4', text: '100 small plates', done: false, indent: 1 },
      { id: 'ipl-t5', text: '80 coup bowls 182mm', done: true, indent: 1 },
    ], { parentId: col2.id, order: 0 }))
    els.push(makeLink(boardId, 0, 0, 205, 185,
      'https://www.chefshat.com.au/product/22',
      'Plate Coupe Blueberry',
      'Chefs Hat Tableware',
      'https://images.unsplash.com/photo-1584949091598-c31daaaa4aa9?w=500&q=80',
      { parentId: col2.id, order: 1 }))
    els.push(makeLink(boardId, 0, 0, 205, 110,
      'https://www.chefshat.com.au/product/21',
      'Plate Coupe Jasper Grey',
      'Homespun Accents, a modern and minimal derivative of the original design.',
      undefined,
      { parentId: col2.id, order: 2 }))

    const col3 = makeColumn(boardId, 505, 25, 225, 650, 'Bar supplies')
    els.push(col3)
    els.push(makeTodo(boardId, 0, 0, 205, 165, 'Bar supplies', [
      { id: 'ipl-b1', text: '120 Glass Highball 490ml', done: true },
      { id: 'ipl-b2', text: '120 Glass Cognac 300ml', done: true },
      { id: 'ipl-b3', text: '80 Glass Tumbler DOF 370ml', done: false },
      { id: 'ipl-b4', text: '80 Glass Coupe Cocktail 220ml', done: false },
      { id: 'ipl-b5', text: '80 Glass stem Bianco 350ml', done: false },
    ], { parentId: col3.id, order: 0 }))
    const tumblerLink = makeLink(boardId, 0, 0, 205, 290,
      'https://www.chefshat.com.au/product/19',
      'Glass tumbler 370ml',
      'An elegant 1920\'s-inspired collection, which brings the glamour of trendy American jazz.',
      'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=500&q=80',
      { parentId: col3.id, order: 1 })
    els.push(tumblerLink)
    els.push(makeLink(boardId, 0, 0, 205, 90,
      'https://www.chefshat.com.au/product/85',
      'Glass Stem Chianti',
      'Chefs Hat Glassware',
      undefined,
      { parentId: col3.id, order: 2 }))

    const pendantLink = makeLink(boardId, 755, 45, 315, 420,
      'https://www.light11.eu/andtradition/flowerpot-vp1-pendant-light.html',
      'FlowerPot VP1 Pendant Light',
      'Timeless Danish design',
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=600&q=80')
    const supernova = makeColor(boardId, 1035, 115, 115, 130, '#FFCB0F', 'Supernova', 2)
    const soniaNote = makeNote(boardId, 830, 480, 225, 105,
      '<div style="font-size:12px;"><strong>Sonia</strong> <span style="color:#6b7280;font-size:11px;">24 July 2025</span><p style="margin:4px 0;">We should also buy some moss green pendants to hang in the restrooms</p><span style="color:#4f46e5;font-size:11px;font-weight:600;">Reply</span></div>',
      { backgroundColor: '#f8fafc', zIndex: 2 })

    els.push(pendantLink, supernova, soniaNote)
    els.push(makeLine(boardId, supernova.id, pendantLink.id, 'left', 'right', '#1f2937'))

    return els
  },
}

export const ALL_INTERIOR_DESIGN_TEMPLATES: BoardTemplate[] = [
  interiorProjectPlanTemplate,
  interiorDesignBriefTemplate,
  interiorMoodboardTemplate,
  interiorProductListTemplate,
]
