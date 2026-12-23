import type { BoardTemplate } from './boardTemplates'
import { BOARD_TEMPLATES } from './boardTemplates'
import { layout, image, generateId } from './templateLayout.ts'
import { memberCache, type WorkspaceMember } from './memberCache'

const S = '/templates/startup/'
const U = '/templates/student/'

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

const ul = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`
const ol = (items: string[]) => `<ol>${items.map((i) => `<li>${i}</li>`).join('')}</ol>`
const titled = (title: string, body: string) => `<p><strong>${title}</strong></p>${body}`
const hint = (text: string) => `<p><span style="color:#6b7280">${text}</span></p>`

const link = (url: string, title: string, description: string, imageUrl?: string) => ({
  url,
  title,
  description,
  domain: new URL(url).hostname.replace(/^www\./, ''),
  status: 'success',
  ...(imageUrl ? { imageUrl } : {}),
})

const file = (fileName: string, mimeType: string, kb: number) => ({ fileName, mimeType, size: kb * 1024 })
const PDF = 'application/pdf'
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const svg = (body: string, w: number, h: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`

const PRODUCT_TILE_SVG = svg(
  `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f0fb"/><stop offset="1" stop-color="#e4e2f5"/></linearGradient></defs>
<rect width="300" height="200" fill="url(#g)"/><circle cx="150" cy="100" r="62" fill="#7c5cf0"/>
<rect x="122" y="76" width="56" height="48" rx="7" fill="none" stroke="#fff" stroke-width="6"/><path d="M122 92h56" stroke="#fff" stroke-width="6"/>`,
  300,
  200
)

const CATEGORY_BUBBLES_SVG = svg(
  `<rect width="300" height="200" fill="#fff"/>
<circle cx="70" cy="44" r="34" fill="#f7a7a3"/><text x="70" y="46" text-anchor="middle" font-family="Georgia" font-size="16" font-weight="700" fill="#fff">13%</text><text x="70" y="62" text-anchor="middle" font-family="Arial" font-size="8" fill="#fff">Lifestyle</text>
<circle cx="190" cy="92" r="82" fill="#7f78c8"/><text x="190" y="98" text-anchor="middle" font-family="Georgia" font-size="40" font-weight="700" fill="#fff">65%</text><text x="190" y="120" text-anchor="middle" font-family="Arial" font-size="13" fill="#fff">Artworks</text>
<circle cx="74" cy="140" r="46" fill="#3cc2de"/><text x="74" y="146" text-anchor="middle" font-family="Georgia" font-size="22" font-weight="700" fill="#fff">22%</text><text x="74" y="164" text-anchor="middle" font-family="Arial" font-size="9" fill="#fff">Building</text>`,
  300,
  200
)

const TAG_SONIA = { label: '@Sonia E', color: '#3b82f6' }
const TAG_BROC = { label: '@Broc', color: '#3b82f6' }

// ---------------------------------------------------------------------------
// Startups
// ---------------------------------------------------------------------------

