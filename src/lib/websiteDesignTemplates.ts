import type { BoardTemplate } from './boardTemplates'
import { layout, image } from './templateLayout'

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

// ---------------------------------------------------------------------------
// Custom SVG Artwork for the ArtHub Website Design series
// ---------------------------------------------------------------------------

/** Purple/pink/cream ArtHub hero mark */
const ARTHUB_HERO_PURPLE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 200" width="280" height="200">
  <rect width="280" height="200" fill="#5200ff"/>
  <circle cx="140" cy="95" r="56" fill="#ff148a"/>
  <polygon points="140,68 92,155 188,155" fill="#ede7df"/>
</svg>
`)

/** Video call thumbnail for User interviews */
const VIDEO_USER_INTERVIEW = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 165" width="280" height="165">
  <rect width="280" height="165" fill="#7c5c44"/>
  <rect x="0" y="105" width="280" height="60" fill="#9c7a5c"/>
  <!-- Laptop -->
  <polygon points="110,60 225,52 215,125 105,125" fill="#22262e"/>
  <rect x="116" y="64" width="96" height="54" fill="#d9e2ec"/>
  <!-- Person on screen -->
  <circle cx="164" cy="86" r="14" fill="#b88464"/>
  <path d="M142 118 C144 102 184 102 186 118 Z" fill="#4a5568"/>
  <!-- Foreground person -->
  <path d="M0 165 L0 28 C38 28 58 65 62 125 L108 135 L108 165 Z" fill="#3a3d42"/>
  <!-- Play button -->
  <circle cx="140" cy="82" r="22" fill="#181818" opacity="0.75"/>
  <polygon points="133,71 154,82 133,93" fill="#ffffff"/>
</svg>
`)

/** Figma preview: ArtHub Page Designs - ART FOR EVERYONE */
const FIGMA_ARTHUB_PREVIEW = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" width="320" height="260">
  <rect width="320" height="260" fill="#2b2b2b"/>
  <!-- White webpage canvas -->
  <rect x="52" y="16" width="216" height="244" fill="#ffffff"/>
  <!-- Header -->
  <rect x="64" y="24" width="12" height="12" rx="2" fill="#5200ff"/>
  <text x="80" y="34" font-family="Arial, sans-serif" font-weight="700" font-size="9" fill="#111">ArtHub</text>
  <line x1="175" y1="30" x2="235" y2="30" stroke="#cbd5e1" stroke-width="3"/>
  <rect x="242" y="25" width="18" height="9" rx="4" fill="#5200ff"/>
  <!-- Hero block -->
  <rect x="52" y="42" width="216" height="90" fill="#e5ded3"/>
  <text x="160" y="84" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="14" fill="#334155">ART FOR EVERYONE</text>
  <rect x="138" y="94" width="44" height="12" rx="6" fill="#ff148a"/>
  <!-- Two colored promo tiles -->
  <rect x="52" y="132" width="108" height="80" fill="#5200ff"/>
  <text x="106" y="176" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="7" fill="#ffffff">COMMUNITY CHOICE</text>
  <rect x="160" y="132" width="108" height="80" fill="#ff148a"/>
  <text x="214" y="176" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="7" fill="#ffffff">FEATURED ARTISTS</text>
  <!-- Zoom controls -->
  <rect x="284" y="196" width="24" height="50" rx="4" fill="#ffffff"/>
  <text x="296" y="214" text-anchor="middle" font-family="Arial" font-size="14" fill="#333">+</text>
  <text x="296" y="236" text-anchor="middle" font-family="Arial" font-size="14" fill="#333">-</text>
</svg>
`)

/** Orange impasto ArtHub logo card */
const ARTHUB_ORANGE_CARD = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 200" width="280" height="200">
  <rect width="280" height="200" fill="#f59e0b"/>
  <rect x="0" y="0" width="90" height="200" fill="#ea580c" opacity="0.65"/>
  <rect x="190" y="0" width="90" height="200" fill="#38bdf8" opacity="0.45"/>
  <path d="M40 0 L55 200 M120 0 L110 200 M210 0 L225 200" stroke="#fbbf24" stroke-width="12" opacity="0.5"/>
  <circle cx="54" cy="96" r="18" fill="#ffffff"/>
  <polygon points="54,82 40,108 68,108" fill="#0f766e"/>
  <text x="82" y="108" font-family="Arial, sans-serif" font-weight="800" font-size="34" fill="#ffffff">ArtHub</text>
</svg>
`)

/** Studio artist portrait for Target Audience */
const PHOTO_STUDIO_ARTIST = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220" width="260" height="220">
  <rect width="260" height="220" fill="#292524"/>
  <rect x="195" y="0" width="65" height="220" fill="#d6d3d1" opacity="0.4"/>
  <!-- Easel -->
  <line x1="25" y1="220" x2="65" y2="20" stroke="#78350f" stroke-width="8"/>
  <line x1="210" y1="220" x2="170" y2="20" stroke="#78350f" stroke-width="8"/>
  <!-- Artist -->
  <path d="M98 220 C100 142 114 118 138 118 C162 118 176 142 178 220 Z" fill="#475569"/>
  <ellipse cx="138" cy="84" rx="18" ry="22" fill="#c79c7e"/>
  <path d="M116 78 C116 54 160 54 160 78 C160 95 152 104 138 104 C124 104 116 95 116 78 Z" fill="#1c1917"/>
  <!-- Canvas in hands -->
  <rect x="122" y="125" width="44" height="58" fill="#f5f5f4" transform="rotate(-6 144 154)"/>
