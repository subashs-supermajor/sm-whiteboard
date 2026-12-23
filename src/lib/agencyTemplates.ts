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
// 1. Creative Agency Dashboard (Image 1)
// ---------------------------------------------------------------------------
export const agencyDashboardTemplate: BoardTemplate = {
  id: 'agency-dashboard',
  title: 'Creative Agency Dashboard',
  description: 'Complete agency workspace: mission, brand assets, key client accounts, guides & team departments',
  category: 'Agencies',
  headerColor: '#2563eb',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: The agency
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 640,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'The agency', color: '#f8fafc' },
    })

    // Col 1 items
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="font-size:72px;font-weight:900;line-height:1;font-family:serif;text-align:center;padding:12px 0;">Aa</div>',
        backgroundColor: '#ffffff',
        fontSize: 'large',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 260,
      width: 220,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-style:italic;color:#334155;font-size:12px;line-height:1.5;">"We make brands matter. We believe ideas with impact will not only increase our clients\' bottom line, they can also change the world."</p><p style="margin-top:8px;font-size:11px;font-weight:700;color:#0f172a;">Our Mission Statement</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 400,
      width: 220,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&auto=format&fit=crop&q=80',
        caption: 'Agency Team Collaborative Lounge',
      },
    })

    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: col1Id,
      x: 75,
      y: 560,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Values and manifesto.pdf',
        size: 4096,
        mimeType: 'application/pdf',
        fileUrl: '#',
      },
    })

    // Column 2: Brand
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 330,
      y: 60,
      width: 250,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Brand', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 345,
      y: 110,
      width: 220,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Brand', childBoardId: generateId('board'), headerColor: '#d3abb4', cardCount: 0 },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 345,
      y: 190,
      width: 220,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Fonts', childBoardId: generateId('board'), headerColor: '#1e3a8a', cardCount: 0 },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 345,
      y: 270,
      width: 220,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Illustrations', childBoardId: generateId('board'), headerColor: '#15803d', cardCount: 0 },
    })

    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col2Id,
      x: 345,
      y: 350,
      width: 220,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://vimeo.com/71877557',
        title: 'Agency Showreel',
        description: 'Selected client showcase reel & motion identity',
        imageUrl: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=600&auto=format&fit=crop&q=80',
      },
    })

    // Column 3: Client accounts
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 600,
      y: 60,
      width: 250,
      height: 580,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Client accounts', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 615,
      y: 110,
      width: 220,
      height: 34,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p style="font-weight:700;color:#64748b;font-size:11px;text-transform:uppercase;">Key accounts</p>', backgroundColor: 'transparent'  },
    })

    const keyClients = ['Haus', 'Craft', 'Hype', 'Daily Grind']
    keyClients.forEach((name, i) => {
      elements.push({
        id: generateId('board'),
        boardId: newBoardId,
        type: 'board',
        parentId: col3Id,
        x: 615,
        y: 150 + i * 75,
        width: 220,
        height: 65,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: { title: name, childBoardId: generateId('board'), headerColor: '#0f172a', cardCount: 0 },
      })
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 615,
      y: 460,
      width: 220,
      height: 34,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p style="font-weight:700;color:#64748b;font-size:11px;text-transform:uppercase;">Small clients and one-off projects</p>', backgroundColor: 'transparent'  },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col3Id,
      x: 615,
      y: 500,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Client roster', childBoardId: generateId('board'), headerColor: '#d3abb4', cardCount: 0 },
    })

    // Column 4: Operations & guides
    const col4Id = generateId('col')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 870,
      y: 60,
      width: 250,
      height: 340,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Operations & guides', color: '#f8fafc' },
    })

    const opBoards = [
      { name: 'Operations & finance', color: '#22c55e' },
      { name: 'Pitches', color: '#b45309' },
      { name: 'Meetings & presentations', color: '#6b7280' },
    ]
    opBoards.forEach((b, i) => {
      elements.push({
        id: generateId('board'),
        boardId: newBoardId,
        type: 'board',
        parentId: col4Id,
        x: 885,
        y: 110 + i * 75,
        width: 220,
        height: 65,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: { title: b.name, childBoardId: generateId('board'), headerColor: b.color, cardCount: 0 },
      })
    })

    // Column 5: Departments
    const col5Id = generateId('col')
    elements.push({
      id: col5Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 1140,
      y: 60,
      width: 250,
      height: 540,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Departments', color: '#f8fafc' },
    })

    const depts = ['Management team', 'Creative team', 'Strategy team', 'Production team', 'New business', 'HR and talent']
    depts.forEach((d, i) => {
      elements.push({
        id: generateId('board'),
        boardId: newBoardId,
        type: 'board',
        parentId: col5Id,
        x: 1155,
        y: 110 + i * 70,
        width: 220,
        height: 60,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: { title: d, childBoardId: generateId('board'), headerColor: '#475569', cardCount: 0 },
      })
    })

    // Below: New office project todo
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 780,
      y: 660,
      width: 240,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'New office project',
        tasks: [
          { id: generateId('t'), text: 'Create new board for new office space', done: false  },
          { id: generateId('t'), text: 'Assign a team lead from creative', done: false },
          { id: generateId('t'), text: 'Brief architects on new floor plan', done: false },
        ],
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 1040,
      y: 660,
      width: 260,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&auto=format&fit=crop&q=80',
        caption: 'Studio Architectural Floor Plan',
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 2. Design Project Plan (Image 2)
// ---------------------------------------------------------------------------
export const agencyDesignPlanTemplate: BoardTemplate = {
  id: 'agency-design-plan',
  title: 'Design Project Plan',
  description: 'Client design workflow: next steps, inspiration references, work in progress & review',
  category: 'Agencies',
  headerColor: '#d3abb4',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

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
      height: 440,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'About the project', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 230,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Next steps',
        tasks: [{ id: generateId('t'), text: 'Talk to printers about color foils', done: false  }],
      },
    })

    const col1Boards = ['Creative brief', 'Tasks', 'Documents from client']
    col1Boards.forEach((b, i) => {
      elements.push({
        id: generateId('board'),
        boardId: newBoardId,
        type: 'board',
        parentId: col1Id,
        x: 75,
        y: 200 + i * 75,
        width: 230,
        height: 65,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: { title: b, childBoardId: generateId('board'), headerColor: '#d3abb4', cardCount: 0 },
      })
    })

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
      height: 360,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Inspiration', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 365,
      y: 110,
      width: 230,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="color:#334155;font-size:12px;line-height:1.4;">Draw inspiration from the classic single lines drawing of early Picasso works</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 365,
      y: 200,
      width: 230,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Moodboard', childBoardId: generateId('board'), headerColor: '#b45309', cardCount: 0 },
    })

    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: col2Id,
      x: 365,
      y: 275,
      width: 230,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Portrait-drawings.pdf',
        size: 356352,
        mimeType: 'application/pdf',
        fileUrl: '#',
      },
    })

    // Column 3: Design
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 640,
      y: 60,
      width: 260,
      height: 250,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Design', color: '#f8fafc' },
    })

    const ideasBoardId = generateId('board')
    elements.push({
      id: ideasBoardId,
      boardId: newBoardId,
      type: 'board',
      parentId: col3Id,
      x: 655,
      y: 110,
      width: 230,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Ideas', childBoardId: generateId('board'), headerColor: '#6b7280', cardCount: 0 },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col3Id,
      x: 655,
      y: 185,
      width: 230,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Work in progress', childBoardId: generateId('board'), headerColor: '#78716c', cardCount: 0 },
    })

    // Comment from Michael with connector to Ideas
    const commentId = generateId('comment')
    elements.push({
      id: commentId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 960,
      y: 90,
      width: 260,
      height: 120,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        authorName: 'Michael',
        authorAvatar: null,
        dateString: '11 June 2020',
        text: "The client just sent these through as some styles they like. They'd want to explore a monochromatic design too.",
       },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: commentId,
        targetId: ideasBoardId,
        sourceAnchor: 'left',
        targetAnchor: 'right',
        style: {
          stroke: '#64748b',
          strokeWidth: 2,
          dash: 'solid',
          path: 'curved',
          arrowEnd: true,
        },
      },
    })

    // Bottom Inspiration Imagery
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 200,
      y: 520,
      width: 220,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-size:12px;color:#334155;line-height:1.4;">Black illustration that looks like it\'s taken straight out of an artist\'s sketchbook.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 350,
      y: 440,
      width: 330,
      height: 380,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=700&auto=format&fit=crop&q=80',
        caption: 'Pen & Ink Portrait Studies in Sketchbook',
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 710,
      y: 440,
      width: 320,
      height: 340,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=700&auto=format&fit=crop&q=80',
        caption: 'Photo styling with dark bottles creates a sense of luxury',
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 3. Brand Identity Design (Image 3)
// ---------------------------------------------------------------------------
export const agencyBrandIdentityTemplate: BoardTemplate = {
  id: 'agency-brand-identity',
  title: 'Brand Identity Design',
  description: 'Logo and identity exploration: client brief, brand values, positioning & color swatches',
  category: 'Agencies',
  headerColor: '#ff4f28',
  iconName: 'Palette',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Left Hero Photo Card
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 360,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=700&auto=format&fit=crop&q=80',
        caption: 'Acme Co. Sustainable Autumn Lookbook',
      },
    })

    // Note below Hero
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 440,
      width: 250,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="font-weight:700;font-size:14px;color:#0f172a;margin-bottom:6px;">Design a logo for Acme Co.</h4><p style="font-size:12px;color:#475569;line-height:1.5;">Established in 2022, Acme is an upcoming clothing brand that seeks to establish a visual identity to reflect its classic Scandinavian style and focus on sustainability.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Column 1: About the project
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 340,
      y: 60,
      width: 250,
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'About the project', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col1Id,
      x: 355,
      y: 110,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Brief', childBoardId: generateId('board'), headerColor: '#d97706', cardCount: 0 },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col1Id,
      x: 355,
      y: 185,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Brand Positioning Map', childBoardId: generateId('board'), headerColor: '#475569', cardCount: 0 },
    })

    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: col1Id,
      x: 355,
      y: 260,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { fileName: 'Brand values.doc', size: 8192, mimeType: 'application/msword', fileUrl: '#' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col1Id,
      x: 355,
      y: 335,
      width: 220,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'To do',
        tasks: [
          { id: generateId('t'), text: 'Run brainstorm session', done: true  },
          { id: generateId('t'), text: 'Create 2 moodboards', done: true },
          { id: generateId('t'), text: 'Organise contract animator', done: false },
        ],
      },
    })

    // Column 2: Inspiration & Ideas
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 620,
      y: 60,
      width: 250,
      height: 420,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Inspiration & Ideas', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 635,
      y: 110,
      width: 220,
      height: 85,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-size:12px;color:#334155;line-height:1.4;">The logo needs to feel premium but accessible by everyone. One approach may be the finish e.g. a gold emboss.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 635,
      y: 205,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Moodboard - Playful', childBoardId: generateId('board'), headerColor: '#2563eb', cardCount: 0 },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 635,
      y: 280,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Moodboard - Highend', childBoardId: generateId('board'), headerColor: '#ef4444', cardCount: 0 },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 635,
      y: 355,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Logo Ideas', childBoardId: generateId('board'), headerColor: '#1e293b', cardCount: 0 },
    })

    // Column 3: Concepts
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 900,
      y: 60,
      width: 240,
      height: 250,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Concepts', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col3Id,
      x: 915,
      y: 110,
      width: 210,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Design Concepts', childBoardId: generateId('board'), headerColor: '#334155', cardCount: 0 },
    })

    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: col3Id,
      x: 915,
      y: 185,
      width: 210,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { fileName: 'Brand Assets (1 file)', size: 1048576, mimeType: 'application/zip', fileUrl: '#' },
    })

    // Color Swatches
    const swatch1Id = generateId('note')
    elements.push({
      id: swatch1Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 640,
      y: 520,
      width: 130,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="background:#ef4444;height:90px;margin:-8px -8px 8px;border-radius:4px 4px 0 0;"></div><p style="font-size:11px;font-weight:700;margin:0;">Dazzle Rose</p><p style="font-size:10px;color:#64748b;margin:0;">#EF4444</p>',
        backgroundColor: '#ffffff',
       },
    })

    const swatch2Id = generateId('note')
    elements.push({
      id: swatch2Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 780,
      y: 540,
      width: 130,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="background:#38bdf8;height:90px;margin:-8px -8px 8px;border-radius:4px 4px 0 0;"></div><p style="font-size:11px;font-weight:700;margin:0;">Picton Blue</p><p style="font-size:10px;color:#64748b;margin:0;">#38BDF8</p>',
        backgroundColor: '#ffffff',
       },
    })

    // Comment from Sonia with arrow to swatches
    const commentId = generateId('comment')
    elements.push({
      id: commentId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 960,
      y: 380,
      width: 250,
      height: 110,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        authorName: 'Sonia',
        authorAvatar: null,
        dateString: '25 July 2025',
        text: "@Broc, these are the colours we're leaning towards. Let us know what you think.",
       },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: commentId,
        targetId: swatch2Id,
        sourceAnchor: 'left',
        targetAnchor: 'top',
        style: {
          stroke: '#64748b',
          strokeWidth: 2,
          dash: 'solid',
          path: 'curved',
          arrowEnd: true,
        },
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 4. Web / UX Design Project (Image 4)
// ---------------------------------------------------------------------------
export const agencyWebProjectTemplate: BoardTemplate = {
  id: 'agency-web-project',
  title: 'Web / UX Design Project',
  description: 'Client website redesign: user research personas, sitemap, wireframes & prototype embeds',
  category: 'Agencies',
  headerColor: '#8b5cf6',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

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
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'About the project', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 230,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="background:#581c87;padding:24px 12px;border-radius:6px;text-align:center;"><div style="width:0;height:0;border-left:24px solid transparent;border-right:24px solid transparent;border-bottom:40px solid #fed7aa;margin:0 auto 12px;"></div><h3 style="color:#ffffff;font-size:16px;font-weight:800;margin:0;">ArtHub</h3></div><p style="font-size:11px;color:#475569;margin-top:10px;line-height:1.4;">Original artworks from upcoming artists for any price, style and space.</p>',
        backgroundColor: '#ffffff',
       },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col1Id,
      x: 75,
      y: 330,
      width: 230,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Brief', childBoardId: generateId('board'), headerColor: '#9333ea', cardCount: 0 },
    })

    // Column 2: Research
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 350,
      y: 60,
      width: 260,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Research', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 365,
      y: 110,
      width: 230,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Personas', childBoardId: generateId('board'), headerColor: '#7c3aed', cardCount: 0 },
    })

    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: col2Id,
      x: 365,
      y: 185,
      width: 230,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { fileName: 'Customer Insights.pdf', size: 192512, mimeType: 'application/pdf', fileUrl: '#' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col2Id,
      x: 365,
      y: 255,
      width: 230,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=600&auto=format&fit=crop&q=80',
        caption: 'User Testing Session & Video Capture',
      },
    })

    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: col2Id,
      x: 365,
      y: 420,
      width: 230,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { fileName: 'User interviews (Download - 16.9 MB)', size: 17720934, mimeType: 'audio/mp3', fileUrl: '#' },
    })

    // Column 3: Design
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 640,
      y: 60,
      width: 260,
      height: 500,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Design', color: '#f8fafc' },
    })

    const designSub = [
      { name: 'Moodboard', color: '#475569' },
      { name: 'Sitemap', color: '#db2777' },
      { name: 'UI sketches', color: '#2563eb' },
    ]
    designSub.forEach((b, i) => {
      elements.push({
        id: generateId('board'),
        boardId: newBoardId,
        type: 'board',
        parentId: col3Id,
        x: 655,
        y: 110 + i * 75,
        width: 230,
        height: 65,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: { title: b.name, childBoardId: generateId('board'), headerColor: b.color, cardCount: 0 },
      })
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 655,
      y: 345,
      width: 230,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-size:12px;color:#334155;line-height:1.4;">We need to make sure all pages are accessible via screen readers and contrast ratios pass AAA standards.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // To do list at bottom left
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 60,
      y: 560,
      width: 250,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'To do',
        tasks: [
          { id: generateId('t'), text: 'Complete brief with client', done: true  },
          { id: generateId('t'), text: 'Present Moodboard (Due 3 Mar 2022 @Marc)', done: false },
          { id: generateId('t'), text: 'Create website content plan', done: false },
        ],
      },
    })

    // Right Figma embed card
    const figmaCardId = generateId('link')
    elements.push({
      id: figmaCardId,
      boardId: newBoardId,
      type: 'link',
      parentId: null,
      x: 940,
      y: 60,
      width: 320,
      height: 440,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.figma.com/file/hdNuiG1E8mShWmvV... ArtHub Page Designs',
        title: 'ArtHub Page Designs - Page 1',
        description: 'Interactive wireframes & responsive UI components',
        imageUrl: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=700&auto=format&fit=crop&q=80',
      },
    })

    // Comment from Sonia with connector to Figma
    const commentId = generateId('comment')
    elements.push({
      id: commentId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 750,
      y: 580,
      width: 260,
      height: 120,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        authorName: 'Sonia',
        authorAvatar: null,
        dateString: '24 July 2025',
        text: "Here's a link to the website concepts we presented today. Let us know what you think!",
       },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: commentId,
        targetId: figmaCardId,
        sourceAnchor: 'top',
        targetAnchor: 'bottom',
        style: {
          stroke: '#64748b',
          strokeWidth: 2,
          dash: 'solid',
          path: 'curved',
          arrowEnd: true,
        },
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 5. Creative Brief & Client Pitch (Image 5)
// ---------------------------------------------------------------------------
export const agencyCreativeBriefTemplate: BoardTemplate = {
  id: 'agency-creative-brief',
  title: 'Creative Brief & Client Pitch',
  description: 'Strategic pitch foundation: client background, brand values, deliverables, KPIs & budget',
  category: 'Agencies',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: The client
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 240,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'The client', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 210,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?w=600&auto=format&fit=crop&q=80',
        caption: 'Evolve Executive Architecture Workspace',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 280,
      width: 210,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="text-align:center;padding:8px 0;"><h3 style="font-size:24px;font-weight:900;color:#0f172a;letter-spacing:-0.5px;">Evolve</h3></div>',
        backgroundColor: '#ffffff',
       },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 420,
      width: 210,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<ul style="font-size:11.5px;color:#475569;line-height:1.5;padding-left:14px;margin:0;"><li>Founded 2014 in Melbourne, Australia</li><li>Luxurious office spaces for top tier businesses globally</li><li>Specialising in interiors that complement a client\'s values</li></ul>',
        backgroundColor: '#ffffff',
       },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 570,
      width: 210,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-weight:700;font-size:11px;color:#0f172a;margin:0 0 4px;">Key people</p><p style="font-size:11px;color:#475569;margin:0;">Fiona Taylor (Marketing Lead)<br/><span style="color:#f97316;">ftaylor@evolve.com.au</span></p>',
        backgroundColor: '#ffffff',
       },
    })

    // Column 2: About the project
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 320,
      y: 60,
      width: 240,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'About the project', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 335,
      y: 110,
      width: 210,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Brand style guide', childBoardId: generateId('board'), headerColor: '#be185d', cardCount: 0 },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col2Id,
      x: 335,
      y: 185,
      width: 210,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&auto=format&fit=crop&q=80',
        caption: 'Mid-century Lounge Interior Styling',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 335,
      y: 350,
      width: 210,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-weight:700;font-size:11px;color:#0f172a;margin:0 0 6px;">Brand values</p><ul style="font-size:11.5px;color:#475569;line-height:1.6;padding-left:14px;margin:0;"><li>Quality</li><li>Alignment</li><li>Comfort</li><li>Integrity</li><li>Creativity</li></ul>',
        backgroundColor: '#ffffff',
       },
    })

    // Column 3: Goals
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 580,
      y: 60,
      width: 240,
      height: 400,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Goals', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 595,
      y: 110,
      width: 210,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-weight:700;font-size:11px;color:#0f172a;margin:0 0 4px;">The project</p><p style="font-size:11px;color:#475569;line-height:1.4;margin:0;">A digital magazine showcasing latest range in styled in-situ shoots. Create EDM and corresponding social media campaign.</p>',
        backgroundColor: '#ffffff',
       },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 595,
      y: 240,
      width: 210,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-weight:700;font-size:11px;color:#0f172a;margin:0 0 4px;">Measuring success</p><p style="font-size:11px;color:#475569;line-height:1.4;margin:0;">Primary KPIs for digital: Increase subscribers to e-newsletter, create awareness and drive traffic to digital shopfront.</p>',
        backgroundColor: '#ffffff',
       },
    })

    // Column 4: Target audience
    const col4Id = generateId('col')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 840,
      y: 60,
      width: 230,
      height: 160,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Target audience', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col4Id,
      x: 855,
      y: 110,
      width: 200,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Target audience', childBoardId: generateId('board'), headerColor: '#0d9488', cardCount: 0 },
    })

    // Below Column 4: References
    const refColId = generateId('col')
    elements.push({
      id: refColId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 840,
      y: 240,
      width: 230,
      height: 320,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'References', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: refColId,
      x: 855,
      y: 290,
      width: 200,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef9?w=600&auto=format&fit=crop&q=80',
        caption: 'Magazine - Jardan Furniture',
      },
    })

    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: refColId,
      x: 855,
      y: 420,
      width: 200,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { fileName: 'Evolve-Logo.ai', size: 858112, mimeType: 'application/illustrator', fileUrl: '#' },
    })

    // Right Column: Next steps & Budget
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 1090,
      y: 60,
      width: 260,
      height: 240,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Next steps',
        tasks: [
          { id: generateId('t'), text: 'Create digital campaign timeline', done: false  },
          { id: generateId('t'), text: 'Confirm case studies', done: false },
          { id: generateId('t'), text: 'Schedule interviews and photoshoots', done: false },
          { id: generateId('t'), text: 'Design EDM', done: false },
          { id: generateId('t'), text: 'Create website pages', done: false },
          { id: generateId('t'), text: 'Create social media assets', done: false },
          { id: generateId('t'), text: 'Call to action to EDM sign up', done: false },
        ],
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1090,
      y: 320,
      width: 260,
      height: 210,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="font-size:13px;font-weight:700;margin:0 0 6px;">Budget considerations</h4><p style="font-size:11.5px;color:#475569;line-height:1.5;margin:0 0 6px;">Starting budget allocation of $15,000 awaiting quotes to confirm.</p><ul style="font-size:11.5px;color:#334155;line-height:1.6;padding-left:14px;margin:0;"><li>Photography: $10,000 for 4 x interior shoots</li><li>Design assets: $2,500</li><li>Facebook ads spend: $1,000</li></ul>',
        backgroundColor: '#ffffff',
       },
    })

    // Pendant lamps image with quote callout
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 580,
      y: 480,
      width: 240,
      height: 280,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&auto=format&fit=crop&q=80',
        caption: 'Photography series references',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 740,
      y: 650,
      width: 220,
      height: 80,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-size:12px;font-style:italic;color:#334155;margin:0;">"Evolve brings elegance and functionality to every space"</p>',
        backgroundColor: '#ffffff',
       },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 6. Creative Campaign Moodboard (Image 6)