export const startupHubTemplate: BoardTemplate = {
  id: 'startup-hub-plan',
  title: 'Startup Hub',
  description: 'Company strategy, product, growth and team in one place',
  category: 'Startups',
  headerColor: '#e5484d',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const strategy = L.column(10, 14, 250, 470, 'Company strategy')
    L.boardRow(strategy, 'Goals', 'star', '#e5484d')
    L.boardRow(strategy, 'Values', 'heart', '#f07b7b')
    L.inColumn(strategy, 'file', 60, file('Strategic plan 2020.pdf', PDF, 4))
    L.boardRow(strategy, 'Lean canvas', 'layout', '#7a9a2a')
    L.boardRow(strategy, 'Investor updates', 'info', '#a8dcb4')
    L.boardRow(strategy, 'Advisor notes', 'file', '#5cc9a7')

    const about = L.column(280, 14, 250, 420, 'About the product')
    L.inColumn(about, 'image', 150, photo(PRODUCT_TILE_SVG, 300, 200))
    L.boardRow(about, 'Value proposition', 'sparkles', '#a78bfa')
    L.boardRow(about, 'Target Audience', 'user', '#a78bfa')
    L.boardRow(about, 'Competitor Analysis', 'search', '#a78bfa')

    const product = L.column(550, 14, 250, 250, 'Product')
    L.boardRow(product, 'Key features', 'star', '#e5484d')
    L.boardRow(product, 'Product roadmap', 'globe', '#e5484d')
    L.boardRow(product, 'Ideas', 'lightbulb', '#e5484d')

    const growth = L.column(820, 14, 250, 320, 'Growth & marketing')
    L.boardRow(growth, 'Backlog', 'list', '#1f2433')
    L.boardRow(growth, 'Upcoming experiments', 'clock', '#1f2433')
    L.boardRow(growth, 'Growth playbook', 'rocket', '#1f2433')
    L.inColumn(growth, 'file', 60, file('Data.xlsx', XLSX, 427))

    const team = L.column(1090, 14, 250, 700, 'Team')
    const people: [string, string][] = [
      ['Paul Morris - CEO', '#f2a65a'],
      ['Suraj Sahni - VP, Product', '#5b8def'],
      ['Kristy Williams - Product', '#e5484d'],
      ['Sarah Li - Product Designer', '#a78bfa'],
      ["Michael O'Farrell - Growth", '#1f2433'],
      ['Marcus Banik - Development Manager', '#10b981'],
      ['Tim Spivak - Developer', '#0e9bb5'],
      ['Oliver Grech - Developer', '#6366f1'],
      ['Bec Thomas - Developer', '#eab308'],
      ['Alice Attree - Marketing & Community Support', '#ec4899'],
    ]
    const roleLabel = (m: WorkspaceMember) =>
      m.isOwner ? 'Owner' : m.role === 'admin' ? 'Admin' : m.role === 'viewer' ? 'Viewer' : 'Editor'
    const members = memberCache.members
    const personRow = (title: string, color: string, who: { userId?: string; person?: string }) =>
      L.inColumn(team, 'board', 58, { title, childBoardId: generateId('board'), headerColor: color, icon: 'user', cardCount: 0, ...who })
    if (members.length > 0) {
      // The workspace's real team, each with their own badge (it follows their profile)
      for (const m of members) personRow(`${m.name} - ${roleLabel(m)}`, '#94a3b8', { userId: m.userId })
    } else {
      for (const [name, color] of people) personRow(name, color, { person: name })
    }

    L.add('image', 380, 560, 260, 176, photo(`${S}app-sketch.jpg`, 314, 212, 'Mobile app sketch'))
    L.add('image', 600, 500, 460, 308, photo(`${S}team-photo.jpg`, 574, 384, 'Team photo'))
    return L.elements
  },
}

export const targetAudienceTemplate: BoardTemplate = {
  id: 'startup-target-audience',
  title: 'Target Audience',
  description: 'A customer persona with needs, pain points and research',
  category: 'Startups',
  headerColor: '#7f78c8',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const L = layout(boardId)

    L.add('image', 10, 10, 250, 286, photo(`${S}persona-julia.jpg`, 322, 368))
    L.add(
      'note',
      10,
      312,
      250,
      230,
      note(
        '<p><strong>Marie — The artist</strong></p><p>Looking to sell her art easily online and gain exposure as an up and coming artist.</p><p><strong>Age:</strong> 26<br><strong>Marital status:</strong> Single<br><strong>Occupation:</strong> Artist/Art Buyer<br><strong>Location:</strong> London, UK<br><strong>Income:</strong> £32,000</p>'
      )
    )

    L.add(
      'note',
      280,
      10,
      250,
      270,
      note(
        titled(
          'Bio',
          '<p>Julia is an artist in London. She <mark>graduated 4 years ago</mark> from art school and has been making art since joining a local studio 12 months ago.</p><p>Although she loves the people she works with, she has been giving serious thought to her future. While the studio that she works at is growing, she\'s worried that she won\'t develop a name for herself if she continues working with others. She\'s considering selling her art online and wants a reputable place to sell her pieces while gaining good exposure.</p>'
        )
      )
    )
    L.add(
      'note',
      280,
      300,
      250,
      150,
      note(titled('Needs', ul(['To find the right website which offers the facilities she wants.', 'To find a way to fund her artworks without incurring lots of debt.'])))
    )
    L.add('image', 280, 470, 100, 69, photo(`${S}logo-haus.jpg`, 122, 84))
    L.add('image', 395, 462, 115, 71, photo(`${S}logo-gloop.jpg`, 140, 86))

    L.add('image', 555, 10, 250, 190, photo(CATEGORY_BUBBLES_SVG, 300, 200, 'The 3 most popular categories of homewares'))
    L.add(
      'note',
      555,
      250,
      250,
      210,
      note(
        titled(
          'Pain points',
          ul([
            "Concerned that she'll need to manage mailing artworks and won't be able to afford the website fees",
            "Worried that she's one of many artists and wont get enough exposure",
            "Doesn't want the service to take too high a percentage of her sales",
          ])
        )
      )
    )
    L.add(
      'note',
      555,
      480,
      250,
      190,
      note(
        titled(
          'Ideal experience',
          ul([
            'Mail her pieces internationally and ensure they arrive safely',
            'Manage her inventory easily from her iPhone',
            'Make great money to sustain her passion making art',
          ])
        )
      )
    )

    const research = L.column(830, 10, 270, 620, 'Research')
    L.inColumn(
      research,
      'note',
      230,
      note(
        titled(
          'Quotes',
          '<blockquote><p><em>"It\'s important that I can <mark>connect with the buyers</mark>"</em></p></blockquote><blockquote><p><em>"I really just need an easy way to promote my art and keep prospective buyers up to date"</em></p></blockquote><blockquote><p><em>"The hardest part is managing the actual transaction."</em></p></blockquote>'
        )
      )
    )
    L.inColumn(research, 'document', 60, { title: 'Survey results', html: '', appearance: 'card' })
    L.inColumn(research, 'image', 190, photo(`${S}ecommerce-chart.jpg`, 270, 204))
    return L.elements
  },
}

