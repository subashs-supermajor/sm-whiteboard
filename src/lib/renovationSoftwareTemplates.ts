import type { CanvasElement, LineElement } from '@/types/elements'
import type { BoardTemplate } from './boardTemplates'
import { layout, image } from './templateLayout.ts'

const R = '/templates/reno/'
const D = '/templates/dev/'

const photo = (url: string, w: number, h: number, caption = '') => ({
  ...image(url, w, h),
  ...(caption ? { caption, showCaption: true } : {}),
})

const note = (html: string, extra: Record<string, unknown> = {}) => ({
  text: html,
  backgroundColor: '#ffffff',
  fontSize: 'small',
  ...extra,
})

const list = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`

const titled = (title: string, body: string) => `<p><strong>${title}</strong></p>${body}`

const link = (url: string, title: string, description: string, imageUrl?: string) => ({
  url,
  title,
  description,
  domain: new URL(url).hostname.replace(/^www\./, ''),
  status: 'success',
  ...(imageUrl ? { imageUrl } : {}),
})

/** Moves the latest connector's curve, so two lines between the same cards stay apart */
function bendLast(elements: CanvasElement[], dy: number) {
  const last = elements[elements.length - 1] as LineElement
  last.content.bendOffset = { dx: 0, dy }
}

const VOLUME_ICONS_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 170" fill="none" stroke="#8b8f96" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><rect width="300" height="170" fill="#ffffff" stroke="none"/>
<g transform="translate(14 22)"><path d="M10 22h12l16-14v54L22 48H10z" fill="#8b8f96"/><path d="M48 24a14 14 0 0 1 0 22M56 14a28 28 0 0 1 0 42"/></g>
<g transform="translate(86 22)"><path d="M10 22h12l16-14v54L22 48H10z" fill="#8b8f96"/><path d="M48 24a14 14 0 0 1 0 22"/></g>
<g transform="translate(150 22)"><path d="M10 22h12l16-14v54L22 48H10z" fill="#8b8f96"/><path d="M48 26l18 18M66 26L48 44"/></g>
<path d="M232 30v40l30-20z" fill="#8b8f96"/><path d="M276 30v40M290 30v40"/>
<g transform="translate(14 98)"><path d="M10 22h12l16-14v54L22 48H10z" fill="#8b8f96"/><path d="M48 24a14 14 0 0 1 0 22M56 14a28 28 0 0 1 0 42"/></g>
<g transform="translate(86 98)"><path d="M10 22h12l16-14v54L22 48H10z" fill="#8b8f96"/><path d="M48 26l18 18M66 26L48 44"/></g>
<g transform="translate(150 98)"><path d="M10 22h12l16-14v54L22 48H10z" fill="#8b8f96"/><path d="M48 24a14 14 0 0 1 0 22"/></g>
<path d="M232 106v40l30-20z" fill="#8b8f96"/><path d="M276 106v40M290 106v40"/></svg>`)}`

// ---------------------------------------------------------------------------
// Renovation & DIY
// ---------------------------------------------------------------------------

export const renovationProjectPlanTemplate: BoardTemplate = {
  id: 'reno-project-plan',
  title: 'Renovation Project Plan',
  description: 'Brief, moodboards, floorplan and to-dos for a home renovation',
  category: 'Renovation & DIY',
  headerColor: '#b08968',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const reno = L.column(16, 26, 250, 470, 'Renovation')
    L.inColumn(reno, 'image', 152, photo(`${R}stair-room.jpg`, 296, 196))
    L.boardRow(reno, 'Requirements Brief', 'file', '#9fb3bd')
    L.inColumn(
      reno,
      'note',
      190,
      note(
        titled(
          'Objectives',
          list([
            "Emphasis the homes existing historical coastal architecture",
            'Sustainable building materials with a 6-star energy rated and approved',
            'The home must adapt as the family grows and their needs change',
          ])
        )
      )
    )
    L.add(
      'note',
      16,
      520,
      250,
      96,
      note('<p><strong>Sonia</strong> · 25 July 2025</p><p>@Broc can you please check the council permits for the building?</p>', {
        backgroundColor: '#f4f6fb',
      })
    )

    const design = L.column(288, 26, 250, 400, 'Design & construction')
    L.boardRow(design, '1. Livingroom Moodboard', 'layout', '#a88b6a')
    L.boardRow(design, '2. Study Moodboard', 'image', '#4f7cf5')
    L.boardRow(design, '3. Kitchen moodboard', 'lightbulb', '#f2896a')
    L.inColumn(design, 'note', 44, note('<p><strong>Things to buy</strong></p>', { textAlign: 'center', compact: true }))
    L.boardRow(design, 'Materials checklist', 'check', '#c4c7cc')

    L.add('todo', 288, 470, 250, 150, {
      title: 'Things to do',
      tasks: [
        L.task('Add more power outlets', { done: true }),
        L.task('Remeasure all walls and floorspace'),
        L.task('Make moodboards of possible color combinations', { dueDate: '2025-08-20' }),
      ],
    })

    const plan = L.add('image', 560, 26, 460, 475, photo(`${R}floorplan.jpg`, 548, 566, 'House floorplan'))
    const desk = L.add('image', 1050, 30, 150, 145, photo(`${R}feature-desk-photo.jpg`, 182, 176, 'Bright feature desk'))
    L.add('color', 1046, 218, 98, 120, { hex: '#5D93A6', name: 'Horizon' })
    L.add('color', 1152, 218, 98, 120, { hex: '#E9DCC2', name: 'Birchwood' })
    const display = L.add('image', 1050, 388, 150, 106, photo(`${R}floating-display.jpg`, 182, 128, 'Floating display unit'))
    const kitchen = L.add('image', 745, 515, 230, 158, photo(`${R}kitchen-inspiration.jpg`, 288, 198, 'Kitchen inspiration'))

    L.line(plan, desk, { from: 'right', to: 'left', color: '#8a8f98' })
    L.line(plan, display, { from: 'right', to: 'left', color: '#8a8f98' })
    L.line(kitchen, plan, { from: 'top', to: 'bottom', color: '#8a8f98' })
    return L.elements
  },
}

export const renovationDesignBriefTemplate: BoardTemplate = {
  id: 'reno-design-brief',
  title: 'Renovation Design Brief',
  description: 'Goals, look and feel, deliverables and budget for a renovation',
  category: 'Renovation & DIY',
  headerColor: '#e07a5f',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const about = L.column(10, 14, 300, 520, 'About')
    L.inColumn(about, 'image', 236, photo(`${R}pink-kitchen.jpg`, 370, 312))
    L.inColumn(about, 'file', 60, { fileName: 'Dimensional drawings.pdf', mimeType: 'application/pdf', size: 348 * 1024 })
    L.inColumn(
      about,
      'note',
      160,
      note(
        titled(
          'Color Pop Home',
          "<p>This year we'll embark on a full house renovation. Our bedroom has already been completed so we'd like to do the living, study and kitchen next.</p>"
        )
      )
    )

    const background = L.column(340, 14, 310, 430, 'Background')
    L.inColumn(
      background,
      'note',
      230,
      note(
        titled(
          'Why?',
          list([
            'Reflect our Nordic heritage with bold colours and warm wood tones',
            'We have a limited budget of $40,000 and need to do most of it ourselves',
            "Our parents are coming to stay for the Christmas holidays and we'd like all 3 rooms completed",
          ])
        )
      )
    )
    L.inColumn(background, 'note', 140, note(titled('Look and feel', list(['Scandinavian', 'Bright colors', 'Cosy and inviting']))))

    L.add('todo', 340, 500, 310, 190, {
      title: 'Need to buy this week',
      tasks: [
        L.task('Drill and bits'),
        L.task('Table circular saw'),
        L.task('Measuring tapes'),
        L.task('Samples from Shermans Paints'),
        L.task('Sanding blocks & electric sander'),
      ],
    })

    const deliver = L.column(672, 14, 310, 330, 'Deliverables & cost')
    L.inColumn(
      deliver,
      'note',
      260,
      note(
        titled(
          'What we need',
          list([
            'Living room with comfortable space to seat 8 people. Utilizing the porch as an extension of the space.',
            'Home office for 2 people (1 freelancer) and space for a client to visit and work with us',
            'Kitchen with modern appliances and room to expand a dining table to 8 people',
          ])
        )
      )
    )
    L.add('note', 672, 362, 310, 44, note('<p><strong>Budget</strong></p>', { textAlign: 'center', compact: true }))
    L.add('table', 672, 412, 310, 240, {
      headerRow: true,
      rows: [
        ['Room', 'Price'],
        ['Living', '$11,000.00'],
        ['Study', '$8,000.00'],
        ['Kitchen', '$13,000.00'],
        ['Furniture', '$5,000.00'],
        ['Materials', '$2,000.00'],
        ['Total', '$39,000.00'],
      ],
    })

    L.add('image', 1012, 14, 350, 465, photo(`${R}dining-room.jpg`, 434, 576, 'Nice square, simple lines'))
    const fern = L.add('color', 1188, 548, 176, 128, { hex: '#478443', name: 'Fern Green' })
    const chair = L.add('image', 1386, 14, 276, 367, photo(`${R}orange-chair.jpg`, 346, 460))
    const sink = L.add('image', 1386, 404, 230, 169, photo(`${R}tiled-sink.jpg`, 278, 204))

    L.line(fern, sink, { from: 'right', to: 'left', color: '#2e3440' })
    L.line(sink, chair, { from: 'top', to: 'bottom', color: '#2e3440', path: 'curved', label: 'Contrasted colors', tag: true })
    return L.elements
  },
}

export const renovationMoodboardTemplate: BoardTemplate = {
  id: 'reno-moodboard',
  title: 'Renovation Moodboard',
  description: 'Collage of furniture, colours and finishes for a room makeover',
  category: 'Renovation & DIY',
  headerColor: '#ff5339',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const L = layout(boardId)

    L.add('image', 105, 36, 290, 256, photo(`${R}plant-shelf.jpg`, 344, 304))
    L.add('color', 372, 98, 150, 160, { hex: '#FF5339', name: 'Sunset Orange' })
    const shelves = L.add('image', 555, 28, 232, 437, photo(`${R}wall-shelves.jpg`, 310, 584))
    L.add('image', 806, 38, 146, 200, photo(`${R}display-trolley.jpg`, 194, 266))
    const label = L.add('note', 966, 106, 180, 58, note('<p>Display shelves</p>', { compact: true }))
    L.add('image', 1161, 14, 205, 274, photo(`${R}wall-sculpture.jpg`, 274, 366, 'Wall sculptures'))
    L.add('image', 806, 255, 88, 240, photo(`${R}blue-cupboard.jpg`, 118, 320))
    const kitchen = L.add('image', 1030, 300, 290, 336, photo(`${R}blue-kitchen.jpg`, 382, 442))
    L.add(
      'link',
      28,
      408,
      292,
      300,
      link(
        'https://grandfathersaxe.com.au/collections/chairs',
        'Vintage IKEA "Winnie" Chair',
        'This chair is made with an upholstered laminated ply shell on top of a bright beech frame.',
        `${R}red-chair.jpg`
      )
    )
    L.add('color', 348, 522, 170, 135, { hex: '#3B4B9B', name: 'Cobalt' })
    L.add('image', 573, 486, 300, 174, photo(`${R}orange-desk.jpg`, 400, 232, 'Feature desk'))
    const doors = L.add('image', 893, 435, 132, 198, photo(`${R}plywood-doors.jpg`, 176, 264))

    L.line(label, shelves, { from: 'left', to: 'right', color: '#8a8f98' })
    L.line(doors, kitchen, { from: 'right', to: 'left', color: '#2e3440' })
    return L.elements
  },
}

export const renovationMaterialsListTemplate: BoardTemplate = {
  id: 'reno-materials-list',
  title: 'Renovation Materials List',
  description: 'Tools, hardware and furniture to buy, with links and samples',
  category: 'Renovation & DIY',
  headerColor: '#c8a26b',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const tools = L.column(14, 16, 310, 400, 'Tools list')
    L.inColumn(tools, 'todo', 175, {
      title: 'Tools needed',
      tasks: [
        L.task('Drill and bits'),
        L.task('Cordless screwdriver'),
        L.task('2 x Measuring tapes'),
        L.task('Paintbrush and rollers'),
        L.task('Sanding block or electric sander'),
      ],
    })
    L.inColumn(
      tools,
      'link',
      150,
      link(
        'https://www.ryobitools.com/products/table-saw-kit',
        '18V ONE+ Brushless table saw kit',
        'Combines a powerful brushless motor, advanced electronics, and High Performance lithium-ion batteries'
      )
    )

    const materials = L.column(346, 16, 310, 560, 'Materials')
    L.inColumn(materials, 'todo', 245, {
      title: 'Hardware',
      tasks: [
        L.task('Gorilla 236ml Wood Glue'),
        L.task('6 x 8" treated pine plants'),
        L.task('Pearl White paint'),
        L.task('Brown Stone paint'),
        L.task('birchwood timber top 2600mm x 670mm x 750mm'),
        L.task('2 x 4" treated pine (20 pieces)'),
        L.task('4 tubs of premix plaster'),
      ],
    })
    L.inColumn(
      materials,
      'link',
      260,
      link(
        'https://www.bord.com.au/products/birch-plywood',
        'B/BB Birch Plywood',
        'B/BB Birch Plywood is a high-quality panel made from thin sheets of birch veneer bonded together with a strong adhesive.',
        `${R}birch-plywood.jpg`
      )
    )

    const furniture = L.column(678, 16, 310, 440, 'Furniture & fittings')
    L.inColumn(furniture, 'todo', 175, {
      title: 'Furniture & fittings',
      hideTitle: true,
      tasks: [
        L.task('Sofa Set'),
        L.task('Entertainment Unit'),
        L.task('3 x Office Chairs'),
        L.task('Dining Table and Chairs'),
        L.task('Kitchen Cabinets'),
        L.task('Lighting Fixtures'),
      ],
    })
    L.inColumn(
      furniture,
      'link',
      170,
      link(
        'https://www.ikea.com/au/en/p/tomthult-bracket-white',
        'TOMTHULT Bracket - white 18x24 cm',
        'You can use TOMTHULT brackets throughout the home and with different decor styles thanks to its clean and simple design.'
      )
    )

    L.add('image', 1018, 16, 310, 219, photo(`${R}office-sketch.jpg`, 380, 268, 'Office concept sketch'))
    const chair = L.add(
      'link',
      1262,
      238,
      300,
      270,
      link(
        'https://grandfathersaxe.com.au/collections/chairs',
        'Vintage IKEA "Winnie" Chair',
        'This chair is made with an upholstered laminated ply shell on top of a bright beech frame.',
        `${R}winnie-chair.jpg`
      )
    )
    const green = L.add('image', 1018, 500, 100, 168, photo(`${R}fabric-green.jpg`, 104, 174))
    L.add('image', 1140, 540, 160, 132, photo(`${R}fabric-brown.jpg`, 172, 142))

    L.line(chair, green, { from: 'left', to: 'right', color: '#2e3440' })
    return L.elements
  },
}

// ---------------------------------------------------------------------------
// Software Development
// ---------------------------------------------------------------------------

const TAG_BROC = { label: '@Broc', color: '#3b82f6' }
const TAG_SONIA = { label: '@Sonia E', color: '#3b82f6' }

export const agileTaskBoardTemplate: BoardTemplate = {
  id: 'dev-agile-task-board',
  title: 'Agile Task Board',
  description: 'To do, in progress, in review and completed columns for a sprint',
  category: 'Software Development',
  headerColor: '#a855c7',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const todo = L.column(12, 10, 330, 640, 'To do')
    L.inColumn(todo, 'todo', 250, {
      title: 'New UI styling',
      tasks: ['Suggestions', 'New Task', 'Element padding', 'Paragraph spacing', 'Commenting', 'Downgrading options', 'Popup styles'].map((t) =>
        L.task(t)
      ),
    })
    L.boardRow(todo, 'New UI Design', 'settings', '#a855c7')
    L.boardRow(todo, 'On-boarding V2', 'sparkles', '#b6b8bd')
    L.boardRow(todo, 'Shortcuts', 'rocket', '#b6b8bd')
    L.boardRow(todo, 'Team payments', 'list', '#b6b8bd')
    L.boardRow(todo, 'Later', 'clock', '#f25f5c')

    const progress = L.column(385, 10, 330, 700, 'In progress')
    L.inColumn(progress, 'todo', 190, {
      title: 'Bug fixes',
      tasks: [
        L.task('Switch account not refreshing', { tag: TAG_BROC }),
        L.task('Notifications icon formatting', { done: true, tag: TAG_SONIA }),
        L.task('Text editing in Firefox', { tag: TAG_BROC }),
      ],
    })
    L.inColumn(progress, 'todo', 130, {
      title: 'Navigation updates',
      tasks: [L.task('Top navigation', { done: true }), L.task('Toolbar'), L.task('Popups')],
    })
    L.inColumn(progress, 'image', 300, photo(`${D}email-icon.jpg`, 452, 446, 'Update email icon'))

    const review = L.column(758, 10, 330, 420, 'In review')
    L.inColumn(review, 'todo', 150, {
      title: 'Update payment option',
      tasks: [L.task('Payment screen (Teams)', { tag: TAG_SONIA }), L.task('Payment screen (Individuals)', { tag: TAG_BROC })],
    })
    L.inColumn(review, 'image', 200, photo(VOLUME_ICONS_SVG, 300, 170, 'Update volume control icons'))

    const done = L.column(1131, 10, 330, 640, 'Completed')
    L.inColumn(done, 'todo', 150, {
      title: 'Link options',
      tasks: ['Regular URLs', 'Images', 'Videos', 'Live embeds'].map((t) => L.task(t, { done: true })),
    })
    L.inColumn(done, 'todo', 130, {
      title: 'Sign up / Login',
      tasks: ['Google Auth', 'Reset Password', 'Invite team member'].map((t) => L.task(t, { done: true })),
    })
    for (const t of ['Mobile view (HTML)', 'Add Roles to Website', 'Support for Beta Programme', 'Text Editing Updates']) {
      L.inColumn(done, 'note', 56, note(`<p>${t}</p>`, { compact: true }))
    }
    return L.elements
  },
}

export const technicalArchitectureTemplate: BoardTemplate = {
  id: 'dev-technical-architecture',
  title: 'Technical Architecture',
  description: 'Third-party services, client and server stack, and how they connect',
  category: 'Software Development',
  headerColor: '#86a9b6',
  iconName: 'Network',
  generateContent: (boardId) => {
    const L = layout(boardId)
    const THIRD = '#86a9b6'
    const CLIENT = '#f6c79e'
    const SERVER = '#e7a3a0'

    L.add('heading', 20, 10, 400, 44, { text: '3rd party services', size: 'medium' })
    const third: [string, string][] = [
      ['Icons8', 'smile'],
      ['Stripe', 'type'],
      ['Intercom', 'list'],
      ['Amplitude', 'layout'],
      ['Rollbar', 'settings'],
      ['New Relic', 'globe'],
      ['Sendgrid', 'rocket'],
      ['Embedly', 'code'],
      ['Atlas', 'book'],
    ]
    third.forEach(([t, icon], i) => L.boardTile(20 + i * 150 + (i >= 5 ? 50 : 0), 100, t, icon, THIRD))

    L.add('heading', 20, 300, 300, 44, { text: 'Client', size: 'medium' })
    L.add('heading', 820, 300, 300, 44, { text: 'Server', size: 'medium' })

    const client: [string, string][] = [
      ['Draft JS', 'type'],
      ['React', 'code'],
      ['Redux', 'settings'],
      ['React DnD', 'hand'],
      ['Immutable JS', 'file'],
    ]
    const clientIds = client.map(([t, icon], i) => L.boardTile(20 + (i % 3) * 150, i < 3 ? 390 : 550, t, icon, CLIENT))

    const server: [string, string][] = [
      ['NginX', 'globe'],
      ['Express', 'clock'],
      ['Node JS', 'code'],
      ['Redis', 'list'],
      ['GraphicsMagick', 'image'],
      ['Pandoc', 'folder'],
    ]
    const serverIds = server.map(([t, icon], i) => L.boardTile(820 + (i % 4) * 150, i < 4 ? 390 : 550, t, icon, SERVER))

    const redux = clientIds[2]
    const nginx = serverIds[0]
    L.line(redux, nginx, { from: 'right', to: 'left', path: 'curved', label: 'Web sockets', tag: true })
    bendLast(L.elements, -28)
    L.line(redux, nginx, { from: 'right', to: 'left', path: 'curved', label: 'REST API', tag: true })
    bendLast(L.elements, 28)
    return L.elements
  },
}

export const devProjectRetrospectiveTemplate: BoardTemplate = {
  id: 'dev-project-retrospective',
  title: 'Project Retrospective',
  description: 'What worked well, what needs improvement and the actions to take',
  category: 'Software Development',
  headerColor: '#16a34a',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const L = layout(boardId)
    const good = '#eef9ee'
    const improve = '#fdf8e4'

    L.add('heading', 40, 20, 320, 44, { text: '😊 What worked well?', size: 'medium' })
    ;[
      ['Planning. We had a much better plan than the previous project. Nice work Jim!', 'John', 110],
      ['We launched on time, even though it was a rush to the finish line.', 'Michelle', 96],
      ['The client is super happy and wants to work with us again.', 'Sally', 96],
      ['Using the previous project as a guide instead of starting from scratch.<br>Much faster!', 'Suraj', 116],
    ].reduce((y, [text, who, h], i) => {
      L.add('note', 40 + (i % 2) * 16, y as number, 300, h as number, note(`<p>${text}</p><p>${who}</p>`, { backgroundColor: good }))
      return (y as number) + (h as number) + 22
    }, 90)

    L.add('heading', 470, 20, 420, 44, { text: '🙁 What needs improvement?', size: 'medium' })
    ;[
      ['Team communication. There were a few occasions where people did the wrong things. E.g. Poster design', 'Suraj', 124],
      ['Preparing for clients presentations. Sometimes they felt a bit rushed.', 'Michelle', 96],
      ["We didn't involve client in brainstorming workshops. They had lots of great ideas that we could have used", 'David', 124],
      ['New standup meeting format. Too long', 'Suraj', 84],
    ].reduce((y, [text, who, h], i) => {
      L.add('note', 480 + (i % 2) * 24, y as number, 300, h as number, note(`<p>${text}</p><p>${who}</p>`, { backgroundColor: improve }))
      return (y as number) + (h as number) + 22
    }, 90)

    L.add('heading', 900, 20, 260, 44, { text: '✅ Actions', size: 'medium' })
    L.add('todo', 900, 90, 300, 160, {
      title: 'Improvements',
      tasks: [
        L.task('Build in extra time to prepare for client presentations'),
        L.task('Invite client to the next brainstorming workshops'),
        L.task('Fix standup meeting format'),
      ],
    })
    return L.elements
  },
}

export const userJourneyMapTemplate: BoardTemplate = {
  id: 'dev-user-journey-map',
  title: 'User Journey Map',
  description: 'A customer persona and each step of their journey, with drop-off notes',
  category: 'Software Development',
  headerColor: '#0284c7',
  iconName: 'GitFork',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const about = L.column(14, 10, 240, 680, 'About the customer')
    L.inColumn(about, 'image', 314, photo(`${D}persona-marcus.jpg`, 224, 320))
    L.inColumn(
      about,
      'note',
      300,
      note(
        '<p><strong>Marcus</strong></p><p>Age: 33<br>Marital status: Married (3 yrs)<br>Children: 1 girl (5 months)<br>Occupation: Sales<br>Location: Wimbledon</p><p><strong>Description</strong></p><p>Marcus has recently moved to Wimbledon from Southampton for a new job. He\'s a keen football player and has decided to set up an after-work 5-a-side game with his new colleagues.</p>'
      )
    )
    L.inColumn(
      about,
      'note',
      110,
      note("<p><em>\"I'm new to the area and don't really know where there are good pitches nearby open to the public.\"</em></p>", {
        backgroundColor: '#f6f7f9',
      })
    )

    const stages: { title: string; text: string; img: string; w: number; h: number }[] = [
      { title: 'Find a club', text: 'Visits www.goalsfootball.co.uk and selects his local club.', img: 'stage-find-club.jpg', w: 240, h: 354 },
      { title: 'Book now', text: "Selects a date for the first game and selects 'Book now'", img: 'stage-book-now.jpg', w: 214, h: 174 },
      { title: 'Game details', text: 'Selects a 5-a-side pitch and books his slot for 18.30', img: 'stage-game-details.jpg', w: 234, h: 190 },
      {
        title: 'Sign up',
        text: 'Marcus can enter his email address to sign up, log in to existing account or continues as a guest. He\'s never used Goals before, so continues as guest.',
        img: 'stage-sign-up.jpg',
        w: 232,
        h: 294,
      },
      { title: 'Payment details', text: 'Enters payment details to finalise booking.', img: 'stage-payment.jpg', w: 232, h: 160 },
    ]
    let prev: string | null = null
    stages.forEach((s, i) => {
      const x = 276 + i * 228
      const id = L.add('note', x, 10, 200, s.title === 'Sign up' ? 150 : 110, note(`<p><strong>Stage: ${s.title}</strong></p><p>${s.text}</p>`))
      const imgH = Math.round((200 * s.h) / s.w)
      const top = s.title === 'Sign up' ? 176 : 136
      L.add('image', x, top, 200, imgH, photo(`${D}${s.img}`, s.w, s.h))
      if (s.title === 'Sign up') {
        L.add('note', x, top + imgH + 16, 200, 92, note('<p>30% of people drop off at this stage, despite option to continue as guest.</p>', { backgroundColor: '#fdecec' }))
      }
      if (s.title === 'Payment details') {
        L.add('note', x, top + imgH + 16, 200, 76, note('<p>27% of people drop off before confirming their payment details</p>', { backgroundColor: '#fdecec' }))
      }
      if (prev) L.line(prev, id, { from: 'right', to: 'left', color: '#475569' })
      prev = id
    })
    return L.elements
  },
}

export const RENOVATION_DIY_TEMPLATES: BoardTemplate[] = [
  renovationProjectPlanTemplate,
  renovationDesignBriefTemplate,
  renovationMoodboardTemplate,
  renovationMaterialsListTemplate,
]

export const SOFTWARE_DEV_TEMPLATES: BoardTemplate[] = [
  agileTaskBoardTemplate,
  technicalArchitectureTemplate,
  devProjectRetrospectiveTemplate,
  userJourneyMapTemplate,
]
