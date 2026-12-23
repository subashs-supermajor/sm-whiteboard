import type {
  AudioElement,
  BoardElement,
  CanvasElement,
  ColumnElement,
  ConnectorAnchor,
  DocumentElement,
  FileElement,
  HeadingElement,
  ImageElement,
  LineElement,
  LinkElement,
  NoteElement,
  TodoElement,
  TodoTask,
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
    zIndex: 1,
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

function makeAudio(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  opts?: { parentId?: string | null; order?: number }
): AudioElement {
  const now = Date.now()
  return {
    id: gid('audio'),
    boardId,
    type: 'audio',
    parentId: opts?.parentId ?? null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    ...(opts?.order !== undefined ? { order: opts.order } : {}),
    createdAt: now,
    updatedAt: now,
    content: { title, url: '' },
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

function makeLink(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  url: string,
  title: string,
  description: string,
  imageUrl?: string,
  opts?: { parentId?: string | null; order?: number }
): LinkElement {
  const now = Date.now()
  return {
    id: gid('link'),
    boardId,
    type: 'link',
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
  opts?: {
    stroke?: string
    path?: 'straight' | 'curved'
    arrowStart?: boolean
    arrowEnd?: boolean
    label?: string
    labelFilled?: boolean
  }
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
      ...(opts?.label ? { label: opts.label, labelFilled: opts.labelFilled ?? false } : {}),
      style: {
        stroke: opts?.stroke ?? '#334155',
        strokeWidth: 1.8,
        dash: 'solid',
        path: opts?.path ?? 'straight',
        ...(opts?.arrowStart ? { arrowStart: true } : {}),
        arrowEnd: opts?.arrowEnd ?? true,
      },
    },
  }
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

const BEHIND_DESIGN_LOGO_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
  <rect width="240" height="160" fill="#181d23"/>
  <rect x="22" y="18" width="16" height="36" fill="#5da9e9"/>
  <path d="M38,18 A18,18 0 0,1 38,54 Z" fill="#5da9e9"/>
  <path d="M40,18 A18,18 0 0,1 58,36 A18,18 0 0,1 40,54 Z" fill="#f97343"/>
  <text x="22" y="96" font-family="monospace, sans-serif" font-weight="700" font-size="24" fill="#ffffff">Behind</text>
  <text x="22" y="128" font-family="monospace, sans-serif" font-weight="700" font-size="24" fill="#ffffff">Design</text>
</svg>
`)

const TOP_GEOGRAPHIES_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 190">
  <rect width="240" height="190" fill="#ffffff"/>
  <text x="120" y="18" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="11" fill="#1e293b">Top Growing Geographies</text>
  <g font-family="Arial, sans-serif" font-size="8" fill="#64748b" text-anchor="end">
    <text x="58" y="38">Chile</text>
    <text x="58" y="53">Argentina</text>
    <text x="58" y="68">Peru</text>
    <text x="58" y="83">Mexico</text>
    <text x="58" y="98">China</text>
    <text x="58" y="113">Poland</text>
    <text x="58" y="128">Singapore</text>
    <text x="58" y="143">Netherlands</text>
    <text x="58" y="158">Italy</text>
    <text x="58" y="173">Germany</text>
  </g>
  <g fill="#0c4a8a">
    <rect x="64" y="30" width="160" height="10" rx="1"/>
    <rect x="64" y="45" width="110" height="10" rx="1"/>
    <rect x="64" y="60" width="96" height="10" rx="1"/>
    <rect x="64" y="75" width="92" height="10" rx="1"/>
    <rect x="64" y="90" width="84" height="10" rx="1"/>
    <rect x="64" y="105" width="76" height="10" rx="1"/>
    <rect x="64" y="120" width="66" height="10" rx="1"/>
    <rect x="64" y="135" width="62" height="10" rx="1"/>
    <rect x="64" y="150" width="58" height="10" rx="1"/>
    <rect x="64" y="165" width="54" height="10" rx="1"/>
  </g>
</svg>
`)

const AUDIO_SETUP_DIAGRAM_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120">
  <rect width="240" height="120" fill="#ffffff"/>
  <rect x="55" y="75" width="95" height="32" rx="3" fill="none" stroke="#334155" stroke-width="1.5"/>
  <circle cx="70" cy="91" r="4" fill="none" stroke="#334155" stroke-width="1.2"/>
  <circle cx="84" cy="91" r="4" fill="none" stroke="#334155" stroke-width="1.2"/>
  <circle cx="98" cy="91" r="4" fill="none" stroke="#334155" stroke-width="1.2"/>
  <circle cx="112" cy="91" r="4" fill="none" stroke="#334155" stroke-width="1.2"/>
  <line x1="25" y1="45" x2="55" y2="78" stroke="#475569" stroke-width="1.2"/>
  <line x1="45" y1="35" x2="70" y2="75" stroke="#475569" stroke-width="1.2"/>
  <circle cx="25" cy="40" r="6" fill="#475569"/>
  <circle cx="45" cy="30" r="6" fill="#475569"/>
  <path d="M125,35 C125,22 145,22 145,35" fill="none" stroke="#334155" stroke-width="2"/>
  <path d="M155,35 C155,22 175,22 175,35" fill="none" stroke="#334155" stroke-width="2"/>
  <line x1="135" y1="35" x2="135" y2="75" stroke="#475569" stroke-width="1.2"/>
  <rect x="192" y="55" width="32" height="24" rx="2" fill="none" stroke="#334155" stroke-width="1.5"/>
  <line x1="150" y1="88" x2="192" y2="70" stroke="#475569" stroke-width="1.2"/>
</svg>
`)

const EPISODE_05_COVER_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <rect width="240" height="240" fill="#1e3a4c"/>
  <rect x="0" y="0" width="85" height="240" fill="#0f172a"/>
  <rect x="0" y="130" width="85" height="110" fill="#84cc16" opacity="0.85"/>
  <circle cx="42" cy="158" r="24" fill="#a3e635" opacity="0.7"/>
  <circle cx="42" cy="204" r="24" fill="#a3e635" opacity="0.7"/>
  <text x="12" y="34" font-family="monospace, sans-serif" font-weight="700" font-size="16" fill="#ffffff">BD</text>
  <text x="12" y="64" font-family="monospace, sans-serif" font-weight="700" font-size="15" fill="#ffffff">Behind</text>
  <text x="12" y="84" font-family="monospace, sans-serif" font-weight="700" font-size="15" fill="#ffffff">Design</text>
  <circle cx="165" cy="98" r="36" fill="#94a3b8" opacity="0.45"/>
  <path d="M118,240 C118,165 212,165 212,240 Z" fill="#64748b" opacity="0.55"/>
  <text x="112" y="218" font-family="monospace, sans-serif" font-weight="700" font-size="18" fill="#ffffff">Episode 05</text>
</svg>
`)

const EPISODE_03_COVER_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <rect width="240" height="240" fill="#65a30d"/>
  <rect x="0" y="0" width="76" height="240" fill="#111827"/>
  <rect x="0" y="140" width="76" height="100" fill="#fb7185"/>
  <circle cx="38" cy="166" r="20" fill="#f43f5e" opacity="0.7"/>
  <circle cx="38" cy="208" r="20" fill="#f43f5e" opacity="0.7"/>
  <text x="10" y="32" font-family="monospace, sans-serif" font-weight="700" font-size="15" fill="#ffffff">BD</text>
  <text x="10" y="62" font-family="monospace, sans-serif" font-weight="700" font-size="14" fill="#ffffff">Behind</text>
  <text x="10" y="82" font-family="monospace, sans-serif" font-weight="700" font-size="14" fill="#ffffff">Design</text>
  <circle cx="160" cy="95" r="32" fill="#1f2937"/>
  <path d="M138,72 C142,52 178,52 182,72 Z" fill="#dc2626"/>
  <path d="M115,240 C115,165 205,165 205,240 Z" fill="#14532d"/>
  <text x="108" y="220" font-family="monospace, sans-serif" font-weight="700" font-size="18" fill="#ffffff">Episode 03</text>
</svg>
`)

const COVER_SKETCH_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 180">
  <rect width="220" height="180" fill="#ffffff"/>
  <rect x="52" y="16" width="116" height="140" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/>
  <rect x="52" y="16" width="44" height="140" fill="#3b82f6" opacity="0.8"/>
  <rect x="52" y="110" width="116" height="46" fill="#fef3c7" stroke="#334155" stroke-width="1"/>
  <circle cx="132" cy="70" r="24" fill="none" stroke="#334155" stroke-width="1.5"/>
  <text x="64" y="45" font-family="monospace" font-size="11" fill="#ffffff">BD</text>
  <text x="64" y="138" font-family="monospace" font-size="9" fill="#334155">Episode 05</text>
</svg>
`)

