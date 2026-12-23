import type { CanvasElement, ElementType, ConnectorAnchor, ConnectorStyle, TodoTask } from '@/types/elements'
import type { Board } from '@/types/board'
import { generateId, layout, image } from './templateLayout.ts'
import { ALL_AGENCY_TEMPLATES } from './agencyTemplates.ts'
import { ALL_ARCHITECTURE_TEMPLATES } from './architectureTemplates.ts'
import { ALL_BRAND_STRATEGY_TEMPLATES } from './brandStrategyTemplates.ts'
import { ALL_CONTENT_CREATION_TEMPLATES } from './contentCreationTemplates.ts'
import { ALL_CRAFT_MAKERS_TEMPLATES } from './craftMakersTemplates.ts'
import { ALL_CREATIVE_DIRECTION_TEMPLATES } from './creativeDirectionTemplates.ts'
import { ALL_FASHION_DESIGN_TEMPLATES } from './fashionDesignTemplates.ts'
import { ALL_FILM_TV_TEMPLATES } from './filmTvTemplates.ts'
import { ALL_GAME_DESIGN_TEMPLATES } from './gameDesignTemplates.ts'
import { ALL_GRAPHIC_DESIGN_TEMPLATES } from './graphicDesignTemplates.ts'
import { ALL_ILLUSTRATION_TEMPLATES } from './illustrationTemplates.ts'
import { ALL_INTERIOR_DESIGN_TEMPLATES } from './interiorDesignTemplates.ts'
import { ALL_LIFESTYLE_TEMPLATES } from './lifestyleTemplates.ts'
import { ALL_LOGO_DESIGN_TEMPLATES } from './logoDesignTemplates.ts'
import { ALL_MANAGEMENT_STRATEGY_TEMPLATES } from './managementStrategyTemplates.ts'
import { ALL_MOODBOARDING_TEMPLATES } from './moodboardingTemplates.ts'
import { ALL_MOTION_DESIGN_TEMPLATES } from './motionDesignTemplates.ts'
import { ALL_PHOTOGRAPHY_TEMPLATES } from './photographyTemplates.ts'
import { ALL_PODCASTING_TEMPLATES } from './podcastingTemplates.ts'
import { ALL_PRODUCT_MANAGEMENT_TEMPLATES } from './productManagementTemplates.ts'
import { ALL_PRODUCTIVITY_TEMPLATES } from './productivityTemplates.ts'
import { ALL_UX_UI_TEMPLATES } from './uxUiTemplates.ts'
import { ALL_VISUAL_ART_TEMPLATES } from './visualArtTemplates.ts'
import { ALL_WEBSITE_DESIGN_TEMPLATES } from './websiteDesignTemplates.ts'
import { ALL_WRITING_TEMPLATES } from './writingTemplates.ts'
import { ALL_REMAINING_CATEGORY_TEMPLATES } from './additionalCategoryTemplates.ts'


export interface BoardTemplate {
  id: string
  title: string
  description: string
  category: string
  headerColor: string
  iconName: 'Layout' | 'Palette' | 'CheckSquare' | 'Network' | 'GitFork' | 'Calendar'
  generateContent: (newBoardId: string) => CanvasElement[]
  rawElements?: CanvasElement[]
}

/**
 * Board records for the boards a template places on a board (e.g. the
 * "Creative brief" card in UX Project Plan). Without a record the card
 * would open a board with no title, and cloud sync would reject its cards.
 */
export function childBoardRecords(elements: CanvasElement[], existing: Record<string, Board>, now = Date.now()): Board[] {
  const out: Board[] = []
  const seen = new Set<string>()
  for (const el of elements) {
    if (el.type !== 'board') continue
    const id = el.content.childBoardId
    if (!id || existing[id] || seen.has(id)) continue
    seen.add(id)
    const title = el.content.title || 'Untitled Board'
    out.push({
      id,
      title,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      parentId: el.boardId,
      createdAt: now,
      updatedAt: now,
    })
  }
  return out
}

// ---------------------------------------------------------------------------
// Small layout helper used by the templates below
// ---------------------------------------------------------------------------

