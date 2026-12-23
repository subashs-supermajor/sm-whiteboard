import type { BoardTemplate } from './boardTemplates'
import { generateId, layout, image } from './templateLayout'

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

// ---------------------------------------------------------------------------
// Custom SVG Artwork matching the "Solitude and Focus" Visual Art series
// ---------------------------------------------------------------------------

/** Charcoal sketch: woman in wide-brimmed hat sitting at a cafe table by a window */
const SKETCH_HAT_CAFE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="320" height="220">
  <rect width="320" height="220" fill="#efefef"/>
  <rect x="18" y="14" width="284" height="192" fill="#e6e6e6" stroke="#c8c8c8" stroke-width="1"/>
  <!-- Window frame -->
  <line x1="18" y1="120" x2="302" y2="120" stroke="#999" stroke-width="2"/>
  <line x1="160" y1="14" x2="160" y2="120" stroke="#b0b0b0" stroke-width="2"/>
  <rect x="34" y="26" width="110" height="84" fill="#f7f7f7" opacity="0.7"/>
  <rect x="176" y="26" width="110" height="84" fill="#f5f5f5" opacity="0.6"/>
  <!-- Cafe table -->
  <rect x="64" y="145" width="192" height="8" fill="#555" rx="2"/>
  <line x1="92" y1="153" x2="86" y2="206" stroke="#444" stroke-width="4"/>
  <line x1="228" y1="153" x2="234" y2="206" stroke="#444" stroke-width="4"/>
  <!-- Cup on table -->
  <path d="M204 128 L218 128 L215 145 L207 145 Z" fill="#444"/>
  <path d="M218 132 C224 132 224 140 217 140" fill="none" stroke="#444" stroke-width="2"/>
  <!-- Seated woman in hat (charcoal texture) -->
  <path d="M112 195 C114 145 124 118 160 116 C196 118 206 145 208 195 Z" fill="#2c2c2c"/>
  <path d="M118 190 C122 152 132 126 160 124 C188 126 198 152 202 190" fill="none" stroke="#555" stroke-width="3" stroke-dasharray="6 3"/>
  <!-- Hat -->
  <ellipse cx="160" cy="72" rx="46" ry="11" fill="#3a3a3a" transform="rotate(-6 160 72)"/>
  <path d="M134 68 C136 42 146 32 160 32 C174 32 184 42 186 68 Z" fill="#2b2b2b"/>
  <!-- Hair -->
  <path d="M138 78 C134 98 138 112 144 118 L176 118 C182 112 186 98 182 78 Z" fill="#1f1f1f"/>
  <!-- Sketch hatching lines -->
  <path d="M40 165 L95 162 M225 164 L280 168 M48 178 L88 175" stroke="#888" stroke-width="1.5" stroke-linecap="round"/>
</svg>
`)

/** Center painting: Blue sky with clouds, balcony silhouette, two cups, plus sketch annotations */
const PAINTING_SKY_BALCONY = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" width="480" height="480">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3f79ad"/>
      <stop offset="65%" stop-color="#6ca2cf"/>
      <stop offset="100%" stop-color="#9dc2df"/>
    </linearGradient>
  </defs>
  <rect width="480" height="480" fill="url(#sky)"/>
  <!-- Fluffy clouds -->
  <g fill="#e8eef3" opacity="0.92">
    <circle cx="105" cy="145" r="42"/><circle cx="145" cy="135" r="52"/><circle cx="188" cy="150" r="38"/>
    <circle cx="140" cy="175" r="40"/><circle cx="88" cy="182" r="28"/>
    <circle cx="330" cy="115" r="45"/><circle cx="378" cy="105" r="56"/><circle cx="422" cy="130" r="44"/>
    <circle cx="372" cy="155" r="48"/><circle cx="315" cy="162" r="34"/>
    <circle cx="240" cy="240" r="38"/><circle cx="282" cy="245" r="32"/><circle cx="198" cy="248" r="30"/>
    <circle cx="90" cy="295" r="36"/><circle cx="135" cy="300" r="30"/>
  </g>
  <!-- Distant sea/horizon -->
  <rect x="0" y="340" width="480" height="45" fill="#4f7c9e" opacity="0.7"/>
  <!-- Balcony railing -->
  <rect x="0" y="382" width="480" height="10" fill="#232930"/>
  <rect x="0" y="408" width="480" height="12" fill="#1b2026"/>
  <!-- Balcony floor / table -->
  <rect x="0" y="420" width="480" height="60" fill="#8b7d70"/>
  <rect x="155" y="445" width="170" height="35" fill="#b7a796"/>
  <!-- Two coffee cups -->
  <rect x="172" y="432" width="18" height="14" rx="2" fill="#d9d4cd"/>
  <rect x="167" y="444" width="28" height="4" rx="2" fill="#b8b0a6"/>
  <rect x="315" y="432" width="18" height="14" rx="2" fill="#d9d4cd"/>
  <rect x="310" y="444" width="28" height="4" rx="2" fill="#b8b0a6"/>
  <!-- Woman silhouette -->
  <path d="M188 480 C190 420 202 385 225 376 C248 385 262 420 264 480 Z" fill="#141619"/>
  <ellipse cx="225" cy="350" rx="20" ry="24" fill="#141619"/>
  <path d="M206 342 C206 322 244 322 244 342 C244 358 236 372 225 372 C214 372 206 358 206 342 Z" fill="#111315"/>
  <!-- Hand-drawn sketch annotations on painting -->
  <text x="86" y="135" font-family="Comic Sans MS, cursive, sans-serif" font-size="22" fill="#222" transform="rotate(-4 86 135)">window / mirror</text>
  <path d="M158 148 Q170 185 178 215" fill="none" stroke="#222" stroke-width="2"/>
  <path d="M172 206 L178 217 L186 207" fill="none" stroke="#222" stroke-width="2"/>
  <!-- Hand-drawn window rectangle -->
  <rect x="115" y="222" width="235" height="186" fill="none" stroke="#222" stroke-width="2.2"/>
  <rect x="120" y="227" width="225" height="176" fill="none" stroke="#222" stroke-width="1.2" opacity="0.7"/>
  <!-- Red concentric circles around subject -->
  <ellipse cx="226" cy="355" rx="68" ry="52" fill="none" stroke="#e04f44" stroke-width="2.6" transform="rotate(-6 226 355)"/>
  <ellipse cx="224" cy="360" rx="48" ry="38" fill="none" stroke="#e04f44" stroke-width="2.2" transform="rotate(4 224 360)"/>
</svg>
`)

