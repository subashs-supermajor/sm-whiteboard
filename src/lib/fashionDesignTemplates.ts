import type { CanvasElement } from '@/types/elements'
import type { BoardTemplate } from './boardTemplates'

function generateId(_prefix = 'elem'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

// ---------------------------------------------------------------------------
// 1. Fashion Project Plan
// ---------------------------------------------------------------------------
export const fashionProjectPlanTemplate: BoardTemplate = {
  id: 'fashion-project-plan',
  title: 'Fashion Project Plan',
  description: 'Collection launch plan: brand background, design brief, moodboards, croquis sketches, hoodie mockup & colour palette',
  category: 'Fashion Design',
  headerColor: '#f9703e',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // -------------------------------------------------------------------------
    // Column 1: About the project (1 board, 2 cards)
    // -------------------------------------------------------------------------
    const colAboutId = generateId('col-about')
    elements.push({
      id: colAboutId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 40,
      y: 60,
      width: 245,
      height: 490,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'About the project',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Geometric MW Logo Emblem (Grey top + Orange bottom on white)
    const mwLogoSvg = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200"><rect width="240" height="200" fill="#ffffff"/><g opacity="0.9"><polygon points="48,94 108,34 108,94" fill="#6b7280"/><polygon points="88,94 148,34 148,94" fill="#4b5563"/><polygon points="100,104 160,104 100,164" fill="#fb923c"/><polygon points="140,104 200,104 140,164" fill="#f97316"/></g></svg>`
    )
    elements.push({
      id: generateId('image-logo'),
      boardId: newBoardId,
      type: 'image',
      parentId: colAboutId,
      order: 0,
      x: 55,
      y: 120,
      width: 215,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: `data:image/svg+xml;utf8,${mwLogoSvg}`,
        caption: 'Midnight Walker Streetwear Logo',
      },
    } as CanvasElement)

    // Brand statement note
    elements.push({
      id: generateId('note-about'),
      boardId: newBoardId,
      type: 'note',
      parentId: colAboutId,
      order: 1,
      x: 55,
      y: 300,
      width: 215,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;line-height:1.5;color:#334155;"><strong>Midnight Walker Streetwear</strong>, established in 2013, is a visionary female brand that has carved a unique niche within the urban fashion landscape.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Design Brief Sub-board card
    elements.push({
      id: generateId('board-brief'),
      boardId: newBoardId,
      type: 'board',
      parentId: colAboutId,
      order: 2,
      x: 55,
      y: 440,
      width: 215,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Design Brief',
        childBoardId: generateId('b-brief'),
        headerColor: '#7c93b0',
        icon: 'info',
        cardCount: 0,
        appearance: 'card',
      },
    } as CanvasElement)

    // To-do card below Column 1
    elements.push({
      id: generateId('todo-project'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 40,
      y: 575,
      width: 245,
      height: 165,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'To do',
        tasks: [
          { id: 't1', text: 'Complete brief with client', done: false },
          { id: 't2', text: 'Present Moodboards (Due 28 Nov 2027)', done: false },
          { id: 't3', text: 'Design clothing line', done: false },
        ],
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 2: Background (1 board, 2 cards, 1 file)
    // -------------------------------------------------------------------------
    const colBgId = generateId('col-bg')
    elements.push({
      id: colBgId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 310,
      y: 60,
      width: 245,
      height: 550,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Background',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Spring Launch Note
    elements.push({
      id: generateId('note-launch'),
      boardId: newBoardId,
      type: 'note',
      parentId: colBgId,
      order: 0,
      x: 325,
      y: 120,
      width: 215,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-weight:700;font-size:13px;color:#0f172a;">Spring Launch</h4><p style="margin:0;font-size:12px;line-height:1.5;color:#475569;">MWS is built around the concept of "walking your own path" at any hour, symbolizing freedom and self-expression. This Spring they are launching a new streetwear range.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Brainstorm Board Card
    elements.push({
      id: generateId('board-brainstorm'),
      boardId: newBoardId,
      type: 'board',
      parentId: colBgId,
      order: 1,
      x: 325,
      y: 260,
      width: 215,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Brainstorm',
        childBoardId: generateId('b-brainstorm'),
        headerColor: '#2a9d8f',
        icon: 'lightbulb',
        cardCount: 0,
        appearance: 'card',
      },
    } as CanvasElement)

    // Brand personality note
    elements.push({
      id: generateId('note-personality'),
      boardId: newBoardId,
      type: 'note',
      parentId: colBgId,
      order: 2,
      x: 325,
      y: 335,
      width: 215,
      height: 125,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-weight:700;font-size:13px;color:#0f172a;">Brand personality</h4><ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.6;color:#475569;"><li>Edgy</li><li>Dark</li><li>Youthful</li><li>Australian Spring</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // File card: Brand assets.pdf
    elements.push({
      id: generateId('doc-brand-assets'),
      boardId: newBoardId,
      type: 'file',
      parentId: colBgId,
      order: 3,
      x: 325,
      y: 470,
      width: 215,
      height: 85,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Brand assets.pdf',
        mimeType: 'application/pdf',
        size: 192512,
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 3: Design (2 boards)
    // -------------------------------------------------------------------------
    const colDesignId = generateId('col-design')
    elements.push({
      id: colDesignId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 580,
      y: 60,
      width: 245,
      height: 220,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Design',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Moodboard Sub-board
    elements.push({
      id: generateId('board-moodboard'),
      boardId: newBoardId,
      type: 'board',
      parentId: colDesignId,
      order: 0,
      x: 595,
      y: 120,
      width: 215,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Moodboard',
        childBoardId: generateId('b-moodboard'),
        headerColor: '#ea580c',
        icon: 'palette',
        cardCount: 0,
        appearance: 'card',
      },
    } as CanvasElement)

    // Garment concept sketches Sub-board
    elements.push({
      id: generateId('board-sketches'),
      boardId: newBoardId,
      type: 'board',
      parentId: colDesignId,
      order: 1,
      x: 595,
      y: 195,
      width: 215,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Garment concept sketches',
        childBoardId: generateId('b-sketches'),
        headerColor: '#334155',
        icon: 'pen',
        cardCount: 0,
        appearance: 'card',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Center-Bottom: Streetwear Croquis + "box fit" + Sonia Comment
    // -------------------------------------------------------------------------
    const sketchCroquisId = generateId('img-croquis')
    elements.push({
      id: sketchCroquisId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 615,
      y: 300,
      width: 205,
      height: 310,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: '/templates/fashion-croquis.png',
        caption: 'Streetwear croquis sketch',
      },
    } as CanvasElement)

    // Annotation note: "box fit"
    const boxFitId = generateId('note-boxfit')
    elements.push({
      id: boxFitId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 525,
      y: 440,
      width: 80,
      height: 36,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#1e293b;font-weight:600;text-align:center;">Box fit</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('line-boxfit'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 605,
      y: 455,
      width: 20,
      height: 2,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: boxFitId,
        targetId: sketchCroquisId,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: { stroke: '#334155', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // Comment card: Sonia
    elements.push({
      id: generateId('comment-sonia'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 620,
      y: 635,
      width: 225,
      height: 85,
      zIndex: 4,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;"><span style="display:inline-block;width:20px;height:20px;border-radius:50%;background:#ef4444;color:#fff;font-size:10px;text-align:center;line-height:20px;font-weight:bold;">S</span><strong style="font-size:12px;color:#0f172a;">Sonia</strong><span style="font-size:11px;color:#94a3b8;">24 July 2025</span></div><p style="margin:0 0 6px;font-size:12px;color:#334155;">This is looking 🔥</p><a style="font-size:11px;color:#2563eb;text-decoration:none;cursor:pointer;">Reply</a>',
        backgroundColor: '#f8fafc',
        fontSize: 'small',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Right Section: Bucket hat, Orange hoodie, and Color Palette
    // -------------------------------------------------------------------------
    const hatImgId = generateId('img-hat')
    elements.push({
      id: hatImgId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 870,
      y: 80,
      width: 170,
      height: 135,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=600&auto=format&fit=crop&q=80',
        caption: 'MWS embroidered black bucket hat',
      },
    } as CanvasElement)

    // Annotation: foil print
    const foilNoteId = generateId('note-foil')
    elements.push({
      id: foilNoteId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1055,
      y: 45,
      width: 85,
      height: 36,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;font-weight:600;text-align:center;">foil print</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('line-foil'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1020,
      y: 80,
      width: 35,
      height: 20,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: foilNoteId,
        targetId: hatImgId,
        sourceAnchor: 'left',
        targetAnchor: 'top',
        style: { stroke: '#334155', strokeWidth: 1.5, dash: 'solid', path: 'curved', arrowEnd: true },
      },
    } as CanvasElement)

    // Orange Streetwear Hoodie Mockup
    elements.push({
      id: generateId('img-hoodie'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 850,
      y: 235,
      width: 260,
      height: 320,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80',
        caption: 'Signature MWS orange streetwear hoodie',
      },
    } as CanvasElement)

    // Color Palette Swatches: Minsk, Astral, Crusta (native color cards)
    elements.push({
      id: generateId('swatch-minsk'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 870,
      y: 575,
      width: 105,
      height: 115,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#3F3576', name: 'Minsk' },
    } as CanvasElement)

    elements.push({
      id: generateId('swatch-astral'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 985,
      y: 575,
      width: 105,
      height: 115,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#327B88', name: 'Astral' },
    } as CanvasElement)

    elements.push({
      id: generateId('swatch-crusta'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 1100,
      y: 575,
      width: 105,
      height: 115,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#F9703E', name: 'Crusta' },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 2. Fashion Design Brief
// ---------------------------------------------------------------------------
export const fashionDesignBriefTemplate: BoardTemplate = {
  id: 'fashion-design-brief',
  title: 'Fashion Design Brief',
  description: 'Spring streetwear collection brief: brand personality, garment deliverables, sizing specs, pattern tech packs & lookbook references',
  category: 'Fashion Design',
  headerColor: '#f9703e',
  iconName: 'CheckSquare',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // -------------------------------------------------------------------------
    // Column 1: About
    // -------------------------------------------------------------------------
    elements.push({
      id: generateId('col-about'),
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 240,
      height: 440,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'About',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Solid orange graphic hero card with MWS geometric logo
    elements.push({
      id: generateId('img-mw-orange'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 75,
      y: 120,
      width: 210,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=80',
        caption: 'MWS Orange Identity',
      },
    } as CanvasElement)

    // Brand personality note
    elements.push({
      id: generateId('note-personality'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 75,
      y: 335,
      width: 210,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-weight:700;font-size:13px;color:#0f172a;">Brand personality</h4><ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.6;color:#475569;"><li>Edgy</li><li>Dark</li><li>Youthful</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Client contact note below column
    elements.push({
      id: generateId('note-contact'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 520,
      width: 240,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 4px;font-weight:700;font-size:13px;color:#0f172a;">Client contact</h4><p style="margin:0;font-size:12px;color:#334155;line-height:1.5;">Sonya Walker<br/><a href="mailto:sonya@midnightwalker.co" style="color:#f9703e;text-decoration:none;">sonya@midnightwalker.co</a></p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 2: Goals & deliverables
    // -------------------------------------------------------------------------
    elements.push({
      id: generateId('col-goals'),
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 330,
      y: 60,
      width: 240,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Goals & deliverables',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Brief description note
    elements.push({
      id: generateId('note-brief-desc'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 345,
      y: 120,
      width: 210,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0 0 10px;font-size:12px;line-height:1.5;color:#334155;">Midnight Walker is releasing a Spring line of clothing which includes a line of unisex box t-shirts, utility vests, cargo pants and accessories.</p><p style="margin:0 0 4px;font-size:12px;color:#334155;">We require designs and patterns for all garments.</p><ul style="margin:0;padding-left:16px;font-size:12px;color:#475569;line-height:1.5;"><li>Top sizes: XS to XXL</li><li>Bottoms: 22" to 40" waist</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Design deliverables checklist
    elements.push({
      id: generateId('todo-deliverables'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 345,
      y: 310,
      width: 210,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Design deliverables:',
        tasks: [
          { id: 'd1', text: '1 x box t-shirt design', done: false },
          { id: 'd2', text: 'Patterns for XS, S, M, L, XL XXL', done: false },
          { id: 'd3', text: '3 x print designs', done: false },
        ],
      },
    } as CanvasElement)

    // Target audience board
    elements.push({
      id: generateId('board-target'),
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 345,
      y: 460,
      width: 210,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Target audience',
        childBoardId: generateId('b-target'),
        headerColor: '#64748b',
        cardCount: 0,
      },
    } as CanvasElement)

    // Target Audience.pdf file card
    elements.push({
      id: generateId('doc-target-pdf'),
      boardId: newBoardId,
      type: 'file',
      parentId: null,
      x: 330,
      y: 600,
      width: 240,
      height: 85,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Target Audience.pdf',
        mimeType: 'application/pdf',
        size: 356352,
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 3: Lookbook
    // -------------------------------------------------------------------------
    elements.push({
      id: generateId('col-lookbook'),
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 600,
      y: 60,
      width: 240,
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Lookbook',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Couple wearing t-shirts outdoors with orange circle graphic annotations
    elements.push({
      id: generateId('img-tshirt-prints'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 615,
      y: 120,
      width: 210,
      height: 270,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=600&auto=format&fit=crop&q=80',
        caption: 'Print designs on the front and back',
      },
    } as CanvasElement)

    // Inspiration Board Card
    elements.push({
      id: generateId('board-insp'),
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 615,
      y: 405,
      width: 210,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Inspiration',
        childBoardId: generateId('b-insp'),
        headerColor: '#c2410c',
        cardCount: 0,
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Right Section: Sweatshirt Mockup & Technical Spec Callouts
    // -------------------------------------------------------------------------
    const sweatshirtId = generateId('img-sweatshirt')
    elements.push({
      id: sweatshirtId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 880,
      y: 120,
      width: 270,
      height: 300,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80',
        caption: 'Oversized box cropped sweatshirt in heather grey',
      },
    } as CanvasElement)

    // Annotation note 1 (top right): "Thick ribbed neck"
    const neckCalloutId = generateId('note-ribbed')
    elements.push({
      id: neckCalloutId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1140,
      y: 80,
      width: 140,
      height: 50,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="text-align:center;font-size:12px;font-weight:600;color:#ffffff;line-height:36px;">Thick ribbed neck</div>',
        backgroundColor: '#94a3b8',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Line connector from callout to collar
    elements.push({
      id: generateId('line-neck'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1040,
      y: 105,
      width: 100,
      height: 40,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: neckCalloutId,
        targetId: sweatshirtId,
        sourceAnchor: 'left',
        targetAnchor: 'top',
        style: { stroke: '#475569', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // Annotation note 2 (bottom): "180 GSM cotton"
    const fabricCalloutId = generateId('note-gsm')
    elements.push({
      id: fabricCalloutId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 950,
      y: 470,
      width: 130,
      height: 50,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="text-align:center;font-size:12px;font-weight:600;color:#ffffff;line-height:36px;">180 GSM cotton</div>',
        backgroundColor: '#94a3b8',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Line connector pointing up to sweatshirt
    elements.push({
      id: generateId('line-gsm'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1015,
      y: 415,
      width: 2,
      height: 55,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: fabricCalloutId,
        targetId: sweatshirtId,
        sourceAnchor: 'top',
        targetAnchor: 'bottom',
        style: { stroke: '#475569', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 3. Fashion Brainstorm
// ---------------------------------------------------------------------------
export const fashionBrainstormTemplate: BoardTemplate = {
  id: 'fashion-brainstorm',
  title: 'Fashion Brainstorm',
  description: 'Mindmap exploration for Spring Streetwear: Design details, Materials & trims, Colours & washes, Construction & pattern tech',
  category: 'Fashion Design',
  headerColor: '#f9703e',
  iconName: 'Network',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Center Node: Spring Streetwear
    const centerNodeId = generateId('center-concept')
    elements.push({
      id: centerNodeId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 520,
      y: 340,
      width: 210,
      height: 55,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="margin:0;font-size:16px;font-weight:700;color:#0f172a;text-align:center;">Spring Streetwear</h3>',
        backgroundColor: '#ffffff',
        fontSize: 'medium',
      },
    } as CanvasElement)

    // Orange MWS Logo card above center node
    const orangeLogoSvg = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><rect width="240" height="240" fill="#ff6600"/><g fill="#ffa366" opacity="0.92"><polygon points="52,115 108,58 108,115"/><polygon points="94,115 150,58 150,115"/><polygon points="108,125 164,125 108,182"/><polygon points="150,125 206,125 150,182"/></g></svg>`
    )
    elements.push({
      id: generateId('center-logo'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 580,
      y: 225,
      width: 90,
      height: 90,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: `data:image/svg+xml;utf8,${orangeLogoSvg}`,
        caption: 'Midnight Walker',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Top Left Branch: Design (clean non-overlapping alignment)
    // -------------------------------------------------------------------------
    const designHeaderId = generateId('header-design')
    elements.push({
      id: designHeaderId,
      boardId: newBoardId,
      type: 'heading',
      parentId: null,
      x: 190,
      y: 35,
      width: 140,
      height: 36,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: 'Design',
        size: 'medium',
        align: 'center',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-stitching'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 30,
      y: 85,
      width: 165,
      height: 55,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;">Visible stitching and distressing</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-loose'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 30,
      y: 155,
      width: 165,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;">Loose boxy fits</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-drawstrings'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 30,
      y: 215,
      width: 165,
      height: 50,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;">Featured drawstrings</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Sketch croquis (no overlap with left notes)
    elements.push({
      id: generateId('img-croquis-brainstorm'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 210,
      y: 85,
      width: 145,
      height: 255,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: '/templates/fashion-croquis.png',
        caption: 'Featured pockets',
      },
    } as CanvasElement)

    // Sweatshirt with clean neckline
    elements.push({
      id: generateId('img-sweatshirt-neck'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 370,
      y: 85,
      width: 145,
      height: 135,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400&auto=format&fit=crop&q=80',
        caption: 'Clean neckline',
      },
    } as CanvasElement)

    // Highlight note: Faded fabrics with featured drawstrings, stitching, prints
    elements.push({
      id: generateId('note-highlight-faded'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 370,
      y: 235,
      width: 145,
      height: 95,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;line-height:1.4;">Faded fabrics with <mark style="background:#ccff00;padding:1px 3px;font-weight:600;">featured drawstrings, stitching, prints</mark></p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector from Center to Design
    elements.push({
      id: generateId('line-center-design'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 350,
      y: 250,
      width: 170,
      height: 90,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerNodeId,
        targetId: designHeaderId,
        sourceAnchor: 'left',
        targetAnchor: 'bottom',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Top Right Branch: Materials (clean non-overlapping alignment)
    // -------------------------------------------------------------------------
    const materialsHeaderId = generateId('header-materials')
    elements.push({
      id: materialsHeaderId,
      boardId: newBoardId,
      type: 'heading',
      parentId: null,
      x: 890,
      y: 35,
      width: 150,
      height: 36,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: 'Materials',
        size: 'medium',
        align: 'center',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('img-cotton'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 780,
      y: 85,
      width: 165,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=400&auto=format&fit=crop&q=80',
        caption: 'Pre-shrunk enzyme cotton',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-avoid-zips'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 780,
      y: 210,
      width: 165,
      height: 42,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;text-align:center;">Avoid zips!</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('img-fabric-stack'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 780,
      y: 265,
      width: 165,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?w=400&auto=format&fit=crop&q=80',
        caption: 'Lyocell pre-washed',
      },
    } as CanvasElement)

    // Neon cord photo and link
    elements.push({
      id: generateId('img-neon-cord'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 965,
      y: 85,
      width: 225,
      height: 125,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544441893-675973e31985?w=600&auto=format&fit=crop&q=80',
        caption: '5mm twisted fluorescent neon cord',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('link-neon-cord'),
      boardId: newBoardId,
      type: 'link',
      parentId: null,
      x: 965,
      y: 225,
      width: 225,
      height: 95,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.ebay.com.au/itm/122580600981',
        title: '5mm twisted cord fluorescent neon',
        description: 'Material: 100% Polyester. High-visibility streetwear cord trim.',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-waxed'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 965,
      y: 335,
      width: 140,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;text-align:center;">Waxed threads</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector from Center to Materials
    elements.push({
      id: generateId('line-center-materials'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 730,
      y: 200,
      width: 160,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerNodeId,
        targetId: materialsHeaderId,
        sourceAnchor: 'right',
        targetAnchor: 'bottom',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Bottom Left Branch: Colours (3 native Color Swatches + working tie-dye image)
    // -------------------------------------------------------------------------
    const coloursHeaderId = generateId('header-colours')
    elements.push({
      id: coloursHeaderId,
      boardId: newBoardId,
      type: 'heading',
      parentId: null,
      x: 190,
      y: 440,
      width: 140,
      height: 36,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: 'Colours',
        size: 'medium',
        align: 'center',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('swatch-mint'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 50,
      y: 495,
      width: 100,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#7CF59F', name: 'Mint Green' },
    } as CanvasElement)

    elements.push({
      id: generateId('swatch-calypso'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 160,
      y: 495,
      width: 100,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#2B6982', name: 'Calypso' },
    } as CanvasElement)

    elements.push({
      id: generateId('swatch-orange'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 160,
      y: 615,
      width: 100,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#FF6600', name: 'Orange' },
    } as CanvasElement)

    // Working Tie-Dye Fabric Image
    elements.push({
      id: generateId('img-tiedye'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 275,
      y: 495,
      width: 155,
      height: 165,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=400&auto=format&fit=crop&q=80',
        caption: 'Faded colors',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-greens'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 275,
      y: 675,
      width: 155,
      height: 55,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#475569;">Greens, yellow, bright orange</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector from Center to Colours
    elements.push({
      id: generateId('line-center-colours'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 350,
      y: 395,
      width: 170,
      height: 80,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerNodeId,
        targetId: coloursHeaderId,
        sourceAnchor: 'left',
        targetAnchor: 'top',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Bottom Right Branch: Construction (clean alignment + vest pattern SVG)
    // -------------------------------------------------------------------------
    const constructionHeaderId = generateId('header-construction')
    elements.push({
      id: constructionHeaderId,
      boardId: newBoardId,
      type: 'heading',
      parentId: null,
      x: 860,
      y: 440,
      width: 150,
      height: 36,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: 'Construction',
        size: 'medium',
        align: 'center',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-flatfelled'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 980,
      y: 495,
      width: 210,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;">Flat-felled seam in legs of pants</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-copper'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 980,
      y: 555,
      width: 210,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;">Copper or metal stitching</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-hoodie-darts'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 735,
      y: 555,
      width: 150,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;text-align:center;">Hoodie with darts??</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Technical Pattern SVG (2 piece vest patterns)
    const vestPatternSvg = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220"><rect width="260" height="220" fill="#ffffff"/><g stroke="#334155" stroke-width="1.5" fill="#f8fafc"><path d="M30,20 L55,20 L65,45 L90,45 L95,100 L25,100 Z"/><path d="M145,20 L170,20 L180,45 L205,45 L210,100 L140,100 Z"/><path d="M30,120 L55,120 L65,145 L90,145 L95,200 L25,200 Z"/><path d="M145,120 L170,120 L180,145 L205,145 L210,200 L140,200 Z"/></g></svg>`
    )
    elements.push({
      id: generateId('img-pattern-vest'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 735,
      y: 615,
      width: 225,
      height: 205,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: `data:image/svg+xml;utf8,${vestPatternSvg}`,
        caption: '2 piece vest patterns',
      },
    } as CanvasElement)

    // Holographic authenticity label
    elements.push({
      id: generateId('img-hologram'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 980,
      y: 615,
      width: 175,
      height: 145,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=400&auto=format&fit=crop&q=80',
        caption: 'Embedded authenticity label',
      },
    } as CanvasElement)

    // Connector from Center to Construction
    elements.push({
      id: generateId('line-center-construction'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 730,
      y: 395,
      width: 160,
      height: 80,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerNodeId,
        targetId: constructionHeaderId,
        sourceAnchor: 'right',
        targetAnchor: 'top',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 4. Fashion Moodboard
// ---------------------------------------------------------------------------
export const fashionMoodboardTemplate: BoardTemplate = {
  id: 'fashion-moodboard',
  title: 'Fashion Moodboard',
  description: 'Streetwear visual identity moodboard: skate culture, oversized silhouettes, bold color accents & neon nocturnal aesthetic',
  category: 'Fashion Design',
  headerColor: '#f9703e',
  iconName: 'Palette',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Column 1 Top: Woman in oversized bright yellow/orange jacket
    elements.push({
      id: generateId('img-yellow-jacket'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 140,
      width: 270,
      height: 310,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80',
        caption: 'Oversized nylon technical jacket',
      },
    } as CanvasElement)

    // Column 1 Bottom: Orange MW emblem brand card
    elements.push({
      id: generateId('img-mw-card'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 470,
      width: 270,
      height: 270,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=800&auto=format&fit=crop&q=80',
        caption: 'MWS Interlocking Identity',
      },
    } as CanvasElement)

    // Column 2 Top: Skateboarder footwear and baggy pants
    elements.push({
      id: generateId('img-skater'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 350,
      y: 20,
      width: 260,
      height: 440,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1520045892732-304bc3ac5d8e?w=800&auto=format&fit=crop&q=80',
        caption: 'Skate culture & relaxed silhouette',
      },
    } as CanvasElement)

    // Column 2 Bottom: Blue Hoodie Cutout
    elements.push({
      id: generateId('img-blue-hoodie'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 350,
      y: 480,
      width: 260,
      height: 310,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80',
        caption: 'Heavyweight Blue Violet hoodie',
      },
    } as CanvasElement)

    // Column 3 Top: Red neon dramatic portrait of models in trench coats
    elements.push({
      id: generateId('img-red-neon'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 630,
      y: 70,
      width: 230,
      height: 430,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&auto=format&fit=crop&q=80',
        caption: 'Night corridor mood',
      },
    } as CanvasElement)

    // Column 3 Right: Navy typography card "Gritty Comfortable For her"
    elements.push({
      id: generateId('note-gritty'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 880,
      y: 70,
      width: 140,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="margin:0 0 10px;font-size:16px;font-weight:700;color:#ffffff;line-height:1.4;">Gritty<br/><br/>Comfortable<br/><br/>For her</h3>',
        backgroundColor: '#1e293b',
        fontSize: 'medium',
      },
    } as CanvasElement)

    // Color Swatch 1: Crusta
    elements.push({
      id: generateId('swatch-crusta'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 880,
      y: 270,
      width: 140,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<div style="height:60px;background:#F7813A;border-radius:3px;margin-bottom:6px;"></div>
        <div style="font-size:11px;font-weight:700;color:#0f172a;">#F7813A</div>
        <div style="font-size:10px;color:#64748b;">Crusta</div>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Color Swatch 2: Blue Violet
    elements.push({
      id: generateId('swatch-violet'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 630,
      y: 520,
      width: 230,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<div style="height:60px;background:#5040BA;border-radius:3px;margin-bottom:6px;"></div>
        <div style="font-size:11px;font-weight:700;color:#0f172a;">#5040BA</div>
        <div style="font-size:10px;color:#64748b;">Blue Violet</div>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Color Swatch 3: Alizarin Crimson
    elements.push({
      id: generateId('swatch-alizarin'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 880,
      y: 520,
      width: 140,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<div style="height:60px;background:#EC1F26;border-radius:3px;margin-bottom:6px;"></div>
        <div style="font-size:11px;font-weight:700;color:#0f172a;">#EC1F26</div>
        <div style="font-size:10px;color:#64748b;">Alizarin Crimson</div>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Graffiti tag: "Street" (red oval graphic note)
    elements.push({
      id: generateId('note-graffiti'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 710,
      width: 260,
      height: 100,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;"><span style="font-family:cursive,sans-serif;font-size:42px;font-weight:900;color:#dc2626;border:3px solid #dc2626;border-radius:50%;padding:4px 28px;transform:rotate(-8deg);">Street</span></div>',
        backgroundColor: '#ffffff',
        fontSize: 'medium',
      },
    } as CanvasElement)

    // Bokeh night city photo
    elements.push({
      id: generateId('img-bokeh'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 630,
      y: 670,
      width: 390,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?w=800&auto=format&fit=crop&q=80',
        caption: 'Nocturnal urban lights & traffic bokeh',
      },
    } as CanvasElement)

    // Column 4: Woman walking with coffee, bucket hat, cargo jeans
    elements.push({
      id: generateId('img-cargo-jeans'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 1040,
      y: 190,
      width: 270,
      height: 520,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=800&auto=format&fit=crop&q=80',
        caption: 'Wide-leg utility denim cargo pants',
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 5. Fashion Lookbook
// ---------------------------------------------------------------------------
export const fashionLookbookTemplate: BoardTemplate = {
  id: 'fashion-lookbook',
  title: 'Fashion Lookbook',
  description: 'Editorial lookbook: 3 signature streetwear looks with model measurements, garment styling breakdown and checklist',
  category: 'Fashion Design',
  headerColor: '#f9703e',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // -------------------------------------------------------------------------
    // Look 01 (Red Badge)
    // -------------------------------------------------------------------------
    const photoLook1Id = generateId('img-look1')
    elements.push({
      id: photoLook1Id,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 40,
      width: 380,
      height: 590,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80',
        caption: 'Look 01 editorial shoot',
      },
    } as CanvasElement)

    // Red Look 01 Badge
    elements.push({
      id: generateId('badge-look1'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 50,
      y: 530,
      width: 140,
      height: 55,
      zIndex: 4,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="margin:0;font-size:20px;font-weight:800;color:#ffffff;line-height:38px;padding-left:12px;">Look 01</h3>',
        backgroundColor: '#dc2626',
        fontSize: 'medium',
      },
    } as CanvasElement)

    // Model spec caption card
    elements.push({
      id: generateId('note-spec1'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 635,
      width: 380,
      height: 48,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;line-height:28px;"><strong>Monique</strong> Height 5\'10", Bust 31", Waist 23", Hips 31"</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Checklist Card: Look created with
    const todoLook1Id = generateId('todo-look1')
    elements.push({
      id: todoLook1Id,
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 100,
      y: 730,
      width: 290,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Look created with:',
        tasks: [
          { id: 'l1-1', text: 'Dark gray hoodie', done: false },
          { id: 'l1-2', text: 'Wrap around grey cargo pants', done: false },
          { id: 'l1-3', text: 'Nike nighthawk hightops', done: false },
          { id: 'l1-4', text: 'Red baseball cap', done: false },
          { id: 'l1-5', text: 'Silver accessories', done: false },
        ],
      },
    } as CanvasElement)

    // Connector arrow down to checklist
    elements.push({
      id: generateId('line-look1'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 245,
      y: 685,
      width: 2,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: photoLook1Id,
        targetId: todoLook1Id,
        sourceAnchor: 'bottom',
        targetAnchor: 'top',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Look 02 (Ochre Yellow Badge)
    // -------------------------------------------------------------------------
    const photoLook2Id = generateId('img-look2')
    elements.push({
      id: photoLook2Id,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 480,
      y: 40,
      width: 380,
      height: 590,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1520045892732-304bc3ac5d8e?w=800&auto=format&fit=crop&q=80',
        caption: 'Look 02 editorial shoot',
      },
    } as CanvasElement)

    // Ochre Yellow Look 02 Badge
    elements.push({
      id: generateId('badge-look2'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 470,
      y: 530,
      width: 140,
      height: 55,
      zIndex: 4,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="margin:0;font-size:20px;font-weight:800;color:#ffffff;line-height:38px;padding-left:12px;">Look 02</h3>',
        backgroundColor: '#d97706',
        fontSize: 'medium',
      },
    } as CanvasElement)

    // Model spec caption card
    elements.push({
      id: generateId('note-spec2'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 480,
      y: 635,
      width: 380,
      height: 48,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;line-height:28px;"><strong>Sandeep</strong> Height 6\'1", Chest 40", Waist 32", Hips 35"</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Checklist Card: Look created with
    const todoLook2Id = generateId('todo-look2')
    elements.push({
      id: todoLook2Id,
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 525,
      y: 730,
      width: 290,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Look created with:',
        tasks: [
          { id: 'l2-1', text: 'Dark blue sweatshirt with army patches', done: false },
          { id: 'l2-2', text: 'Distressed light blue baggy jeans', done: false },
          { id: 'l2-3', text: 'Yellow trucker cap', done: false },
          { id: 'l2-4', text: 'Jordan UCLA dunks', done: false },
          { id: 'l2-5', text: 'Cuffed knuckle ring', done: false },
        ],
      },
    } as CanvasElement)

    // Connector arrow down to checklist
    elements.push({
      id: generateId('line-look2'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 670,
      y: 685,
      width: 2,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: photoLook2Id,
        targetId: todoLook2Id,
        sourceAnchor: 'bottom',
        targetAnchor: 'top',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Look 03 (Maroon Burgundy Badge)
    // -------------------------------------------------------------------------
    const photoLook3Id = generateId('img-look3')
    elements.push({
      id: photoLook3Id,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 900,
      y: 40,
      width: 380,
      height: 590,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&auto=format&fit=crop&q=80',
        caption: 'Look 03 editorial shoot',
      },
    } as CanvasElement)

    // Maroon Look 03 Badge
    elements.push({
      id: generateId('badge-look3'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 890,
      y: 530,
      width: 140,
      height: 55,
      zIndex: 4,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="margin:0;font-size:20px;font-weight:800;color:#ffffff;line-height:38px;padding-left:12px;">Look 03</h3>',
        backgroundColor: '#991b1b',
        fontSize: 'medium',
      },
    } as CanvasElement)

    // Model spec caption card
    elements.push({
      id: generateId('note-spec3'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 900,
      y: 635,
      width: 380,
      height: 48,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:12px;color:#334155;line-height:28px;"><strong>Taylor</strong> Height 5\'9", Bust 32", Waist 24", Hips 33"</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Checklist Card: Look created with
    const todoLook3Id = generateId('todo-look3')
    elements.push({
      id: todoLook3Id,
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 945,
      y: 730,
      width: 290,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Look created with:',
        tasks: [
          { id: 'l3-1', text: 'Oversize drop red hoodie', done: false },
          { id: 'l3-2', text: 'Black wash jogger pants', done: false },
          { id: 'l3-3', text: 'Chuck Taylors deep red', done: false },
          { id: 'l3-4', text: 'Pink woven beanie', done: false },
          { id: 'l3-5', text: 'Cross body bag in black', done: false },
        ],
      },
    } as CanvasElement)

    // Connector arrow down to checklist
    elements.push({
      id: generateId('line-look3'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1090,
      y: 685,
      width: 2,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: photoLook3Id,
        targetId: todoLook3Id,
        sourceAnchor: 'bottom',
        targetAnchor: 'top',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    return elements
  },
}

export const ALL_FASHION_DESIGN_TEMPLATES: BoardTemplate[] = [
  fashionProjectPlanTemplate,
  fashionDesignBriefTemplate,
  fashionBrainstormTemplate,
  fashionMoodboardTemplate,
  fashionLookbookTemplate,
]
