import type {
  BoardElement,
  CanvasElement,
  ColorElement,
  ColumnElement,
  ImageElement,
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
    zIndex?: number
  }
): ImageElement {
  const now = Date.now()
  return {
    id: gid('image'),
    boardId,
    type: 'image',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: opts?.zIndex ?? 1,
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

function makeColor(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  hex: string,
  name: string,
  zIndex = 1
): ColorElement {
  const now = Date.now()
  return {
    id: gid('color'),
    boardId,
    type: 'color',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex,
    createdAt: now,
    updatedAt: now,
    content: { hex, name },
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
  zIndex = 1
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
    zIndex,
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

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

const NEVER_COMPARE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
  <circle cx="90" cy="90" r="80" fill="none" stroke="#99926b" stroke-width="5"/>
  <circle cx="93" cy="87" r="78" fill="none" stroke="#99926b" stroke-width="3" opacity="0.6"/>
  <text x="90" y="75" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" font-size="14" fill="#827b56">Never compare</text>
  <text x="90" y="96" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" font-size="14" fill="#827b56">yourself to</text>
  <text x="90" y="117" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" font-size="14" fill="#827b56">anyone else!</text>
</svg>
`)

const WILD_FREE_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 200">
  <rect width="220" height="200" fill="#2c3a2b"/>
  <path d="M10,200 C40,130 95,90 155,40 M35,200 C70,150 120,110 190,65 M65,200 C110,165 155,135 215,105" stroke="#4d6b47" stroke-width="18" stroke-linecap="round" opacity="0.5"/>
  <text x="110" y="92" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="42" fill="#f8fafc">Wild</text>
  <text x="110" y="140" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="38" fill="#f8fafc">&amp; free</text>
</svg>
`)

const DREAM_BIG_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 150">
  <rect width="220" height="150" fill="#18222d"/>
  <text x="110" y="68" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" font-weight="700" font-size="28" letter-spacing="3" fill="#e5e7eb">DREAM</text>
  <text x="110" y="108" text-anchor="middle" font-family="Comic Sans MS, cursive, sans-serif" font-weight="700" font-size="28" letter-spacing="3" fill="#e5e7eb">BIG.</text>
</svg>
`)

const TODAY_IS_YOUR_DAY_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 190">
  <rect width="200" height="190" fill="#f9a8d4"/>
  <rect x="44" y="48" width="112" height="22" rx="2" fill="#ffffff"/>
  <text x="100" y="64" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="13" letter-spacing="4" fill="#1f2937">TODAY</text>
  <rect x="34" y="82" width="132" height="22" rx="2" fill="#ffffff"/>
  <text x="100" y="98" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="13" letter-spacing="4" fill="#1f2937">IS YOUR</text>
  <rect x="64" y="116" width="72" height="22" rx="2" fill="#ffffff"/>
  <text x="100" y="132" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="13" letter-spacing="4" fill="#1f2937">DAY</text>
</svg>
`)

const THANK_YOU_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 120">
  <text x="210" y="76" text-anchor="middle" font-family="Brush Script MT, Comic Sans MS, cursive" font-style="italic" font-size="68" fill="#1f2937" opacity="0.88">Thank you!</text>
</svg>
`)

// =====================================================================
// 1. Vision Board
// =====================================================================
export const visionBoardTemplate: BoardTemplate = {
  id: 'lifestyle-vision-board',
  title: 'Vision Board',
  description: 'Personal goals, wellness, relationships, finance & mindset collage',
  category: 'Lifestyle & Personal',
  headerColor: '#3f5e3b',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 80, 20, 230, 315, 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=500&q=80'))
    els.push(makeNote(boardId, 40, 215, 205, 50, '<strong>Look after my body</strong>', {
      backgroundColor: '#59503d', textColor: '#ffffff', textAlign: 'center', compact: true, zIndex: 2,
    }))
    els.push(makeLink(boardId, 20, 305, 225, 220,
      'https://www.amazon.com',
      'Amazon books: Be a Better Thought Leader',
      'Reading list & personal growth',
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=500&q=80', 2))

    els.push(makeImage(boardId, 325, 45, 165, 225, 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=500&q=80'))
    els.push(makeNote(boardId, 270, 290, 225, 50, '<strong>Cherish friends &amp; family</strong>', {
      backgroundColor: '#6f7c7c', textColor: '#ffffff', textAlign: 'center', compact: true, zIndex: 2,
    }))
    els.push(makeImage(boardId, 255, 360, 235, 275, 'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=500&q=80', {
      caption: 'Spend more quality time with Mum',
    }))

    els.push(makeImage(boardId, 485, 65, 225, 255, 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=500&q=80'))
    els.push(makeNote(boardId, 520, 25, 230, 50, '<strong>Do the things I love</strong>', {
      backgroundColor: '#3f5e3b', textColor: '#ffffff', textAlign: 'center', compact: true, zIndex: 2,
    }))
    els.push(makeLink(boardId, 505, 330, 175, 255,
      'https://www.westernwellness.com.au',
      'Hit $50,000 in my saver account',
      'Savings & financial milestone',
      'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=500&q=80', 2))

    els.push(makeImage(boardId, 710, 40, 155, 155, NEVER_COMPARE_SVG, { backgroundRemoved: true, zIndex: 3 }))
    els.push(makeImage(boardId, 710, 200, 165, 170, WILD_FREE_SVG, { zIndex: 2 }))
    els.push(makeImage(boardId, 645, 385, 185, 210, 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=500&q=80'))

    els.push(makeLink(boardId, 800, 65, 240, 265,
      'https://www.westernwellness.com.au',
      'Yoga Centre',
      'All meditation classes are open to beginners to experienced.',
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=500&q=80'))
    els.push(makeNote(boardId, 845, 40, 195, 50, '<strong>Build a stronger mind</strong>', {
      backgroundColor: '#aa7f55', textColor: '#ffffff', textAlign: 'center', compact: true, zIndex: 2,
    }))
    els.push(makeImage(boardId, 845, 355, 205, 170, 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=500&q=80'))

    return els
  },
}

// =====================================================================
// 2. Inspiration Board
// =====================================================================
export const inspirationBoardTemplate: BoardTemplate = {
  id: 'lifestyle-inspiration-board',
  title: 'Inspiration Board',
  description: 'Aesthetic photography, typography quotes & lifestyle mood collage',
  category: 'Lifestyle & Personal',
  headerColor: '#d97706',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 30, 90, 205, 195, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=500&q=80'))
    els.push(makeImage(boardId, 10, 300, 165, 130, DREAM_BIG_SVG))
    els.push(makeImage(boardId, 185, 20, 275, 210, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500&q=80'))
    els.push(makeImage(boardId, 185, 245, 265, 190, 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=500&q=80'))
    els.push(makeImage(boardId, 190, 450, 205, 135, 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=500&q=80'))

    els.push(makeImage(boardId, 465, 15, 205, 290, 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&q=80'))
    els.push(makeImage(boardId, 375, 315, 205, 185, 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=500&q=80', { zIndex: 2 }))
    els.push(makeImage(boardId, 545, 275, 265, 175, 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=500&q=80', { zIndex: 2 }))
    els.push(makeImage(boardId, 595, 465, 205, 135, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&q=80'))

    els.push(makeImage(boardId, 680, 65, 195, 250, 'https://images.unsplash.com/photo-1513519245088-02929401500b?w=500&q=80'))
    els.push(makeImage(boardId, 830, 45, 155, 155, TODAY_IS_YOUR_DAY_SVG, { zIndex: 2 }))
    els.push(makeImage(boardId, 830, 225, 170, 175, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&q=80'))

    return els
  },
}

// =====================================================================
// 3. Weekly Plan
// =====================================================================
export const weeklyPlanTemplate: BoardTemplate = {
  id: 'lifestyle-weekly-plan',
  title: 'Weekly Plan',
  description: 'Monday–Friday weekly planner with checklists, due dates & team boards',
  category: 'Lifestyle & Personal',
  headerColor: '#22c55e',
  iconName: 'Calendar',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const mon = makeColumn(boardId, 20, 25, 205, 560, 'Monday')
    els.push(mon)
    els.push(makeNote(boardId, 0, 0, 185, 50, '<p><strong>☕ Coffee first. Everything else later.</strong></p>', { parentId: mon.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 185, 110, 'Team catch up', [
      { id: 'wp-m1', text: 'Prep key updates', done: true },
      { id: 'wp-m2', text: 'Share work-in-progress for feedback', done: true },
    ], { parentId: mon.id, order: 1 }))
    els.push(makeTodo(boardId, 0, 0, 185, 130, 'Project planning', [
      { id: 'wp-m3', text: 'Finalize brief', done: true },
      { id: 'wp-m4', text: 'Share with the team', done: true },
      { id: 'wp-m5', text: 'Map out key tasks and timeline', done: true },
    ], { parentId: mon.id, order: 2 }))
    els.push(makeTodo(boardId, 0, 0, 185, 65, 'Personal', [
      { id: 'wp-m6', text: 'Dinner with family', done: true },
    ], { parentId: mon.id, order: 3 }))

    const tue = makeColumn(boardId, 240, 25, 205, 540, 'Tuesday')
    els.push(tue)
    els.push(makeTodo(boardId, 0, 0, 185, 165, 'Creative workshop / jam session', [
      { id: 'wp-tu1', text: 'Brainstorm ideas', done: false },
      { id: 'wp-tu2', text: 'Present early concepts', done: false },
      { id: 'wp-tu3', text: 'Assign follow-up actions', done: false, indent: 1 },
      { id: 'wp-tu4', text: 'Capture workshop notes', done: false, indent: 1 },
    ], { parentId: tue.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 185, 135, 'Brand development', [
      { id: 'wp-tu5', text: 'Start draft (script, layout, storyboard, etc.)', done: false },
      { id: 'wp-tu6', text: 'Review references & guidelines', done: false },
    ], { parentId: tue.id, order: 1 }))
    els.push(makeTodo(boardId, 0, 0, 185, 65, 'Evening', [
      { id: 'wp-tu7', text: 'Play tennis with Mich', done: false },
    ], { parentId: tue.id, order: 2 }))

    const wed = makeColumn(boardId, 460, 25, 205, 575, 'Wednesday')
    els.push(wed)
    els.push(makeTodo(boardId, 0, 0, 185, 165, 'Client/campaign work', [
      { id: 'wp-w1', text: 'Project kickoff', done: false },
      { id: 'wp-w2', text: 'Customer research', done: false, dueDate: '2027-07-08', tag: { label: 'Studio', color: '#ec4899' } },
      { id: 'wp-w3', text: 'Summarize insights', done: false },
    ], { parentId: wed.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 185, 165, 'Team showcase', [
      { id: 'wp-w4', text: 'Collect showcase examples', done: false },
      { id: 'wp-w5', text: 'Prepare slideshow of work', done: false },
      { id: 'wp-w6', text: 'Meeting', done: false, dueDate: '2027-07-22', dueTime: '10:30am' },
    ], { parentId: wed.id, order: 1 }))
    els.push(makeBoard(boardId, 0, 0, 185, 68, 'Team Weekly Showcase', '#f43f5e', 'sparkles', { parentId: wed.id, order: 2 }))

    const thu = makeColumn(boardId, 680, 25, 205, 505, 'Thursday')
    els.push(thu)
    els.push(makeTodo(boardId, 0, 0, 185, 165, 'Production day', [
      { id: 'wp-th1', text: 'Start production (design, edit, build)', done: false, tag: { label: 'Studio', color: '#ec4899' } },
      { id: 'wp-th2', text: 'Prepare supporting materials', done: false },
      { id: 'wp-th3', text: 'Organize assets & folders', done: false },
    ], { parentId: thu.id, order: 0 }))
    els.push(makeTodo(boardId, 0, 0, 185, 90, 'Lunch', [
      { id: 'wp-th4', text: 'Lunch with team leads 🍔', done: false, dueDate: '2027-07-23', dueTime: '8am' },
    ], { parentId: thu.id, order: 1 }))
    els.push(makeTodo(boardId, 0, 0, 185, 85, 'Holiday prep', [
      { id: 'wp-th5', text: 'Set up out-of-office or auto-replies for holiday', done: false },
    ], { parentId: thu.id, order: 2 }))

    const fri = makeColumn(boardId, 900, 25, 205, 445, 'Friday')
    els.push(fri)
    els.push(makeTodo(boardId, 0, 0, 185, 165, 'Weekly wrap-up & admin', [
      { id: 'wp-f1', text: 'Review completed work', done: false },
      { id: 'wp-f2', text: 'Share updates or deliverables', done: false },
      { id: 'wp-f3', text: 'Archive & organize files', done: false },
      { id: 'wp-f4', text: 'Plan work for next week', done: false },
    ], { parentId: fri.id, order: 0 }))
    els.push(makeBoard(boardId, 0, 0, 185, 68, 'Share Inspo Friday\'s', '#d1bd92', 'star', { parentId: fri.id, order: 1 }))
    els.push(makeNote(boardId, 0, 0, 185, 68, '<strong>Leave for vacation 🏝️</strong>', {
      backgroundColor: '#86efac', textAlign: 'center', compact: true, parentId: fri.id, order: 2,
    }))

    return els
  },
}

// =====================================================================
// 4. Fashion Storyboard
// =====================================================================
export const fashionStoryboardTemplate: BoardTemplate = {
  id: 'lifestyle-fashion-storyboard',
  title: 'Fashion Storyboard',
  description: 'Seasonal menswear & businesswear shoot storyboard and model specs',
  category: 'Lifestyle & Personal',
  headerColor: '#7aa0b3',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 20, 20, 285, 285, 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500&q=80'))
    els.push(makeNote(boardId, 95, 320, 210, 48, '<strong>Summer / Fall color story</strong>', { compact: true }))
    els.push(makeImage(boardId, 35, 385, 270, 260, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80'))

    els.push(makeImage(boardId, 320, 35, 195, 180, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80'))
    els.push(makeColor(boardId, 525, 100, 115, 115, '#7AA0B3', 'Bali Hai'))
    els.push(makeImage(boardId, 320, 230, 320, 390, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&q=80', {
      caption: 'Inspired by fall colors the shoot will showcase businesswear clothing. Transitioning from warm summer weather to crisp fall days. We should include clothing that suits this transition.',
    }))

    els.push(makeImage(boardId, 655, 15, 215, 255, 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&q=80'))
    els.push(makeNote(boardId, 885, 165, 125, 105,
      '<h4>Male models</h4><p>Age: 20 - 27<br/>Height: 6\' - 6\'3"<br/>Waist: 30" - 32"<br/>Top sizing: Medium</p>'))
    els.push(makeImage(boardId, 655, 285, 315, 295, 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=600&q=80'))

    return els
  },
}

// =====================================================================
// 5. Wedding Moodboard
// =====================================================================
export const weddingMoodboardTemplate: BoardTemplate = {
  id: 'lifestyle-wedding-moodboard',
  title: 'Wedding Moodboard',
  description: 'Ceremony, reception, florals, cake & Copper Rust color palette',
  category: 'Lifestyle & Personal',
  headerColor: '#975d4f',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeColor(boardId, 160, 130, 72, 72, '#2F312D', ''))
    els.push(makeColor(boardId, 82, 208, 72, 72, '#DFB6A5', ''))
    els.push(makeColor(boardId, 160, 208, 72, 72, '#6E786D', ''))

    els.push(makeImage(boardId, 30, 295, 200, 215, 'https://images.unsplash.com/photo-1519741497674-611481863552?w=500&q=80', { caption: 'Reception' }))
    els.push(makeImage(boardId, 245, 25, 220, 145, 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=500&q=80', { caption: 'Ceremony' }))
    els.push(makeImage(boardId, 245, 185, 220, 255, 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=500&q=80', { caption: 'Sally\'s farm' }))
    els.push(makeColor(boardId, 245, 455, 110, 150, '#975D4F', 'Copper Rust'))
    els.push(makeImage(boardId, 370, 455, 235, 150, 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=500&q=80', { caption: 'Sally\'s farm' }))

    els.push(makeImage(boardId, 480, 45, 315, 445, 'https://images.unsplash.com/photo-1519741497674-611481863552?w=600&q=80'))
    els.push(makeImage(boardId, 290, 215, 420, 120, THANK_YOU_SVG, { backgroundRemoved: true, zIndex: 3 }))

    els.push(makeImage(boardId, 810, 75, 220, 285, 'https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=500&q=80', { caption: 'Reception' }))
    els.push(makeImage(boardId, 765, 375, 220, 255, 'https://images.unsplash.com/photo-1513519245088-02929401500b?w=500&q=80', { caption: 'Reception', zIndex: 2 }))

    return els
  },
}

export const ALL_LIFESTYLE_TEMPLATES: BoardTemplate[] = [
  visionBoardTemplate,
  inspirationBoardTemplate,
  weeklyPlanTemplate,
  fashionStoryboardTemplate,
  weddingMoodboardTemplate,
]