// =====================================================================
// 1. Podcast Show Plan
// =====================================================================
export const podcastShowPlanTemplate: BoardTemplate = {
  id: 'pod-show-plan',
  title: 'Podcast Show Plan',
  description: 'Show concept, goals, target audience persona, geographies & distribution gear',
  category: 'Podcasting',
  headerColor: '#ec4899',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 20, 20, 220, 595, 'Background')
    const col2 = makeColumn(boardId, 260, 20, 230, 385, 'Topics')
    const col3 = makeColumn(boardId, 510, 20, 225, 535, 'Audience')
    const col4 = makeColumn(boardId, 755, 20, 220, 585, 'Distribution')
    els.push(col1, col2, col3, col4)

    // Column 1: Background
    els.push(
      makeImage(boardId, 0, 0, 200, 180, BEHIND_DESIGN_LOGO_SVG, {
        parentId: col1.id,
        order: 0,
        caption:
          '**Behind Design**\nAn in-depth look at the design processes and people behind some of the top creative projects.',
      }),
      makeNote(
        boardId,
        0,
        0,
        200,
        155,
        '**Concept**\n\nA podcast that interviews global designers from different industries about their unique processes.\n• Each episode will run for 30 mins\n• Delivery: 1 episode a week',
        { parentId: col1.id, order: 1 }
      ),
      makeNote(
        boardId,
        0,
        0,
        200,
        110,
        '**Tone & Personality**\n• Insightful\n• Honest\n• Professional',
        { parentId: col1.id, order: 2 }
      )
    )

    // Column 2: Topics
    els.push(
      makeNote(
        boardId,
        0,
        0,
        210,
        145,
        '**Goals**\n\nEstablish design awareness for upcoming designers, graduates and other industry professionals.\n\nAttain an audience of 20,000 listeners in the first 12 months.',
        { parentId: col2.id, order: 0 }
      ),
      makeTodo(
        boardId,
        0,
        0,
        210,
        80,
        'Deliverables:',
        [{ id: gid('task'), text: 'Create brand for the channel', done: false }],
        { parentId: col2.id, order: 1 }
      ),
      makeTodo(
        boardId,
        0,
        0,
        210,
        95,
        '',
        [
          {
            id: gid('task'),
            text: 'Launch Episode 01. Jony Ive interview date has been confirmed. This date cannot be changed.',
            done: false,
            dueDate: '2021-07-30',
          },
        ],
        { parentId: col2.id, order: 2 }
      )
    )

    // Below Topics column
    els.push(
      makeImage(
        boardId,
        260,
        425,
        230,
        180,
        'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=600&q=80',
        { caption: "Susan's lighting design" }
      )
    )

    // Column 3: Audience
    els.push(
      makeNote(
        boardId,
        0,
        0,
        205,
        175,
        '**About them:** 25-60 year olds, interested in design thinking and processes.\n\n**Looking for:** First-hand experiences from design professionals around the world.\n\n**Frustrated by:** Lengthy reading and the inability to find time to research design process.',
        { parentId: col3.id, order: 0 }
      ),
      makeBoard(boardId, 0, 0, 205, 80, 'Target audience', '#d9482b', 'Users', {
        parentId: col3.id,
        order: 1,
      }),
      makeImage(boardId, 0, 0, 205, 205, TOP_GEOGRAPHIES_SVG, {
        parentId: col3.id,
        order: 2,
        caption: 'Translate our podcast for these countries',
      })
    )

    // Column 4: Distribution
    els.push(
      makeBoard(boardId, 0, 0, 200, 80, 'Brand assets', '#f59e0b', 'Palette', {
        parentId: col4.id,
        order: 0,
      }),
      makeLink(
        boardId,
        0,
        0,
        200,
        70,
        'https://podcasters.spotify.com/',
        'Spotify for Podcasters',
        'Distribute and track your podcast on Spotify',
        undefined,
        { parentId: col4.id, order: 1 }
      ),
      makeLink(
        boardId,
        0,
        0,
        200,
        70,
        'https://podcasters.apple.com/',
        'Apple Podcasts for Creators',
        'Manage your show on Apple Podcasts',
        undefined,
        { parentId: col4.id, order: 2 }
      ),
      makeTodo(
        boardId,
        0,
        0,
        200,
        140,
        'Equipment',
        [
          { id: gid('task'), text: 'Microphone and boom arm', done: false },
          { id: gid('task'), text: 'Adobe Audition software', done: false },
          { id: gid('task'), text: 'Sound shield', done: false },
          { id: gid('task'), text: 'Zoom phone', done: false },
        ],
        { parentId: col4.id, order: 3 }
      ),
      makeImage(boardId, 0, 0, 200, 110, AUDIO_SETUP_DIAGRAM_SVG, {
        parentId: col4.id,
        order: 4,
      })
    )

    return els
  },
}