/** Same painting without sketch annotations (for Moodboard) */
const PAINTING_SKY_BALCONY_CLEAN = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" width="360" height="360">
  <defs>
    <linearGradient id="skyc" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3f79ad"/>
      <stop offset="65%" stop-color="#6ca2cf"/>
      <stop offset="100%" stop-color="#9dc2df"/>
    </linearGradient>
  </defs>
  <rect width="360" height="360" fill="url(#skyc)"/>
  <g fill="#e8eef3" opacity="0.92">
    <circle cx="80" cy="110" r="32"/><circle cx="115" cy="102" r="40"/><circle cx="150" cy="114" r="28"/>
    <circle cx="250" cy="88" r="34"/><circle cx="288" cy="82" r="42"/><circle cx="322" cy="100" r="32"/>
    <circle cx="185" cy="182" r="28"/><circle cx="215" cy="188" r="22"/>
  </g>
  <rect x="0" y="255" width="360" height="35" fill="#4f7c9e" opacity="0.7"/>
  <rect x="0" y="286" width="360" height="8" fill="#232930"/>
  <rect x="0" y="308" width="360" height="9" fill="#1b2026"/>
  <rect x="0" y="317" width="360" height="43" fill="#8b7d70"/>
  <path d="M142 360 C144 314 154 288 172 282 C190 288 200 314 202 360 Z" fill="#141619"/>
  <ellipse cx="172" cy="264" rx="15" ry="18" fill="#141619"/>
</svg>
`)

/** Transparent cutout illustration: Woman in red sweater & hat at cafe */
const ILLUSTRATION_RED_SWEATER_WOMAN = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 240" width="260" height="240">
  <!-- Blue window sketch strokes behind -->
  <path d="M68 38 L178 38 L178 135 L68 135 Z" fill="none" stroke="#2c3e50" stroke-width="2.5"/>
  <path d="M78 46 L112 72 M105 44 L148 82 M138 42 L172 72 M76 82 L120 122 M124 88 L168 124" stroke="#53a4e3" stroke-width="11" stroke-linecap="round" opacity="0.85"/>
  <!-- Table -->
  <ellipse cx="122" cy="162" rx="95" ry="20" fill="none" stroke="#222" stroke-width="2.2"/>
  <!-- Cup -->
  <path d="M62 140 L76 140 L74 156 L64 156 Z" fill="#fff" stroke="#222" stroke-width="2"/>
  <!-- Chair back -->
  <path d="M88 192 C92 175 162 175 166 192 L170 225 M84 225 L88 192" fill="none" stroke="#222" stroke-width="2.5"/>
  <!-- Red sweater -->
  <path d="M82 182 C82 140 102 126 132 126 C162 126 184 142 188 185 C180 194 162 192 152 178 C142 188 100 188 82 182 Z" fill="#de5d65" stroke="#222" stroke-width="2.2"/>
  <!-- Hair -->
  <path d="M112 96 C106 114 110 132 128 136 C146 132 150 114 144 96 Z" fill="#f2ede4" stroke="#222" stroke-width="2"/>
  <path d="M118 102 C116 116 120 126 128 130 M132 100 C134 114 132 126 126 132" fill="none" stroke="#222" stroke-width="1.5"/>
  <!-- Wide-brimmed hat -->
  <ellipse cx="128" cy="86" rx="40" ry="12" fill="#f7f5f0" stroke="#222" stroke-width="2.2" transform="rotate(-5 128 86)"/>
  <path d="M108 82 C110 62 118 54 128 54 C138 54 146 62 148 82 Z" fill="#f7f5f0" stroke="#222" stroke-width="2.2"/>
</svg>
`)

/** Painting: Dark silhouette sitting at counter with warm golden light beam */
const PAINTING_GOLDEN_DOORWAY = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 260" width="280" height="260">
  <rect width="280" height="260" fill="#6f8799"/>
  <!-- Light doorway / wall beam -->
  <polygon points="85,0 215,0 185,175 105,175" fill="#d9c08c" opacity="0.85"/>
  <rect x="0" y="0" width="85" height="175" fill="#5e7688" opacity="0.7"/>
  <!-- Dark counter -->
  <rect x="0" y="175" width="280" height="85" fill="#1e2226"/>
  <rect x="0" y="170" width="280" height="8" fill="#5c4b37"/>
  <!-- Two cups -->
  <rect x="78" y="160" width="12" height="10" fill="#14171a"/>
  <rect x="200" y="160" width="12" height="10" fill="#14171a"/>
  <!-- Seated figure -->
  <path d="M102 260 C104 205 116 182 140 178 C164 182 176 205 178 260 Z" fill="#121417"/>
  <ellipse cx="140" cy="144" rx="16" ry="20" fill="#121417"/>
  <!-- Chair back -->
  <path d="M108 210 C108 190 172 190 172 210 L172 260 L108 260 Z" fill="#2b2118" opacity="0.9"/>
</svg>
`)

/** Pencil sketch: Side-profile portrait of a woman */
const SKETCH_PROFILE_WOMAN = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220" width="260" height="220">
  <rect width="260" height="220" fill="#dedede"/>
  <path d="M0 0 L260 220 M40 0 L260 180 M0 40 L200 220" stroke="#d0d0d0" stroke-width="1"/>
  <!-- Profile face -->
  <path d="M128 52 C118 65 112 85 114 102 C110 112 108 122 114 128 C112 135 116 142 126 144 C132 145 138 140 142 132" fill="none" stroke="#555" stroke-width="1.8"/>
  <!-- Hair -->
  <path d="M126 48 C145 36 175 46 185 82 C194 115 198 165 190 210 M142 56 C162 62 174 96 172 148 C170 175 162 198 158 212 M132 62 C148 78 156 112 150 158" fill="none" stroke="#444" stroke-width="1.6"/>
  <!-- Shoulder & second faint sketch -->
  <path d="M118 148 C102 162 94 185 92 212 M145 144 C158 162 166 186 168 212" fill="none" stroke="#555" stroke-width="1.6"/>
  <circle cx="110" cy="188" r="22" fill="none" stroke="#777" stroke-width="1.2"/>
</svg>
`)