export const leanCanvasTemplate: BoardTemplate = {
  id: 'startup-lean-canvas',
  title: 'Lean Canvas',
  description: 'Problem, solution, value proposition, metrics and revenue on one page',
  category: 'Startups',
  headerColor: '#10b981',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const L = layout(boardId)
    const box = (x: number, y: number, w: number, h: number, title: string, help: string, items: string[]) =>
      L.add('note', x, y, w, h, note(`${titled(title, hint(help))}${ul(items)}`))

    box(10, 10, 210, 420, 'Problem', 'List the top 1-3 problems of your customers/users.', [
      'Lack of design choices for flooring',
      'Custom flooring is expensive',
      "Affordable solutions aren't durable",
    ])
    L.boardTile(50, 185, 'User interviews', 'smile', '#e8a87c')
    box(240, 10, 210, 200, 'Solution', 'Outline a possible solution.', [
      'Custom-printed vinyl flooring',
      'Transparent wear-layer applied over the top',
      'Split into panels like wallpaper that can be rolled in tubes for shipping',
    ])
    box(240, 230, 210, 200, 'Key Metrics', 'List the numbers that demonstrate success.', [
      'New designs uploaded',
      'Monthly orders',
      '% manufacturing faults',
    ])
    box(470, 10, 210, 420, 'Unique Value Proposition', 'Single, clear, compelling message that states why you are different and important.', [
      '<mark>Flooring designed differently</mark>',
      'Make your floor the centerpiece of the room',
    ])
    L.add('file', 490, 170, 170, 70, file('Original proposition.pdf', PDF, 1))
    box(700, 10, 210, 200, 'Unfair Advantage', "List what you do that others can't buy or copy.", [
      'Possess 3 Roland vinyl printers that we already own',
      'Patented production method',
      'Best-in-class marketing team',
      'Google & Pinterest organic presence',
    ])
    box(700, 230, 210, 200, 'Channels', 'List your path to customers.', ['Google Search (Organic & Paid)', 'Pinterest', 'B2B directories'])
    box(930, 10, 210, 420, 'Customer segments', 'List your target customers.', [
      'B2C customers (homes)',
      'Fit out companies',
      'B2B clients (work premises)',
    ])
    box(10, 450, 555, 200, 'Cost Structure', 'List your fixed and variable costs.', ['Premises', 'Vinyl supply and inks', 'Design, marketing, operations, dev team', 'Returns'])
    box(585, 450, 555, 200, 'Revenue Streams', 'List your sources of revenue.', ['Price of $90 per sq. m', 'AOV of $945'])

    L.add('image', 1308, 130, 215, 159, photo(`${S}tiles-green.jpg`, 240, 154))
    L.add('image', 1174, 270, 215, 324, photo(`${S}tiles-pattern.jpg`, 240, 364))
    L.add('image', 1409, 316, 215, 145, photo(`${S}tiles-peach.jpg`, 242, 158))
    L.boardTile(1395, 480, 'Inspiration', 'lightbulb', '#9fd1e4')
    return L.elements
  },
}