// ---------------------------------------------------------------------------
export const agencyFashionMoodboardTemplate: BoardTemplate = {
  id: 'agency-fashion-moodboard',
  title: 'Creative Campaign Moodboard',
  description: 'Vibrant visual collage: fashion eyewear photography, spring palette & styling notes',
  category: 'Agencies',
  headerColor: '#06b6d4',
  iconName: 'Palette',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Top Title
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 320,
      y: 30,
      width: 320,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="font-size:16px;font-weight:800;color:#0f172a;margin:0 0 4px;">New Spring Collection</h3><p style="font-size:12px;color:#64748b;margin:0;">Fashionable eyewear for your eyes only.</p>',
        backgroundColor: '#ffffff',
       },
    })

    // Photo 1: B&W model sunglasses with doodles
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 80,
      y: 150,
      width: 250,
      height: 280,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1508296695146-257a814070b4?w=600&auto=format&fit=crop&q=80',
        caption: 'Monochrome Editorial Framing with Doodle Accents',
      },
    })

    // Photo 2: Swimming pool sunglasses
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 350,
      y: 130,
      width: 340,
      height: 380,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700&auto=format&fit=crop&q=80',
        caption: 'Poolside Tortoiseshell Glasses In Situ',
      },
    })

    // Photo 3: Magenta background blonde model
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 710,
      y: 80,
      width: 300,
      height: 290,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&auto=format&fit=crop&q=80',
        caption: 'Pop Magenta Lighting & Retro White Frames',
      },
    })

    // Swatches
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 710,
      y: 390,
      width: 140,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="background:#00a8cc;height:90px;margin:-8px -8px 8px;border-radius:4px 4px 0 0;"></div><p style="font-size:11px;font-weight:700;margin:0;">Cerulean</p><p style="font-size:10px;color:#64748b;margin:0;">#00A8CC</p>',
        backgroundColor: '#ffffff',
       },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 865,
      y: 390,
      width: 140,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="background:#ec4899;height:90px;margin:-8px -8px 8px;border-radius:4px 4px 0 0;"></div><p style="font-size:11px;font-weight:700;margin:0;">Brilliant Rose</p><p style="font-size:10px;color:#64748b;margin:0;">#EC4899</p>',
        backgroundColor: '#ffffff',
       },
    })

    // Photo 4: Model on teal
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 460,
      width: 260,
      height: 310,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=600&auto=format&fit=crop&q=80',
        caption: 'Geometric White Frames on Vivid Cyan',
      },
    })

    // Photo 5: Glasses on yellow background
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 340,
      y: 530,
      width: 360,
      height: 270,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?w=700&auto=format&fit=crop&q=80',
        caption: 'Minimalist Desktop Eyewear Product Shot',
      },
    })

    // Purple Note: Visual Theme
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 180,
      y: 390,
      width: 250,
      height: 140,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="color:#ffffff;font-size:12px;line-height:1.5;">The visual theme for Dekker Eyewear\'s Spring Collection features models wearing stylish, contemporary glasses, set against backdrops of blooming spring landscapes with an array of bright, pastel colors.</p>',
        backgroundColor: '#581c87',
       },
    })

    // Callout note with pointer
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 750,
      y: 570,
      width: 260,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-size:11.5px;color:#334155;line-height:1.45;">Dekker Eyewear\'s Spring Collection radiates with a refreshing blend of vibrant colors and sleek, modern designs, embodying the lively spirit of the season.</p>',
        backgroundColor: '#ffffff',
       },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 7. Commercial Video Storyboard (Image 7)