</svg>
`)

/** Classical dark painting with ArtHub overlay */
const ARTHUB_DARK_PAINTING = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 200" width="280" height="200">
  <rect width="280" height="200" fill="#1c1917"/>
  <ellipse cx="138" cy="120" rx="70" ry="75" fill="#44403c" opacity="0.5"/>
  <ellipse cx="138" cy="72" rx="22" ry="26" fill="#a88464"/>
  <path d="M112 58 C112 40 164 40 164 58 L156 76 L120 76 Z" fill="#e7e5e4"/>
  <circle cx="56" cy="96" r="18" fill="#f97316"/>
  <polygon points="56,82 42,108 70,108" fill="#ffffff"/>
  <text x="84" y="108" font-family="Arial, sans-serif" font-weight="800" font-size="34" fill="#ffffff">ArtHub</text>
</svg>
`)

/** Competitor card: ArtSpace.com */
const COMPETITOR_ARTSPACE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 200" width="220" height="200">
  <defs>
    <linearGradient id="arts" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#facc15"/>
      <stop offset="100%" stop-color="#e5e7eb"/>
    </linearGradient>
  </defs>
  <rect width="220" height="200" fill="url(#arts)"/>
</svg>
`)

/** Competitor card: digthatart.com.au */
const COMPETITOR_DIGTHATART = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 240" width="220" height="240">
  <rect width="220" height="240" fill="#334155"/>
  <rect x="135" y="130" width="85" height="110" fill="#f97316" transform="rotate(-14 175 185)"/>
  <ellipse cx="152" cy="72" rx="24" ry="28" fill="#c79c7e"/>
  <path d="M98 165 C102 108 132 95 178 102 L195 175 L105 185 Z" fill="#0f172a"/>
</svg>
`)

/** Marie portrait in orange blazer */
const PHOTO_MARIE_PERSONA = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <rect width="240" height="240" fill="#9fb5ba"/>
  <!-- Orange blazer & white shirt -->
  <path d="M52 240 L72 155 L168 155 L188 240 Z" fill="#f97316"/>
  <polygon points="96,155 144,155 120,235" fill="#e2e8f0"/>
  <!-- Hair & face -->
  <circle cx="120" cy="88" r="52" fill="#1c1917"/>
  <ellipse cx="120" cy="96" rx="30" ry="38" fill="#6b4226"/>
  <circle cx="108" cy="92" r="3" fill="#1c1917"/>
  <circle cx="132" cy="92" r="3" fill="#1c1917"/>
  <path d="M112 114 Q120 119 128 114" fill="none" stroke="#3b1d12" stroke-width="2"/>
</svg>
`)

/** Bubble chart: 65% Artworks, 22% Bedding, 13% Lighting */
const CHART_BUBBLES = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 190" width="260" height="190">
  <rect width="260" height="190" fill="#ffffff"/>
  <circle cx="88" cy="48" r="30" fill="#fb7185"/>
  <text x="88" y="47" text-anchor="middle" font-family="Arial" font-weight="700" font-size="12" fill="#ffffff">13%</text>
  <text x="88" y="59" text-anchor="middle" font-family="Arial" font-size="7" fill="#ffffff">Lighting</text>

  <circle cx="84" cy="128" r="44" fill="#38bdf8"/>
  <text x="84" y="128" text-anchor="middle" font-family="Arial" font-weight="700" font-size="16" fill="#ffffff">22%</text>
  <text x="84" y="142" text-anchor="middle" font-family="Arial" font-size="8" fill="#ffffff">Bedding</text>

  <circle cx="176" cy="96" r="64" fill="#7c73d6"/>
  <text x="176" y="96" text-anchor="middle" font-family="Arial" font-weight="700" font-size="24" fill="#ffffff">65%</text>
  <text x="176" y="114" text-anchor="middle" font-family="Arial" font-size="10" fill="#ffffff">Artworks</text>
</svg>
`)

/** E-Commerce Sales line chart */
const CHART_ECOMMERCE_SALES = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 165" width="240" height="165">
  <rect width="240" height="165" fill="#ffffff"/>
  <text x="12" y="18" font-family="Arial" font-weight="700" font-size="9" fill="#1e293b">E-Commerce Sales</text>
  <g stroke="#e2e8f0" stroke-width="1">
    <line x1="36" y1="36" x2="224" y2="36"/><line x1="36" y1="60" x2="224" y2="60"/>
    <line x1="36" y1="84" x2="224" y2="84"/><line x1="36" y1="108" x2="224" y2="108"/>
    <line x1="36" y1="132" x2="224" y2="132"/>
  </g>
  <path d="M38 134 C80 128 115 112 145 102 C175 90 202 68 222 34" fill="none" stroke="#dc2626" stroke-width="2.2"/>
</svg>
`)

/** Moodboard: Gradient ArtHub hero logo */
const MOODBOARD_ARTHUB_GRADIENT = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 280" width="260" height="280">
  <defs>
    <linearGradient id="mbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#c7d2fe"/>
      <stop offset="45%" stop-color="#60a5fa"/>
      <stop offset="100%" stop-color="#581c87"/>
    </linearGradient>
  </defs>
  <rect width="260" height="280" fill="url(#mbg)"/>
  <circle cx="66" cy="136" r="18" fill="#fbbf24"/>
  <polygon points="66,120 48,154 84,154" fill="#f472b6"/>
  <text x="92" y="150" font-family="Arial, sans-serif" font-weight="800" font-size="30" fill="#ffffff">ArtHub</text>
</svg>
`)