/** White note with plain text, centred, sized to its box (flow diagrams) */
const boxNote = (text: string, extra: Record<string, unknown> = {}) => ({
  text: `<p>${text}</p>`,
  backgroundColor: '#ffffff',
  fontSize: 'small',
  textAlign: 'center',
  compact: true,
  textColor: '#4a5160',
  ...extra,
})

const URGENT = { label: 'Urgent', color: '#e8445a' }

/**
 * Registry of the built-in board templates, laid out after Milanote's own
 * starter boards.
 */
export const BOARD_TEMPLATES: BoardTemplate[] = [
  // 1. Empty Board
  {
    id: 'empty',
    title: 'Empty Board',
    description: 'A completely blank canvas ready for open exploration and freeform notes.',
    category: 'General',
    headerColor: '#1b2536',
    iconName: 'Layout',
    generateContent: () => [],
  },

  // 2. Moodboard: an overlapping collage of references, a palette and a typography board
  {
    id: 'moodboard',
    title: 'Moodboard',
    description: 'Visual direction, color palettes, curated references, and aesthetic inspiration.',
    category: 'Design',
    headerColor: '#d3abb4',
    iconName: 'Palette',
    generateContent: (boardId: string) => {
      const L = layout(boardId)
      L.add('image', 40, 210, 250, 340, image('/templates/mb-teal-circle.svg', 220, 300))
      L.add('image', 212, 118, 276, 276, image('/templates/mb-red-geometry.svg', 240, 240))
      L.add('image', 212, 408, 276, 206, image('/templates/mb-arches-poster.svg', 240, 180))
      L.add('note', 84, 132, 200, 64, {
        text: '<p>Cropped faces, geometric shapes, moody, bold, minimal, futuristic</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
        textColor: '#4a5160',
      })
      L.add('image', 504, 80, 248, 342, image('/templates/mb-dark-hood.svg', 215, 295))
      L.add('image', 504, 446, 248, 253, image('/templates/mb-spheres.svg', 215, 220))
      L.add('note', 468, 402, 240, 48, {
        text: '<p><strong>The Future Music Group</strong></p>',
        backgroundColor: '#d63b26',
        textColor: '#ffffff',
        textAlign: 'center',
        fontFamily: 'serif',
        fontSize: 'medium',
        compact: true,
      })
      L.add('color', 772, 96, 140, 112, { hex: '#B14135', name: 'Hollywood' })
      L.add('color', 772, 224, 140, 112, { hex: '#6A78AF', name: 'Chartreuse' })
      L.add('color', 772, 352, 140, 112, { hex: '#23252E', name: 'Shark' })
      const cover = L.add('image', 930, 88, 248, 345, image('/templates/mb-issue-cover.svg', 215, 300))
      const typography = L.boardTile(800, 566, 'Typography samples', 'type', '#4aaba0')
      L.add('image', 930, 452, 218, 115, image('/templates/mb-red-mark.svg', 190, 100))
      L.line(cover, typography, { from: 'bottom', to: 'right', path: 'curved' })
      return L.elements
    },
  },

  // 3. UX Project Plan: five stage columns with boards, a checklist and app mockups
  {
    id: 'ux-plan',
    title: 'UX Project Plan',
    description: 'Staged workflow spanning About the project, Inspiration, Development, Production, and Review.',
    category: 'Planning',
    headerColor: '#5882f8',
    iconName: 'CheckSquare',
    generateContent: (boardId: string) => {
      const L = layout(boardId)
      const W = 228
      const about = L.column(20, 90, W, 420, 'About the project')
      L.inColumn(about, 'todo', 160, {
        title: 'Next steps',
        tasks: [
          L.task('Project kickoff', { done: true }),
          L.task('Review wireframes'),
          L.task('Prototype development'),
          L.task('Review with client on Friday', { dueDate: '2019-12-20' }),
        ],
      })
      L.boardRow(about, 'Creative brief', 'file', '#7a9e9f')
      L.boardRow(about, 'Tasks', 'check', '#77749b')
      L.boardRow(about, 'Documents from client', 'folder', '#8fd694')

      const inspiration = L.column(270, 90, W, 190, 'Inspiration')
      L.boardRow(inspiration, 'Moodboard', 'layout', '#221616')
      L.inColumn(inspiration, 'file', 58, {
        fileName: 'Illustration.ai',
        mimeType: 'application/postscript',
        size: 638 * 1024,
      })

      const development = L.column(520, 90, W, 190, 'Development')
      L.boardRow(development, 'Ideas', 'lightbulb', '#5f8f50')
      L.boardRow(development, 'Work in progress', 'clock', '#f9b25e')

      const production = L.column(770, 90, W, 120, 'Production')
      L.boardRow(production, 'Design', 'pen', '#6f9aa0')

      L.column(1020, 90, W, 90, 'Review')

      L.add('image', 300, 330, 450, 338, image('/templates/ux-screens-dark.svg', 450, 338))
      L.add('image', 765, 330, 450, 338, image('/templates/ux-screens-light.svg', 450, 338))
      return L.elements
    },
  },

  // 4. Site Map: page hierarchy as icon boards joined by coloured lines
  {
    id: 'sitemap',
    title: 'Site Map',
    description: 'Visual website architecture diagram showing page hierarchy, navigation links, and flow.',
    category: 'Strategy',
    headerColor: '#8b5cf6',
    iconName: 'Network',
    generateContent: (boardId: string) => {
      const L = layout(boardId)
      const PURPLE = '#6a1bf2'
      const CYAN = '#4fd8e8'
      const ORANGE = '#ffa51f'
      const BLUE = '#84b4ff'
      const col = (cx: number) => cx - 65 // tiles are 130 wide; positions are centres

      const home = L.boardTile(col(440), 40, 'Home', 'home', PURPLE)
      const search = L.boardTile(col(80), 230, 'Search Results', 'search', '#f2483a')
      const artworks = L.boardTile(col(260), 230, 'Artworks', 'image', CYAN)
      const artists = L.boardTile(col(440), 230, 'Artists', 'list', ORANGE)
      const about = L.boardTile(col(620), 230, 'About', 'info', PURPLE)
      const account = L.boardTile(col(855), 230, 'My Account', 'settings', BLUE)

      const style1 = L.boardTile(col(260), 380, 'Style', 'brush', CYAN)
      const style2 = L.boardTile(col(440), 380, 'Style', 'list', ORANGE)
      const contact = L.boardTile(col(620), 380, 'Contact Us', 'phone', PURPLE)
      const buyer = L.boardTile(col(790), 380, 'Buyer', 'user', BLUE)
      const artist = L.boardTile(col(920), 380, 'Artist', 'user', BLUE)

      const priceList = L.add('document', col(260), 525, 130, 100, {
        title: 'Price list',
        html: '',
        appearance: 'icon',
        iconColor: CYAN,
      })
      const location = L.boardTile(col(440), 520, 'Location', 'list', ORANGE)
      const team = L.add('document', col(620), 525, 130, 100, {
        title: 'Team profiles',
        html: '',
        appearance: 'icon',
      })
      const featured = L.boardTile(col(440), 660, 'Featured', 'list', ORANGE)

      const note = L.add('note', 760, 545, 210, 110, {
        text: '<p>This is where customers can log in and check the status of their order, make payments and upload information.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
        textColor: '#4a5160',
      })

      const dark = { color: '#2e3440', path: 'curved' as const, from: 'bottom' as const, to: 'top' as const }
      L.line(home, search, { ...dark, from: 'left' })
      L.line(home, artworks, dark)
      L.line(home, artists, { ...dark, path: 'straight' })
      L.line(home, about, dark)
      L.line(home, account, { ...dark, from: 'right', dash: 'dashed', label: 'Log in', tag: true })

      const down = { from: 'bottom' as const, to: 'top' as const }
      L.line(artworks, style1, { ...down, color: '#1f9aa8' })
      L.line(style1, priceList, { ...down, color: '#1f9aa8', arrow: false })
      L.line(artists, style2, { ...down, color: '#f0a020' })
      L.line(style2, location, { ...down, color: '#f0a020', arrow: false })
      L.line(location, featured, { ...down, color: '#f0a020', arrow: false })
      L.line(about, contact, { ...down, color: PURPLE })
      L.line(contact, team, { ...down, color: PURPLE, arrow: false })
      L.line(account, buyer, { ...down, color: '#5b9bff' })
      L.line(account, artist, { ...down, color: '#5b9bff' })
      L.line(note, buyer, { from: 'top', to: 'bottom', dash: 'dashed', color: '#2e3440' })
      return L.elements
    },
  },

  // 5. User Flow Diagram: steps as boxes, labelled transitions, a branch to email and SMS
  {
    id: 'user-flow',
    title: 'User Flow Diagram',
    description: 'End-to-end interactive decision path with starting point, condition nodes, and actions.',
    category: 'Strategy',
    headerColor: '#10b981',
    iconName: 'GitFork',
    generateContent: (boardId: string) => {
      const L = layout(boardId)
      const BW = 200
      const BH = 62
      const box = (x: number, y: number, text: string, extra: Record<string, unknown> = {}, h = BH) =>
        L.add('note', x, y, BW, h, boxNote(text, extra))

      const home = box(20, 60, 'Home page')
      const shop = box(800, 60, 'Shop by category')
      const detail = box(800, 215, 'Artwork detail page')
      const buy = box(410, 215, 'Buy artwork')
      const register = box(20, 215, 'Register')
      const name = box(20, 370, 'Enter name &amp; email')
      const payment = box(20, 525, 'Enter payment details')
      const profile = box(410, 525, 'Create a profile')
      const sms = box(800, 510, 'Text message with temporary password', {
        backgroundColor: '#5b85f7',
        textColor: '#ffffff',
      }, 82)
      const welcome = box(20, 690, 'Welcome to ArtHub email', {
        backgroundColor: '#3dbb82',
        textColor: '#ffffff',
      }, 82)
      const phone = L.add('image', 866, 350, 70, 70, { ...image('/templates/uf-phone-message.svg', 64, 64), isExample: false })

      const step = { tag: true }
      L.line(home, shop, { ...step, from: 'right', to: 'left', label: 'Explore artists' })
      L.line(shop, detail, { ...step, from: 'bottom', to: 'top', label: 'Clicks on genre' })
      L.line(detail, buy, { ...step, from: 'left', to: 'right', label: 'Clicks on artwork' })
      L.line(buy, register, { ...step, from: 'left', to: 'right', label: 'Taken to signup' })
      L.line(register, name, { ...step, from: 'bottom', to: 'top', label: 'Step 1' })
      L.line(name, payment, { ...step, from: 'bottom', to: 'top', label: 'Step 2' })
      L.line(payment, profile, { from: 'right', to: 'left' })
      L.line(payment, welcome, { ...step, from: 'bottom', to: 'top', color: '#3dbb82', label: 'Automated email' })
      L.line(welcome, profile, { ...step, from: 'right', to: 'bottom', path: 'curved', color: '#3dbb82', label: 'Link to site' })
      L.line(profile, sms, { ...step, from: 'right', to: 'left', dash: 'dashed', color: '#5b85f7', label: 'Recover account' })
      L.line(sms, phone, { from: 'top', to: 'bottom', dash: 'dashed', color: '#5b85f7' })
      return L.elements
    },
  },

  // 6. Weekly Plan: Monday to Friday columns of checklists, reminders and boards
  {
    id: 'weekly-plan',
    title: 'Weekly Plan',
    description: 'Day-by-day task columns from Monday to Friday with actionable to-dos and priority goals.',
    category: 'Planning',
    headerColor: '#f59e0b',
    iconName: 'Calendar',
    generateContent: (boardId: string) => {
      const L = layout(boardId)
      const W = 228
      const X = (i: number) => 20 + i * 250
      const T = L.task

      const mon = L.column(X(0), 40, W, 400, 'Monday')
      L.inColumn(mon, 'note', 60, {
        text: '<p><strong>☕ Coffee first. Everything else later.</strong></p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
        compact: true,
      })
      L.inColumn(mon, 'todo', 110, {
        title: 'Team catch-up',
        tasks: [T('Prep key updates', { done: true }), T('Share work-in-progress for feedback', { done: true })],
      })
      L.inColumn(mon, 'todo', 130, {
        title: 'Project planning',
        tasks: [
          T('Finalize brief', { done: true }),
          T('Share with the team', { done: true }),
          T('Map out key tasks and timeline', { done: true }),
        ],
      })
      L.inColumn(mon, 'todo', 50, { title: '', hideTitle: true, tasks: [T('Dinner with family', { done: true })] })

      const tue = L.column(X(1), 40, W, 400, 'Tuesday')
      L.inColumn(tue, 'todo', 150, {
        title: 'Creative workshop / jam session',
        tasks: [
          T('Brainstorm ideas'),
          T('Present early concepts'),
          T('Assign follow-up actions', { indent: 1 }),
          T('Capture workshop notes', { indent: 1 }),
        ],
      })
      L.inColumn(tue, 'todo', 110, {
        title: 'Brand development',
        tasks: [T('Start draft (script, layout, storyboard, etc.)'), T('Review references & guidelines')],
      })
      L.inColumn(tue, 'todo', 50, { title: '', hideTitle: true, tasks: [T('Play tennis with Mich')] })

      const wed = L.column(X(2), 40, W, 420, 'Wednesday')
      L.inColumn(wed, 'todo', 140, {
        title: 'Client/campaign work',
        tasks: [
          T('Project kickoff'),
          T('Customer research', { dueDate: '2027-07-08', reminder: true, tag: URGENT }),
          T('Summarize insights'),
        ],
      })
      L.inColumn(wed, 'todo', 140, {
        title: 'Team showcase',
        tasks: [
          T('Collect showcase examples'),
          T('Prepare slideshow of work'),
          T('Meeting', { dueDate: '2027-07-22', dueTime: '10:30am', reminder: true }),
        ],
      })
      L.boardRow(wed, 'Team Weekly Showcase', 'hand', '#f0436e')

      const thu = L.column(X(3), 40, W, 380, 'Thursday')
      L.inColumn(thu, 'todo', 130, {
        title: 'Production day',
        tasks: [
          T('Start production (design, edit, build)', { tag: URGENT }),
          T('Prepare supporting materials'),
          T('Organize assets & folders'),
        ],
      })
      L.inColumn(thu, 'todo', 70, {
        title: '',
        hideTitle: true,
        tasks: [T('Lunch with team leads 🍱', { dueDate: '2027-07-23', dueTime: '8am', reminder: true })],
      })
      L.inColumn(thu, 'todo', 60, {
        title: '',
        hideTitle: true,
        tasks: [T('Set up out-of-office or auto-replies for holiday')],
      })

      const fri = L.column(X(4), 40, W, 360, 'Friday')
      L.inColumn(fri, 'todo', 140, {
        title: 'Weekly wrap-up & admin',
        tasks: [
          T('Review completed work'),
          T('Share updates or deliverables'),
          T('Archive & organize files'),
          T('Plan work for next week'),
        ],
      })
      L.boardRow(fri, "Share Inspo Friday's", 'sparkles', '#d9c08a')
      L.inColumn(fri, 'note', 50, {
        text: '<p><strong>Leave for vacation 🏝️</strong></p>',
        backgroundColor: '#86ee86',
        textAlign: 'center',
        fontSize: 'small',
        compact: true,
      })
      return L.elements
    },
  },
]

