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
  NoteElement,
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

function makeDocument(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  iconColor?: string,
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
    content: { title, html: '', appearance: 'icon', ...(iconColor ? { iconColor } : {}) },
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

function makeLine(
  boardId: string,
  sourceId: string,
  targetId: string,
  sourceAnchor: ConnectorAnchor,
  targetAnchor: ConnectorAnchor,
  stroke: string,
  opts?: { dash?: 'solid' | 'dashed'; path?: 'straight' | 'curved' }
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
        arrowEnd: true,
      },
    },
  }
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

const BUBBLE_CHART_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200">
  <rect width="240" height="200" fill="#ffffff"/>
  <circle cx="54" cy="40" r="30" fill="#f89698"/>
  <text x="54" y="42" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="18" fill="#ffffff">13%</text>
  <text x="54" y="55" text-anchor="middle" font-family="Arial, sans-serif" font-size="8" fill="#ffffff">Lighting</text>
  <circle cx="56" cy="132" r="46" fill="#38bdf8"/>
  <text x="56" y="135" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="22" fill="#ffffff">22%</text>
  <text x="56" y="151" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" fill="#ffffff">Bedding</text>
  <circle cx="158" cy="95" r="68" fill="#7c7ad6"/>
  <text x="158" y="98" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="30" fill="#ffffff">65%</text>
  <text x="158" y="118" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#ffffff">Artworks</text>
</svg>
`)

const ECOM_CHART_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 175">
  <rect width="220" height="175" fill="#ffffff"/>
  <text x="14" y="20" font-family="Arial, sans-serif" font-weight="700" font-size="10" fill="#111827">E-Commerce Sales</text>
  <g stroke="#e5e7eb" stroke-width="1">
    <line x1="36" y1="40" x2="205" y2="40"/>
    <line x1="36" y1="62" x2="205" y2="62"/>
    <line x1="36" y1="84" x2="205" y2="84"/>
    <line x1="36" y1="106" x2="205" y2="106"/>
    <line x1="36" y1="128" x2="205" y2="128"/>
    <line x1="36" y1="150" x2="205" y2="150"/>
  </g>
  <path d="M36,144 Q85,134 125,112 T205,42" fill="none" stroke="#b91c1c" stroke-width="2.2"/>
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

const DONUT_BRANDS_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 165">
  <rect width="240" height="165" fill="#ffffff"/>
  <text x="16" y="22" font-family="Arial, sans-serif" font-weight="700" font-size="12" fill="#111827">Global brands</text>
  <circle cx="72" cy="95" r="46" fill="none" stroke="#0284c7" stroke-width="22" stroke-dasharray="178 289" stroke-dashoffset="72"/>
  <circle cx="72" cy="95" r="46" fill="none" stroke="#65a30d" stroke-width="22" stroke-dasharray="70 289" stroke-dashoffset="-106"/>
  <circle cx="72" cy="95" r="46" fill="none" stroke="#a3e635" stroke-width="22" stroke-dasharray="22 289" stroke-dashoffset="-176"/>
  <circle cx="72" cy="95" r="46" fill="none" stroke="#fda4af" stroke-width="22" stroke-dasharray="19 289" stroke-dashoffset="-198"/>
  <g font-family="Arial, sans-serif" font-size="9" fill="#374151">
    <circle cx="152" cy="60" r="4" fill="#0284c7"/><text x="160" y="63">62% Ray-Ban</text>
    <circle cx="152" cy="78" r="4" fill="#65a30d"/><text x="160" y="81">24% Oakley</text>
    <circle cx="152" cy="96" r="4" fill="#a3e635"/><text x="160" y="99">8% Prada</text>
    <circle cx="152" cy="114" r="4" fill="#ef4444"/><text x="160" y="117">1% Persol</text>
    <circle cx="152" cy="132" r="4" fill="#fda4af"/><text x="160" y="135">7% Gucci</text>
  </g>
</svg>
`)