// =====================================================================
// 2. Podcast Plan
// =====================================================================
export const podcastPlanTemplate: BoardTemplate = {
  id: 'pod-plan',
  title: 'Podcast Plan',
  description: 'Episode overview, research & outline boards, audio files, next steps & release notes',
  category: 'Podcasting',
  headerColor: '#8b5cf6',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 20, 20, 230, 575, 'About the episode')
    const col2 = makeColumn(boardId, 270, 20, 230, 240, 'Planning')
    const col3 = makeColumn(boardId, 520, 20, 230, 415, 'Audio')
    const col4 = makeColumn(boardId, 770, 20, 230, 525, 'Distribution')
    els.push(col1, col2, col3, col4)

    // Column 1: About the episode
    els.push(
      makeImage(
        boardId,
        0,
        0,
        210,
        195,
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
        {
          parentId: col1.id,
          order: 0,
          caption: 'Lighting student Susan Kane',
        }
      ),
      makeNote(
        boardId,
        0,
        0,
        210,
        165,
        "**Description**\n\nThe Story Behind Susan's Iconic Lighting Design Work for Acme. Talk to Susan about her life as a design student at College. Her life leading up to working with Steve Simons at Acme Lighting.",
        { parentId: col1.id, order: 1 }
      ),
      makeDocument(boardId, 0, 0, 210, 85, 'Sponsor contract', '', {
        parentId: col1.id,
        order: 2,
      })
    )

    // Column 2: Planning
    els.push(
      makeBoard(boardId, 0, 0, 210, 85, 'Research', '#e11d48', 'BookOpen', {
        parentId: col2.id,
        order: 0,
      }),
      makeBoard(boardId, 0, 0, 210, 85, 'Outline', '#84cc16', 'List', {
        parentId: col2.id,
        order: 1,
      })
    )

    // Next steps below Planning
    els.push(
      makeTodo(boardId, 270, 280, 230, 245, 'Next steps', [
        { id: gid('task'), text: 'Set up date and time for interview', done: true },
        {
          id: gid('task'),
          text: 'Call with Susan @Sonia E',
          done: false,
          dueDate: '2027-10-15',
        },
        { id: gid('task'), text: 'Edit audio', done: false },
        { id: gid('task'), text: 'Publish to Spotify', done: false },
        { id: gid('task'), text: 'Post on Twitter & Facebook', done: true },
        { id: gid('task'), text: 'Update playlist on website', done: false },
      ])
    )

    // Column 3: Audio
    els.push(
      makeFile(
        boardId,
        0,
        0,
        210,
        80,
        'Intro script.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        8192,
        { parentId: col3.id, order: 0 }
      ),
      makeAudio(boardId, 0, 0, 210, 115, 'Intro-music.mp3', {
        parentId: col3.id,
        order: 1,
      }),
      makeAudio(boardId, 0, 0, 210, 115, 'Interview.mp3', {
        parentId: col3.id,
        order: 2,
      })
    )

    // Column 4: Distribution
    els.push(
      makeNote(boardId, 0, 0, 210, 48, '**Release: 03.12.2025**', {
        parentId: col4.id,
        order: 0,
      }),
      makeImage(boardId, 0, 0, 210, 210, EPISODE_05_COVER_SVG, {
        parentId: col4.id,
        order: 1,
      }),
      makeNote(
        boardId,
        0,
        0,
        210,
        155,
        '**Episode description / Show notes**\n\nWe interview young designer Susan at Acme Lighting. The first studio based out of New York City to focus on portable lighting designs and systems.',
        { parentId: col4.id, order: 2 }
      )
    )

    return els
  },
}