/** Surrealist portrait inspired by Magritte ("Daughter of a woman") */
const PAINTING_MAGRITTE_PORTRAIT = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 280" width="280" height="280">
  <!-- Room background: warm brown left, wood door right -->
  <rect width="280" height="280" fill="#7c3e18"/>
  <rect x="200" y="0" width="80" height="280" fill="#b86b2b"/>
  <rect x="215" y="18" width="48" height="145" fill="#99531d" stroke="#5a2c0c" stroke-width="3"/>
  <!-- Vase on left -->
  <ellipse cx="34" cy="148" rx="16" ry="20" fill="#c29548"/>
  <circle cx="34" cy="116" r="20" fill="#46693a"/>
  <circle cx="28" cy="112" r="5" fill="#d9893b"/>
  <circle cx="40" cy="118" r="5" fill="#d4b34e"/>
  <!-- Blue dress & white collar -->
  <path d="M72 280 C76 205 98 175 140 175 C182 175 204 205 208 280 Z" fill="#6f9bb0"/>
  <path d="M118 174 L140 192 L162 174 L152 164 L128 164 Z" fill="#f4f1ea"/>
  <!-- Dark wavy hair framing oval -->
  <path d="M96 172 C82 145 84 85 104 52 C118 32 162 32 176 52 C196 85 198 145 184 172 Z" fill="#181617"/>
  <!-- Sky oval face -->
  <ellipse cx="140" cy="102" rx="34" ry="44" fill="#89bce0"/>
  <circle cx="130" cy="110" r="16" fill="#eef4f9" opacity="0.9"/>
  <circle cx="150" cy="116" r="14" fill="#eef4f9" opacity="0.85"/>
  <!-- Small bird inside sky face -->
  <ellipse cx="142" cy="90" rx="7" ry="4" fill="#5e4934" transform="rotate(-15 142 90)"/>
  <path d="M135 88 L128 84 L136 92 Z" fill="#4a3726"/>
</svg>
`)

/** Pencil figure sketches: two seated figures */
const SKETCH_TWO_FIGURES = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 280" width="260" height="280">
  <rect width="260" height="280" fill="#dcdcdc"/>
  <!-- Right seated figure on stool -->
  <ellipse cx="176" cy="54" rx="14" ry="18" fill="none" stroke="#555" stroke-width="1.8"/>
  <path d="M172 72 C164 95 160 125 166 150 L204 162 L212 228 M188 156 L196 225" fill="none" stroke="#444" stroke-width="2"/>
  <path d="M170 84 L152 132 L174 148" fill="none" stroke="#444" stroke-width="1.8"/>
  <!-- Left figure sitting on floor from behind -->
  <ellipse cx="82" cy="176" rx="12" ry="15" fill="none" stroke="#555" stroke-width="1.8"/>
  <path d="M70 192 C62 215 62 242 66 258 L104 258 C108 242 104 215 94 192 Z" fill="none" stroke="#444" stroke-width="1.8"/>
  <path d="M74 172 C76 195 78 212 82 224" fill="none" stroke="#555" stroke-width="1.4"/>
</svg>
`)

/** Monochrome painting: woman sitting at cafe table by misty window */
const PAINTING_MONO_CAFE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280" width="240" height="280">
  <rect width="240" height="280" fill="#c7c3b8"/>
  <!-- Misty window -->
  <rect x="28" y="24" width="184" height="142" fill="#e5e2d9"/>
  <rect x="38" y="34" width="76" height="122" fill="#d8d5cc" opacity="0.6"/>
  <rect x="126" y="34" width="76" height="122" fill="#d0cdc4" opacity="0.6"/>
  <!-- Seated woman -->
  <path d="M76 225 C78 175 94 152 120 150 C146 152 162 175 164 225 Z" fill="#3a3b3c"/>
  <ellipse cx="120" cy="126" rx="18" ry="22" fill="#2c2d2e"/>
  <!-- Table & cup -->
  <ellipse cx="120" cy="222" rx="75" ry="18" fill="#e9e6de" stroke="#8a867c" stroke-width="2"/>
  <rect x="78" y="206" width="14" height="12" fill="#333"/>
  <rect x="114" y="240" width="12" height="40" fill="#3a3b3c"/>
</svg>
`)

/** Purple book cover for Sagepub link card */
const BOOK_FEMINIST_THEORY = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 180" width="280" height="180">
  <rect width="280" height="180" fill="#c597bd"/>
  <polygon points="85,18 188,8 212,142 108,162" fill="#7c4299"/>
  <polygon points="78,22 85,18 108,162 98,166" fill="#eee8f2"/>
  <text x="112" y="54" font-family="Georgia, serif" font-size="14" fill="#e8d9f0" transform="rotate(-8 112 54)">FEMINIST</text>
  <text x="118" y="72" font-family="Georgia, serif" font-size="14" fill="#e8d9f0" transform="rotate(-8 118 72)">THEORY</text>
</svg>
`)

/** Woman in yellow top for McKinsey link card */
const PHOTO_WOMAN_YELLOW = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 180" width="280" height="180">
  <rect width="280" height="180" fill="#89a5bc"/>
  <circle cx="235" cy="95" r="55" fill="#d9cab8" opacity="0.4"/>
  <path d="M98 180 C102 135 120 118 142 118 C164 118 180 135 184 180 Z" fill="#e6b800"/>
  <ellipse cx="142" cy="84" rx="22" ry="27" fill="#5b3a29"/>
  <path d="M120 78 C120 55 164 55 164 78 C164 90 156 98 142 98 C128 98 120 90 120 78 Z" fill="#231915"/>
  <circle cx="142" cy="128" r="10" fill="none" stroke="#f6e7c1" stroke-width="2.5" stroke-dasharray="3 2"/>
</svg>
`)

/** Pencil study of 4 hand gestures */
const SKETCH_HAND_GESTURES = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="160" fill="#cfc7be"/>
  <g stroke="#3f3b36" stroke-width="1.6" fill="none" stroke-linecap="round">
    <!-- Hand 1 -->
    <path d="M40 120 L48 85 L38 52 M48 85 L58 42 M54 88 L72 48 M60 95 L82 68 M62 112 L88 100"/>
    <!-- Hand 2 -->
    <path d="M105 135 L112 100 L102 68 M112 100 L124 62 M118 102 L134 70 M124 108 L140 86"/>
    <!-- Fist -->
    <path d="M165 65 C155 48 168 35 184 40 C198 44 202 62 190 74 C178 82 168 78 165 65 Z"/>
    <!-- Hand 4 -->
    <path d="M150 135 L168 112 L195 104 M168 118 L198 116 M168 124 L194 128"/>
  </g>
</svg>
`)

