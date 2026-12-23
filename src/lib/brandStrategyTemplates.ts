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
// 1. Brand Strategy Framework / Dashboard (Image 1)
// ---------------------------------------------------------------------------
export const brandStrategyDashboardTemplate: BoardTemplate = {
  id: 'brand-strategy-framework',
  title: 'Brand Strategy Framework',
  description: 'Complete brand blueprint: customer personas, brand values, tone of voice, competitors, visual identity & naming',
  category: 'Brand Strategy',
  headerColor: '#10b981',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Left Hero Card: Greener clothing with Acme logo circle
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 60,
      width: 280,
      height: 600,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=600&auto=format&fit=crop&q=80',
        caption: 'Greener clothing — Acme brand identity',
      },
    })

    // Grid Column 1 Top: Customers
    const col1TopId = generateId('col')
    elements.push({
      id: col1TopId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 370,
      y: 60,
      width: 250,
      height: 285,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Customers', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col1TopId,
      x: 385,
      y: 110,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Customer Persona',
        childBoardId: generateId('board'),
        headerColor: '#fed7aa',
        cardCount: 0,
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1TopId,
      x: 385,
      y: 190,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Who is the audience?</h4><ul><li>Youthful</li><li>Fashionable</li><li>Environmentally conscious</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Grid Column 2 Top: Values
    const col2TopId = generateId('col')
    elements.push({
      id: col2TopId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 645,
      y: 60,
      width: 250,
      height: 285,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Values', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2TopId,
      x: 660,
      y: 110,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Brand Values',
        childBoardId: generateId('board'),
        headerColor: '#d6d3d1',
        cardCount: 0,
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2TopId,
      x: 660,
      y: 190,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>What do we stand for?</h4><ul><li>Treat customers like gold</li><li>Always be better</li><li>Leave no waste</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Grid Column 3 Top: Tone of voice
    const col3TopId = generateId('col')
    elements.push({
      id: col3TopId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 920,
      y: 60,
      width: 250,
      height: 285,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Tone of voice', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col3TopId,
      x: 935,
      y: 110,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Brand Personality',
        childBoardId: generateId('board'),
        headerColor: '#fca5a5',
        cardCount: 0,
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3TopId,
      x: 935,
      y: 190,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>How do we speak to people</h4><ul><li>We cut out the jargon</li><li>Always admit we\'re wrong</li><li>Speak like we\'re talking to a friend</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Grid Column 1 Bottom: Competitors
    const col1BotId = generateId('col')
    elements.push({
      id: col1BotId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 370,
      y: 375,
      width: 250,
      height: 285,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Competitors', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col1BotId,
      x: 385,
      y: 425,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Competitors',
        childBoardId: generateId('board'),
        headerColor: '#cbd5e1',
        cardCount: 0,
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1BotId,
      x: 385,
      y: 505,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Who are our competitors?</h4><p><span style="color:#ea580c;font-weight:600;">Smartwear</span> is our direct competitor focusing on high-end clothing. Heritage are an indirect competitor focusing on formalwear.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Grid Column 2 Bottom: Visual identity
    const col2BotId = generateId('col')
    elements.push({
      id: col2BotId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 645,
      y: 375,
      width: 250,
      height: 285,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Visual identity', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2BotId,
      x: 660,
      y: 425,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Moodboard',
        childBoardId: generateId('board'),
        headerColor: '#5eead4',
        cardCount: 0,
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2BotId,
      x: 660,
      y: 505,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>How does the brand look?</h4><p>We\'re understated and like a classic piece of typography. Our colors are nordic and calm. Our imagery is relatable and timeless.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Grid Column 3 Bottom: Our name
    const col3BotId = generateId('col')
    elements.push({
      id: col3BotId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 920,
      y: 375,
      width: 250,
      height: 285,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Our name', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col3BotId,
      x: 935,
      y: 425,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Brand Naming',
        childBoardId: generateId('board'),
        headerColor: '#c4b5fd',
        cardCount: 0,
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3BotId,
      x: 935,
      y: 505,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>What\'s the story behind the name?</h4><p>Our brand name is a portmanteau of two words <strong>accountability</strong> and <strong>me</strong>. This name resonates with our customers that are aware of their environmental footprint.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 2. Customer Persona (Image 2)
// ---------------------------------------------------------------------------
export const customerPersonaTemplate: BoardTemplate = {
  id: 'customer-persona',
  title: 'Customer Persona',
  description: 'Detailed user persona: demographics, biography, needs, market stats, pain points, ideal experience & quotes',
  category: 'Brand Strategy',
  headerColor: '#f97316',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Persona Photo
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 280,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
        caption: 'Marie — The artist profile photo',
      },
    })

    // Demographics Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 360,
      width: 250,
      height: 220,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Marie — The artist</h3><p>Looking to sell her art easily online and gain exposure as an up and coming artist.</p><p style="font-size:12px;margin-top:8px;"><strong>Age:</strong> 26<br/><strong>Marital status:</strong> Single<br/><strong>Occupation:</strong> Artist/Art Buyer<br/><strong>Location:</strong> London, UK<br/><strong>Income:</strong> £32,000</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Column 2: Bio & Needs
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 330,
      y: 60,
      width: 250,
      height: 260,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Bio</h3><p>Marie is an artist in London. She <span style="background-color:#f472b6;color:#ffffff;padding:1px 3px;border-radius:2px;">graduated 4 years ago</span> from art school and has been making art since joining a local studio 12 months ago.</p><p>Although she loves the people she works with, she has been giving serious thought to her future. While the studio that she works at is growing, she\'s worried that she won\'t develop a name for herself if she continues working with others. She\'s considering selling her art online and wants a reputable place to sell her pieces while gaining good exposure.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 330,
      y: 340,
      width: 250,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Needs</h3><ul><li>To find the right website which offers the facilities she wants.</li><li>To find a way to fund her artworks without incurring lots of debt.</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Brand logo references in Col 2 bottom
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 330,
      y: 500,
      width: 110,
      height: 80,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="text-align:center;padding-top:10px;"><strong style="font-size:16px;letter-spacing:1px;color:#ffffff;">HAUS</strong></div>',
        backgroundColor: '#000000',
        textColor: '#ffffff',
        fontSize: 'medium',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 460,
      y: 500,
      width: 120,
      height: 80,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="text-align:center;padding-top:10px;"><strong style="font-size:18px;font-style:italic;color:#ffffff;">Gloop</strong></div>',
        backgroundColor: '#000000',
        textColor: '#ffffff',
        fontSize: 'medium',
      },
    })

    // Column 3: Stats, Pain points, Ideal experience
    // Stat / Popular categories card
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 600,
      y: 60,
      width: 250,
      height: 180,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;justify-content:space-around;align-items:center;margin-top:10px;"><div style="width:70px;height:70px;border-radius:50%;background:#818cf8;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:bold;font-size:14px;">65%<span style="font-size:9px;">Artworks</span></div><div style="width:50px;height:50px;border-radius:50%;background:#38bdf8;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:bold;font-size:12px;">22%<span style="font-size:8px;">Bedding</span></div><div style="width:40px;height:40px;border-radius:50%;background:#f472b6;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:bold;font-size:10px;">13%</div></div><p style="text-align:center;font-size:11px;color:#64748b;margin-top:15px;">The 3 most popular categories of homewares</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Pain points Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 600,
      y: 260,
      width: 250,
      height: 190,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Pain points</h3><ul><li>Concerned that she\'ll need to manage mailing artworks and won\'t be able to afford the website fees</li><li>Worried that she\'s one of many artists and wont get enough exposure</li><li>Doesn\'t want the service to take too high a percentage of her sales</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Ideal experience Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 600,
      y: 470,
      width: 250,
      height: 170,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Ideal experience</h3><ul><li>Mail her pieces internationally and ensure they arrive safely</li><li>Manage her inventory easily from her iPhone</li><li>Make great money to sustain her passion making art</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Column 4: Research Column
    const col4Id = generateId('col')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 870,
      y: 60,
      width: 260,
      height: 600,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Research', color: '#f8fafc' },
    })

    // Quotes in Col 4
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col4Id,
      x: 885,
      y: 110,
      width: 230,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Quotes</h4><p style="font-style:italic;">"It\'s important that I can <span style="background-color:#38bdf8;color:#ffffff;padding:1px 3px;">connect with the buyers</span>"</p><p style="font-style:italic;">"I really just need an easy way to promote my art and keep prospective buyers up to date"</p><p style="font-style:italic;">"The hardest part is managing the actual transaction." &larr;</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Survey results Document in Col 4
    elements.push({
      id: generateId('document'),
      boardId: newBoardId,
      type: 'document',
      parentId: col4Id,
      x: 885,
      y: 330,
      width: 230,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Survey results',
        html: '<p>0 words</p>',
      },
    })

    // E-Commerce Sales Graph
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col4Id,
      x: 885,
      y: 420,
      width: 230,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80',
        caption: 'E-Commerce Sales Growth',
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 3. Brand SWOT Analysis (Image 3)
// ---------------------------------------------------------------------------
export const brandSwotAnalysisTemplate: BoardTemplate = {
  id: 'brand-swot-analysis',
  title: 'Brand SWOT Analysis',
  description: 'Strategic matrix: internal strengths & weaknesses, external opportunities & threats with sales charts & competitor tags',
  category: 'Brand Strategy',
  headerColor: '#3b82f6',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // 1. Quadrant 1: Strengths (Top-Left)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 180,
      y: 40,
      width: 140,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="text-align:center;margin:0;">Strengths</h3>',
        backgroundColor: 'transparent',
        fontSize: 'medium',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 100,
      y: 100,
      width: 200,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Environmental stamp</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 50,
      y: 180,
      width: 130,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Customer response times</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 200,
      y: 180,
      width: 150,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Styling and timelessness</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 365,
      y: 140,
      width: 45,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<span style="color:#22c55e;font-size:36px;font-weight:900;">$</span>',
        backgroundColor: 'transparent',
        fontSize: 'large',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 75,
      y: 260,
      width: 160,
      height: 100,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-style:italic;">"Acme make the most amazing fits. My whole wardrobe is full of their clothes!"</p>',
        backgroundColor: '#bbf7d0',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 255,
      y: 260,
      width: 130,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Checkout process</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    // 2. Quadrant 2: Weaknesses (Top-Right)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 680,
      y: 40,
      width: 140,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="text-align:center;margin:0;">Weaknesses</h3>',
        backgroundColor: 'transparent',
        fontSize: 'medium',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 110,
      width: 220,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Time taken to update products online</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 530,
      y: 180,
      width: 110,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Current cashflow</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 560,
      y: 250,
      width: 150,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Google search ranking</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 570,
      y: 330,
      width: 150,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Lookbooks / suggestions</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    // Mid year sales chart
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 740,
      y: 180,
      width: 230,
      height: 180,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80',
        caption: 'Mid year sales & seasonal dips',
      },
    })

    // 3. Quadrant 3: Opportunities (Bottom-Left)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 180,
      y: 440,
      width: 140,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="text-align:center;margin:0;">Opportunities</h3>',
        backgroundColor: 'transparent',
        fontSize: 'medium',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 80,
      y: 500,
      width: 220,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Social media & fashion influencers</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 120,
      y: 580,
      width: 150,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Make our own organic dyes</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 290,
      y: 595,
      width: 130,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Hire more people</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    // TikTok badge in Opportunities
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 50,
      y: 670,
      width: 120,
      height: 55,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-weight:bold;font-size:16px;">&#9835; TikTok</p>',
        backgroundColor: '#ffffff',
        fontSize: 'medium',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 180,
      y: 690,
      width: 210,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>A larger summer clothing line</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    // 4. Quadrant 4: Threats (Bottom-Right)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 680,
      y: 440,
      width: 140,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="text-align:center;margin:0;">Threats</h3>',
        backgroundColor: 'transparent',
        fontSize: 'medium',
      },
    })

    const compSpaceId = generateId('note')
    elements.push({
      id: compSpaceId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 500,
      width: 150,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Competitive space</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    // Competitor Gallerme Card
    const gallermeId = generateId('note')
    elements.push({
      id: gallermeId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 770,
      y: 550,
      width: 120,
      height: 50,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;font-weight:bold;color:#ffffff;font-size:15px;margin-top:6px;">Gallerme</p>',
        backgroundColor: '#000000',
        textColor: '#ffffff',
        fontSize: 'medium',
      },
    })

    // Line from Competitive space to Gallerme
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
        sourceId: compSpaceId,
        targetId: gallermeId,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: {
          stroke: '#1e293b',
          strokeWidth: 2,
          dash: 'solid',
          path: 'straight',
          arrowEnd: true,
        },
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 550,
      y: 585,
      width: 130,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Slow company growth</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 660,
      width: 140,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Machine made clothing</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 740,
      y: 650,
      width: 150,
      height: 55,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<p>Recycled fabrics cost</p>', backgroundColor: '#ffffff', fontSize: 'small' },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 4. Brand Personality Spectrum (Image 4)
// ---------------------------------------------------------------------------
export const brandPersonalityTemplate: BoardTemplate = {
  id: 'brand-personality',
  title: 'Brand Personality',
  description: 'Bi-polar personality attributes: Playful vs Serious, Casual vs Formal, Cheeky vs Respectful & Classic vs Contemporary',
  category: 'Brand Strategy',
  headerColor: '#ef4444',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Top Mission / Personality Summary Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 350,
      y: 40,
      width: 320,
      height: 120,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;font-size:13px;line-height:1.5;">Acme is a planet-first fashion brand that feels familiar, even to new customers. We\'re really friendly but serious about making a positive impact on the world.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Spectrum Rows
    const rows = [
      { left: 'Playful', right: 'Serious', sliderPos: 0.58 },
      { left: 'Casual', right: 'Formal', sliderPos: 0.28 },
      { left: 'Cheeky', right: 'Respectful', sliderPos: 0.52 },
      { left: 'Affordable', right: 'Premium', sliderPos: 0.50 },
      { left: 'Classic', right: 'Contemporary', sliderPos: 0.78, highlightRight: true },
    ]

    rows.forEach((r, idx) => {
      const y = 200 + idx * 95

      // Left Attribute Card
      const leftCardId = generateId('note')
      elements.push({
        id: leftCardId,
        boardId: newBoardId,
        type: 'note',
        parentId: null,
        x: 60,
        y,
        width: 250,
        height: 60,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<h3 style="text-align:center;margin:8px 0;">${r.left}</h3>`,
          backgroundColor: '#ffffff',
          fontSize: 'medium',
        },
      })

      // Right Attribute Card
      const rightCardId = generateId('note')
      elements.push({
        id: rightCardId,
        boardId: newBoardId,
        type: 'note',
        parentId: null,
        x: 680,
        y,
        width: 250,
        height: 60,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<h3 style="text-align:center;margin:8px 0;${r.highlightRight ? 'color:#db2777;' : ''}">${r.right}</h3>`,
          backgroundColor: '#ffffff',
          fontSize: 'medium',
        },
      })

      // Connecting Slider Line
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
          sourceId: leftCardId,
          targetId: rightCardId,
          sourceAnchor: 'right',
          targetAnchor: 'left',
          style: {
            stroke: '#64748b',
            strokeWidth: 2,
            dash: 'solid',
            path: 'straight',
            arrowStart: true,
            arrowEnd: true,
          },
        },
      })

      // Blue Slider Marker
      const sliderX = 310 + r.sliderPos * 370 - 15
      elements.push({
        id: generateId('note'),
        boardId: newBoardId,
        type: 'note',
        parentId: null,
        x: sliderX,
        y: y + 15,
        width: 32,
        height: 32,
        zIndex: 3,
        createdAt: now,
        updatedAt: now,
        content: {
          text: '<div style="width:100%;height:100%;background:#3b82f6;border-radius:50%;box-shadow:0 2px 4px rgba(0,0,0,0.2);"></div>',
          backgroundColor: 'transparent',
          fontSize: 'small',
        },
      })
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 5. Market Research & Audience (Image 5)
// ---------------------------------------------------------------------------
export const marketResearchTemplate: BoardTemplate = {
  id: 'market-research',
  title: 'Market Research',
  description: 'Global industry market share, spectacle market size table, demographic persona, survey data & quotes',
  category: 'Brand Strategy',
  headerColor: '#ef4444',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // 1. Red Header Band: The Market
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 40,
      width: 480,
      height: 50,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="color:#ffffff;margin:5px 12px;font-weight:800;">The Market</h3>',
        backgroundColor: '#ef4444',
        textColor: '#ffffff',
        fontSize: 'large',
      },
    })

    // Model Photo with glasses
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 110,
      width: 220,
      height: 270,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=600&auto=format&fit=crop&q=80',
        caption: 'Fashion eyewear market appeal',
      },
    })

    // About glasses and lenses Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 400,
      width: 220,
      height: 150,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>About glasses and lenses</h4><p>The spectacle industry provides eyeglasses for vision correction and fashion, with a range of frames, lens options, and coatings. It\'s a competitive and innovative field, catering to global consumers\' needs for clear vision and stylish eyewear.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Market Size Table
    elements.push({
      id: generateId('table'),
      boardId: newBoardId,
      type: 'table',
      parentId: null,
      x: 60,
      y: 570,
      width: 220,
      height: 170,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        headerRow: true,
        rows: [
          ['Year', '$ Billion', 'Corrective', 'Sunglasses'],
          ['2020', '29.98', '75.00%', '25.00%'],
          ['2021', '31.7', '77.00%', '23.00%'],
          ['2022', '33.68', '78.00%', '22.00%'],
          ['2023', '37.21', '82.00%', '18.00%'],
          ['2024', '38.2', '84.00%', '16.00%'],
        ],
      },
    })

    // Global brands Donut Chart card
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 300,
      y: 110,
      width: 240,
      height: 230,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Global brands</h4><div style="font-size:11px;line-height:1.8;margin-top:10px;"><span style="color:#0284c7;">&#9679; Ray-Ban (62%)</span><br/><span style="color:#22c55e;">&#9679; Oakley (24%)</span><br/><span style="color:#eab308;">&#9679; Prada (6%)</span><br/><span style="color:#ec4899;">&#9679; Persol (1%)</span><br/><span style="color:#10b981;">&#9679; Gucci (7%)</span></div><p style="font-size:10px;color:#64748b;margin-top:10px;">Top 5 global glasses brands</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Difficulties Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 300,
      y: 360,
      width: 240,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Difficulties</h4><ul><li>Some individuals find that wearing glasses for extended periods can cause discomfort and pressure on the nose.</li><li>Sourcing good acrylics for frames can be costly and hard to do.</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Advantages / Disadvantages Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 300,
      y: 520,
      width: 240,
      height: 190,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Advantages</h4><p style="font-size:11px;color:#64748b;">Disadvantages associated with wearing spectacles</p><ul><li><span style="background-color:#fde047;padding:1px 3px;">Many people find glasses to be a fashion statement, but others may feel self-conscious about their appearance when wearing spectacles.</span></li><li>Glasses can be cumbersome</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // 2. Light Green Header Band: The Audience
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 40,
      width: 480,
      height: 50,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="color:#166534;margin:5px 12px;font-weight:800;">The Audience</h3>',
        backgroundColor: '#dcfce7',
        textColor: '#166534',
        fontSize: 'large',
      },
    })

    // Customer Avatar Card
    const avatarCardId = generateId('image')
    elements.push({
      id: avatarCardId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 580,
      y: 110,
      width: 70,
      height: 70,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
        caption: 'Mia profile photo',
      },
    })

    // Dark Teal Customer Quotes Note
    const quotesCardId = generateId('note')
    elements.push({
      id: quotesCardId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 820,
      y: 110,
      width: 240,
      height: 230,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Customer quotes</h4><p style="font-style:italic;">"I\'m really looking for eyewear that complements my artistic style"</p><p style="font-style:italic;">"I wish there was a way to virtually try on these glasses. It\'s hard to know how they\'ll look on me."</p><p style="font-style:italic;">"Online shopping is convenient, but I\'m always concerned about returns"</p>',
        backgroundColor: '#1e3a3a',
        textColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Arrow from Avatar to Quotes Card
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: avatarCardId,
        targetId: quotesCardId,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: {
          stroke: '#1e293b',
          strokeWidth: 2,
          dash: 'solid',
          path: 'straight',
          arrowEnd: true,
        },
      },
    })

    // Demographic Profile: Mia — Interior Designer
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 400,
      width: 220,
      height: 190,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p><strong>Mia — Interior Designer</strong> is looking to purchase affordable and stylish statement eyewear to elevate their look.</p><p style="font-size:11px;margin-top:8px;"><strong>Age:</strong> 32<br/><strong>Marital status:</strong> Partnered<br/><strong>Occupation:</strong> Interior Design & Architecture<br/><strong>Location:</strong> Seattle, USA<br/><strong>Income:</strong> $179,000</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Needs Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 820,
      y: 360,
      width: 240,
      height: 110,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Needs</h4><ul><li><span style="background-color:#fde047;padding:1px 3px;">To find the right eyewear which offers the option for prescription lenses</span></li><li>Bold and colorful eyewear</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Ideal experience Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 820,
      y: 490,
      width: 240,
      height: 170,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Ideal experience</h4><ul><li>Virtual try-on options to visualize how the eyewear suits her face.</li><li>A wide selection of stylish frames to match her unique fashion sense.</li><li>Clear product descriptions and reviews to assess quality and durability.</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Excel File Card: Customer Survey Results.xls
    const excelFileId = generateId('file')
    elements.push({
      id: excelFileId,
      boardId: newBoardId,
      type: 'file',
      parentId: null,
      x: 650,
      y: 630,
      width: 140,
      height: 90,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Customer Survey Results.xls',
        size: 437248,
        mimeType: 'application/vnd.ms-excel',
      },
    })

    // Sonia comment card
    const soniaSurveyCommentId = generateId('note')
    elements.push({
      id: soniaSurveyCommentId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 800,
      y: 680,
      width: 230,
      height: 95,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p><strong>Sonia</strong> <span style="color:#94a3b8;font-size:10px;">24 July 2025</span></p><p>@Broc here are the results from the survey we ran last week. Interesting stuff!</p><p style="color:#ea580c;font-size:10px;font-weight:600;margin-top:2px;">Reply</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Curved connector from Sonia comment to Excel file
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: soniaSurveyCommentId,
        targetId: excelFileId,
        sourceAnchor: 'left',
        targetAnchor: 'right',
        style: {
          stroke: '#1e293b',
          strokeWidth: 1.5,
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
// 6. Competitive Landscape Map (Image 6)
// ---------------------------------------------------------------------------
export const competitiveLandscapeTemplate: BoardTemplate = {
  id: 'competitive-landscape',
  title: 'Competitive Landscape',
  description: '2x2 market matrix: Playful vs Formal and Affordable vs High-end brand positioning with competitor plots',
  category: 'Brand Strategy',
  headerColor: '#3b82f6',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Axis Labels
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 480,
      y: 20,
      width: 140,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<h3 style="text-align:center;margin:0;">Playful</h3>', backgroundColor: 'transparent', fontSize: 'medium' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 480,
      y: 690,
      width: 140,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<h3 style="text-align:center;margin:0;">Formal</h3>', backgroundColor: 'transparent', fontSize: 'medium' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 40,
      y: 350,
      width: 130,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<h3 style="text-align:center;margin:0;">Affordable</h3>', backgroundColor: 'transparent', fontSize: 'medium' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 930,
      y: 350,
      width: 130,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<h3 style="text-align:center;margin:0;">Highend</h3>', backgroundColor: 'transparent', fontSize: 'medium' },
    })

    // Competitor Logos plotted
    // Top-Left: Placeit, Hype
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 230,
      y: 120,
      width: 150,
      height: 60,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;font-size:22px;color:#64748b;font-weight:600;">&#9634; placeit</p>',
        backgroundColor: 'transparent',
        fontSize: 'large',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 340,
      y: 250,
      width: 130,
      height: 60,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;font-size:24px;font-style:italic;color:#64748b;font-weight:bold;">Hype</p>',
        backgroundColor: 'transparent',
        fontSize: 'large',
      },
    })

    // Top-Right: Target Acme Co. (Circled) & Geometric competitor
    const acmeCardId = generateId('note')
    elements.push({
      id: acmeCardId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 110,
      width: 140,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;color:#ffffff;font-size:18px;font-weight:900;margin-top:10px;">Acme Co.</p>',
        backgroundColor: '#2563eb',
        textColor: '#ffffff',
        fontSize: 'medium',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 780,
      y: 220,
      width: 90,
      height: 80,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="text-align:center;font-size:32px;color:#94a3b8;font-weight:bold;">&#11041;</div>',
        backgroundColor: 'transparent',
        fontSize: 'large',
      },
    })

    // Bottom-Left: Nomad & The Heritage Company
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 180,
      y: 440,
      width: 130,
      height: 70,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;font-size:14px;letter-spacing:4px;color:#94a3b8;">N O M A D</p>',
        backgroundColor: 'transparent',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 290,
      y: 530,
      width: 160,
      height: 70,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;font-size:16px;letter-spacing:1px;color:#64748b;font-weight:bold;">THE<br/>HERITAGE<br/><span style="font-size:10px;">COMPANY</span></p>',
        backgroundColor: 'transparent',
        fontSize: 'small',
      },
    })

    // Bottom-Right: Minimum & Haus
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 460,
      width: 130,
      height: 50,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;border:2px solid #94a3b8;padding:4px;color:#94a3b8;font-weight:bold;letter-spacing:2px;font-size:13px;">MINIMUM</p>',
        backgroundColor: 'transparent',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 770,
      y: 520,
      width: 110,
      height: 65,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;color:#64748b;font-size:20px;font-weight:900;letter-spacing:1px;">&#9707; HAUS</p>',
        backgroundColor: 'transparent',
        fontSize: 'medium',
      },
    })

    // Sonia comment pointing to target quadrant
    const soniaMapCommentId = generateId('note')
    elements.push({
      id: soniaMapCommentId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 820,
      y: 30,
      width: 250,
      height: 95,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p><strong>Sonia</strong> <span style="color:#94a3b8;font-size:11px;">24 July 2025</span></p><p>This is where we want to position our brand.</p><p style="color:#ea580c;font-size:11px;font-weight:600;margin-top:2px;">Reply</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Curved pink connector from Sonia comment to Acme Co.
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: soniaMapCommentId,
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

// ---------------------------------------------------------------------------
// 7. Brand Naming Exploration (Image 7)
// ---------------------------------------------------------------------------
export const brandNamingTemplate: BoardTemplate = {
  id: 'brand-naming',
  title: 'Brand Naming',
  description: 'Systematic brand naming: The brief, evaluation checklist, descriptive names, combined words, made-up names & translations',
  category: 'Brand Strategy',
  headerColor: '#8b5cf6',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // The Brief (Center Top)
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 430,
      y: 40,
      width: 280,
      height: 155,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>The brief</h4><p style="font-size:12px;line-height:1.5;">We\'re a clothing brand that designs and makes products with zero waste. Our customers are the reason we exist and they support our stance on a greener future. We\'re humble, yet sleek and keep to ourselves.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Evaluation Checklist (Top Right)
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 820,
      y: 40,
      width: 220,
      height: 130,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Evaluation',
        tasks: [
          { id: 'ev1', text: 'Choose your favourites 👍', done: true },
          { id: 'ev2', text: 'URL availability 🌐', done: true },
          { id: 'ev3', text: 'Trademark 💖', done: false },
        ],
      },
    })

    // Column 1: Descriptive names
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 230,
      width: 230,
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Descriptive names', color: '#f8fafc' },
    })

    const descNames = ['Cycle (👍 1)', 'Accountable', 'Resourceful', 'Green', 'Better']
    descNames.forEach((name, i) => {
      elements.push({
        id: generateId('note'),
        boardId: newBoardId,
        type: 'note',
        parentId: col1Id,
        x: 75,
        y: 280 + i * 85,
        width: 200,
        height: 60,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: { text: `<p style="font-weight:500;">${name}</p>`, backgroundColor: '#ffffff', fontSize: 'small' },
      })
    })

    // Column 2: Combined words
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 320,
      y: 230,
      width: 230,
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Combined words', color: '#f8fafc' },
    })

    const combNames = [
      'EnviroClothes',
      'ZeroWaste',
      'Recloth',
      'AcMe (👍 1 🌐 1 ❤️ 1)',
      'PlanetClothes',
    ]
    combNames.forEach((name, i) => {
      const isAcme = name.startsWith('AcMe')
      elements.push({
        id: generateId('note'),
        boardId: newBoardId,
        type: 'note',
        parentId: col2Id,
        x: 335,
        y: 280 + i * 85,
        width: 200,
        height: 60,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<p style="font-weight:600;${isAcme ? 'color:#2563eb;' : ''}">${name}</p>`,
          backgroundColor: '#ffffff',
          fontSize: 'small',
        },
      })
    })

    // Column 3: Made-up names
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 580,
      y: 230,
      width: 230,
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Made-up names', color: '#f8fafc' },
    })

    const madeUpNames = ['Noclo', 'Planetee (👍 1 🌐 1)', 'Greena', 'Clotho', 'Zeclo (❤️ 1)']
    madeUpNames.forEach((name, i) => {
      elements.push({
        id: generateId('note'),
        boardId: newBoardId,
        type: 'note',
        parentId: col3Id,
        x: 595,
        y: 280 + i * 85,
        width: 200,
        height: 60,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: { text: `<p style="font-weight:500;">${name}</p>`, backgroundColor: '#ffffff', fontSize: 'small' },
      })
    })

    // Column 4: Other languages
    const col4Id = generateId('col')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 840,
      y: 230,
      width: 230,
      height: 480,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Other languages', color: '#f8fafc' },
    })

    const otherLang = ['återv (👍 1 ❤️ 1)', 'Bra', 'medveten', 'grön (👍 1)', 'bättre']
    otherLang.forEach((name, i) => {
      elements.push({
        id: generateId('note'),
        boardId: newBoardId,
        type: 'note',
        parentId: col4Id,
        x: 855,
        y: 280 + i * 85,
        width: 200,
        height: 60,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: { text: `<p style="font-weight:500;">${name}</p>`, backgroundColor: '#ffffff', fontSize: 'small' },
      })
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 8. Visual Identity & Brand Moodboard (Image 8)
// ---------------------------------------------------------------------------
export const brandMoodboardTemplate: BoardTemplate = {
  id: 'brand-moodboard',
  title: 'Brand Moodboard',
  description: 'Visual identity direction: primary palette, typography specimens, graphic patterns, logo icons & geometric posters',
  category: 'Brand Strategy',
  headerColor: '#ec4899',
  iconName: 'Palette',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Direction 01 Statement Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 60,
      width: 220,
      height: 180,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Direction 01</h4><p style="font-size:11px;">Show the playful side of the brand. Contrasting primary colors give the concept a youthful energy. The typography would include timeless and understated fonts.</p><ul style="font-size:11px;"><li>Youthful</li><li>Timeless</li><li>Unpretentious</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // "Siren" Bold Wordmark Hero Card
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 310,
      y: 60,
      width: 240,
      height: 120,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;"><h1 style="color:#2563eb;font-size:48px;font-weight:900;letter-spacing:-1px;margin:0;">Siren</h1></div>',
        backgroundColor: '#eab308',
        fontSize: 'large',
      },
    })

    // Color Swatch: Electric & Torch Red
    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 580,
      y: 60,
      width: 120,
      height: 120,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#2F63F7', name: 'Electric' },
    })

    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 720,
      y: 60,
      width: 120,
      height: 120,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#FF1E38', name: 'Torch Red' },
    })

    // Tri-color palette: Electric / Sunglow / Dusk
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 310,
      y: 200,
      width: 240,
      height: 100,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;height:60px;"><div style="flex:1;background:#2F63F7;"></div><div style="flex:1;background:#facc15;"></div><div style="flex:1;background:#334155;"></div></div><div style="display:flex;font-size:10px;text-align:center;color:#64748b;margin-top:4px;"><span style="flex:1;">Electric</span><span style="flex:1;">Sunglow</span><span style="flex:1;">Dusk</span></div>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Noto Serif JP specimen
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 200,
      width: 260,
      height: 120,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;"><h2 style="color:#ffffff;font-family:serif;font-size:26px;margin:0;">Noto Serif JP</h2></div>',
        backgroundColor: '#2F63F7',
        textColor: '#ffffff',
        fontSize: 'medium',
      },
    })

    // Striped Pattern & Isometric cube card
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 310,
      y: 320,
      width: 240,
      height: 220,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=600&auto=format&fit=crop&q=80',
        caption: 'Graphic pattern & isometric outline',
      },
    })

    // "Almost" Editorial Typography Card
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 580,
      y: 340,
      width: 260,
      height: 70,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h1 style="font-family:serif;font-size:36px;font-weight:bold;margin:0;letter-spacing:-1px;">Almost</h1>',
        backgroundColor: '#ffffff',
        fontSize: 'large',
      },
    })

    // Modern geometric art posters on right
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 870,
      y: 60,
      width: 180,
      height: 240,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=80',
        caption: 'Geometric poster composition',
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 870,
      y: 320,
      width: 180,
      height: 200,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
        caption: 'Abstract line poster in red',
      },
    })

    // Black Fortune card & Red "10" card
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1080,
      y: 60,
      width: 140,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;"><span style="color:#ffffff;font-size:42px;">&#127763;</span></div>',
        backgroundColor: '#000000',
        fontSize: 'large',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1080,
      y: 220,
      width: 140,
      height: 180,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;"><h1 style="color:#fde047;font-size:72px;font-weight:900;margin:0;">10</h1></div>',
        backgroundColor: '#ef4444',
        fontSize: 'large',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1080,
      y: 420,
      width: 140,
      height: 60,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="text-align:center;color:#ffffff;margin:8px 0;">Fortune</h3>',
        backgroundColor: '#1e293b',
        textColor: '#ffffff',
        fontSize: 'medium',
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 9. Brand Audit & Positioning (Image 9)
// ---------------------------------------------------------------------------
export const brandAuditTemplate: BoardTemplate = {
  id: 'brand-audit',
  title: 'Brand Audit',
  description: 'Complete brand audit: audience persona, market textile recycling donut, current visual assets & core brand values',
  category: 'Brand Strategy',
  headerColor: '#10b981',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: Audience
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Audience', color: '#f8fafc' },
    })

    // Marie photo
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 220,
      height: 190,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
        caption: 'Marie — The buyer profile',
      },
    })

    // Marie bio note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 320,
      width: 220,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Marie — The buyer</h4><p style="font-size:11px;">Looking to buy sustainable clothing that\'s well designed and ethically made.</p><p style="font-size:11px;margin-top:6px;"><strong>Age:</strong> 26<br/><strong>Occupation:</strong> Graphic Designer<br/><strong>Income:</strong> £32,000</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Marie quotes
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 490,
      width: 220,
      height: 85,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-style:italic;font-size:11px;">"I\'d be happy to pay more money for a clothing brand knowing it\'s doing good for the environment"</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 595,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-style:italic;font-size:11px;">"Your staff got back to me instantly!"</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Column 2: Market
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 340,
      y: 60,
      width: 250,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Market', color: '#f8fafc' },
    })

    // Recycling Donut Card
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 355,
      y: 110,
      width: 220,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Recycling</h4><div style="display:flex;align-items:center;margin-top:8px;"><div style="width:70px;height:70px;border-radius:50%;border:8px solid #38bdf8;border-top-color:#ef4444;border-right-color:#84cc16;margin-right:12px;"></div><div style="font-size:10px;line-height:1.6;"><span style="color:#ef4444;font-weight:bold;">&#9679; Synthetics (62%)</span><br/><span style="color:#38bdf8;">&#9679; Cotton (24%)</span><br/><span style="color:#84cc16;">&#9679; Cellulosics (6%)</span><br/><span style="color:#10b981;">&#9679; Wool (1%)</span><br/><span style="color:#64748b;">&#9679; Other (7%)</span></div></div><p style="font-size:10px;color:#64748b;margin-top:12px;">Top 5 most recycled fabrics</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // About recycled textiles Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 355,
      y: 330,
      width: 220,
      height: 220,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>About recycled textiles</h4><p style="font-size:11px;">Textile recycling is the process by which old clothing and other textiles are recovered for reuse or material recovery.</p><p style="font-size:11px;"><span style="background-color:#38bdf8;color:#ffffff;padding:1px 3px;">Americans throw out the equivalent of 80 pounds of clothes per person per year?</span> That\'s about 11 million tonnes in the US. Almost 95% of this material can be reused or recycled, yet only 15% is currently recycled.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Industry statistics Document
    elements.push({
      id: generateId('document'),
      boardId: newBoardId,
      type: 'document',
      parentId: col2Id,
      x: 355,
      y: 570,
      width: 220,
      height: 75,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Industry statistics',
        html: '<p>19 words</p>',
      },
    })

    // Column 3: Brand
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 620,
      y: 60,
      width: 260,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Brand', color: '#f8fafc' },
    })

    // Swatches: Dazzle Rose & Picton Blue
    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: col3Id,
      x: 635,
      y: 110,
      width: 110,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#EF4444', name: 'Dazzle Rose' },
    })

    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: col3Id,
      x: 755,
      y: 110,
      width: 110,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: { hex: '#38BDF8', name: 'Picton Blue' },
    })

    // Trench coats photo
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col3Id,
      x: 635,
      y: 230,
      width: 230,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&auto=format&fit=crop&q=80',
        caption: 'Current campaign editorial photography',
      },
    })

    // Sonia comment card
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 635,
      y: 450,
      width: 230,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p><strong>Sonia</strong> <span style="color:#94a3b8;font-size:10px;">24 July 2025</span></p><p>I\'d love us to produce brighter and more energetic photography when we rebrand!</p><p style="color:#ea580c;font-size:10px;font-weight:600;margin-top:2px;">Reply</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Circular Acme logo & Old-logos.ai file card
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 645,
      y: 560,
      width: 90,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;justify-content:center;height:100%;"><span style="color:#ffffff;font-family:serif;font-weight:bold;font-size:16px;">Acme</span></div>',
        backgroundColor: '#3b82f6',
        textColor: '#ffffff',
        fontSize: 'medium',
      },
    })

    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: col3Id,
      x: 755,
      y: 565,
      width: 100,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Old-logos.ai',
        size: 858112,
        mimeType: 'application/illustrator',
      },
    })

    // Column 4: Values
    const col4Id = generateId('col')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 910,
      y: 60,
      width: 260,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Values', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col4Id,
      x: 925,
      y: 110,
      width: 230,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Treat customers like gold</h4><p style="font-size:11px;">Happy users are what drive us to come to work every day. They\'re the reason we exist.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col4Id,
      x: 925,
      y: 220,
      width: 230,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Always be better</h4><p style="font-size:11px;">We strive to improve our service which means we will never see the end goal.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col4Id,
      x: 925,
      y: 330,
      width: 230,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Work as a team</h4><p style="font-size:11px;">Working together is the heart of what we do. It shows in the final product.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col4Id,
      x: 925,
      y: 440,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&auto=format&fit=crop&q=80',
        caption: 'We come from diverse backgrounds which is our strength ❤️ 1',
      },
    })

    return elements as CanvasElement[]
  },
}

// All 9 Brand Strategy Templates Export
export const ALL_BRAND_STRATEGY_TEMPLATES: BoardTemplate[] = [
  brandStrategyDashboardTemplate,
  customerPersonaTemplate,
  brandSwotAnalysisTemplate,
  brandPersonalityTemplate,
  marketResearchTemplate,
  competitiveLandscapeTemplate,
  brandNamingTemplate,
  brandMoodboardTemplate,
  brandAuditTemplate,
]