// =====================================================================
// 3. Podcast Script
// =====================================================================
export const podcastScriptTemplate: BoardTemplate = {
  id: 'pod-script',
  title: 'Podcast Script',
  description: 'Timed podcast script timeline with intro, sponsor read, interview segments & music cues',
  category: 'Podcasting',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    // Top episode header
    els.push(
      makeImage(
        boardId,
        15,
        15,
        48,
        48,
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
      ),
      makeHeading(boardId, 75, 22, 240, 36, 'Episode: Philice Storm')
    )

    // 5 timed section header cards
    const hIntro = makeNote(boardId, 15, 85, 185, 48, '**Intro (2 mins)**', {
      backgroundColor: '#f4a261',
    })
    const hSponsor = makeNote(boardId, 215, 85, 185, 48, '**Sponsor message (1 min)**', {
      backgroundColor: '#f6d55c',
    })
    const hLife = makeNote(boardId, 415, 85, 185, 48, '**Life (7 mins)**', {
      backgroundColor: '#a8e070',
    })
    const hCareer = makeNote(boardId, 615, 85, 185, 48, '**Career (10 mins)**', {
      backgroundColor: '#a8e070',
    })
    const hOutro = makeNote(boardId, 815, 85, 185, 48, '**Outro (4 mins)**', {
      backgroundColor: '#f4a261',
    })
    els.push(hIntro, hSponsor, hLife, hCareer, hOutro)

    // Script content notes under each section
    const nIntro = makeNote(
      boardId,
      15,
      180,
      185,
      185,
      '*"Welcome back to Behind Design."*\n\n*"In this episode, we\'ll discuss the influential career of French product designer Philice Storm. Known for the organic, fluid lines of his interiors, the varied products she designed on commission included boats for Bénéteau, mineral water bottles for Glacier."*'
    )

    const nSponsor = makeNote(
      boardId,
      215,
      180,
      185,
      170,
      '*"Having a reliable VPN makes your browsing experience feel so much safer. Webguard VPN is the only VPN that works seamlessly across all of your devices. 40 million people have already chosen WebGuard as their preferred VPN. Signup today at webguard.com for 20% off."*'
    )
    const nSponsorCode = makeNote(
      boardId,
      215,
      365,
      185,
      68,
      '**Behind Design Affiliate Code**\nwww.webguard.com/behinddesign20'
    )

    const nLife = makeNote(
      boardId,
      415,
      180,
      185,
      275,
      '• Born in Paris on January 18, 1979.\n• Storm is known for her works in interior design, consumer goods, and industrial design as well as architectural creations.\n• Influenced by his father, an engineer.\n• In 1969, he developed one of her first creations; the Inflatable House.\n• Attending École Nissim de Camondo in Paris\n• In 1979, Philice founded Storm Design\n• Recognised in interior design and home furnishings but also in several different product categories as well.'
    )

    const nCareer = makeNote(
      boardId,
      615,
      180,
      185,
      210,
      "• Most known for her design of hotels and restaurant interiors, but also works in the design of motorbikes, boats, lighting, furniture, appliances etc.\n• Working for Gorman\n• Designs can be found in China, Spain, Mexico, England, Turkey, and Brazil.\n• Delano in Miami (2003)\n• Mondrian in Los Angeles, the Royalton and Paramount hotels in New York, St Martin's Lane in London (1999)"
    )
    const imgCareer = makeImage(
      boardId,
      615,
      405,
      185,
      125,
      'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=600&q=80'
    )

    const nOutro = makeNote(
      boardId,
      815,
      180,
      185,
      215,
      '*"The generosity of his activity, which she refuses to restrict to a single field or a single elite, shows us that behind this famous designer with all his accolades, is a woman aspiring to the best."*\n\n*"In 2000 Philice Storm received the National Order of the Legion of Honour. One of the numerous coveted distinctions which he has been awarded over the course of his career, which spans more than 30 years."*'
    )
    const nOutroSub = makeNote(
      boardId,
      815,
      410,
      185,
      78,
      'Please remember to subscribe to behind design in all of your favourite podcast services or visit our website behinddesign.com'
    )

    els.push(nIntro, nSponsor, nSponsorCode, nLife, nCareer, imgCareer, nOutro, nOutroSub)

    // Music cue double-headed arrows
    els.push(
      makeLine(boardId, hIntro.id, hSponsor.id, 'bottom', 'bottom', {
        stroke: '#3b5bdb',
        arrowStart: true,
        arrowEnd: true,
        label: 'Intro music (25 secs)',
        labelFilled: true,
      }),
      makeLine(boardId, hSponsor.id, hLife.id, 'bottom', 'bottom', {
        stroke: '#3b5bdb',
        arrowStart: true,
        arrowEnd: true,
        label: 'Segue music (9 secs)',
        labelFilled: true,
      }),
      makeLine(boardId, hCareer.id, hOutro.id, 'bottom', 'bottom', {
        stroke: '#3b5bdb',
        arrowStart: true,
        arrowEnd: true,
        label: 'Outro music (15 secs)',
        labelFilled: true,
      })
    )

    return els
  },
}