export const productLaunchPlanTemplate: BoardTemplate = {
  id: 'startup-product-launch-plan',
  title: 'Product Launch Plan',
  description: 'Content, press, emails, social posts and support for launch day',
  category: 'Startups',
  headerColor: '#e6a1c8',
  iconName: 'Calendar',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const content = L.column(10, 10, 290, 560, 'Create content')
    L.inColumn(content, 'todo', 110, {
      title: 'Launch video',
      tasks: [L.task('Create draft video', { dueDate: '2026-03-07', reminder: true, tag: TAG_SONIA }), L.task('Finalise video with feedback')],
    })
    L.inColumn(content, 'todo', 130, {
      title: 'Announcement story',
      tasks: [
        L.task('Write a story for the app that journalists can use - See below', { done: true, tag: TAG_SONIA }),
        L.task('Gather a selection of hi-res images for others to use'),
      ],
    })
    L.boardRow(content, 'Brand Assets', 'palette', '#e6a1c8')
    L.inColumn(content, 'document', 60, { title: 'General announcement', html: '', appearance: 'card' })
    L.inColumn(content, 'file', 60, file('Logo.ai', 'application/postscript', 838))

    const press = L.column(320, 10, 290, 380, 'Contact press & influencers')
    L.inColumn(press, 'todo', 110, {
      title: 'Press outreach',
      tasks: [L.task('Email people on press list (below)', { tag: TAG_BROC }), L.task('Follow up with press')],
    })
    L.inColumn(press, 'file', 60, file('Press List.xlsx', XLSX, 1))
    L.inColumn(press, 'todo', 100, {
      title: 'Influencer outreach',
      tasks: [L.task('Create a list of influencers', { done: true }), L.task('Contact influencers', { done: true })],
    })

    L.add('image', 330, 430, 300, 241, photo(`${S}artist.jpg`, 400, 322, 'Artist image'))
    L.add('note', 560, 560, 190, 56, note('<p><strong>Images for press</strong></p>', { compact: true }))

    const users = L.column(690, 10, 290, 420, 'Announcement to users')
    L.inColumn(users, 'note', 50, note('<p><strong>Launch day: 13 March 🚀🎉</strong></p>', { compact: true }))
    L.inColumn(users, 'todo', 150, {
      title: 'Set up email - Steve',
      tasks: [
        L.task('Setup announcement email in Intercom - (set to draft)', { done: true }),
        L.task('Setup an email announcing the app (to product hunters)'),
        L.task('Setup an email announcing the app (to all)'),
      ],
    })
    L.inColumn(users, 'todo', 110, {
      title: 'Send email - Jane',
      tasks: [
        L.task('Send a test email to the team'),
        L.task('Email all beta users', { dueDate: '2026-03-13', dueTime: '2:30pm', reminder: true }),
      ],
    })

    const social = L.column(1000, 10, 290, 640, 'Post to social media')
    L.inColumn(social, 'todo', 160, {
      title: 'Post on social channels - Jane',
      tasks: [
        L.task('Post on Product Hunt'),
        L.task('Post on Instagram at 5pm, change profile link'),
        L.task('Post on Twitter & Facebook - Product Hunt follow-up - 7pm'),
        L.task('Publish launch article on Medium', { dueDate: '2026-03-13', dueTime: '4:30pm', reminder: true }),
      ],
    })
    L.inColumn(social, 'image', 420, photo(`${S}musicplace-app.jpg`, 344, 576))

    const respond = L.column(1310, 10, 290, 470, 'Respond to customers')
    L.inColumn(
      respond,
      'note',
      230,
      note(
        titled(
          'Respond and get engaged',
          `<p>Respond quickly — keep the buzz going as long as possible.</p><p>Monitor:</p>${ul([
            'Blog comments',
            'Social platforms',
            '<a href="https://www.producthunt.com">Product Hunt</a>',
            'Email',
            'Customer support',
          ])}`
        )
      )
    )
    const shifts = L.inColumn(
      respond,
      'note',
      150,
      note(titled('Support shifts', ul(['7am - 2pm - <strong>Jane</strong>', '2pm - 7pm - <strong>Steve</strong>', '7pm - 2am - <strong>Sonia</strong>', '2am - 7am - <strong>Michael</strong>'])))
    )
    const comment = L.add(
      'note',
      1330,
      560,
      280,
      84,
      note("<p><strong>Sonia</strong> · 25 July 2025</p><p>Exciting 🎉 I'm free to help our in the afternoon</p>", { backgroundColor: '#f4f6fb' })
    )
    L.line(comment, shifts, { from: 'top', to: 'bottom', color: '#2e3440' })
    return L.elements
  },
}