/**
 * Removes a template's example content and keeps its structure, for
 * "Keep example content" switched off:
 *  - columns keep their headings; the example cards inside them go
 *  - free-standing notes stay as empty boxes (the layout of a site map or
 *    flow diagram is the structure), with their colour
 *  - example links, images, to-dos and drawings go
 *  - connectors stay only when both of their ends stay
 */
export function stripExampleContent(elements: CanvasElement[]): CanvasElement[] {
  const kept: CanvasElement[] = []
  for (const el of elements) {
    // 1. Skip sample images and example mockups. An image marked
    //    isExample: false is part of the diagram itself (e.g. the phone icon
    //    in User Flow) and stays.
    const isExample = (el.content as { isExample?: boolean })?.isExample
    if ((el.type === 'image' && isExample !== false) || isExample === true) {
      continue
    }
    // 2. Skip example links and example files
    if (el.type === 'link' || el.type === 'file') {
      continue
    }
    // 3. Columns and boards (both standalone and inside columns) are kept
    if (el.type === 'column' || el.type === 'board') {
      kept.push({ ...el })
    } else if (el.type === 'todo') {
      // Todo kept, but tasks reset to clean placeholders "Add a task..." as in Image 3
      kept.push({
        ...el,
        content: {
          ...el.content,
          tasks: [
            { id: generateId('t'), text: 'Add a task...', done: false },
            { id: generateId('t'), text: 'Add a task...', done: false },
            { id: generateId('t'), text: 'Add a task...', done: false },
          ],
        },
      })
    } else if (el.type === 'note') {
      // Note kept, but text cleared
      const { json: _json, ...content } = el.content
      kept.push({ ...el, content: { ...content, text: '' } })
    } else {
      kept.push({ ...el })
    }
  }
  const keptIds = new Set(kept.map((e) => e.id))
  return kept.filter(
    (el) => el.type !== 'line' || (keptIds.has(el.content.sourceId) && keptIds.has(el.content.targetId))
  )
}

