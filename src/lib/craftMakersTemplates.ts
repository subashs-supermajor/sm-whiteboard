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
// 1. Craft Project Plan
// ---------------------------------------------------------------------------
export const craftProjectPlanTemplate: BoardTemplate = {
  id: 'craft-project-plan',
  title: 'Craft Project Plan',
  description: 'Paper homewares roadmap: business brief, book references, diecut sheets, timeline hours, and materials',
  category: 'Craft & Makers',
  headerColor: '#e11d48',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Column 1: About the project
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 260,
      height: 720,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'About the project', color: '#f8fafc' },
    } as CanvasElement)

    // Image inside Col 1: Hanging origami geometric polyhedron lanterns
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      order: 0,
      x: 75,
      y: 110,
      width: 230,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80',
        caption: 'Hanging geometric polyhedron pendants',
      },
    } as CanvasElement)

    // Document inside Col 1: Business Brief
    elements.push({
      id: generateId('document'),
      boardId: newBoardId,
      type: 'document',
      parentId: col1Id,
      order: 1,
      x: 75,
      y: 330,
      width: 230,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Business Brief',
        appearance: 'icon',
        iconColor: '#3b82f6',
        html: '<h3>Pure Paper Homewares Brief</h3><p>Pure Paper Homewares crafts bespoke, sustainable paper lighting and homewares. Our mission is to combine Scandinavian minimalism with intricate Japanese origami folding techniques to brighten living spaces sustainably.</p><p>We aim to design easily shipped, flat-pack products that unfold into beautiful functional objects.</p>',
      },
    } as CanvasElement)

    // Note inside Col 1: Pure Paper Homewares description
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      order: 2,
      x: 75,
      y: 430,
      width: 230,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Pure Paper Homewares</h3><p>Eco-friendly paper homewares. Simple and stylish designs that can elevate any space.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'medium',
        fontFamily: 'serif',
      },
    } as CanvasElement)

    // To-do below Col 1: Tasks this week
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 60,
      y: 800,
      width: 260,
      height: 160,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Tasks this week',
        tasks: [
          { id: 't1', text: 'Brainstorm design ideas', done: true },
          { id: 't2', text: 'Explore 3 shapes for pendant lights', done: false },
          { id: 't3', text: 'Source eco paper supplier', done: false },
        ],
      },
    } as CanvasElement)

    // Column 2: Inspiration
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 350,
      y: 60,
      width: 260,
      height: 720,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Inspiration', color: '#f8fafc' },
    } as CanvasElement)

    // Image inside Col 2: Open origami craft book with folding rosette
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col2Id,
      order: 0,
      x: 365,
      y: 110,
      width: 230,
      height: 220,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80',
        caption: 'Folding diagrams and paper construction patterns',
      },
    } as CanvasElement)

    // Note inside Col 2: Mission Statement
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      order: 1,
      x: 365,
      y: 350,
      width: 230,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p>Create a positive impact on the environment while offering consumers functional and beautiful objects that brighten their spaces.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Board 1 inside Col 2: Brainstorm
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      order: 2,
      x: 365,
      y: 490,
      width: 230,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Brainstorm',
        childBoardId: generateId('board'),
        headerColor: '#16a34a',
        cardCount: 0,
      },
    } as CanvasElement)

    // Board 2 inside Col 2: Moodboard
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      order: 3,
      x: 365,
      y: 590,
      width: 230,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Moodboard',
        childBoardId: generateId('board'),
        headerColor: '#e11d48',
        cardCount: 0,
      },
    } as CanvasElement)

    // Column 3: Design
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 640,
      y: 60,
      width: 250,
      height: 180,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Design', color: '#f8fafc' },
    } as CanvasElement)

    // File inside Col 3: Lamp_diecut_2.pdf
    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: col3Id,
      order: 0,
      x: 655,
      y: 110,
      width: 220,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Lamp_diecut_2.pdf',
        mimeType: 'application/pdf',
        size: 464896,
      },
    } as CanvasElement)

    // Board Card: Product materials list
    const materialsBoardId = generateId('board')
    elements.push({
      id: materialsBoardId,
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 670,
      y: 280,
      width: 170,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Product materials list',
        childBoardId: generateId('board'),
        headerColor: '#f43f5e',
        cardCount: 0,
      },
    } as CanvasElement)

    // Table: Project timeline
    elements.push({
      id: generateId('table'),
      boardId: newBoardId,
      type: 'table',
      parentId: null,
      x: 930,
      y: 60,
      width: 350,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        headerRow: true,
        rows: [
          ['Phase', 'Hours', 'Done'],
          ['Design exploration', '10', '✓'],
          ['Lighting & object design concepts', '60', ''],
          ['Manufacturing', '12', ''],
          ['Product marketing', '24', ''],
          ['Total', '106', ''],
        ],
      },
    } as CanvasElement)

    // Image: Red Origami Star
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 670,
      y: 430,
      width: 180,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=80',
        caption: 'Red geometric origami ornament',
      },
    } as CanvasElement)

    // Large Hero Image: Pastel origami vases (peach, pink, yellow, green)
    const vasesImageId = generateId('image')
    elements.push({
      id: vasesImageId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 880,
      y: 290,
      width: 360,
      height: 420,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?w=800&auto=format&fit=crop&q=80',
        caption: 'Easily assembled, cleaned, and shipped anywhere around the world. Pendant lamps, vases and decorative objects.',
      },
    } as CanvasElement)

    // Comment Card on vases image
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1130,
      y: 530,
      width: 260,
      height: 120,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Sonia &bull; <span style="font-size: 11px; color: #64748b; font-weight: normal;">20 July 2025</span></h3><p style="font-size: 13px; color: #1e293b;">Hey <strong>@gelec</strong>, did you talk to Simon about the waterproof paper samples?</p><p style="font-size: 11px; color: #2563eb; font-weight: 500; margin-top: 6px;">Reply</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector Line from materials list board to vases
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 770,
      y: 330,
      width: 110,
      height: 50,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: materialsBoardId,
        targetId: vasesImageId,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: {
          stroke: '#16a34a',
          strokeWidth: 2,
          dash: 'solid',
          path: 'curved',
          arrowEnd: true,
        },
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 2. Craft Brainstorm
// ---------------------------------------------------------------------------
export const craftBrainstormTemplate: BoardTemplate = {
  id: 'craft-brainstorm',
  title: 'Craft Brainstorm',
  description: 'Mindmap ideation for paper homewares: shapes & origami designs, materials, assembly, and product range',
  category: 'Craft & Makers',
  headerColor: '#0284c7',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Central Lamp Image
    const centerLampId = generateId('image')
    elements.push({
      id: centerLampId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 600,
      y: 110,
      width: 200,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&auto=format&fit=crop&q=80',
        caption: 'Dark grey twisted origami pendant shade',
      },
    } as CanvasElement)

    // Central Hub Card: Pure Paper Homewares
    const centerHubId = generateId('note')
    elements.push({
      id: centerHubId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 570,
      y: 330,
      width: 260,
      height: 140,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="text-align: center; margin-bottom: 6px;">Pure Paper Homewares</h3><p style="text-align: center; font-size: 12px; color: #475569;">Eco-friendly paper homewares. Stylish and timeless wax paper designs that can elevate any space.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'medium',
        fontFamily: 'serif',
      },
    } as CanvasElement)

    // Branch 1: Shapes & designs (Top-Left)
    const shapesBadgeId = generateId('note')
    elements.push({
      id: shapesBadgeId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 180,
      y: 50,
      width: 170,
      height: 44,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="text-align: center; color: #ffffff; margin: 0;">Shapes & designs</h4>',
        backgroundColor: '#0f766e',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // "focus" annotation note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 320,
      y: 15,
      width: 70,
      height: 35,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<span style="color: #ea580c; font-style: italic; font-weight: bold;">focus</span>',
        backgroundColor: '#fffbeb',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Image: Green faceted paper pendant
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 100,
      y: 110,
      width: 220,
      height: 190,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=80',
        caption: 'Green pleated geometric pendant',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 10,
      y: 230,
      width: 160,
      height: 50,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 12px;">Japanese inspired origami</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 330,
      y: 180,
      width: 70,
      height: 32,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<strong style="color: #4d7c0f; font-size: 11px;">Minimal</strong>',
        backgroundColor: '#fef08a',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Image: Interlocking grey cardboard
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 230,
      y: 270,
      width: 170,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1582562124811-c09040d0a901?w=800&auto=format&fit=crop&q=80',
        caption: 'Interlocking structural slots',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 40,
      y: 330,
      width: 200,
      height: 50,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 12px;">More organic and natural lines and textures?</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 70,
      y: 410,
      width: 170,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 12px;">Seasonal colours and prints</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 250,
      y: 410,
      width: 160,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 12px;">Thicker card that interlocks</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Connector Line: Center -> Shapes & designs
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 350,
      y: 80,
      width: 220,
      height: 250,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerHubId,
        targetId: shapesBadgeId,
        sourceAnchor: 'left',
        targetAnchor: 'bottom',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'curved', arrowEnd: true },
      },
    } as CanvasElement)

    // Branch 2: Materials (Top-Right)
    const materialsBadgeId = generateId('note')
    elements.push({
      id: materialsBadgeId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 820,
      y: 80,
      width: 160,
      height: 44,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="text-align: center; color: #ffffff; margin: 0;">Materials</h4>',
        backgroundColor: '#b91c1c',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Image: Colorful translucent sheets fan
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 960,
      y: 60,
      width: 180,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=800&auto=format&fit=crop&q=80',
        caption: 'Wax paper with vegetable dyes',
      },
    } as CanvasElement)

    // Image: Hands folding paper
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 1160,
      y: 80,
      width: 130,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1582562124811-c09040d0a901?w=800&auto=format&fit=crop&q=80',
        caption: 'Folding tests',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1150,
      y: 210,
      width: 150,
      height: 55,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 11px;">Double sided paper to change appearance</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 880,
      y: 210,
      width: 170,
      height: 50,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 12px;">Wax paper with vegetable dyes</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Swatch: Rice paper
    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 840,
      y: 290,
      width: 110,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#16a34a',
        name: 'Rice paper',
      },
    } as CanvasElement)

    // Link: Recycled paper supplier
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: null,
      x: 960,
      y: 280,
      width: 240,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.paperplace.com/au/collections/translucent',
        title: 'Recycled Speckletone Translucent Paper',
        description: 'Sustainable translucent vellum paper with natural speckles for diffuser lamps.',
      },
    } as CanvasElement)

    // Note annotation: 100% recycled
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1170,
      y: 310,
      width: 110,
      height: 45,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<span style="color: #475569; font-weight: bold; font-family: cursive;">100% recycled</span>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Connector Line: Center -> Materials
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 830,
      y: 110,
      width: 160,
      height: 220,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerHubId,
        targetId: materialsBadgeId,
        sourceAnchor: 'right',
        targetAnchor: 'bottom',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'curved', arrowEnd: true },
      },
    } as CanvasElement)

    // Branch 3: Assembly (Bottom-Left)
    const assemblyBadgeId = generateId('note')
    elements.push({
      id: assemblyBadgeId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 230,
      y: 530,
      width: 150,
      height: 44,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="text-align: center; color: #ffffff; margin: 0;">Assembly</h4>',
        backgroundColor: '#9333ea',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Image: Black origami lamp
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 40,
      y: 510,
      width: 170,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&auto=format&fit=crop&q=80',
        caption: 'Low profile dark origami shade',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 40,
      y: 680,
      width: 170,
      height: 48,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 11px; color: #15803d; font-weight: bold;">Led globe to avoid fire hazards</p>',
        backgroundColor: '#f0fdf4',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 230,
      y: 600,
      width: 150,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 12px;">Postable in an envelope</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 240,
      y: 660,
      width: 150,
      height: 55,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 11px;">Sell PDF of designs to cut out at home?</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 180,
      y: 740,
      width: 130,
      height: 45,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<strong style="margin: 0; font-size: 12px;">No glue!</strong>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Image: Pink vase mockup
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 360,
      y: 570,
      width: 130,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?w=800&auto=format&fit=crop&q=80',
        caption: 'Mockup',
      },
    } as CanvasElement)

    // Connector Line: Center -> Assembly
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 300,
      y: 470,
      width: 270,
      height: 80,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerHubId,
        targetId: assemblyBadgeId,
        sourceAnchor: 'left',
        targetAnchor: 'right',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'curved', arrowEnd: true },
      },
    } as CanvasElement)

    // Branch 4: Product range (Bottom-Right)
    const productRangeBadgeId = generateId('note')
    elements.push({
      id: productRangeBadgeId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 860,
      y: 520,
      width: 150,
      height: 44,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="text-align: center; color: #ffffff; margin: 0;">Product range</h4>',
        backgroundColor: '#78350f',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Image: Red 3D Origami Star
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 900,
      y: 510,
      width: 150,
      height: 150,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=80',
        caption: 'Origami Star',
      },
    } as CanvasElement)

    // Image: White paper folded wall hanging art
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 1040,
      y: 570,
      width: 160,
      height: 220,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80',
        caption: 'Hanging art for walls',
      },
    } as CanvasElement)

    // Checklist: Product types
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 770,
      y: 630,
      width: 180,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Lineup',
        tasks: [
          { id: 'p1', text: 'Pendant lights', done: false },
          { id: 'p2', text: 'Vases (glass vase covers)', done: false },
          { id: 'p3', text: 'Hanging mobiles', done: false },
          { id: 'p4', text: 'Seasonal decorations', done: false },
          { id: 'p5', text: 'Kids toys and characters', done: false },
        ],
      },
    } as CanvasElement)

    // Connector Line: Center -> Product range
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 830,
      y: 470,
      width: 100,
      height: 60,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerHubId,
        targetId: productRangeBadgeId,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'curved', arrowEnd: true },
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 3. Craft Moodboard
// ---------------------------------------------------------------------------
export const craftMoodboardTemplate: BoardTemplate = {
  id: 'craft-moodboard',
  title: 'Craft Moodboard',
  description: 'Visual curation for paper homewares: faceted pendants, geometric vases, palettes & textures',
  category: 'Craft & Makers',
  headerColor: '#ec4899',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Top-left image: Folded multi-color origami lamp
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 130,
      y: 60,
      width: 160,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80',
        caption: 'Paper construction',
      },
    } as CanvasElement)

    // Top-center hero image: Twisted red origami pendant shade
    const redLampId = generateId('image')
    elements.push({
      id: redLampId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 520,
      y: 40,
      width: 330,
      height: 420,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1517991104123-1d56a6e81ed9?w=800&auto=format&fit=crop&q=80',
        caption: 'Wedding scrapbook',
      },
    } as CanvasElement)

    // Note pointing to the red lamp
    const lampNoteId = generateId('note')
    elements.push({
      id: lampNoteId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 330,
      y: 70,
      width: 160,
      height: 55,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin: 0; font-size: 12px; font-weight: 500;">Twisted lamp design</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    // Curved connector pointing from note to red lamp
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 480,
      y: 90,
      width: 80,
      height: 50,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: lampNoteId,
        targetId: redLampId,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: { stroke: '#1e293b', strokeWidth: 1.5, dash: 'solid', path: 'curved', arrowEnd: true },
      },
    } as CanvasElement)

    // Center-left: Close-up of pink geometric origami faceted container
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 270,
      y: 160,
      width: 250,
      height: 340,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1582562124811-c09040d0a901?w=800&auto=format&fit=crop&q=80',
        caption: 'Handheld paper facet study',
      },
    } as CanvasElement)

    // Left-middle image: Flatlay of geometric translucent stickers & pattern tapes
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 30,
      y: 310,
      width: 230,
      height: 330,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=800&auto=format&fit=crop&q=80',
        caption: 'Translucent tape overlays and color grids',
      },
    } as CanvasElement)

    // Bottom-left swatch: Shadow Green
    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 90,
      y: 670,
      width: 110,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#94a3b8',
        name: 'Shadow Green',
      },
    } as CanvasElement)

    // CAD wireframe sketch drawing card
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 230,
      y: 530,
      width: 190,
      height: 270,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&auto=format&fit=crop&q=80',
        caption: 'Parametric origami wireframe',
      },
    } as CanvasElement)

    // Center-bottom tall image: Pink origami vase with fresh green plant stems
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 460,
      y: 470,
      width: 210,
      height: 380,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?w=800&auto=format&fit=crop&q=80',
        caption: 'Wedding Scrapbook',
      },
    } as CanvasElement)

    // Line diagram: Accordion folded cylinder
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 690,
      y: 510,
      width: 140,
      height: 230,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80',
        caption: 'Pleat structure breakdown',
      },
    } as CanvasElement)

    // Spectrum texture image: Prismatic fluted translucent effects
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 840,
      y: 480,
      width: 240,
      height: 350,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=800&auto=format&fit=crop&q=80',
        caption: 'Translucent paper effects',
      },
    } as CanvasElement)

    // Right column color swatches
    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 870,
      y: 110,
      width: 110,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#ec4899',
        name: 'Deep blush',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 870,
      y: 270,
      width: 110,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#84cc16',
        name: 'Taste',
      },
    } as CanvasElement)

    // Right hero image: Hand holding string of origami polyhedron mobile
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 990,
      y: 90,
      width: 220,
      height: 370,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80',
        caption: 'Paper construction',
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 4. Craft Materials List
// ---------------------------------------------------------------------------
export const craftMaterialsListTemplate: BoardTemplate = {
  id: 'craft-materials-list',
  title: 'Craft Materials List',
  description: 'Paper stocks, craft cutting tools, packaging, branding stamps, and supplier links',
  category: 'Craft & Makers',
  headerColor: '#059669',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Column 1: Product materials
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 740,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Product materials', color: '#f8fafc' },
    } as CanvasElement)

    // Checklist inside Col 1: Product materials
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col1Id,
      order: 0,
      x: 75,
      y: 110,
      width: 220,
      height: 240,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Material Orders',
        tasks: [
          { id: 'm1', text: '300 sheets Doggett Recycled Offset 220GSM', done: false },
          { id: 'm2', text: 'Royal Pink x 200', done: false },
          { id: 'm3', text: 'Pale Sky x 200', done: false },
          { id: 'm4', text: 'Cream x 200', done: false },
          { id: 'm5', text: 'Cricut Cutter Pro V2', done: false },
          { id: 'm6', text: 'Additional blades', done: false },
          { id: 'm7', text: 'Bunker adhesive enviro glue', done: false },
        ],
      },
    } as CanvasElement)

    // Link card inside Col 1: Ball & Doggett Papers
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col1Id,
      order: 1,
      x: 75,
      y: 370,
      width: 220,
      height: 320,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://products.ballanddoggett.com.au/recycled',
        title: 'Recycled - Ball & Doggett Papers',
        description: 'Offset papers, packaging, wide format media, digital papers, self-adhesives.',
        imageUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=800&auto=format&fit=crop&q=80',
      },
    } as CanvasElement)

    // Column 2: Packaging
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 330,
      y: 60,
      width: 250,
      height: 740,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Packaging', color: '#f8fafc' },
    } as CanvasElement)

    // Checklist inside Col 2: Packaging
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col2Id,
      order: 0,
      x: 345,
      y: 110,
      width: 220,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Packaging Supplies',
        tasks: [
          { id: 'pkg1', text: 'Custom printed sleeves with company logo', done: false },
          { id: 'pkg2', text: 'Stickers for sealing', done: false },
          { id: 'pkg3', text: 'Custom tissue paper with logo print', done: false },
          { id: 'pkg4', text: 'Embossing stamp', done: false },
          { id: 'pkg5', text: '4 rolls of clear tape', done: false },
        ],
      },
    } as CanvasElement)

    // Link card inside Col 2: Round Stickers (MOO)
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col2Id,
      order: 1,
      x: 345,
      y: 330,
      width: 220,
      height: 360,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.moo.com/au/stickers/round',
        title: 'Round Stickers',
        description: 'Design and print personalised Round Stickers & Labels. Upload your logos, images and add text to get your brand out there with unique circular stickers.',
        imageUrl: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800&auto=format&fit=crop&q=80',
      },
    } as CanvasElement)

    // Column 3: Delivery items
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 600,
      y: 60,
      width: 250,
      height: 740,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Delivery items', color: '#f8fafc' },
    } as CanvasElement)

    // Checklist inside Col 3: Delivery items
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col3Id,
      order: 0,
      x: 615,
      y: 110,
      width: 220,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Dispatch Setup',
        tasks: [
          { id: 'd1', text: 'Label maker', done: true },
          { id: 'd2', text: 'A5, A4 and A3 reinforced cardboard envelopes', done: false },
          { id: 'd3', text: 'Set up business postal delivery account', done: false },
          { id: 'd4', text: 'Set up secondary Etsy store front', done: false },
        ],
      },
    } as CanvasElement)

    // Stamp Artwork Graphic inside Col 3: PURE PAPER Logo
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      order: 1,
      x: 615,
      y: 330,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="border: 4px solid #1e1b4b; padding: 18px 12px; text-align: center; margin-bottom: 8px;"><h1 style="font-size: 26px; font-weight: 900; letter-spacing: 2px; color: #1e1b4b; margin: 0; line-height: 1.1;">PURE<br/>PAPER</h1></div><p style="font-size: 11px; color: #64748b; text-align: center; margin: 0;">Artwork for stamp</p>',
        backgroundColor: '#ffffff',
        fontSize: 'medium',
      },
    } as CanvasElement)

    // Right Section Hero Image: First 3 pendant lamp designs
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 880,
      y: 60,
      width: 360,
      height: 640,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80',
        caption: 'First 3 pendant lamp designs',
      },
    } as CanvasElement)

    // Sticker Colors Swatch Palette
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1110,
      y: 390,
      width: 240,
      height: 160,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display: flex; height: 90px; border-radius: 4px; overflow: hidden; margin-bottom: 8px;"><div style="flex: 1; background-color: #242b5a;" title="#242b5a"></div><div style="flex: 1; background-color: #5b828a;" title="#5b828a"></div><div style="flex: 1; background-color: #e9dbcb;" title="#e9dbcb"></div><div style="flex: 1; background-color: #e95d43;" title="#e95d43"></div></div><p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 500;">Sticker colors</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 5. Craft Project Timeline