/** YouTube thumbnail: FORGET FINGERS / Advanced Method For Painting Hands */
const VIDEO_PAINTING_HANDS = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 165" width="280" height="165">
  <rect x="0" y="0" width="140" height="165" fill="#d9cfc4"/>
  <rect x="140" y="0" width="140" height="165" fill="#8f8172"/>
  <rect x="138" y="0" width="4" height="165" fill="#e8d44d"/>
  <!-- Left painted block hand -->
  <path d="M42 155 L46 85 L88 78 L96 155 Z" fill="#b86b52"/>
  <!-- Right detailed painted hand -->
  <path d="M180 155 L178 72 L190 25 L202 70 L212 22 L222 72 L232 30 L240 82 L248 155 Z" fill="#c97d63"/>
  <path d="M180 155 L182 110 L244 115 L248 155 Z" fill="#231c18"/>
  <!-- Banner text -->
  <rect x="10" y="10" width="124" height="26" fill="#181818" opacity="0.85"/>
  <text x="16" y="28" font-family="Impact, sans-serif" font-size="16" fill="#ffffff">FORGET FINGERS</text>
  <!-- Play button -->
  <circle cx="140" cy="82" r="22" fill="#222" opacity="0.8"/>
  <polygon points="134,71 153,82 134,93" fill="#ffffff"/>
</svg>
`)

/** Impressionist garden painting for DrawPaintAcademy link */
const PAINTING_GARDEN_LIGHT = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 180" width="280" height="180">
  <rect width="280" height="180" fill="#5e7f48"/>
  <!-- Foliage & flowers -->
  <circle cx="45" cy="45" r="38" fill="#466838"/>
  <circle cx="110" cy="35" r="42" fill="#709452"/>
  <circle cx="240" cy="45" r="40" fill="#4f723e"/>
  <g fill="#f0c850" opacity="0.8">
    <circle cx="30" cy="145" r="5"/><circle cx="65" cy="155" r="4"/><circle cx="110" cy="140" r="5"/>
    <circle cx="210" cy="152" r="5"/><circle cx="245" cy="135" r="4"/>
  </g>
  <!-- Figure in pink -->
  <path d="M148 138 L156 80 L195 82 L192 142 Z" fill="#e8b8c4"/>
  <ellipse cx="176" cy="58" rx="14" ry="16" fill="#4a372e"/>
  <path d="M158 142 L156 178 M182 142 L184 178" stroke="#3c4654" stroke-width="10"/>
  <!-- Small child -->
  <path d="M116 168 L120 128 L138 128 L142 168 Z" fill="#e3a878"/>
  <circle cx="129" cy="116" r="10" fill="#5c4232"/>
</svg>
`)

/** Brainstorm: Empty chair in tall golden grass field */
const PAINTING_FIELD_CHAIR = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 260" width="220" height="260">
  <rect width="220" height="100" fill="#a89f81"/>
  <rect y="100" width="220" height="160" fill="#8b7438"/>
  <!-- Tree on hill -->
  <ellipse cx="95" cy="38" rx="34" ry="26" fill="#5c6244"/>
  <rect x="92" y="60" width="6" height="32" fill="#464234"/>
  <!-- Empty chair -->
  <ellipse cx="135" cy="142" rx="22" ry="18" fill="none" stroke="#1e1c18" stroke-width="5"/>
  <ellipse cx="135" cy="166" rx="24" ry="8" fill="#2a2620"/>
  <line x1="116" y1="168" x2="112" y2="215" stroke="#1e1c18" stroke-width="4"/>
  <line x1="154" y1="168" x2="158" y2="215" stroke="#1e1c18" stroke-width="4"/>
</svg>
`)

/** Brainstorm: Silhouette looking out window at road */
const PHOTO_WINDOW_ROAD = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 140" width="220" height="140">
  <rect width="220" height="140" fill="#18191b"/>
  <!-- Car/train window -->
  <rect x="52" y="22" width="118" height="72" rx="12" fill="#cfd3d6"/>
  <polygon points="95,94 128,94 114,56 108,56" fill="#6d7175"/>
  <line x1="111" y1="56" x2="111" y2="94" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 3"/>
  <!-- Silhouette head -->
  <ellipse cx="38" cy="78" rx="18" ry="24" fill="#0d0e10"/>
</svg>
`)

/** Brainstorm: Dramatic chiaroscuro hand */
const PHOTO_CHIAROSCURO_HAND = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 160" width="220" height="160">
  <rect width="220" height="160" fill="#171717"/>
  <path d="M18 135 L82 105 L125 65 L145 28 M125 78 L168 48 M128 88 L178 72 M122 98 L165 102 M112 108 L142 124" stroke="#b5b2ac" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M72 110 C95 85 118 82 128 102 C115 122 92 128 72 110 Z" fill="#9a9791"/>
</svg>
`)

/** Brainstorm: Caravaggio-style chiaroscuro group */
const PAINTING_CHIAROSCURO_GROUP = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 190" width="260" height="190">
  <rect width="260" height="190" fill="#1f1712"/>
  <ellipse cx="145" cy="95" rx="95" ry="70" fill="#5e3e22" opacity="0.65"/>
  <!-- 3 lit figures -->
  <circle cx="85" cy="58" r="22" fill="#c99562"/>
  <circle cx="142" cy="75" r="24" fill="#d9a672"/>
  <circle cx="195" cy="65" r="20" fill="#b37f4e"/>
  <path d="M40 190 C45 110 85 95 125 110 L145 190 Z" fill="#8f4a22"/>
  <path d="M110 190 C115 115 165 105 215 130 L225 190 Z" fill="#6b5134"/>
</svg>
`)

/** Brainstorm: Grid of lit hand studies */
const PAINTING_HANDS_GRID = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
  <rect width="220" height="220" fill="#565b61"/>
  <g fill="#d9876c" stroke="#c26348" stroke-width="2">
    <ellipse cx="42" cy="42" rx="14" ry="20" transform="rotate(-12 42 42)"/>
    <ellipse cx="95" cy="38" rx="14" ry="20" transform="rotate(8 95 38)"/>
    <ellipse cx="155" cy="40" rx="16" ry="22" transform="rotate(-15 155 40)"/>
    <ellipse cx="45" cy="105" rx="16" ry="20" transform="rotate(14 45 105)"/>
    <ellipse cx="105" cy="108" rx="15" ry="22" transform="rotate(-8 105 108)"/>
    <ellipse cx="165" cy="105" rx="16" ry="22" transform="rotate(10 165 105)"/>
    <ellipse cx="52" cy="172" rx="15" ry="22" transform="rotate(-10 52 172)"/>
    <ellipse cx="112" cy="170" rx="14" ry="20" transform="rotate(12 112 170)"/>
    <ellipse cx="172" cy="172" rx="16" ry="22" transform="rotate(-14 172 172)"/>
  </g>