// =====================================================================
// 1. Marketing Plan
// =====================================================================
export const marketingPlanTemplate: BoardTemplate = {
  id: 'mgmt-marketing-plan',
  title: 'Marketing Plan',
  description: 'Dekker Eyewear brand background, research, budget, strategy & channels',
  category: 'Management & Strategy',
  headerColor: '#0d9488',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 25, 25, 225, 625, 'Background')
    els.push(col1)
    els.push(makeImage(boardId, 0, 0, 205, 245, 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=500&q=80', { parentId: col1.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 205, 260,
      '<h4 style="color:#ea580c;">About the brand:</h4><p style="font-style:italic;border-left:2px solid #cbd5e1;padding-left:8px;">"Founded in London in 2022, Dekker Eyewear delivers high-quality, stylish eyewear by blending innovative technology with timeless design. Ensuring optimal comfort and vision for all, the brand reflects individuals\' unique personalities and lifestyles through its collections, enhancing the way people see the world."</p>',
      { parentId: col1.id, order: 1 }))

    const col2 = makeColumn(boardId, 265, 25, 235, 340, 'Research')
    els.push(col2)
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Target audience', '#ef4444', 'user', { parentId: col2.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 215, 68, 'Competitor analysis', '#0f766e', 'search', { parentId: col2.id, order: 1 }))
    els.push(makeDocument(boardId, 0, 0, 215, 72, 'Brand positioning', undefined, { parentId: col2.id, order: 2 }))

    els.push(makeNote(boardId, 265, 385, 235, 245,
      `<h4 style="text-align:center;margin-bottom:6px;">Budget</h4>
      <table style="width:100%;border-collapse:collapse;font-size:11px;">
        <thead><tr style="background:#71717a;color:#ffffff;"><th style="text-align:left;padding:4px 6px;">Stage</th><th style="text-align:right;padding:4px 6px;">Cost</th></tr></thead>
        <tbody>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:3.5px 6px;">Advertising and promotions</td><td style="text-align:right;padding:3.5px 6px;">$7,000</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:3.5px 6px;">Website &amp; SEO</td><td style="text-align:right;padding:3.5px 6px;">$3,000</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:3.5px 6px;">Influencer partnerships</td><td style="text-align:right;padding:3.5px 6px;">$7,000</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:3.5px 6px;">Customer engagement events</td><td style="text-align:right;padding:3.5px 6px;">$6,000</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:3.5px 6px;">Market research &amp; analytics</td><td style="text-align:right;padding:3.5px 6px;">$2,500</td></tr>
          <tr style="border-bottom:1px solid #e5e7eb;"><td style="padding:3.5px 6px;"><strong>Miscellaneous costs</strong></td><td style="text-align:right;padding:3.5px 6px;">$1,000</td></tr>
          <tr><td></td><td style="padding:4px 6px;text-align:right;font-weight:700;">$26,500</td></tr>
        </tbody>
      </table>`))

    const col3 = makeColumn(boardId, 515, 25, 245, 585, 'Strategy')
    els.push(col3)
    els.push(makeNote(boardId, 0, 0, 225, 245,
      '<h4 style="color:#16a34a;">Goals:</h4><ul><li><strong>Brand awareness:</strong> Expand Dekker Eyewear\'s reach to become a household name in the eyewear industry.</li><li><strong>Product showcase:</strong> Spotlight new eyewear collections to emphasize quality and style.</li><li><strong>Customer engagement:</strong> Cultivate stronger connections with customers.</li></ul>',
      { parentId: col3.id, order: 0 }))
    els.push(makeNote(boardId, 0, 0, 225, 250,
      '<h4 style="color:#0ea5e9;">Strategy:</h4><ol><li><strong>Partnerships &amp; collaborations:</strong> Team up with fashion and lifestyle influencers to spotlight Dekker Eyewear.</li><li><strong>Email marketing:</strong> Distribute newsletters showcasing new collections and exclusive offers.</li><li><strong>Social media engagement:</strong> Engage with customers on social platforms.</li></ol>',
      { parentId: col3.id, order: 1 }))

    els.push(makeHeading(boardId, 815, 130, 220, 35, 'Marketing channels'))
    const webBoard = makeBoard(boardId, 865, 195, 115, 95, 'Website', '#0f766e', 'globe', { appearance: 'icon' })
    const emailBoard = makeBoard(boardId, 775, 275, 115, 95, 'Email marketing', '#db5d8a', 'list', { appearance: 'icon' })
    const instaBoard = makeBoard(boardId, 865, 395, 115, 95, 'Instagram', '#ec4899', 'camera', { appearance: 'icon' })
    const fbBoard = makeBoard(boardId, 985, 295, 115, 95, 'Facebook', '#3b82f6', 'globe', { appearance: 'icon' })
    els.push(webBoard, emailBoard, instaBoard, fbBoard)

    els.push(makeLine(boardId, emailBoard.id, webBoard.id, 'top', 'left', '#374151', { dash: 'dashed' }))
    els.push(makeLine(boardId, instaBoard.id, webBoard.id, 'top', 'bottom', '#374151', { dash: 'dashed' }))
    els.push(makeLine(boardId, fbBoard.id, webBoard.id, 'left', 'right', '#374151', { dash: 'dashed' }))

    return els
  },
}

