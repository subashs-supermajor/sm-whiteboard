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
  NoteElement,
  TodoElement,
  TodoTask,
} from '@/types/elements'
import type { BoardTemplate } from './boardTemplates'
import { customerPersonaTemplate } from './managementStrategyTemplates'

function makeDrawDivider(
  boardId: string,
  x: number,
  y: number,
  length: number,
  orientation: 'vertical' | 'horizontal',
  strokeColor = '#64748b'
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

function makeLine(
  boardId: string,
  sourceId: string,
  targetId: string,
  sourceAnchor: ConnectorAnchor,
  targetAnchor: ConnectorAnchor,
  stroke = '#334155',
  arrowEnd = true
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
        arrowEnd,
      },
    },
  }
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

const PRODUCT_ICON_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 155">
  <rect width="220" height="155" fill="#edeff5"/>
  <circle cx="110" cy="78" r="46" fill="#6c5ce7"/>
  <rect x="92" y="60" width="36" height="36" rx="5" fill="#ffffff"/>
  <rect x="96" y="66" width="28" height="6" rx="1" fill="#6c5ce7"/>
</svg>
`)

const MOBILE_UI_MOCKUP_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 230">
  <rect width="400" height="230" fill="#5856d6"/>
  <rect x="52" y="18" width="118" height="194" rx="8" fill="#ffffff"/>
  <rect x="52" y="18" width="118" height="28" rx="4" fill="#fb923c"/>
  <text x="111" y="36" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" font-weight="700" fill="#ffffff">MasterCard Course</text>
  <rect x="62" y="54" width="98" height="44" rx="4" fill="#f1f5f9"/>
  <circle cx="72" cy="118" r="8" fill="#64748b"/>
  <circle cx="86" cy="118" r="8" fill="#94a3b8"/>
  <circle cx="100" cy="118" r="8" fill="#1e293b"/>
  <rect x="64" y="182" width="42" height="18" rx="4" fill="#f1f5f9"/>
  <rect x="114" y="182" width="42" height="18" rx="4" fill="#4f46e5"/>

  <rect x="230" y="18" width="118" height="194" rx="8" fill="#ffffff"/>
  <rect x="230" y="18" width="118" height="28" rx="4" fill="#1e1b4b"/>
  <text x="289" y="36" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" font-weight="700" fill="#ffffff">Morning Sarah</text>
  <rect x="242" y="66" width="94" height="26" rx="4" fill="#eff6ff"/>
  <rect x="242" y="102" width="94" height="32" rx="4" fill="#fff7ed"/>
  <rect x="242" y="148" width="94" height="24" rx="4" fill="#fefce8"/>
  <circle cx="326" cy="192" r="10" fill="#1e1b4b"/>
</svg>
`)

const JOURNEY_STAGE_1_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220">
  <rect width="200" height="220" fill="#1d8cf8"/>
  <text x="14" y="24" font-family="Arial, sans-serif" font-size="10" fill="#ffffff">Card number</text>
  <rect x="14" y="32" width="172" height="28" rx="3" fill="#ffffff"/>
  <text x="22" y="50" font-family="Arial, sans-serif" font-size="10" fill="#334155">5409</text>
  <text x="14" y="82" font-family="Arial, sans-serif" font-size="10" fill="#ffffff">Expiry date</text>
  <text x="108" y="82" font-family="Arial, sans-serif" font-size="10" fill="#ffffff">Security Code</text>
  <rect x="14" y="90" width="82" height="28" rx="3" fill="#ffffff"/>
  <rect x="108" y="90" width="78" height="28" rx="3" fill="#ffffff"/>
  <text x="100" y="145" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" fill="#e0f2fe">This information is kept encrypted</text>
  <rect x="14" y="168" width="172" height="34" rx="4" fill="#9ae66e"/>
  <text x="100" y="189" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="12" fill="#ffffff">PAY $318.00</text>