// =====================================================================
// 4. Podcast Outline
// =====================================================================
export const podcastOutlineTemplate: BoardTemplate = {
  id: 'pod-outline',
  title: 'Podcast Outline',
  description: '5-stage interview outline from Introduction and Career History to Conclusion',
  category: 'Podcasting',
  headerColor: '#10b981',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 15, 15, 190, 440, 'Introduction')
    const col2 = makeColumn(boardId, 225, 15, 190, 575, 'Becoming a designer')
    const col3 = makeColumn(boardId, 435, 15, 190, 555, 'Working at Acme')
    const col4 = makeColumn(boardId, 645, 15, 190, 520, 'Life after Acme')
    const col5 = makeColumn(boardId, 855, 15, 190, 510, 'Conclusion')
    els.push(col1, col2, col3, col4, col5)

    // Horizontal connectors between columns
    els.push(
      makeLine(boardId, col1.id, col2.id, 'right', 'left', { stroke: '#64748b', arrowEnd: false }),
      makeLine(boardId, col2.id, col3.id, 'right', 'left', { stroke: '#64748b', arrowEnd: false }),
      makeLine(boardId, col3.id, col4.id, 'right', 'left', { stroke: '#64748b', arrowEnd: false }),
      makeLine(boardId, col4.id, col5.id, 'right', 'left', { stroke: '#64748b', arrowEnd: false })
    )

    // Column 1: Introduction
    els.push(
      makeNote(
        boardId,
        0,
        0,
        170,
        245,
        "**Introduction**\n\nIn this episode, we're talking to Susan about her lighting for Acme Lighting and how she gave a lifeless room warmth and personality that lives on in the modern home to this day.\n\nIt will look to gather statistics and answer the call to action issued by Interior Designer, Ilse Crawford but specifically for the lighting profession - how can we increase the profile of successful women working in lighting to help encourage the next generation? How can those who are established best support them?",
        { parentId: col1.id, order: 0 }
      ),
      makeAudio(boardId, 0, 0, 170, 110, 'Intro Music.mp3', {
        parentId: col1.id,
        order: 1,
      }),
      makeTodo(boardId, 15, 470, 190, 120, 'Questions', [
        { id: gid('task'), text: 'What did you think about...', done: false },
        { id: gid('task'), text: 'How did you know...', done: false },
        { id: gid('task'), text: 'What about...', done: false },
      ])
    )

    // Column 2: Becoming a designer
    els.push(
      makeImage(
        boardId,
        0,
        0,
        170,
        150,
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
        { parentId: col2.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        170,
        165,
        '**Tell us about you?**\n• Born in Ithaca, New York\n• Father was a professor at the University of Pennsylvania. Mother taught her counted-thread embroidery as she immersed herself in drawings, paintings, and crafts.',
        { parentId: col2.id, order: 1 }
      ),
      makeNote(
        boardId,
        0,
        0,
        170,
        180,
        '**And how did you get into design?**\n• Interned at the Franklin Institute\n• Harry Loucks who introduced her to typography and graphic design\n• After your Ph.D., you moved to San Francisco to work at the Fine Arts Museums of San Francisco',
        { parentId: col2.id, order: 2 }
      )
    )

    // Column 3: Working at Acme
    els.push(
      makeNote(
        boardId,
        0,
        0,
        170,
        125,
        '**How did you get the job at Acme?**\n• Call from high school friend Andy\n• Working under Tom Smith in Acme Lighting Services',
        { parentId: col3.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        170,
        195,
        '**Tell us about developing Neon**\n• Creating the neon range of lights\n• How did the process begin? Share some of the process\n• The process of creating them on a computer and testing\n• Working with Tom',
        { parentId: col3.id, order: 1 }
      ),
      makeImage(
        boardId,
        0,
        0,
        170,
        150,
        'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=600&q=80',
        {
          parentId: col3.id,
          order: 2,
          caption: "Susan's lighting design",
        }
      )
    )

    // Column 4: Life after Acme
    els.push(
      makeNote(
        boardId,
        0,
        0,
        170,
        85,
        '**Why did you leave Apple?**\n• Who else left with you?',
        { parentId: col4.id, order: 0 }
      ),
      makeNote(
        boardId,
        0,
        0,
        170,
        105,
        '**Tell us about your next job**\n• 1985 working for Minion and how different they were to Acme',
        { parentId: col4.id, order: 1 }
      ),
      makeImage(
        boardId,
        0,
        0,
        170,
        150,
        'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=600&q=80',
        {
          parentId: col4.id,
          order: 2,
          caption: 'Susan Kane starts her day in a cafe',
        }
      ),
      makeNote(
        boardId,
        0,
        0,
        170,
        90,
        '**Limited editions prints on your website**\n• Print making https://karenprints.com',
        { parentId: col4.id, order: 3 }
      )
    )

    // Column 5: Conclusion
    els.push(
      makeNote(
        boardId,
        0,
        0,
        170,
        155,
        '**Final thoughts**\n\n*"Susan brought an artist\'s sensibility to a world that would have otherwise been dominated by engineers and builders. With thirty years of lighting designs and accolades, Susan has made her mark."*',
        { parentId: col5.id, order: 0, backgroundColor: '#fef9c3' }
      ),
      makeNote(
        boardId,
        0,
        0,
        170,
        205,
        "**Next week**\n\nDon't forget to tune in to Behind Design next week where we have guest Fred Oram on the show to share his process behind some of today's most politically thought-provoking posters. A thank-you again to our sponsor Webflow.com\n\nDon't forget to subscribe to Behind Design on Apple Podcasts and Google Play store. We'll see you next week.",
        { parentId: col5.id, order: 1 }
      ),
      makeTodo(
        boardId,
        0,
        0,
        170,
        80,
        '',
        [
          { id: gid('task'), text: 'Thanks again to our sponsor', done: false },
          { id: gid('task'), text: 'Support us by subscribing', done: false },
        ],
        { parentId: col5.id, order: 2 }
      )
    )

    return els
  },
}

