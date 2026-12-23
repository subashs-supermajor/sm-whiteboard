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
// 1. Inspiration library
// ---------------------------------------------------------------------------
export const creativeInspirationLibraryTemplate: BoardTemplate = {
  id: 'creative-inspiration-library',
  title: 'Inspiration library',
  description: 'Curated creative archive: 3D renders, colour palettes, vector assets, typography & icon boards',
  category: 'Creative Direction',
  headerColor: '#8b5cf6',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Left Column Top Image: 3D Pastel Abstract Shapes
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 220,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
        caption: '3D geometric composition',
      },
    } as CanvasElement)

    // Left Column Middle Palette: Chambray, Periwinkle, Cherry
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 300,
      width: 250,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display: flex; height: 75px; border-radius: 4px; overflow: hidden; margin-bottom: 8px;"><div style="flex: 1; background-color: #26336a;" title="#26336a"></div><div style="flex: 1; background-color: #facc15;" title="#facc15"></div><div style="flex: 1; background-color: #f43f5e;" title="#f43f5e"></div></div><div style="display: flex; justify-content: space-between; font-size: 10px; color: #64748b; font-weight: 600;"><span>Chambray</span><span>Periwinkle</span><span>Cherry</span></div>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Left Column Bottom Image: Minimalist Tree Line Icon on Green Ring
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 460,
      width: 250,
      height: 240,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=800&auto=format&fit=crop&q=80',
        caption: 'Geometric emblem identity',
      },
    } as CanvasElement)

    // Center Large Hero Image: 3D Floating Social & Emoji Icons
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 330,
      y: 60,
      width: 410,
      height: 640,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
        caption: 'Playful 3D notification badges & emotion icons',
      },
    } as CanvasElement)

    // Top-Right Sub-Board 1: Typography (Red)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 770,
      y: 80,
      width: 100,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Typography',
        childBoardId: generateId('board'),
        headerColor: '#ef4444',
        cardCount: 0,
      },
    } as CanvasElement)

    // Top-Right Sub-Board 2: Photography (Magenta/Purple)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 890,
      y: 80,
      width: 100,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Photography',
        childBoardId: generateId('board'),
        headerColor: '#a855f7',
        cardCount: 0,
      },
    } as CanvasElement)

    // Top-Right Sub-Board 3: Icons (Blue)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 770,
      y: 200,
      width: 100,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Icons',
        childBoardId: generateId('board'),
        headerColor: '#3b82f6',
        cardCount: 0,
      },
    } as CanvasElement)

    // Top-Right Sub-Board 4: Sketches (Yellow/Amber)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 890,
      y: 200,
      width: 100,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Sketches',
        childBoardId: generateId('board'),
        headerColor: '#f59e0b',
        cardCount: 0,
      },
    } as CanvasElement)

    // Top-Right Vector File: Illustration.ai
    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: null,
      x: 1010,
      y: 80,
      width: 110,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Illustration.ai',
        mimeType: 'application/illustrator',
        size: 858112,
      },
    } as CanvasElement)

    // Bottom-Right Large 3D Geometric Sculpture Image
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 770,
      y: 330,
      width: 360,
      height: 370,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=800&auto=format&fit=crop&q=80',
        caption: 'Kinetic balance study: cylinders, spheres and platforms',
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 2. Campaign plan
// ---------------------------------------------------------------------------
export const creativeCampaignPlanTemplate: BoardTemplate = {
  id: 'creative-campaign-plan',
  title: 'Campaign plan',
  description: 'Seasonal multi-channel campaign: brief, audience, creative concepts, timeline dates & budget',
  category: 'Creative Direction',
  headerColor: '#ec4899',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Column 1: Campaign background
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Campaign background', color: '#f8fafc' },
    } as CanvasElement)

    // Image in Col 1: Spring Collection Hero Poster
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      order: 0,
      x: 75,
      y: 110,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
        caption: 'Dekkor - Spring Collection: Statement eyewear from Denmark',
      },
    } as CanvasElement)

    // Sub-Board 1 in Col 1: Campaign Brief (Teal)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col1Id,
      order: 1,
      x: 75,
      y: 310,
      width: 220,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Campaign Brief',
        childBoardId: generateId('board'),
        headerColor: '#0d9488',
        cardCount: 0,
      },
    } as CanvasElement)

    // Sub-Board 2 in Col 1: Target Audience (Purple)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col1Id,
      order: 2,
      x: 75,
      y: 395,
      width: 220,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Target Audience',
        childBoardId: generateId('board'),
        headerColor: '#7c3aed',
        cardCount: 0,
      },
    } as CanvasElement)

    // To-do Card below Col 1: Next steps
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 60,
      y: 560,
      width: 250,
      height: 200,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Next steps',
        tasks: [
          { id: 'ns1', text: 'Create design concepts', done: false },
          { id: 'ns2', text: 'Present design concepts (Due 14 Nov 2024)', done: false },
          { id: 'ns3', text: 'Get client feedback', done: false },
          { id: 'ns4', text: 'Launch campaigns TBC', done: false },
        ],
      },
    } as CanvasElement)

    // Column 2: Goals & deliverables
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 340,
      y: 60,
      width: 250,
      height: 600,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Goals & deliverables', color: '#f8fafc' },
    } as CanvasElement)

    // Note in Col 2: Goals
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      order: 0,
      x: 355,
      y: 110,
      width: 220,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Goals</h4><ol style="padding-left: 14px; margin: 0; font-size: 11.5px; line-height: 1.5;"><li>Generate buzz and excitement around the Spring launch</li><li>Increase brand awareness and engagement on social media</li><li>Improve mailing list engagement</li></ol>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // To-do in Col 2: Deliverables
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col2Id,
      order: 1,
      x: 355,
      y: 280,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Deliverables',
        tasks: [
          { id: 'del1', text: '10 x social posts', done: false },
          { id: 'del2', text: '5 x influencer sponsored posts', done: false },
          { id: 'del3', text: 'Campaign launch video', done: false },
          { id: 'del4', text: 'Post campaign analysis', done: false },
        ],
      },
    } as CanvasElement)

    // Document in Col 2: Key metrics
    elements.push({
      id: generateId('document'),
      boardId: newBoardId,
      type: 'document',
      parentId: col2Id,
      order: 2,
      x: 355,
      y: 480,
      width: 220,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Key metrics',
        appearance: 'icon',
        iconColor: '#64748b',
        html: '<h3>Campaign Key Performance Indicators</h3><p>• Reach: 250,000+ unique impressions<br/>• Engagement Rate: &gt; 4.5% across reels and carousel formats<br/>• Conversion: 1,200 direct waitlist registrations</p>',
      },
    } as CanvasElement)

    // Connector Arrow: Col 1 -> Col 2
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 310,
      y: 90,
      width: 30,
      height: 20,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: col1Id,
        targetId: col2Id,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // Column 3: Concepts
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 620,
      y: 60,
      width: 250,
      height: 300,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Concepts', color: '#f8fafc' },
    } as CanvasElement)

    // Sub-Board 1 in Col 3: Spring Collection Moodboard (Purple)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col3Id,
      order: 0,
      x: 635,
      y: 110,
      width: 220,
      height: 75,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Spring Collection Moodboard',
        childBoardId: generateId('board'),
        headerColor: '#6366f1',
        cardCount: 0,
      },
    } as CanvasElement)

    // Sub-Board 2 in Col 3: Social Media Calendar (Pink)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col3Id,
      order: 1,
      x: 635,
      y: 200,
      width: 220,
      height: 75,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Social Media Calendar',
        childBoardId: generateId('board'),
        headerColor: '#ec4899',
        cardCount: 0,
      },
    } as CanvasElement)

    // Connector Arrow: Col 2 -> Col 3
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 590,
      y: 90,
      width: 30,
      height: 20,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: col2Id,
        targetId: col3Id,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // Launch Banner (Right Section)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 910,
      y: 60,
      width: 260,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="text-align: center;"><span style="font-size: 15px; font-weight: 800; color: #1e1b4b; border-bottom: 3px solid #db2777; padding-bottom: 2px;">Launch: 23 March</span></div>',
        backgroundColor: '#ffffff',
        fontSize: 'medium',
        compact: true,
      },
    } as CanvasElement)

    // Table 1: Timeline
    elements.push({
      id: generateId('table'),
      boardId: newBoardId,
      type: 'table',
      parentId: null,
      x: 900,
      y: 140,
      width: 280,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        headerRow: true,
        rows: [
          ['Date', 'Task'],
          ['March 21, 2024', 'Create design concepts'],
          ['March 21, 2024', 'Present design concepts'],
          ['March 21, 2024', 'Get client feedback'],
          ['March 21, 2024', 'Launch campaigns TBC'],
        ],
      },
    } as CanvasElement)

    // Table 2: Budget
    elements.push({
      id: generateId('table'),
      boardId: newBoardId,
      type: 'table',
      parentId: null,
      x: 900,
      y: 370,
      width: 280,
      height: 270,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        headerRow: true,
        rows: [
          ['Stage', 'Cost'],
          ['Research and Planning', '$1,500'],
          ['Creative Development', '$3,000'],
          ['Pre-launch Testing and Feedback', '$1,500'],
          ['Campaign Launch', '$3,500'],
          ['Post-launch Evaluation', '$1,200'],
          ['Miscellaneous costs', '$1,000'],
          ['Total', '$11,700'],
        ],
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 3. Advertising Brief
// ---------------------------------------------------------------------------
export const creativeAdvertisingBriefTemplate: BoardTemplate = {
  id: 'creative-advertising-brief',
  title: 'Advertising Brief',
  description: 'Client background, brand personality, campaign objectives, user CSV export, proposition & app mockup',
  category: 'Creative Direction',
  headerColor: '#2563eb',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Column 1: About the client
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 240,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'About the client', color: '#f8fafc' },
    } as CanvasElement)

    // Logo Card in Col 1: Pictasia (Royal Blue)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      order: 0,
      x: 75,
      y: 110,
      width: 210,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display: flex; align-items: center; justify-content: center; height: 100%; gap: 10px;"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg><span style="font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">Pictasia</span></div>',
        backgroundColor: '#0047cc',
        fontSize: 'medium',
      },
    } as CanvasElement)

    // Note in Col 1: Pictasia Overview
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      order: 1,
      x: 75,
      y: 245,
      width: 210,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin: 0 0 4px 0;">Pictasia</h4><ul style="padding-left: 14px; margin: 0; font-size: 11px; line-height: 1.45;"><li>Launched in 2018</li><li>Allows Instagram users to quickly and easily collaborate with brands and get paid</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Note in Col 1: Key people
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      order: 2,
      x: 75,
      y: 380,
      width: 210,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin: 0 0 2px 0;">Key people</h4><p style="margin: 0; font-size: 11px;">Riley Whitlum - Head of Marketing:<br/><span style="color: #ea580c;">riley@pictasia.com</span><br/>+61 047 685 788</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // To-do below Col 1: Key dates
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 60,
      y: 600,
      width: 240,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Key dates',
        tasks: [
          { id: 'kd1', text: 'Internal review (Due 18 Nov 2019 @John P)', done: false },
          { id: 'kd2', text: 'Pitch (Due 25 Nov 2019)', done: false },
        ],
      },
    } as CanvasElement)

    // Column 2: The brand
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 330,
      y: 60,
      width: 240,
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'The brand', color: '#f8fafc' },
    } as CanvasElement)

    // Note in Col 2: Brand personality
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      order: 0,
      x: 345,
      y: 110,
      width: 210,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin: 0 0 4px 0;">Brand personality</h4><ul style="padding-left: 14px; margin: 0; font-size: 11.5px; line-height: 1.5;"><li>Friendly</li><li>Casual</li><li>Authentic</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Image in Col 2: Hand holding phone with app
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col2Id,
      order: 1,
      x: 345,
      y: 235,
      width: 210,
      height: 280,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800&auto=format&fit=crop&q=80',
        caption: 'Pictasia Creator App in hand',
      },
    } as CanvasElement)

    // Brand colours palette below Col 2 (2x2 grid of color swatches)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 330,
      y: 560,
      width: 240,
      height: 220,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin: 0 0 8px 0; font-size: 12px;">Brand colours</h4><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;"><div style="background: #0047cc; height: 60px; border-radius: 3px; padding: 4px; color: #fff; font-size: 9px; font-weight: bold;">#0047CC<br/><span style="font-weight: normal; opacity: 0.8;">Science Blue</span></div><div style="background: #c0dce0; height: 60px; border-radius: 3px; padding: 4px; color: #1e293b; font-size: 9px; font-weight: bold;">#C0DCE0<br/><span style="font-weight: normal; opacity: 0.8;">Ziggurat</span></div><div style="background: #f28121; height: 60px; border-radius: 3px; padding: 4px; color: #fff; font-size: 9px; font-weight: bold;">#F28121<br/><span style="font-weight: normal; opacity: 0.8;">Tango</span></div><div style="background: #dedede; height: 60px; border-radius: 3px; padding: 4px; color: #1e293b; font-size: 9px; font-weight: bold;">#DEDEDE<br/><span style="font-weight: normal; opacity: 0.8;">Alto</span></div></div>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Column 3: Objectives & Audience
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 600,
      y: 60,
      width: 240,
      height: 310,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Objectives', color: '#f8fafc' },
    } as CanvasElement)

    // Note in Col 3: Campaign Goal
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      order: 0,
      x: 615,
      y: 110,
      width: 210,
      height: 230,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Campaign Goal</h4><p style="font-size: 11px; line-height: 1.45; color: #334155;">Pictasia wants the most active Instagram users to sign up to the platform. They have a lot of data around their best users and want to use custom audiences and lookalike targeting to deliver highly personalised ads through Facebook and Instagram.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Audience Section: Column with CSV file
    const colAudienceId = generateId('col')
    elements.push({
      id: colAudienceId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 600,
      y: 390,
      width: 240,
      height: 150,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Audience', color: '#f8fafc' },
    } as CanvasElement)

    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: colAudienceId,
      order: 0,
      x: 615,
      y: 440,
      width: 210,
      height: 75,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Pictasia User Export.csv',
        mimeType: 'text/csv',
        size: 611328,
      },
    } as CanvasElement)

    // Deliverables Column below Audience
    const colDelivId = generateId('col')
    elements.push({
      id: colDelivId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 600,
      y: 560,
      width: 240,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Deliverables', color: '#f8fafc' },
    } as CanvasElement)

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: colDelivId,
      order: 0,
      x: 615,
      y: 610,
      width: 210,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Assets',
        tasks: [{ id: 'deliv_ads', text: '3 x 20 second video shorts', done: false }],
      },
    } as CanvasElement)

    // Column 4: Insight
    const col4Id = generateId('col')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 870,
      y: 60,
      width: 240,
      height: 270,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Insight', color: '#f8fafc' },
    } as CanvasElement)

    // Link 1: Qualitative Research
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col4Id,
      order: 0,
      x: 885,
      y: 110,
      width: 210,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://docs.google.com/document/d/pictasia-qualitative',
        title: 'Pictasia: Qualitative Research',
        description: 'Customer interview transcripts and creator survey takeaways.',
      },
    } as CanvasElement)

    // Link 2: Insight Mining
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col4Id,
      order: 1,
      x: 885,
      y: 215,
      width: 210,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://docs.google.com/document/d/insight-mining',
        title: 'Insight Mining',
        description: 'Competitive teardown and consumer behavioral insights.',
      },
    } as CanvasElement)

    // Single Minded Proposition card below Col 4
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 870,
      y: 350,
      width: 240,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin: 0 0 6px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b;">Single Minded Proposition</h4><blockquote style="font-size: 15px; font-style: italic; font-weight: 700; color: #0f172a; margin: 8px 0; border: none; padding: 0;">&ldquo;Life is made for sharing.&rdquo;</blockquote>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Column 5: References - Smartphone Prototype Mockup
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 1140,
      y: 60,
      width: 270,
      height: 580,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
        caption: 'Early concept - Would you like to keep this photo? Save / Cancel prompt',
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 4. Moodboard
// ---------------------------------------------------------------------------
export const creativeMoodboardTemplate: BoardTemplate = {
  id: 'creative-moodboard',
  title: 'Moodboard',
  description: 'Editorial aesthetic direction: youth portraiture, sleek hardware, monstera leaves & forest road',
  category: 'Creative Direction',
  headerColor: '#10b981',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Top-Left Sub-Board 1: Illustrations (Green)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 60,
      y: 60,
      width: 100,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Illustrations',
        childBoardId: generateId('board'),
        headerColor: '#86efac',
        cardCount: 0,
      },
    } as CanvasElement)

    // Top-Left Sub-Board 2: Fonts (Taupe/Brown)
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 180,
      y: 60,
      width: 100,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Fonts',
        childBoardId: generateId('board'),
        headerColor: '#a8a29e',
        cardCount: 0,
      },
    } as CanvasElement)

    // Left Hero Image: Young Blond Man against Tan Wall
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 180,
      width: 250,
      height: 480,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=800&auto=format&fit=crop&q=80',
        caption: 'Natural lighting portraiture & earth textures',
      },
    } as CanvasElement)

    // Center Image 1: Matte Black Smartphone with Concrete Pyramid
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 340,
      y: 60,
      width: 260,
      height: 380,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&auto=format&fit=crop&q=80',
        caption: 'Minimalist industrial product geometry',
      },
    } as CanvasElement)

    // Center Image 2: Minimalist Flat Vector Walking Person Illustration
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 340,
      y: 460,
      width: 260,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1582562124811-c09040d0a901?w=800&auto=format&fit=crop&q=80',
        caption: 'Flat graphic figure illustration',
      },
    } as CanvasElement)

    // Center-Right Tall Image: Minimalist Palm Fronds / Green Leaves
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 630,
      y: 60,
      width: 260,
      height: 360,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=800&auto=format&fit=crop&q=80',
        caption: 'Botanical linear shadows',
      },
    } as CanvasElement)

    // Color Swatches Palette below Leaves: Warm Taupe (#977D77), Olive Green (#66744F), Black (#000000)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 630,
      y: 440,
      width: 260,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display: flex; height: 60px; border-radius: 4px; overflow: hidden; margin-bottom: 6px;"><div style="flex: 1; background-color: #977d77;" title="#977D77"></div><div style="flex: 1; background-color: #66744f;" title="#66744F"></div><div style="flex: 1; background-color: #000000;" title="#000000"></div></div><div style="display: flex; justify-content: space-between; font-size: 10px; color: #64748b; font-family: monospace;"><span>#977D77</span><span>#66744F</span><span>#000000</span></div>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Link Placeholder below Palette
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: null,
      x: 630,
      y: 580,
      width: 260,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.are.na',
        title: 'Editorial References',
        description: 'Arena visual channel for mood and layout aesthetics.',
      },
    } as CanvasElement)

    // Top-Right Typography Card: Big Bold "Aa"
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 920,
      y: 60,
      width: 280,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display: flex; align-items: center; justify-content: center; height: 100%;"><span style="font-size: 96px; font-weight: 800; font-family: serif; line-height: 1; color: #1e293b;">Aa</span></div>',
        backgroundColor: '#ffffff',
        fontSize: 'large',
      },
    } as CanvasElement)

    // Bottom-Right Large Aerial Forest Road Image
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 920,
      y: 260,
      width: 320,
      height: 400,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=800&auto=format&fit=crop&q=80',
        caption: 'Aerial forest journey & isolated dirt track',
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 5. Storyboard
// ---------------------------------------------------------------------------
export const creativeStoryboardTemplate: BoardTemplate = {
  id: 'creative-storyboard',
  title: 'Storyboard',
  description: '8-shot film commercial sequence: Akron urban drone, basketball court overhead, stadium roar & Slam logo',
  category: 'Creative Direction',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    const shotData = [
      {
        id: 'shot-01',
        title: 'Shot 01',
        x: 60,
        y: 60,
        imageUrl: 'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?w=800&auto=format&fit=crop&q=80',
        direction: 'Fade in. Aerial view over Akron. Camera in forward motion',
        script: 'Narrator: "I wasn\'t born special. I wasn\'t raised special. I am not a star, I don\'t want to be a star..."',
      },
      {
        id: 'shot-02',
        title: 'Shot 02',
        x: 320,
        y: 60,
        imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&auto=format&fit=crop&q=80',
        direction: 'Cut to courts. Camera pans down toward the court',
        script: 'Narrator: "I don\'t have a great name, the media have never heard of me. No manager, no cheerleaders."',
      },
      {
        id: 'shot-03',
        title: 'Shot 03',
        x: 580,
        y: 60,
        imageUrl: 'https://images.unsplash.com/photo-1519766304817-4f37bda74a29?w=800&auto=format&fit=crop&q=80',
        direction: 'Cut to courts. Slight forward until directly overhead',
        script: 'Narrator: "It\'s not about winning or losing. It\'s about going as far as you can go. And then going farther..."',
      },
      {
        id: 'shot-04',
        title: 'Shot 04',
        x: 840,
        y: 60,
        imageUrl: 'https://images.unsplash.com/photo-1505666287802-931dc83948e9?w=800&auto=format&fit=crop&q=80',
        direction: 'Cut to directly overhead. Zoom in on teenager on court',
        script: 'Narrator: "I don\'t collect titles, I collect hours. Hours of hard work, hours of pain. I\'m going after the ultimate victory."',
      },
      {
        id: 'shot-05',
        title: 'Shot 05',
        x: 60,
        y: 480,
        imageUrl: 'https://images.unsplash.com/photo-1504450758481-7338eba7524a?w=800&auto=format&fit=crop&q=80',
        direction: 'Camera wide angle',
        script: 'Cut to inside Cavaliers Stadium. Dale is walking out on to court and his image is shown on the big screen. The roar of the crowd sounds.',
      },
      {
        id: 'shot-06',
        title: 'Shot 06',
        x: 320,
        y: 480,
        imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&auto=format&fit=crop&q=80',
        direction: 'Cut to Dale stepping on court',
        script: 'Narrator: "Being a superstar isn\'t in my DNA. I just want to be me!"',
      },
      {
        id: 'shot-07',
        title: 'Shot 07',
        x: 580,
        y: 480,
        imageUrl: 'https://images.unsplash.com/photo-1519766304817-4f37bda74a29?w=800&auto=format&fit=crop&q=80',
        direction: 'Cut to Dale breaking through the defense towards the key',
        script: 'Sound of a whistle, the ball hitting the court and the squeak from the sneakers of both the players. Follow the ball and fade to black before it hits the ring.',
      },
      {
        id: 'shot-08',
        title: 'Shot 08',
        x: 840,
        y: 480,
        imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=80',
        direction: 'Cut to "Bounce" at the sound of the ball over the Slam logo',
        script: 'Wooshing sound of the net and then a crowd roaring.',
        isLogo: true,
      },
    ]

    const columnIds: string[] = []

    shotData.forEach((shot) => {
      const colId = generateId('col')
      columnIds.push(colId)

      elements.push({
        id: colId,
        boardId: newBoardId,
        type: 'column',
        parentId: null,
        x: shot.x,
        y: shot.y,
        width: 240,
        height: 380,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: { title: shot.title, color: '#f8fafc' },
      } as CanvasElement)

      // Shot Visual Frame
      if (shot.isLogo) {
        elements.push({
          id: generateId('note'),
          boardId: newBoardId,
          type: 'note',
          parentId: colId,
          order: 0,
          x: shot.x + 12,
          y: shot.y + 50,
          width: 216,
          height: 150,
          zIndex: 2,
          createdAt: now,
          updatedAt: now,
          content: {
            text: '<div style="background: #000000; height: 100%; border-radius: 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative;"><div style="position: absolute; width: 14px; height: 14px; border-radius: 50%; background: #ea580c; top: 28px; left: 110px;"></div><span style="font-size: 32px; font-weight: 900; font-style: italic; color: #ffffff; letter-spacing: 1px;">&radic; SLAM</span></div>',
            backgroundColor: '#000000',
            fontSize: 'medium',
          },
        } as CanvasElement)
      } else {
        elements.push({
          id: generateId('image'),
          boardId: newBoardId,
          type: 'image',
          parentId: colId,
          order: 0,
          x: shot.x + 12,
          y: shot.y + 50,
          width: 216,
          height: 150,
          zIndex: 2,
          createdAt: now,
          updatedAt: now,
          content: {
            imageUrl: shot.imageUrl,
            caption: shot.title,
          },
        } as CanvasElement)
      }

      // Shot Camera Direction & Script Note
      elements.push({
        id: generateId('note'),
        boardId: newBoardId,
        type: 'note',
        parentId: colId,
        order: 1,
        x: shot.x + 12,
        y: shot.y + 215,
        width: 216,
        height: 150,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<div style="background: #f1f5f9; padding: 4px 6px; border-radius: 4px; margin-bottom: 6px; font-size: 10.5px; color: #334155; font-weight: 600;">🎥 ${shot.direction}</div><p style="margin: 0; font-size: 11px; line-height: 1.4; color: #1e293b;">${shot.script}</p>`,
          backgroundColor: '#ffffff',
          fontSize: 'small',
        },
      } as CanvasElement)
    })

    // Sequential Connectors for Row 1
    for (let i = 0; i < 3; i++) {
      elements.push({
        id: generateId('line'),
        boardId: newBoardId,
        type: 'line',
        parentId: null,
        x: shotData[i].x + 240,
        y: shotData[i].y + 20,
        width: 20,
        height: 10,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          sourceId: columnIds[i],
          targetId: columnIds[i + 1],
          sourceAnchor: 'right',
          targetAnchor: 'left',
          style: { stroke: '#cbd5e1', strokeWidth: 2, dash: 'solid', path: 'straight', arrowEnd: false },
        },
      } as CanvasElement)
    }

    // Zig-Zag Connector: Shot 04 -> Shot 05
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 300,
      y: 450,
      width: 500,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: columnIds[3],
        targetId: columnIds[4],
        sourceAnchor: 'bottom',
        targetAnchor: 'top',
        style: { stroke: '#94a3b8', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: false },
      },
    } as CanvasElement)

    // Sequential Connectors for Row 2
    for (let i = 4; i < 7; i++) {
      elements.push({
        id: generateId('line'),
        boardId: newBoardId,
        type: 'line',
        parentId: null,
        x: shotData[i].x + 240,
        y: shotData[i].y + 20,
        width: 20,
        height: 10,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          sourceId: columnIds[i],
          targetId: columnIds[i + 1],
          sourceAnchor: 'right',
          targetAnchor: 'left',
          style: { stroke: '#cbd5e1', strokeWidth: 2, dash: 'solid', path: 'straight', arrowEnd: false },
        },
      } as CanvasElement)
    }

    return elements
  },
}

export const ALL_CREATIVE_DIRECTION_TEMPLATES: BoardTemplate[] = [
  creativeInspirationLibraryTemplate,
  creativeCampaignPlanTemplate,
  creativeAdvertisingBriefTemplate,
  creativeMoodboardTemplate,
  creativeStoryboardTemplate,
]