/** Moodboard: "work made simple" card with pink/yellow/purple circles */
const MOODBOARD_WORK_SIMPLE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200">
  <rect width="320" height="200" fill="#f1f5f9"/>
  <circle cx="52" cy="36" r="46" fill="#ec4899"/>
  <circle cx="268" cy="48" r="48" fill="#fbbf24"/>
  <circle cx="145" cy="182" r="50" fill="#5b21b6"/>
  <rect x="28" y="34" width="264" height="132" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="44" y="82" font-family="Arial, sans-serif" font-weight="800" font-size="20" fill="#0f172a">work</text>
  <text x="44" y="104" font-family="Arial, sans-serif" font-weight="800" font-size="20" fill="#0f172a">made</text>
  <text x="44" y="126" font-family="Arial, sans-serif" font-weight="800" font-size="20" fill="#0f172a">simple</text>
  <rect x="150" y="34" width="142" height="132" fill="#cbd5e1"/>
  <ellipse cx="222" cy="96" rx="34" ry="44" fill="#1e293b"/>
</svg>
`)

/** Moodboard & Content Plan: Pink/purple/yellow paint splatter pattern */
const PAINT_SPLATTER_PATTERN = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 360" width="280" height="360">
  <rect width="280" height="360" fill="#ec4899"/>
  <ellipse cx="75" cy="240" rx="85" ry="70" fill="#6366f1"/>
  <ellipse cx="145" cy="310" rx="95" ry="50" fill="#c084fc"/>
  <path d="M12 48 L268 235 M240 12 L95 340 M18 165 L265 190" stroke="#facc15" stroke-width="10" stroke-linecap="round"/>
  <circle cx="190" cy="115" r="14" fill="#ffffff"/>
  <circle cx="110" cy="295" r="18" fill="#f8fafc"/>
  <circle cx="95" cy="255" r="12" fill="#18181b"/>
</svg>
`)

/** Moodboard: Purple card with Message Us buttons */
const MOODBOARD_MESSAGE_US = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 200" width="280" height="200">
  <rect width="280" height="200" fill="#6353d8"/>
  <rect x="64" y="48" width="152" height="42" rx="8" fill="#ffffff"/>
  <circle cx="88" cy="69" r="10" fill="#6353d8"/>
  <text x="148" y="74" text-anchor="middle" font-family="Arial" font-weight="600" font-size="13" fill="#6353d8">Message Us</text>
  <rect x="64" y="108" width="152" height="42" rx="8" fill="#8174e2"/>
  <circle cx="88" cy="129" r="10" fill="#ffffff"/>
  <text x="148" y="134" text-anchor="middle" font-family="Arial" font-weight="600" font-size="13" fill="#ffffff">Message Us</text>
  <path d="M236 62 C230 52 220 56 226 68 C230 74 236 78 242 70 C248 60 240 52 236 62 Z" fill="none" stroke="#f472b6" stroke-width="2.5"/>
</svg>
`)

/** Moodboard & Content Plan: Street artist painting mural */
const PHOTO_STREET_ARTIST = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 185" width="280" height="185">
  <rect width="280" height="185" fill="#1e293b"/>
  <!-- Mural wall -->
  <rect x="105" y="0" width="175" height="185" fill="#9a6b52"/>
  <ellipse cx="165" cy="70" rx="35" ry="50" fill="#d9a07e" opacity="0.8"/>
  <!-- Artist in floral shirt -->
  <path d="M0 185 L12 85 L88 92 L115 185 Z" fill="#f43f5e"/>
  <circle cx="38" cy="115" r="8" fill="#2dd4bf"/><circle cx="72" cy="140" r="10" fill="#fef08a"/>
  <ellipse cx="62" cy="48" rx="22" ry="26" fill="#7c4f35"/>
  <path d="M40 35 C42 12 84 12 86 38 Z" fill="#1c1917"/>
  <!-- White hero wireframe overlay -->
  <path d="M135 55 Q165 45 235 55" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
  <line x1="138" y1="82" x2="215" y2="82" stroke="#ffffff" stroke-width="2"/>
  <rect x="138" y="108" width="52" height="18" rx="9" fill="#facc15"/>
</svg>
`)

/** Moodboard: Blue shopping cart button */
const MOODBOARD_CART_BUTTON = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 130" width="200" height="130">
  <rect width="200" height="130" fill="#ffffff"/>
  <rect x="34" y="44" width="132" height="36" rx="4" fill="#0022cc"/>
  <path d="M90 56 L95 56 L98 68 L112 68 L114 60 L96 60" fill="none" stroke="#ffffff" stroke-width="2"/>
  <circle cx="100" cy="72" r="2" fill="#ffffff"/><circle cx="110" cy="72" r="2" fill="#ffffff"/>