export const metricsAnalysisTemplate: BoardTemplate = {
  id: 'startup-metrics-analysis',
  title: 'Metrics Analysis',
  description: 'Acquisition, activation, retention, referrals and revenue scorecard',
  category: 'Startups',
  headerColor: '#22c55e',
  iconName: 'CheckSquare',
  generateContent: (boardId) => {
    const L = layout(boardId)
    const W = 290
    const status = (s: string, text: string) => note(titled(`Status: ${s}`, `<p>${text}</p>`))
    const perf = (items: string[]) => note(titled('Current performance', ul(items)))
    const upcoming = (items: string[] | null) => note(titled('Upcoming initiatives', items ? ol(items) : '<p>None.</p>'))

    const acq = L.column(10, 10, W, 700, '1. Acquisition - 9/10')
    L.inColumn(acq, 'note', 110, status('in progress', "We've continued to drive a steady increase in sign-ups via our investment in content marketing."))
    L.inColumn(acq, 'note', 110, perf(['<strong>10%</strong> month on month growth', '<strong>20%</strong> increase in SEO']))
    L.boardRow(acq, 'New ad creative', 'sparkles', '#a855f7')
    L.inColumn(acq, 'image', 50, photo(`${S}acquisition-chart.jpg`, 328, 48))
    L.inColumn(
      acq,
      'note',
      170,
      upcoming([
        'Conduct keyword research for new industry segments',
        'Launch ad test experiments on Instagram, Snapchat and Twitter',
        'Write customer case study for Nike, Apple and Sony',
      ])
    )

    const act = L.column(10 + (W + 20), 10, W, 720, '2. Activation - 6/10')
    L.inColumn(act, 'note', 110, status('researching & minor tweaks', "We've made some small tweaks and improvements based on user testing to the onboarding flow."))
    L.inColumn(act, 'note', 110, perf(['<strong>56.2%</strong> complete onboarding tutorial', '<strong>49.7%</strong> of users come back after <strong>1 day</strong>']))
    L.inColumn(act, 'file', 60, file('Activation report.pdf', PDF, 4))
    L.inColumn(
      act,
      'note',
      220,
      upcoming([
        'Test updated onboarding with users (remote and in-person)',
        'Iterate and improve design',
        'Release new on-boarding to a percentage of users (A|B test)',
        'Measure impact to activation',
        'Roll out to all users and monitor the results closely',
      ])
    )
    L.boardRow(act, 'New onboarding flow', 'layout', '#93c5fd')

    const ret = L.column(10 + (W + 20) * 2, 10, W, 680, '3. Retention - 8/10')
    L.inColumn(ret, 'note', 110, status('in progress', "We've made lots of improvements to the core product, and have begun work on a native app experience."))
    L.inColumn(ret, 'note', 100, perf(['<strong>22%</strong> after 6 weeks', 'Around <strong>15.3%</strong> long term']))
    L.inColumn(ret, 'image', 180, photo(`${S}phone-hand.jpg`, 336, 222))
    L.inColumn(
      ret,
      'note',
      190,
      upcoming([
        'Performance improvements for people with lots of content',
        'Security improvements',
        'Better error handling for people on poor internet connections',
        'Deploy version 1.0 of iOS app live on the App Store 🎉',
      ])
    )

    const ref = L.column(10 + (W + 20) * 3, 10, W, 340, '4. Referrals - 5/10')
    L.inColumn(ref, 'note', 110, status('on hold', "We're happy with the current referrals system and don't have any plans to change it in the short term."))
    L.inColumn(ref, 'note', 100, perf(['<strong>4%</strong> overall after 12 months', 'Much higher in developed countries']))
    L.inColumn(ref, 'note', 70, upcoming(null))

    const rev = L.column(10 + (W + 20) * 4, 10, W, 420, '5. Revenue - 4/10')
    L.inColumn(rev, 'note', 110, status('on hold', "We've paused all sales activities for the foreseeable future as we focus on self-serve acquisition channels."))
    L.inColumn(rev, 'note', 100, perf(['NPS scores very high (65)', '<strong>59%</strong> of users in May were referrals']))
    L.boardRow(rev, 'NPS results', 'search', '#f97316')
    L.inColumn(rev, 'note', 70, upcoming(null))
    return L.elements
  },
}

// ---------------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------------

export const studentProjectPlanTemplate: BoardTemplate = {
  id: 'student-project-plan',
  title: 'Project Plan',
  description: 'An assignment from research and draft to production and review',
  category: 'Students',
  headerColor: '#fbbf24',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const about = L.column(10, 10, 250, 330, 'About the project')
    L.inColumn(about, 'todo', 150, {
      title: 'Next steps',
      tasks: [
        L.task('Read through assignment carefully', { done: true }),
        L.task('Conduct necessary research and store notes'),
        L.task('Draft outline in list format'),
        L.task('Start writing first section'),
      ],
    })
    L.boardRow(about, 'Tasks', 'check', '#fbbf24')
    L.boardRow(about, 'Class notes', 'file', '#2f5d34')

    const research = L.column(280, 10, 250, 330, 'Research')
    L.boardRow(research, 'Famous works', 'brush', '#c9b3a4')
    L.boardRow(research, 'Periods', 'clock', '#c9b3a4')
    L.boardRow(research, 'References', 'file', '#c9b3a4')
    L.inColumn(research, 'file', 60, file('Research-notes.docx', DOCX, 8))

    const draft = L.column(550, 10, 250, 110, 'Draft')
    L.boardRow(draft, 'Outline', 'list', '#8b1a1a')
    const production = L.column(820, 10, 250, 110, 'Production')
    L.boardRow(production, 'Version 1', 'home', '#fbbf24')
    L.column(1090, 10, 250, 110, 'Review')

    L.add('image', 550, 150, 320, 215, photo(`${U}picasso-poster.jpg`, 468, 314, 'Pablo Picasso in Mougins, France in 1971'))
    L.add('image', 840, 210, 250, 450, photo(`${U}demoiselles.jpg`, 362, 652, '"Les Demoiselles d\'Avignon" · 1907'))
    L.add(
      'note',
      550,
      410,
      250,
      170,
      note(
        '<p><strong>Quotes</strong></p><blockquote><p><em>"Every act of creation is first an act of destruction."</em></p></blockquote><blockquote><p><em>"You have to have an idea of what you are going to do, but it should be a vague idea."</em></p></blockquote>'
      )
    )
    L.add('note', 550, 600, 250, 90, note('<p>Pablo Picasso died on 8 April 1973 in Mougins, France, while he and his wife Jacqueline entertained friends for dinner.</p>'))
    L.add(
      'note',
      1120,
      290,
      250,
      320,
      note(
        '<p><strong>Crystal Cubism</strong></p><p><strong>1914-1918</strong></p><p>Jean Metzinger, 1914-15, Soldat jouant aux échecs (Soldier at a Game of Chess, Le Soldat à la partie d\'échecs), oil on canvas, 81.3 x 61 cm, Smart Museum of Art, University of Chicago</p><p>A significant modification of Cubism between 1914 and 1916 was signaled by a shift towards a strong emphasis on large overlapping geometric planes and flat surface activity. This grouping of styles of painting and sculpture, especially significant between 1917 and 1920, was practiced by several artists; particularly those under contract with the art dealer and collector Léonce Rosenberg.</p>'
      )
    )
    return L.elements
  },
}