// ---------------------------------------------------------------------------
export const craftProjectTimelineTemplate: BoardTemplate = {
  id: 'craft-project-timeline',
  title: 'Craft Project Timeline',
  description: 'Linear development phases: Design, Production, Launch, and Etsy opening with durations and deliverables',
  category: 'Craft & Makers',
  headerColor: '#6366f1',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Phase 1 Column: Design
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 760,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Design', color: '#f8fafc' },
    } as CanvasElement)

    // Note in Col 1: Design Objectives & Activities
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      order: 0,
      x: 75,
      y: 110,
      width: 220,
      height: 400,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin-bottom: 8px;"><strong>Objective:</strong> To create a unique and appealing range of eco-friendly paper homewares that align with our sustainability goals and design philosophy.</p><p style="margin-bottom: 4px;"><strong>Activities:</strong></p><ul style="padding-left: 14px; margin: 0; font-size: 11px; line-height: 1.45;"><li><strong>Research and Inspiration:</strong> Investigate eco-friendly trends and paper\'s potential in homeware products.</li><li><strong>Concept Development:</strong> Sketch simple, stylish, and functional designs consistent with the brand\'s aesthetic.</li><li><strong>Prototype Creation:</strong> Craft and test key product prototypes for quality and appeal.</li><li><strong>Feedback and Iteration:</strong> Refine designs post-focus group feedback to boost appeal and functionality.</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Deliverables To-do in Col 1
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col1Id,
      order: 1,
      x: 75,
      y: 530,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Deliverables:',
        tasks: [
          { id: 'del1', text: 'A finalized lineup of paper homeware products ready for production', done: false },
          { id: 'del2', text: '3 x lampshades', done: false },
          { id: 'del3', text: '3 x vases', done: false },
        ],
      },
    } as CanvasElement)

    // Phase 2 Column: Production
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 370,
      y: 60,
      width: 250,
      height: 760,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Production', color: '#f8fafc' },
    } as CanvasElement)

    // Note in Col 2: Production Objectives & Activities
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      order: 0,
      x: 385,
      y: 110,
      width: 220,
      height: 400,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin-bottom: 8px;"><strong>Objective:</strong> To develop and prepare the product line for launch, ensuring all items are produced sustainably and meet quality standards.</p><p style="margin-bottom: 4px;"><strong>Activities:</strong></p><ul style="padding-left: 14px; margin: 0; font-size: 11px; line-height: 1.45;"><li><strong>Material Sourcing:</strong> Source high-quality, sustainable paper and partner with environmentally aligned suppliers.</li><li><strong>Production Process Setup:</strong> Establish an eco-friendly production line that reduces waste and conserves energy.</li><li><strong>Quality Assurance:</strong> Enforce strict testing to ensure product durability, safety, and sustainability.</li><li><strong>Packaging Design:</strong> Create eco-friendly packaging that aligns with the brand and protects products during shipping.</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Deliverables To-do in Col 2
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col2Id,
      order: 1,
      x: 385,
      y: 530,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Deliverables:',
        tasks: [
          { id: 'del_p1', text: 'A sustainable production line ready to manufacture designed products', done: false },
          { id: 'del_p2', text: 'Eco-friendly packaging ready for product launch', done: false },
        ],
      },
    } as CanvasElement)

    // Connector Arrow 1: Col 1 -> Col 2 ("2 weeks")
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 310,
      y: 90,
      width: 60,
      height: 30,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: col1Id,
        targetId: col2Id,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        label: '2 weeks',
        labelFilled: true,
        style: { stroke: '#475569', strokeWidth: 2, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // Phase 3 Column: Launch
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 680,
      y: 60,
      width: 250,
      height: 760,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Launch', color: '#f8fafc' },
    } as CanvasElement)

    // Note in Col 3: Launch Objectives & Activities
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      order: 0,
      x: 695,
      y: 110,
      width: 220,
      height: 400,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin-bottom: 8px;"><strong>Objective:</strong> To establish an online presence through which customers can learn about and purchase Pure Paper Homewares products.</p><p style="margin-bottom: 4px;"><strong>Activities:</strong></p><ul style="padding-left: 14px; margin: 0; font-size: 11px; line-height: 1.45;"><li><strong>Website Development:</strong> Develop a user-friendly, SEO-optimized e-commerce website that mirrors the brand\'s minimalist aesthetic.</li><li><strong>Content Creation:</strong> Create compelling content that narrates the brand\'s story and underscores its sustainability, accompanied by high-quality visuals.</li><li><strong>Marketing and Promotion:</strong> Formulate a digital marketing strategy incorporating social media, email campaigns, and partnerships with eco-friendly influencers.</li><li><strong>Launch Planning:</strong> Organize a virtual launch event with exclusive promotions to spark interest and attract initial customers.</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Deliverables To-do in Col 3
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col3Id,
      order: 1,
      x: 695,
      y: 530,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Deliverables:',
        tasks: [
          { id: 'del_l1', text: 'A fully operational e-commerce platform', done: false },
          { id: 'del_l2', text: 'Initial marketing campaign and launch event to drive traffic and sales', done: false },
        ],
      },
    } as CanvasElement)

    // Connector Arrow 2: Col 2 -> Col 3 ("4 weeks")
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 620,
      y: 90,
      width: 60,
      height: 30,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: col2Id,
        targetId: col3Id,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        label: '4 weeks',
        labelFilled: true,
        style: { stroke: '#475569', strokeWidth: 2, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // Final Column / Milestone: Opening 23 November
    const col4Id = generateId('note')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 990,
      y: 60,
      width: 250,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="color: #ffffff; text-align: center; margin: 0; line-height: 1.2;">Opening 23 November</h3>',
        backgroundColor: '#1e293b',
        fontSize: 'medium',
        compact: true,
      },
    } as CanvasElement)

    // Connector Arrow 3: Col 3 -> Col 4 ("3 weeks")
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 930,
      y: 90,
      width: 60,
      height: 30,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: col3Id,
        targetId: col4Id,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        label: '3 weeks',
        labelFilled: true,
        style: { stroke: '#475569', strokeWidth: 2, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // Etsy Link Card below Milestone
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: null,
      x: 990,
      y: 140,
      width: 250,
      height: 360,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.etsy.com/au/sell/start',
        title: 'How to sell on Etsy',
        description: 'Learn how to sell on Etsy and open your shop today. Start selling handmade or vintage products online to local and international buyers.',
        imageUrl: 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=800&auto=format&fit=crop&q=80',
      },
    } as CanvasElement)

    // "GO LIVE!" badge note on the Etsy link
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1140,
      y: 200,
      width: 90,
      height: 40,
      zIndex: 4,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="border: 2px solid #ea580c; border-radius: 9999px; padding: 2px 8px; text-align: center;"><span style="color: #ea580c; font-weight: bold; font-size: 11px;">GO LIVE!</span></div>',
        backgroundColor: '#fffbeb',
        fontSize: 'small',
        compact: true,
      },
    } as CanvasElement)

    return elements
  },
}

export const ALL_CRAFT_MAKERS_TEMPLATES: BoardTemplate[] = [
  craftProjectPlanTemplate,
  craftBrainstormTemplate,
  craftMoodboardTemplate,
  craftMaterialsListTemplate,
  craftProjectTimelineTemplate,
]