// =====================================================================
// 5. Podcast Research
// =====================================================================
export const podcastResearchTemplate: BoardTemplate = {
  id: 'pod-research',
  title: 'Podcast Research',
  description: 'Guest research board with articles, quotes, video interviews, visual references & docs',
  category: 'Podcasting',
  headerColor: '#e11d48',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    // Left area
    els.push(
      makeNote(
        boardId,
        15,
        20,
        200,
        255,
        "**Susan Kane**\n\nInternational lighting designers and light activists, Light Collective are pleased to announce a new project – Women in Lighting. Aiming to launch on International Women's Day in 2019, it is a celebratory project that will set out to create an inspirational digital platform for women working in the architectural lighting industry to promote their passion and achievements, narrate their career path and goals, celebrate their work and elevate their profile in the lighting community.\n\nhttps://www.thelightreviewonline.com/women-in-lighting/"
      ),
      makeImage(
        boardId,
        15,
        290,
        200,
        140,
        'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=600&q=80'
      ),
      makeLink(
        boardId,
        15,
        435,
        200,
        42,
        'https://unsplash.com/photos/cSudc9EKqPU',
        'https://unsplash.com/photos/cSudc9EKqPU',
        ''
      ),
      makeDocument(boardId, 70, 500, 95, 95, 'Lighting Design', '')
    )

    // Second column: ArchDaily articles
    els.push(
      makeLink(
        boardId,
        235,
        20,
        215,
        265,
        'https://www.archdaily.com/955712/wiki-women-design',
        'Gallery of Wiki Women Design: Unlocking the Contributions of Belgian Female Designers on Wikipedia - 4',
        'Image 4 of 16 from gallery of Wiki Women Design: Unlocking the Contributions of Belgian Female Designers on Wikipedia, 1965.',
        'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80'
      ),
      makeLink(
        boardId,
        235,
        300,
        215,
        265,
        'https://www.archdaily.com/955712/wiki-women-design',
        'Wiki Women Design: Unlocking the Contributions of Belgian Female Designers on Wikipedia',
        'The Flanders Architecture Institute has been working to bring women who have left their mark on Belgian design heritage out of the shadows.',
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80'
      )
    )

    // Third column: Quote & light wall photos
    els.push(
      makeNote(
        boardId,
        470,
        20,
        195,
        145,
        '*"And with it all, good design\'s not about what medium you\'re working in, it\'s about thinking hard about what you want to do and what you have to work with before you start."*\n\nSusan Kane',
        { backgroundColor: '#fde68a' }
      ),
      makeImage(
        boardId,
        470,
        180,
        195,
        165,
        'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
        { caption: 'Light wall' }
      ),
      makeImage(
        boardId,
        470,
        360,
        195,
        175,
        'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=600&q=80',
        { caption: 'From google.com' }
      )
    )

    // Right column: Video interview, red corridor, downlight with arrow, Design.docx
    const imgRedCorridor = makeImage(
      boardId,
      685,
      265,
      320,
      215,
      'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=800&q=80',
      { caption: 'Hotel entrance design' }
    )
    const imgDownlight = makeImage(
      boardId,
      685,
      495,
      155,
      105,
      'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=500&q=80',
      { caption: 'Focus downlight' }
    )

    els.push(
      makeLink(
        boardId,
        685,
        20,
        320,
        230,
        'https://www.youtube.com/watch?v=E2z5PO8FStQ',
        'Women in Lighting - Florence Lam',
        'Architectural lighting interview',
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80'
      ),
      imgRedCorridor,
      imgDownlight,
      makeLine(boardId, imgDownlight.id, imgRedCorridor.id, 'top', 'top', {
        stroke: '#334155',
        arrowEnd: true,
      }),
      makeFile(
        boardId,
        905,
        505,
        95,
        95,
        'Design.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        8192
      )
    )

    return els
  },
}

