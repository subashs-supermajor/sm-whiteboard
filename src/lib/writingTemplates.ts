import type { BoardTemplate } from './boardTemplates'
import { layout, image } from './templateLayout'

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

// ---------------------------------------------------------------------------
// Custom SVG Artwork for "The Devoted" by Jean Paterson (Writing suite)
// ---------------------------------------------------------------------------

/** Book cover: THE DEVOTED by Jean Paterson with red arrows & "Add people" annotation */
const COVER_THE_DEVOTED = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 380" width="280" height="380">
  <rect width="280" height="380" fill="#e5e7eb"/>
  <!-- Misty sky & church silhouette -->
  <rect y="140" width="280" height="240" fill="#2b2d30"/>
  <polygon points="180,145 235,55 275,145 275,300 180,300" fill="#4b4e54" opacity="0.75"/>
  <path d="M0 165 Q65 180 110 265 L0 320 Z" fill="#18191b"/>
  <!-- Tagline -->
  <text x="140" y="28" text-anchor="middle" font-family="Georgia, serif" font-size="9" fill="#374151">‘The sweetest smiles hold the darkest secrets.’</text>
  <!-- Title -->
  <text x="140" y="88" text-anchor="middle" font-family="Impact, sans-serif" font-size="14" fill="#c0392b">THE</text>
  <text x="140" y="132" text-anchor="middle" font-family="Impact, sans-serif" font-size="46" fill="#c0392b">DEVOTED</text>
  <!-- Red arrows -->
  <path d="M98 92 L98 62 M92 68 L98 60 L104 68" fill="none" stroke="#dc2626" stroke-width="2.5"/>
  <path d="M182 92 L182 62 M176 68 L182 60 L188 68" fill="none" stroke="#dc2626" stroke-width="2.5"/>
  <!-- Hand-drawn arrow & "Add people" -->
  <path d="M262 178 Q210 170 155 245" fill="none" stroke="#111" stroke-width="1.8"/>
  <path d="M153 236 L154 246 L163 243" fill="none" stroke="#111" stroke-width="1.8"/>
  <text x="242" y="162" font-family="Comic Sans MS, cursive" font-size="12" fill="#111">Add</text>
  <text x="240" y="176" font-family="Comic Sans MS, cursive" font-size="12" fill="#111">people</text>
  <!-- Author -->
  <text x="140" y="328" text-anchor="middle" font-family="Arial" font-size="9" fill="#d1d5db">Written by</text>
  <text x="140" y="348" text-anchor="middle" font-family="Arial" font-weight="700" font-size="15" fill="#ffffff">Jean Paterson</text>
</svg>
`)

/** 3D book mockup for Novel Marketing Plan */
const BOOK_3D_DEVOTED = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 290" width="220" height="290">
  <rect width="220" height="290" fill="transparent"/>
  <!-- Book spine/pages -->
  <polygon points="175,18 194,26 194,255 175,268" fill="#d1d5db"/>
  <polygon points="172,22 184,26 184,254 172,262" fill="#f3f4f6"/>
  <!-- Front cover -->
  <polygon points="24,30 175,18 175,268 24,250" fill="#27292c"/>
  <polygon points="24,30 175,18 175,125 24,125" fill="#e5e7eb"/>
  <text x="100" y="54" text-anchor="middle" font-family="Georgia, serif" font-size="7" fill="#374151">‘The sweetest smiles hold the darkest secrets.’</text>
  <text x="100" y="95" text-anchor="middle" font-family="Impact, sans-serif" font-size="11" fill="#c0392b">THE</text>
  <text x="100" y="128" text-anchor="middle" font-family="Impact, sans-serif" font-size="34" fill="#c0392b">DEVOTED</text>
  <text x="100" y="232" text-anchor="middle" font-family="Arial" font-size="8" fill="#d1d5db">Written by</text>
  <text x="100" y="248" text-anchor="middle" font-family="Arial" font-weight="700" font-size="12" fill="#ffffff">Jean Paterson</text>
</svg>
`)

/** B&W window silhouette */
const PHOTO_WINDOW_SILHOUETTE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#9ca3af"/>
  <g stroke="#6b7280" stroke-width="2">
    <line x1="20" y1="0" x2="20" y2="160"/><line x1="45" y1="0" x2="45" y2="160"/>
    <line x1="70" y1="0" x2="70" y2="160"/><line x1="95" y1="0" x2="95" y2="160"/>
    <line x1="120" y1="0" x2="120" y2="160"/><line x1="145" y1="0" x2="145" y2="160"/>
  </g>
  <path d="M115 160 C118 105 135 88 160 88 C185 88 202 105 205 160 Z" fill="#18181b"/>
  <ellipse cx="160" cy="64" rx="20" ry="24" fill="#18181b"/>
</svg>
`)

/** Character avatars */
const AVATAR_OLIVIA = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#64748b"/><path d="M22 120 C26 82 40 72 60 72 C80 72 94 82 98 120 Z" fill="#1e293b"/><ellipse cx="60" cy="48" rx="18" ry="22" fill="#e2b49a"/><path d="M40 44 C40 24 80 24 80 44" fill="#334155"/></svg>`)
const AVATAR_GUS = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#475569"/><path d="M22 120 C26 82 40 72 60 72 C80 72 94 82 98 120 Z" fill="#334155"/><ellipse cx="60" cy="48" rx="18" ry="22" fill="#8d5524"/><path d="M42 42 C42 22 78 22 78 42" fill="#cbd5e1"/></svg>`)
const AVATAR_FATHER = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#94a3b8"/><path d="M22 120 C26 82 40 72 60 72 C80 72 94 82 98 120 Z" fill="#111827"/><rect x="52" y="72" width="16" height="8" fill="#ffffff"/><ellipse cx="60" cy="48" rx="18" ry="22" fill="#f1c27d"/><path d="M42 38 C42 22 78 22 78 38" fill="#e2e8f0"/></svg>`)
const AVATAR_GENERIC = (bg: string, hair: string, skin: string) => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="${bg}"/><path d="M24 120 C28 84 42 74 60 74 C78 74 92 84 96 120 Z" fill="#1e293b"/><ellipse cx="60" cy="48" rx="17" ry="21" fill="${skin}"/><path d="M42 42 C42 22 78 22 78 42" fill="${hair}"/></svg>`)

/** Police portrait + badge for Character Profile */
const PHOTO_OLIVIA_POLICE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 200" width="280" height="200">
  <rect width="280" height="200" fill="#64748b"/>
  <rect x="180" y="0" width="100" height="200" fill="#94a3b8" opacity="0.5"/>
  <path d="M68 200 C74 135 102 115 148 115 C194 115 218 135 224 200 Z" fill="#1e293b"/>
  <ellipse cx="148" cy="76" rx="28" ry="34" fill="#d9a684"/>
  <path d="M120 68 C122 40 174 40 176 68 Z" fill="#334155"/>
  <!-- Metropolitan Police badge -->
  <circle cx="48" cy="145" r="32" fill="#9ca3af" stroke="#e5e7eb" stroke-width="3"/>
  <circle cx="48" cy="145" r="20" fill="#374151"/>
  <text x="48" y="150" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="14" fill="#ffffff">ER</text>
</svg>
`)

/** Police academy graduates photo */
const PHOTO_CID_GRADUATES = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 180" width="280" height="180">
  <rect width="280" height="180" fill="#cbd5e1"/>
  <rect y="120" width="280" height="60" fill="#475569"/>
  <circle cx="68" cy="74" r="22" fill="#e2b49a"/><path d="M35 180 C38 112 98 112 102 180 Z" fill="#1e293b"/>
  <circle cx="142" cy="52" r="24" fill="#8d5524"/><path d="M102 180 C106 92 178 92 182 180 Z" fill="#1e293b"/>
  <circle cx="218" cy="72" r="22" fill="#f1c27d"/><path d="M184 180 C188 110 248 110 252 180 Z" fill="#1e293b"/>