const lecture = (date: string, topic: string, ideas: string[], body: string) => ({
  title: `Date: ${date}`,
  html: `<p><strong>Date:</strong> ${date}</p><p><strong>Topic:</strong> ${topic}</p><p><strong>Main ideas:</strong></p>${ul(ideas)}<p><strong>Notes:</strong></p>${body}<p><strong>Summary:</strong></p>`,
  appearance: 'card',
})

export const classNotesTemplate: BoardTemplate = {
  id: 'student-class-notes',
  title: 'Class Notes',
  description: 'Lecture notes by date, with videos, sketches and a topic summary',
  category: 'Students',
  headerColor: '#5b8def',
  iconName: 'Layout',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const course = L.column(10, 10, 250, 280, 'Quantum Physics 1')
    L.inColumn(course, 'note', 80, note('<p><strong>Professor Barton Zwiebach</strong></p><p>Period: 2 (1:30 - 2:30pm)</p>'))
    L.boardRow(course, 'Previous Semester Notes', 'pen', '#5b8def')
    L.inColumn(course, 'file', 60, file('Transcription.docx', DOCX, 8))

    L.add(
      'document',
      280,
      10,
      220,
      310,
      lecture(
        '11/05/2019',
        'Key features of quantum mechanics',
        ['Linearity of equation of motion', 'Complex numbers are essential', 'Loss of determinism', 'Quantum Superpositions'],
        '<p>Quantum mechanics is now almost 100 years old, but we are still discovering some of its features.</p><p>The framework of quantum mechanics is a rich and elegant extension of the framework of classical physics. It is also counterintuitive and paradoxical.</p><p>Quantum physics has explained classical physics as the correct fundamental description of our physical universe.</p>'
      )
    )
    L.add(
      'document',
      520,
      10,
      220,
      310,
      lecture(
        '18/05/2019',
        'Experiments with photons',
        ['Mach-Zehnder Interferometer', 'Elitzur-Vaidman Bombs'],
        '<p>We have discussed before the Mach-Zehnder interferometer, which we show again in Figure 7. It contains two beam-splitters BS1 and BS2 and two mirrors.</p><p>Inside the interferometer we have two beams, one going over the upper branch and one going over the lower branch.</p>'
      )
    )
    L.add(
      'document',
      760,
      10,
      220,
      310,
      lecture(
        '25/05/2019',
        'Particle nature of light and wave nature of matter',
        ['Photoelectric effect', 'Compton scattering', 'Matter waves'],
        '<p>The photoelectric effect was first observed by Heinrich Hertz in 1887. When polished metal plates are irradiated, he observed, they may emit electrons, then called "photo electrons".</p>'
      )
    )

    L.add(
      'note',
      1010,
      10,
      270,
      640,
      note(
        '<p><strong>Topic:</strong> Scattering in one dimension</p><p><strong>Main ideas:</strong></p>' +
          ul(['Time delay', 'An example']) +
          '<p><strong>Notes:</strong></p><p>Rutherford learned about the structure of the atom by scattering alpha particles off thin layers of gold. We have elastic scattering if particles do not change type; this typically requires low energies.</p><p><mark>At high energies, scattering becomes quite complicated due to the creation of new particles.</mark></p><p>The scattering of a particle off a fixed target is studied by working with a particle moving in a potential, the potential created by the target.</p><p>We call this a <mark>finite range potential</mark>, because the nontrivial part V(x) of the potential does not extend beyond a distance R from the origin.</p><p><strong>Summary:</strong></p>'
      )
    )

    L.add(
      'link',
      280,
      350,
      300,
      260,
      link('https://www.youtube.com/watch?v=p7bzE1E5PMY', 'Visualization of Quantum Physics (Quantum Mechanics)', '', `${U}quantum-video.jpg`)
    )
    L.add('image', 600, 350, 300, 201, photo(`${U}intensity-sketch.jpg`, 420, 282))
    return L.elements
  },
}