// =====================================================================
// 6. Podcast Schedule
// =====================================================================
export const podcastScheduleTemplate: BoardTemplate = {
  id: 'pod-schedule',
  title: 'Podcast Schedule',
  description: '4-stage episode production pipeline from Upcoming to Published & Distribution',
  category: 'Podcasting',
  headerColor: '#0284c7',
  iconName: 'Calendar',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const col1 = makeColumn(boardId, 15, 15, 225, 375, 'Upcoming')
    const col2 = makeColumn(boardId, 265, 15, 225, 485, 'In progress')
    const col3 = makeColumn(boardId, 515, 15, 225, 520, 'Ready to edit')
    const col4 = makeColumn(boardId, 765, 15, 225, 255, 'Published')
    els.push(col1, col2, col3, col4)

    // Pipeline arrows between columns
    els.push(
      makeLine(boardId, col1.id, col2.id, 'right', 'left', { stroke: '#334155', arrowEnd: true }),
      makeLine(boardId, col2.id, col3.id, 'right', 'left', { stroke: '#334155', arrowEnd: true }),
      makeLine(boardId, col3.id, col4.id, 'right', 'left', { stroke: '#334155', arrowEnd: true })
    )

    // Column 1: Upcoming
    els.push(
      makeTodo(
        boardId,
        0,
        0,
        205,
        115,
        'Potential guests/topics',
        [
          { id: gid('task'), text: 'Zaha Hadid futuristic architecture', done: false },
          { id: gid('task'), text: 'Hanz Hermin the Type Foundry', done: false },
        ],
        { parentId: col1.id, order: 0 }
      ),
      makeBoard(boardId, 0, 0, 205, 80, 'Ep 06: Edward Johnston', '#a3b18a', 'User', {
        parentId: col1.id,
        order: 1,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Potential Guests', '#a3b18a', 'Users', {
        parentId: col1.id,
        order: 2,
      }),
      makeAudio(boardId, 15, 445, 225, 130, 'Intro jingle.mp3')
    )

    // Column 2: In progress
    els.push(
      makeImage(boardId, 0, 0, 205, 210, COVER_SKETCH_SVG, {
        parentId: col2.id,
        order: 0,
        caption: 'Podcast cover art for Susan',
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Ep 05: Susan Kane', '#ea580c', 'Mic', {
        parentId: col2.id,
        order: 1,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Ep 06: Hank Chez', '#ea580c', 'Brush', {
        parentId: col2.id,
        order: 2,
      })
    )

    // Column 3: Ready to edit
    els.push(
      makeImage(boardId, 0, 0, 205, 215, EPISODE_03_COVER_SVG, {
        parentId: col3.id,
        order: 0,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Ep 03: Tony Love', '#84cc16', 'Mic', {
        parentId: col3.id,
        order: 1,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Ep 04: David Karen', '#84cc16', 'FileText', {
        parentId: col3.id,
        order: 2,
      })
    )

    // Column 4: Published + Distribution below
    els.push(
      makeBoard(boardId, 0, 0, 205, 80, 'Ep 02: Damon Simmons', '#ef4444', 'Clock', {
        parentId: col4.id,
        order: 0,
      }),
      makeBoard(boardId, 0, 0, 205, 80, 'Ep 01: Mary Urske', '#ef4444', 'Heart', {
        parentId: col4.id,
        order: 1,
      }),
      makeTodo(boardId, 765, 290, 225, 210, 'Distribution', [
        {
          id: gid('task'),
          text: 'Upload and publish to https://www.buzzsprout.com/',
          done: false,
        },
        { id: gid('task'), text: 'Post graphic and link to', done: false },
        { id: gid('task'), text: 'Twitter', done: false },
        { id: gid('task'), text: 'Facebook', done: false },
        { id: gid('task'), text: 'Convert all audio to transcription', done: false },
      ])
    )

    return els
  },
}

export const ALL_PODCASTING_TEMPLATES: BoardTemplate[] = [
  podcastShowPlanTemplate,
  podcastPlanTemplate,
  podcastScriptTemplate,
  podcastOutlineTemplate,
  podcastResearchTemplate,
  podcastScheduleTemplate,
]