</svg>
`)

/** Brainstorm: High-contrast B&W profile silhouette */
const PHOTO_BW_PROFILE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 130" width="200" height="130">
  <rect width="200" height="130" fill="#0d0d0d"/>
  <path d="M35 130 L42 60 C46 28 72 18 98 24 C112 28 118 42 126 56 L134 72 L124 78 L128 88 L120 96 L124 108 L108 116 L104 130 Z" fill="#e6e6e6"/>
  <path d="M35 130 L42 60 C46 28 72 18 98 24 C86 42 78 72 82 130 Z" fill="#181818"/>
</svg>
`)

/** Moodboard: Magritte-style man in mirror seen from behind */
const PAINTING_MIRROR_MAN = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 260" width="220" height="260">
  <rect width="220" height="260" fill="#9a8265"/>
  <!-- Mirror frame -->
  <rect x="65" y="18" width="140" height="210" fill="#7c6852" stroke="#c8b393" stroke-width="6"/>
  <!-- Reflected back -->
  <path d="M110 190 C112 135 124 118 148 118 C172 118 184 135 186 190 Z" fill="#231a15"/>
  <ellipse cx="148" cy="96" rx="18" ry="22" fill="#18120e"/>
  <!-- Foreground back -->
  <path d="M16 260 C18 165 38 135 76 135 C114 135 134 165 136 260 Z" fill="#1a120e"/>
  <ellipse cx="76" cy="102" rx="24" ry="28" fill="#120d0a"/>
</svg>
`)

/** Moodboard: Pencil sketch of woman from behind at round cafe table */
const SKETCH_ROUND_TABLE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 280" width="260" height="280">
  <rect width="260" height="280" fill="#e6e5e0"/>
  <!-- Round table -->
  <ellipse cx="130" cy="215" rx="115" ry="28" fill="none" stroke="#444" stroke-width="2"/>
  <!-- Chair -->
  <path d="M72 268 C74 225 186 225 188 268" fill="none" stroke="#444" stroke-width="2.5"/>
  <!-- Woman back & messy bun -->
  <path d="M78 210 C82 145 98 118 130 118 C162 118 178 145 182 210 Z" fill="none" stroke="#333" stroke-width="2"/>
  <ellipse cx="130" cy="82" rx="24" ry="28" fill="none" stroke="#333" stroke-width="2"/>
  <circle cx="132" cy="54" r="14" fill="none" stroke="#333" stroke-width="2"/>
  <!-- Sketch hatching -->
  <path d="M88 145 L172 148 M92 165 L168 168 M96 185 L164 188" stroke="#666" stroke-width="1.2"/>
</svg>
`)

/** Moodboard: Bowler hat man seen from behind */
const PAINTING_BOWLER_HAT = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280" width="240" height="280">
  <rect width="240" height="280" fill="#9eb5c9"/>
  <circle cx="65" cy="65" r="35" fill="#e6edf2" opacity="0.8"/>
  <circle cx="175" cy="55" r="40" fill="#e6edf2" opacity="0.8"/>
  <!-- Coat -->
  <path d="M38 280 C40 175 62 142 120 142 C178 142 200 175 202 280 Z" fill="#3a2c22"/>
  <!-- Head & Bowler hat -->
  <ellipse cx="120" cy="105" rx="26" ry="30" fill="#c99c72"/>
  <ellipse cx="120" cy="82" rx="38" ry="8" fill="#181615"/>
  <path d="M92 80 C94 46 146 46 148 80 Z" fill="#181615"/>
  <!-- Baguette & glass on back -->
  <ellipse cx="120" cy="210" rx="46" ry="10" fill="#c98d4b" transform="rotate(6 120 210)"/>
  <path d="M112 178 L128 178 L124 200 L116 200 Z" fill="#d9e6f0" opacity="0.75" stroke="#fff" stroke-width="1.5"/>
</svg>
`)

/** Moodboard: Woman silhouette in golden field at dusk */
const PHOTO_DUSK_FIELD = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">
  <rect width="240" height="105" fill="#eadfce"/>
  <rect y="105" width="240" height="55" fill="#a87d52"/>
  <path d="M108 118 C110 85 114 68 122 68 C130 68 134 85 136 118 Z" fill="#171513"/>
  <circle cx="122" cy="56" r="9" fill="#171513"/>
</svg>
`)

/** Moodboard: Warm ochre cafe painting */
const PAINTING_WARM_CAFE = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <rect width="240" height="240" fill="#c9853b"/>
  <rect x="18" y="18" width="90" height="115" fill="#e6cfa8" opacity="0.7"/>
  <rect x="135" y="18" width="88" height="115" fill="#b36d29" opacity="0.8"/>
  <!-- Woman dark hair & blue jacket -->
  <path d="M105 230 C108 155 122 128 152 128 C182 128 198 155 202 230 Z" fill="#2c3e52"/>
  <ellipse cx="152" cy="96" rx="22" ry="30" fill="#1a1817"/>
  <!-- Table & cup -->
  <rect x="0" y="185" width="120" height="10" fill="#6b5642"/>
  <rect x="42" y="172" width="14" height="12" fill="#222"/>