</svg>
`)

const JOURNEY_STAGE_2_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 185">
  <rect width="200" height="185" fill="#22c3f3"/>
  <text x="100" y="24" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="10" fill="#ffffff">PAYMENTS METHODS</text>
  <rect x="14" y="36" width="172" height="36" rx="3" fill="#0369a1"/>
  <text x="26" y="59" font-family="Arial, sans-serif" font-weight="700" font-size="15" fill="#ffffff">$ 320.00</text>
  <rect x="142" y="42" width="38" height="24" rx="3" fill="#0284c7"/>
  <text x="161" y="58" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" fill="#ffffff">Save</text>
  <text x="100" y="94" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#ffffff">We Accept</text>
  <rect x="14" y="132" width="172" height="34" rx="3" fill="#ffffff"/>
</svg>
`)

const JOURNEY_STAGE_3_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120">
  <rect width="200" height="120" fill="#22c3f3"/>
  <text x="100" y="36" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" fill="#ffffff">We Accept</text>
  <rect x="20" y="60" width="34" height="22" rx="2" fill="#facc15"/>
  <rect x="62" y="60" width="34" height="22" rx="2" fill="#fb923c"/>
  <rect x="104" y="60" width="34" height="22" rx="2" fill="#93c5fd"/>
  <rect x="146" y="60" width="34" height="22" rx="2" fill="#fde047"/>
</svg>
`)

const JOURNEY_STAGE_4_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
  <rect width="200" height="140" fill="#22c3f3"/>
  <text x="100" y="24" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="10" fill="#ffffff">PAYMENTS METHODS</text>
  <rect x="14" y="38" width="172" height="42" rx="4" fill="#67e8f9"/>
  <text x="24" y="56" font-family="Arial, sans-serif" font-size="8" fill="#ffffff">Payment amount to</text>
  <text x="24" y="68" font-family="Arial, sans-serif" font-size="8" fill="#ffffff">be paid in advance.</text>
  <text x="176" y="64" text-anchor="end" font-family="Arial, sans-serif" font-weight="700" font-size="14" fill="#ffffff">$318.00</text>
  <text x="100" y="102" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" fill="#ffffff">We Accept</text>
</svg>
`)

const MUSICPLACE_APP_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e5c1cd"/>
      <stop offset="100%" stop-color="#f8fafc"/>
    </linearGradient>
  </defs>
  <rect width="200" height="280" fill="url(#bg)"/>
  <text x="100" y="42" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="#ffffff">MusicPlace</text>
  <rect x="65" y="54" width="70" height="20" rx="4" fill="#b96d83"/>
  <text x="100" y="68" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" fill="#ffffff">App Store</text>
  <rect x="34" y="92" width="132" height="188" rx="16" fill="#ffffff"/>
  <text x="100" y="114" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" fill="#334155">Flume</text>
  <rect x="48" y="128" width="104" height="70" rx="4" fill="#38bdf8"/>
  <circle cx="144" cy="198" r="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
  <polygon points="141,193 141,203 149,198" fill="#38bdf8"/>
  <text x="52" y="218" font-family="Arial, sans-serif" font-weight="700" font-size="10" fill="#1e293b">Skin</text>
  <text x="52" y="246" font-family="Arial, sans-serif" font-size="8" fill="#64748b">1. Say It (Illenium remix)</text>
  <text x="52" y="262" font-family="Arial, sans-serif" font-size="8" fill="#64748b">2. Never be like you</text>