export const researchProposalTemplate: BoardTemplate = {
  id: 'student-research-proposal',
  title: 'Research Proposal',
  description: 'Background, proposed research, goals and approach for a study',
  category: 'Students',
  headerColor: '#d99a9a',
  iconName: 'Network',
  generateContent: (boardId) => {
    const L = layout(boardId)

    const bg = L.column(10, 10, 290, 700, 'Background & motivation')
    L.inColumn(
      bg,
      'note',
      230,
      note(
        titled(
          'Motivation',
          '<p>I have strong interest in exploring how to ensure climate-resilient transport systems in the region through adaption of appropriate actions. Adaptation approach is recognized as an urgent and important complement to climate mitigation. Adjusting to address ongoing and future climate change will help to reduce the severity of impacts as well as maintain business continuity.</p>'
        )
      )
    )
    L.inColumn(
      bg,
      'note',
      400,
      note(
        titled(
          'Background',
          '<p>Every country in the world is now suffering from the problems of climate irregularities. Similar to other counties in the region, climate change is real and happening in the Greater Mekong Sub-Region (GMS), and its impacts are unavoidable.</p><p>Currently, GMS countries seek economic development and foster construction of roads, bridges, hydroelectric station, industrial complexes, urban development and natural resource exploration throughout their country. The depth and diversity of the physical infrastructure influencers not only their pattern of growth, but lack of it prevents access to health and education, trade liberalization and particularly regional integration and connectivity.</p>'
        )
      )
    )

    const proposed = L.column(320, 10, 290, 600, 'Proposed research')
    L.inColumn(
      proposed,
      'note',
      260,
      note(
        titled(
          'Details of proposed research',
          '<ol><li><p>Research topic:</p><ol type="a"><li><p><strong>Field of study:</strong> Adaptation actions in the Urban Transport System in the Greater Mekong Sub-Region (GMS)</p></li><li><p><strong>Tentative Research Title:</strong> Planning for Climate-resilient Urban Transport Network in the Greater Mekong Sub-Region: A Case Study of Cambodia\'s Road Network.</p></li></ol></li></ol>'
        )
      )
    )
    L.inColumn(
      proposed,
      'note',
      260,
      note(
        titled(
          'Research scope',
          '<p>Impacts of Climate Change and challenges to climate adaptation in the urban transport system with identification of Climate Forcing and Types of Stress will be comprehensively reviewed. Vulnerability of the urban transport system to a set of climate scenarios of greatest relevance and at-risk geographic areas per climate scenarios are to be defined on hazard maps.</p>'
        )
      )
    )

    const goals = L.column(630, 10, 290, 680, 'Research goals')
    L.inColumn(
      goals,
      'note',
      330,
      note(
        titled(
          'Research objectives',
          '<p>The research objectives are:</p>' +
            ol([
              'to explore what and how adaption actions should be considered in urban transport system planning, project development, operations and maintenance and what are the variables and technical requirements to support feasible and effective risk management responses in Greater Mekong Sub-region (GMS).',
              'to establish a versatile model optimizing the most appropriate adaptation actions for a resilient urban transport infrastructure.',
            ])
        )
      )
    )
    L.inColumn(
      goals,
      'note',
      290,
      note(
        titled(
          'Significance and innovation',
          '<p>The innovation and merits of this study are:</p>' +
            ol([
              'The formulated optimization model that this research will develop aims to provide decision makers with useful information on the feasible investment in climate adaptation actions in planning for a resilient urban transport system.',
              'Predicted risks and possible disaster Hazard Maps as well as appropriate adaption options are to be identified for the transport network in the studied Mekong Region.',
            ])
        )
      )
    )

    const approach = L.column(940, 10, 260, 180, 'Approach')
    L.boardRow(approach, 'Methodology', 'globe', '#d99a9a')
    L.boardRow(approach, 'Expected outcomes', 'pen', '#3b82f6')

    L.add('image', 940, 250, 380, 204, photo(`${U}flood-map.jpg`, 560, 300, 'Areas susceptible to floods'))
    L.add('image', 1250, 320, 270, 210, photo(`${U}flood-sign.jpg`, 404, 314))
    L.add(
      'link',
      980,
      560,
      270,
      200,
      link('https://www.youtube.com/watch?v=wlebos', 'Thousands evacuated as deadly flooding hits Cambodia', '', `${U}flood-video.jpg`)
    )
    return L.elements
  },
}