</svg>
`)

/** Story Outline & World Building & Research scene photos */
const SCENE_MONTROSE_CASTLE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><rect width="240" height="160" fill="#7dd3fc"/><polygon points="0,160 80,85 170,120 240,70 240,160" fill="#3f6212"/><rect x="52" y="46" width="84" height="58" fill="#f1f5f9"/><polygon points="52,46 66,24 80,46" fill="#334155"/><polygon points="108,46 122,20 136,46" fill="#334155"/></svg>`)
const SCENE_MISSING_POSTER = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><rect width="240" height="160" fill="#292524"/><polygon points="65,18 195,8 175,152 42,142" fill="#d6d3d1"/><text x="122" y="42" text-anchor="middle" font-family="Impact" font-size="22" fill="#991b1b" transform="rotate(-6 122 42)">MISSING</text><rect x="88" y="62" width="52" height="56" fill="#57534e"/></svg>`)
const SCENE_NIGHT_SILHOUETTE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><rect width="240" height="160" fill="#0f172a"/><circle cx="120" cy="40" r="3" fill="#fef08a"/><path d="M84 160 C86 105 102 88 120 88 C138 88 154 105 156 160 Z" fill="#020617"/><circle cx="120" cy="68" r="18" fill="#020617"/></svg>`)
const SCENE_TUNNELS = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><rect width="240" height="160" fill="#1c1917"/><ellipse cx="110" cy="95" rx="65" ry="75" fill="#451a03"/><ellipse cx="105" cy="95" rx="30" ry="45" fill="#92400e"/><circle cx="102" cy="95" r="8" fill="#fef08a"/><rect x="155" y="42" width="68" height="32" fill="#d6b48c" transform="rotate(-12 189 58)"/><text x="164" y="62" font-family="Arial" font-size="9" fill="#451a03" transform="rotate(-12 189 58)">TO STREET</text></svg>`)
const SCENE_RESCUE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><rect width="240" height="160" fill="#4d7c0f"/><circle cx="135" cy="48" r="22" fill="#e2b49a"/><path d="M90 160 L108 72 L168 76 L178 160 Z" fill="#d6d3d1"/><circle cx="88" cy="68" r="18" fill="#e2b49a"/><path d="M62 128 L115 88 L125 135 Z" fill="#b45309"/></svg>`)

/** World building map & locations */
const MAP_SCOTLAND_GREY = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 400" width="420" height="400">
  <rect width="420" height="400" fill="#ffffff"/>
  <path d="M40 40 L210 20 L255 95 L230 140 L310 185 L345 265 L370 350 L290 385 L180 390 L60 360 L20 220 Z" fill="#8b8e93" stroke="#ffffff" stroke-width="2"/>
  <path d="M90 120 L240 155 M140 220 L315 240 M180 120 L195 320" stroke="#a1a4a9" stroke-width="1" stroke-dasharray="3 3"/>
</svg>
`)
const SCENE_HIGHLANDS = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><rect width="240" height="150" fill="#bae6fd"/><polygon points="0,150 55,65 130,95 210,55 240,85 240,150" fill="#4d7c0f"/></svg>`)
const SCENE_PUB_PEOPLE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><rect width="240" height="150" fill="#3f2e21"/><circle cx="65" cy="68" r="18" fill="#e2b49a"/><circle cx="120" cy="62" r="18" fill="#f1c27d"/><circle cx="178" cy="70" r="18" fill="#d9a684"/><rect x="30" y="95" width="180" height="55" fill="#1e293b"/></svg>`)
const SCENE_CAVES = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><rect width="240" height="150" fill="#78350f"/><ellipse cx="72" cy="85" rx="46" ry="52" fill="#451a03"/><ellipse cx="172" cy="88" rx="48" ry="50" fill="#451a03"/><circle cx="178" cy="88" r="16" fill="#fef3c7"/></svg>`)
const SCENE_CLIFFS = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><rect width="240" height="150" fill="#1e3a5f"/><polygon points="100,150 135,20 240,20 240,150" fill="#d6d3d1"/><polygon points="150,150 175,55 240,55 240,150" fill="#a8a29e"/></svg>`)
const SCENE_SEASIDE_VILLAGE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><rect width="240" height="90" fill="#93c5fd"/><rect y="90" width="240" height="60" fill="#1e3a8a"/><rect x="18" y="32" width="38" height="58" fill="#dc2626"/><rect x="60" y="38" width="36" height="52" fill="#f59e0b"/><rect x="100" y="30" width="38" height="60" fill="#3b82f6"/><polygon points="48,118 145,118 135,134 58,134" fill="#ef4444"/></svg>`)

/** Moodboard imagery */
const MOOD_HOLDING_HANDS = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 280"><rect width="220" height="280" fill="#d1d5db"/><path d="M10 0 L95 135 L125 135 L210 0 Z" fill="#4b5563"/><ellipse cx="110" cy="175" rx="34" ry="52" fill="#374151"/></svg>`)
const MOOD_NIGHT_HOUSE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 180"><rect width="260" height="180" fill="#18181b"/><polygon points="45,85 130,30 215,85 215,170 45,170" fill="#d4d4d8"/><rect x="75" y="95" width="22" height="28" fill="#27272a"/><rect x="125" y="95" width="22" height="28" fill="#27272a"/></svg>`)
const MOOD_MISSING_RED = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 270"><rect width="220" height="270" fill="#e5e7eb"/><text x="110" y="58" text-anchor="middle" font-family="Impact" font-size="44" fill="#1f2937">MISSING</text><rect x="52" y="78" width="116" height="130" fill="#d1d5db"/><path d="M88 205 L94 115 C96 98 124 98 126 115 L132 205 Z" fill="#b91c1c"/><text x="110" y="242" text-anchor="middle" font-family="Arial" font-size="10" fill="#374151">IN 50 METERS RADIUS</text></svg>`)
const MOOD_CENSORED_FACE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#050505"/><ellipse cx="100" cy="95" rx="44" ry="56" fill="#404040"/><path d="M40 125 L165 118 L45 138 L160 132" stroke="#9ca3af" stroke-width="10" stroke-linecap="round"/></svg>`)
const MOOD_PENTAGRAM = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" fill="#ffffff"/><circle cx="80" cy="80" r="56" fill="none" stroke="#111" stroke-width="2"/><circle cx="80" cy="80" r="46" fill="none" stroke="#111" stroke-width="1.5"/><polygon points="80,28 96,120 34,64 126,64 64,120" fill="none" stroke="#111" stroke-width="2"/></svg>`)
const MOOD_FOGGY_FOREST = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 280"><rect width="220" height="280" fill="#d1d5db"/><path d="M0 0 L45 280 L0 280 Z M220 0 L175 280 L220 280 Z" fill="#374151"/><circle cx="110" cy="245" r="5" fill="#1f2937"/><rect x="107" y="250" width="6" height="18" fill="#1f2937"/></svg>`)