export interface TemplateCategoryDef {
  name: string
  count: number
}

export const TEMPLATE_CATEGORIES: TemplateCategoryDef[] = [
  { name: 'Agencies', count: 9 },
  { name: 'Architecture', count: 5 },
  { name: 'Brand Strategy', count: 9 },
  { name: 'Content Creation', count: 7 },
  { name: 'Craft & Makers', count: 5 },
  { name: 'Creative Direction', count: 5 },
  { name: 'Fashion Design', count: 5 },
  { name: 'Film / TV', count: 9 },
  { name: 'Game Design', count: 12 },
  { name: 'Graphic Design', count: 8 },
  { name: 'Illustration', count: 3 },
  { name: 'Interior Design', count: 4 },
  { name: 'Lifestyle & Personal', count: 5 },
  { name: 'Logo Design', count: 7 },
  { name: 'Management & Strategy', count: 4 },
  { name: 'Marketing Campaign', count: 9 },
  { name: 'Marketing Strategy', count: 4 },
  { name: 'Moodboarding', count: 7 },
  { name: 'Motion Design', count: 6 },
  { name: 'Photography', count: 9 },
  { name: 'Podcasting', count: 6 },
  { name: 'Product Management', count: 6 },
  { name: 'Productivity', count: 5 },
  { name: 'Renovation & DIY', count: 4 },
  { name: 'Software Development', count: 4 },
  { name: 'Startups', count: 5 },
  { name: 'Students', count: 5 },
  { name: 'UX/UI/Product Design', count: 14 },
  { name: 'Visual Art', count: 5 },
  { name: 'Website Design', count: 8 },
  { name: 'Writing', count: 11 },
]

