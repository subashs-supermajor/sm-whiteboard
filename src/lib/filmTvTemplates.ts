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
// 1. Pre-production Plan
// ---------------------------------------------------------------------------
export const filmPreProductionPlanTemplate: BoardTemplate = {
  id: 'film-pre-production-plan',
  title: 'Pre-production Plan',
  description: 'Desert Houses documentary pre-production: inspiration, soundtrack, script, call sheet, gear list and 4-day location shoot schedule',
  category: 'Film / TV',
  headerColor: '#6366f1',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // -------------------------------------------------------------------------
    // Column 1: About the film (3 cards)
    // -------------------------------------------------------------------------
    const colAboutId = generateId('col-about')
    elements.push({
      id: colAboutId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'About the film',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Poster Hero Image Card
    elements.push({
      id: generateId('img-poster'),
      boardId: newBoardId,
      type: 'image',
      parentId: colAboutId,
      order: 0,
      x: 75,
      y: 120,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&auto=format&fit=crop&q=80',
        caption: 'Desert Houses — MID-CENTURY ARCHITECTURE, PALM SPRINGS',
      },
    } as CanvasElement)

    // Note: Synopsis
    elements.push({
      id: generateId('note-synopsis'),
      boardId: newBoardId,
      type: 'note',
      parentId: colAboutId,
      order: 1,
      x: 75,
      y: 310,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-weight:700;font-size:14px;color:#0f172a;">Desert Houses</h4><p style="margin:0;font-size:12px;line-height:1.5;color:#475569;">Desert Houses is a documentary that explores the history and innovation that goes into preserving mid century architecture in Palm Springs.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Contact card: Director Melinda Harrow
    elements.push({
      id: generateId('note-director'),
      boardId: newBoardId,
      type: 'note',
      parentId: colAboutId,
      order: 2,
      x: 75,
      y: 460,
      width: 220,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 4px;font-weight:700;font-size:13px;color:#0f172a;">Melinda Harrow</h4><p style="margin:0;font-size:12px;color:#334155;line-height:1.5;">Director: +33 (0)7 39 71 10 27<br/><a href="mailto:mel@kaminsky.com" style="color:#ef4444;text-decoration:none;">mel@Kaminsky.com</a></p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 2: Inspiration (2 boards, 1 file)
    // -------------------------------------------------------------------------
    const colInspId = generateId('col-insp')
    elements.push({
      id: colInspId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 330,
      y: 60,
      width: 250,
      height: 380,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Inspiration',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Ideas Board
    elements.push({
      id: generateId('board-ideas'),
      boardId: newBoardId,
      type: 'board',
      parentId: colInspId,
      order: 0,
      x: 345,
      y: 120,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Ideas',
        childBoardId: generateId('b-ideas'),
        headerColor: '#528a99',
        icon: 'lightbulb',
        cardCount: 0,
      },
    } as CanvasElement)

    // Moodboard Board
    elements.push({
      id: generateId('board-moodboard'),
      boardId: newBoardId,
      type: 'board',
      parentId: colInspId,
      order: 1,
      x: 345,
      y: 195,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Moodboard',
        childBoardId: generateId('b-moodboard'),
        headerColor: '#e6be8a',
        icon: 'palette',
        cardCount: 0,
      },
    } as CanvasElement)

    // Audio Player card: Soundtrack.mp3
    elements.push({
      id: generateId('audio-soundtrack'),
      boardId: newBoardId,
      type: 'note',
      parentId: colInspId,
      order: 2,
      x: 345,
      y: 270,
      width: 220,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<div style="display:flex;align-items:center;gap:10px;padding:6px 0;">
          <div style="width:32px;height:32px;border-radius:50%;background:#334155;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:12px;">▶</div>
          <div style="flex:1;">
            <div style="height:4px;background:#e2e8f0;border-radius:2px;overflow:hidden;">
              <div style="width:35%;height:100%;background:#3b82f6;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:10px;color:#94a3b8;margin-top:4px;">
              <span>0:00</span><span>3:51</span>
            </div>
          </div>
        </div>
        <div style="border-top:1px solid #f1f5f9;margin-top:6px;padding-top:6px;display:flex;align-items:center;gap:6px;">
          <span style="font-size:16px;">🎵</span>
          <div>
            <div style="font-size:12px;font-weight:600;color:#0f172a;">Soundtrack.mp3</div>
            <div style="font-size:10px;color:#64748b;"><a style="color:#2563eb;cursor:pointer;">Download</a> &bull; 5.6 MB</div>
          </div>
        </div>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Next steps to-do card below column 2
    elements.push({
      id: generateId('todo-nextsteps'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 330,
      y: 460,
      width: 250,
      height: 230,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Next steps',
        tasks: [
          { id: 'ns1', text: 'Organise makeup and hair crew <span style="display:inline-block;padding:1px 6px;border-radius:4px;background:#dcfce7;color:#15803d;font-size:11px;font-weight:600;margin-left:4px;">Due 23 May 2028</span> <span style="color:#3b82f6;font-size:11px;">@Broc</span>', done: false },
          { id: 'ns2', text: 'Find editor and color grader', done: true },
          { id: 'ns3', text: 'Ring Sarah about cast/crew insurance', done: false },
          { id: 'ns4', text: 'Send Jessica the updated script with additional scenes', done: false },
          { id: 'ns5', text: 'Talk to catering about arrival times', done: false },
        ],
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 3: Story (1 board, 2 files)
    // -------------------------------------------------------------------------
    const colStoryId = generateId('col-story')
    elements.push({
      id: colStoryId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 600,
      y: 60,
      width: 250,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Story',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Storyboard Board
    elements.push({
      id: generateId('board-storyboard'),
      boardId: newBoardId,
      type: 'board',
      parentId: colStoryId,
      order: 0,
      x: 615,
      y: 120,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Storyboard',
        childBoardId: generateId('b-storyboard'),
        headerColor: '#5a899e',
        icon: 'layout',
        cardCount: 0,
      },
    } as CanvasElement)

    // Script.pdf File Card
    elements.push({
      id: generateId('doc-script-pdf'),
      boardId: newBoardId,
      type: 'file',
      parentId: colStoryId,
      order: 1,
      x: 615,
      y: 195,
      width: 220,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Script.pdf',
        mimeType: 'application/pdf',
        size: 21504,
      },
    } as CanvasElement)

    // Video preview card: Travel-scene.mp4
    elements.push({
      id: generateId('img-video-scene'),
      boardId: newBoardId,
      type: 'image',
      parentId: colStoryId,
      order: 2,
      x: 615,
      y: 285,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
        caption: 'Travel-scene.mp4 • Download 8.4 MB',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 4: Filming (2 boards, 2 cards)
    // -------------------------------------------------------------------------
    const filmingColId = generateId('col-filming')
    elements.push({
      id: filmingColId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 870,
      y: 60,
      width: 250,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Filming',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Blue Header Note: Saturday January 14th
    elements.push({
      id: generateId('note-schedule-header'),
      boardId: newBoardId,
      type: 'note',
      parentId: filmingColId,
      order: 0,
      x: 885,
      y: 120,
      width: 220,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 8px;font-weight:700;font-size:13px;color:#0f172a;">Saturday January 14th (7:00am)</h4><ul style="margin:0 0 10px;padding-left:16px;font-size:12px;color:#334155;line-height:1.5;"><li>Lunch break at 12:00pm</li><li>Shoot day will end at 4:00 pm</li></ul><div style="background:#f1f5f9;padding:6px 8px;border-radius:4px;font-size:11px;color:#e11d48;font-weight:600;">⏰ Arrive at 6:50am. Don\'t be late</div>',
        backgroundColor: '#bae6fd',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Call sheet Board
    elements.push({
      id: generateId('board-callsheet'),
      boardId: newBoardId,
      type: 'board',
      parentId: filmingColId,
      order: 1,
      x: 885,
      y: 280,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Call sheet',
        childBoardId: generateId('b-callsheet'),
        headerColor: '#dfa878',
        icon: 'info',
        cardCount: 0,
      },
    } as CanvasElement)

    // Shot list Board
    elements.push({
      id: generateId('board-shotlist'),
      boardId: newBoardId,
      type: 'board',
      parentId: filmingColId,
      order: 2,
      x: 885,
      y: 355,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Shot list',
        childBoardId: generateId('b-shotlist'),
        headerColor: '#b87d32',
        icon: 'list',
        cardCount: 0,
      },
    } as CanvasElement)

    // Checklist: Additional gear
    elements.push({
      id: generateId('todo-gear'),
      boardId: newBoardId,
      type: 'todo',
      parentId: filmingColId,
      order: 3,
      x: 885,
      y: 430,
      width: 220,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Additional gear',
        tasks: [
          { id: 'g1', text: 'Panasonic GH5 (4K)', done: false },
          { id: 'g2', text: 'Tripod, shoulder rig and dolly', done: false },
        ],
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Location shoot plan Table (Bottom Right)
    // -------------------------------------------------------------------------
    const locationTableId = generateId('table-location')
    elements.push({
      id: locationTableId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 600,
      y: 630,
      width: 520,
      height: 220,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<h4 style="margin:0 0 10px;font-size:14px;font-weight:700;color:#0f172a;text-align:center;">Location shoot plan</h4>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="background:#e2e8f0;color:#334155;text-align:left;">
              <th style="padding:6px 10px;border:1px solid #cbd5e1;">Day</th>
              <th style="padding:6px 10px;border:1px solid #cbd5e1;">Location</th>
              <th style="padding:6px 10px;border:1px solid #cbd5e1;">Address</th>
              <th style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;">Start</th>
              <th style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;">Finish</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;">1</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;font-weight:600;">Wexler &amp; Harrison Residence</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#64748b;">1272 E. Verbena Dr.</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;font-weight:600;">6:00am</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;font-weight:600;">8:00pm</td>
            </tr>
            <tr style="background:#f8fafc;">
              <td style="padding:6px 10px;border:1px solid #cbd5e1;">2</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;font-weight:600;">Kaufmann House</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#64748b;">470 West Vista Chino</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;font-weight:600;">4:00am</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;font-weight:600;">4:00pm</td>
            </tr>
            <tr>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;">3</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;font-weight:600;">Abernathy House</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#64748b;">406 Quitman St</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;font-weight:600;">8:00am</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;font-weight:600;">7:30pm</td>
            </tr>
            <tr style="background:#f8fafc;">
              <td style="padding:6px 10px;border:1px solid #cbd5e1;">4</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;font-weight:600;">Bob Hope's House</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#64748b;">2466 Southridge Dr</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;font-weight:600;">5:00am</td>
              <td style="padding:6px 10px;border:1px solid #cbd5e1;color:#16a34a;font-weight:600;">4:00pm</td>
            </tr>
          </tbody>
        </table>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector pointing from Filming to Location Shoot Plan Table
    elements.push({
      id: generateId('line-filming-table'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 860,
      y: 560,
      width: 10,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: filmingColId,
        targetId: locationTableId,
        sourceAnchor: 'bottom',
        targetAnchor: 'top',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 2. Film Brainstorm
// ---------------------------------------------------------------------------
export const filmBrainstormTemplate: BoardTemplate = {
  id: 'film-brainstorm',
  title: 'Film Brainstorm',
  description: 'Documentary exploration map: History (1924-2021), Characters/Cast, Architectural Styles & Palm Springs Locations',
  category: 'Film / TV',
  headerColor: '#6366f1',
  iconName: 'Network',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Center Concept Node
    const centerNodeId = generateId('center-desert')
    elements.push({
      id: centerNodeId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 500,
      y: 330,
      width: 250,
      height: 180,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3 style="margin:0 0 8px;font-size:16px;font-weight:700;color:#0f172a;text-align:center;">Desert Houses</h3><p style="margin:0;font-size:12px;line-height:1.5;color:#475569;text-align:center;">Desert Houses is a documentary that explores the history and innovation that goes into mid century architecture in Palm Springs. Sonya Myers talks to local architects, preservationists, and home owners.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Top Left: History
    // -------------------------------------------------------------------------
    const historyHeaderId = generateId('header-history')
    elements.push({
      id: historyHeaderId,
      boardId: newBoardId,
      type: 'heading',
      parentId: null,
      x: 200,
      y: 40,
      width: 140,
      height: 36,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: 'History',
        size: 'medium',
        align: 'center',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-1924'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 40,
      y: 80,
      width: 180,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:13px;font-weight:700;color:#0f172a;">1924 - 2021</h4><p style="margin:0;font-size:11px;line-height:1.5;color:#475569;">During the mid-century, a new group of architects made their unique mark on the community of Palm Springs. It started in 1924 when Lloyd Wright designed the Oasis Hotel.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('img-chair'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 240,
      y: 80,
      width: 160,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1580481077195-c3a821a58875?w=400&auto=format&fit=crop&q=80',
        caption: 'Mid-century modernist chair design',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('link-wiki'),
      boardId: newBoardId,
      type: 'link',
      parentId: null,
      x: 240,
      y: 230,
      width: 160,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://en.wikipedia.org/wiki/Mid-century_modern',
        title: 'Mid-century modern - Wikipedia',
        description: 'Design movement in interior, product, and graphic design.',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('img-palms-street'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 40,
      y: 230,
      width: 180,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=400&auto=format&fit=crop&q=80',
        caption: 'Palm Springs desert street',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-europe'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 180,
      y: 310,
      width: 140,
      height: 40,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;text-align:center;">Style originated in Europe</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector: Center -> History
    elements.push({
      id: generateId('line-center-history'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 350,
      y: 200,
      width: 150,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerNodeId,
        targetId: historyHeaderId,
        sourceAnchor: 'left',
        targetAnchor: 'bottom',
        style: { stroke: '#cbd5e1', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Top Right: Characters / Cast
    // -------------------------------------------------------------------------
    const charactersHeaderId = generateId('header-characters')
    elements.push({
      id: charactersHeaderId,
      boardId: newBoardId,
      type: 'heading',
      parentId: null,
      x: 880,
      y: 40,
      width: 170,
      height: 36,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: 'Characters / Cast',
        size: 'medium',
        align: 'center',
      },
    } as CanvasElement)

    // Video preview: Steel Modern
    elements.push({
      id: generateId('img-steel-modern'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 800,
      y: 80,
      width: 220,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&auto=format&fit=crop&q=80',
        caption: 'Steel Modern - A History of Steel Houses in Palm Springs',
      },
    } as CanvasElement)

    // Portrait: Albert Frey
    elements.push({
      id: generateId('img-albert-frey'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 1040,
      y: 80,
      width: 130,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        caption: 'Albert Frey / Albert Moderna',
      },
    } as CanvasElement)

    // Pills: Owners, Historians, Architects
    elements.push({
      id: generateId('note-pill-owners'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1180,
      y: 90,
      width: 80,
      height: 35,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;text-align:center;">Owners</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-pill-historians'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1180,
      y: 135,
      width: 80,
      height: 35,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;text-align:center;">Historians</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-pill-architects'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1180,
      y: 180,
      width: 80,
      height: 35,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;text-align:center;">Architects</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector: Center -> Characters / Cast
    elements.push({
      id: generateId('line-center-characters'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 750,
      y: 200,
      width: 130,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerNodeId,
        targetId: charactersHeaderId,
        sourceAnchor: 'right',
        targetAnchor: 'bottom',
        style: { stroke: '#cbd5e1', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Bottom Left: Styles
    // -------------------------------------------------------------------------
    const stylesHeaderId = generateId('header-styles')
    elements.push({
      id: stylesHeaderId,
      boardId: newBoardId,
      type: 'heading',
      parentId: null,
      x: 200,
      y: 500,
      width: 140,
      height: 36,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: 'Styles',
        size: 'medium',
        align: 'center',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('img-commercial'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 550,
      width: 170,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186156f?w=400&auto=format&fit=crop&q=80',
        caption: 'Commercial architecture',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('img-residential'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 250,
      y: 550,
      width: 160,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=400&auto=format&fit=crop&q=80',
        caption: 'Residential architecture',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-timeline-changing'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 250,
      y: 675,
      width: 170,
      height: 40,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;">Timeline of properties changing</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-restoration'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 250,
      y: 725,
      width: 140,
      height: 40,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;">Restoration process</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector: Center -> Styles
    elements.push({
      id: generateId('line-center-styles'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 340,
      y: 430,
      width: 160,
      height: 80,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerNodeId,
        targetId: stylesHeaderId,
        sourceAnchor: 'left',
        targetAnchor: 'top',
        style: { stroke: '#cbd5e1', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Bottom Right: Locations / Landscape
    // -------------------------------------------------------------------------
    const locationsHeaderId = generateId('header-locations')
    elements.push({
      id: locationsHeaderId,
      boardId: newBoardId,
      type: 'heading',
      parentId: null,
      x: 880,
      y: 500,
      width: 200,
      height: 36,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: 'Locations / Landscape',
        size: 'medium',
        align: 'center',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('img-intersection'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 770,
      y: 550,
      width: 160,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1524813686514-a57563d77d66?w=400&auto=format&fit=crop&q=80',
        caption: 'Locations overview',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('img-in-home'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 950,
      y: 550,
      width: 170,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=400&auto=format&fit=crop&q=80',
        caption: 'In home tours',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-streetscape'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1140,
      y: 560,
      width: 140,
      height: 40,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;">Talk about streetscape</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-weather'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1140,
      y: 620,
      width: 150,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;line-height:1.4;">How weather/landscape changes the architecture</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector: Center -> Locations / Landscape
    elements.push({
      id: generateId('line-center-locations'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 750,
      y: 430,
      width: 140,
      height: 80,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: centerNodeId,
        targetId: locationsHeaderId,
        sourceAnchor: 'right',
        targetAnchor: 'top',
        style: { stroke: '#cbd5e1', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 3. Film Moodboard
// ---------------------------------------------------------------------------
export const filmMoodboardTemplate: BoardTemplate = {
  id: 'film-moodboard',
  title: 'Film Moodboard',
  description: 'Cinematic visual tone board: desert architecture, vivid mid-century color accents, vintage motels & arid landscapes',
  category: 'Film / TV',
  headerColor: '#6366f1',
  iconName: 'Palette',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // Top Left: Terracotta modernist walls & palm
    elements.push({
      id: generateId('img-terracotta'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186156f?w=600&auto=format&fit=crop&q=80',
        caption: 'Terracotta modernist forms & desert palm',
      },
    } as CanvasElement)

    // Orange badge: Commencement/Outcomes
    elements.push({
      id: generateId('badge-outcomes-1'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 80,
      y: 200,
      width: 140,
      height: 28,
      zIndex: 4,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="font-size:10px;font-weight:700;color:#fff;text-align:center;line-height:22px;">Commencement/Outcomes</div>',
        backgroundColor: '#ea580c',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Video preview: Poolside Palm Springs.mp4
    elements.push({
      id: generateId('img-poolside-video'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 330,
      y: 30,
      width: 240,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&auto=format&fit=crop&q=80',
        caption: 'Poolside Palm Springs.mp4 • Download 137 MB',
      },
    } as CanvasElement)

    // White curved pavilion reflection in pool
    elements.push({
      id: generateId('img-pavilion'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 590,
      y: 40,
      width: 260,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
        caption: 'Minimalist curved pavilion pool reflection',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-textures'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 710,
      y: 90,
      width: 170,
      height: 40,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;">Textural closeups of building materials</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Color Swatch: Black Pearl
    elements.push({
      id: generateId('swatch-black-pearl'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 870,
      y: 190,
      width: 110,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#050E19',
        name: 'Black Pearl',
      },
    } as CanvasElement)

    // Palm tree & desert sky
    elements.push({
      id: generateId('img-palm-sky'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 30,
      y: 280,
      width: 290,
      height: 250,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
        caption: 'Single palm against azure sky',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('badge-climate'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 45,
      y: 492,
      width: 80,
      height: 26,
      zIndex: 4,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="font-size:10px;font-weight:700;color:#fff;text-align:center;line-height:20px;">Climate</div>',
        backgroundColor: '#ea580c',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-dryness'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 10,
      y: 350,
      width: 170,
      height: 40,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;color:#334155;">Capture the dryness of the desert</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Curved Aqua Bank Building
    elements.push({
      id: generateId('img-bank-building'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 340,
      y: 340,
      width: 240,
      height: 380,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb186156f?w=600&auto=format&fit=crop&q=80',
        caption: 'Yellow sepia tones to reflect the hot climate',
      },
    } as CanvasElement)

    // Mid-century white house with turquoise door
    elements.push({
      id: generateId('img-turquoise-door'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 600,
      y: 380,
      width: 380,
      height: 230,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80',
        caption: 'Minimal and uninterrupted footage',
      },
    } as CanvasElement)

    // Color Swatches: Fountain Blue, Curious Blue
    elements.push({
      id: generateId('swatch-fountain-blue'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 1000,
      y: 380,
      width: 120,
      height: 115,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#5EC5BE',
        name: 'Fountain Blue',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('swatch-curious-blue'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 1000,
      y: 510,
      width: 120,
      height: 115,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#2587C8',
        name: 'Curious Blue',
      },
    } as CanvasElement)

    // Vintage Aloha Hotel neon sign
    elements.push({
      id: generateId('img-aloha-hotel'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 70,
      y: 570,
      width: 250,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&auto=format&fit=crop&q=80',
        caption: 'Aloha Hotel vintage motel signage',
      },
    } as CanvasElement)

    // Color Swatch: Red Damask
    elements.push({
      id: generateId('swatch-red-damask'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 600,
      y: 630,
      width: 110,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#E16647',
        name: 'Red Damask',
      },
    } as CanvasElement)

    // Palm fronds in clear sky
    elements.push({
      id: generateId('img-fronds'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 720,
      y: 630,
      width: 260,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
        caption: 'Palm silhouette in hot desert air',
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 4. Film Storyboard
// ---------------------------------------------------------------------------
export const filmStoryboardTemplate: BoardTemplate = {
  id: 'film-storyboard',
  title: 'Film Storyboard',
  description: '8-sequence visual camera storyboard: track shots, POV entrances, aerial drone overviews & interior walkthroughs',
  category: 'Film / TV',
  headerColor: '#6366f1',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    const shotConfigs = [
      {
        num: '1',
        title: '1. Driveway',
        img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&auto=format&fit=crop&q=80',
        desc: '<strong>Track</strong><br/>Camera tracks low along driveway to entrance of the property. Captures front native desert garden and palm trees.',
        tags: [{ name: 'Music', color: '#4f7cac' }],
        x: 40,
      },
      {
        num: '2',
        title: '2. Front entrance',
        img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
        desc: '<strong>POV shot</strong><br/>Camera stops at front entrance and pans around capturing the owners midcentury restored car and front streetscape.',
        tags: [{ name: 'Video/audio', color: '#d97757' }, { name: 'Narrator', color: '#5ec5be' }],
        x: 270,
      },
      {
        num: '3',
        title: '3. Back patio',
        img: 'https://images.unsplash.com/photo-1541888946425-d0fbb186156f?w=600&auto=format&fit=crop&q=80',
        desc: '<strong>Stationary Close-up</strong><br/>Fade to interview the owner about the pool and entertainment area with the San Jacinto mountains in the background.',
        tags: [{ name: 'Video/audio', color: '#d97757' }, { name: 'A-roll', color: '#94a3b8' }],
        x: 500,
      },
      {
        num: '4',
        title: '4. Pool',
        img: 'https://images.unsplash.com/photo-1524813686514-a57563d77d66?w=600&auto=format&fit=crop&q=80',
        desc: '<strong>Aerial shot</strong><br/>Camera flies over exposing the entire back half of the home, pool, garden and entertainment area. Home owners dialogue continues over this footage.',
        tags: [{ name: 'Interview', color: '#6b9ac4' }, { name: 'A-roll', color: '#94a3b8' }, { name: 'Narrator', color: '#5ec5be' }],
        x: 730,
      },
      {
        num: '5',
        title: '5. Native garden',
        img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
        desc: '<strong>Stationary</strong><br/>Interview with owner about the garden and landscaping renovation/restoration that occurred in 2016.',
        tags: [{ name: 'Music', color: '#4f7cac' }],
        x: 960,
      },
      {
        num: '6',
        title: '6. Rear entrance',
        img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&auto=format&fit=crop&q=80',
        desc: '<strong>POV shot</strong><br/>Camera enters through the main rear doors of the home during sunset. Revealing the entertainment room.',
        tags: [{ name: 'Interview', color: '#6b9ac4' }, { name: 'A-roll', color: '#94a3b8' }],
        x: 1190,
      },
      {
        num: '7',
        title: '7. Interior rooms',
        img: 'https://images.unsplash.com/photo-1580481077195-c3a821a58875?w=600&auto=format&fit=crop&q=80',
        desc: '<strong>Track</strong><br/>Camera pans through each room of the home slowly left to right. Home owners dialogue continues over this footage.',
        tags: [{ name: 'Video/audio', color: '#d97757' }, { name: 'Narrator', color: '#5ec5be' }],
        x: 1420,
      },
      {
        num: '8',
        title: '8. Backyard',
        img: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
        desc: '<strong>POV shot</strong><br/>Camera moves out through the side door, and down driveway to simulate leaving the property.',
        tags: [{ name: 'Music', color: '#4f7cac' }],
        x: 1650,
      },
    ]

    const shotCardIds: string[] = []

    shotConfigs.forEach((shot) => {
      const colId = generateId(`col-shot-${shot.num}`)
      shotCardIds.push(colId)

      // Column Wrapper
      elements.push({
        id: colId,
        boardId: newBoardId,
        type: 'column',
        parentId: null,
        x: shot.x,
        y: 60,
        width: 215,
        height: 480,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          title: shot.title,
          color: '#ffffff',
        },
      } as CanvasElement)

      // Shot Still Image (inside column)
      elements.push({
        id: generateId(`img-shot-${shot.num}`),
        boardId: newBoardId,
        type: 'image',
        parentId: colId,
        order: 0,
        x: shot.x + 12,
        y: 120,
        width: 190,
        height: 140,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          imageUrl: shot.img,
          caption: shot.title,
        },
      } as CanvasElement)

      // Shot Description & Tags Note (inside column)
      const tagsHtml = shot.tags
        .map(
          (t) =>
            `<span style="display:inline-block;padding:2px 8px;border-radius:3px;background:${t.color};color:#ffffff;font-size:10px;font-weight:600;margin-right:4px;">${t.name}</span>`
        )
        .join('')

      elements.push({
        id: generateId(`note-shot-${shot.num}`),
        boardId: newBoardId,
        type: 'note',
        parentId: colId,
        order: 1,
        x: shot.x + 12,
        y: 275,
        width: 190,
        height: 190,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<p style="margin:0 0 12px;font-size:11px;line-height:1.5;color:#334155;">${shot.desc}</p><div style="margin-top:auto;">${tagsHtml}</div>`,
          backgroundColor: '#ffffff',
          fontSize: 'small',
        },
      } as CanvasElement)
    })

    // Connect sequential shot columns with arrows
    for (let i = 0; i < shotCardIds.length - 1; i++) {
      elements.push({
        id: generateId(`line-seq-${i}`),
        boardId: newBoardId,
        type: 'line',
        parentId: null,
        x: shotConfigs[i].x + 215,
        y: 80,
        width: 15,
        height: 2,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          sourceId: shotCardIds[i],
          targetId: shotCardIds[i + 1],
          sourceAnchor: 'right',
          targetAnchor: 'left',
          style: { stroke: '#94a3b8', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
        },
      } as CanvasElement)
    }

    // Comment on Shot 4: Sonia
    const commentShot4Id = generateId('comment-shot4')
    elements.push({
      id: commentShot4Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 720,
      y: 575,
      width: 230,
      height: 95,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;"><span style="display:inline-block;width:18px;height:18px;border-radius:50%;background:#ef4444;color:#fff;font-size:9px;text-align:center;line-height:18px;font-weight:bold;">S</span><strong style="font-size:11px;color:#0f172a;">Sonia</strong><span style="font-size:10px;color:#94a3b8;">2 Aug 2025</span></div><p style="margin:0 0 4px;font-size:11px;color:#334155;">Could the homeowners dialogue continue over this footage here?</p><a style="font-size:10px;color:#2563eb;cursor:pointer;">Reply</a>',
        backgroundColor: '#f8fafc',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('line-comment4'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 830,
      y: 540,
      width: 10,
      height: 35,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: commentShot4Id,
        targetId: shotCardIds[3],
        sourceAnchor: 'top',
        targetAnchor: 'bottom',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    // Comment on Shot 6 & 7: Sonia
    const commentShot6Id = generateId('comment-shot6')
    elements.push({
      id: commentShot6Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1300,
      y: 575,
      width: 240,
      height: 95,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;"><span style="display:inline-block;width:18px;height:18px;border-radius:50%;background:#ef4444;color:#fff;font-size:9px;text-align:center;line-height:18px;font-weight:bold;">S</span><strong style="font-size:11px;color:#0f172a;">Sonia</strong><span style="font-size:10px;color:#94a3b8;">8 Aug 2025</span></div><p style="margin:0 0 4px;font-size:11px;color:#334155;">Could the transition between these shots be drone footage entering the doors?</p><a style="font-size:10px;color:#2563eb;cursor:pointer;">Reply</a>',
        backgroundColor: '#f8fafc',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('line-comment6'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1320,
      y: 540,
      width: 10,
      height: 35,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: commentShot6Id,
        targetId: shotCardIds[5],
        sourceAnchor: 'top',
        targetAnchor: 'bottom',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    elements.push({
      id: generateId('line-comment7'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1460,
      y: 540,
      width: 10,
      height: 35,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: commentShot6Id,
        targetId: shotCardIds[6],
        sourceAnchor: 'top',
        targetAnchor: 'bottom',
        style: { stroke: '#64748b', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 5. Character Profile
// ---------------------------------------------------------------------------
export const filmCharacterProfileTemplate: BoardTemplate = {
  id: 'film-character-profile',
  title: 'Character Profile',
  description: 'Detective Olivia Morales character study: biography, characteristics, quirks & flaws, and visual character arc',
  category: 'Film / TV',
  headerColor: '#6366f1',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // -------------------------------------------------------------------------
    // Column 1: Profile
    // -------------------------------------------------------------------------
    const colProfileId = generateId('col-profile')
    elements.push({
      id: colProfileId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 260,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Profile',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Portrait with Police Badge
    elements.push({
      id: generateId('img-portrait-olivia'),
      boardId: newBoardId,
      type: 'image',
      parentId: colProfileId,
      order: 0,
      x: 75,
      y: 120,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&auto=format&fit=crop&q=80',
        caption: 'Det. Olivia Morales - Metropolitan Police',
      },
    } as CanvasElement)

    // Profile Metadata Table
    elements.push({
      id: generateId('note-bio-table'),
      boardId: newBoardId,
      type: 'note',
      parentId: colProfileId,
      order: 1,
      x: 75,
      y: 310,
      width: 230,
      height: 155,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<table style="width:100%;font-size:11px;border-collapse:collapse;color:#334155;">
          <tr><td style="padding:4px 6px;font-weight:600;border-bottom:1px solid #f1f5f9;">Name:</td><td style="padding:4px 6px;border-bottom:1px solid #f1f5f9;">Det. Olivia Morales</td></tr>
          <tr><td style="padding:4px 6px;font-weight:600;border-bottom:1px solid #f1f5f9;">Born:</td><td style="padding:4px 6px;border-bottom:1px solid #f1f5f9;">22 February 1972, Stockbridge, Scotland</td></tr>
          <tr><td style="padding:4px 6px;font-weight:600;border-bottom:1px solid #f1f5f9;">Parents:</td><td style="padding:4px 6px;border-bottom:1px solid #f1f5f9;">Simon Morales &amp; Maria McMaugh (Spanish)</td></tr>
          <tr><td style="padding:4px 6px;font-weight:600;border-bottom:1px solid #f1f5f9;">Siblings:</td><td style="padding:4px 6px;border-bottom:1px solid #f1f5f9;">Only child</td></tr>
          <tr><td style="padding:4px 6px;font-weight:600;">Married:</td><td style="padding:4px 6px;">Divorced (previously married to Simon Schults for 4 years)</td></tr>
        </table>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // File Attachment: Character Design.docx
    elements.push({
      id: generateId('doc-char-docx'),
      boardId: newBoardId,
      type: 'file',
      parentId: colProfileId,
      order: 2,
      x: 75,
      y: 475,
      width: 230,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Character Design.docx',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size: 8192,
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 2: Characteristics & Backstory
    // -------------------------------------------------------------------------
    const colCharId = generateId('col-char')
    elements.push({
      id: colCharId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 350,
      y: 60,
      width: 260,
      height: 380,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Characteristics',
        color: '#ffffff',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-serious'),
      boardId: newBoardId,
      type: 'note',
      parentId: colCharId,
      order: 0,
      x: 365,
      y: 120,
      width: 230,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Serious and sensitive</h4><p style="margin:0;font-size:11px;line-height:1.5;color:#475569;">She appears to be serious and can come across as quite standoff-ish. She discovers her strengths and weaknesses. She surprises herself daily and she surprises us as she mellows in her retired years.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-athletic'),
      boardId: newBoardId,
      type: 'note',
      parentId: colCharId,
      order: 1,
      x: 365,
      y: 270,
      width: 230,
      height: 155,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Athletic and authoritative</h4><p style="margin:0 0 6px;font-size:11px;line-height:1.5;color:#475569;">Decisive leader, sometimes inflexible; workaholic; Sometimes arrogant; Her management revolves around her career.</p><p style="margin:0;font-size:11px;line-height:1.5;color:#475569;">Her authoritative personality is important when it comes to convincing people.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Backstory Column & Card
    const colBackstoryId = generateId('col-backstory')
    elements.push({
      id: colBackstoryId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 350,
      y: 460,
      width: 260,
      height: 250,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Backstory',
        color: '#ffffff',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-backstory'),
      boardId: newBoardId,
      type: 'note',
      parentId: colBackstoryId,
      order: 0,
      x: 365,
      y: 520,
      width: 230,
      height: 175,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="margin:0;font-size:11px;line-height:1.6;color:#334155;">Recently retired after 37 years as a Scottish police detective. Earned a scholarship to the academy after graduating with honours. Rose to Deputy Chief, serving 32 years. Her marriage failed due to work, and she and her ex-husband chose not to have children. Once forced on leave after a dispute with her chief over a missing girl case.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 3: Quirks & flaws
    // -------------------------------------------------------------------------
    const colQuirksId = generateId('col-quirks')
    elements.push({
      id: colQuirksId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 640,
      y: 60,
      width: 260,
      height: 340,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Quirks & flaws',
        color: '#ffffff',
      },
    } as CanvasElement)

    elements.push({
      id: generateId('note-daydreamer'),
      boardId: newBoardId,
      type: 'note',
      parentId: colQuirksId,
      order: 0,
      x: 655,
      y: 120,
      width: 230,
      height: 260,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<h4 style="margin:0 0 8px;font-size:12px;font-weight:700;color:#0f172a;">Daydreamer but haunted</h4>
        <ul style="margin:0;padding-left:16px;font-size:11px;line-height:1.6;color:#475569;">
          <li>Regularly looks up at the sky to think before making a comments</li>
          <li>Is nervous around men that admire her or show her attention</li>
          <li>Only drinks beer from bottles</li>
          <li>Readily puts herself in the way of danger without careful consideration</li>
          <li>People underestimate her physical strength and intelligence</li>
          <li>Gets frustrated when asked about her heritage</li>
        </ul>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Right Section: Group Photo & Dynamic Character Arc
    // -------------------------------------------------------------------------
    elements.push({
      id: generateId('img-police-graduates'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 930,
      y: 60,
      width: 320,
      height: 230,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&auto=format&fit=crop&q=80',
        caption: 'Criminal Investigations Division Graduates 2002',
      },
    } as CanvasElement)

    // Character Arc: Green "She begins as..."
    const beginsNodeId = generateId('node-begins')
    elements.push({
      id: beginsNodeId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 670,
      y: 470,
      width: 200,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#064e3b;text-align:center;">She begins as...</h4><p style="margin:0;font-size:11px;line-height:1.5;color:#065f46;text-align:center;">A tough and often hostile character that wants her personal space.</p>',
        backgroundColor: '#a3e688',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Character Arc: Red "She becomes..."
    const becomesNodeId = generateId('node-becomes')
    elements.push({
      id: becomesNodeId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 970,
      y: 420,
      width: 220,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#881337;text-align:center;">She becomes...</h4><p style="margin:0;font-size:11px;line-height:1.5;color:#9f1239;text-align:center;">A character that has a lot of love to give. This should be gradual and believable.</p>',
        backgroundColor: '#fb7185',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Connector Line: Character arc (native labeled curved connector)
    elements.push({
      id: generateId('line-arc'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 870,
      y: 480,
      width: 100,
      height: 2,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: beginsNodeId,
        targetId: becomesNodeId,
        sourceAnchor: 'top',
        targetAnchor: 'left',
        label: 'Character arc',
        labelFilled: true,
        style: { stroke: '#1b2536', strokeWidth: 2, dash: 'solid', path: 'curved', arrowEnd: true },
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 6. Call Sheet
// ---------------------------------------------------------------------------
export const filmCallSheetTemplate: BoardTemplate = {
  id: 'film-call-sheet',
  title: 'Call Sheet',
  description: 'Daily production call sheet: crew call times, location addresses, Google maps route, cast contacts & equipment checklist',
  category: 'Film / TV',
  headerColor: '#6366f1',
  iconName: 'Calendar',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // -------------------------------------------------------------------------
    // Column 1: The project
    // -------------------------------------------------------------------------
    const colProjectId = generateId('col-project')
    elements.push({
      id: colProjectId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'The project',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Note: Project Overview
    elements.push({
      id: generateId('note-call-overview'),
      boardId: newBoardId,
      type: 'note',
      parentId: colProjectId,
      order: 0,
      x: 75,
      y: 120,
      width: 220,
      height: 150,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:13px;font-weight:700;color:#0f172a;">Desert houses shoot</h4><p style="margin:0;font-size:11px;line-height:1.5;color:#475569;">Desert Houses is a documentary focusing on the history of mid-century modern architecture in Palm Springs. Filming will focus on 4 homes in central Palm Springs and include the surrounding desert.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // House Image
    elements.push({
      id: generateId('img-call-house'),
      boardId: newBoardId,
      type: 'image',
      parentId: colProjectId,
      order: 1,
      x: 75,
      y: 280,
      width: 220,
      height: 140,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&auto=format&fit=crop&q=80',
        caption: 'Palm Springs desert home location',
      },
    } as CanvasElement)

    // Host Board Card: Sonya Myers
    elements.push({
      id: generateId('board-sonya-host'),
      boardId: newBoardId,
      type: 'board',
      parentId: colProjectId,
      order: 2,
      x: 75,
      y: 430,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Sonya Myers (Host)',
        childBoardId: generateId('b-sonya'),
        headerColor: '#64748b',
        icon: 'user',
        cardCount: 0,
      },
    } as CanvasElement)

    // Equipment Checklist below column 1
    elements.push({
      id: generateId('todo-equip-check'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 60,
      y: 600,
      width: 250,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Equipment checklist',
        tasks: [
          { id: 'eq1', text: 'Camera Bag', done: false },
          { id: 'eq2', text: 'Lighting', done: false },
          { id: 'eq3', text: 'Backdrops', done: false },
          { id: 'eq4', text: 'Tripod', done: false },
        ],
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 2: Locations
    // -------------------------------------------------------------------------
    const colLocId = generateId('col-loc')
    elements.push({
      id: colLocId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 340,
      y: 60,
      width: 260,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Locations',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Map Card with Google Maps route snippet
    elements.push({
      id: generateId('img-map-route'),
      boardId: newBoardId,
      type: 'image',
      parentId: colLocId,
      order: 0,
      x: 355,
      y: 120,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1524813686514-a57563d77d66?w=600&auto=format&fit=crop&q=80',
        caption: 'Locations map • Southridge Drive to N Farrell Drive',
      },
    } as CanvasElement)

    // Addresses List Note
    elements.push({
      id: generateId('note-addresses'),
      boardId: newBoardId,
      type: 'note',
      parentId: colLocId,
      order: 1,
      x: 355,
      y: 310,
      width: 230,
      height: 250,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<div style="font-size:11px;color:#334155;line-height:1.5;">
          <p style="margin:0 0 8px;"><strong>Wexler &amp; Harrison Residence</strong><br/><span style="color:#64748b;">668 N Farrell Dr, Palm Springs, CA 92262, United States</span></p>
          <p style="margin:0 0 8px;"><strong>Kaufmann House</strong><br/><span style="color:#64748b;">1000 S Palm Canyon Dr #204, Palm Springs, CA 92264, United States</span></p>
          <p style="margin:0 0 8px;"><strong>Abernathy House</strong><br/><span style="color:#64748b;">1145 E Via Colusa, Palm Springs, CA 92262, United States</span></p>
          <p style="margin:0;"><strong>Bob Hopes House</strong><br/><span style="color:#64748b;">2175 Southridge Dr, Palm Springs, CA 92264, United States</span></p>
        </div>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 3: Talent / Crew
    // -------------------------------------------------------------------------
    const colTalentId = generateId('col-talent')
    elements.push({
      id: colTalentId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 630,
      y: 60,
      width: 250,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Talent / Crew',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Talent Boards
    elements.push({
      id: generateId('board-joan'),
      boardId: newBoardId,
      type: 'board',
      parentId: colTalentId,
      order: 0,
      x: 645,
      y: 120,
      width: 220,
      height: 50,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Joan Gand (Historian)',
        childBoardId: generateId('b-joan'),
        headerColor: '#94a3b8',
        icon: 'user',
        cardCount: 0,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('board-john'),
      boardId: newBoardId,
      type: 'board',
      parentId: colTalentId,
      order: 1,
      x: 645,
      y: 175,
      width: 220,
      height: 50,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'John Crosse (Historian)',
        childBoardId: generateId('b-john'),
        headerColor: '#94a3b8',
        icon: 'user',
        cardCount: 1,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('board-michael'),
      boardId: newBoardId,
      type: 'board',
      parentId: colTalentId,
      order: 2,
      x: 645,
      y: 230,
      width: 220,
      height: 50,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Michael Haverland (Owner)',
        childBoardId: generateId('b-michael'),
        headerColor: '#94a3b8',
        icon: 'user',
        cardCount: 0,
      },
    } as CanvasElement)

    elements.push({
      id: generateId('board-ron'),
      boardId: newBoardId,
      type: 'board',
      parentId: colTalentId,
      order: 3,
      x: 645,
      y: 285,
      width: 220,
      height: 50,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Ron Burkle (Architect)',
        childBoardId: generateId('b-ron'),
        headerColor: '#94a3b8',
        icon: 'user',
        cardCount: 0,
      },
    } as CanvasElement)

    // Stylist & Hair/Makeup Note
    elements.push({
      id: generateId('note-crew-contacts'),
      boardId: newBoardId,
      type: 'note',
      parentId: colTalentId,
      order: 4,
      x: 645,
      y: 350,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<div style="font-size:11px;color:#334155;line-height:1.5;">
          <p style="margin:0 0 12px;"><strong>Stylist</strong><br/>Zach Barron - 8.00am<br/><a href="mailto:zachbarron@gmail.com" style="color:#ef4444;text-decoration:none;">zachbarron@gmail.com</a></p>
          <p style="margin:0;"><strong>Make-up &amp; Hair</strong><br/>Paul Allen - 8.30am<br/><a href="mailto:paulshairworld@btinternet.com" style="color:#ef4444;text-decoration:none;">paulshairworld@btinternet.com</a></p>
        </div>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 4: Schedule
    // -------------------------------------------------------------------------
    const colScheduleId = generateId('col-schedule')
    elements.push({
      id: colScheduleId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 910,
      y: 60,
      width: 280,
      height: 680,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Schedule',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Dark Navy Header: General crew call times
    elements.push({
      id: generateId('note-call-times'),
      boardId: newBoardId,
      type: 'note',
      parentId: colScheduleId,
      order: 0,
      x: 925,
      y: 120,
      width: 250,
      height: 85,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:13px;font-weight:700;color:#ffffff;">General crew call times</h4><p style="margin:0;font-size:11px;color:#cbd5e1;line-height:1.5;">Day 1: Saturday 14 March — 7:00 AM<br/>Day 2: Monday 16 March — 8:00 AM</p>',
        backgroundColor: '#1e293b',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Day 1 Schedule Note
    elements.push({
      id: generateId('note-day1'),
      boardId: newBoardId,
      type: 'note',
      parentId: colScheduleId,
      order: 1,
      x: 925,
      y: 215,
      width: 250,
      height: 230,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<h4 style="margin:0 0 8px;font-size:12px;font-weight:700;color:#0f172a;">Day 1</h4>
        <div style="font-size:11px;line-height:1.5;color:#334155;">
          <p style="margin:0 0 8px;"><strong>7.30am</strong> - Wexler &amp; Harrison Residence<br/><span style="color:#64748b;">Interior and exterior shoots</span></p>
          <p style="margin:0 0 8px;"><strong>1.00pm</strong> - Lunch break<br/><span style="color:#64748b;">Food and drinks supplied (V, VG options)</span></p>
          <p style="margin:0 0 8px;"><strong>2.00pm</strong> - Kaufmann House<br/><span style="color:#64748b;">Interior and exterior shoots</span></p>
          <p style="margin:0;"><strong>5.30pm</strong> - Wrap &amp; packup</p>
        </div>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Day 2 Schedule Note
    elements.push({
      id: generateId('note-day2'),
      boardId: newBoardId,
      type: 'note',
      parentId: colScheduleId,
      order: 2,
      x: 925,
      y: 455,
      width: 250,
      height: 230,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<h4 style="margin:0 0 8px;font-size:12px;font-weight:700;color:#0f172a;">Day 2</h4>
        <div style="font-size:11px;line-height:1.5;color:#334155;">
          <p style="margin:0 0 8px;"><strong>8.00am</strong> - Abernathy House<br/><span style="color:#64748b;">Interior and exterior shoots.</span></p>
          <p style="margin:0 0 8px;"><strong>12.30pm</strong> - Lunch break<br/><span style="color:#64748b;">Food and drinks supplied (V, VG options)</span></p>
          <p style="margin:0 0 8px;"><strong>1.30pm</strong> - Bob Hopes House<br/><span style="color:#64748b;">Interior and exterior shoots</span></p>
          <p style="margin:0;"><strong>6.00pm</strong> - Wrap &amp; packup</p>
        </div>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    return elements
  },
}

// ---------------------------------------------------------------------------
// 7. Shot List
// ---------------------------------------------------------------------------
export const filmShotListTemplate: BoardTemplate = {
  id: 'film-shot-list',
  title: 'Shot List',
  description: 'Multi-scene director shot list: scene descriptions, required camera coverage, lens packages and lighting gear per location',
  category: 'Film / TV',
  headerColor: '#6366f1',
  iconName: 'CheckSquare',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    const shotListData = [
      {
        shot: 'Shot 1',
        img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&auto=format&fit=crop&q=80',
        interview: 'Interview: Architectural Historian <span style="color:#ef4444;">Joan Gand</span>',
        tasks: [{ id: 's1-1', text: 'Full exterior front and rear', done: false }],
        sceneTitle: 'Scene 1',
        sceneDesc: 'Begin filming from the interior of the property entering the front door. Move through the home capturing every room. Exit through the rear doors and into the garden.',
        gear: ['Sony a7iii', 'Sony f1.8 28mm Lens', 'Sigma 35 mm f1.4 Lens', '6 x Neewer lights, LED panel'],
        x: 60,
      },
      {
        shot: 'Shot 2',
        img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
        interview: 'Interview: Historian <span style="color:#ef4444;">John Crosse</span>',
        tasks: [
          { id: 's2-1', text: 'Full exterior front and rear', done: false },
          { id: 's2-2', text: 'Interior (every room)', done: false },
        ],
        sceneTitle: 'Scene 2',
        sceneDesc: 'Begin filming from street down driveway. Move around to the rear of the property enter the rear doors to film the interior. Exit the property using aerial footage.',
        gear: ['Sony a7iii', 'Panasonic GH5', 'Sony f1.8 28mm Lens', 'Sigma 35 mm f1.4 Lens', 'DJI Mavic 2 Pro', '4 x Neewer lights'],
        x: 340,
      },
      {
        shot: 'Shot 3',
        img: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=80',
        interview: 'Interview: Owner <span style="color:#ef4444;">Michael Haverland</span>',
        tasks: [
          { id: 's3-1', text: 'Full exterior front and rear', done: false },
          { id: 's3-2', text: 'Pool area', done: false },
        ],
        sceneTitle: 'Scene 3',
        sceneDesc: 'Begin filming from the street, capturing the home\'s facade and surroundings. Move toward the entrance, then circle to the backyard to film the pool area. Finish with a slow pull-away shot.',
        gear: ['Sony a7iii', 'Panasonic GH5', 'Sony f1.8 28mm Lens', 'Sigma 35 mm f1.4 Lens', '6 x Neewer lights, LED panel'],
        x: 620,
      },
      {
        shot: 'Shot 4',
        img: 'https://images.unsplash.com/photo-1541888946425-d0fbb186156f?w=600&auto=format&fit=crop&q=80',
        interview: 'Interview: Architect <span style="color:#ef4444;">Ron Burkle</span>',
        tasks: [{ id: 's4-1', text: 'Full exterior front and rear', done: false }],
        sceneTitle: 'Scene 4',
        sceneDesc: 'Begin filming from central courtyard looking up through the circular roof opening. Move to the front of the property entering the front door. Capture both floors of the interior leaving through the rear doors.',
        gear: ['Sony a7iii', 'Sony f1.8 28mm Lens', 'Sigma 35 mm f1.4 Lens', 'DJI Mavic 2 Pro', '6 x Neewer lights, white reflector'],
        x: 900,
      },
    ]

    shotListData.forEach((col) => {
      const colId = generateId(`col-${col.shot}`)
      // Column wrapper
      elements.push({
        id: colId,
        boardId: newBoardId,
        type: 'column',
        parentId: null,
        x: col.x,
        y: 60,
        width: 250,
        height: 820,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          title: col.shot,
          color: '#ffffff',
        },
      } as CanvasElement)

      // Photo
      elements.push({
        id: generateId(`img-${col.shot}`),
        boardId: newBoardId,
        type: 'image',
        parentId: colId,
        order: 0,
        x: col.x + 15,
        y: 120,
        width: 220,
        height: 150,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          imageUrl: col.img,
          caption: col.shot,
        },
      } as CanvasElement)

      // Interview card
      elements.push({
        id: generateId(`note-interview-${col.shot}`),
        boardId: newBoardId,
        type: 'note',
        parentId: colId,
        order: 1,
        x: col.x + 15,
        y: 280,
        width: 220,
        height: 50,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<div style="font-size:11px;color:#334155;font-weight:600;">${col.interview}</div>`,
          backgroundColor: '#ffffff',
          fontSize: 'small',
        },
      } as CanvasElement)

      // Checklist: Shots required
      elements.push({
        id: generateId(`todo-${col.shot}`),
        boardId: newBoardId,
        type: 'todo',
        parentId: colId,
        order: 2,
        x: col.x + 15,
        y: 340,
        width: 220,
        height: 120,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          title: 'Shots required',
          tasks: col.tasks,
        },
      } as CanvasElement)

      // Scene Description Note
      elements.push({
        id: generateId(`note-scene-${col.shot}`),
        boardId: newBoardId,
        type: 'note',
        parentId: colId,
        order: 3,
        x: col.x + 15,
        y: 470,
        width: 220,
        height: 160,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">${col.sceneTitle}</h4><p style="margin:0;font-size:11px;line-height:1.5;color:#475569;">${col.sceneDesc}</p>`,
          backgroundColor: '#ffffff',
          fontSize: 'small',
        },
      } as CanvasElement)

      // Equipment Card
      const gearListHtml = col.gear.map((g) => `<li>${g}</li>`).join('')
      elements.push({
        id: generateId(`note-gear-${col.shot}`),
        boardId: newBoardId,
        type: 'note',
        parentId: colId,
        order: 4,
        x: col.x + 15,
        y: 640,
        width: 220,
        height: 170,
        zIndex: 2,
        createdAt: now,
        updatedAt: now,
        content: {
          text: `<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Equipment</h4><ul style="margin:0;padding-left:16px;font-size:11px;line-height:1.6;color:#475569;">${gearListHtml}</ul>`,
          backgroundColor: '#ffffff',
          fontSize: 'small',
        },
      } as CanvasElement)
    })

    return elements
  },
}

// ---------------------------------------------------------------------------
// 8. Beat Sheet
// ---------------------------------------------------------------------------
export const filmBeatSheetTemplate: BoardTemplate = {
  id: 'film-beat-sheet',
  title: 'Beat Sheet',
  description: 'Blake Snyder 15-beat storytelling structure (Breaking Bad pilot): Opening Image to Final Image across three acts',
  category: 'Film / TV',
  headerColor: '#6366f1',
  iconName: 'GitFork',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // -------------------------------------------------------------------------
    // Top Row (Left to Right)
    // -------------------------------------------------------------------------
    // RV Photo
    elements.push({
      id: generateId('img-rv-desert'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 40,
      y: 60,
      width: 140,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?w=400&auto=format&fit=crop&q=80',
        caption: 'Outskirts of Albuquerque',
      },
    } as CanvasElement)

    // Beat 1: Opening Image (page 1)
    const beat1Id = generateId('beat-1')
    elements.push({
      id: beat1Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 40,
      y: 180,
      width: 170,
      height: 240,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Opening Image (page 1)</h4><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">An RV, driven by a crazed middle-aged man wearing just his underwear crashes in the arid outskirts of Albuquerque, New Mexico.</p><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">Main character is frenzied and worried.</p><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">Sirens can be heard in the distance.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Beat 2: Theme Stated (pages 1-3)
    const beat2Id = generateId('beat-2')
    elements.push({
      id: beat2Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 230,
      y: 180,
      width: 160,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Theme Stated (pages 1-3)</h4><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">Speaking into a camcorder, main character states his love for his family and explains what he\'s done, he\'s done for them.</p><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">He\'s a man who must provide for his family.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Beat 3: Set up (pages 1-5)
    const beat3Id = generateId('beat-3')
    elements.push({
      id: beat3Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 410,
      y: 60,
      width: 170,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Set up (pages 1-5)</h4><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">Main character crashes his RV in the desert and uses a camcorder to record a cryptic farewell to his family.</p><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">He waits, gun in hand, for the police to arrive.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Desert Photo
    elements.push({
      id: generateId('img-desert-landscape'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 410,
      y: 230,
      width: 170,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=400&auto=format&fit=crop&q=80',
        caption: 'Arid desert scrubland',
      },
    } as CanvasElement)

    // Beat 4: Catalyst (page 6)
    const beat4Id = generateId('beat-4')
    elements.push({
      id: beat4Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 600,
      y: 140,
      width: 170,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Catalyst (page 6)</h4><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">Main character collapses. The doctor tells him that he has cancer; he\'s distraught, and terrified.</p><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">He sees that his DEA agent brother-in-law broke up a meth lab and confiscated $700,000.</p><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">His interest is piqued.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Beat 5: Debate (pages 6-13)
    const beat5Id = generateId('beat-5')
    elements.push({
      id: beat5Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 790,
      y: 60,
      width: 180,
      height: 250,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Debate (pages 6-13)</h4><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">Main character debates his next move.</p><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">He puts up with rowdy students at school, swallows his pride at his job at a carwash; often he dries the car of one of his disrespectful students.</p><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">He listens to his brother-in-law suggest he become more pro-active in his moonlighting job by turning in the carwash owner to immigration authorities.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Classroom Photo
    elements.push({
      id: generateId('img-classroom'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 790,
      y: 320,
      width: 180,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=400&auto=format&fit=crop&q=80',
        caption: 'High school chemistry class',
      },
    } as CanvasElement)

    // Beat 6: Break into Two (page 13)
    const beat6Id = generateId('beat-6')
    elements.push({
      id: beat6Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 990,
      y: 200,
      width: 170,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Break into Two (page 13)</h4><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">The first act in the three-act structure ends with our main character collapsing from his illness.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Beat 7: B Story (page 16)
    const beat7Id = generateId('beat-7')
    elements.push({
      id: beat7Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1180,
      y: 300,
      width: 160,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">B Story (page 16)</h4><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">No subplot.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Beat 8: Fun & Games (pages 16-29)
    const beat8Id = generateId('beat-8')
    elements.push({
      id: beat8Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1180,
      y: 410,
      width: 160,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Fun &amp; Games (pages 16-29)</h4><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">As our main character\'s life spirals, he cooks up a plan to leave money for his family.</p><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">He decides to partner with his former student to sell meth.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Handshake Photo
    elements.push({
      id: generateId('img-handshake'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 1180,
      y: 590,
      width: 160,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1521791136064-7986c2920216?w=400&auto=format&fit=crop&q=80',
        caption: 'Partnership forged',
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Bottom Row (Right to Left)
    // -------------------------------------------------------------------------
    // Beat 9: Midpoint (page 29)
    const beat9Id = generateId('beat-9')
    elements.push({
      id: beat9Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 990,
      y: 530,
      width: 170,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Midpoint (page 29)</h4><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">Borrowing against his house, gets money to buy an RV that will serve as their mobile meth lab.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Beat 10: Bad Guys Close In (pages 29-39)
    const beat10Id = generateId('beat-10')
    elements.push({
      id: beat10Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 790,
      y: 590,
      width: 180,
      height: 220,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Bad Guys Close In (pages 29-39)</h4><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">Bad guys force the student to drive them out to meet our main character and talk about killing the two of them.</p><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">Main character takes desperate measures, poisoning both and fleeing the fire wildly until finally the noose is tightening around him, he crashes and the sirens sound in the distance.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Beat 11: All Is Lost (page 77)
    const beat11Id = generateId('beat-11')
    elements.push({
      id: beat11Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 600,
      y: 550,
      width: 170,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">All Is Lost (page 77)</h4><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">Main character stands in his underpants and tries to shoot himself in the head (whiff of death).</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Beat 12: Dark Night of the Soul (pages 44-46)
    const beat12Id = generateId('beat-12')
    elements.push({
      id: beat12Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 410,
      y: 600,
      width: 170,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Dark Night of the Soul (pages 44-46)</h4><p style="margin:0 0 6px;font-size:10px;line-height:1.4;color:#475569;">Main character and student brew meth in the RV.</p><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">The frantic video message to his family (return to correct chronology).</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Chemistry liquid pouring photo
    elements.push({
      id: generateId('img-beakers'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 410,
      y: 745,
      width: 170,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400&auto=format&fit=crop&q=80',
        caption: 'Chemical synthesis in progress',
      },
    } as CanvasElement)

    // Beat 13: Break into Three (page 44)
    const beat13Id = generateId('beat-13')
    elements.push({
      id: beat13Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 230,
      y: 570,
      width: 160,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Break into Three (page 44)</h4><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">Main character realises the sirens are the fire department. He hides the gun.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Washing machine / cash photo
    elements.push({
      id: generateId('img-cash-drum'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 40,
      y: 470,
      width: 170,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1556742049-0a67e557224f?w=400&auto=format&fit=crop&q=80',
        caption: 'Stashing cash in tumble dryer',
      },
    } as CanvasElement)

    // Beat 14: Finale (pages 88-129)
    const beat14Id = generateId('beat-14')
    elements.push({
      id: beat14Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 40,
      y: 620,
      width: 170,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Finale (pages 88-129)</h4><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">Main character takes his money out of the tumble dryer and gets safely back in bed.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Beat 15: Final Image (page 129)
    const beat15Id = generateId('beat-15')
    elements.push({
      id: beat15Id,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 40,
      y: 750,
      width: 170,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Final Image (page 129)</h4><p style="margin:0;font-size:10px;line-height:1.4;color:#475569;">Main character feels more alive and energised than ever. He climbs into bed with his wife.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Directional lines connecting beats along chronological flow
    const beatPairs = [
      [beat1Id, beat2Id],
      [beat2Id, beat3Id],
      [beat3Id, beat4Id],
      [beat4Id, beat5Id],
      [beat5Id, beat6Id],
      [beat6Id, beat7Id],
      [beat7Id, beat8Id],
      [beat8Id, beat9Id],
      [beat9Id, beat10Id],
      [beat10Id, beat11Id],
      [beat11Id, beat12Id],
      [beat12Id, beat13Id],
      [beat13Id, beat14Id],
      [beat14Id, beat15Id],
    ]

    beatPairs.forEach(([src, tgt], idx) => {
      elements.push({
        id: generateId(`line-beat-${idx}`),
        boardId: newBoardId,
        type: 'line',
        parentId: null,
        x: 0,
        y: 0,
        width: 10,
        height: 10,
        zIndex: 1,
        createdAt: now,
        updatedAt: now,
        content: {
          sourceId: src,
          targetId: tgt,
          sourceAnchor: 'auto',
          targetAnchor: 'auto',
          style: { stroke: '#94a3b8', strokeWidth: 1.5, dash: 'solid', path: 'straight', arrowEnd: true },
        },
      } as CanvasElement)
    })

    return elements
  },
}

// ---------------------------------------------------------------------------
// 9. Film Marketing Plan
// ---------------------------------------------------------------------------
export const filmMarketingPlanTemplate: BoardTemplate = {
  id: 'film-marketing-plan',
  title: 'Film Marketing Plan',
  description: 'Independent film distribution & marketing: film logline, audience targets, teaser trailer, launch timeline & marketing budget',
  category: 'Film / TV',
  headerColor: '#6366f1',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: CanvasElement[] = []

    // -------------------------------------------------------------------------
    // Column 1: Overview
    // -------------------------------------------------------------------------
    const colOverviewId = generateId('col-overview')
    elements.push({
      id: colOverviewId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Overview',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Poster Image: Desert Houses / COMING THIS SUMMER
    elements.push({
      id: generateId('img-marketing-poster'),
      boardId: newBoardId,
      type: 'image',
      parentId: colOverviewId,
      order: 0,
      x: 75,
      y: 120,
      width: 220,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&auto=format&fit=crop&q=80',
        caption: 'Desert Houses — COMING THIS SUMMER',
      },
    } as CanvasElement)

    // Film Logline Note
    elements.push({
      id: generateId('note-logline'),
      boardId: newBoardId,
      type: 'note',
      parentId: colOverviewId,
      order: 1,
      x: 75,
      y: 300,
      width: 220,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4 style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0f172a;">Film logline</h4><p style="margin:0;font-size:11px;line-height:1.5;color:#475569;font-style:italic;">"In Desert Houses, filmmaker Sonya Myers takes us inside the fight to preserve Palm Springs\' iconic mid-century architecture, following the passionate individuals committed to safeguarding these architectural treasures from the pressures of modern development."</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Brand assets Board
    elements.push({
      id: generateId('board-brand-assets'),
      boardId: newBoardId,
      type: 'board',
      parentId: colOverviewId,
      order: 2,
      x: 75,
      y: 485,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Brand assets',
        childBoardId: generateId('b-brand-assets'),
        headerColor: '#528a99',
        icon: 'info',
        cardCount: 0,
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 2: Goals & audience
    // -------------------------------------------------------------------------
    const colGoalsId = generateId('col-goals')
    elements.push({
      id: colGoalsId,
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
      content: {
        title: 'Goals & audience',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Goals Note
    elements.push({
      id: generateId('note-goals'),
      boardId: newBoardId,
      type: 'note',
      parentId: colGoalsId,
      order: 0,
      x: 355,
      y: 120,
      width: 220,
      height: 280,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<h4 style="margin:0 0 8px;font-size:12px;font-weight:700;color:#0f172a;">Goals:</h4>
        <ol style="margin:0;padding-left:16px;font-size:11px;line-height:1.5;color:#475569;">
          <li style="margin-bottom:8px;"><strong>Build an audience:</strong> Engage 1,000+ followers through teaser trailers, behind-the-scenes content, and social media campaigns.</li>
          <li style="margin-bottom:8px;"><strong>Drive ticket sales and streams:</strong> Secure 5,000+ in ticket sales and streaming views via indie theaters, VOD platforms, and film festivals.</li>
          <li><strong>Generate reviews and buzz:</strong> Collect 50+ reviews on IMDb and Rotten Tomatoes through pre-screenings, press, influencers, and online communities.</li>
        </ol>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    // Target audience Board
    elements.push({
      id: generateId('board-target-audience'),
      boardId: newBoardId,
      type: 'board',
      parentId: colGoalsId,
      order: 1,
      x: 355,
      y: 415,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Target audience',
        childBoardId: generateId('b-target-audience'),
        headerColor: '#528a99',
        icon: 'user',
        cardCount: 0,
      },
    } as CanvasElement)

    // Checklist below column 2: To do
    elements.push({
      id: generateId('todo-marketing-tasks'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 340,
      y: 560,
      width: 250,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'To do',
        tasks: [
          { id: 'm1', text: '3 teaser trailers for social media.', done: true },
          { id: 'm2', text: 'Submit film to festivals and platforms', done: false },
          { id: 'm3', text: 'Send a launch announcement email', done: false },
          { id: 'm4', text: 'Schedule 2 interviews with media', done: false },
        ],
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Column 3: Promotion
    // -------------------------------------------------------------------------
    const colPromotionId = generateId('col-promotion')
    elements.push({
      id: colPromotionId,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 620,
      y: 60,
      width: 250,
      height: 520,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Promotion',
        color: '#ffffff',
      },
    } as CanvasElement)

    // Video Teaser preview card
    elements.push({
      id: generateId('img-teaser-video'),
      boardId: newBoardId,
      type: 'image',
      parentId: colPromotionId,
      order: 0,
      x: 635,
      y: 120,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
        caption: 'Desert Houses Teaser 01.mov • Download 16.1 MB',
      },
    } as CanvasElement)

    // Social media calendar Board
    elements.push({
      id: generateId('board-social-cal'),
      boardId: newBoardId,
      type: 'board',
      parentId: colPromotionId,
      order: 1,
      x: 635,
      y: 295,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Social media calendar',
        childBoardId: generateId('b-social-cal'),
        headerColor: '#99d5cf',
        icon: 'list',
        cardCount: 0,
      },
    } as CanvasElement)

    // Newsletter Board
    elements.push({
      id: generateId('board-newsletter'),
      boardId: newBoardId,
      type: 'board',
      parentId: colPromotionId,
      order: 2,
      x: 635,
      y: 365,
      width: 220,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Newsletter',
        childBoardId: generateId('b-newsletter'),
        headerColor: '#f4723d',
        icon: 'info',
        cardCount: 0,
      },
    } as CanvasElement)

    // IMDb listing File Card
    elements.push({
      id: generateId('doc-imdb'),
      boardId: newBoardId,
      type: 'file',
      parentId: colPromotionId,
      order: 3,
      x: 635,
      y: 435,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'IMDB listing',
        mimeType: 'text/plain',
        size: 0,
      },
    } as CanvasElement)

    // -------------------------------------------------------------------------
    // Right Section: Launch timeline & Marketing budget table
    // -------------------------------------------------------------------------
    // Launch timeline header
    elements.push({
      id: generateId('header-launch-timeline'),
      boardId: newBoardId,
      type: 'heading',
      parentId: null,
      x: 940,
      y: 60,
      width: 260,
      height: 36,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: 'Launch timeline',
        size: 'medium',
        align: 'center',
      },
    } as CanvasElement)

    // Pre launch board
    const preLaunchId = generateId('board-pre-launch')
    elements.push({
      id: preLaunchId,
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 900,
      y: 135,
      width: 90,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Pre launch',
        childBoardId: generateId('b-pre-launch'),
        headerColor: '#cbd5d1',
        icon: 'folder',
        cardCount: 0,
      },
    } as CanvasElement)

    // Launch week board (Orange Rocket)
    const launchWeekId = generateId('board-launch-week')
    elements.push({
      id: launchWeekId,
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 1040,
      y: 105,
      width: 100,
      height: 85,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Launch week',
        childBoardId: generateId('b-launch-week'),
        headerColor: '#f4511e',
        icon: 'rocket',
        cardCount: 0,
      },
    } as CanvasElement)

    // Post launch board
    const postLaunchId = generateId('board-post-launch')
    elements.push({
      id: postLaunchId,
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 1190,
      y: 135,
      width: 90,
      height: 80,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Post launch',
        childBoardId: generateId('b-post-launch'),
        headerColor: '#528a99',
        icon: 'layout',
        cardCount: 0,
      },
    } as CanvasElement)

    // Arrow: Pre launch -> Launch week (native labeled curved connector "1 week")
    elements.push({
      id: generateId('line-launch-1'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 990,
      y: 145,
      width: 50,
      height: 2,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: preLaunchId,
        targetId: launchWeekId,
        sourceAnchor: 'top',
        targetAnchor: 'left',
        label: '1 week',
        labelFilled: true,
        style: { stroke: '#1b2536', strokeWidth: 2, dash: 'solid', path: 'curved', arrowEnd: true },
      },
    } as CanvasElement)

    // Arrow: Launch week -> Post launch (native labeled curved connector "3 weeks")
    elements.push({
      id: generateId('line-launch-2'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 1140,
      y: 145,
      width: 50,
      height: 2,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: launchWeekId,
        targetId: postLaunchId,
        sourceAnchor: 'right',
        targetAnchor: 'top',
        label: '3 weeks',
        labelFilled: true,
        style: { stroke: '#1b2536', strokeWidth: 2, dash: 'solid', path: 'curved', arrowEnd: true },
      },
    } as CanvasElement)

    // Marketing Budget Table
    elements.push({
      id: generateId('table-marketing-budget'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 900,
      y: 260,
      width: 380,
      height: 380,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: `<h4 style="margin:0 0 10px;font-size:13px;font-weight:700;color:#0f172a;text-align:center;">Marketing budget</h4>
        <table style="width:100%;border-collapse:collapse;font-size:11px;">
          <thead>
            <tr style="background:#b5c4b1;color:#1e293b;text-align:left;">
              <th style="padding:5px 8px;border:1px solid #94a3b8;">Category</th>
              <th style="padding:5px 8px;border:1px solid #94a3b8;">Description</th>
              <th style="padding:5px 8px;border:1px solid #94a3b8;text-align:right;">Cost</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;font-weight:600;">Editing</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;color:#64748b;">Post - production editing (video/audio)</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:600;">$6,000</td>
            </tr>
            <tr style="background:#f8fafc;">
              <td style="padding:5px 8px;border:1px solid #cbd5e1;font-weight:600;">Cover design</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;color:#64748b;">Film poster, promotional graphics, and trailers</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:600;">$2,500</td>
            </tr>
            <tr>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;font-weight:600;">Soundtrack</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;color:#64748b;">Original film score composition &amp; licensing</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:600;">$2,500</td>
            </tr>
            <tr style="background:#f8fafc;">
              <td style="padding:5px 8px;border:1px solid #cbd5e1;font-weight:600;">Distribution</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;color:#64748b;">Uploading to film platforms &amp; festival fees</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:600;">$7,000</td>
            </tr>
            <tr>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;font-weight:600;">Advertising</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;color:#64748b;">Social media ads, YouTube campaigns, and press releases</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:600;">$5,000</td>
            </tr>
            <tr style="background:#f8fafc;">
              <td style="padding:5px 8px;border:1px solid #cbd5e1;font-weight:600;">Giveaway</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;color:#64748b;">Premiere giveaways &amp; audience incentives</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:600;">$3,000</td>
            </tr>
            <tr>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;font-weight:600;">Talent promotion</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;color:#64748b;">Talent and influencer collaboration</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:600;">$1,200</td>
            </tr>
            <tr style="background:#e2e8f0;font-weight:800;color:#0f172a;">
              <td style="padding:6px 8px;border:1px solid #94a3b8;">Total</td>
              <td style="padding:6px 8px;border:1px solid #94a3b8;"></td>
              <td style="padding:6px 8px;border:1px solid #94a3b8;text-align:right;color:#ea580c;font-size:12px;text-decoration:underline;">$24,500</td>
            </tr>
          </tbody>
        </table>`,
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    } as CanvasElement)

    return elements
  },
}

export const ALL_FILM_TV_TEMPLATES: BoardTemplate[] = [
  filmPreProductionPlanTemplate,
  filmBrainstormTemplate,
  filmMoodboardTemplate,
  filmStoryboardTemplate,
  filmCharacterProfileTemplate,
  filmCallSheetTemplate,
  filmShotListTemplate,
  filmBeatSheetTemplate,
  filmMarketingPlanTemplate,
]