/** Three Act Structure tension curve */
const CURVE_THREE_ACT = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320" width="640" height="320">
  <rect width="640" height="320" fill="transparent"/>
  <path d="M18 302 L120 302 L185 162 L212 204 L245 86 L265 118 L328 18 L398 164 L418 152 L485 298 L615 302" fill="none" stroke="#4f7df3" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`)

/** Research weather chart & map */
const CHART_WEATHER = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 110"><rect width="220" height="110" fill="#ffffff"/><path d="M20 85 Q110 15 200 85 L200 95 L20 95 Z" fill="#fca5a5"/><path d="M20 85 Q110 35 200 85 L200 95 L20 95 Z" fill="#93c5fd" opacity="0.8"/></svg>`)
const PHOTO_CROSS_SILHOUETTE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 140"><rect width="240" height="140" fill="#64748b"/><line x1="120" y1="22" x2="120" y2="120" stroke="#111" stroke-width="6"/><line x1="92" y1="48" x2="148" y2="48" stroke="#111" stroke-width="6"/><circle cx="80" cy="90" r="10" fill="#111"/><path d="M66 140 L72 102 L88 102 L94 140 Z" fill="#111"/><circle cx="160" cy="86" r="10" fill="#111"/><path d="M146 140 L152 98 L168 98 L174 140 Z" fill="#111"/></svg>`)
const MAP_MONTROSE_GOOGLE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><rect width="240" height="150" fill="#bae6fd"/><polygon points="0,0 135,0 165,65 110,150 0,150" fill="#e5e7eb"/><path d="M40 20 L95 140 M15 70 L145 55" stroke="#ffffff" stroke-width="4"/></svg>`)

/** Author photo for Novel Marketing Plan */
const PHOTO_AUTHOR_BW = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 220" width="240" height="220">
  <rect width="240" height="220" fill="#1f2937"/>
  <circle cx="120" cy="95" r="56" fill="#9ca3af"/>
  <ellipse cx="120" cy="102" rx="34" ry="42" fill="#d1d5db"/>
  <path d="M64 220 C70 155 92 142 120 142 C148 142 170 155 176 220 Z" fill="#4b5563"/>
  <path d="M138 195 Q172 172 215 192" fill="none" stroke="#ffffff" stroke-width="2"/>
</svg>
`)

// ---------------------------------------------------------------------------
// 11 Writing Templates (matching official Milanote Writing workflow)
// ---------------------------------------------------------------------------