function makeCategoryTemplate(
  id: string,
  title: string,
  description: string,
  category: string,
  headerColor: string,
  items: Array<{ title: string; color?: string; text?: string; tasks?: Array<{ id: string; text: string; done: boolean }> }>
): BoardTemplate {
  return {
    id,
    title,
    description,
    category,
    headerColor,
    iconName: 'Layout',
    generateContent: (newBoardId: string) => {
      const now = Date.now()
      const elements: CanvasElement[] = []
      items.forEach((item, idx) => {
        const col = idx % 3
        const row = Math.floor(idx / 3)
        const x = 80 + col * 280
        const y = 80 + row * 220
        if (item.tasks) {
          elements.push({
            id: generateId('todo'),
            boardId: newBoardId,
            type: 'todo',
            parentId: null,
            x,
            y,
            width: 250,
            height: 180,
            zIndex: 1,
            createdAt: now,
            updatedAt: now,
            content: {
              title: item.title,
              tasks: item.tasks,
            },
          })
        } else {
          elements.push({
            id: generateId('note'),
            boardId: newBoardId,
            type: 'note',
            parentId: null,
            x,
            y,
            width: 250,
            height: 160,
            zIndex: 1,
            createdAt: now,
            updatedAt: now,
            content: {
              text: `<h3>${item.title}</h3><p>${item.text || ''}</p>`,
              backgroundColor: item.color || '#ffffff',
              fontSize: 'medium',
            },
          })
        }
      })
      return elements
    },
  }
}

