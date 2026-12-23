import type {
  BoardElement,
  CanvasElement,
  ColorElement,
  ConnectorAnchor,
  FileElement,
  ImageElement,
  LineElement,
  LinkElement,
  NoteElement,
} from '@/types/elements'
import type { BoardTemplate } from './boardTemplates'
import { graphicMoodboardTemplate } from './graphicDesignTemplates'
import { interiorMoodboardTemplate } from './interiorDesignTemplates'
import { illustrativeMoodboardTemplate } from './illustrationTemplates'

function gid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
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
    zIndex?: number
  }
): NoteElement {
  const now = Date.now()
  return {
    id: gid('note'),
    boardId,
    type: 'note',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: opts?.zIndex ?? 1,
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
  icon: string
): BoardElement {
  const now = Date.now()
  return {
    id: gid('board'),
    boardId,
    type: 'board',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: {
      title,
      childBoardId: gid('child'),
      headerColor,
      cardCount: 0,
      icon,
      appearance: 'icon',
    },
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

function makeFile(
  boardId: string,
  x: number,
  y: number,
  width: number,
  height: number,
  fileName: string,
  mimeType: string,
  size: number
): FileElement {
  const now = Date.now()
  return {
    id: gid('file'),
    boardId,
    type: 'file',
    parentId: null,
    x,
    y,
    width,
    height,
    zIndex: 1,
    createdAt: now,
    updatedAt: now,
    content: { fileName, mimeType, size },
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
  stroke: string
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
        strokeWidth: 2,
        dash: 'solid',
        path: 'straight',
        arrowEnd: true,
      },
    },
  }
}

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`
}

const YORK_MODEL_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 350">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#9ca3af"/>
      <stop offset="50%" stop-color="#374151"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
  </defs>
  <rect width="280" height="350" fill="url(#bg)"/>
  <circle cx="140" cy="65" r="24" fill="#d6b49c"/>
  <rect x="115" y="94" width="50" height="125" rx="6" fill="#18181b"/>
  <rect x="122" y="218" width="16" height="105" fill="#09090b"/>
  <rect x="142" y="218" width="16" height="105" fill="#09090b"/>
  <text x="140" y="215" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="64" fill="#ef4444">YORK</text>
</svg>
`)

const DREAMSTATE_LOGO_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 95">
  <rect width="260" height="95" fill="#ffffff"/>
  <text x="130" y="48" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="36" fill="#111827">Dreamstate</text>
  <text x="130" y="74" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" letter-spacing="5" fill="#4b5563">ESCAPES ALBUM</text>
</svg>
`)

const HALFTONE_M_SVG = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
  <rect width="220" height="220" fill="#d4d4d8"/>
  <path d="M40,185 L40,55 L75,55 L110,120 L145,55 L180,55 L180,185 L148,185 L148,110 L115,165 L105,165 L72,110 L72,185 Z" fill="#18181b"/>
  <ellipse cx="110" cy="65" rx="65" ry="42" fill="#27272a" opacity="0.5"/>
</svg>
`)

// =====================================================================
// 1. Design (reuses Graphic Design yellow/black Moodboard)
// =====================================================================
export const moodDesignTemplate: BoardTemplate = {
  ...graphicMoodboardTemplate,
  id: 'mood-design',
  title: 'Design',
  category: 'Moodboarding',
}