// =====================================================================
// 2. Customer Persona
// =====================================================================
export const customerPersonaTemplate: BoardTemplate = {
  id: 'mgmt-customer-persona',
  title: 'Customer Persona',
  description: 'Marie persona bio, demographics, needs, pain points, quotes & research',
  category: 'Management & Strategy',
  headerColor: '#7c7ad6',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 20, 20, 240, 290, 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=500&q=80'))
    els.push(makeNote(boardId, 20, 325, 240, 215,
      '<h4>Marie — The artist</h4><p>Looking to sell her art easily online and gain exposure as an up and coming artist.</p><p><strong>Age:</strong> 26<br/><strong>Marital status:</strong> Single<br/><strong>Occupation:</strong> Artist/Art Buyer<br/><strong>Location:</strong> London, UK<br/><strong>Income:</strong> £32,000</p>'))

    els.push(makeNote(boardId, 275, 20, 240, 275,
      '<h4>Bio</h4><p>Marie is an artist in London. She <mark style="background:#fbcfe8;">graduated 4 years ago</mark> from art school and has been making art since joining a local studio 12 months ago.</p><p>Although she loves the people she works with, she has been giving serious thought to her future. She\'s considering selling her art online and wants a reputable place to sell her pieces while gaining good exposure.</p>'))
    els.push(makeNote(boardId, 275, 310, 240, 145,
      '<h4>Needs</h4><ul><li>To find the right website which offers the facilities she wants.</li><li>To find a way to fund her artworks without incurring lots of debt.</li></ul>'))
    els.push(makeNote(boardId, 285, 475, 100, 70, '<strong style="font-size:15px;">HAUS</strong>', {
      backgroundColor: '#09090b', textColor: '#ffffff', textAlign: 'center', compact: true,
    }))
    els.push(makeNote(boardId, 395, 475, 115, 70, '<strong style="font-size:18px;font-family:Georgia,serif;">Gloop</strong>', {
      backgroundColor: '#09090b', textColor: '#ffffff', textAlign: 'center', compact: true,
    }))

    els.push(makeImage(boardId, 530, 20, 235, 235, BUBBLE_CHART_SVG, { caption: 'The 3 most popular categories of homewares' }))
    els.push(makeNote(boardId, 530, 270, 235, 180,
      '<h4>Pain points</h4><ul><li>Concerned that she\'ll need to manage mailing artworks and won\'t be able to afford the website fees</li><li>Worried that she\'s one of many artists and wont get enough exposure</li><li>Doesn\'t want the service to take too high a percentage of her sales</li></ul>'))
    els.push(makeNote(boardId, 530, 465, 235, 175,
      '<h4>Ideal experience</h4><ul><li>Mail her pieces internationally and ensure they arrive safely</li><li>Manage her inventory easily from her iPhone</li><li>Make great money to sustain her passion making art</li></ul>'))

    const col4 = makeColumn(boardId, 780, 20, 235, 595, 'Research')
    els.push(col4)
    els.push(makeNote(boardId, 0, 0, 215, 215,
      '<h4>Quotes</h4><p style="border-left:2px solid #9ca3af;padding-left:8px;font-style:italic;">"It\'s important that I can <mark style="background:#bae6fd;">connect with the buyers</mark>"</p><p style="border-left:2px solid #9ca3af;padding-left:8px;font-style:italic;">"I really just need an easy way to promote my art and keep prospective buyers up to date"</p><p style="border-left:2px solid #9ca3af;padding-left:8px;font-style:italic;">"The hardest part is managing the actual transaction."</p>',
      { parentId: col4.id, order: 0 }))
    els.push(makeDocument(boardId, 0, 0, 215, 75, 'Survey results', '#f87171', { parentId: col4.id, order: 1 }))
    els.push(makeImage(boardId, 0, 0, 215, 175, ECOM_CHART_SVG, { parentId: col4.id, order: 2 }))

    return els
  },
}