/** 1. Novel Plan (Image 1) */
export const novelPlanTemplate: BoardTemplate = {
  id: 'writing-novel-plan',
  title: 'Novel Plan',
  description: 'Plan your novel with inspiration, research, structure, character boards, cover art, and chapter breakdown.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Column 1: Inspiration
    const inspCol = L.column(30, 30, 240, 480, 'Inspiration')
    L.inColumn(inspCol, 'note', 145, {
      text: '<p><strong>The Devoted</strong></p><p>Retired Deputy Sergeant Olivia McMaugh makes a new home in a sleepy seaside village in Scotland. As she settles into her new life she discovers the town has a very dark secret.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.boardRow(inspCol, 'Research', 'book', '#4b7ca5')
    L.boardRow(inspCol, 'Brainstorm', 'lightbulb', '#e07a7a')
    L.boardRow(inspCol, 'Moodboard', 'layout', '#9b2c2c')

    L.add('todo', 30, 530, 240, 145, {
      title: 'To do',
      tasks: [
        L.task('Finish Chapter 9'),
        L.task('Update cover art'),
        L.task('Send draft to editor'),
      ],
    })

    // Column 2: Structure
    const structCol = L.column(290, 30, 240, 680, 'Structure')
    L.boardRow(structCol, 'Outline', 'list', '#2b6cb0')
    L.boardRow(structCol, 'Plot', 'git-fork', '#718038')
    L.boardRow(structCol, 'World building', 'globe', '#5c5346')
    L.inColumn(structCol, 'file', 64, {
      fileName: 'Draft.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: 8 * 1024,
    })
    L.inColumn(structCol, 'note', 240, {
      text: '<p><strong>Welcome to Montrose</strong></p><p>Without the need of a door and unconcerned about the security-system alarm that has been set, the library patron arrives at three o\'clock in the morning...</p><p><mark style="background-color:#f9a8d4">For one like her, who knows not just a single history but many, libraries are not infrequently places of death.</mark></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(structCol, 'document', 64, {
      title: 'Chapter 1 (draft)',
      html: '<p>Without the need of a door and unconcerned about the security-system alarm that has been set, the library patron arrives at three o\'clock in the morning, as quiet as any of the many ghosts who reside here.</p>',
      appearance: 'icon',
    })

    // Column 3: Characters
    const charCol = L.column(550, 30, 240, 560, 'Characters')
    L.boardRow(charCol, 'Olivia McMaugh', 'user', '#475569')
    L.boardRow(charCol, 'Gus Robertson', 'user', '#334155')
    L.boardRow(charCol, 'Father Albert Stein', 'user', '#64748b')
    L.boardRow(charCol, 'Character relationships', 'users', '#4a5568')
    L.inColumn(charCol, 'image', 175, {
      ...image(PHOTO_WINDOW_SILHOUETTE, 240, 160),
      caption: 'Main theme: Good vs. Evil',
      showCaption: true,
    })

    // Right: Book cover + Chapter breakdown table
    L.add('image', 815, 30, 280, 380, image(COVER_THE_DEVOTED, 280, 380))

    L.add('note', 815, 430, 280, 38, {
      text: '<p><strong>Chapter breakdown</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })
    L.add('table', 815, 468, 280, 185, {
      headerRow: true,
      rows: [
        ['Chapter', 'Scenes', 'Word count'],
        ['1. Welcome to Chester', '1', '4,333'],
        ['2. The Corner Store', '3', '3,547'],
        ['3. Father Albert\'s Service', '2', '3,820'],
        ['4. The Doorway', '2', '4,149'],
        ['5. Don\'t Cross Him!', '1', '3,792'],
      ],
    })

    return L.elements
  },
}

/** 2. Character Profile (Image 2) */
export const characterProfileTemplate: BoardTemplate = {
  id: 'writing-character-profile',
  title: 'Character Profile',
  description: 'Build deep character profiles with appearance, characteristics, backstory, quirks, and character arc.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Column 1: Profile
    const profCol = L.column(30, 30, 250, 565, 'Profile')
    L.inColumn(profCol, 'image', 180, image(PHOTO_OLIVIA_POLICE, 280, 200))
    L.inColumn(profCol, 'table', 215, {
      headerRow: false,
      rows: [
        ['Name:', 'Det. Olivia Morales'],
        ['Born:', '22 February 1972, Stockbridge, Scotland'],
        ['Parents:', 'Simon Morales & Maria McMaugh (Spanish)'],
        ['Siblings:', 'Only child'],
        ['Married:', 'Divorced (previously married to Simon Schults for 4 years)'],
      ],
    })
    L.inColumn(profCol, 'file', 64, {
      fileName: 'Character Design.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: 8 * 1024,
    })

    // Column 2: Characteristics + Backstory
    const charCol = L.column(305, 30, 240, 380, 'Characteristics')
    L.inColumn(charCol, 'note', 165, {
      text: '<p><strong>Serious and sensitive</strong></p><p>She appears to be serious and can come across as quite standoff-ish. She discovers her strengths and weaknesses. She surprises herself daily and she surprises us as she mellows in her retired years.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(charCol, 'note', 150, {
      text: '<p><strong>Athletic and authoritative</strong></p><p>Decisive leader, sometimes inflexible; workaholic; Sometimes arrogant; Her management revolves around her career. Her authoritative personality is important when it comes to convincing people.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    const backCol = L.column(305, 430, 240, 255, 'Backstory')
    L.inColumn(backCol, 'note', 195, {
      text: '<p>Recently retired after 37 years as a Scottish police detective. Earned a scholarship to the academy after graduating with honours. Rose to Deputy Chief, serving 32 years. Her marriage failed due to work, and she and her ex-husband chose not to have children.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Column 3: Quirks & flaws
    const quirksCol = L.column(570, 30, 240, 360, 'Quirks & flaws')
    L.inColumn(quirksCol, 'note', 295, {
      text: '<p><strong>Daydreamer but haunted</strong></p><ul><li>Regularly looks up at the sky to think before making comments</li><li>Is nervous around men that admire her or show her attention</li><li>Only drinks beer from bottles</li><li>Readily puts herself in the way of danger without careful consideration</li><li>People underestimate her physical strength and intelligence</li><li>Gets frustrated when asked about her heritage</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Right: Graduates photo + Character Arc
    L.add('image', 835, 30, 270, 215, {
      ...image(PHOTO_CID_GRADUATES, 280, 180),
      caption: 'Criminal Investigations Division Graduates 2002',
      showCaption: true,
    })

    const beginsCard = L.add('note', 595, 480, 185, 110, {
      text: '<p><strong>She begins as...</strong></p><p>A tough and often hostile character that wants her personal space.</p>',
      backgroundColor: '#a7f3a0',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#1f2937',
    })
    const becomesCard = L.add('note', 875, 365, 195, 110, {
      text: '<p><strong>She becomes...</strong></p><p>A character that has a lot of love to give. This should be gradual and believable.</p>',
      backgroundColor: '#fb7185',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#1f2937',
    })

    L.line(beginsCard, becomesCard, {
      from: 'top',
      to: 'left',
      path: 'curved',
      color: '#2e3440',
      label: 'Character arc',
      tag: true,
    })

    return L.elements
  },
}

/** 3. Story Outline (Image 3) */
export const storyOutlineTemplate: BoardTemplate = {
  id: 'writing-story-outline',
  title: 'Story Outline',
  description: 'Outline your story chapter by chapter with scene cards, tags, drafts, and collaborator notes.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // 5 sequential columns
    const c1 = L.column(20, 30, 220, 540, '1. Arrives in Montrose')
    L.inColumn(c1, 'image', 145, image(SCENE_MONTROSE_CASTLE, 240, 160))
    L.inColumn(c1, 'note', 140, {
      text: '<p>Olivia arrives and starts her retirement life in Montrose</p><ul><li>Unpacks her belongings</li><li>Meets neighbour Janine</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c1, 'note', 110, {
      text: '<p>Begins to explore the local neighbourhood</p><ul><li>Surprised at how similar the houses and buildings are</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c1, 'document', 64, {
      title: 'Olivia arrives (draft 01)',
      html: '<p>Olivia unpacked the last crate of case files as the North Sea mist rolled across Montrose.</p>',
      appearance: 'icon',
    })

    const c2 = L.column(260, 30, 220, 565, '2. The missing boy')
    L.inColumn(c2, 'image', 145, image(SCENE_MISSING_POSTER, 240, 160))
    L.inColumn(c2, 'note', 175, {
      text: '<p>Gus meets Janine at the corner shop</p><ul><li><mark style="background-color:#fde047">Sees poster for missing boy</mark></li><li>Notices the circular symbols posted around town</li></ul><p><span style="background:#bae6fd;padding:2px 6px;border-radius:4px;font-size:11px">Sketch</span></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c2, 'note', 100, {
      text: '<p>Starts morning jog</p><ul><li>Notices the proximity of the store to Olivia\'s house.</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    const draftFile = L.inColumn(c2, 'file', 64, {
      fileName: 'Missing-Boy-draft.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: 8 * 1024,
    })

    const soniaNote = L.add('note', 275, 625, 220, 105, {
      text: '<p><strong>Sonia</strong> <span style="color:#8b95a5;font-size:11px">5 Aug 2025</span></p><p><span style="color:#4b7ca5">@Broc</span> let me know what you think of the Missing Boy chapter overview</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.line(soniaNote, draftFile, { from: 'top', to: 'bottom', path: 'straight', color: '#2e3440' })

    const c3 = L.column(500, 30, 220, 570, '3. Why doesn\'t anyone care?')
    L.inColumn(c3, 'image', 145, image(SCENE_NIGHT_SILHOUETTE, 240, 160))
    L.inColumn(c3, 'note', 195, {
      text: '<p>Father Albert is spotted on his morning run as are townspeople leaving church</p><ul><li><mark style="background-color:#fde047">Wonders why people don\'t seem to care about missing boy</mark></li><li>Gets lost running one morning</li></ul><p><span style="background:#fde68a;padding:2px 6px;border-radius:4px;font-size:11px">Needs research</span> <span style="background:#bae6fd;padding:2px 6px;border-radius:4px;font-size:11px">Sketch</span></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c3, 'note', 55, {
      text: '<p>⚠️ Finds entrance to hidden tunnels</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c3, 'note', 100, {
      text: '<p>People begin to turn on her</p><ul><li>Receives anonymous threats and phone calls (voice sounds like Janine)</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    const c4 = L.column(740, 30, 220, 610, '4. The hunt begins')
    L.inColumn(c4, 'image', 145, image(SCENE_TUNNELS, 240, 160))
    L.inColumn(c4, 'note', 175, {
      text: '<p>Visits local library to look up the history of missing persons in Montrose</p><ul><li>Finds multiple articles in the library catalogue about missing children</li></ul><p><span style="background:#fde68a;padding:2px 6px;border-radius:4px;font-size:11px">Needs research</span></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c4, 'note', 105, {
      text: '<p>Takes Gus to tunnels and they begin to explore</p><ul><li>Find tunnels between churches</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c4, 'note', 115, {
      text: '<p><mark style="background-color:#bef264">Discover missing boy behind locked door that can\'t be accessed</mark></p><ul><li>Gets chased out of tunnels but Gus goes missing</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    const c5 = L.column(980, 30, 220, 520, '5. The rescue')
    L.inColumn(c5, 'image', 145, image(SCENE_RESCUE, 240, 160))
    L.inColumn(c5, 'note', 170, {
      text: '<p>Intruder breaks into Olivia\'s house, but she catches and stops them</p><ul><li>Authorities are called</li><li>Olivia goes back to the tunnels to find Gus and the boy. Finds multiple entrances</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c5, 'note', 75, {
      text: '<p>Final battle between Olivia and Father Albert Stein and Janine</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c5, 'note', 60, {
      text: '<p>Olivia, Gus and the boy escape</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Arrows between columns
    L.line(c1, c2, { from: 'right', to: 'left', path: 'straight', color: '#2e3440' })
    L.line(c2, c3, { from: 'right', to: 'left', path: 'straight', color: '#2e3440' })
    L.line(c3, c4, { from: 'right', to: 'left', path: 'straight', color: '#2e3440' })
    L.line(c4, c5, { from: 'right', to: 'left', path: 'straight', color: '#2e3440' })

    return L.elements
  },
}

/** 4. World Building (Image 4) */
export const worldBuildingTemplate: BoardTemplate = {
  id: 'writing-world-building',
  title: 'World Building',
  description: 'Document geography, culture, inhabitants, history, and map key story locations.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Column 1: Place
    const placeCol = L.column(30, 30, 230, 585, 'Place')
    L.inColumn(placeCol, 'image', 135, image(SCENE_HIGHLANDS, 240, 150))
    L.inColumn(placeCol, 'note', 145, {
      text: '<p><strong>Geography</strong></p><p><strong>Climate</strong><br/>Mostly temperate and oceanic. Avg. 18°C</p><p><strong>Resources</strong><br/>Coal, zinc, iron, fishing, food &amp; forestry</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(placeCol, 'note', 225, {
      text: '<p><strong>Culture</strong></p><p><strong>Food</strong><br/>Fresh fish, grouse, cured meat and cheese, Gin, Whisky.</p><p><strong>Fashion</strong><br/>A booming textile industry boasts clients such as Chanel, Hermès, Gucci, LV</p><p><strong>Technology</strong><br/>Renewable energy, medical imaging, life sciences and photonics.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Column 2: People
    const peopleCol = L.column(280, 30, 230, 595, 'People')
    L.inColumn(peopleCol, 'image', 175, {
      ...image(SCENE_PUB_PEOPLE, 240, 150),
      caption: 'Lively modern culture',
      showCaption: true,
    })
    L.inColumn(peopleCol, 'note', 285, {
      text: '<p><strong>Inhabitants</strong><br/>Over 66 million people lived in the United Kingdom (UK) in 2018.</p><p><strong>Social structure</strong><br/>Highland societies were divided into tribal groups called clans. Clans were family-oriented and bore the chief\'s name.</p><p><strong>Politics</strong><br/>A democracy, being represented in both the Parliament and the U.K.</p><p><strong>Religion</strong><br/>Christianity was the largest religion.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.boardRow(peopleCol, 'History', 'book', '#8ecae6')

    // Center-right: Scotland / Montrose map + pinned locations
    const mapImg = L.add('image', 540, 40, 440, 460, image(MAP_SCOTLAND_GREY, 420, 400))

    const oliviasHouse = L.add('note', 595, 10, 115, 48, {
      text: '<p><strong>Olivia\'s House</strong></p>',
      backgroundColor: '#dfbe7f',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#1f2937',
    })
    const cavesImg = L.add('image', 935, 70, 210, 165, {
      ...image(SCENE_CAVES, 240, 150),
      caption: 'The caves',
      showCaption: true,
    })
    const cliffsImg = L.add('image', 945, 295, 210, 140, image(SCENE_CLIFFS, 240, 150))
    const crimeScene = L.add('note', 965, 495, 125, 48, {
      text: '<p><strong>Crime scene</strong></p>',
      backgroundColor: '#dc2626',
      textColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
    })
    const seasideImg = L.add('image', 550, 460, 210, 165, {
      ...image(SCENE_SEASIDE_VILLAGE, 240, 150),
      caption: 'Seaside village',
      showCaption: true,
    })

    L.line(oliviasHouse, mapImg, { from: 'bottom', to: 'top', path: 'straight', color: '#d9b46c' })
    L.line(cavesImg, mapImg, { from: 'left', to: 'right', path: 'straight', color: '#2e3440' })
    L.line(cliffsImg, mapImg, { from: 'left', to: 'right', path: 'straight', color: '#2e3440' })
    L.line(crimeScene, mapImg, { from: 'top', to: 'right', path: 'straight', color: '#dc2626' })
    L.line(seasideImg, mapImg, { from: 'top', to: 'bottom', path: 'straight', color: '#2e3440' })

    return L.elements
  },
}

/** 5. Character Relationship Map (Image 5) */
export const characterRelationshipMapTemplate: BoardTemplate = {
  id: 'writing-character-relationship-map',
  title: 'Character Relationship Map',
  description: 'Visualize character connections, locations, allies, enemies, and protagonist arcs.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'Network',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    L.add('heading', 160, 25, 220, 40, { text: 'Primary characters', size: 'medium' })
    L.add('heading', 840, 25, 240, 40, { text: 'Supporting characters', size: 'medium' })

    // Location hubs
    const montrose = L.add('note', 340, 235, 130, 56, {
      text: '<p><strong>Montrose</strong></p>',
      backgroundColor: '#3a3d42',
      textColor: '#ffffff',
      textAlign: 'center',
      compact: true,
      fontSize: 'small',
    })
    const edinburgh = L.add('note', 720, 295, 130, 56, {
      text: '<p><strong>Edinburgh</strong></p>',
      backgroundColor: '#3a3d42',
      textColor: '#ffffff',
      textAlign: 'center',
      compact: true,
      fontSize: 'small',
    })

    // Protagonist: Olivia McMaugh (with green circle)
    const olivia = L.boardTile(525, 445, 'Olivia McMaugh', 'user', '#475569')
    L.add('draw', 515, 425, 150, 145, {
      strokeColor: '#84cc16',
      strokeWidth: 3,
      points: [
        { x: 75, y: 6 },
        { x: 135, y: 24 },
        { x: 145, y: 74 },
        { x: 118, y: 128 },
        { x: 64, y: 138 },
        { x: 16, y: 112 },
        { x: 6, y: 60 },
        { x: 34, y: 16 },
        { x: 82, y: 6 },
      ],
    })
    L.add('heading', 535, 610, 140, 36, { text: 'Protagonist', size: 'medium' })

    // Primary characters
    const gus = L.boardTile(195, 95, 'Gus Robertson', 'user', '#475569')
    const father = L.boardTile(80, 185, 'Father Albert Stein', 'user', '#64748b')
    const janine = L.boardTile(10, 310, 'Janine Haddock', 'user', '#64748b')
    const brad = L.boardTile(155, 375, 'Brad O\'Neill', 'user', '#475569')
    const sherif = L.boardTile(285, 415, 'Sherif A. Simmons', 'user', '#64748b')
    const jeremy = L.boardTile(530, 35, 'Jeremy (Missing)', 'user', '#94a3b8')

    // Supporting characters
    const maria = L.boardTile(775, 95, 'Maria (sister)', 'user', '#64748b')
    const mike = L.boardTile(940, 140, 'Sgt. Mike Rodhes', 'user', '#94a3b8')
    const robert = L.boardTile(1035, 295, 'Robert (ex husband)', 'user', '#64748b')

    // Legend
    L.add('note', 775, 445, 115, 44, {
      text: '<p><span style="color:#dc2626">✕ &nbsp; Enemies</span></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#dc2626',
    })
    L.add('note', 775, 498, 115, 44, {
      text: '<p><span style="color:#16a34a">✅ Friends</span></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#16a34a',
    })

    // Connectors
    const dark = { color: '#2e3440', path: 'straight' as const }
    L.line(olivia, montrose, { ...dark, from: 'top', to: 'bottom', arrow: false })
    L.line(olivia, edinburgh, { ...dark, from: 'top', to: 'bottom', arrow: false })
    L.line(olivia, jeremy, { ...dark, from: 'top', to: 'bottom' })
    L.line(montrose, gus, { ...dark, from: 'left', to: 'right' })
    L.line(montrose, father, { ...dark, from: 'left', to: 'right' })
    L.line(montrose, janine, { ...dark, from: 'left', to: 'right' })
    L.line(montrose, brad, { ...dark, from: 'left', to: 'right' })
    L.line(montrose, sherif, { ...dark, from: 'bottom', to: 'top' })
    L.line(jeremy, gus, { ...dark, from: 'left', to: 'right', dash: 'dashed', path: 'curved' })
    L.line(edinburgh, maria, { ...dark, from: 'top', to: 'bottom' })
    L.line(edinburgh, mike, { ...dark, from: 'top', to: 'left' })
    L.line(edinburgh, robert, { ...dark, from: 'right', to: 'left' })

    return L.elements
  },
}

/** 6. Novel Moodboard (Image 6) */
export const novelMoodboardTemplate: BoardTemplate = {
  id: 'writing-novel-moodboard',
  title: 'Novel Moodboard',
  description: 'Collect atmospheric imagery, color swatches, themes, video clips, and typography references.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'Palette',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    L.add('image', 30, 125, 220, 310, {
      ...image(MOOD_HOLDING_HANDS, 220, 280),
      caption: 'New love',
      showCaption: true,
    })
    L.add('image', 180, 65, 310, 200, image(MOOD_NIGHT_HOUSE, 260, 180))
    L.add('color', 265, 280, 105, 115, { hex: '#c03939', name: 'Mojo' })
    L.add('color', 380, 280, 105, 115, { hex: '#2b2b2b', name: 'Mine Shaft' })

    L.add('link', 265, 415, 225, 205, {
      url: 'https://arthub.co/pexels-ivan-khmelyuk-8043335.mp4',
      title: 'pexels-ivan-khmelyuk-8043335.mp4',
      description: 'Download · 40.9 MB',
      domain: 'pexels-ivan-khmelyuk-8043335.mp4',
      imageUrl: SCENE_TUNNELS,
      status: 'success',
    })

    L.add('image', 505, 40, 225, 280, image(MOOD_MISSING_RED, 220, 270))
    L.add('image', 505, 340, 225, 165, {
      ...image(MOOD_FOGGY_FOREST, 220, 280),
      caption: 'Hidden tunnels under the town',
      showCaption: true,
    })
    L.add('file', 555, 530, 140, 110, {
      fileName: 'Typography.ai',
      mimeType: 'application/postscript',
      size: 838 * 1024,
    })

    L.add('image', 745, 25, 200, 200, image(MOOD_CENSORED_FACE, 200, 200))
    L.add('image', 745, 240, 135, 145, image(MOOD_PENTAGRAM, 160, 160))
    L.add('note', 745, 398, 135, 150, {
      text: '<p><strong>Themes</strong></p><p>Empathy<br/>Finding solace<br/>Higher powers<br/>Unlikely comradery<br/>Supernatural</p>',
      backgroundColor: '#2b2b2b',
      textColor: '#ffffff',
      fontSize: 'small',
    })

    L.add('image', 895, 175, 230, 315, {
      ...image(MOOD_FOGGY_FOREST, 220, 280),
      caption: 'Isolation',
      showCaption: true,
    })

    return L.elements
  },
}

/** 7. Three Act Structure (Image 7) */
export const threeActStructureTemplate: BoardTemplate = {
  id: 'writing-three-act-structure',
  title: 'Three Act Structure',
  description: 'Plot background, rising action, setbacks, climax, falling action, and resolution across Acts 1–3.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'GitFork',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Tension curve image across the bottom-center
    const curve = L.add('image', 245, 255, 640, 320, {
      ...image(CURVE_THREE_ACT, 640, 320),
      backgroundRemoved: true,
    })

    // Act 1 / 2 / 3 labels
    L.add('heading', 280, 585, 80, 32, { text: 'Act 1', size: 'medium' })
    L.add('heading', 530, 585, 80, 32, { text: 'Act 2', size: 'medium' })
    L.add('heading', 785, 585, 80, 32, { text: 'Act 3', size: 'medium' })

    // Story beat cards
    const background = L.add('note', 25, 330, 235, 185, {
      text: '<p><strong>Background</strong></p><ul><li>Olivia moves into town</li><li>Meets the townspeople and Gus at the local general store</li><li>Discovers a boy has gone missing</li><li>Olivia begins to investigate the town\'s history</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    const conflict = L.add('note', 105, 90, 235, 165, {
      text: '<p><strong>Conflict &amp; rising action</strong></p><ul><li>Olivia discovers a pattern of missing children from 1908 onwards</li><li>Discovers doorway to underground tunnels</li><li>Develops feelings for Gus</li><li>Receives anonymous threats</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    const climax = L.add('note', 445, 35, 240, 155, {
      text: '<p><strong>Climax</strong></p><ul><li>Olivia and Gus discover the hidden tunnels and begin exploring them</li><li>Find a chamber where the cult leaders gather</li><li>They\'re caught and try to escape but Gus goes missing</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    const falling = L.add('note', 775, 125, 235, 165, {
      text: '<p><strong>Falling action</strong></p><ul><li>Olivia returns to the tunnels to rescue the boy and Gus</li><li>Father Albert Stein rallies the cult leaders to capture Olivia</li><li>Finds Gus and the missing boy</li><li>Olivia faces and kills Albert Stein</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    const resolution = L.add('note', 855, 365, 235, 130, {
      text: '<p><strong>Resolution</strong></p><ul><li>Olivia, Gus and the boy flee Montrose</li><li>Police are sent to arrest ring leaders and investigate the tunnels</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Setback cards
    const setback1 = L.add('note', 435, 480, 140, 95, {
      text: '<p><strong>Setback 1</strong><br/>Father Albert tries to sabotage Olivia\'s investigation</p>',
      backgroundColor: '#ef4444',
      textColor: '#ffffff',
      fontSize: 'small',
      compact: true,
    })
    const setback2 = L.add('note', 490, 400, 145, 85, {
      text: '<p><strong>Setback 2</strong><br/>The townspeople turn on Olivia and Gus</p>',
      backgroundColor: '#ef4444',
      textColor: '#ffffff',
      fontSize: 'small',
      compact: true,
    })

    // Connectors
    L.line(background, curve, { from: 'right', to: 'left', dash: 'dashed', path: 'straight', color: '#2e3440' })
    L.line(conflict, curve, { from: 'bottom', to: 'left', dash: 'dashed', path: 'straight', color: '#2e3440', label: 'Happens over 5 days', tag: true })
    L.line(climax, curve, { from: 'bottom', to: 'top', dash: 'dashed', path: 'straight', color: '#2e3440' })
    L.line(falling, curve, { from: 'bottom', to: 'right', dash: 'dashed', path: 'straight', color: '#2e3440', label: 'Happens over 2 days', tag: true })
    L.line(resolution, curve, { from: 'bottom', to: 'right', dash: 'dashed', path: 'straight', color: '#2e3440' })
    L.line(setback1, curve, { from: 'top', to: 'bottom', path: 'straight', color: '#ef4444' })
    L.line(setback2, curve, { from: 'top', to: 'bottom', path: 'straight', color: '#ef4444' })

    return L.elements
  },
}

/** 8. Story Map (Image 8) */
export const storyMapTemplate: BoardTemplate = {
  id: 'writing-story-map',
  title: 'Story Map',
  description: 'Answer the 6 core story questions: Premise, Stakes, Core Conflict, Resolution, Lesson, and Genre.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    const c1 = L.column(20, 30, 185, 450, '1. The Premise')
    L.inColumn(c1, 'note', 100, {
      text: '<p><strong>In 20 words or less, what is this novel about at its core?</strong></p><p>Try a "what if" question.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c1, 'note', 110, {
      text: '<p>Putting old demons to rest by wrestling with modern day ones. Finding true love and the person that understands you.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c1, 'image', 135, image(PHOTO_WINDOW_SILHOUETTE, 240, 160))

    const c2 = L.column(218, 30, 185, 450, '2. The Stakes')
    L.inColumn(c2, 'note', 100, {
      text: '<p><strong>What are the stakes?</strong></p><p>If the story ended in tragedy, what would that look like?</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c2, 'note', 85, {
      text: '<p>The protagonist is kept prisoner by the townspeople.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c2, 'image', 135, image(SCENE_NIGHT_SILHOUETTE, 240, 160))

    const c3 = L.column(416, 30, 185, 450, '3. The Core Conflict')
    L.inColumn(c3, 'note', 95, {
      text: '<p><strong>In the core conflict of the story, what are the opposing sides?</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c3, 'note', 95, {
      text: '<ul><li>External: Olivia and Father Albert</li><li>Internal: Olivia vs. her tragic past</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c3, 'image', 135, image(SCENE_RESCUE, 240, 160))

    const c4 = L.column(614, 30, 185, 470, '4. The Resolution')
    L.inColumn(c4, 'note', 110, {
      text: '<p><strong>How does the core conflict resolve?</strong></p><p>What happens at the end of your story? Does the protagonist succeed? Fail?</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c4, 'note', 130, {
      text: '<p>Olivia discovers the missing boy, uncovers the town\'s dark underground cult and finds true love with Gus.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c4, 'image', 135, image(SCENE_TUNNELS, 240, 160))

    const c5 = L.column(812, 30, 185, 450, '5. The Lesson')
    L.inColumn(c5, 'note', 100, {
      text: '<p><strong>What is the moral of your story?</strong></p><p>What will the main character(s) learn, and what transformation will they undergo?</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c5, 'note', 105, {
      text: '<p>Olivia learns to let someone truly love her and that she has always been a powerful and intelligent police detective.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c5, 'image', 135, image(MOOD_HOLDING_HANDS, 220, 280))

    const c6 = L.column(1010, 30, 185, 450, '6. Other Questions')
    L.inColumn(c6, 'note', 80, {
      text: '<p><strong>Answer the following, knowing it will change along the way.</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c6, 'note', 60, {
      text: '<p><strong>Word count goal:</strong> 100k words</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c6, 'note', 70, {
      text: '<p><strong>When will it take place?</strong><br/>~2020</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c6, 'note', 75, {
      text: '<p><strong>What is its paradigm?</strong><br/>Supernatural Horror</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(c6, 'note', 70, {
      text: '<p><strong>What is the genre?</strong><br/>Thriller</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    return L.elements
  },
}

/** 9. Research (Image 9) */
export const writingResearchTemplate: BoardTemplate = {
  id: 'writing-research',
  title: 'Research',
  description: 'Gather historical articles, maps, weather charts, video tours, quotes, and folklore notes.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Left column
    L.add('note', 20, 25, 225, 265, {
      text: '<p><strong>Montrose, UK (Scotland)</strong></p><p>Royal burgh (town) and North Sea port, council area and historic county of Angus, Scotland. Montrose received its first charter from David I of Scotland (reigned 1124–53) and was designated a royal burgh in 1352.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.add('note', 20, 305, 225, 130, {
      text: '<p><strong>Founded in: 1352 AD</strong><br/><strong>Population: 12,000</strong></p><p>Montrose is a hub for international trade and distribution. Connected by light rail from Edinburgh 35mins.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.add('image', 20, 445, 225, 135, {
      ...image(CHART_WEATHER, 220, 110),
      caption: 'Yearly weather patterns 1986-2021',
      showCaption: true,
    })

    // Second column
    L.add('link', 260, 25, 225, 255, {
      url: 'https://en.wikipedia.org/wiki/Montrose,_Angus',
      title: 'Montrose, Angus - Wikipedia',
      description: 'Montrose is a town and former royal burgh in Angus, Scotland. Situated 38 miles north of Dundee.',
      domain: 'en.wikipedia.org',
      imageUrl: SCENE_SEASIDE_VILLAGE,
      status: 'success',
    })
    L.add('note', 260, 295, 225, 115, {
      text: '<ul><li>Flooding from high seas</li><li>Occasional coastal erosion</li><li>Salt water dams and estuaries</li><li>Medieval churches</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.add('link', 260, 425, 225, 165, {
      url: 'https://www.espc.co.uk/blog/posts/2017/life-in-montrose',
      title: 'Life in Montrose: all you need to know about the town',
      description: 'Stunning views, fascinating culture and a strong sense of community in Scotland\'s East Coast.',
      domain: 'www.espc.co.uk',
      status: 'success',
    })
    L.add('document', 310, 605, 130, 85, {
      title: 'Medieval Churches',
      html: '<p>Montrose Old and St Andrew\'s (Auld Kirk), South and Ferryden, Dun and Hillside Church.</p>',
      appearance: 'icon',
    })

    // Third column
    L.add('link', 500, 25, 225, 195, {
      url: 'http://www.scottishchurches.org.uk/sites/montrose',
      title: 'Churches in Montrose, Tayside - Places of Worship in Scotland',
      description: 'Historic churches and coastal parishes in Tayside.',
      domain: 'www.scottishchurches.org.uk',
      imageUrl: SCENE_HIGHLANDS,
      status: 'success',
    })
    L.add('note', 500, 235, 225, 125, {
      text: '<p><em>“There are many churches in Montrose. Three belong to the Church of Scotland: Montrose Old and St Andrew\'s (\'Auld Kirk\'), Montrose: South and Ferryden, Dun and Hillside Church.”</em></p><p>Source: Father Simon</p>',
      backgroundColor: '#fde68a',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.add('image', 500, 385, 225, 165, {
      ...image(PHOTO_CROSS_SILHOUETTE, 240, 140),
      caption: 'Anglosaxon cross found in the salt estuaries',
      showCaption: true,
    })

    // Fourth & Fifth columns
    L.add('link', 745, 25, 225, 185, {
      url: 'https://youtu.be/xPfBmfjJ5oc',
      title: 'Montrose - More Vintage Views',
      description: 'Archival footage of Montrose streets and harbour.',
      domain: 'youtu.be',
      imageUrl: MOOD_NIGHT_HOUSE,
      status: 'success',
    })
    L.add('image', 745, 250, 165, 175, {
      ...image(SCENE_TUNNELS, 240, 160),
      caption: 'WWII tunnels',
      showCaption: true,
    })
    L.add('image', 745, 445, 225, 130, image(MOOD_NIGHT_HOUSE, 260, 180))

    const mapLink = L.add('link', 925, 185, 225, 220, {
      url: 'https://www.google.com/maps/place/Montrose,+UK',
      title: 'Montrose, UK',
      description: 'Google Maps view of Montrose harbour and coast.',
      domain: 'www.google.com',
      imageUrl: MAP_MONTROSE_GOOGLE,
      status: 'success',
    })
    const ghostNote = L.add('note', 985, 445, 210, 185, {
      text: '<p>What\'s a haunted castle without a Grey Lady? Here, it\'s said to be Lady Janet Douglas, a 16th century woman burned at the stake after claims of witchcraft emerged.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.line(ghostNote, mapLink, { from: 'top', to: 'bottom', path: 'straight', color: '#2e3440' })

    return L.elements
  },
}

/** 10. Story Brainstorm (Image 10) */
export const storyBrainstormTemplate: BoardTemplate = {
  id: 'writing-story-brainstorm',
  title: 'Story Brainstorm',
  description: 'Mind-map your synopsis across Characters, Setting, Situation, and Themes.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'GitFork',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Center Synopsis hub
    const synopsis = L.add('note', 430, 245, 230, 145, {
      text: '<p><strong>Synopsis</strong></p><p>Retired Deputy Sergeant Olivia McMaugh makes a new home in a sleepy seaside village in Scotland. As she settles into her new life she discovers the town has a very dark secret.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#4a5160',
    })

    // Top-left: Characters
    const fatherImg = L.add('image', 20, 45, 110, 165, {
      ...image(AVATAR_FATHER, 120, 120),
      caption: 'Father Albert Stein',
      showCaption: true,
    })
    const oliviaImg = L.add('image', 140, 30, 155, 165, {
      ...image(PHOTO_WINDOW_SILHOUETTE, 240, 160),
      caption: 'Protagonist: Olivia McMaugh',
      showCaption: true,
    })
    L.add('note', 265, 65, 145, 75, {
      text: '<p>General store owner<br/>Young boy</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 165, 215, 165, 85, {
      text: '<p>Townsfolk<br/>School teachers<br/>Church goers</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })

    // Top-right: Setting
    L.add('note', 735, 30, 145, 50, {
      text: '<p>Seaside village</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    const tunnelImg = L.add('image', 735, 90, 145, 135, {
      ...image(SCENE_TUNNELS, 240, 160),
      caption: 'Secret tunnels under town',
      showCaption: true,
    })
    L.add('note', 755, 240, 140, 50, {
      text: '<p>Winter / cold / snow</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('link', 895, 25, 235, 245, {
      url: 'https://en.wikipedia.org/wiki/Montrose,_Angus',
      title: 'Montrose, Angus - Wikipedia',
      description: 'Montrose is a town and former royal burgh in Angus, Scotland.',
      domain: 'en.wikipedia.org',
      imageUrl: SCENE_SEASIDE_VILLAGE,
      status: 'success',
    })

    // Bottom-left: Situation
    L.add('note', 55, 375, 140, 48, {
      text: '<p>Town hiding secrets</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('image', 20, 435, 135, 175, image(MOOD_MISSING_RED, 220, 270))
    const videoCard = L.add('link', 165, 435, 215, 175, {
      url: 'https://arthub.co/starting-a-new-life.mp4',
      title: 'Starting a new life.mp4',
      description: 'Download · 4.5 MB',
      domain: 'Starting a new life.mp4',
      imageUrl: SCENE_MONTROSE_CASTLE,
      status: 'success',
    })
    L.add('note', 65, 620, 130, 42, {
      text: '<p>Missing boy</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 175, 635, 165, 42, {
      text: '<p>Settling in to a new home</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })

    // Bottom-right: Themes
    L.add('image', 715, 440, 145, 140, image(MOOD_HOLDING_HANDS, 220, 280))
    const occultImg = L.add('image', 805, 385, 150, 175, {
      ...image(MOOD_PENTAGRAM, 160, 160),
      caption: 'Occult, worship',
      showCaption: true,
    })
    L.add('note', 715, 595, 155, 45, {
      text: '<p>True love</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 905, 445, 175, 45, {
      text: '<p>Thrill and excitement</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 905, 500, 175, 48, {
      text: '<p>Self reflection and healing</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 905, 565, 175, 48, {
      text: '<p>Secrecy and fear</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })

    // 4 labeled connectors from Synopsis
    L.line(synopsis, oliviaImg, { from: 'left', to: 'right', path: 'straight', color: '#2e3440', label: 'Characters', tag: true })
    L.line(synopsis, tunnelImg, { from: 'right', to: 'left', path: 'straight', color: '#2e3440', label: 'Setting', tag: true })
    L.line(synopsis, videoCard, { from: 'left', to: 'right', path: 'straight', color: '#2e3440', label: 'Situation', tag: true })
    L.line(synopsis, occultImg, { from: 'right', to: 'left', path: 'straight', color: '#2e3440', label: 'Themes', tag: true })

    return L.elements
  },
}

/** 11. Novel Marketing Plan (Image 11) */
export const novelMarketingPlanTemplate: BoardTemplate = {
  id: 'writing-novel-marketing-plan',
  title: 'Novel Marketing Plan',
  description: 'Plan your book launch with overview, goals, audience, promotion, launch timeline, and marketing budget.',
  category: 'Writing',
  headerColor: '#f59e0b',
  iconName: 'Calendar',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Left: Red Book overview card + 3D book + Brand assets tile
    L.add('note', 20, 30, 225, 290, {
      text: '<p><strong>Book overview</strong></p><p><em>“The Devoted follows retired Deputy Sergeant Olivia McMaugh as she uncovers a deadly secret in a quiet Scottish village—a gripping thriller of betrayal, trust, and suspense.”</em></p>',
      backgroundColor: '#a82323',
      textColor: '#ffffff',
      fontSize: 'small',
    })
    L.add('image', 45, 200, 175, 250, {
      ...image(BOOK_3D_DEVOTED, 220, 290),
      backgroundRemoved: true,
    })
    L.boardTile(65, 495, 'Brand assets', 'book', '#18181b')

    // Second column: Goals & audience + To do
    const goalsCol = L.column(265, 30, 230, 415, 'Goals & audience')
    L.inColumn(goalsCol, 'note', 265, {
      text: '<p><strong>Goals:</strong></p><ol><li><strong>Build a reader community:</strong> Engage 500 readers on Goodreads and Facebook through interactive events and exclusive content.</li><li><strong>Drive pre-orders and sales:</strong> Secure 1,000 pre-orders and focus on driving sales through Amazon and personal website.</li><li><strong>Generate reviews:</strong> Collect 100+ reviews on Goodreads and Amazon.</li></ol>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.boardRow(goalsCol, 'Target audience', 'users', '#78713a')

    L.add('todo', 265, 465, 230, 145, {
      title: 'To do',
      tasks: [
        L.task('Set up Amazon pre-order page', { done: true }),
        L.task('Design weekly pre-launch newsletters'),
        L.task('Launch a reader giveaway campaign'),
        L.task('Distribute ARCs to reviewers'),
      ],
    })

    // Third column: Promotion
    const promoCol = L.column(515, 30, 230, 585, 'Promotion')
    L.inColumn(promoCol, 'image', 225, {
      ...image(PHOTO_AUTHOR_BW, 240, 220),
      caption: 'Author photo',
      showCaption: true,
    })
    L.boardRow(promoCol, 'Social media calendar', 'calendar', '#5c5346')
    L.boardRow(promoCol, 'Newsletter', 'mail', '#60a5fa')
    const amazonDoc = L.inColumn(promoCol, 'document', 64, {
      title: 'Amazon listing',
      html: '<p>Thriller / Supernatural Suspense — Pre-order copy and category keywords.</p>',
      appearance: 'icon',
      iconColor: '#a82323',
    })

    // Right top: Launch timeline
    L.add('heading', 860, 25, 180, 36, { text: 'Launch timeline', size: 'medium' })
    const preLaunch = L.boardTile(775, 130, 'Pre launch', 'book', '#e2b4b4')
    const launchWeek = L.boardTile(905, 75, 'Launch week', 'rocket', '#5f8f50')
    const postLaunch = L.boardTile(1040, 130, 'Post launch', 'bar-chart', '#2b6cb0')

    L.line(preLaunch, launchWeek, { from: 'top', to: 'left', path: 'straight', color: '#2e3440', label: '1 week', tag: true })
    L.line(launchWeek, postLaunch, { from: 'right', to: 'top', path: 'straight', color: '#2e3440', label: '3 weeks', tag: true })

    // Right middle: Marketing budget table
    L.add('note', 775, 275, 345, 36, {
      text: '<p><strong>Marketing budget</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })
    L.add('table', 775, 311, 345, 215, {
      headerRow: true,
      rows: [
        ['Category', 'Description', 'Cost'],
        ['Editing', '2 x proofreading / Chapter revisions', '$960'],
        ['Cover design', '2 x design concepts', '$1,200'],
        ['Distribution', 'Upload to Draft2Digital and Apple Books', '$3,600'],
        ['Advertising', 'Social media ads / Amazon', '$2,200'],
        ['Newsletter', '2 x promotional emails', '$600'],
        ['Giveaway', '1 x promotional email', '$900'],
        ['', '', '$9,460'],
      ],
    })

    // Right bottom: Sonia's comment
    const soniaNote = L.add('note', 795, 550, 235, 115, {
      text: '<p><strong>Sonia</strong> <span style="color:#8b95a5;font-size:11px">25 July 2025</span></p><p><span style="color:#4b7ca5">@Broc</span> I\'ve added some genres to target in the Amazon listing. Let me know what you think</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.line(soniaNote, amazonDoc, { from: 'left', to: 'right', path: 'straight', color: '#2e3440' })

    return L.elements
  },
}

export const ALL_WRITING_TEMPLATES: BoardTemplate[] = [
  novelPlanTemplate,
  characterProfileTemplate,
  storyOutlineTemplate,
  worldBuildingTemplate,
  characterRelationshipMapTemplate,
  novelMoodboardTemplate,
  threeActStructureTemplate,
  storyMapTemplate,
  writingResearchTemplate,
  storyBrainstormTemplate,
  novelMarketingPlanTemplate,
]