</svg>
`)

// =====================================================================
// 1. Product Hub
// =====================================================================
export const productHubTemplate: BoardTemplate = {
  id: 'pm-product-hub',
  title: 'Product Hub',
  description: 'Central product management hub with vision, roadmap, design briefs, docs & tasks',
  category: 'Product Management',
  headerColor: '#2563eb',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 15, 15, 225, 615, 'About the product')
    const col2 = makeColumn(boardId, 260, 15, 225, 325, 'Product roadmap')
    const col3 = makeColumn(boardId, 505, 15, 225, 325, 'Product design briefs')
    const col4 = makeColumn(boardId, 750, 15, 225, 245, 'Documentation')
    els.push(col1, col2, col3, col4)

    // Column 1: About the product
    els.push(
      makeImage(boardId, 0, 0, 205, 145, PRODUCT_ICON_SVG, {
        parentId: col1.id,
        order: 0,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Value proposition', '#8b80d8', 'Sparkles', {
        parentId: col1.id,
        order: 1,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Target Audience', '#65c425', 'Users', {
        parentId: col1.id,
        order: 2,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Competitor Analysis', '#e6c2a3', 'Scale', {
        parentId: col1.id,
        order: 3,
      }),
      makeFile(
        boardId,
        0,
        0,
        205,
        80,
        'Original product vision.pdf',
        'application/pdf',
        4096,
        { parentId: col1.id, order: 4 }
      )
    )

    // Column 2: Product roadmap
    els.push(
      makeBoard(boardId, 0, 0, 205, 80, 'Current release plan', '#a3b1a8', 'Calendar', {
        parentId: col2.id,
        order: 0,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Product roadmap', '#e57373', 'Map', {
        parentId: col2.id,
        order: 1,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Backlog of ideas', '#6366f1', 'List', {
        parentId: col2.id,
        order: 2,
      })
    )

    // Column 3: Product design briefs
    els.push(
      makeBoard(boardId, 0, 0, 205, 80, 'Calendar picker (Joanna)', '#8b80d8', 'Calendar', {
        parentId: col3.id,
        order: 0,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'API integration (Simon)', '#a3e685', 'RefreshCw', {
        parentId: col3.id,
        order: 1,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Timezone update (Jerry)', '#e6c2a3', 'Clock', {
        parentId: col3.id,
        order: 2,
      })
    )

    // Column 4: Documentation
    els.push(
      makeFile(boardId, 0, 0, 205, 80, 'API documentation.pdf', 'application/pdf', 4096, {
        parentId: col4.id,
        order: 0,
      }),
      makeFile(boardId, 0, 0, 205, 80, 'Help Center.pdf', 'application/pdf', 4096, {
        parentId: col4.id,
        order: 1,
      })
    )

    // Bottom center mockup & bottom right Upcoming tasks
    els.push(
      makeImage(boardId, 310, 390, 410, 235, MOBILE_UI_MOCKUP_SVG),
      makeTodo(boardId, 750, 475, 225, 145, 'Upcoming tasks', [
        { id: gid('task'), text: 'Update the roadmap', done: false },
        { id: gid('task'), text: 'Distribute to team for feedback', done: false },
        {
          id: gid('task'),
          text: 'Present at company update meeting',
          done: false,
          dueDate: '2020-08-26',
        },
      ])
    )

    return els
  },
}

// =====================================================================
// 2. Customer Journey Map
// =====================================================================
export const customerJourneyMapTemplate: BoardTemplate = {
  id: 'pm-customer-journey-map',
  title: 'Customer Journey Map',
  description: 'Step-by-step customer upgrade and billing journey with persona & drop-off insights',
  category: 'Product Management',
  headerColor: '#0284c7',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    // Left Column: About the customer
    const colCustomer = makeColumn(boardId, 15, 15, 185, 615, 'About the customer')
    els.push(colCustomer)

    els.push(
      makeImage(
        boardId,
        0,
        0,
        165,
        150,
        'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80',
        { parentId: colCustomer.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        165,
        280,
        '**Melissa**\n\nAge: 21\nOccupation: Student\nLocation: Melbourne\n\n**Description**\n\nMelissa has recently moved to Australia from the UK. She uses the free version and has finally decided to investigate Premium. Since she\'s not yet set up an Australian bank account, and the only payment method available to her is a UK bank account.',
        { parentId: colCustomer.id, order: 1 }
      ),
      makeNote(
        boardId,
        0,
        0,
        165,
        105,
        '*"I\'ve used Spotify for a long time but put-off upgrading to Premium. The offer of 3 months for $0.99 has finally won me over."*',
        { parentId: colCustomer.id, order: 2 }
      )
    )

    // 4 Stage header notes connected by arrows
    const s1 = makeNote(
      boardId,
      215,
      15,
      185,
      125,
      "**Stage: Upgrade**\n\nClicks the 'Upgrade' button in the Spotify desktop app interface and is taken to the Premium landing page within her browser."
    )
    const s2 = makeNote(
      boardId,
      420,
      15,
      185,
      125,
      "**Stage: Billing**\n\nClicks 'Get Premium' and lands on the redesigned Billing sequence."
    )
    const s3 = makeNote(
      boardId,
      625,
      15,
      185,
      125,
      "**Stage: Change Country**\n\nClicks 'Change country' so that she can enter her UK billing details."
    )
    const s4 = makeNote(
      boardId,
      830,
      15,
      185,
      125,
      '**Stage: New Country Billing**\n\nShe changes her country to the UK and lands on the Billing sequence for the UK.'
    )
    els.push(
      s1,
      s2,
      s3,
      s4,
      makeLine(boardId, s1.id, s2.id, 'right', 'left', '#475569', true),
      makeLine(boardId, s2.id, s3.id, 'right', 'left', '#475569', true),
      makeLine(boardId, s3.id, s4.id, 'right', 'left', '#475569', true)
    )

    // Stage UI mockups & notes below
    els.push(
      makeImage(boardId, 215, 150, 185, 225, JOURNEY_STAGE_1_SVG),
      makeImage(boardId, 420, 150, 185, 195, JOURNEY_STAGE_2_SVG),
      makeNote(
        boardId,
        420,
        355,
        185,
        85,
        'This new one-step billing sequence is performing 23% better than the previous sequence.'
      ),
      makeImage(boardId, 625, 150, 185, 130, JOURNEY_STAGE_3_SVG),
      makeNote(
        boardId,
        625,
        290,
        185,
        90,
        '54% of people who begin this journey drop off at this stage. We need to understand the cause of this.'
      ),
      makeImage(boardId, 830, 150, 185, 150, JOURNEY_STAGE_4_SVG)
    )

    return els
  },
}

// =====================================================================
// 3. Customer Persona (reuses official Customer Persona template)
// =====================================================================
export const pmCustomerPersonaTemplate: BoardTemplate = {
  ...customerPersonaTemplate,
  id: 'pm-customer-persona',
  title: 'Customer Persona',
  category: 'Product Management',
}

// =====================================================================
// 4. Launch Plan
// =====================================================================
export const launchPlanTemplate: BoardTemplate = {
  id: 'pm-launch-plan',
  title: 'Launch Plan',
  description: 'Cross-functional product launch plan: content, press, user emails, social & support',
  category: 'Product Management',
  headerColor: '#ec4899',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 15, 15, 175, 520, 'Create content', '#06b6d4')
    const col2 = makeColumn(boardId, 205, 15, 175, 345, 'Contact press & influencers', '#06b6d4')
    const col3 = makeColumn(boardId, 425, 15, 175, 390, 'Announcement to users', '#f472b6')
    const col4 = makeColumn(boardId, 615, 15, 175, 575, 'Post to social media', '#f472b6')
    const col5 = makeColumn(boardId, 805, 15, 175, 405, 'Respond to customers', '#f472b6')
    els.push(col1, col2, col3, col4, col5)

    // Column 1: Create content
    els.push(
      makeTodo(
        boardId,
        0,
        0,
        155,
        105,
        'Launch video',
        [
          { id: gid('task'), text: 'Create draft video @Sonia E', done: false, dueDate: '2025-03-07' },
          { id: gid('task'), text: 'Finalise video with feedback', done: false },
        ],
        { parentId: col1.id, order: 0 }
      ),
      makeTodo(
        boardId,
        0,
        0,
        155,
        140,
        'Announcement story',
        [
          {
            id: gid('task'),
            text: 'Write a story for the app that journalists can use - See below @Sonia E',
            done: true,
          },
          { id: gid('task'), text: 'Gather a selection of hi-res images for others to use', done: false },
        ],
        { parentId: col1.id, order: 1 }
      ),
      makeBoard(boardId, 0, 0, 155, 72, 'Brand Assets', '#831843', 'Palette', {
        parentId: col1.id,
        order: 2,
      }),
      makeDocument(boardId, 0, 0, 155, 68, 'General announcement', '', {
        parentId: col1.id,
        order: 3,
      }),
      makeFile(boardId, 0, 0, 155, 68, 'Logo.ai', 'application/postscript', 858112, {
        parentId: col1.id,
        order: 4,
      })
    )

    // Column 2: Contact press & influencers
    els.push(
      makeTodo(
        boardId,
        0,
        0,
        155,
        105,
        'Press outreach',
        [
          { id: gid('task'), text: 'Email people on press list (below) @Greg', done: false },
          { id: gid('task'), text: 'Follow up with press', done: false },
        ],
        { parentId: col2.id, order: 0 }
      ),
      makeFile(boardId, 0, 0, 155, 72, 'Press List.xl', 'application/vnd.ms-excel', 58368, {
        parentId: col2.id,
        order: 1,
      }),
      makeTodo(
        boardId,
        0,
        0,
        155,
        95,
        'Influencer outreach',
        [
          { id: gid('task'), text: 'Create a list of influencers', done: true },
          { id: gid('task'), text: 'Contact influencers', done: true },
        ],
        { parentId: col2.id, order: 2 }
      )
    )

    // Artist image & overlapping note
    els.push(
      makeImage(
        boardId,
        215,
        405,
        235,
        185,
        'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=600&q=80',
        { caption: 'Artist image' }
      ),
      makeNote(boardId, 395, 485, 125, 55, '**Images for press**', { zIndex: 2 })
    )

    // Column 3: Announcement to users
    els.push(
      makeNote(boardId, 0, 0, 155, 48, '**Launch day: 13 March 🎉🎉**', {
        parentId: col3.id,
        order: 0,
      }),
      makeTodo(
        boardId,
        0,
        0,
        155,
        145,
        'Set up email - Steve',
        [
          { id: gid('task'), text: 'Setup announcement email in Intercom - (set to draft)', done: true },
          { id: gid('task'), text: 'Setup an email announcing the app (to product hunters)', done: false },
          { id: gid('task'), text: 'Setup an email announcing the app (to all)', done: false },
        ],
        { parentId: col3.id, order: 1 }
      ),
      makeTodo(
        boardId,
        0,
        0,
        155,
        105,
        'Send email - Jane',
        [
          { id: gid('task'), text: 'Send a test email to the team', done: false },
          { id: gid('task'), text: 'Email all beta users', done: false, dueDate: '2025-03-13' },
        ],
        { parentId: col3.id, order: 2 }
      )
    )

    // Column 4: Post to social media
    els.push(
      makeTodo(
        boardId,
        0,
        0,
        155,
        190,
        'Post on social channels - Jane',
        [
          { id: gid('task'), text: 'Post on Product Hunt', done: false },
          { id: gid('task'), text: 'Post on Instagram at 5pm, change profile link', done: false },
          { id: gid('task'), text: 'Post on Twitter & Facebook - Product Hunt follow-up - 7pm', done: false },
          { id: gid('task'), text: 'Publish launch article on Medium', done: false, dueDate: '2025-03-13' },
        ],
        { parentId: col4.id, order: 0 }
      ),
      makeImage(boardId, 0, 0, 155, 290, MUSICPLACE_APP_SVG, {
        parentId: col4.id,
        order: 1,
      })
    )

    // Column 5: Respond to customers
    const shiftsNote = makeNote(
      boardId,
      0,
      0,
      155,
      130,
      '**Support shifts**\n• 7am - 2pm - **Jane**\n• 2pm - 7pm - **Steve**\n• 7pm - 2am - **Sonia**\n• 2am - 7am - **Michael**',
      { parentId: col5.id, order: 1 }
    )
    els.push(
      makeNote(
        boardId,
        0,
        0,
        155,
        185,
        '**Respond and get engaged**\n\nRespond quickly — keep the buzz going as long as possible.\n\nMonitor:\n• Blog comments\n• Social platforms\n• Product Hunt\n• Email\n• Customer support',
        { parentId: col5.id, order: 0 }
      ),
      shiftsNote
    )

    // Sonia comment card with arrow pointing to Support shifts
    const soniaComment = makeNote(
      boardId,
      820,
      470,
      175,
      90,
      "**Sonia** 25 July 2025\n\nExciting 🎉\nI'm free to help out in the afternoon"
    )
    els.push(
      soniaComment,
      makeLine(boardId, soniaComment.id, col5.id, 'top', 'bottom', '#334155', true)
    )

    return els
  },
}

// =====================================================================
// 5. Roadmap
// =====================================================================
export const pmRoadmapTemplate: BoardTemplate = {
  id: 'pm-roadmap',
  title: 'Roadmap',
  description: '4-stage product roadmap pipeline from Ideas Backlog to Sprint Candidates',
  category: 'Product Management',
  headerColor: '#0f766e',
  iconName: 'Network',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 15, 15, 220, 615, 'Ideas Backlog')
    const col2 = makeColumn(boardId, 260, 15, 220, 175, 'Researching Requirements')
    const col3 = makeColumn(boardId, 505, 15, 220, 195, 'Estimating')
    const col4 = makeColumn(boardId, 750, 15, 220, 300, 'Sprint Candidates')
    els.push(col1, col2, col3, col4)

    // Pipeline arrows between columns
    els.push(
      makeLine(boardId, col1.id, col2.id, 'right', 'left', '#334155', true),
      makeLine(boardId, col2.id, col3.id, 'right', 'left', '#334155', true),
      makeLine(boardId, col3.id, col4.id, 'right', 'left', '#334155', true)
    )

    // Column 1: Ideas Backlog
    els.push(
      makeNote(boardId, 0, 0, 200, 48, '3rd party calendars', { parentId: col1.id, order: 0 }),
      makeNote(boardId, 0, 0, 200, 48, 'CSV import', { parentId: col1.id, order: 1 }),
      makeNote(boardId, 0, 0, 200, 48, 'Embed AdobeMax files', { parentId: col1.id, order: 2 }),
      makeNote(boardId, 0, 0, 200, 48, 'Multiple language support', { parentId: col1.id, order: 3 }),
      makeImage(
        boardId,
        0,
        0,
        200,
        135,
        'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=600&q=80',
        { parentId: col1.id, order: 4 }
      ),
      makeNote(boardId, 0, 0, 200, 48, 'Start with Japan', { parentId: col1.id, order: 5 }),
      makeNote(boardId, 0, 0, 200, 48, 'Galleries', { parentId: col1.id, order: 6 }),
      makeNote(boardId, 0, 0, 200, 48, 'Affiliate program', { parentId: col1.id, order: 7 }),
      makeBoard(boardId, 0, 0, 200, 72, 'Affiliate program options', '#86efac', 'Hand', {
        parentId: col1.id,
        order: 8,
      })
    )

    // Column 2: Researching Requirements
    els.push(
      makeNote(boardId, 0, 0, 200, 56, 'Public boards', { parentId: col2.id, order: 0 }),
      makeNote(boardId, 0, 0, 200, 56, 'Upvote comments', { parentId: col2.id, order: 1 }),
      makeBoard(boardId, 340, 215, 105, 95, 'Stickers inspiration', '#f87171', 'Smile'),
      makeImage(
        boardId,
        345,
        330,
        220,
        155,
        'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80'
      )
    )

    // Column 3: Estimating
    els.push(
      makeNote(boardId, 0, 0, 200, 56, 'Assign checklist items', { parentId: col3.id, order: 0 }),
      makeNote(boardId, 0, 0, 200, 72, 'Stickers\n\nStory Points: 1', {
        parentId: col3.id,
        order: 1,
      })
    )

    // Column 4: Sprint Candidates
    els.push(
      makeNote(boardId, 0, 0, 200, 72, 'Emoji picker\n\nStory Points: 2', {
        parentId: col4.id,
        order: 0,
      }),
      makeNote(boardId, 0, 0, 200, 72, 'Realtime reporting\n\nStory Points: 13', {
        parentId: col4.id,
        order: 1,
      }),
      makeNote(boardId, 0, 0, 200, 72, 'Enhanced permissions\n\nStory Points: 12', {
        parentId: col4.id,
        order: 2,
      })
    )

    // Sonia comment pointing to Sprint Candidates
    const soniaNote = makeNote(
      boardId,
      660,
      345,
      225,
      95,
      '**Sonia** 25 July 2025\n\nNeed to clarify the data required in the first release before getting started'
    )
    els.push(soniaNote, makeLine(boardId, soniaNote.id, col4.id, 'top', 'bottom', '#334155', true))

    return els
  },
}

// =====================================================================
// 6. Project Retrospective
// =====================================================================
export const projectRetrospectiveTemplate: BoardTemplate = {
  id: 'pm-project-retrospective',
  title: 'Project Retrospective',
  description: '3-column team retrospective: What worked well, What needs improvement & Actions',
  category: 'Product Management',
  headerColor: '#16a34a',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    // Zone 1: What worked well?
    els.push(
      makeHeading(boardId, 35, 18, 220, 36, '😊 What worked well?'),
      makeNote(
        boardId,
        28,
        85,
        235,
        95,
        'Planning. We had a much better plan than the previous project. Nice work Jim!\n\nJohn',
        { backgroundColor: '#f0fdf4' }
      ),
      makeNote(
        boardId,
        22,
        195,
        235,
        95,
        'We launched on time, even though it was a rush to the finish line.\n\nMichelle',
        { backgroundColor: '#f0fdf4' }
      ),
      makeNote(
        boardId,
        42,
        305,
        235,
        95,
        'The client is super happy and wants to work with us again.\n\nSally',
        { backgroundColor: '#f0fdf4' }
      ),
      makeNote(
        boardId,
        28,
        415,
        235,
        115,
        'Using the previous project as a guide instead of starting from scratch.\nMuch faster!\n\nSuraj',
        { backgroundColor: '#f0fdf4' }
      )
    )

    // Zone 2: What needs improvement?
    els.push(
      makeHeading(boardId, 375, 18, 250, 36, '🙁 What needs improvement?'),
      makeNote(
        boardId,
        395,
        75,
        235,
        105,
        'Team communication. There were a few occasions where people did the wrong things. E.g. Poster design\n\nSuraj',
        { backgroundColor: '#fefce8' }
      ),
      makeNote(
        boardId,
        415,
        195,
        235,
        95,
        'Preparing for clients presentations. Sometimes they felt a bit rushed.\n\nMichelle',
        { backgroundColor: '#fefce8' }
      ),
      makeNote(
        boardId,
        390,
        305,
        235,
        110,
        "We didn't involve client in brainstorming workshops. They had lots of great ideas that we could have used\n\nDavid",
        { backgroundColor: '#fefce8' }
      ),
      makeNote(
        boardId,
        415,
        430,
        235,
        85,
        'New standup meeting format. Too long\n\nSuraj',
        { backgroundColor: '#fefce8' }
      )
    )

    // Zone 3: Actions
    els.push(
      makeHeading(boardId, 745, 18, 200, 36, '✅ Actions'),
      makeTodo(boardId, 745, 75, 240, 175, 'Improvements', [
        {
          id: gid('task'),
          text: 'Build in extra time to prepare for client presentations',
          done: false,
        },
        {
          id: gid('task'),
          text: 'Invite client to the next brainstorming workshops',
          done: false,
        },
        { id: gid('task'), text: 'Fix standup meeting format', done: false },
      ])
    )

    // Vertical dividers between the 3 retrospective zones
    els.push(
      makeDrawDivider(boardId, 335, 0, 620, 'vertical', '#475569'),
      makeDrawDivider(boardId, 705, 0, 620, 'vertical', '#475569')
    )

    return els
  },
}

export const ALL_PRODUCT_MANAGEMENT_TEMPLATES: BoardTemplate[] = [
  productHubTemplate,
  customerJourneyMapTemplate,
  pmCustomerPersonaTemplate,
  launchPlanTemplate,
  pmRoadmapTemplate,
  projectRetrospectiveTemplate,
]