export const ADDITIONAL_GALLERY_TEMPLATES: BoardTemplate[] = [
  // Agencies (9 complete templates matching official Milanote agency workflows)
  ...ALL_AGENCY_TEMPLATES,

  // Architecture (5 complete templates matching official Milanote architecture workflows)
  ...ALL_ARCHITECTURE_TEMPLATES,

  // Brand Strategy (9 complete templates matching official Milanote brand strategy workflows)
  ...ALL_BRAND_STRATEGY_TEMPLATES,

  // Content Creation (7 complete templates matching official Milanote content creation workflows)
  ...ALL_CONTENT_CREATION_TEMPLATES,

  // Craft & Makers (5 complete templates matching official Milanote craft & makers workflows)
  ...ALL_CRAFT_MAKERS_TEMPLATES,

  // Creative Direction (5 complete templates matching official Milanote creative direction workflows)
  ...ALL_CREATIVE_DIRECTION_TEMPLATES,

  // Fashion Design (5 complete templates matching official Milanote fashion design workflows)
  ...ALL_FASHION_DESIGN_TEMPLATES,

  // Film / TV (9 complete templates matching official Milanote film & TV workflows)
  ...ALL_FILM_TV_TEMPLATES,

  // Game Design (12 complete templates matching official Milanote game design workflows)
  ...ALL_GAME_DESIGN_TEMPLATES,

  // Graphic Design (8 complete templates matching official Milanote graphic design workflows)
  ...ALL_GRAPHIC_DESIGN_TEMPLATES,

  // Illustration (3 complete templates matching official Milanote illustration workflows)
  ...ALL_ILLUSTRATION_TEMPLATES,

  // Interior Design (4 complete templates matching official Milanote interior design workflows)
  ...ALL_INTERIOR_DESIGN_TEMPLATES,

  // Lifestyle & Personal (5 complete templates matching official Milanote lifestyle workflows)
  ...ALL_LIFESTYLE_TEMPLATES,

  // Logo Design (7 complete templates matching official Milanote logo design workflows)
  ...ALL_LOGO_DESIGN_TEMPLATES,

  // Management & Strategy (4 complete templates matching official Milanote strategy workflows)
  ...ALL_MANAGEMENT_STRATEGY_TEMPLATES,

  // Moodboarding (7 complete templates matching official Milanote moodboarding workflows)
  ...ALL_MOODBOARDING_TEMPLATES,

  // Motion Design (6 complete templates matching official Milanote motion design workflows)
  ...ALL_MOTION_DESIGN_TEMPLATES,

  // Photography (9 complete templates matching official Milanote photography workflows)
  ...ALL_PHOTOGRAPHY_TEMPLATES,

  // Podcasting (6 complete templates matching official Milanote podcasting workflows)
  ...ALL_PODCASTING_TEMPLATES,

  // Product Management (6 complete templates matching official Milanote product management workflows)
  ...ALL_PRODUCT_MANAGEMENT_TEMPLATES,

  // Productivity (5 complete templates matching official Milanote productivity workflows)
  ...ALL_PRODUCTIVITY_TEMPLATES,

  // UX/UI/Product Design (14 complete templates matching official Milanote UX/UI workflows)
  ...ALL_UX_UI_TEMPLATES,

  // Visual Art (5 complete templates: Art Project Plan, Art Brief, Art Research, Art Brainstorm, Art Moodboard)
  ...ALL_VISUAL_ART_TEMPLATES,

  // Website Design (8 complete templates: Website Project Plan, Website Brief, Customer Persona, Website Moodboard, Site Map, Content Plan, Website Brainstorm, User Flow Diagram)
  ...ALL_WEBSITE_DESIGN_TEMPLATES,

  // Writing (11 complete templates: Novel Plan, Character Profile, Story Outline, World Building, Character Relationship Map, Novel Moodboard, Three Act Structure, Story Map, Research, Story Brainstorm, Novel Marketing Plan)
  ...ALL_WRITING_TEMPLATES,

  // Remaining Milanote categories (Writing, Startups, etc.)
  ...ALL_REMAINING_CATEGORY_TEMPLATES,
]

export const ALL_GALLERY_TEMPLATES: BoardTemplate[] = [
  ...BOARD_TEMPLATES,
  ...ADDITIONAL_GALLERY_TEMPLATES,
]

