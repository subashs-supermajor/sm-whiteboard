import type {
  BoardElement,
  CanvasElement,
  ColumnElement,
  ConnectorAnchor,
  DrawElement,
  HeadingElement,
  ImageElement,
  LineElement,
  LinkElement,
  NoteElement,
  TodoElement,
  TodoTask,
} from '@/types/elements'
import type { BoardTemplate } from './boardTemplates'
import { inspirationBoardTemplate, weeklyPlanTemplate } from './lifestyleTemplates'

function makeDrawDivider(
  boardId: string,
  x: number,
  y: number,
  length: number,
  orientation: 'vertical' | 'horizontal',
  strokeColor = '#94a3b8'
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
  imageUrl?: string
): LinkElement {
  const now = Date.now()
  return {
    id: gid('link'),
    boardId,
    type: 'link',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: 1,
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

const THEME_DESIGN_CONCEPT_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 155">
  <rect width="220" height="155" fill="#dc2626"/>
  <rect x="34" y="16" width="66" height="122" rx="10" fill="#18181b"/>
  <circle cx="48" cy="30" r="7" fill="#fca5a5"/>
  <rect x="42" y="44" width="50" height="60" rx="4" fill="#27272a"/>
  <rect x="42" y="114" width="50" height="12" rx="6" fill="#34d399"/>

  <rect x="120" y="16" width="66" height="122" rx="10" fill="#09090b"/>
  <circle cx="153" cy="34" r="10" fill="#fde68a"/>
  <rect x="130" y="54" width="46" height="6" rx="2" fill="#27272a"/>
  <rect x="130" y="66" width="46" height="6" rx="2" fill="#27272a"/>
  <rect x="130" y="78" width="46" height="6" rx="2" fill="#27272a"/>
  <rect x="136" y="114" width="34" height="12" rx="6" fill="#10b981"/>
</svg>
`)

// =====================================================================
// 1. Inspiration Board (reuses official Inspiration Board)
// =====================================================================
export const pyInspirationBoardTemplate: BoardTemplate = {
  ...inspirationBoardTemplate,
  id: 'py-inspiration-board',
  title: 'Inspiration Board',
  category: 'Productivity',
}

// =====================================================================
// 2. Team Planner
// =====================================================================
export const teamPlannerTemplate: BoardTemplate = {
  id: 'py-team-planner',
  title: 'Team Planner',
  description: 'Weekly team focus, meetings, and per-member tasks across Design, Marketing & PM',
  category: 'Productivity',
  headerColor: '#10b981',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 15, 15, 225, 495, 'This week')
    const col2 = makeColumn(boardId, 275, 15, 225, 615, 'Marc - Design')
    const col3 = makeColumn(boardId, 520, 15, 225, 615, 'Jess - Marketing')
    const col4 = makeColumn(boardId, 765, 15, 225, 175, 'Tao - Project Management')
    els.push(col1, col2, col3, col4)

    // Column 1: This week
    els.push(
      makeNote(
        boardId,
        0,
        0,
        205,
        155,
        '**The focus**\n1. Finish Semantic concept\n2. Send Summer campaign proposal\n3. Draft campaign launch',
        { parentId: col1.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        205,
        245,
        '**Important meetings**\n\nTuesday\n• Promo video kickoff (whole team)\n\nWednesday\n• Semantic presentation\n\nThursday\n• Present Summer proposal',
        { parentId: col1.id, order: 1 }
      )
    )

    // Column 2: Marc - Design
    els.push(
      makeTodo(
        boardId,
        0,
        0,
        205,
        185,
        'Semantic app project',
        [
          { id: gid('task'), text: 'Theme Design @Skubu', done: false, dueDate: '2025-11-20' },
          { id: gid('task'), text: 'Component Rendering', done: false },
          { id: gid('task'), text: 'Communication and Planning', done: false },
          {
            id: gid('task'),
            text: 'Layout Optimization with Design Mode enhancement',
            done: false,
          },
        ],
        { parentId: col2.id, order: 0 }
      ),
      makeTodo(
        boardId,
        0,
        0,
        205,
        80,
        'Promo video',
        [{ id: gid('task'), text: 'Create story boards', done: false }],
        { parentId: col2.id, order: 1 }
      ),
      makeImage(boardId, 0, 0, 205, 175, THEME_DESIGN_CONCEPT_SVG, {
        parentId: col2.id,
        order: 2,
        caption: 'Theme design concept',
      })
    )

    // Column 3: Jess - Marketing
    els.push(
      makeTodo(
        boardId,
        0,
        0,
        205,
        90,
        'HR',
        [{ id: gid('task'), text: 'Publish job ad @Skubu', done: false }],
        { parentId: col3.id, order: 0 }
      ),
      makeTodo(
        boardId,
        0,
        0,
        205,
        105,
        'No. 3 campaign launch',
        [
          { id: gid('task'), text: 'Draft content for launch', done: false },
          { id: gid('task'), text: 'Set up analytics', done: false },
        ],
        { parentId: col3.id, order: 1 }
      ),
      makeImage(
        boardId,
        0,
        0,
        205,
        255,
        'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?auto=format&fit=crop&w=600&q=80',
        {
          parentId: col3.id,
          order: 2,
          caption: 'Campaign artwork',
        }
      )
    )

    // Column 4: Tao - Project Management
    els.push(
      makeTodo(
        boardId,
        0,
        0,
        205,
        90,
        'Summer campaign proposal',
        [{ id: gid('task'), text: 'Send to client', done: false }],
        { parentId: col4.id, order: 0 }
      ),
      makeDrawDivider(boardId, 255, 15, 550, 'vertical', '#475569')
    )

    return els
  },
}

// =====================================================================
// 3. Weekly Plan (reuses official Weekly Plan)
// =====================================================================
export const pyWeeklyPlanTemplate: BoardTemplate = {
  ...weeklyPlanTemplate,
  id: 'py-weekly-plan',
  title: 'Weekly Plan',
  category: 'Productivity',
}

// =====================================================================
// 4. Kanban Board
// =====================================================================
export const kanbanBoardTemplate: BoardTemplate = {
  id: 'py-kanban-board',
  title: 'Kanban Board',
  description: '6-column software Kanban workflow from To Do and Analysis to Deployed',
  category: 'Productivity',
  headerColor: '#2563eb',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 10, 15, 165, 625, 'To do (not estimated)')
    const col2 = makeColumn(boardId, 185, 15, 165, 240, 'Analysis / design')
    const col3 = makeColumn(boardId, 360, 15, 165, 485, 'In progress')
    const col4 = makeColumn(boardId, 535, 15, 165, 235, 'Ready to test')
    const col5 = makeColumn(boardId, 710, 15, 165, 235, 'Ready to deploy')
    const col6 = makeColumn(boardId, 885, 15, 165, 595, 'Deployed')
    els.push(col1, col2, col3, col4, col5, col6)

    // Column 1: To do (not estimated)
    const investigateNote = makeNote(
      boardId,
      0,
      0,
      145,
      85,
      "Investigate if it's possible to drag embedded media (for example a playing video)",
      { parentId: col1.id, order: 6 }
    )
    els.push(
      makeNote(
        boardId,
        0,
        0,
        145,
        110,
        'Hold a shortcut key to drag out a line from an element\n\n*"I wish it was quicker to create lines!"*\n—User message through Intercom',
        { parentId: col1.id, order: 0 }
      ),
      makeNote(boardId, 0, 0, 145, 48, 'Improvements to sharing', {
        parentId: col1.id,
        order: 1,
      }),
      makeNote(boardId, 0, 0, 145, 56, 'Improvements to exporting content', {
        parentId: col1.id,
        order: 2,
      }),
      makeNote(boardId, 0, 0, 145, 48, 'Errors and warnings', {
        parentId: col1.id,
        order: 3,
      }),
      makeNote(boardId, 0, 0, 145, 56, 'Allow live embeds (with no preview image)', {
        parentId: col1.id,
        order: 4,
      }),
      makeNote(
        boardId,
        0,
        0,
        145,
        68,
        'Change page title/favicon in browser tab if you have a notification',
        { parentId: col1.id, order: 5 }
      ),
      investigateNote,
      makeBoard(boardId, 0, 0, 145, 70, 'Backlog', '#facc15', 'Clock', {
        parentId: col1.id,
        order: 7,
      }),
      makeNote(
        boardId,
        0,
        0,
        145,
        95,
        '**Investigate further...**\n+/- buttons for zooming interface that just triggers browser zoom 😉\n\n?!? points (is this possible?)',
        { parentId: col1.id, order: 8 }
      )
    )

    // Sonia comment pointing to Investigate card
    const soniaComment = makeNote(
      boardId,
      185,
      395,
      165,
      90,
      "**Sonia** 25 July 2025\n\n@Broc what's the status on the media player investigation?"
    )
    els.push(
      soniaComment,
      makeLine(boardId, soniaComment.id, col1.id, 'left', 'right', '#334155', true)
    )

    // Column 2: Analysis / design
    els.push(
      makeBoard(boardId, 0, 0, 145, 70, 'New feature: search', '#60a5fa', 'Search', {
        parentId: col2.id,
        order: 0,
      }),
      makeNote(
        boardId,
        0,
        0,
        145,
        90,
        'Sharing popup quickly flashing on/off on click in Windows 10 Chrome\n\n1 point',
        { parentId: col2.id, order: 1 }
      )
    )

    // Column 3: In progress
    els.push(
      makeTodo(
        boardId,
        0,
        0,
        145,
        130,
        'Add rollovers',
        [
          { id: gid('task'), text: 'Top navigation', done: true },
          { id: gid('task'), text: 'Toolbar', done: false },
          { id: gid('task'), text: 'Cards', done: false },
          { id: gid('task'), text: 'Popups', done: false },
        ],
        { parentId: col3.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        145,
        65,
        "Content sometimes doesn't load - reappears on refresh",
        { parentId: col3.id, order: 1 }
      ),
      makeNote(boardId, 0, 0, 145, 65, 'Alias toolbar bugs\n\n15 points', {
        parentId: col3.id,
        order: 2,
      }),
      makeNote(
        boardId,
        0,
        0,
        145,
        85,
        'Letters being duplicated in card while typing (Android Firefox)\n\n8 points',
        { parentId: col3.id, order: 3 }
      )
    )

    // Column 4: Ready to test
    els.push(
      makeNote(boardId, 0, 0, 145, 70, 'Drawing lines and connections\n\n20 points', {
        parentId: col4.id,
        order: 0,
      }),
      makeNote(boardId, 0, 0, 145, 70, 'Payment (individuals)\n\n20 points', {
        parentId: col4.id,
        order: 1,
      })
    )

    // Column 5: Ready to deploy
    els.push(
      makeNote(boardId, 0, 0, 145, 70, 'Live sharing\n\n8 points', {
        parentId: col5.id,
        order: 0,
      }),
      makeNote(
        boardId,
        0,
        0,
        145,
        75,
        'Elements incorrect size (Android Chrome)\n\n1 point',
        { parentId: col5.id, order: 1 }
      )
    )

    // Column 6: Deployed
    els.push(
      makeNote(boardId, 0, 0, 145, 65, 'Exporting content\n\n5 points', {
        parentId: col6.id,
        order: 0,
      }),
      makeNote(boardId, 0, 0, 145, 65, 'Columns\n\n5 points', {
        parentId: col6.id,
        order: 1,
      }),
      makeNote(boardId, 0, 0, 145, 65, 'Mobile view (HTML)\n\n5 points', {
        parentId: col6.id,
        order: 2,
      }),
      makeTodo(
        boardId,
        0,
        0,
        145,
        130,
        'Links',
        [
          { id: gid('task'), text: 'Regular URLs', done: true },
          { id: gid('task'), text: 'Images', done: true },
          { id: gid('task'), text: 'Videos', done: true },
          { id: gid('task'), text: 'Live embeds', done: true },
        ],
        { parentId: col6.id, order: 3 }
      ),
      makeNote(boardId, 0, 0, 145, 65, 'Manipulating & moving content\n\n8 points', {
        parentId: col6.id,
        order: 4,
      }),
      makeNote(boardId, 0, 0, 145, 55, 'Support for beta programme', {
        parentId: col6.id,
        order: 5,
      })
    )

    return els
  },
}

// =====================================================================
// 5. Eisenhower Matrix
// =====================================================================
export const eisenhowerMatrixTemplate: BoardTemplate = {
  id: 'py-eisenhower-matrix',
  title: 'Eisenhower Matrix',
  description: '4-quadrant priority matrix: Urgent/Important, Schedule, Delegate & Eliminate',
  category: 'Productivity',
  headerColor: '#84cc16',
  iconName: 'Network',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    // Quadrant 1: URGENT & IMPORTANT (Top-Left)
    els.push(
      makeHeading(boardId, 20, 15, 260, 28, 'URGENT & IMPORTANT — Do it now'),
      makeNote(boardId, 110, 75, 200, 52, 'Respond to several flagged client emails', {
        backgroundColor: '#f7fee7',
      }),
      makeBoard(boardId, 75, 145, 115, 105, 'Moodboard for Jessica Daley Hair logo', '#a87c9f', 'Flower2'),
      makeNote(boardId, 275, 165, 165, 52, 'Make appointment with dentist', {
        backgroundColor: '#f7fee7',
      }),
      makeNote(boardId, 205, 235, 210, 52, 'Last minute revisions for client ebook layout', {
        backgroundColor: '#f7fee7',
      })
    )

    // Quadrant 2: IMPORTANT & NOT URGENT (Top-Right)
    els.push(
      makeHeading(boardId, 520, 15, 280, 28, 'IMPORTANT & NOT URGENT — Decide when to do it'),
      makeNote(boardId, 710, 50, 220, 52, 'Apply for Design Conference showcase panel', {
        backgroundColor: '#f0f9ff',
      }),
      makeLink(
        boardId,
        545,
        105,
        205,
        195,
        'https://www.youtube.com/watch?v=ym9Sup',
        'Handlettering Practice Ideas for Beginners with Brush Pens',
        'Practice lettering with me',
        'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=600&q=80'
      ),
      makeNote(boardId, 735, 155, 150, 52, 'Portfolio website redesign', {
        backgroundColor: '#f0f9ff',
      }),
      makeNote(boardId, 865, 105, 130, 52, 'Previous client check-in', {
        backgroundColor: '#f0f9ff',
      }),
      makeNote(boardId, 780, 220, 170, 52, 'Brainstorm ideas for side project', {
        backgroundColor: '#f0f9ff',
      })
    )

    // Quadrant 3: URGENT & NOT IMPORTANT (Bottom-Left)
    els.push(
      makeHeading(boardId, 20, 340, 280, 28, 'URGENT & NOT IMPORTANT — Delegate or avoid'),
      makeNote(boardId, 75, 395, 210, 52, 'Responding to emails as soon as they arrive', {
        backgroundColor: '#fff7ed',
      }),
      makeNote(boardId, 30, 460, 210, 52, 'Scheduling social media posts in advance', {
        backgroundColor: '#fff7ed',
      }),
      makeNote(boardId, 115, 525, 155, 52, 'Reconcile tax receipts', {
        backgroundColor: '#fff7ed',
      }),
      makeBoard(boardId, 335, 420, 110, 100, 'Workspace reconfiguration', '#d99b78', 'Layers')
    )

    // Quadrant 4: NOT IMPORTANT & NOT URGENT (Bottom-Right)
    els.push(
      makeHeading(boardId, 520, 340, 280, 28, 'NOT IMPORTANT & NOT URGENT — Delete or avoid'),
      makeNote(boardId, 575, 395, 195, 52, 'Meeting with previous work colleague', {
        backgroundColor: '#fef2f2',
      }),
      makeNote(boardId, 555, 460, 135, 52, 'Rewriting to-do list', {
        backgroundColor: '#fef2f2',
      }),
      makeNote(boardId, 600, 525, 115, 52, 'Push notifications', {
        backgroundColor: '#fef2f2',
      }),
      makeImage(
        boardId,
        740,
        440,
        235,
        145,
        'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=600&q=80'
      ),
      makeNote(boardId, 795, 535, 115, 42, 'Working from bed', { zIndex: 2 }),
      makeDrawDivider(boardId, 495, 15, 585, 'vertical', '#94a3b8'),
      makeDrawDivider(boardId, 15, 320, 975, 'horizontal', '#94a3b8')
    )

    return els
  },
}

export const ALL_PRODUCTIVITY_TEMPLATES: BoardTemplate[] = [
  pyInspirationBoardTemplate,
  teamPlannerTemplate,
  pyWeeklyPlanTemplate,
  kanbanBoardTemplate,
  eisenhowerMatrixTemplate,
]