// =====================================================================
// 3. Brand Positioning Map
// =====================================================================
export const mgmtBrandPositioningMapTemplate: BoardTemplate = {
  id: 'mgmt-brand-positioning',
  title: 'Brand Positioning Map',
  description: '2x2 market matrix mapping Playful/Formal vs Affordable/Highend',
  category: 'Management & Strategy',
  headerColor: '#2f8df7',
  iconName: 'Network',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 30, 20, 900, 540, POSITIONING_AXES_SVG, { backgroundRemoved: true, zIndex: 1 }))
    const acmeBox = makeNote(boardId, 525, 105, 130, 54,
      '<strong style="font-family:Georgia,serif;font-size:15px;">Acme Co.</strong>',
      { backgroundColor: '#2f8df7', textColor: '#ffffff', textAlign: 'center', compact: true, zIndex: 2 })
    const soniaNote = makeNote(boardId, 725, 35, 225, 90,
      '<div style="font-size:12px;"><strong>Sonia</strong> <span style="color:#6b7280;font-size:11px;">24 July 2025</span><p style="margin:4px 0;">This is where we want to position our brand</p><span style="color:#4f46e5;font-size:11px;font-weight:600;">Reply</span></div>',
      { backgroundColor: '#f8fafc', zIndex: 2 })

    els.push(acmeBox, soniaNote)
    els.push(makeLine(boardId, soniaNote.id, acmeBox.id, 'left', 'top', '#f472b6', { path: 'curved' }))

    return els
  },
}