</svg>
`)

/** Content Plan: Hand-drawn wireframe sketch of webpage */
const WIREFRAME_PAGE_SKETCH = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440" width="360" height="440">
  <rect width="360" height="440" fill="#ffffff"/>
  <!-- Top hero purple wash -->
  <rect x="8" y="8" width="344" height="165" fill="#d8d6f5" rx="4"/>
  <!-- Body middle -->
  <rect x="8" y="173" width="344" height="155" fill="#ffffff"/>
  <!-- Footer teal wash -->
  <rect x="8" y="328" width="344" height="100" fill="#bfe2e6" rx="4"/>
  <!-- Outer frame -->
  <rect x="14" y="16" width="332" height="404" fill="none" stroke="#2d3748" stroke-width="3"/>
  <line x1="14" y1="173" x2="346" y2="173" stroke="#2d3748" stroke-width="2"/>
  <line x1="14" y1="328" x2="346" y2="328" stroke="#2d3748" stroke-width="2"/>
  <!-- Nav -->
  <rect x="28" y="28" width="14" height="14" fill="none" stroke="#2d3748" stroke-width="2"/>
  <line x1="205" y1="35" x2="275" y2="35" stroke="#2d3748" stroke-width="2" stroke-dasharray="14 8"/>
  <rect x="292" y="28" width="40" height="14" rx="2" fill="none" stroke="#2d3748" stroke-width="2"/>
  <!-- Hero squiggle -->
  <path d="M90 78 Q105 68 120 78 T150 78 T180 78 T210 78 T240 78 T270 78" fill="none" stroke="#2d3748" stroke-width="4" stroke-linecap="round"/>
  <line x1="130" y1="102" x2="230" y2="102" stroke="#2d3748" stroke-width="2"/>
  <rect x="148" y="124" width="64" height="20" rx="2" fill="none" stroke="#2d3748" stroke-width="2"/>
  <!-- Carousel 3 boxes -->
  <rect x="30" y="210" width="94" height="94" fill="#e2e8f0" stroke="#2d3748" stroke-width="2"/>
  <rect x="133" y="210" width="94" height="94" fill="#e2e8f0" stroke="#2d3748" stroke-width="2"/>
  <rect x="236" y="210" width="94" height="94" fill="#e2e8f0" stroke="#2d3748" stroke-width="2"/>
  <path d="M22 252 L17 257 L22 262 M338 252 L343 257 L338 262" fill="none" stroke="#2d3748" stroke-width="2"/>
  <!-- Footer lines -->
  <line x1="115" y1="355" x2="245" y2="355" stroke="#2d3748" stroke-width="2"/>
  <line x1="115" y1="368" x2="245" y2="368" stroke="#2d3748" stroke-width="2"/>
  <line x1="115" y1="381" x2="245" y2="381" stroke="#2d3748" stroke-width="2"/>
  <line x1="115" y1="394" x2="245" y2="394" stroke="#2d3748" stroke-width="2"/>
</svg>
`)

/** Content Plan: Carousel animation diagram */
const CAROUSEL_ANIMATION_PREVIEW = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 150" width="220" height="150">
  <rect width="220" height="150" fill="#1e2229"/>
  <polygon points="28,32 68,26 68,124 28,118" fill="#22a6b3"/>
  <polygon points="192,32 152,26 152,124 192,118" fill="#f0a830"/>
  <rect x="64" y="18" width="92" height="114" rx="6" fill="#d8dde6" opacity="0.95"/>