</svg>
`)

// ---------------------------------------------------------------------------
// 5 Visual Art Templates (matching Milanote's official Visual Art workflow)
// ---------------------------------------------------------------------------

/** 1. Art Project Plan (Image 1) */
export const artProjectPlanTemplate: BoardTemplate = {
  id: 'art-project-plan',
  title: 'Art Project Plan',
  description: 'Organize your art project with a creative brief, tasks, color palette, inspiration, moodboard, research, and brainstorm.',
  category: 'Visual Art',
  headerColor: '#d3abb4',
  iconName: 'Palette',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Left column: About the project
    const aboutCol = L.column(40, 60, 260, 480, 'About the project')
    L.inColumn(aboutCol, 'image', 175, image(SKETCH_HAT_CAFE, 320, 220))
    L.inColumn(aboutCol, 'note', 148, {
      text: '<p><strong>Solitude and Focus</strong></p><p>A series of 3 female portraits that explore these concepts through varied poses, and environments that convey a sense of introspection and concentration.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.boardRow(aboutCol, 'Creative brief', 'file', '#5f8f50')

    // Below left column: Tasks this week
    L.add('todo', 40, 565, 260, 140, {
      title: 'Tasks this week',
      tasks: [
        L.task('Collect subject matter references', { done: true }),
        L.task('Make a plan for the 3 artworks'),
        L.task('Buy paint and primed canvases'),
      ],
    })

    // Center: Annotated painting + 5 color swatches underneath
    const centerPainting = L.add('image', 330, 60, 480, 480, image(PAINTING_SKY_BALCONY, 480, 480))

    L.add('color', 330, 560, 88, 120, { hex: '#4b7ca5', name: 'Saltlake' })
    L.add('color', 428, 560, 88, 120, { hex: '#8f857b', name: 'Bronze' })
    L.add('color', 526, 560, 88, 120, { hex: '#e66c75', name: 'Blush' })
    L.add('color', 624, 560, 88, 120, { hex: '#5b9261', name: 'Gecko' })
    L.add('color', 722, 560, 88, 120, { hex: '#6d4732', name: 'Ironstone' })

    // Right column: Inspiration
    const inspCol = L.column(855, 60, 260, 385, 'Inspiration')
    const inspNote = L.inColumn(inspCol, 'note', 195, {
      text: '<ul><li>The portraits should blend surrealism with touches of impressionism</li><li>Use of light and shadow to enhance the mood and focus of each subject</li><li>Capture the feeling but <mark style="background-color:#f9a8d4">never show faces or facial expressions</mark></li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.boardRow(inspCol, 'Moodboard', 'layout', '#dc6b7a')
    L.boardRow(inspCol, 'Research', 'brush', '#f07d63')

    // Below right column: Brainstorm board tile & background-removed character illustration
    const brainstormTile = L.boardTile(860, 495, 'Brainstorm', 'lightbulb', '#538bb8')
    L.add('image', 960, 515, 220, 200, {
      ...image(ILLUSTRATION_RED_SWEATER_WOMAN, 260, 240),
      backgroundRemoved: true,
    })

    // Connectors pointing to the center painting
    L.line(inspNote, centerPainting, {
      from: 'left',
      to: 'right',
      dash: 'dashed',
      path: 'curved',
      color: '#2e3440',
    })
    L.line(brainstormTile, centerPainting, {
      from: 'top',
      to: 'right',
      dash: 'solid',
      path: 'curved',
      color: '#2e3440',
    })

    return L.elements
  },
}

/** 2. Art Brief (Image 2) */
export const artBriefTemplate: BoardTemplate = {
  id: 'art-brief',
  title: 'Art Brief',
  description: 'Define project overview, objectives, target audience, deliverables, timeline, and visual references.',
  category: 'Visual Art',
  headerColor: '#d3abb4',
  iconName: 'CheckSquare',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Left column stack (cards on canvas)
    L.add('image', 30, 40, 225, 210, image(PAINTING_GOLDEN_DOORWAY, 280, 260))
    L.add('note', 30, 250, 225, 195, {
      text: '<p><strong>Solitude:</strong> Portraits should reflect quiet, serene settings and be shown in moments of personal reflection or in activities that require solitude.</p><p><strong>Focus:</strong> Emphasize moments where the subjects are deeply engaged in tasks or a disconnect from the surrounding world.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.add('note', 30, 465, 225, 120, {
      text: '<p><strong>Gallery contact</strong></p><p>James Little<br/>+1 555 768 780<br/><span style="color:#d96b52">james@simmonsgallery.com</span></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Second column: Background
    const bgCol = L.column(275, 40, 240, 485, 'Background')
    L.inColumn(bgCol, 'note', 175, {
      text: '<p><strong>Overview:</strong></p><p>This project involves creating a series of female portraits that delve into the themes of solitude and focus. The aim is to explore these concepts through varied expressions, poses, and environments that convey a sense of introspection and concentration.</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(bgCol, 'note', 175, {
      text: '<p><strong>Objectives:</strong></p><ul><li>To capture the beauty and complexity of solitude and focus in everyday life.</li><li>To resonate with viewers, encouraging them to reflect on their own moments of solitude and personal focus.</li></ul>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(bgCol, 'document', 64, {
      title: 'Target audience',
      html: '<p>Contemporary art collectors, gallery visitors aged 28–55, and curators drawn to quiet figurative painting and psychological realism.</p>',
      appearance: 'icon',
      iconColor: '#d9b88c',
    })

    // Comment note below Background column
    L.add('note', 275, 548, 240, 96, {
      text: '<p><strong>Sonia</strong> <span style="color:#8b95a5;font-size:11px">25 July 2025</span></p><p><span style="color:#4b7ca5">@Broc</span> Can you please ask Michael about the new tinted canvas primers?</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Third column: Goals & deliverables
    const goalsCol = L.column(535, 40, 240, 560, 'Goals & deliverables')
    L.inColumn(goalsCol, 'image', 175, image(SKETCH_PROFILE_WOMAN, 260, 220))
    L.inColumn(goalsCol, 'note', 180, {
      text: '<blockquote><em>“The end goal for my portrait series themed "Solitude and Focus" is to craft a deeply compelling and introspective collection that not only showcases my artistic skills and unique vision but also strikes a resonant chord with viewers.”</em></blockquote>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    L.inColumn(goalsCol, 'todo', 150, {
      title: 'Deliverables:',
      tasks: [
        L.task('A series of 3 oil paintings, each measuring 24x36 inches'),
        L.task('Portrait descriptions for gallery'),
        L.task('Digital images of each piece for promotional use'),
      ],
    })

    // Top right: Project timeline table
    L.add('note', 798, 40, 360, 38, {
      text: '<p><strong>Project timeline</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })
    L.add('table', 798, 78, 360, 170, {
      headerRow: true,
      rows: [
        ['Stage', 'Description', 'Due dates'],
        ['Research', 'Visual inspiration and planning', 'Oct 11, 2024'],
        ['Concepts', 'Initial sketches and color studies', 'Oct 14, 2024'],
        ['Final paintings', 'Begin works on canvas', 'Oct 18, 2024'],
        ['Opening Night', 'Simmons Gallery Portrait Show', 'Nov 28, 2024'],
      ],
    })

    // Right below timeline: Magritte portrait + figure sketches + labeled connector
    const magritteImg = L.add('image', 798, 270, 245, 280, {
      ...image(PAINTING_MAGRITTE_PORTRAIT, 280, 280),
      caption: 'Daughter of a woman by René Magritte',
      showCaption: true,
    })

    const figureSketches = L.add('image', 1075, 420, 220, 240, image(SKETCH_TWO_FIGURES, 260, 280))

    L.line(magritteImg, figureSketches, {
      from: 'right',
      to: 'top',
      path: 'curved',
      color: '#2e3440',
      label: 'Style and pose references',
      tag: true,
    })

    return L.elements
  },
}

/** 3. Art Research (Image 3) */
export const artResearchTemplate: BoardTemplate = {
  id: 'art-research',
  title: 'Art Research',
  description: 'Gather academic articles, quotes, video tutorials, technique studies, and subject matter research.',
  category: 'Visual Art',
  headerColor: '#d3abb4',
  iconName: 'Layout',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Top Center Title
    const titleNote = L.add('note', 460, 30, 230, 44, {
      text: '<p><strong>Solitude and Focus</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'medium',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })

    // Left: Monochrome painting + attached yellow quote card
    L.add('image', 30, 70, 235, 270, image(PAINTING_MONO_CAFE, 240, 280))
    L.add('note', 30, 340, 235, 195, {
      text: '<p><em>“To feel lonely, then, is a subjective state, a sense that we are not sufficiently connected to others. Yet, while loneliness and aloneness are seen as conceptually separate, when \'the loneliest\' are spoken of it is still predominantly a story about those who are alone.”</em></p><p>Philip Koch (1994: 31)</p>',
      backgroundColor: '#fef3c7',
      fontSize: 'small',
      textColor: '#4a5160',
    })

    // Second column: Two web link cards
    const sageLink = L.add('link', 290, 110, 235, 290, {
      url: 'https://journals.sagepub.com/doi/full/10.1177/14647001221112456',
      title: 'Loneliness is a feminist issue - Eleanor Wilkinson, 2022',
      description: 'Loneliness is often described as a deadly epidemic sweeping across the population, a silent killer. Loneliness, we are told, is a social disease that must be cu...',
      domain: 'journals.sagepub.com',
      imageUrl: BOOK_FEMINIST_THEORY,
      status: 'success',
    })

    L.add('link', 290, 425, 235, 260, {
      url: 'https://www.mckinsey.com/featured-insights/diversity-and-inclusion/women-in-the-workplace',
      title: 'Women in the Workplace 2023',
      description: 'Developed with LeanIn.Org, McKinsey\'s annual Women in the Workplace report is the largest study of women in corporate America. See our latest 2023 findings.',
      domain: 'www.mckinsey.com',
      imageUrl: PHOTO_WOMAN_YELLOW,
      status: 'success',
    })

    // Center-right: Charcoal hat sketch + Touching the Face note + Hand gestures study
    const hatSketch = L.add('image', 565, 85, 315, 245, image(SKETCH_HAT_CAFE, 320, 220))
    L.add('note', 575, 355, 240, 115, {
      text: '<p><strong>Touching the Face or Head:</strong> Often, touching one\'s face or head can be a comforting gesture that people unconsciously perform when they feel alone or sad</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textColor: '#4a5160',
    })
    const handStudy = L.add('image', 585, 505, 195, 165, {
      ...image(SKETCH_HAND_GESTURES, 240, 160),
      caption: 'Focus on hand gestures',
      showCaption: true,
    })

    // Far right: Painting hands YouTube link + Reflected light link
    L.add('link', 905, 100, 250, 225, {
      url: 'https://www.youtube.com/watch?v=aDnNip',
      title: 'Advanced Method For Painting Hands',
      description: 'Painting hands with confident structural planes and warm-to-cool color shifts.',
      domain: 'www.youtube.com',
      imageUrl: VIDEO_PAINTING_HANDS,
      status: 'success',
    })

    L.add('link', 905, 345, 245, 265, {
      url: 'https://drawpaintacademy.com/a-lesson-on-reflected-light/',
      title: 'A small study on reflected light',
      description: 'Using chiaroscuro, the strong contrast between light and dark, can dramatize the isolation of a figure or object.',
      domain: 'drawpaintacademy.com',
      imageUrl: PAINTING_GARDEN_LIGHT,
      status: 'success',
    })

    // Connectors
    L.line(titleNote, sageLink, {
      from: 'bottom',
      to: 'top',
      path: 'curved',
      arrow: false,
      color: '#2e3440',
    })
    L.line(handStudy, hatSketch, {
      from: 'right',
      to: 'bottom',
      path: 'curved',
      color: '#2e3440',
    })

    return L.elements
  },
}

/** 4. Art Brainstorm (Image 4) */
export const artBrainstormTemplate: BoardTemplate = {
  id: 'art-brainstorm',
  title: 'Art Brainstorm',
  description: 'Mind-map subject matter, scenery, lighting, and composition ideas before starting studies.',
  category: 'Visual Art',
  headerColor: '#d3abb4',
  iconName: 'GitFork',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Top Center Hub
    const hub = L.add('note', 495, 30, 160, 62, {
      text: '<p><strong>Solitude &amp; Focus</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'medium',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })

    // Branch headers
    const subjectHdr = L.add('note', 85, 175, 200, 44, {
      text: '<p><strong>Subject</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })
    const sceneryHdr = L.add('note', 465, 175, 230, 44, {
      text: '<p><strong>Scenery</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })
    const lightingHdr = L.add('note', 845, 175, 230, 44, {
      text: '<p><strong>Lighting</strong></p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#2e3440',
    })

    // Arrows from branches to hub
    L.line(subjectHdr, hub, { from: 'top', to: 'left', path: 'curved', color: '#2e3440' })
    L.line(sceneryHdr, hub, { from: 'top', to: 'bottom', path: 'straight', color: '#2e3440' })
    L.line(lightingHdr, hub, { from: 'top', to: 'right', path: 'curved', color: '#2e3440' })

    // --- Subject Branch (Left) ---
    L.add('image', 30, 260, 155, 220, {
      ...image(PAINTING_FIELD_CHAIR, 220, 260),
      caption: 'Objects not people??',
      showCaption: true,
    })
    L.add('note', 175, 240, 175, 48, {
      text: '<p>A woman tending to her garden</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 148, 300, 195, 48, {
      text: '<p>Standing in her yard, looking away</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 190, 365, 130, 62, {
      text: '<p>Only show the back of someone</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#4a5160',
    })
    // Blue hand-drawn circle around "Only show the back of someone"
    L.add('draw', 180, 355, 150, 82, {
      strokeColor: '#4a86e8',
      strokeWidth: 2.4,
      points: [
        { x: 75, y: 4 },
        { x: 132, y: 12 },
        { x: 146, y: 40 },
        { x: 125, y: 74 },
        { x: 65, y: 78 },
        { x: 12, y: 66 },
        { x: 4, y: 36 },
        { x: 26, y: 10 },
        { x: 82, y: 4 },
      ],
    })

    const sittingNote = L.add('note', 30, 495, 130, 48, {
      text: '<p>Sitting by a window</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    const staringImg = L.add('image', 205, 475, 145, 130, {
      ...image(PHOTO_WINDOW_ROAD, 220, 140),
      caption: 'Staring out at the world',
      showCaption: true,
    })
    L.line(sittingNote, staringImg, { from: 'bottom', to: 'left', path: 'curved', color: '#2e3440' })

    // --- Scenery Branch (Center) ---
    L.add('note', 420, 240, 155, 62, {
      text: '<p>Surrounded by books and crumpled pieces of paper</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 590, 240, 155, 48, {
      text: '<p>A tall dark forest scene</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 480, 315, 240, 48, {
      text: '<p>Table covered in crumpled paper</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('image', 445, 345, 185, 195, {
      ...image(PHOTO_CHIAROSCURO_HAND, 220, 160),
      caption: 'Let hands be the expressive element',
      showCaption: true,
    })
    L.add('note', 595, 405, 150, 48, {
      text: '<p>Alone in a busy cafe</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('note', 480, 560, 245, 64, {
      text: '<p>Abstract approach, capturing the essence of solitude through shapes and forms</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    // Green hand-drawn checkmark
    L.add('draw', 675, 540, 32, 34, {
      strokeColor: '#5cb85c',
      strokeWidth: 3.2,
      points: [
        { x: 2, y: 20 },
        { x: 10, y: 30 },
        { x: 28, y: 4 },
      ],
    })

    // --- Lighting Branch (Right) ---
    L.add('note', 905, 240, 110, 40, {
      text: '<p>chiaroscuro</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      textAlign: 'center',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('image', 835, 275, 220, 165, image(PAINTING_CHIAROSCURO_GROUP, 260, 190))
    L.add('note', 795, 430, 175, 58, {
      text: '<p>High contrast lighting with extra focus on the hands</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })
    L.add('image', 990, 395, 165, 165, image(PAINTING_HANDS_GRID, 220, 220))
    // Green hand-drawn checkmark on hands grid
    L.add('draw', 1075, 388, 28, 30, {
      strokeColor: '#5cb85c',
      strokeWidth: 3.2,
      points: [
        { x: 2, y: 16 },
        { x: 9, y: 26 },
        { x: 24, y: 4 },
      ],
    })
    L.add('image', 855, 505, 120, 82, image(PHOTO_BW_PROFILE, 200, 130))
    L.add('note', 965, 575, 125, 110, {
      text: '<p>Warm colors on the subject but cool in the surrounding scenery</p>',
      backgroundColor: '#ffffff',
      fontSize: 'small',
      compact: true,
      textColor: '#4a5160',
    })

    return L.elements
  },
}

/** 5. Art Moodboard (Image 5) */
export const artMoodboardTemplate: BoardTemplate = {
  id: 'art-moodboard',
  title: 'Art Moodboard',
  description: 'Curate an overlapping collage of painting references, sketches, silhouettes, and color swatches.',
  category: 'Visual Art',
  headerColor: '#d3abb4',
  iconName: 'Palette',
  generateContent: (boardId: string) => {
    const L = layout(boardId)

    // Left collage
    L.add('image', 75, 125, 160, 195, image(PAINTING_MIRROR_MAN, 220, 260))
    // Light blue circle on mirror painting
    L.add('draw', 90, 145, 125, 100, {
      strokeColor: '#5b9bd5',
      strokeWidth: 2.2,
      points: [
        { x: 62, y: 6 },
        { x: 112, y: 18 },
        { x: 120, y: 52 },
        { x: 96, y: 88 },
        { x: 46, y: 94 },
        { x: 10, y: 74 },
        { x: 6, y: 38 },
        { x: 30, y: 12 },
        { x: 68, y: 6 },
      ],
    })
    L.add('image', 15, 335, 145, 140, image(SKETCH_HAT_CAFE, 320, 220))
    L.add('image', 115, 390, 225, 225, image(PAINTING_MONO_CAFE, 240, 280))

    // Upper center collage
    L.add('image', 248, 102, 275, 268, image(SKETCH_ROUND_TABLE, 260, 280))
    L.add('image', 475, 42, 230, 225, image(PAINTING_GOLDEN_DOORWAY, 280, 260))

    // Center & lower-center collage
    L.add('image', 355, 385, 185, 160, image(PHOTO_DUSK_FIELD, 240, 160))
    L.add('image', 535, 280, 230, 250, image(PAINTING_BOWLER_HAT, 240, 280))

    // Right collage
    L.add('image', 735, 82, 210, 490, image(SKETCH_PROFILE_WOMAN, 260, 220))
    L.add('image', 645, 142, 195, 150, {
      ...image(ILLUSTRATION_RED_SWEATER_WOMAN, 260, 240),
      backgroundRemoved: true,
    })
    L.add('image', 905, 112, 230, 225, image(PAINTING_SKY_BALCONY_CLEAN, 360, 360))
    L.add('image', 925, 355, 235, 265, {
      ...image(PAINTING_WARM_CAFE, 240, 240),
      caption: 'Warm colors surrounding the subject',
      showCaption: true,
    })

    // 6 Pantone-style color swatches overlapping the collage
    L.add('color', 160, 335, 84, 115, { hex: '#526a30', name: 'Chalet' })
    L.add('color', 250, 335, 84, 115, { hex: '#b35440', name: 'Chestnut' })
    L.add('color', 410, 470, 76, 110, { hex: '#7c654d', name: 'Coffee' })
    L.add('color', 565, 540, 115, 120, { hex: '#51463e', name: 'Kabul' })
    L.add('color', 735, 340, 115, 120, { hex: '#4782b1', name: 'Steel Blue' })
    L.add('color', 735, 472, 115, 120, { hex: '#be8545', name: 'Tussock' })

    return L.elements
  },
}

export const ALL_VISUAL_ART_TEMPLATES: BoardTemplate[] = [
  artProjectPlanTemplate,
  artBriefTemplate,
  artResearchTemplate,
  artBrainstormTemplate,
  artMoodboardTemplate,
]