// ---------------------------------------------------------------------------
export const agencyVideoStoryboardTemplate: BoardTemplate = {
  id: 'agency-video-storyboard',
  title: 'Commercial Video Storyboard',
  description: '8-shot commercial storyboard: aerial establishing shots, court action, voiceover & brand climax',
  category: 'Agencies',
  headerColor: '#ef4444',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    const shots = [
      {
        num: '01',
        camera: 'Fade in. Aerial view over Akron. Camera in forward motion.',
        narrator: '"I wasn\'t born special. I wasn\'t raised special. I am not a star, I don\'t want to be a star..."',
        img: 'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?w=600&auto=format&fit=crop&q=80',
        row: 0,
        col: 0,
      },
      {
        num: '02',
        camera: 'Cut to courts. Camera pans down toward the court.',
        narrator: '"I don\'t have a great name, the media have never heard of me. No manager, no cheerleaders."',
        img: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80',
        row: 0,
        col: 1,
      },
      {
        num: '03',
        camera: 'Cut to courts. Slight forward until directly overhead.',
        narrator: '"It\'s not about winning or losing. It\'s about going as far as you can go. And then going farther..."',
        img: 'https://images.unsplash.com/photo-1519766304817-4f37bda74a29?w=600&auto=format&fit=crop&q=80',
        row: 0,
        col: 2,
      },
      {
        num: '04',
        camera: 'Cut to directly overhead. Zoom in on teenager on court.',
        narrator: '"I don\'t collect titles, I collect hours. Hours of hard work, hours of pain. I\'m going after the ultimate victory."',
        img: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=600&auto=format&fit=crop&q=80',
        row: 0,
        col: 3,
      },
      {
        num: '05',
        camera: 'Camera wide angle. Cut to inside stadium. Dale is walking out onto court.',
        narrator: 'Sound of crowd cheering and stadium lights humming.',
        img: 'https://images.unsplash.com/photo-1504450758481-7338eba7524a?w=600&auto=format&fit=crop&q=80',
        row: 1,
        col: 0,
      },
      {
        num: '06',
        camera: 'Cut to Dale stepping on court. Fast pan to hoop.',
        narrator: '"Being a superstar isn\'t in my DNA. I just want to be me!"',
        img: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&auto=format&fit=crop&q=80',
        row: 1,
        col: 1,
      },
      {
        num: '07',
        camera: 'Cut to Dale breaking through the defense towards the key.',
        narrator: 'Sound of a whistle, the ball hitting the court and the squeak from sneakers.',
        img: 'https://images.unsplash.com/photo-1519861531473-9200262188bf?w=600&auto=format&fit=crop&q=80',
        row: 1,
        col: 2,
      },
      {
        num: '08',
        camera: 'Cut to "Bounce" at the sound of the ball over the SLAM logo.',
        narrator: 'Wooshing sound of the net and then a crowd roaring.',
        img: 'https://images.unsplash.com/photo-1516796181074-bf453fbfa3e6?w=600&auto=format&fit=crop&q=80',
        row: 1,
        col: 3,
      },
    ]

    const colIds: string[] = []

    shots.forEach((s) => {
      const colId = generateId('col')
      colIds.push(colId)
      const x = 60 + s.col * 270
      const y = 60 + s.row * 420

      elements.push({
        id: colId,
        boardId: newBoardId,
        type: 'column',
        parentId: null,
        x,
        y,
        width: 250,
        height: 380,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: { title: `Shot ${s.num}`, color: '#f8fafc' },
      })

      elements.push({
        id: generateId('image'),
        boardId: newBoardId,
        type: 'image',
        parentId: colId,
        x: x + 15,
        y: y + 50,
        width: 220,
        height: 140,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          imageUrl: s.img,
          caption: `Shot ${s.num} Visual Frame`,
        },
      })

      elements.push({
        id: generateId('note'),
        boardId: newBoardId,
        type: 'note',
        parentId: colId,
        x: x + 15,
        y: y + 200,
        width: 220,
        height: 70,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<p style="font-size:11px;color:#1e293b;line-height:1.4;margin:0;"><span style="font-weight:700;">🎥 </span>${s.camera }</p>`,
          backgroundColor: '#f1f5f9',
          fontSize: 'small',
        },
      })

      elements.push({
        id: generateId('note'),
        boardId: newBoardId,
        type: 'note',
        parentId: colId,
        x: x + 15,
        y: y + 280,
        width: 220,
        height: 80,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<p style="font-size:11px;color:#475569;font-style:italic;line-height:1.4;margin:0;"><span style="font-weight:700;font-style:normal;">Narrator: </span>${s.narrator }</p>`,
          backgroundColor: '#ffffff',
          fontSize: 'small',
        },
      })
    })

    // Storyline Connectors (linking shot sequence)
    for (let i = 0; i < colIds.length - 1; i++) {
      elements.push({
        id: generateId('line'),
        boardId: newBoardId,
        type: 'line',
        parentId: null,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          sourceId: colIds[i],
          targetId: colIds[i + 1],
          sourceAnchor: i === 3 ? 'bottom' : 'right',
          targetAnchor: i === 3 ? 'top' : 'left',
          style: 'solid',
          color: '#cbd5e1',
          arrowEnd: false,
        },
      })
    }

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 8. Agency Weekly Team Plan (Image 8)
// ---------------------------------------------------------------------------
export const agencyWeeklyPlanTemplate: BoardTemplate = {
  id: 'agency-weekly-plan',
  title: 'Agency Weekly Team Plan',
  description: 'Sprint management: cross-functional agency focus, design tasks, marketing launches & client proposals',
  category: 'Agencies',
  headerColor: '#10b981',
  iconName: 'CheckSquare',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: This week
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 260,
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'This week', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 230,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="font-size:12px;font-weight:700;color:#0f172a;margin:0 0 6px;">The focus</h4><ol style="font-size:11.5px;color:#475569;line-height:1.6;padding-left:16px;margin:0;"><li>Finish Semantic concept</li><li>Send Summer campaign proposal</li><li>Draft campaign launch</li></ol>',
        backgroundColor: '#ffffff',
       },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 260,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="font-size:12px;font-weight:700;color:#0f172a;margin:0 0 6px;">Important meetings</h4><p style="font-size:11px;font-weight:600;color:#334155;margin:4px 0 2px;">Tuesday</p><ul style="font-size:11px;color:#475569;padding-left:14px;margin:0 0 6px;"><li>Promo video kickoff (whole team)</li></ul><p style="font-size:11px;font-weight:600;color:#334155;margin:4px 0 2px;">Wednesday</p><ul style="font-size:11px;color:#475569;padding-left:14px;margin:0 0 6px;"><li>Semantic presentation</li></ul><p style="font-size:11px;font-weight:600;color:#334155;margin:4px 0 2px;">Thursday</p><ul style="font-size:11px;color:#475569;padding-left:14px;margin:0;"><li>Present Summer proposal</li></ul>',
        backgroundColor: '#ffffff',
       },
    })

    // Column 2: Marc - Design
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 350,
      y: 60,
      width: 260,
      height: 600,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Marc - Design', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col2Id,
      x: 365,
      y: 110,
      width: 230,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Semantic app project',
        tasks: [
          { id: generateId('t'), text: 'Theme Design (Due 20 Nov - Urgent)', done: true  },
          { id: generateId('t'), text: 'Component Rendering', done: false },
          { id: generateId('t'), text: 'Communication and Planning', done: false },
          { id: generateId('t'), text: 'Layout Optimization with Design Mode', done: false },
        ],
      },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col2Id,
      x: 365,
      y: 280,
      width: 230,
      height: 75,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Promo video',
        tasks: [{ id: generateId('t'), text: 'Create story boards', done: false  }],
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col2Id,
      x: 365,
      y: 365,
      width: 230,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: '/templates/ux-mobile-dark.svg',
        caption: 'Theme design concept',
      },
    })

    // Column 3: Jess - Marketing
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 640,
      y: 60,
      width: 260,
      height: 560,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Jess - Marketing', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col3Id,
      x: 655,
      y: 110,
      width: 230,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'HR',
        tasks: [{ id: generateId('t'), text: 'Publish job ad (Urgent)', done: false  }],
      },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col3Id,
      x: 655,
      y: 200,
      width: 230,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'No. 3 campaign launch',
        tasks: [
          { id: generateId('t'), text: 'Draft content for launch', done: false  },
          { id: generateId('t'), text: 'Set up analytics', done: false },
        ],
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col3Id,
      x: 655,
      y: 310,
      width: 230,
      height: 220,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=80',
        caption: 'Campaign artwork poster collage',
      },
    })

    // Column 4: Tao - Project Management
    const col4Id = generateId('col')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 930,
      y: 60,
      width: 250,
      height: 200,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Tao - Project Management', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col4Id,
      x: 945,
      y: 110,
      width: 220,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Summer campaign proposal',
        tasks: [{ id: generateId('t'), text: 'Send to client', done: false  }],
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 9. Brand Positioning Map (Image 9)
// ---------------------------------------------------------------------------
export const agencyPositioningMapTemplate: BoardTemplate = {
  id: 'agency-positioning-map',
  title: 'Brand Positioning Map',
  description: '2x2 competitive quadrant: Playful vs Formal, Affordable vs Highend brand benchmarking',
  category: 'Agencies',
  headerColor: '#3b82f6',
  iconName: 'Network',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Y Axis Label: Playful (Top)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 430,
      y: 40,
      width: 140,
      height: 40,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="text-align:center;font-weight:800;font-size:15px;color:#0f172a;letter-spacing:0.5px;">Playful</div>',
        backgroundColor: 'transparent',
       },
    })

    // Y Axis Label: Formal (Bottom)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 430,
      y: 690,
      width: 140,
      height: 40,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="text-align:center;font-weight:800;font-size:15px;color:#0f172a;letter-spacing:0.5px;">Formal</div>',
        backgroundColor: 'transparent',
       },
    })

    // X Axis Label: Affordable (Left)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 40,
      y: 350,
      width: 140,
      height: 40,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="font-weight:800;font-size:15px;color:#0f172a;letter-spacing:0.5px;">Affordable</div>',
        backgroundColor: 'transparent',
       },
    })

    // X Axis Label: Highend (Right)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 880,
      y: 350,
      width: 140,
      height: 40,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="font-weight:800;font-size:15px;color:#0f172a;letter-spacing:0.5px;">Highend</div>',
        backgroundColor: 'transparent',
       },
    })

    // Vertical dashed axis line (from top to bottom)
    const vertStart = generateId('anchor')
    const vertEnd = generateId('anchor')
    elements.push({
      id: vertStart,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 495,
      y: 90,
      width: 10,
      height: 10,
      zIndex: 0,
      createdAt: now,
      updatedAt: now,
      content: { text: '', backgroundColor: 'transparent'  },
    })
    elements.push({
      id: vertEnd,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 495,
      y: 670,
      width: 10,
      height: 10,
      zIndex: 0,
      createdAt: now,
      updatedAt: now,
      content: { text: '', backgroundColor: 'transparent'  },
    })
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: vertStart,
        targetId: vertEnd,
        sourceAnchor: 'bottom',
        targetAnchor: 'top',
        style: 'dashed',
        color: '#94a3b8',
        arrowEnd: false,
      },
    })

    // Horizontal dashed axis line (from left to right)
    const horizStart = generateId('anchor')
    const horizEnd = generateId('anchor')
    elements.push({
      id: horizStart,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 170,
      y: 365,
      width: 10,
      height: 10,
      zIndex: 0,
      createdAt: now,
      updatedAt: now,
      content: { text: '', backgroundColor: 'transparent'  },
    })
    elements.push({
      id: horizEnd,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 870,
      y: 365,
      width: 10,
      height: 10,
      zIndex: 0,
      createdAt: now,
      updatedAt: now,
      content: { text: '', backgroundColor: 'transparent'  },
    })
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: horizStart,
        targetId: horizEnd,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: 'dashed',
        color: '#94a3b8',
        arrowEnd: false,
      },
    })

    // Brand Cards in Quadrants
    // Top-Left (Playful & Affordable)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 230,
      y: 160,
      width: 140,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-weight:700;font-size:18px;color:#475569;">placeit</div>',
        backgroundColor: '#ffffff',
       },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 340,
      y: 280,
      width: 130,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-style:italic;font-family:serif;font-weight:800;font-size:22px;color:#334155;">Hype</div>',
        backgroundColor: '#ffffff',
       },
    })

    // Top-Right (Playful & Highend) -> Target Brand "Acme Co." highlighted in vibrant blue
    const acmeCardId = generateId('note')
    elements.push({
      id: acmeCardId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 570,
      y: 150,
      width: 160,
      height: 75,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-weight:800;font-size:18px;color:#ffffff;letter-spacing:0.5px;">Acme Co.</div>',
        backgroundColor: '#3b82f6',
       },
    })

    // Geometric S logo in top right
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 740,
      y: 240,
      width: 90,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-weight:900;font-size:32px;color:#64748b;">⬡</div>',
        backgroundColor: '#ffffff',
       },
    })

    // Bottom-Left (Formal & Affordable)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 180,
      y: 470,
      width: 120,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;font-weight:800;font-size:11px;letter-spacing:3px;color:#64748b;">NOMAD</div>',
        backgroundColor: '#ffffff',
       },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 290,
      y: 560,
      width: 150,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;"><span style="font-size:8px;letter-spacing:2px;color:#94a3b8;">THE</span><strong style="font-size:13px;letter-spacing:1px;color:#334155;">HERITAGE</strong><span style="font-size:8px;color:#94a3b8;">COMPANY</span></div>',
        backgroundColor: '#ffffff',
       },
    })

    // Bottom-Right (Formal & Highend)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 560,
      y: 490,
      width: 120,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;border:1.5px solid #94a3b8;border-radius:3px;font-weight:700;font-size:11px;letter-spacing:1px;color:#475569;">MINIMUM</div>',
        backgroundColor: '#ffffff',
       },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 740,
      y: 540,
      width: 110,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;"><span style="font-size:16px;">♜</span><strong style="font-size:13px;letter-spacing:1px;color:#1e293b;">HAUS</strong></div>',
        backgroundColor: '#ffffff',
       },
    })

    // Comment from Sonia with pink arrow pointing to Acme Co.
    const commentId = generateId('comment')
    elements.push({
      id: commentId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 780,
      y: 60,
      width: 250,
      height: 100,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        authorName: 'Sonia',
        authorAvatar: null,
        dateString: '24 July 2025',
        text: 'This is where we want to position our brand.',
       },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: commentId,
        targetId: acmeCardId,
        sourceAnchor: 'left',
        targetAnchor: 'right',
        style: {
          stroke: '#f43f5e',
          strokeWidth: 2,
          dash: 'solid',
          path: 'curved',
          arrowEnd: true,
        },
      },
    })

    return elements as CanvasElement[]
  },
}

// All 9 Agencies Templates Export
export const ALL_AGENCY_TEMPLATES: BoardTemplate[] = [
  agencyDashboardTemplate,
  agencyDesignPlanTemplate,
  agencyBrandIdentityTemplate,
  agencyWebProjectTemplate,
  agencyCreativeBriefTemplate,
  agencyFashionMoodboardTemplate,
  agencyVideoStoryboardTemplate,
  agencyWeeklyPlanTemplate,
  agencyPositioningMapTemplate,
]