</svg>
`)

// ---------------------------------------------------------------------------
// 8 Website Design Templates (matching official Milanote Website Design suite)
// ---------------------------------------------------------------------------

/** 1. Website Project Plan (Image 1) */
export const websiteProjectPlanTemplate: BoardTemplate = {
  id: 'web-project-plan',
  title: 'Website Project Plan',
  description: 'Organize your website project with brief, research, personas, moodboard, sitemap, UI sketches, and Figma designs.',
  category: 'Website Design',
  headerColor: '#3b82f6',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Column 1: About the project
    const aboutCol = L.column(30, 40, 260, 445, 'About the project')
    L.inColumn(aboutCol, 'image', 175, image(ARTHUB_HERO_PURPLE, 280, 200))
    L.inColumn(aboutCol, 'note', 95, {
      text: '<p><strong>ArtHub</strong>—Original artworks from upcoming artists for any price, style and space.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.boardRow(aboutCol, 'Brief', 'file', '#a78bfa')

    // Below Column 1: To do
    L.add('todo', 30, 505, 260, 150, {
      title: 'To do',
      tasks: [
        L.task('Complete brief with client', { done: true }),
        L.task('Present Moodboard', { dueDate: '2022-03-03' }),
        L.task('Create website content plan'),
      ],
    })

    // Column 2: Research
    const researchCol = L.column(315, 40, 260, 465, 'Research')
    L.boardRow(researchCol, 'Personas', 'user', '#6d28d9')
    L.inColumn(researchCol, 'file', 64, {
      fileName: 'Customer Insights.pdf',
      mimeType: 'application/pdf',
      size: 188 * 1024,
    })
    L.inColumn(researchCol, 'link', 225, {
      url: 'https://arthub.co/user-interviews',
      title: 'User interviews',
      description: 'Download - 16.9 MB',
      domain: 'User interviews',
      imageUrl: VIDEO_USER_INTERVIEW,
      status: 'success',
    })

    // Column 3: Design
    const designCol = L.column(600, 40, 260, 415, 'Design')
    L.boardRow(designCol, 'Moodboard', 'layout', '#4b5563')
    L.boardRow(designCol, 'Sitemap', 'network', '#ec4899')
    L.boardRow(designCol, 'UI sketches', 'pen', '#6366f1')
    L.inColumn(designCol, 'note', 110, {
      text: '<p>We need to make sure all pages are accessible via screen readers and contrast ratios pass AAA standards.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Right: Figma link preview card + Sonia comment
    const figmaLink = L.add('link', 905, 40, 285, 345, {
      url: 'https://www.figma.com/file/hDnuiG1E8mShWmvV...',
      title: 'ArtHub Page Designs',
      description: 'ArtHub Page Designs - Page 1 · Edited 3 years ago',
      domain: 'www.figma.com',
      imageUrl: FIGMA_ARTHUB_PREVIEW,
      status: 'success',
    })

    const soniaNote = L.add('note', 735, 480, 265, 115, {
      text: '<p><strong>Sonia</strong> <span style="color:#8b95a5;font-size:11px">24 July 2025</span></p><p>Here\'s a link to the website concepts we presented today. Let us know what you think!</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    L.line(soniaNote, figmaLink, {
      from: 'top',
      to: 'bottom',
      path: 'curved',
      color: '#2e3440',
    })

    return L.elements
  },
}

/** 2. Website Brief (Image 2) */
export const websiteBriefTemplate: BoardTemplate = {
  id: 'web-brief',
  title: 'Website Brief',
  description: 'Capture client background, goals & deliverables, target audience, brand assets, and competitors.',
  category: 'Website Design',
  headerColor: '#3b82f6',
  iconName: 'CheckSquare',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Column 1: Client
    const clientCol = L.column(30, 40, 235, 560, 'Client')
    L.inColumn(clientCol, 'image', 175, image(ARTHUB_ORANGE_CARD, 280, 200))
    L.inColumn(clientCol, 'note', 130, {
      text: '<p><strong>Arthub was founded by Trey Simms.</strong></p><p>Trey wanted to give new artists a simple platform to sell their artwork fairly to admirers and collectors.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(clientCol, 'note', 180, {
      text: '<p><strong>Brand personality</strong></p><ul><li>Artistic</li><li>Inspiring</li><li>Authentic</li></ul><p><strong>Key people</strong><br/>Trey Simms, Founder<br/><span style="color:#d96b52">treys@arthub.com</span></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Column 2: Goals & Deliverables
    const goalsCol = L.column(285, 40, 235, 430, 'Goals & Deliverables')
    L.inColumn(goalsCol, 'note', 230, {
      text: '<p><strong>Goals</strong></p><ol><li>Create an affordable way to sell and own art online. Our goal is to increase awareness from 5% to 50%</li><li>Help artists establish a name for themselves online</li><li>Build a community where people can follow artists, browse and purchase art</li></ol>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(goalsCol, 'todo', 135, {
      title: 'Deliverables',
      tasks: [
        L.task('20 page ecommerce website', { dueDate: '2022-03-23' }),
        L.task('Content and imagery'),
      ],
    })

    // Column 3: Target Audience
    const audienceCol = L.column(540, 40, 235, 540, 'Target Audience')
    L.inColumn(audienceCol, 'image', 200, image(PHOTO_STUDIO_ARTIST, 260, 220))
    L.inColumn(audienceCol, 'note', 185, {
      text: '<p><strong>Young and upcoming artists</strong></p><p><strong>About them:</strong> 25-40 year olds, interested in buying and selling art</p><p><strong>Looking for:</strong> Undiscovered artists selling affordable artwork.</p><p><strong>Frustrated by:</strong> The price to buy and ship art around the world</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.boardRow(audienceCol, 'Target audience', 'target', '#f59e0b')

    // Column 4: Brand
    const brandCol = L.column(795, 40, 235, 435, 'Brand')
    L.inColumn(brandCol, 'image', 175, image(ARTHUB_DARK_PAINTING, 280, 200))
    L.boardRow(brandCol, 'Brand assets', 'tag', '#3b82f6')
    L.inColumn(brandCol, 'file', 64, {
      fileName: 'Brand-Pattern.ai',
      mimeType: 'application/postscript',
      size: 1400 * 1024,
    })

    // Column 5: Competitors
    L.add('heading', 1055, 40, 200, 42, { text: 'Competitors', size: 'medium' })
    L.add('link', 1050, 95, 175, 225, {
      url: 'https://www.artspace.com',
      title: 'ArtSpace.com',
      description: '',
      domain: 'ArtSpace.com',
      imageUrl: COMPETITOR_ARTSPACE,
      status: 'success',
    })
    L.add('link', 1145, 130, 175, 260, {
      url: 'https://digthatart.com.au',
      title: 'digthatart.com.au',
      description: '',
      domain: 'digthatart.com.au',
      imageUrl: COMPETITOR_DIGTHATART,
      status: 'success',
    })

    return L.elements
  },
}

/** 3. Customer Persona (Image 3) */
export const webCustomerPersonaTemplate: BoardTemplate = {
  id: 'web-customer-persona',
  title: 'Customer Persona',
  description: 'Document user demographics, bio, needs, pain points, ideal experience, and research insights.',
  category: 'Website Design',
  headerColor: '#3b82f6',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Left: Photo + Bio stats
    L.add('image', 30, 40, 240, 240, image(PHOTO_MARIE_PERSONA, 240, 240))
    L.add('note', 30, 290, 240, 220, {
      text: '<p><strong>Marie — The artist</strong></p><p>Looking to sell her art easily online and gain exposure as an up and coming artist.</p><p><strong>Age:</strong> 26<br/><strong>Marital status:</strong> Single<br/><strong>Occupation:</strong> Artist/Art Buyer<br/><strong>Location:</strong> London, UK<br/><strong>Income:</strong> £32,000</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Second column: Bio, Needs, Brand logos
    L.add('note', 290, 40, 260, 275, {
      text: '<p><strong>Bio</strong></p><p>Marie is an artist in London. She <mark style="background-color:#f9a8d4">graduated 4 years ago</mark> from art school and has been making art since joining a local studio 12 months ago.</p><p>She\'s considering selling her art online and wants a reputable place to sell her pieces while gaining good exposure.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.add('note', 290, 330, 260, 145, {
      text: '<p><strong>Needs</strong></p><ul><li>To find the right website which offers the facilities she wants.</li><li>To find a way to fund her artworks without incurring lots of debt.</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.add('note', 295, 495, 115, 65, {
      text: '<p><strong>HAUS</strong></p>',
      backgroundColor: '#0f172a',
      textColor: '#ffffff',
      textAlign: 'center',
      compact: true,
      fontSize: 'medium',
    })
    L.add('note', 425, 495, 115, 65, {
      text: '<p><em><strong>Gloop</strong></em></p>',
      backgroundColor: '#0f172a',
      textColor: '#ffffff',
      textAlign: 'center',
      compact: true,
      fontSize: 'medium',
    })

    // Third column: Bubble chart, Pain points, Ideal experience
    L.add('image', 570, 40, 260, 225, {
      ...image(CHART_BUBBLES, 260, 190),
      caption: 'The 3 most popular categories of homewares',
      showCaption: true,
    })
    L.add('note', 570, 280, 260, 180, {
      text: '<p><strong>Pain points</strong></p><ul><li>Concerned that she\'ll need to manage mailing artworks and won\'t be able to afford the website fees</li><li>Worried that she\'s one of many artists and won\'t get enough exposure</li><li>Doesn\'t want the service to take too high a percentage of her sales</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.add('note', 570, 475, 260, 175, {
      text: '<p><strong>Ideal experience</strong></p><ul><li>Mail her pieces internationally and ensure they arrive safely</li><li>Manage her inventory easily from her iPhone</li><li>Make great money to sustain her passion making art</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Fourth column: Research
    const resCol = L.column(850, 40, 260, 560, 'Research')
    L.inColumn(resCol, 'note', 235, {
      text: '<p><strong>Quotes</strong></p><blockquote><em>“It\'s important that I can <mark style="background-color:#93c5fd">connect with the buyers</mark>”</em></blockquote><blockquote><em>“I really just need an easy way to promote my art and keep prospective buyers up to date”</em></blockquote><blockquote><em>“The hardest part is managing the actual transaction.”</em></blockquote>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(resCol, 'document', 64, {
      title: 'Survey results',
      html: '<p></p>',
      appearance: 'icon',
      iconColor: '#f87171',
    })
    L.inColumn(resCol, 'image', 175, image(CHART_ECOMMERCE_SALES, 240, 165))

    return L.elements
  },
}

/** 4. Website Moodboard (Image 4) */
export const websiteMoodboardTemplate: BoardTemplate = {
  id: 'web-moodboard',
  title: 'Website Moodboard',
  description: 'Curate hero references, background patterns, photography styles, UI buttons, and color swatches.',
  category: 'Website Design',
  headerColor: '#3b82f6',
  iconName: 'Palette',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Left column
    L.add('image', 110, 60, 250, 270, image(MOODBOARD_ARTHUB_GRADIENT, 260, 280))
    const loveNote = L.add('note', 30, 285, 115, 42, {
      text: '<p><em>Love this!</em></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })
    const workSimple = L.add('image', 50, 355, 315, 195, image(MOODBOARD_WORK_SIMPLE, 320, 200))
    L.line(loveNote, workSimple, { from: 'bottom', to: 'top', path: 'curved', color: '#2e3440' })

    // Center column
    L.add('image', 385, 30, 265, 360, {
      ...image(PAINT_SPLATTER_PATTERN, 280, 360),
      caption: 'Background pattern',
      showCaption: true,
    })
    L.add('image', 385, 410, 265, 190, image(MOODBOARD_MESSAGE_US, 280, 200))

    // Right column
    L.add('image', 670, 55, 285, 220, {
      ...image(PHOTO_STREET_ARTIST, 280, 185),
      caption: 'Photography under the call to action',
      showCaption: true,
    })

    // 3 Color swatches
    L.add('color', 670, 300, 88, 115, { hex: '#ff47b6', name: 'Hot Pink' })
    L.add('color', 768, 300, 88, 115, { hex: '#5b3ee0', name: 'Indigo' })
    L.add('color', 866, 300, 88, 115, { hex: '#f5b841', name: 'Casablanca' })

    // Bottom right: Cart button + CSS Animations board tile
    const cartBtn = L.add('image', 670, 440, 185, 125, image(MOODBOARD_CART_BUTTON, 200, 130))
    const cssTile = L.boardTile(895, 455, 'CSS Animations', 'type', '#be185d')
    L.line(cartBtn, cssTile, { from: 'right', to: 'left', path: 'straight', color: '#2e3440' })

    return L.elements
  },
}

/** 5. Site Map (Image 5) */
export const webSiteMapTemplate: BoardTemplate = {
  id: 'web-site-map',
  title: 'Site Map',
  description: 'Visual website architecture diagram showing page hierarchy, navigation links, and user account flows.',
  category: 'Website Design',
  headerColor: '#3b82f6',
  iconName: 'Network',
  generateContent: (boardId: string) => {
    const L = layout(boardId)
    const PURPLE = '#6a1bf2'
    const CYAN = '#4fd8e8'
    const ORANGE = '#ffa51f'
    const BLUE = '#84b4ff'
    const col = (cx: number) => cx - 65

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
    L.line(account, buyer, { ...down, color: '#3b82f6' })
    L.line(account, artist, { ...down, color: '#3b82f6' })
    L.line(note, buyer, { from: 'top', to: 'bottom', dash: 'dashed', color: '#2e3440' })

    return L.elements
  },
}

/** 6. Content Plan (Image 6) */
export const webContentPlanTemplate: BoardTemplate = {
  id: 'web-content-plan',
  title: 'Content Plan',
  description: 'Map page copy, SEO keywords, imagery, animations, and document files directly to wireframe sections.',
  category: 'Website Design',
  headerColor: '#3b82f6',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Left: About this page, overlapping imagery, Homepage-copy.docx
    L.add('note', 30, 30, 235, 185, {
      text: '<p><strong>About this page</strong></p><p><strong>Audience:</strong> Buyers &amp; Artists</p><p><strong>Goal of this page:</strong> Encourage buyers to purchase artworks from local artists.</p><p><strong>Search keywords:</strong> original artwork, affordable art, local artists</p><p><strong>URL:</strong> <span style="color:#d96b52">arthub.co</span></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    L.add('image', 75, 255, 175, 190, image(PAINT_SPLATTER_PATTERN, 280, 360))
    const artistPhoto = L.add('image', 30, 355, 175, 145, image(PHOTO_STREET_ARTIST, 280, 185))
    const copyFile = L.add('file', 165, 535, 155, 88, {
      fileName: 'Homepage-copy.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: 8 * 1024,
    })

    // Center: Wireframe sketch
    const wireframe = L.add('image', 345, 30, 390, 480, image(WIREFRAME_PAGE_SKETCH, 360, 440))

    // Right: Header content, Carousel animation, Body content
    const headerNote = L.add('note', 795, 30, 235, 145, {
      text: '<p><strong>Header content</strong></p><p><strong>Title:</strong> Arthub</p><p><strong>Copy:</strong> Find art you love from local artists</p><p><strong>Button:</strong> Explore the gallery</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    const carouselImg = L.add('image', 775, 195, 195, 165, {
      ...image(CAROUSEL_ANIMATION_PREVIEW, 220, 150),
      caption: 'Carousel animation',
      showCaption: true,
    })

    const bodyNote = L.add('note', 775, 395, 235, 200, {
      text: '<p><strong>Body content</strong></p><p><strong>Title:</strong> Why Arthub exists</p><p><strong>Copy:</strong> It\'s our mission to connect quality artists with people who want to buy locally, in-turn avoiding enormous shipping costs and supporting local communities.</p><p>Discover new artists, local galleries you didn\'t know about, and stay up to date with everything happening in the world of art.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Arrows pointing to wireframe sections
    L.line(headerNote, wireframe, { from: 'left', to: 'right', path: 'straight', color: '#2e3440' })
    L.line(carouselImg, wireframe, { from: 'left', to: 'right', path: 'straight', color: '#2e3440' })
    L.line(bodyNote, wireframe, { from: 'left', to: 'right', path: 'straight', color: '#2e3440' })
    L.line(artistPhoto, wireframe, { from: 'right', to: 'left', path: 'straight', color: '#2e3440' })
    L.line(copyFile, wireframe, { from: 'right', to: 'bottom', path: 'straight', color: '#2e3440' })

    return L.elements
  },
}

/** 7. Website Brainstorm (Image 7) */
export const websiteBrainstormTemplate: BoardTemplate = {
  id: 'web-brainstorm',
  title: 'Website Brainstorm',
  description: 'Brainstorm feature ideas across Searching, Shopping, Checkout, and Account experiences.',
  category: 'Website Design',
  headerColor: '#3b82f6',
  iconName: 'GitFork',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Center hub
    const hub = L.add('note', 385, 275, 220, 110, {
      text: '<p><strong>Website ideas</strong></p><p>What moments of joy can we bring to the experience?</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })

    // Top-Left: Searching (Yellow cards)
    L.add('heading', 120, 25, 140, 36, { text: 'Searching', size: 'medium' })
    const searchCard = L.add('note', 30, 70, 270, 68, {
      text: '<p>Upload a photo of your wall and add artwork to it</p>',
      backgroundColor: '#ffd646',
      fontSize: 'small',
      textColor: '#2e3440',
    })
    // Red X mark
    L.add('draw', 280, 115, 30, 32, {
      strokeColor: '#ef4444',
      strokeWidth: 4,
      points: [
        { x: 2, y: 2 },
        { x: 26, y: 28 },
      ],
    })
    L.add('draw', 280, 115, 30, 32, {
      strokeColor: '#ef4444',
      strokeWidth: 4,
      points: [
        { x: 26, y: 2 },
        { x: 2, y: 28 },
      ],
    })
    L.add('note', 55, 148, 215, 56, {
      text: '<p>Search by genre, style, period</p>',
      backgroundColor: '#ffd646',
      fontSize: 'small',
      textColor: '#2e3440',
    })
    L.add('note', 38, 214, 270, 56, {
      text: '<p>AR app to view the artwork in your home</p>',
      backgroundColor: '#ffd646',
      fontSize: 'small',
      textColor: '#2e3440',
    })

    // Top-Right: Shopping (Blue cards)
    L.add('heading', 760, 25, 140, 36, { text: 'Shopping', size: 'medium' })
    const shopCard = L.add('note', 665, 70, 270, 92, {
      text: '<p>The ability to find the artist on instagram or their other socials</p><p>👍 1 &nbsp; ❤️ 1</p>',
      backgroundColor: '#4f7df3',
      textColor: '#ffffff',
      fontSize: 'small',
    })
    L.add('note', 680, 174, 270, 56, {
      text: '<p>Ability to see buyers comments on artwork</p>',
      backgroundColor: '#4f7df3',
      textColor: '#ffffff',
      fontSize: 'small',
    })
    L.add('note', 965, 174, 155, 56, {
      text: '<p>👁️ 357 &nbsp; ♡ 83</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })
    L.add('note', 672, 240, 230, 56, {
      text: '<p>Viewed and bookmarked counters</p>',
      backgroundColor: '#4f7df3',
      textColor: '#ffffff',
      fontSize: 'small',
    })

    // Bottom-Left: Checkout (Red cards)
    L.add('heading', 120, 355, 140, 36, { text: 'Checkout', size: 'medium' })
    const checkoutCard = L.add('note', 38, 400, 270, 78, {
      text: '<p>Make cart light up on homepage carousel</p><p>🔥 1</p>',
      backgroundColor: '#f94f4f',
      textColor: '#ffffff',
      fontSize: 'small',
    })
    const deliveryCard = L.add('note', 30, 488, 270, 56, {
      text: '<p>Suggest a delivery time based on location</p>',
      backgroundColor: '#f94f4f',
      textColor: '#ffffff',
      fontSize: 'small',
    })
    L.add('note', 30, 554, 230, 70, {
      text: '<p>Change the navigation to include location selector</p>',
      backgroundColor: '#f94f4f',
      textColor: '#ffffff',
      fontSize: 'small',
    })
    const zipBox = L.add('note', 275, 580, 185, 58, {
      text: '<p><strong>Location</strong><br/>📍 Zip &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 🔍</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.line(deliveryCard, zipBox, { from: 'bottom', to: 'top', path: 'straight', color: '#2e3440' })

    // Bottom-Right: Account (Grey cards)
    L.add('heading', 760, 355, 140, 36, { text: 'Account', size: 'medium' })
    const accountCard = L.add('note', 690, 400, 270, 72, {
      text: '<p>Reporting for artists to see which artworks sell best</p>',
      backgroundColor: '#b7bac0',
      textColor: '#2e3440',
      fontSize: 'small',
    })
    L.add('note', 682, 482, 270, 56, {
      text: '<p>Ability to upload a profile header image</p>',
      backgroundColor: '#b7bac0',
      textColor: '#2e3440',
      fontSize: 'small',
    })
    L.add('note', 690, 548, 270, 78, {
      text: '<p>Ability for artists to see parcel tracking</p><p>❤️ 1</p>',
      backgroundColor: '#b7bac0',
      textColor: '#2e3440',
      fontSize: 'small',
    })
    // Blue checkmark on parcel tracking
    L.add('draw', 935, 530, 30, 38, {
      strokeColor: '#3b82f6',
      strokeWidth: 4,
      points: [
        { x: 2, y: 20 },
        { x: 10, y: 34 },
        { x: 26, y: 4 },
      ],
    })

    // Arrows from hub to 4 quadrants
    L.line(hub, searchCard, { from: 'left', to: 'right', path: 'straight', color: '#2e3440' })
    L.line(hub, shopCard, { from: 'right', to: 'left', path: 'straight', color: '#2e3440' })
    L.line(hub, checkoutCard, { from: 'left', to: 'right', path: 'straight', color: '#2e3440' })
    L.line(hub, accountCard, { from: 'right', to: 'left', path: 'straight', color: '#2e3440' })

    return L.elements
  },
}

/** 8. User Flow Diagram (Image 8) */
export const webUserFlowDiagramTemplate: BoardTemplate = {
  id: 'web-user-flow-diagram',
  title: 'User Flow Diagram',
  description: 'Step-by-step purchase, account registration, automated email, and password recovery user flow.',
  category: 'Website Design',
  headerColor: '#3b82f6',
  iconName: 'GitFork',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    const box = (text: string, extra: Record<string, unknown> = {}) => ({
      text: `<p>${text}</p>`,
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#4a5160',
      ...extra,
    })

    // Top row
    const homePage = L.add('note', 30, 40, 210, 62, box('Home page'))
    const shopCategory = L.add('note', 840, 40, 210, 62, box('Shop by category'))

    // Second row
    const register = L.add('note', 30, 185, 210, 62, box('Register'))
    const buyArtwork = L.add('note', 435, 185, 210, 62, box('Buy artwork'))
    const detailPage = L.add('note', 840, 185, 210, 62, box('Artwork detail page'))

    // Third row
    const enterName = L.add('note', 30, 330, 210, 62, box('Enter name &amp; email'))

    // Fourth row
    const enterPayment = L.add('note', 30, 475, 210, 62, box('Enter payment details'))
    const createProfile = L.add('note', 435, 475, 210, 62, box('Create a profile'))
    const tempPassword = L.add('note', 840, 468, 210, 76, box('Text message with temporary password', {
      backgroundColor: '#4f7df3',
      textColor: '#ffffff',
    }))

    // Phone message icon above tempPassword
    const phoneIcon = L.add('image', 910, 325, 70, 70, {
      ...image('/templates/uf-phone-message.svg', 70, 70),
      backgroundRemoved: true,
    })

    // Bottom row
    const welcomeEmail = L.add('note', 30, 620, 210, 66, box('Welcome to ArtHub email', {
      backgroundColor: '#3ec17c',
      textColor: '#1f2937',
    }))

    // Connectors
    const dark = { color: '#2e3440', path: 'straight' as const }
    L.line(homePage, shopCategory, { ...dark, from: 'right', to: 'left', label: 'Explore artists', tag: true })
    L.line(shopCategory, detailPage, { ...dark, from: 'bottom', to: 'top', label: 'Clicks on genre', tag: true })
    L.line(detailPage, buyArtwork, { ...dark, from: 'left', to: 'right', label: 'Clicks on artwork', tag: true })
    L.line(buyArtwork, register, { ...dark, from: 'left', to: 'right', label: 'Taken to signup', tag: true })
    L.line(register, enterName, { ...dark, from: 'bottom', to: 'top', label: 'Step 1', tag: true })
    L.line(enterName, enterPayment, { ...dark, from: 'bottom', to: 'top', label: 'Step 2', tag: true })
    L.line(enterPayment, createProfile, { ...dark, from: 'right', to: 'left' })

    L.line(enterPayment, welcomeEmail, {
      from: 'bottom',
      to: 'top',
      path: 'straight',
      color: '#3ec17c',
      label: 'Automated email',
      tag: true,
    })
    L.line(welcomeEmail, createProfile, {
      from: 'right',
      to: 'bottom',
      path: 'curved',
      color: '#3ec17c',
      label: 'Link to site',
      tag: true,
    })
    L.line(createProfile, tempPassword, {
      from: 'right',
      to: 'left',
      path: 'straight',
      dash: 'dashed',
      color: '#4f7df3',
      label: 'Recover account',
      tag: true,
    })
    L.line(tempPassword, phoneIcon, {
      from: 'top',
      to: 'bottom',
      path: 'straight',
      dash: 'dashed',
      color: '#4f7df3',
    })

    return L.elements
  },
}

export const ALL_WEBSITE_DESIGN_TEMPLATES: BoardTemplate[] = [
  websiteProjectPlanTemplate,
  websiteBriefTemplate,
  webCustomerPersonaTemplate,
  websiteMoodboardTemplate,
  webSiteMapTemplate,
  webContentPlanTemplate,
  websiteBrainstormTemplate,
  webUserFlowDiagramTemplate,
]
