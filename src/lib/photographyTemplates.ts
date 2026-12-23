import type {
  BoardElement,
  CanvasElement,
  ColumnElement,
  ConnectorAnchor,
  DocumentElement,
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
import { moodPhotographicTemplate } from './moodboardingTemplates'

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
  stroke = '#334155',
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
        strokeWidth: 1.8,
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

const GOOGLE_MAPS_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 190">
  <rect width="240" height="190" fill="#eef2f6"/>
  <path d="M0,120 L240,60 M40,0 L120,190 M150,0 L210,190" stroke="#ffffff" stroke-width="12"/>
  <path d="M20,170 L220,10" stroke="#fde68a" stroke-width="8"/>
  <rect x="18" y="16" width="110" height="24" rx="4" fill="#ffffff"/>
  <text x="28" y="32" font-family="Arial, sans-serif" font-size="11" fill="#0284c7">Open in Maps</text>
  <circle cx="118" cy="96" r="10" fill="#ef4444"/>
  <circle cx="118" cy="96" r="4" fill="#ffffff"/>
  <text x="120" y="176" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="14" fill="#6b7280">Google</text>
</svg>
`)

// =====================================================================
// 1. Photoshoot Plan
// =====================================================================
export const photoshootPlanTemplate: BoardTemplate = {
  id: 'photo-shoot-plan',
  title: 'Photoshoot Plan',
  description: 'Form Life chair photoshoot workflow, inspiration, gear list & final renders',
  category: 'Photography',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 20, 20, 225, 420, 'About the project')
    els.push(col1)
    els.push(makeNote(boardId, 0, 0, 205, 130,
      '<h4>Form Life photoshoot</h4><p>Form Life are launching a new line of beautiful high-end workplace seating that celebrates color and creativity. We\'ll be shooting the entire range with models at Red Studio.</p>',
      { parentId: col1.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 205, 68, 'Photoshoot Brief', '#f2a294', 'pen', { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 205, 110,
      '<h4>Key contact</h4><p><strong>Sharna Creevy</strong><br/>Creative Director: +33 (0)7 39 71 10 27<br/><span style="color:#ea580c;">sharna987@gmail.com</span></p>',
      { parentId: col1.id, order: 2 }))

    els.push(makeTodo(boardId, 20, 455, 225, 220, 'Workflow', [
      { id: 'psp-1', text: 'Briefing', done: false },
      { id: 'psp-2', text: 'Moodboard', done: false },
      { id: 'psp-3', text: 'Find location', done: false },
      { id: 'psp-4', text: 'Shot list', done: false },
      { id: 'psp-5', text: 'Book talent', done: false },
      { id: 'psp-6', text: 'The shoot', done: false },
      { id: 'psp-7', text: 'Send contact sheet to client', done: false },
      { id: 'psp-8', text: 'Retouch final images', done: false },
    ]))

    const col2 = makeColumn(boardId, 260, 20, 235, 575, 'Inspiration')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 215, 290, 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=500&q=80', {
      caption: 'Client comment: I\'d love to see strong, vibrant, warm colours that capture summer.',
      parentId: col2.id,
      order: 0,
    }))
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Moodboard', '#facc15', 'palette', { parentId: col2.id, order: 1 }))
    els.push(makeFile(boardId, 0, 0, 215, 68, 'Photo-style-examples.pdf', 'application/pdf', 1153433, { parentId: col2.id, order: 2 }))

    const col3 = makeColumn(boardId, 510, 20, 235, 345, 'The shoot')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 215, 115,
      '<h4>Saturday, Jan 14th (7:00am)</h4><p>We start dead on time, don\'t be late. The shoot will run until 11:00am.</p><p><strong>Red Studios</strong><br/>911 S Hill St, Los Angeles, CA</p>',
      { parentId: col3.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Shot List', '#f59e0b', 'list', { parentId: col3.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Call Sheet', '#64748b', 'user', { parentId: col3.id, order: 2 }))

    els.push(makeTodo(boardId, 510, 380, 235, 165, 'Gear list', [
      { id: 'psp-g1', text: 'Lighting', done: false },
      { id: 'psp-g2', text: 'Camera', done: false },
      { id: 'psp-g3', text: 'Laptop', done: false },
      { id: 'psp-g4', text: 'Props', done: false },
      { id: 'psp-g5', text: 'Backdrops', done: false },
    ]))

    const col4 = makeColumn(boardId, 760, 20, 235, 575, 'Final images')
    els.push(col4)
    els.push(makeImage(boardId, 0, 0, 215, 375, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=500&q=80', {
      caption: 'Final brochure cover',
      parentId: col4.id,
      order: 0,
    }))
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Contact Sheet', '#f87171', 'layout', { parentId: col4.id, order: 1 }))

    return els
  },
}

// =====================================================================
// 2. Photography (Moodboard)
// =====================================================================
export const photographyTemplate: BoardTemplate = {
  ...moodPhotographicTemplate,
  id: 'photo-moodboard',
  title: 'Photography',
  category: 'Photography',
}

// =====================================================================
// 3. Photoshoot Brief
// =====================================================================
export const photoshootBriefTemplate: BoardTemplate = {
  id: 'photo-brief',
  title: 'Photoshoot Brief',
  description: 'Client, product range, deliverables, target audience & reference chairs',
  category: 'Photography',
  headerColor: '#ea580c',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 20, 20, 205, 595, 'Client')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 185, 295, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&q=80', { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 185, 85,
      '<h4>Life Form Furniture</h4><ul><li>Founded 1972</li><li>Proudly independent</li></ul>',
      { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 185, 95,
      '<h4>Client contact</h4><p>James McFadden, Director<br/>+61 055 76 780<br/><span style="color:#ea580c;">james@life-form.design</span></p>',
      { parentId: col1.id, order: 2 }))

    const col2 = makeColumn(boardId, 240, 20, 205, 625, 'The product')
    els.push(col2)
    els.push(makeNote(boardId, 0, 0, 185, 115,
      '<p>Life Form are launching a new line of high-end workplace seating that celebrates color and creativity. Designed to be beautiful and striking without compromising comfort and functionality.</p>',
      { parentId: col2.id, order: 0 }))
    els.push(makeImage(boardId, 0, 0, 185, 295, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=500&q=80', { parentId: col2.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 185, 130,
      '<h4>Brand personality</h4><ul><li>Luxury</li><li>Colorful</li><li>Fun</li><li>Organic</li></ul>',
      { parentId: col2.id, order: 2 }))

    const col3 = makeColumn(boardId, 460, 20, 205, 455, 'Goals & deliverables')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 185, 175,
      '<h4>Goals</h4><p>Produce a beautiful catalogue of photographs to help promote the new range of seating.</p><p>The photos need to capture:</p><ul><li>The range of colors</li><li>The craftsmanship</li><li>Unique design details</li></ul>',
      { parentId: col3.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 185, 95, 'Deliverables:', [
      { id: 'pb-d1', text: '10 x product photographs (standalone)', done: false },
    ], { parentId: col3.id, order: 1 }))
    els.push(makeTodo(boardId, 0, 0, 185, 110, 'Due date:', [
      { id: 'pb-d2', text: 'Due date: (this is not flexible unfortunately—media has already been booked for this date).', done: false, dueDate: '2021-07-30' },
    ], { parentId: col3.id, order: 2 }))

    const col4 = makeColumn(boardId, 680, 20, 205, 560, 'Target audience')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 185, 185,
      '<p><strong>About them:</strong> Large companies that have a creative twist. They might be public spaces like museums and convention centres, or design or advertising studios.</p><p><strong>Looking for:</strong> office furniture that will help them create an inspiring place to work.</p><p><strong>Frustrated by:</strong> Lifeless uncomfortable furniture. They reject boring, bland workspaces.</p>',
      { parentId: col4.id, order: 0 }))
    els.push(makeImage(boardId, 0, 0, 185, 225, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&q=80', { parentId: col4.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 185, 65, 'Target audience', '#a855f7', 'user', { parentId: col4.id, order: 2 }))

    const col5 = makeColumn(boardId, 900, 20, 205, 575, 'Reference photos')
    els.push(col5)
    els.push(makeBoard(boardId, 0, 0, 185, 65, 'Moodboard', '#facc15', 'palette', { parentId: col5.id, order: 0 }))
    els.push(makeImage(boardId, 0, 0, 185, 185, 'https://images.unsplash.com/photo-1503602642458-232111445657?w=500&q=80', { parentId: col5.id, order: 1 }))
    els.push(makeImage(boardId, 0, 0, 185, 220, 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=500&q=80', { parentId: col5.id, order: 2 }))

    const soniaNote = makeNote(boardId, 1020, 305, 195, 100,
      '<div style="font-size:12px;"><strong>Sonia</strong> <span style="color:#6b7280;font-size:11px;">25 July 2025</span><p style="margin:4px 0;">These sample images are perfect. Should we flag any \'don\'ts\' for the shoot too?</p><span style="color:#4f46e5;font-size:11px;font-weight:600;">Reply</span></div>',
      { backgroundColor: '#f8fafc' })
    els.push(soniaNote)
    els.push(makeLine(boardId, soniaNote.id, col5.id, 'top', 'right', '#334155', 'curved'))

    return els
  },
}

// =====================================================================
// 4. Photoshoot Shot List
// =====================================================================
export const photoshootShotListTemplate: BoardTemplate = {
  id: 'photo-shot-list',
  title: 'Photoshoot Shot List',
  description: 'Chair shots vs Foyer shots with required angles, descriptions & lighting',
  category: 'Photography',
  headerColor: '#0f766e',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeHeading(boardId, 200, 15, 140, 35, 'Chair shots'))
    els.push(makeHeading(boardId, 710, 15, 140, 35, 'Foyer shots'))

    const col1 = makeColumn(boardId, 20, 60, 235, 560, 'Crown Chair')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 215, 145, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=500&q=80', { parentId: col1.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 215, 115, 'Shots required', [
      { id: 'psl-c1', text: 'Full front and rear', done: false },
      { id: 'psl-c2', text: 'Front and rear 3/4 (right side)', done: false },
      { id: 'psl-c3', text: 'Closeups of seat and leg finishes', done: false },
    ], { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 215, 105,
      '<h4>Description</h4><p>Colorful compositions that show off the chairs details. Patrice to appear seated and standing in stacked chair shots.</p>',
      { parentId: col1.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 215, 105,
      '<h4>Lighting &amp; backgrounds</h4><p>1 x key, 2 x fill and background lights. All shots on white and then again on stone coloured backdrop.</p>',
      { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 270, 60, 235, 550, 'Moda Chair')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 215, 145, 'https://images.unsplash.com/photo-1503602642458-232111445657?w=500&q=80', { parentId: col2.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 215, 95, 'Shots required', [
      { id: 'psl-m1', text: 'Full front and rear', done: false },
      { id: 'psl-m2', text: 'Chairs with matching table', done: false },
    ], { parentId: col2.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 215, 115,
      '<h4>Description</h4><p>Stark white background so the chairs details becomes the hero. Yiro to appear as if he\'s organizing chairs in staggered shots.</p>',
      { parentId: col2.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 215, 105,
      '<h4>Lighting &amp; backgrounds</h4><p>1 x key, 2 x fill and background lights. All shots on white and then again on pale blue coloured backdrop.</p>',
      { parentId: col2.id, order: 3 }))

    const col3 = makeColumn(boardId, 520, 60, 235, 555, 'Pastel Red Room')
    els.push(col3)
    els.push(makeImage(boardId, 0, 0, 215, 145, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&q=80', { parentId: col3.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 215, 115, 'Shots required', [
      { id: 'psl-p1', text: 'Lifestyle shots of models with a mixture of all 3 chairs', done: false },
      { id: 'psl-p2', text: 'Models interacting with one another around chairs and room', done: false },
    ], { parentId: col3.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 215, 105,
      '<h4>Description</h4><p>Models dressed to match the backdrop colors. Shots with them interacting with the chairs and surrounding props.</p>',
      { parentId: col3.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 215, 105,
      '<h4>Lighting &amp; backgrounds</h4><p>1 x key, 3 x fill, 2 x background lights. Include props where possible out of focus</p>',
      { parentId: col3.id, order: 3 }))

    const col4 = makeColumn(boardId, 770, 60, 235, 540, 'White Office')
    els.push(col4)
    els.push(makeImage(boardId, 0, 0, 215, 145, 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=500&q=80', { parentId: col4.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 215, 95, 'Shots required', [
      { id: 'psl-w1', text: 'Lifestyle shots of models with a mixture of all 3 chairs', done: false },
    ], { parentId: col4.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 215, 105,
      '<h4>Description</h4><p>Models dressed in dark neutral outfits. Include office props: briefcases, laptops, notebooks.</p>',
      { parentId: col4.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 215, 105,
      '<h4>Lighting &amp; backgrounds</h4><p>2 x key, 2 x fill, 2 x background lights. Include the stairwell and lift door. Include models in both backgrounds</p>',
      { parentId: col4.id, order: 3 }))

    return els
  },
}

// =====================================================================
// 5. Photoshoot Call Sheet
// =====================================================================
export const photoshootCallSheetTemplate: BoardTemplate = {
  id: 'photo-call-sheet',
  title: 'Photoshoot Call Sheet',
  description: 'Project overview, Red Studios map, talent/crew contacts & timed schedule',
  category: 'Photography',
  headerColor: '#0284c7',
  iconName: 'Calendar',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 20, 20, 235, 625, 'The project')
    els.push(col1)
    els.push(makeNote(boardId, 0, 0, 215, 125,
      '<h4>Form Life photoshoot</h4><p>Life Form are launching a new line of beautiful high-end workplace seating that celebrates color and creativity. We\'ll be shooting the entire range with models at Red Studio.</p>',
      { parentId: col1.id, order: 0 }))
    els.push(makeImage(boardId, 0, 0, 215, 215, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=500&q=80', { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 215, 95,
      '<h4>Key contact</h4><p><strong>Sharna Creevy - 8.00am</strong><br/>+33 (0)7 39 71 10 27<br/><span style="color:#ea580c;">sharna987@gmail.com</span></p>',
      { parentId: col1.id, order: 2 }))
    els.push(makeBoard(boardId, 0, 0, 215, 65, 'Photography brief', '#65a30d', 'camera', { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 270, 20, 235, 580, 'Location')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 215, 225, 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=500&q=80', {
      caption: 'Red Studios — 911 S Hill, Los Angeles, CA · There\'s free parking at the end of the laneway.',
      parentId: col2.id,
      order: 0,
    }))
    els.push(makeLink(boardId, 0, 0, 215, 230,
      'https://goo.gl/maps/m1WhufQNqCQnu8',
      'View on Google Maps',
      'Red Studios, 911 S Hill St, Los Angeles',
      GOOGLE_MAPS_SVG,
      { parentId: col2.id, order: 1 }))

    const col3 = makeColumn(boardId, 520, 20, 235, 540, 'Talent / Crew')
    els.push(col3)
    els.push(makeBoard(boardId, 0, 0, 215, 65, 'Patrice Marco - Model', '#94a3b8', 'user', { parentId: col3.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 215, 65, 'Yiro Kaneko - Model', '#64748b', 'user', { parentId: col3.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 215, 145,
      '<h4>Stylist</h4><p>Zach Barron - 8.00am<br/><span style="color:#ea580c;">zachbarron@gmail.com</span></p><h4>Make-up &amp; Hair</h4><p>Paul Allen - 8.30am<br/><span style="color:#ea580c;">paulshairworld@btinternet.com</span></p>',
      { parentId: col3.id, order: 2 }))
    els.push(makeTodo(boardId, 0, 0, 215, 130, 'Equipment checklist', [
      { id: 'pcs-e1', text: 'Camera Bag', done: false },
      { id: 'pcs-e2', text: 'Lighting', done: false },
      { id: 'pcs-e3', text: 'Backdrops', done: false },
      { id: 'pcs-e4', text: 'Tripod', done: false },
    ], { parentId: col3.id, order: 3 }))

    const col4 = makeColumn(boardId, 770, 20, 235, 575, 'Schedule')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 215, 75,
      '<h4>General crew call: 8:00am</h4><p>Saturday, Sept 14, 2021</p>',
      { parentId: col4.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 215, 420,
      '<p><strong>8.00am - Load in</strong><br/>Meet at Red Studio. We\'ll have breakfast together, GF and vegan options available.</p><p><strong>9.30am - General product shoot</strong><br/>We\'ll shoot the new range in the studio with models.</p><p><strong>12.30pm - Meal break</strong><br/>We\'re having Italian food with vegan options.</p><p><strong>1.00pm - Talent shots: Patrice &amp; Yiro</strong><br/>We\'ll be shooting in the lobby and then moving back into the studio.</p><p><strong>2.40pm - Wrap models</strong></p><p><strong>3.30pm - Wrap shoot</strong></p>',
      { parentId: col4.id, order: 1 }))

    return els
  },
}

// =====================================================================
// 6. Model Brief
// =====================================================================
export const modelBriefTemplate: BoardTemplate = {
  id: 'photo-model-brief',
  title: 'Model Brief',
  description: 'Amelia & Georgia location photoshoot brief, model requirements & shot list',
  category: 'Photography',
  headerColor: '#d97706',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 20, 20, 205, 595, 'Client')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 185, 130, 'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400&q=80', {
      caption: 'Amelia & Georgia',
      parentId: col1.id,
      order: 0,
    }))
    els.push(makeNote(boardId, 0, 0, 185, 130,
      '<h4>Amelia &amp; Georgia</h4><p>Founded in 2014 by sisters designer duo, Amelia &amp; Georgia is an ethically produced, sustainable linen clothing, resort wear designed and made in Australia.</p>',
      { parentId: col1.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 185, 125,
      '<h4>Campaign</h4><p>Launch of the Spring/Summer collection featuring a cool blues and neutral tones to suggest expansive skies and adventure, with a hint of glamor suitable for a balmy evening.</p>',
      { parentId: col1.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 185, 115,
      '<h4>Brand attributes</h4><ul><li>Ethical</li><li>Quality</li><li>Crafted</li><li>Effortless</li></ul>',
      { parentId: col1.id, order: 3 }))

    const col2 = makeColumn(boardId, 240, 20, 205, 425, 'Location')
    els.push(col2)
    els.push(makeImage(boardId, 0, 0, 185, 135, 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=500&q=80', { parentId: col2.id, order: 0 }))
    els.push(makeLink(boardId, 0, 0, 185, 130,
      'https://www.cactuscountry.com.au/blog',
      'BLOG | Australia | Cactus Country',
      'Cactus Country is Australia\'s largest public Cactus Collection.',
      undefined,
      { parentId: col2.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 185, 75,
      '<h4>Address</h4><p>4986 Murray Valley Hwy<br/>Strathmerton, VIC 3641</p>',
      { parentId: col2.id, order: 2 }))

    const col3 = makeColumn(boardId, 460, 20, 205, 490, 'Model details')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 185, 165,
      '<p>Ideally an experienced model who has done location photoshoots with a variety of looks.</p><ul><li>Height 175-180cm</li><li>Dress size 6/8</li><li>Medium-long blonde, highlighted or chestnut hair</li><li>Tanned skin</li></ul>',
      { parentId: col3.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 185, 175, 'Shot list', [
      { id: 'pmb-1', text: 'Variety of portraits to show accessories including rings, necklaces and headwear', done: false },
      { id: 'pmb-2', text: 'Standing poses for daytime and evening looks', done: false },
      { id: 'pmb-3', text: 'Three-quarters pose for several looks', done: false },
      { id: 'pmb-4', text: 'Seated poses for several looks', done: false },
    ], { parentId: col3.id, order: 1 }))
    els.push(makeFile(boardId, 0, 0, 185, 65, 'Images.pdf', 'application/pdf', 13631488, { parentId: col3.id, order: 2 }))

    els.push(makeImage(boardId, 680, 20, 265, 225, 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&q=80'))
    els.push(makeImage(boardId, 680, 260, 210, 175, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&q=80'))
    els.push(makeImage(boardId, 960, 45, 175, 290, 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=500&q=80'))
    els.push(makeImage(boardId, 905, 195, 185, 315, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&q=80', { zIndex: 2 }))
    els.push(makeImage(boardId, 1105, 340, 105, 155, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&q=80'))

    return els
  },
}

// =====================================================================
// 7. Photography Contact Sheet
// =====================================================================
export const photographyContactSheetTemplate: BoardTemplate = {
  id: 'photo-contact-sheet',
  title: 'Photography Contact Sheet',
  description: 'Studio chair contact sheet grid for client selects & retouching PDF',
  category: 'Photography',
  headerColor: '#f87171',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const photos = [
      { x: 15, y: 15, w: 185, h: 195, url: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=500&q=80' },
      { x: 210, y: 15, w: 165, h: 195, url: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=400&q=80' },
      { x: 385, y: 15, w: 365, h: 195, url: 'https://images.unsplash.com/photo-1503602642458-232111445657?w=600&q=80' },
      { x: 760, y: 15, w: 175, h: 195, url: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=400&q=80' },
      { x: 15, y: 220, w: 165, h: 195, url: 'https://images.unsplash.com/photo-1519947486511-46149fa0a254?w=400&q=80' },
      { x: 190, y: 220, w: 360, h: 195, url: 'https://images.unsplash.com/photo-1540574163026-643ea20ade25?w=600&q=80' },
      { x: 560, y: 220, w: 190, h: 195, url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&q=80' },
      { x: 760, y: 220, w: 175, h: 195, url: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=400&q=80' },
      { x: 15, y: 425, w: 165, h: 195, url: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=400&q=80' },
      { x: 190, y: 425, w: 360, h: 195, url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&q=80' },
      { x: 560, y: 425, w: 375, h: 195, url: 'https://images.unsplash.com/photo-1503602642458-232111445657?w=600&q=80' },
    ]
    photos.forEach((p) => {
      els.push(makeImage(boardId, p.x, p.y, p.w, p.h, p.url))
    })

    els.push(makeFile(boardId, 980, 95, 130, 125, 'Final-retouched-images.pdf', 'application/pdf', 1153433))

    return els
  },
}

// =====================================================================
// 8. Photography Workflow
// =====================================================================
export const photographyWorkflowTemplate: BoardTemplate = {
  id: 'photo-workflow',
  title: 'Photography Workflow',
  description: '6-stage client photography pipeline from Brief completed to Cleanup',
  category: 'Photography',
  headerColor: '#3b82f6',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const c1 = makeColumn(boardId, 15, 25, 165, 145, 'Brief completed')
    els.push(c1)
    els.push(makeBoard(boardId, 0, 0, 145, 65, 'Photoshoot brief', '#475569', 'camera', { parentId: c1.id, order: 0 }))

    const wfNote = makeNote(boardId, 15, 200, 165, 175,
      '<h4>Workflow</h4><ol><li><strong>New enquiry:</strong> Drag out new brief template and populate with client info. Add key dates to calendar.</li><li><strong>Servicing:</strong> Duplicate this board and complete tasks as required.</li><li><strong>Archive:</strong> Once job is complete, add this board to projects archive.</li></ol>')
    els.push(wfNote)
    els.push(makeLine(boardId, wfNote.id, c1.id, 'top', 'bottom', '#84cc16'))
    els.push(makeImage(boardId, 15, 405, 275, 215, 'https://images.unsplash.com/photo-1519741497674-611481863552?w=500&q=80'))

    const c2 = makeColumn(boardId, 195, 25, 165, 320, 'Session planning')
    els.push(c2)
    els.push(makeBoard(boardId, 0, 0, 145, 65, 'Wedding shoot plan', '#0284c7', 'list', { parentId: c2.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 145, 180, 'Tasks', [
      { id: 'pw-1', text: 'Send questionnaire', done: true },
      { id: 'pw-2', text: 'Session deposit paid', done: true },
      { id: 'pw-3', text: 'Confirmation email sent', done: true },
      { id: 'pw-4', text: 'Complete photoshoot planning board', done: false, dueDate: '2026-11-20', tag: { label: '@Sonia E', color: '#3b82f6' } },
      { id: 'pw-5', text: '2 week out email', done: true },
      { id: 'pw-6', text: '1 week out email', done: false, dueDate: '2026-11-27' },
    ], { parentId: c2.id, order: 1 }))

    const c3 = makeColumn(boardId, 375, 25, 165, 455, 'Session completed')
    els.push(c3)
    els.push(makeTodo(boardId, 0, 0, 145, 115, 'Checklist', [
      { id: 'pw-s1', text: 'Session complete', done: false },
      { id: 'pw-s2', text: 'Shoot paid in full', done: false },
      { id: 'pw-s3', text: 'Backup images to SSD', done: false },
      { id: 'pw-s4', text: 'Thank you note', done: false },
    ], { parentId: c3.id, order: 0 }))
    els.push(makeDocument(boardId, 0, 0, 145, 240, 'Cher ____',
      '<p>Juste un petit mot pour vous remercier de m\'avoir choisi pour votre dernier photoshoot.</p><p>Mon entreprise prospère grâce à des clients fidèles tels que vous.</p><p>N\'hésitez pas à nous contacter si vous avez d\'autres projets à venir qui pourraient vous convenir.</p><p>Meilleurs vœux.</p>',
      { parentId: c3.id, order: 1 }))

    const c4 = makeColumn(boardId, 555, 25, 165, 310, 'Edit')
    els.push(c4)
    els.push(makeTodo(boardId, 0, 0, 145, 240, 'Edit', [
      { id: 'pw-e1', text: 'Photoshop edits', done: false },
      { id: 'pw-e2', text: 'Light room edits', done: false },
      { id: 'pw-e3', text: 'BW images', done: false },
      { id: 'pw-e4', text: 'Sneak peak posted', done: false },
      { id: 'pw-e5', text: 'Facebook linked', done: false },
      { id: 'pw-e6', text: 'Email link', done: false },
      { id: 'pw-e7', text: 'Web ready conversions', done: false },
      { id: 'pw-e8', text: 'Backup to SSD', done: false },
      { id: 'pw-e9', text: 'Upload gallery', done: false },
      { id: 'pw-e10', text: 'Email gallery', done: false },
      { id: 'pw-e11', text: 'Call client', done: false },
    ], { parentId: c4.id, order: 0 }))

    const c5 = makeColumn(boardId, 735, 25, 165, 310, 'Orders')
    els.push(c5)
    els.push(makeTodo(boardId, 0, 0, 145, 240, 'Orders', [
      { id: 'pw-o1', text: 'Order received', done: false },
      { id: 'pw-o2', text: 'Invoice', done: false },
      { id: 'pw-o3', text: 'Payment received', done: false },
      { id: 'pw-o4', text: 'Payment cleared', done: false },
      { id: 'pw-o5', text: 'Create custom products', done: false },
      { id: 'pw-o6', text: 'Client approval', done: false },
      { id: 'pw-o7', text: 'Place order', done: false },
      { id: 'pw-o8', text: 'Package order', done: false },
      { id: 'pw-o9', text: 'Write thank you', done: false },
      { id: 'pw-o10', text: 'Ship', done: false },
      { id: 'pw-o11', text: 'Conf. email', done: false },
    ], { parentId: c5.id, order: 0 }))

    const c6 = makeColumn(boardId, 915, 25, 165, 220, 'Cleanup')
    els.push(c6)
    els.push(makeTodo(boardId, 0, 0, 145, 155, 'Cleanup', [
      { id: 'pw-cl1', text: 'Delete psd / files', done: false },
      { id: 'pw-cl2', text: 'Delete gallery files', done: false },
      { id: 'pw-cl3', text: 'Move to archive', done: false },
      { id: 'pw-cl4', text: 'Client follow-up', done: false },
      { id: 'pw-cl5', text: 'Feedback form', done: false },
      { id: 'pw-cl6', text: 'Referral cards shipped', done: false },
    ], { parentId: c6.id, order: 0 }))

    for (const [a, b] of [[c1, c2], [c2, c3], [c3, c4], [c4, c5], [c5, c6]]) {
      els.push(makeLine(boardId, a.id, b.id, 'right', 'left', '#475569'))
    }

    return els
  },
}

// =====================================================================
// 9. Travel Photography Plan
// =====================================================================
export const travelPhotographyPlanTemplate: BoardTemplate = {
  id: 'photo-travel-plan',
  title: 'Travel Photography Plan',
  description: 'Japan photography trip overview, gear checklist, Tokyo/Fuji spots & food list',
  category: 'Photography',
  headerColor: '#0284c7',
  iconName: 'Calendar',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 15, 15, 200, 650, 'Trip Overview', '#38bdf8')
    els.push(col1)
    els.push(makeNote(boardId, 0, 0, 180, 75,
      '<p><strong>Dates:</strong> October 28th - November 18th<br/><strong>Locations:</strong> Tokyo, Fuji, Kyoto, Osaka<br/><strong>Purpose:</strong> Work &amp; Play</p>',
      { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 180, 125,
      `<h4 style="text-align:center;">General timeline</h4>
      <table style="width:100%;font-size:10.5px;border-collapse:collapse;">
        <thead><tr style="background:#cbd5e1;"><th style="text-align:left;padding:3px;">Location</th><th style="text-align:left;padding:3px;">Dates</th></tr></thead>
        <tbody>
          <tr><td style="padding:2.5px;">Tokyo</td><td>Oct 28 - Nov 4</td></tr>
          <tr><td style="padding:2.5px;">Fuji</td><td>Nov 4 - 6</td></tr>
          <tr><td style="padding:2.5px;">Kansai</td><td>Nov 6 - 12</td></tr>
          <tr><td style="padding:2.5px;">Tokyo</td><td>Nov 12 - 18</td></tr>
        </tbody>
      </table>`,
      { parentId: col1.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 180, 62, 'Trip Timeline', '#d6a59e', 'calendar', { parentId: col1.id, order: 2 }))
    els.push(makeNote(boardId, 0, 0, 180, 175,
      '<h4>Transport Details</h4><p><strong>Sean - Bali to Tokyo</strong><br/>TG432 16:10</p><p><strong>Mindy - Bangkok to Tokyo</strong><br/>QR959 09:10</p><p><strong>Fuji Excursion Train</strong><br/>Shinjuku to Kawaguchiko 9:30am</p><p><strong>Sekitori Bus to Mishima</strong><br/>From Kawaguchiko station - 9:20am</p><p><strong>Sean - Tokyo Narita to Bangkok</strong><br/>XJ603 12:10pm</p>',
      { parentId: col1.id, order: 3 }))
    els.push(makeNote(boardId, 0, 0, 180, 145,
      '<h4>Accommodation</h4><p><strong>Tokyo Ambassador Hotel</strong><br/>October 28 - 31</p><p><strong>Tokyo AirBnB</strong><br/>October 31 - Nov 4</p><p><strong>Megu Fuji 2021</strong><br/>Nov 4 - 6</p><p><strong>CEN Hotel Tokyo</strong><br/>Nov 12 - 18</p>',
      { parentId: col1.id, order: 4 }))

    const col2 = makeColumn(boardId, 230, 15, 200, 415, 'Inspiration', '#78716c')
    els.push(col2)
    els.push(makeBoard(boardId, 0, 0, 180, 62, 'Mood Board', '#64748b', 'palette', { parentId: col2.id, order: 0 }))
    els.push(makeImage(boardId, 0, 0, 180, 205, 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=500&q=80', {
      caption: 'Deep color, film, cinematic, dynamic, soft, authentic.',
      parentId: col2.id,
      order: 1,
    }))

    const colLoc = makeColumn(boardId, 230, 445, 200, 215, 'Locations')
    els.push(colLoc)
    els.push(makeLink(boardId, 0, 0, 180, 145,
      'https://www.google.com/maps',
      'Tokyo Photography Locations/Camera Shops',
      'Google My Maps',
      GOOGLE_MAPS_SVG,
      { parentId: colLoc.id, order: 0 }))

    const col3 = makeColumn(boardId, 445, 15, 200, 325, 'Checklists', '#78350f')
    els.push(col3)
    els.push(makeTodo(boardId, 0, 0, 180, 125, 'Gear to Pack', [
      { id: 'tp-g1', text: 'Sony A7IV', done: false },
      { id: 'tp-g2', text: 'Konica Hexar RF', done: false },
      { id: 'tp-g3', text: 'Portra 400 x8 rolls', done: false },
      { id: 'tp-g4', text: 'Fuji X100vi', done: false },
      { id: 'tp-g5', text: 'Audio equipment (Rode gear)', done: false },
      { id: 'tp-g6', text: 'Tripod', done: false },
    ], { parentId: col3.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 180, 120, 'To Do', [
      { id: 'tp-t1', text: 'Book Disneyland hotel', done: false },
      { id: 'tp-t2', text: 'Book Tokyo Airbnb', done: false },
      { id: 'tp-t3', text: 'Book train from Tokyo to Fuji', done: false },
      { id: 'tp-t4', text: 'Book Fuji Hotel', done: false },
      { id: 'tp-t5', text: 'Book flight back to Bangkok', done: false },
    ], { parentId: col3.id, order: 1 }))

    const colFood = makeColumn(boardId, 445, 355, 200, 210, 'Must Eat Foods', '#0284c7')
    els.push(colFood)
    els.push(makeNote(boardId, 0, 0, 180, 145,
      '<ul><li>Ichiran Ramen</li><li>Yakiniku</li><li>Sake tasting</li><li>Yakitori</li><li>Oden</li><li>Dorayaki</li><li>7/11 cookies</li></ul>',
      { parentId: colFood.id, order: 0 }))

    const col4 = makeColumn(boardId, 660, 15, 205, 315, 'Tokyo Activities')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 185, 245,
      '<ul><li>Disneyland + Disneysea (first 2 days)</li><li>Second hand shopping Shimokitazawa/Koenji</li><li>Camera stores (see map - lots in Nakano and cheaper than Shinjuku)</li><li>Second hand watch shops (Nakano is the way)</li><li>Nakano for photography, side streets around sunset/dark</li><li>Team Labs Borderless</li><li>Tokyo Skytower</li><li>Akihabara after dark</li><li>Harajuku side streets</li><li>Meetup with Lu and shoot around Ueno</li></ul>',
      { parentId: col4.id, order: 0 }))

    const colFuji = makeColumn(boardId, 660, 345, 205, 265, 'Fuji Activities', '#334155')
    els.push(colFuji)
    els.push(makeNote(boardId, 0, 0, 185, 195,
      '<ul><li>Scenic boat ride</li><li>Onsen</li><li>Bike Rental</li><li>Waterfront photography</li><li>Downtown viewpoint of Fuji (explore to find unique perspectives)</li><li>Yakiniku restaurant (near hotel)</li><li>Side streets - lots of interest in Kawaguchiko</li><li>Cheesecake shop</li></ul>',
      { parentId: colFuji.id, order: 0 }))

    els.push(makeImage(boardId, 880, 15, 205, 225, 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=500&q=80'))
    els.push(makeImage(boardId, 880, 250, 205, 155, 'https://images.unsplash.com/photo-1536098561742-ca998e48cbcc?w=500&q=80'))
    els.push(makeImage(boardId, 880, 415, 205, 225, 'https://images.unsplash.com/photo-1490806843957-31f4c9a91c65?w=500&q=80'))

    return els
  },
}

export const ALL_PHOTOGRAPHY_TEMPLATES: BoardTemplate[] = [
  photoshootPlanTemplate,
  photographyTemplate,
  photoshootBriefTemplate,
  photoshootShotListTemplate,
  photoshootCallSheetTemplate,
  modelBriefTemplate,
  photographyContactSheetTemplate,
  photographyWorkflowTemplate,
  travelPhotographyPlanTemplate,
]
