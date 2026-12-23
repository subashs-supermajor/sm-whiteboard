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
// 1. YouTube Channel Plan
// ---------------------------------------------------------------------------
export const youtubeChannelPlanTemplate: BoardTemplate = {
  id: 'youtube-channel-plan',
  title: 'YouTube Channel Plan',
  description: 'Channel launch roadmap: audience profiles, topics, milestones, intro video & budget table',
  category: 'Content Creation',
  headerColor: '#ef4444',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: About
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 260,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'About', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
        caption: 'The Creative Studio - Dedicated to helping creators master digital design.',
      },
    })

    elements.push({
      id: generateId('doc'),
      boardId: newBoardId,
      type: 'document',
      parentId: col1Id,
      x: 75,
      y: 310,
      width: 230,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Brand strategy',
        text: 'Target audience, visual identity, content pillars and voice guidelines.',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 410,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Video topics</h3><ol><li>Design tools & workflow tutorials</li><li>Design trends, breakdowns & reviews</li><li>Freelance, business & creative growth</li></ol>',
        backgroundColor: '#ffffff',
      },
    })

    // Column 2: Audience
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 350,
      y: 60,
      width: 260,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Audience', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 365,
      y: 110,
      width: 230,
      height: 220,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Audience groups</h3><ul><li><strong>Aspiring Creators:</strong> Beginners seeking practical step-by-step guidance.</li><li><strong>Freelancers:</strong> Solo pros looking to refine skills and client processes.</li><li><strong>Career Advancers:</strong> Intermediate creatives leveling up to senior roles.</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 365,
      y: 350,
      width: 230,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Audience research',
        color: '#6366f1',
      },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col2Id,
      x: 365,
      y: 440,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Things to do:',
        tasks: [
          { id: generateId('t'), text: 'Create YouTube channel account', done: true },
          { id: generateId('t'), text: 'Register social media handles', done: true },
          { id: generateId('t'), text: 'Design channel art & intro graphics', done: false },
          { id: generateId('t'), text: 'Record and edit channel trailer', done: false },
        ],
      },
    })

    // Column 3: Strategy & performance
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 640,
      y: 60,
      width: 260,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Strategy & performance', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 655,
      y: 110,
      width: 230,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Goals</h3><ul><li>Reach monetization threshold (1k subs, 4k watch hours)</li><li>Publish 20 core evergreen videos</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 655,
      y: 260,
      width: 230,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Engagement targets</h3><ul><li>10,000 - 20,000 views per release</li><li>Maintain 55%+ average retention</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col3Id,
      x: 655,
      y: 400,
      width: 230,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'YouTube Schedule',
        color: '#f59e0b',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 655,
      y: 490,
      width: 230,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Publishing rhythm</h3><p>Upload twice weekly on <strong>Monday</strong> and <strong>Thursday</strong> at 5:00 PM EST.</p>',
        backgroundColor: '#fef9c3',
      },
    })

    // Video preview on right
    elements.push({
      id: generateId('video'),
      boardId: newBoardId,
      type: 'video',
      parentId: null,
      x: 930,
      y: 60,
      width: 360,
      height: 230,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Channel Intro Trailer',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        caption: 'Channel-intro.mp4 (Download - 14 MB)',
      },
    })

    // Sub-board: Equipment Checklist
    const equipBoardId = generateId('board')
    elements.push({
      id: equipBoardId,
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 960,
      y: 350,
      width: 150,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Equipment Checklist',
        color: '#8b5cf6',
      },
    })

    // Table: Production budget
    const budgetTableId = generateId('note')
    elements.push({
      id: budgetTableId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1160,
      y: 320,
      width: 380,
      height: 250,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="margin-bottom:8px;">Production budget</h3><table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr style="background:#fef08a;color:#1e293b;font-weight:600;"><th style="padding:6px;text-align:left;">Stage</th><th style="padding:6px;text-align:left;">Description</th><th style="padding:6px;text-align:right;">Cost</th></tr></thead><tbody><tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:6px;font-weight:600;">Research</td><td style="padding:6px;">Audience surveys & competitor audit</td><td style="padding:6px;text-align:right;">$500</td></tr><tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:6px;font-weight:600;">Equipment</td><td style="padding:6px;">Camera rig, lighting & audio</td><td style="padding:6px;text-align:right;">$3,000</td></tr><tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:6px;font-weight:600;">Software</td><td style="padding:6px;">Editing & motion graphics tools</td><td style="padding:6px;text-align:right;">$700</td></tr><tr style="border-bottom:2px solid #cbd5e1;"><td style="padding:6px;font-weight:600;">Branding</td><td style="padding:6px;">Thumbnail templates & motion pack</td><td style="padding:6px;text-align:right;">$1,500</td></tr><tr style="font-weight:700;"><td colspan="2" style="padding:6px;text-align:right;">Total:</td><td style="padding:6px;text-align:right;">$5,700.00</td></tr></tbody></table>',
        backgroundColor: '#ffffff',
      },
    })

    // Connector from equipment board to budget table
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1110,
      y: 395,
      width: 50,
      height: 1,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: equipBoardId,
        targetId: budgetTableId,
        color: '#64748b',
        arrowEnd: true,
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 2. Video Plan
// ---------------------------------------------------------------------------
export const videoPlanTemplate: BoardTemplate = {
  id: 'video-plan',
  title: 'Video Plan',
  description: 'Single video planning board: episode theme, script, sponsor notes, checklist & media assets',
  category: 'Content Creation',
  headerColor: '#f97316',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Header label
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 930,
      y: 30,
      width: 240,
      height: 50,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="font-family:serif;font-size:18px;margin:0;">Release: 27 August</h3>',
        backgroundColor: 'transparent',
      },
    })

    // Column 1: Video theme
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 70,
      width: 260,
      height: 640,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Video theme', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 120,
      width: 230,
      height: 190,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
        caption: 'Episode Specimen - The Everyday Typeface',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 330,
      width: 230,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Description</h3><p>An exploration of how timeless neutral typography became the default visual language for modern public signage, corporate brands, and municipal design across the globe.</p>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('doc'),
      boardId: newBoardId,
      type: 'document',
      parentId: col1Id,
      x: 75,
      y: 520,
      width: 230,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Sponsorship contract',
        text: '60-second integrated mid-roll spot and affiliate tracking links.',
      },
    })

    // Column 2: Research
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 350,
      y: 70,
      width: 260,
      height: 480,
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
      y: 120,
      width: 230,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Brainstorm',
        color: '#0284c7',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 365,
      y: 195,
      width: 230,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Research',
        color: '#7c3aed',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 365,
      y: 270,
      width: 230,
      height: 250,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Core Insight</h3><p>Neutral type thrives because it prioritizes reader comprehension above expressive flair. Its clean geometry lets information communicate clearly across transportation systems and corporate communications without stylistic distraction.</p>',
        backgroundColor: '#ffffff',
      },
    })

    // Checklist below Column 2
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 350,
      y: 570,
      width: 260,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Next steps',
        tasks: [
          { id: generateId('t'), text: 'Brainstorm core angles for episode', done: true },
          { id: generateId('t'), text: 'Research historical archive sources', done: true },
          { id: generateId('t'), text: 'License background audio tracks', done: false },
          { id: generateId('t'), text: 'Export high-res video thumbnail', done: true },
        ],
      },
    })

    // Column 3: Content
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 640,
      y: 70,
      width: 260,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Content', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col3Id,
      x: 655,
      y: 120,
      width: 230,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Video Script',
        color: '#ea580c',
      },
    })

    elements.push({
      id: generateId('video'),
      boardId: newBoardId,
      type: 'video',
      parentId: col3Id,
      x: 655,
      y: 195,
      width: 230,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Episode Hook Motion',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
        caption: 'Episode_intro.mp4 (Download - 10.3 MB)',
      },
    })

    elements.push({
      id: generateId('audio'),
      boardId: newBoardId,
      type: 'audio',
      parentId: col3Id,
      x: 655,
      y: 385,
      width: 230,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Background-music.mp3',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        caption: 'Lo-Fi Ambient Beat (Download - 1.0 MB)',
      },
    })

    // Right side: YouTube Thumbnail & Cover art
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 930,
      y: 90,
      width: 440,
      height: 250,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
        caption: 'YouTube Thumbnail - The Invisible Typeface',
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 1080,
      y: 370,
      width: 280,
      height: 250,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=600&auto=format&fit=crop&q=80',
        caption: 'Abstract Editorial Graphic',
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 3. Video Brainstorm
// ---------------------------------------------------------------------------
export const videoBrainstormTemplate: BoardTemplate = {
  id: 'video-brainstorm',
  title: 'Video Brainstorm',
  description: 'Brainstorm mind map: central episode theme connected to history, usage, styles & key contributors',
  category: 'Content Creation',
  headerColor: '#3b82f6',
  iconName: 'Network',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Center Hub Card
    const centerId = generateId('note')
    elements.push({
      id: centerId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 560,
      y: 330,
      width: 280,
      height: 150,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="color:#ffffff;text-align:center;font-size:18px;margin-bottom:8px;">Everyday Type</h3><p style="color:#cbd5e1;font-size:12px;line-height:1.5;text-align:center;">The neutral clarity of Swiss typography makes it universally adaptable across transportation signage, logos and print design.</p>',
        backgroundColor: '#1e293b',
      },
    })

    // Quadrant 1: History (Top Left)
    const q1TitleId = generateId('note')
    elements.push({
      id: q1TitleId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 140,
      y: 60,
      width: 140,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<h3 style="font-size:16px;margin:0;">History</h3>', backgroundColor: 'transparent' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 110,
      width: 220,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>1957 - Today</h4><p>Crafted to be a universal typeface, optimizing clarity on everything from highway signs to corporate logos.</p>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('video'),
      boardId: newBoardId,
      type: 'video',
      parentId: null,
      x: 300,
      y: 110,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Documentary Clip',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        caption: 'Typeface Design Origins',
      },
    })

    // Quadrant 2: Typography Usage (Top Right)
    const q2TitleId = generateId('note')
    elements.push({
      id: q2TitleId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 960,
      y: 60,
      width: 180,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<h3 style="font-size:16px;margin:0;">Typography usage</h3>', backgroundColor: 'transparent' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 880,
      y: 110,
      width: 200,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?w=600&auto=format&fit=crop&q=80',
        caption: 'Urban Transit Signage',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1110,
      y: 110,
      width: 200,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<ul><li>Wayfinding & street signs</li><li>International corporate brands</li><li>Modernist editorial & books</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    // Quadrant 3: Typography Styles (Bottom Left)
    const q3TitleId = generateId('note')
    elements.push({
      id: q3TitleId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 140,
      y: 500,
      width: 160,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<h3 style="font-size:16px;margin:0;">Type styles</h3>', backgroundColor: 'transparent' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 550,
      width: 180,
      height: 220,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=80',
        caption: 'Poster Specimen',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 260,
      y: 550,
      width: 240,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Modern Revision</h4><p>Unified character widths and increased x-height optimize legibility across digital screens and print.</p><ul><li>Light & Regular weights</li><li>Condensed bold display</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    // Quadrant 4: Key Contributors (Bottom Right)
    const q4TitleId = generateId('note')
    elements.push({
      id: q4TitleId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 960,
      y: 500,
      width: 160,
      height: 40,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { text: '<h3 style="font-size:16px;margin:0;">Key designers</h3>', backgroundColor: 'transparent' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 880,
      y: 550,
      width: 180,
      height: 240,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&auto=format&fit=crop&q=80',
        caption: 'Swiss Type Foundry Archive',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1080,
      y: 550,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Design Principles</h4><ul><li>Constructed letterform symmetry</li><li>Equal spatial weight</li><li>Neo-grotesque modernist aesthetic</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    // Branching Connectors from center
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 560,
      y: 330,
      width: 200,
      height: 100,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerId,
        targetId: q1TitleId,
        color: '#94a3b8',
        arrowEnd: true,
        arrowStart: true,
      },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 840,
      y: 330,
      width: 200,
      height: 100,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerId,
        targetId: q2TitleId,
        color: '#94a3b8',
        arrowEnd: true,
        arrowStart: true,
      },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 560,
      y: 480,
      width: 200,
      height: 100,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerId,
        targetId: q3TitleId,
        color: '#94a3b8',
        arrowEnd: true,
        arrowStart: true,
      },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 840,
      y: 480,
      width: 200,
      height: 100,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerId,
        targetId: q4TitleId,
        color: '#94a3b8',
        arrowEnd: true,
        arrowStart: true,
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 4. Video Script
// ---------------------------------------------------------------------------
export const videoScriptTemplate: BoardTemplate = {
  id: 'video-script',
  title: 'Video Script',
  description: 'Sequential 5-column script storyboard: Intro, Origins, Purpose, Visual mechanics & Conclusion with audio cue cards',
  category: 'Content Creation',
  headerColor: '#059669',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // 5 Columns
    const cols = [
      { id: generateId('col'), title: 'Intro (2 mins)', x: 50 },
      { id: generateId('col'), title: 'Who created it? (5 min)', x: 320 },
      { id: generateId('col'), title: 'Why was it created? (6 mins)', x: 590 },
      { id: generateId('col'), title: 'How is it invisible? (4 mins)', x: 860 },
      { id: generateId('col'), title: 'Conclusion (3 mins)', x: 1130 },
    ]

    cols.forEach((c) => {
      elements.push({
        id: c.id,
        boardId: newBoardId,
        type: 'column',
        parentId: null,
        x: c.x,
        y: 70,
        width: 250,
        height: 720,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: { title: c.title, color: '#f8fafc' },
      })
    })

    // Col 1 Content
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: cols[0].id,
      x: 65,
      y: 120,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
        caption: 'Title Card',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[0].id,
      x: 65,
      y: 280,
      width: 220,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-style:italic;">"Great typography is a silent force that shapes how we experience the everyday world without demanding attention."</p>',
        backgroundColor: '#ccfbf1',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[0].id,
      x: 65,
      y: 415,
      width: 220,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Introduction beats</h4><ul><li>Introduce central question</li><li>Brief teaser of historical origins</li><li>Define the concept of invisible design</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('audio'),
      boardId: newBoardId,
      type: 'audio',
      parentId: cols[0].id,
      x: 65,
      y: 580,
      width: 220,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Intro Music.mp3',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        caption: 'Upbeat Cinematic Intro (3:37)',
      },
    })

    // Col 2 Content
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: cols[1].id,
      x: 335,
      y: 120,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80',
        caption: 'Type Foundry Workshop',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[1].id,
      x: 335,
      y: 280,
      width: 220,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-style:italic;">"The collaborative vision of Swiss type design was built on precision, function, and systematic clarity."</p>',
        backgroundColor: '#ccfbf1',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[1].id,
      x: 335,
      y: 395,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Lead Designer Profile</h4><p>Master Swiss craftsman renowned for perfecting stroke weights and neutral proportions.</p>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[1].id,
      x: 335,
      y: 550,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Foundry Director</h4><p>Directed development to ensure the typeface served modern industrial and architectural needs.</p>',
        backgroundColor: '#ffffff',
      },
    })

    // Col 3 Content
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: cols[2].id,
      x: 605,
      y: 120,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?w=600&auto=format&fit=crop&q=80',
        caption: 'Subway Station Signage',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[2].id,
      x: 605,
      y: 280,
      width: 220,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-style:italic;">"Created to meet a post-war boom for rational, legible design that worked seamlessly on any scale."</p>',
        backgroundColor: '#ccfbf1',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[2].id,
      x: 605,
      y: 405,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>The Core Objective</h4><p>Designed to let the message take center stage. Its neutrality made it the perfect voice for civic institutions, transport systems, and global enterprises.</p>',
        backgroundColor: '#ffffff',
      },
    })

    // Comment under Col 3
    elements.push({
      id: generateId('comment'),
      boardId: newBoardId,
      type: 'comment',
      parentId: null,
      x: 590,
      y: 810,
      width: 250,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        authorName: 'Sonia',
        authorEmail: 'sonia@example.com',
        text: 'Remember to highlight highway and airport signage in this section!',
      },
    })

    // Col 4 Content
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[3].id,
      x: 875,
      y: 120,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Design Pillars</h4><ul><li><strong>Clarity:</strong> Information without distraction</li><li><strong>Balance:</strong> Uniform stroke rhythm</li><li><strong>Utility:</strong> Universal readability</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[3].id,
      x: 875,
      y: 275,
      width: 220,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-style:italic;">"Invisible typography does its job so effortlessly that readers focus entirely on what is being communicated."</p>',
        backgroundColor: '#ccfbf1',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[3].id,
      x: 875,
      y: 420,
      width: 220,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Case Examples</h4><p>Show on-screen breakdowns of 3 iconic brand logos and municipal transit signs.</p>',
        backgroundColor: '#ffffff',
      },
    })

    // Col 5 Content
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: cols[4].id,
      x: 1145,
      y: 120,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
        caption: 'Host Wrap-up Camera',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[4].id,
      x: 1145,
      y: 275,
      width: 220,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Conclusion key beats</h4><ul><li>Why the legacy endures</li><li>Viewer community question</li><li>Subscribe and episode links</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[4].id,
      x: 1145,
      y: 410,
      width: 220,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-style:italic;">"By refusing to compete with the message, minimalist typography remains timeless across every medium."</p>',
        backgroundColor: '#ccfbf1',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: cols[4].id,
      x: 1145,
      y: 575,
      width: 220,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Outro & CTA</h4><p>Thanks to our sponsor, reminder to comment and like, teaser for next week episode.</p>',
        backgroundColor: '#ffffff',
      },
    })

    // Connectors linking columns
    for (let i = 0; i < cols.length - 1; i++) {
      elements.push({
        id: generateId('line'),
        boardId: newBoardId,
        type: 'line',
        parentId: null,
        x: cols[i].x + 250,
        y: 85,
        width: 70,
        height: 1,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          sourceId: cols[i].id,
          targetId: cols[i + 1].id,
          color: '#94a3b8',
          arrowEnd: true,
        },
      })
    }

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 5. Video Research
// ---------------------------------------------------------------------------
export const videoResearchTemplate: BoardTemplate = {
  id: 'video-research',
  title: 'Video Research',
  description: 'In-depth research repository: historical origins, design anatomy, municipal standards & critical perspectives',
  category: 'Content Creation',
  headerColor: '#8b5cf6',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: Origins & History
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 70,
      width: 260,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Origins & History', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 120,
      width: 230,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
        caption: '1957 Specimen Catalog Archive',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 295,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Foundry Development</h4><p>Commissioned in Switzerland in 1957 to compete with earlier German sans-serifs, emphasizing neutral lines and rigorous geometric legibility.</p>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 490,
      width: 230,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Naming History</h4><p>Originally titled <em>Neue Haas Grotesk</em>, then renamed in 1960 to evoke the Latin name of Switzerland for global adoption.</p>',
        backgroundColor: '#ffffff',
      },
    })

    // Column 2: Design Anatomy
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 350,
      y: 70,
      width: 260,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Design Anatomy', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 365,
      y: 120,
      width: 230,
      height: 240,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Key Features</h4><ul><li><strong>Horizontal terminals:</strong> Stroke ends terminate strictly on horizontal axes.</li><li><strong>High x-height:</strong> Improves distance reading on highways and signage.</li><li><strong>Negative space:</strong> Equal optical balance between counter-forms and strokes.</li></ul>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col2Id,
      x: 365,
      y: 375,
      width: 230,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1516962215378-7fa2e137ae93?w=600&auto=format&fit=crop&q=80',
        caption: 'Letterform Geometry Study',
      },
    })

    elements.push({
      id: generateId('doc'),
      boardId: newBoardId,
      type: 'document',
      parentId: col2Id,
      x: 365,
      y: 560,
      width: 230,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Anatomy analysis paper',
        text: 'Detailed measurements of stroke modulation and baseline metrics.',
      },
    })

    // Column 3: Transit & Public Systems
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 640,
      y: 70,
      width: 260,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Public Wayfinding', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col3Id,
      x: 655,
      y: 120,
      width: 230,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?w=600&auto=format&fit=crop&q=80',
        caption: 'NYC Transit Standards Manual',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 655,
      y: 295,
      width: 230,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>The Standards Manual</h4><p>In 1970, Unimark revolutionized urban navigation by establishing a single typographic voice for subterranean transit systems across New York City.</p>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col3Id,
      x: 655,
      y: 480,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Archival Tasks',
        tasks: [
          { id: generateId('t'), text: 'Scan original 1970 manual pages', done: true },
          { id: generateId('t'), text: 'Collect high-res brand logo vectors', done: true },
          { id: generateId('t'), text: 'Film B-roll of local transit hubs', done: false },
        ],
      },
    })

    // Column 4: Critical Debates
    const col4Id = generateId('col')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 930,
      y: 70,
      width: 260,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Critical Debates', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col4Id,
      x: 945,
      y: 120,
      width: 230,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>The Modernist Defense</h4><blockquote style="border-left:3px solid #8b5cf6;padding-left:8px;font-style:italic;">"A designer only needs a handful of timeless typefaces to express clear, enduring communication."</blockquote>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col4Id,
      x: 945,
      y: 295,
      width: 230,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>The Counter-Perspective</h4><blockquote style="border-left:3px solid #ef4444;padding-left:8px;font-style:italic;">"Too much neutrality risks sterility. When everyone uses the same typeface, individual voice is erased."</blockquote>',
        backgroundColor: '#ffffff',
      },
    })

    elements.push({
      id: generateId('video'),
      boardId: newBoardId,
      type: 'video',
      parentId: col4Id,
      x: 945,
      y: 470,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Feature Documentary Clip',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
        caption: 'Design Documentary Archive',
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 6. Posting Schedule
// ---------------------------------------------------------------------------
export const postingScheduleTemplate: BoardTemplate = {
  id: 'posting-schedule',
  title: 'Posting Schedule',
  description: 'Multi-column Kanban publishing pipeline: Upcoming ideas, In progress, Ready to edit, Posted & distribution checklist',
  category: 'Content Creation',
  headerColor: '#6366f1',
  iconName: 'Calendar',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // 4 Columns
    const colUpcomingId = generateId('col')
    const colInProgressId = generateId('col')
    const colReadyId = generateId('col')
    const colPostedId = generateId('col')

    // Column 1: Upcoming
    elements.push({
      id: colUpcomingId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 70,
      width: 250,
      height: 560,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Upcoming', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: colUpcomingId,
      x: 75,
      y: 120,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Potential video topics',
        tasks: [
          { id: generateId('t'), text: 'Print designers studio tour', done: false },
          { id: generateId('t'), text: 'Brand redesigns that worked', done: false },
          { id: generateId('t'), text: 'The history of Swiss posters', done: false },
          { id: generateId('t'), text: '10 iconic wordmarks in 10 mins', done: false },
        ],
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: colUpcomingId,
      x: 75,
      y: 315,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Video 07: Logo Design Challenge',
        color: '#06b6d4',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: colUpcomingId,
      x: 75,
      y: 390,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Video 08: A Year in Typefaces',
        color: '#06b6d4',
      },
    })

    // Audio below Column 1
    elements.push({
      id: generateId('audio'),
      boardId: newBoardId,
      type: 'audio',
      parentId: null,
      x: 60,
      y: 650,
      width: 250,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'The Design Hub jingle.mp3',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        caption: 'Podcast Intro Theme (Download - 2.9 MB)',
      },
    })

    // Column 2: In progress
    elements.push({
      id: colInProgressId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 340,
      y: 70,
      width: 250,
      height: 660,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'In progress', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: colInProgressId,
      x: 355,
      y: 120,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&auto=format&fit=crop&q=80',
        caption: 'Organizing your creative desk',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: colInProgressId,
      x: 355,
      y: 295,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Video 04: The Best Rebrands',
        color: '#f97316',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: colInProgressId,
      x: 355,
      y: 370,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Video 05: Workspace Setup Guide',
        color: '#f97316',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: colInProgressId,
      x: 355,
      y: 445,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Video 06: Beating Creative Block',
        color: '#f97316',
      },
    })

    // Column 3: Ready to edit
    elements.push({
      id: colReadyId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 620,
      y: 70,
      width: 250,
      height: 560,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Ready to edit', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: colReadyId,
      x: 635,
      y: 120,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&auto=format&fit=crop&q=80',
        caption: 'Thumbnail for Video 03',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: colReadyId,
      x: 635,
      y: 295,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Video 03: The Invisible Typeface',
        color: '#8b5cf6',
      },
    })

    // Column 4: Posted
    elements.push({
      id: colPostedId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 900,
      y: 70,
      width: 250,
      height: 360,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Posted', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: colPostedId,
      x: 915,
      y: 120,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Video 02: Design Portfolio Tips',
        color: '#64748b',
      },
    })

    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: colPostedId,
      x: 915,
      y: 195,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Video 01: Welcome to the Studio',
        color: '#64748b',
      },
    })

    // Distribution checklist on right
    const liveChecklistId = generateId('todo')
    elements.push({
      id: liveChecklistId,
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 1180,
      y: 150,
      width: 260,
      height: 240,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'When a new video goes live:',
        tasks: [
          { id: generateId('t'), text: 'Post short teaser on Instagram Reels', done: false },
          { id: generateId('t'), text: 'Publish 60s highlight on TikTok', done: false },
          { id: generateId('t'), text: 'Share video link & thread on X / Twitter', done: false },
          { id: generateId('t'), text: 'Upload subtitle transcript for SEO', done: false },
          { id: generateId('t'), text: 'Add to official YouTube playlist', done: false },
        ],
      },
    })

    // Connectors linking kanban stages
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 310,
      y: 85,
      width: 30,
      height: 1,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: colUpcomingId,
        targetId: colInProgressId,
        color: '#94a3b8',
        arrowEnd: true,
      },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 590,
      y: 85,
      width: 30,
      height: 1,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: colInProgressId,
        targetId: colReadyId,
        color: '#94a3b8',
        arrowEnd: true,
      },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 870,
      y: 85,
      width: 30,
      height: 1,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: colReadyId,
        targetId: colPostedId,
        color: '#94a3b8',
        arrowEnd: true,
      },
    })

    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1150,
      y: 200,
      width: 30,
      height: 1,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: colPostedId,
        targetId: liveChecklistId,
        color: '#94a3b8',
        arrowEnd: true,
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 7. Equipment Checklist
// ---------------------------------------------------------------------------
export const equipmentChecklistTemplate: BoardTemplate = {
  id: 'video-equipment',
  title: 'Equipment Checklist',
  description: 'Creator studio equipment roster: cameras, prime lenses, audio gear, desk mount rig & room styling',
  category: 'Content Creation',
  headerColor: '#64748b',
  iconName: 'CheckSquare',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: Camera & lenses
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 70,
      width: 250,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Camera & lenses', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 120,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&auto=format&fit=crop&q=80',
        caption: 'Primary Mirrorless Camera Rig',
      },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col1Id,
      x: 75,
      y: 295,
      width: 220,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Cameras',
        tasks: [
          { id: generateId('t'), text: 'Full-Frame Mirrorless 4K', done: true },
          { id: generateId('t'), text: 'Smartphone B-Cam 4K60', done: true },
        ],
      },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col1Id,
      x: 75,
      y: 460,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Lenses',
        tasks: [
          { id: generateId('t'), text: '28mm f/1.8 Prime Lens', done: true },
          { id: generateId('t'), text: '24-70mm f/2.8 Cine Zoom', done: true },
          { id: generateId('t'), text: '16mm Ultra-wide Lens', done: false },
        ],
      },
    })

    // Column 2: Lighting & audio
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 340,
      y: 70,
      width: 250,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Lighting & audio', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col2Id,
      x: 355,
      y: 120,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Lighting & Diffusers',
        tasks: [
          { id: generateId('t'), text: '2 x Key LED Panel Softboxes', done: true },
          { id: generateId('t'), text: 'Collapsible bounce reflectors', done: true },
          { id: generateId('t'), text: 'RGB background accent lights', done: false },
        ],
      },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col2Id,
      x: 355,
      y: 295,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Microphones',
        tasks: [
          { id: generateId('t'), text: 'Short shotgun condenser mic', done: true },
          { id: generateId('t'), text: 'Wireless lavalier transmitter kit', done: true },
          { id: generateId('t'), text: 'Desk boom arm with shockmount', done: true },
        ],
      },
    })

    elements.push({
      id: generateId('video'),
      boardId: newBoardId,
      type: 'video',
      parentId: col2Id,
      x: 355,
      y: 470,
      width: 220,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Studio Lighting Setup',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        caption: 'Lighting Walkthrough Video',
      },
    })

    // Column 3: Misc & Accessories
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 620,
      y: 70,
      width: 250,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Misc & Accessories', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col3Id,
      x: 635,
      y: 120,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Mounts & Supports',
        tasks: [
          { id: generateId('t'), text: 'Heavy duty fluid head tripod', done: true },
          { id: generateId('t'), text: 'Overhead desk clamp rig', done: true },
        ],
      },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col3Id,
      x: 635,
      y: 275,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Power & Storage',
        tasks: [
          { id: generateId('t'), text: '4 x Rechargeable camera batteries', done: true },
          { id: generateId('t'), text: '3 x 128GB V90 SDXC cards', done: true },
          { id: generateId('t'), text: 'Lens cleaning cloth & air blower', done: true },
          { id: generateId('t'), text: 'Cable management sleeves', done: false },
        ],
      },
    })

    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col3Id,
      x: 635,
      y: 470,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&auto=format&fit=crop&q=80',
        caption: 'Studio Backdrop & Props',
      },
    })

    // Right Side: Studio Room Photo & Overhead Rig
    const studioPhotoId = generateId('image')
    elements.push({
      id: studioPhotoId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 900,
      y: 70,
      width: 260,
      height: 480,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800&auto=format&fit=crop&q=80',
        caption: 'Studio Desk Room Setup',
      },
    })

    const rigCardId = generateId('image')
    elements.push({
      id: rigCardId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 1190,
      y: 240,
      width: 260,
      height: 310,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600&auto=format&fit=crop&q=80',
        caption: 'Overhead Desk Mount Rig with Ballhead',
      },
    })

    // Red pointing line from desk photo to overhead rig
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1160,
      y: 350,
      width: 30,
      height: 1,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: studioPhotoId,
        targetId: rigCardId,
        color: '#ef4444',
        arrowEnd: true,
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// Content Creation Category Export
// ---------------------------------------------------------------------------
export const ALL_CONTENT_CREATION_TEMPLATES: BoardTemplate[] = [
  youtubeChannelPlanTemplate,
  videoPlanTemplate,
  videoBrainstormTemplate,
  videoScriptTemplate,
  videoResearchTemplate,
  postingScheduleTemplate,
  equipmentChecklistTemplate,
]