// =====================================================================
// 2. Photographic
// =====================================================================
export const moodPhotographicTemplate: BoardTemplate = {
  id: 'mood-photographic',
  title: 'Photographic',
  description: 'Oceano furniture photography, monochrome product shots & color swatches',
  category: 'Moodboarding',
  headerColor: '#fb7185',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeColor(boardId, 20, 20, 75, 195, '#FF7F73', 'Salmon'))
    els.push(makeImage(boardId, 105, 20, 170, 195, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&q=80', {
      caption: 'Monochrome',
    }))
    els.push(makeImage(boardId, 20, 230, 255, 285, 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=500&q=80'))

    els.push(makeImage(boardId, 290, 10, 195, 275, 'https://images.unsplash.com/photo-1584949091598-c31daaaa4aa9?w=500&q=80', {
      caption: 'Product · Monochrome',
    }))
    els.push(makeNote(boardId, 290, 300, 195, 85,
      '<h4>Oceano</h4><p>Sophisticated furniture that\'s expertly crafted by the finest artisans. Original designs and precious finishes.</p>'))
    els.push(makeBoard(boardId, 300, 415, 85, 85, 'Models', '#9ca3af', 'user'))
    els.push(makeBoard(boardId, 395, 415, 85, 85, 'Props list', '#64748b', 'list'))
    els.push(makeBoard(boardId, 300, 515, 85, 85, 'Lighting', '#f87171', 'lightbulb'))

    els.push(makeImage(boardId, 500, 10, 195, 225, 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=500&q=80', {
      caption: 'Product · Monochrome',
    }))
    els.push(makeImage(boardId, 500, 250, 195, 265, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&q=80'))

    els.push(makeColor(boardId, 710, 20, 185, 115, '#5C513D', 'Kabul'))
    els.push(makeNote(boardId, 905, 20, 95, 115,
      '<h4>Oceano</h4><p>Luxury<br/>Exclusive<br/>Simple<br/>Detailed</p>',
      { backgroundColor: 'transparent' }))
    els.push(makeImage(boardId, 710, 150, 305, 290, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=500&q=80'))
    els.push(makeImage(boardId, 710, 455, 195, 145, 'https://images.unsplash.com/photo-1503602642458-232111445657?w=500&q=80', {
      caption: 'Product',
    }))

    return els
  },
}

// =====================================================================
// 3. Interior Design (reuses Interior Design Moodboard)
// =====================================================================
export const moodInteriorDesignTemplate: BoardTemplate = {
  ...interiorMoodboardTemplate,
  id: 'mood-interior-design',
  title: 'Interior Design',
  category: 'Moodboarding',
}

// =====================================================================
// 4. Fashion
// =====================================================================
export const moodFashionTemplate: BoardTemplate = {
  id: 'mood-fashion',
  title: 'Fashion',
  description: 'Editorial streetwear, neon signage, Denim & Alizarin Crimson palette',
  category: 'Moodboarding',
  headerColor: '#ec1f26',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 20, 20, 215, 275, 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=500&q=80'))
    els.push(makeImage(boardId, 20, 310, 215, 180, 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&q=80'))

    els.push(makeImage(boardId, 250, 85, 215, 165, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&q=80'))
    els.push(makeImage(boardId, 250, 265, 290, 360, YORK_MODEL_SVG))

    els.push(makeImage(boardId, 480, 20, 175, 230, 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=500&q=80'))
    els.push(makeColor(boardId, 670, 130, 100, 120, '#31303A', 'Tuna'))
    els.push(makeColor(boardId, 555, 265, 100, 115, '#1B61C0', 'Denim'))
    els.push(makeColor(boardId, 670, 265, 100, 115, '#EC1F26', 'Alizarin Crimson'))
    els.push(makeImage(boardId, 555, 395, 215, 215, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&q=80'))

    els.push(makeImage(boardId, 785, 95, 215, 310, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500&q=80'))

    return els
  },
}

// =====================================================================
// 5. Illustrative (reuses Illustrative Moodboard)
// =====================================================================
export const moodIllustrativeTemplate: BoardTemplate = {
  ...illustrativeMoodboardTemplate,
  id: 'mood-illustrative',
  title: 'Illustrative',
  category: 'Moodboarding',
}

// =====================================================================
// 6. Film
// =====================================================================
export const moodFilmTemplate: BoardTemplate = {
  id: 'mood-film',
  title: 'Film',
  description: 'Palm Springs architectural cinematography & desert color palette',
  category: 'Moodboarding',
  headerColor: '#5ec5be',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    els.push(makeImage(boardId, 95, 20, 215, 165, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=500&q=80', {
      caption: 'Commencement/Outcomes',
    }))
    els.push(makeImage(boardId, 45, 200, 265, 220, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500&q=80', {
      caption: 'Climate',
    }))
    els.push(makeNote(boardId, 25, 250, 185, 50, 'Capture the dryness of the desert', { compact: true, zIndex: 2 }))
    els.push(makeImage(boardId, 95, 435, 215, 155, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&q=80'))

    els.push(makeFile(boardId, 325, 15, 215, 155, 'Poolside Palm Springs.mp4', 'video/mp4', 143654912))
    els.push(makeImage(boardId, 325, 185, 215, 395, 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=500&q=80', {
      caption: 'Yellow sepia tones to reflect the hot climate',
    }))

    els.push(makeImage(boardId, 555, 15, 235, 260, 'https://images.unsplash.com/photo-1513519245088-02929401500b?w=500&q=80', {
      caption: 'Minimal and uninterrupted footage',
    }))
    els.push(makeNote(boardId, 660, 50, 195, 55, 'Textural closeups of building materials', { compact: true, zIndex: 2 }))
    els.push(makeColor(boardId, 805, 150, 88, 125, '#050E19', 'Black Pearl'))

    els.push(makeImage(boardId, 555, 290, 335, 195, 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80'))
    els.push(makeColor(boardId, 555, 500, 88, 125, '#E16647', 'Red Damask'))
    els.push(makeImage(boardId, 655, 500, 235, 85, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500&q=80'))

    els.push(makeColor(boardId, 905, 290, 105, 120, '#5EC5BE', 'Fountain Blue'))
    els.push(makeColor(boardId, 905, 425, 105, 120, '#2587C8', 'Curious Blue'))

    return els
  },
}

// =====================================================================
// 7. Poster
// =====================================================================
export const moodPosterTemplate: BoardTemplate = {
  id: 'mood-poster',
  title: 'Poster',
  description: 'Dreamstate Escapes album poster mood, surreal textures & Smoke/Ember/Dive palette',
  category: 'Moodboarding',
  headerColor: '#d9383a',
  iconName: 'Palette',
  generateContent: (boardId) => {
    const els: CanvasElement[] = []

    const textNote = makeNote(boardId, 20, 85, 225, 48, 'Pattern textures and line work', { compact: true, zIndex: 2 })
    const handImg = makeImage(boardId, 20, 145, 215, 285, 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=500&q=80', {
      caption: 'The reflective surface of water can be quite a powerful visual to explore.',
    })
    const diverImg = makeImage(boardId, 195, 50, 275, 300, 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500&q=80')
    els.push(textNote, handImg, diverImg)

    els.push(makeNote(boardId, 35, 455, 190, 145,
      '<p><strong>—Dreamstate Poster</strong></p><p>Dreamstate first emerged in 2011, and the duo quickly established themselves as the most progressive artists in the L.A. electronic scene.</p><p><strong>Themes:</strong> Majestic, provocative, surreal, aquatic, rippled, wavy.</p>',
      { backgroundColor: 'transparent' }))

    els.push(makeImage(boardId, 250, 365, 220, 215, 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=500&q=80'))

    const halftone = makeImage(boardId, 485, 25, 215, 290, HALFTONE_M_SVG, {
      caption: 'Try this rippled effect with the logo',
    })
    const ytLink = makeLink(boardId, 485, 330, 215, 190,
      'https://www.youtube.com/watch?v=mystic-forest-ep01',
      'Mystical Forest Dreaming',
      'https://www.youtube.com/mystic-forest-ep01',
      'https://images.unsplash.com/photo-1448375240586-882707db888b?w=500&q=80')
    els.push(halftone, ytLink)
    els.push(makeImage(boardId, 485, 535, 215, 85, DREAMSTATE_LOGO_SVG))

    els.push(makeImage(boardId, 715, 90, 275, 335, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&q=80', {
      caption: 'Objects and hair suspended in mid-air adds to the surreal feel',
    }))

    els.push(makeColor(boardId, 715, 440, 72, 115, '#111827', 'Smoke'))
    els.push(makeColor(boardId, 795, 440, 72, 115, '#D9383A', 'Ember'))
    els.push(makeColor(boardId, 875, 440, 72, 115, '#2E789E', 'Dive'))

    return els
  },
}

export const ALL_MOODBOARDING_TEMPLATES: BoardTemplate[] = [
  moodDesignTemplate,
  moodPhotographicTemplate,
  moodInteriorDesignTemplate,
  moodFashionTemplate,
  moodIllustrativeTemplate,
  moodFilmTemplate,
  moodPosterTemplate,
]