// =====================================================================
// 4. Market Research
// =====================================================================
export const marketResearchTemplate: BoardTemplate = {
  id: 'mgmt-market-research',
  title: 'Market Research',
  description: 'The Market vs The Audience: market size, brand share, quotes & survey data',
  category: 'Management & Strategy',
  headerColor: '#ef475d',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    // Left: The Market
    els.push(makeNote(boardId, 20, 20, 480, 46, '<strong style="font-size:15px;font-family:Georgia,serif;">The Market</strong>', {
      backgroundColor: '#ef475d', textColor: '#ffffff', compact: true,
    }))
    els.push(makeImage(boardId, 20, 80, 225, 240, 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=500&q=80'))
    els.push(makeNote(boardId, 20, 335, 225, 130,
      '<h4>About glasses and lenses</h4><p>The spectacle industry provides eyeglasses for vision correction and fashion, with a range of frames, lens options, and coatings. It\'s a competitive and innovative field, catering to global consumers\' needs for clear vision and stylish eyewear.</p>'))
    els.push(makeNote(boardId, 20, 480, 225, 175,
      `<h4 style="text-align:center;margin-bottom:4px;">Market Size</h4>
      <table style="width:100%;border-collapse:collapse;font-size:10.5px;">
        <thead><tr style="background:#cbd5e1;"><th style="padding:3px;">Year</th><th style="padding:3px;">$ Billion</th><th style="padding:3px;">Corrective</th><th style="padding:3px;">Sunglasses</th></tr></thead>
        <tbody>
          <tr><td style="padding:2.5px 3px;"><strong>2020</strong></td><td style="text-align:right;">29.98</td><td style="text-align:right;">75.00%</td><td style="text-align:right;">25.00%</td></tr>
          <tr><td style="padding:2.5px 3px;"><strong>2021</strong></td><td style="text-align:right;">31.7</td><td style="text-align:right;">77.00%</td><td style="text-align:right;">23.00%</td></tr>
          <tr><td style="padding:2.5px 3px;"><strong>2022</strong></td><td style="text-align:right;">33.68</td><td style="text-align:right;">78.00%</td><td style="text-align:right;">22.00%</td></tr>
          <tr><td style="padding:2.5px 3px;"><strong>2023</strong></td><td style="text-align:right;">37.21</td><td style="text-align:right;">82.00%</td><td style="text-align:right;">18.00%</td></tr>
          <tr><td style="padding:2.5px 3px;"><strong>2024</strong></td><td style="text-align:right;">38.2</td><td style="text-align:right;">84.00%</td><td style="text-align:right;">16.00%</td></tr>
        </tbody>
      </table>`))

    els.push(makeImage(boardId, 260, 80, 240, 195, DONUT_BRANDS_SVG, { caption: 'Top 5 global glasses brands' }))
    els.push(makeNote(boardId, 260, 290, 240, 115,
      '<h4>Difficulties</h4><ul><li>Some individuals find that wearing glasses for extended periods can cause discomfort and pressure on the nose.</li><li>Sourcing good acrylics for frames can be costly and hard to do</li></ul>'))
    els.push(makeNote(boardId, 260, 420, 240, 180,
      '<h4>Advantages</h4><p>Disadvantages associated with wearing spectacles</p><ul><li><mark style="background:#bef264;">Many people find glasses to be a fashion statement, but others may feel self-conscious about their appearance when wearing spectacles.</mark></li><li>Glasses can be cumbersome</li></ul>'))

    // Right: The Audience
    els.push(makeNote(boardId, 520, 20, 480, 46, '<strong style="font-size:15px;font-family:Georgia,serif;">The Audience</strong>', {
      backgroundColor: '#d3e2db', compact: true,
    }))
    const miaImg = makeImage(boardId, 520, 80, 64, 64, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&q=80')
    const quotesCard = makeNote(boardId, 770, 80, 230, 195,
      '<h4 style="color:#ffffff;">Customer quotes</h4><p style="color:#e2e8f0;font-style:italic;border-left:2px solid #94a3b8;padding-left:6px;">"I\'m really looking for eyewear that complements my artistic style"</p><p style="color:#e2e8f0;font-style:italic;border-left:2px solid #94a3b8;padding-left:6px;">"I wish there was a way to virtually try on these glasses. It\'s hard to know how they\'ll look on me."</p><p style="color:#e2e8f0;font-style:italic;border-left:2px solid #94a3b8;padding-left:6px;">"Online shopping is convenient, but I\'m always concerned about returns"</p>',
      { backgroundColor: '#2f4538', textColor: '#ffffff' })
    els.push(miaImg, quotesCard)
    els.push(makeLine(boardId, miaImg.id, quotesCard.id, 'right', 'left', '#1f2937'))

    els.push(makeNote(boardId, 520, 325, 230, 185,
      '<p><strong>Mia — Interior Designer</strong> is looking to purchase affordable and stylish statement eyewear to elevate their look.</p><p><strong>Age:</strong> 32<br/><strong>Marital status:</strong> Partnered<br/><strong>Occupation:</strong> Interior Design &amp; Architecture<br/><strong>Location:</strong> Seattle, USA<br/><strong>Income:</strong> $179,000</p>'))
    els.push(makeNote(boardId, 770, 290, 230, 115,
      '<h4>Needs</h4><ul><li><mark style="background:#bef264;">To find the right eyewear which offers the option for prescription lenses</mark></li><li>Bold and colorful eyewear</li></ul>'))
    els.push(makeNote(boardId, 770, 420, 230, 155,
      '<h4>Ideal experience</h4><ul><li>Virtual try-on options to visualize how the eyewear suits her face.</li><li>A wide selection of stylish frames to match her unique fashion sense.</li><li>Clear product descriptions and reviews to assess quality and durability.</li></ul>'))

    const surveyFile = makeFile(boardId, 595, 535, 115, 105, 'Customer Survey Results.xls', 'application/vnd.ms-excel', 437248)
    const soniaNote = makeNote(boardId, 750, 590, 230, 95,
      '<div style="font-size:12px;"><strong>Sonia</strong> <span style="color:#6b7280;font-size:11px;">24 July 2025</span><p style="margin:4px 0;">@Broc here are the results from the survey we ran last week. Interesting stuff!</p><span style="color:#4f46e5;font-size:11px;font-weight:600;">Reply</span></div>',
      { backgroundColor: '#f8fafc' })
    els.push(surveyFile, soniaNote)
    els.push(makeLine(boardId, soniaNote.id, surveyFile.id, 'left', 'right', '#1f2937', { path: 'curved' }))

    return els
  },
}

export const ALL_MANAGEMENT_STRATEGY_TEMPLATES: BoardTemplate[] = [
  marketingPlanTemplate,
  customerPersonaTemplate,
  mgmtBrandPositioningMapTemplate,
  marketResearchTemplate,
]