export const brainstormingTemplate: BoardTemplate = {
  id: 'student-brainstorming',
  title: 'Brainstorming',
  description: 'A mind map of ideas and keywords around one central image',
  category: 'Students',
  headerColor: '#9ccde0',
  iconName: 'Network',
  generateContent: (boardId) => {
    const L = layout(boardId)
    const pillar = (x: number, y: number, title: string, text: string) =>
      L.add('note', x, y, 250, 110, note(titled(title, `<p>${text}</p>`)))
    const word = (x: number, y: number, text: string) => L.add('note', x, y, 160, 44, note(`<p>${text}</p>`, { compact: true }))

    const car = L.add('image', 320, 250, 400, 236, photo(`${U}jaguar.jpg`, 480, 250, 'Classic Jaguar E Class'))
    const integrity = pillar(180, 30, 'Integrity', 'We believe that business should be done in a fair, honest and transparent way. Everything we do must stand the test of public scrutiny.')
    const responsibility = pillar(600, 20, 'Responsibility', 'We are always responsible to the countries, communities and places we work. Our aim is to ensure everyone benefits from working with us.')
    const excellence = pillar(820, 300, 'Excellence', "'Good enough' is never good enough. We aim for the highest standards possible in the way we work and in the quality of our cars, products and services.")
    const understanding = pillar(640, 560, 'Understanding', 'Respect, compassion and humanity: we care about our customers and colleagues all over the world.')
    const unity = pillar(20, 520, 'Unity', 'Success is a result of building strong, mutually beneficial relationships with our colleagues, partners and customers all over the world.')
    for (const target of [integrity, responsibility, excellence, understanding, unity]) L.line(car, target, { color: '#2e3440' })

    word(280, 150, 'Formal')
    word(80, 190, 'Calm')
    word(660, 140, 'Dependable')
    word(880, 450, 'Beautifully crafted')
    word(900, 530, 'Minimal')
    word(780, 690, 'Thoughtful')
    word(690, 760, 'Open')
    word(50, 660, 'European')
    word(40, 720, 'Co-operative')
    word(20, 780, 'Links in a chain')
    L.boardTile(70, 350, 'Workshop photos', 'camera', '#9ccde0')

    L.add(
      'link',
      930,
      20,
      260,
      210,
      link('https://www.youtube.com/watch?v=ozrt', 'Jaguar reveals all-new Lightweight E-type, the "Missing Six"', '', `${U}jaguar-video.jpg`)
    )

    const notes = L.column(1240, 10, 280, 660, 'Workshop notes')
    L.inColumn(notes, 'note', 110, note(titled("These pillars represent your brand's personality", '<p>They should come through in every interaction with your customers.</p>')))
    L.inColumn(
      notes,
      'note',
      140,
      note(titled('Memorize them', '<p>Put these brand pillars in a prominent location (around the office, online etc) so that your team is exposed to them every day.</p>'))
    )
    L.inColumn(
      notes,
      'note',
      200,
      note(
        titled(
          "Refer to them when you're making a hard decision",
          '<p>These brand pillars should guide your decision making for all of your initiative (product, marketing, communications etc).</p><p>When you\'re making a decision, ask yourself which option aligns most with your brand values.</p>'
        )
      )
    )
    L.inColumn(
      notes,
      'note',
      160,
      note(
        titled(
          'Grade yourself over time',
          ul([
            "Check in regularly with your team to make sure you're living up to your values.",
            "Ask your customers if they feel you're living up to them as well.",
          ])
        )
      )
    )
    return L.elements
  },
}

export const studentWeeklyPlanTemplate: BoardTemplate = {
  id: 'student-weekly-plan',
  title: 'Weekly Plan',
  description: 'Monday to Friday columns of checklists, reminders and boards',
  category: 'Students',
  headerColor: '#f59e0b',
  iconName: 'Calendar',
  // Same board as the main Weekly Plan template; looked up when used, so the import cycle is harmless
  generateContent: (boardId) => BOARD_TEMPLATES.find((t) => t.id === 'weekly-plan')!.generateContent(boardId),
}

export const STARTUPS_TEMPLATES: BoardTemplate[] = [
  startupHubTemplate,
  targetAudienceTemplate,
  leanCanvasTemplate,
  productLaunchPlanTemplate,
  metricsAnalysisTemplate,
]

export const STUDENTS_TEMPLATES: BoardTemplate[] = [
  studentProjectPlanTemplate,
  classNotesTemplate,
  researchProposalTemplate,
  brainstormingTemplate,
  studentWeeklyPlanTemplate,
]
