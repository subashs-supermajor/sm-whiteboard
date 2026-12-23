import type { BoardTemplate } from './boardTemplates'
import type { CanvasElement } from '@/types/elements'
import { RENOVATION_DIY_TEMPLATES, SOFTWARE_DEV_TEMPLATES } from './renovationSoftwareTemplates.ts'
import { STARTUPS_TEMPLATES, STUDENTS_TEMPLATES } from './startupStudentTemplates.ts'

function generateId(_prefix = 'elem'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

function createRichTemplate(
  id: string,
  title: string,
  description: string,
  category: string,
  headerColor: string,
  columns: Array<{
    title: string
    color?: string
    notes?: Array<{ title: string; text: string; color?: string }>
    tasks?: Array<{ text: string; done?: boolean }>
  }>
): BoardTemplate {
  return {
    id,
    title,
    description,
    category,
    headerColor,
    iconName: 'Layout',
    generateContent: (boardId: string): CanvasElement[] => {
      const now = Date.now()
      const elements: CanvasElement[] = []
      let colX = 80
      const colY = 80
      const colWidth = 260

      columns.forEach((col, colIdx) => {
        const colId = generateId('col')
        const colElements: CanvasElement[] = []
        let cardY = colY + 56

        // 1. Column Container
        elements.push({
          id: colId,
          type: 'column',
          boardId,
          parentId: null,
          x: colX,
          y: colY,
          width: colWidth,
          height: 480,
          zIndex: 1,
          createdAt: now,
          updatedAt: now,
          content: {
            title: col.title,
            color: col.color || '#f4f5f7',
          },
        })

        // Notes inside column
        col.notes?.forEach((n, nIdx) => {
          const noteId = generateId('note')
          elements.push({
            id: noteId,
            type: 'note',
            boardId,
            parentId: colId,
            order: nIdx,
            x: colX + 12,
            y: cardY,
            width: colWidth - 24,
            height: 110,
            zIndex: 2,
            createdAt: now,
            updatedAt: now,
            content: {
              text: `<h3>${n.title}</h3><p>${n.text}</p>`,
              backgroundColor: n.color || '#ffffff',
              fontSize: 'medium',
            },
          })
          cardY += 120
        })

        // Tasks inside column
        if (col.tasks && col.tasks.length > 0) {
          const todoId = generateId('todo')
          elements.push({
            id: todoId,
            type: 'todo',
            boardId,
            parentId: colId,
            order: (col.notes?.length || 0) + 1,
            x: colX + 12,
            y: cardY,
            width: colWidth - 24,
            height: 130,
            zIndex: 2,
            createdAt: now,
            updatedAt: now,
            content: {
              title: 'Action items',
              tasks: col.tasks.map((t) => ({
                id: generateId('t'),
                text: t.text,
                done: !!t.done,
              })),
            },
          })
        }

        colX += colWidth + 40
      })

      return elements
    },
  }
}

// -------------------------------------------------------------
// 1. Game Design (12 templates moved to gameDesignTemplates.ts)
// -------------------------------------------------------------

// -------------------------------------------------------------
// 2. Graphic Design (8 templates moved to graphicDesignTemplates.ts)
// -------------------------------------------------------------

// -------------------------------------------------------------
// 3. Illustration (3 templates moved to illustrationTemplates.ts)
// -------------------------------------------------------------

// -------------------------------------------------------------
// 4. Interior Design (4 templates moved to interiorDesignTemplates.ts)
// -------------------------------------------------------------

// -------------------------------------------------------------
// 5. Lifestyle & Personal (5 templates)
// -------------------------------------------------------------
export const LIFESTYLE_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('life-vision', 'Personal Life Vision & Goals', 'Core values, 5-year vision & quarterly habit trackers', 'Lifestyle & Personal', '#10b981', [
    { title: 'Core Pillars', notes: [{ title: 'Health & Creative Energy', text: 'Consistent restorative sleep and focused studio time.' }] },
    { title: 'Quarterly Goals', tasks: [{ text: 'Launch independent design lab', done: false }, { text: 'Complete 100km cycling tour', done: true }] },
  ]),
  createRichTemplate('life-home-org', 'Home Organization & Declutter', 'Room-by-room inventory, storage systems & donate piles', 'Lifestyle & Personal', '#10b981', [
    { title: 'Storage Zones', notes: [{ title: 'Studio Workstation', text: 'Cable management race, modular pegboard for tools.' }] },
    { title: 'Action Checklist', tasks: [{ text: 'Digitize legacy paper documents', done: true }, { text: 'Donate surplus wardrobe items', done: false }] },
  ]),
  createRichTemplate('life-travel', 'Travel Itinerary & Packing', 'Flight confirmations, hotel bookings, day-by-day itinerary', 'Lifestyle & Personal', '#10b981', [
    { title: 'Destination: Kyoto', notes: [{ title: 'Day 1: Arashiyama', text: 'Early morning bamboo grove walk and Tenryu-ji gardens.' }] },
    { title: 'Packing Essentials', tasks: [{ text: 'Passport and travel insurance copy', done: true }, { text: 'Universal power adapter & power bank', done: true }] },
  ]),
  createRichTemplate('life-workout', 'Workout & Wellness Routine', 'Weekly training split, mobility stretches & nutrition goals', 'Lifestyle & Personal', '#10b981', [
    { title: 'Training Split', notes: [{ title: 'Push / Pull / Legs', text: 'Progressive overload with dedicated active recovery days.' }] },
    { title: 'Habit Milestones', tasks: [{ text: 'Drink 3L water daily', done: true }, { text: '20 min evening mobility stretch', done: false }] },
  ]),
  createRichTemplate('life-reading', 'Reading & Media Log', 'Book queue, key takeaway annotations & podcast highlights', 'Lifestyle & Personal', '#10b981', [
    { title: 'Currently Reading', notes: [{ title: 'The Design of Everyday Things', text: 'Affordances, signifiers, and feedback loops in digital UX.' }] },
    { title: 'Up Next', tasks: [{ text: 'Thinking, Fast and Slow', done: false }, { text: 'Creative Selection by Ken Kocienda', done: false }] },
  ]),
]

// -------------------------------------------------------------
// 6. Logo Design (7 templates)
// -------------------------------------------------------------
export const LOGO_DESIGN_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('logo-brief', 'Logo Design Brief', 'Brand attributes, customer demographics & competitive landscape', 'Logo Design', '#06b6d4', [
    { title: 'Brand Personality', notes: [{ title: 'Core Tone', text: 'Modern, trustworthy, precise, and human-centric.' }] },
    { title: 'Deliverables', tasks: [{ text: 'Primary logo + stacked lockup', done: true }, { text: 'Favicon and social avatar', done: false }] },
  ]),
  createRichTemplate('logo-exploration', 'Visual Identity Exploration', 'Mind maps, word associations, shape archetypes', 'Logo Design', '#06b6d4', [
    { title: 'Symbolism', notes: [{ title: 'Intersecting Nodes', text: 'Representing collaboration, velocity, and clarity.' }] },
    { title: 'Metaphor Themes', notes: [{ title: 'Organic Growth', text: 'Leaf veining merged with digital circuitry lines.' }] },
  ]),
  createRichTemplate('logo-sketchbook', 'Logo Sketchbook & Ideation', 'Scanned pencil sketches, vector geometry passes', 'Logo Design', '#06b6d4', [
    { title: 'Initial Sketches', notes: [{ title: 'Concept Batch 1', text: 'Monogram with negative space arrow in crossbar.' }] },
    { title: 'Geometry Rules', notes: [{ title: 'Golden Circle Construction', text: 'Standardized radius curves aligned to 4px grid.' }] },
  ]),
  createRichTemplate('logo-showcase', 'Logo Showcase & Variations', 'Primary, horizontal, monochrome & reversed dark lockups', 'Logo Design', '#06b6d4', [
    { title: 'Color Formats', notes: [{ title: 'Full Color & White Reverse', text: 'Tested for legibility at 16px favicon up to 3m billboard.' }] },
    { title: 'Lockup Configurations', notes: [{ title: 'Icon Only vs Icon + Wordmark', text: 'Responsive brand scaling rules.' }] },
  ]),
  createRichTemplate('logo-palette', 'Color Palette & Usage', 'Primary hex swatches, CMYK print formulas & Pantone matches', 'Logo Design', '#06b6d4', [
    { title: 'Brand Hues', notes: [{ title: 'Electric Cobalt', text: '#2563EB | C90 M70 Y0 K0 | Pantone 2728 C.' }] },
    { title: 'Support Neutrals', notes: [{ title: 'Cool Slate', text: '#0F172A | C80 M65 Y40 K50.' }] },
  ]),
  createRichTemplate('logo-rules', 'Logo Usage Rules & Grid', 'Exclusion zones, minimum sizing & disallowed distortions', 'Logo Design', '#06b6d4', [
    { title: 'Clearspace', notes: [{ title: 'Clearance Margin', text: 'Equal to height of the capital letter mark around perimeter.' }] },
    { title: 'Don’ts', notes: [{ title: 'Never Stretch or Rotate', text: 'Do not drop shadow or alter color ratios.' }] },
  ]),
  createRichTemplate('logo-presentation', 'Client Presentation Deck', 'Case study mockups, real-world signage & stationary', 'Logo Design', '#06b6d4', [
    { title: 'Brand in Context', notes: [{ title: 'Business Card Mockup', text: 'Letterpress cotton stock with colored edge foil.' }] },
    { title: 'Digital Touchpoints', notes: [{ title: 'Mobile App Icon', text: 'Adaptive vector mask in light and dark mode.' }] },
  ]),
]

// -------------------------------------------------------------
// 7. Management & Strategy (5 templates)
// -------------------------------------------------------------
export const MANAGEMENT_STRATEGY_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('mgmt-okr', 'OKR & Goal Setting Matrix', 'Objectives, key results, owners & quarterly confidence scores', 'Management & Strategy', '#3b82f6', [
    { title: 'Objective 1', notes: [{ title: 'Accelerate Platform Growth', text: 'Reach 100k active creative team workspaces.' }] },
    { title: 'Key Results', tasks: [{ text: 'Improve onboarding completion by 25%', done: true }, { text: 'Reduce canvas drag latency to <16ms', done: false }] },
  ]),
  createRichTemplate('mgmt-swot', 'SWOT Analysis', 'Strengths, weaknesses, market opportunities & external threats', 'Management & Strategy', '#3b82f6', [
    { title: 'Strengths', notes: [{ title: 'Intuitive Spatial UX', text: 'Fluid drag-and-drop workspace loved by visual thinkers.' }] },
    { title: 'Opportunities', notes: [{ title: 'Team Collaboration Hub', text: 'Expansion into enterprise creative departments.' }] },
  ]),
  createRichTemplate('mgmt-qbr', 'Quarterly Business Review', 'Executive summary, revenue performance & operational blockers', 'Management & Strategy', '#3b82f6', [
    { title: 'Financial Overview', notes: [{ title: 'MRR Growth', text: '+42% YoY expansion driven by pro tier adoption.' }] },
    { title: 'Next Quarter Focus', tasks: [{ text: 'Roll out automated backup vaults', done: false }, { text: 'Expand international template library', done: true }] },
  ]),
  createRichTemplate('mgmt-capacity', 'Team Resource & Capacity Plan', 'Headcount forecasting, skill matrices & project allocations', 'Management & Strategy', '#3b82f6', [
    { title: 'Engineering Allocation', notes: [{ title: 'Core Canvas Squad', text: '3 Senior FE Engineers, 1 WebGL specialist, 1 QA lead.' }] },
    { title: 'Hiring Priorities', tasks: [{ text: 'Staff Mobile Engineer (iOS/Android)', done: false }, { text: 'Product Designer (Design Systems)', done: true }] },
  ]),
  createRichTemplate('mgmt-competitive', 'Competitive Strategy Matrix', 'Feature parity audits, pricing comparison & moat analysis', 'Management & Strategy', '#3b82f6', [
    { title: 'Differentiation', notes: [{ title: 'Visual Organization', text: 'Flexible non-linear boards vs rigid column silos.' }] },
    { title: 'Defensibility', notes: [{ title: 'Network Effects', text: 'Shared team templates and multiplayer boards.' }] },
  ]),
]

// -------------------------------------------------------------
// 8. Marketing Campaign (9 templates)
// -------------------------------------------------------------
export const MARKETING_CAMPAIGN_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('mkt-campaign-strategy', 'Campaign Strategy & Brief', 'Target audience, central message, hero assets & budget', 'Marketing Campaign', '#ef4444', [
    { title: 'Campaign Big Idea', notes: [{ title: 'Work at the Speed of Thought', text: 'Empowering visual teams to break free from rigid tables.' }] },
    { title: 'KPI Targets', tasks: [{ text: '1.2M video views across YouTube & X', done: false }, { text: '50,000 trial signups in 30 days', done: false }] },
  ]),
  createRichTemplate('mkt-launch-plan', 'Multi-Channel Launch Plan', 'Teaser phase, launch day blitz & sustained nurture timeline', 'Marketing Campaign', '#ef4444', [
    { title: 'Phase 1: Teaser', notes: [{ title: 'Sneak Peek Assets', text: '15-second teaser clip highlighting new fluid canvas.' }] },
    { title: 'Launch Day Checklist', tasks: [{ text: 'Product Hunt launch post', done: false }, { text: 'Newsletter blast to 250k subscribers', done: false }] },
  ]),
  createRichTemplate('mkt-influencer', 'Influencer Outreach Matrix', 'Creator roster, contract tiers, deliverables & tracking URLs', 'Marketing Campaign', '#ef4444', [
    { title: 'Tier 1 Creators', notes: [{ title: 'Design YouTubers', text: 'Sponsored deep-dive workflow walkthroughs.' }] },
    { title: 'Deliverable Status', tasks: [{ text: 'Draft script review with Ali A.', done: true }, { text: 'Approve final cut for Design Course', done: false }] },
  ]),
  createRichTemplate('mkt-social', 'Social Media Content Plan', 'Weekly editorial calendar, caption drafts, hashtag bundles', 'Marketing Campaign', '#ef4444', [
    { title: 'Monday Motivation', notes: [{ title: 'Board Showcase', text: 'Before/after transformation of chaotic moodboards.' }] },
    { title: 'Asset Status', tasks: [{ text: 'Render 4 carousel graphics', done: true }, { text: 'Record screen screencast for TikTok', done: false }] },
  ]),
  createRichTemplate('mkt-email', 'Email Marketing Sequence', 'Welcome drip series, reactivation emails & promotional blasts', 'Marketing Campaign', '#ef4444', [
    { title: 'Email 1: Welcome', notes: [{ title: 'Day 0: Welcome to Space', text: 'Quick start guide: how to drag your first board.' }] },
    { title: 'Email 2: Template Magic', notes: [{ title: 'Day 3: Pick a Template', text: 'Curated gallery of top visual templates.' }] },
  ]),
  createRichTemplate('mkt-budget', 'Advertising Budget & ROI', 'Cost-per-acquisition benchmarks, ad spend split & ROI charts', 'Marketing Campaign', '#ef4444', [
    { title: 'Channel Allocation', notes: [{ title: 'Paid Search & Social', text: '40% Meta Ads, 30% Google Search, 30% YouTube Pre-roll.' }] },
    { title: 'Budget Caps', tasks: [{ text: 'Weekly cap: $12,500', done: true }, { text: 'Target blended CPA: <$18', done: true }] },
  ]),
  createRichTemplate('mkt-landing-page', 'Landing Page Wireframe & Copy', 'Hero value proposition, social proof logos & conversion form', 'Marketing Campaign', '#ef4444', [
    { title: 'Hero Section', notes: [{ title: 'H1 Headline', text: 'The Visual Workspace for Creative Projects.' }] },
    { title: 'Proof Points', notes: [{ title: 'Customer Logos', text: 'Trusted by designers at Nike, Spotify, and Pentagram.' }] },
  ]),
  createRichTemplate('mkt-pr-kit', 'Press Release & PR Kit', 'Media embargo, founder quote, press kit Dropbox links', 'Marketing Campaign', '#ef4444', [
    { title: 'Press Release Hook', notes: [{ title: 'Embargo: Nov 28', text: 'Milanote introduces revolutionary multiplayer template cloud.' }] },
    { title: 'PR Checklist', tasks: [{ text: 'High-res screenshots zip', done: true }, { text: 'Founder bio and headshots', done: true }] },
  ]),
  createRichTemplate('mkt-retro', 'Campaign Performance Review', 'Wins, learnings, attribution metrics & future recommendations', 'Marketing Campaign', '#ef4444', [
    { title: 'Key Wins', notes: [{ title: 'Exceeded Signups', text: 'Achieved 148% of monthly target with 3.2% free-to-paid conversion.' }] },
    { title: 'Learnings', notes: [{ title: 'Video Pacing', text: 'Shorter 30-sec feature clips performed 2x better than 90-sec demos.' }] },
  ]),
]

// -------------------------------------------------------------
// 9. Marketing Strategy (4 templates)
// -------------------------------------------------------------
export const MARKETING_STRATEGY_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('mkt-gtm', 'Go-to-Market (GTM) Strategy', 'ICP definition, positioning statement & distribution levers', 'Marketing Strategy', '#f59e0b', [
    { title: 'Ideal Customer Profile', notes: [{ title: 'Creative Directors & Agency Leads', text: 'Managing multi-disciplinary teams across visual media.' }] },
    { title: 'Go-to-Market Levers', tasks: [{ text: 'Product-led viral board invites', done: true }, { text: 'Enterprise template library seeding', done: false }] },
  ]),
  createRichTemplate('mkt-brand-positioning', 'Brand Positioning Canvas', 'Category anchor, point of difference & brand promise', 'Marketing Strategy', '#f59e0b', [
    { title: 'Core Distinction', notes: [{ title: 'Tactile Creative Freedom', text: 'Combines the speed of paper with the power of software.' }] },
    { title: 'Brand Essence', notes: [{ title: 'Clarity for Visionaries', text: 'Organizing the creative mess without killing the spark.' }] },
  ]),
  createRichTemplate('mkt-personas', 'Target Audience & Personas', 'Demographic profiles, core frustrations & buying triggers', 'Marketing Strategy', '#f59e0b', [
    { title: 'Persona 1: The Freelance Creator', notes: [{ title: 'Sarah, 29 (Art Director)', text: 'Needs clean moodboards to present concepts to remote clients.' }] },
    { title: 'Persona 2: The Producer', notes: [{ title: 'Marcus, 38 (Film Producer)', text: 'Coordinates call sheets, shot lists, and location photos.' }] },
  ]),
  createRichTemplate('mkt-channel-matrix', 'Marketing Channel Matrix', 'Organic search, referrals, paid acquisition & lifecycle', 'Marketing Strategy', '#f59e0b', [
    { title: 'High Impact Channels', notes: [{ title: 'SEO & Template Gallery', text: 'High-intent search traffic for creative workflows.' }] },
    { title: 'Optimization Plan', tasks: [{ text: 'A/B test template gallery landing pages', done: false }, { text: 'Automate referral credits', done: true }] },
  ]),
]

// -------------------------------------------------------------
// 10. Moodboarding (7 templates)
// -------------------------------------------------------------
export const MOODBOARDING_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('mood-creative', 'Creative Moodboard', 'Visual references, typography clippings, color accents', 'Moodboarding', '#d3abb4', [
    { title: 'Vibe & Aesthetic', notes: [{ title: 'Neo-Brutalism & Craft', text: 'Vibrant primaries colliding with raw craft textures.' }] },
    { title: 'Typography Clippings', notes: [{ title: 'Warm Humanist Serif', text: 'Paired with high-contrast geometric numerals.' }] },
  ]),
  createRichTemplate('mood-color', 'Aesthetic Color Board', 'Chromatic balance, tonal values, gradient transitions', 'Moodboarding', '#d3abb4', [
    { title: 'Color Spectrum', notes: [{ title: 'Sunset Gradient', text: 'Deep cadmium orange bleeding into dusty mauve and navy.' }] },
    { title: 'Surface Harmony', notes: [{ title: 'Matte vs Gloss', text: 'Contrasting reflective foil against unbleached pulp.' }] },
  ]),
  createRichTemplate('mood-photo', 'Photography Reference Board', 'Lighting ratios, candid framing & portrait tones', 'Moodboarding', '#d3abb4', [
    { title: 'Natural Daylight', notes: [{ title: 'Golden Hour Flare', text: 'Warm rim lighting highlighting natural skin texture.' }] },
    { title: 'Cinematic Stills', notes: [{ title: 'Anamorphic Framing', text: 'Wide aspect ratio with shallow depth of field.' }] },
  ]),
  createRichTemplate('mood-texture', 'Texture & Materials Board', 'Fabrics, ceramics, metallic sheens & organic grain', 'Moodboarding', '#d3abb4', [
    { title: 'Tactile Surfaces', notes: [{ title: 'Raw Linen & Clay', text: 'Earthy textures bringing grounded warmth to digital spaces.' }] },
    { title: 'Modern Industrial', notes: [{ title: 'Brushed Aluminum', text: 'Precision machined edges with subtle hairline finish.' }] },
  ]),
  createRichTemplate('mood-typography', 'Typographic Inspiration', 'Vintage signage, packaging stamps & editorial layouts', 'Moodboarding', '#d3abb4', [
    { title: 'Editorial Splendor', notes: [{ title: 'Bold Italian Sans', text: 'Ultra-compressed heavy weights for punchy headlines.' }] },
    { title: 'Hand-Lettered Accents', notes: [{ title: 'Calligraphic Notes', text: 'Organic script annotations scribbled in margins.' }] },
  ]),
  createRichTemplate('mood-ui-ux', 'UI/UX Inspiration Board', 'App navigation patterns, micro-interactions & dark mode', 'Moodboarding', '#d3abb4', [
    { title: 'Interaction Delight', notes: [{ title: 'Spring Physics', text: 'Snappy magnetic drag feel with subtle haptic feedback.' }] },
    { title: 'Interface Polish', notes: [{ title: 'Subtle Glassmorphism', text: 'Translucent frosted backdrops over vibrant canvas elements.' }] },
  ]),
  createRichTemplate('mood-fashion-styling', 'Fashion & Styling Board', 'Runway silhouettes, garment drapery, street style', 'Moodboarding', '#d3abb4', [
    { title: 'Silhouette Study', notes: [{ title: 'Oversized Tailoring', text: 'Relaxed shoulders paired with structured utility trousers.' }] },
    { title: 'Accessories', notes: [{ title: 'Chunky Minimalist Footwear', text: 'Sculpted lug soles in monochromatic bone.' }] },
  ]),
]

// -------------------------------------------------------------
// 11. Motion Design (6 templates)
// -------------------------------------------------------------
export const MOTION_DESIGN_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('motion-storyboard', 'Motion Graphics Storyboard', 'Keyframe panels, camera movement cues & transition timings', 'Motion Design', '#8b5cf6', [
    { title: 'Scene 1: Introduction', notes: [{ title: 'Pan Right to Zoom', text: 'Camera tracks past floating neon geometry into hero logo.' }] },
    { title: 'Scene 2: Transformation', notes: [{ title: 'Morph Transition', text: 'Letters dissolve into fluid particles and reform as cards.' }] },
  ]),
  createRichTemplate('motion-styleframe', 'Animation Styleframe Board', 'Render lighting, shader materials & depth passes', 'Motion Design', '#8b5cf6', [
    { title: 'Hero Styleframe', notes: [{ title: 'Volumetric Haze', text: 'Sunlight scattering through architectural blinds in 3D scene.' }] },
    { title: 'Material Passes', notes: [{ title: 'Refraction & Roughness', text: 'Frosted glass with dynamic chromatic aberration.' }] },
  ]),
  createRichTemplate('motion-title-seq', 'Title Sequence Breakdown', 'Act breakdown, credit typography, soundtrack synchronicity', 'Motion Design', '#8b5cf6', [
    { title: 'Opening Beat', notes: [{ title: '0:00 - 0:15', text: 'Pulsing title text synchronized with synth downbeat.' }] },
    { title: 'Climax Burst', notes: [{ title: '0:45 - 1:00', text: 'Rapid montage cuts building towards the title reveal.' }] },
  ]),
  createRichTemplate('motion-kinetic-type', 'Kinetic Typography Guide', 'Easing curves, letter stagger & scale transitions', 'Motion Design', '#8b5cf6', [
    { title: 'Easing Curve', notes: [{ title: 'Cubic Bezier (0.2, 0.8, 0.2, 1)', text: 'Fast explosive start with smooth deceleration settle.' }] },
    { title: 'Stagger Delays', notes: [{ title: '25ms Character Offset', text: 'Wave effect across characters on word entrance.' }] },
  ]),
  createRichTemplate('motion-ui-specs', 'UI Animation Specs', 'Micro-interaction timings, spring dampeners & state transitions', 'Motion Design', '#8b5cf6', [
    { title: 'Card Hover State', notes: [{ title: 'Scale 1.03x in 180ms', text: 'Elevation shadow expands from 4px to 16px blur.' }] },
    { title: 'Sheet Open', notes: [{ title: 'Modal Slide 320ms', text: 'Backdrop blur ramps smoothly from 0 to 8px.' }] },
  ]),
  createRichTemplate('motion-render-delivery', 'Render & Asset Delivery Spec', 'Codec formats, alpha channels, bitrates & Lottie exports', 'Motion Design', '#8b5cf6', [
    { title: 'Export Matrix', notes: [{ title: 'ProRes 4444 + Alpha', text: 'Master archive alongside optimized web MP4 and WebM.' }] },
    { title: 'Quality Checklist', tasks: [{ text: 'Verify color profile rec.709', done: true }, { text: 'Ensure clean loop seam at frame 0', done: true }] },
  ]),
]

// -------------------------------------------------------------
// 12. Photography (9 templates)
// -------------------------------------------------------------
export const PHOTOGRAPHY_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('photo-shot-list', 'Photoshoot Plan & Shot List', 'Scene cues, lens recommendations & camera angles', 'Photography', '#6366f1', [
    { title: 'Look 1: Editorial Portrait', notes: [{ title: '85mm f/1.4 Lens', text: 'Close-up beauty shot with subtle rim light.' }] },
    { title: 'Shot Checklist', tasks: [{ text: 'Wide environmental establishing shot', done: true }, { text: 'Detail macro of jewellery craft', done: false }] },
  ]),
  createRichTemplate('photo-moodboard', 'Photography Moodboard', 'Visual lighting styles, poses, color grades & compositions', 'Photography', '#6366f1', [
    { title: 'Lighting Style', notes: [{ title: 'Rembrandt Key', text: 'Classic 45-degree key light casting small triangle on cheek.' }] },
    { title: 'Posing Directions', notes: [{ title: 'Relaxed Angular Poses', text: 'Dynamic elbows and seated casual stances.' }] },
  ]),
  createRichTemplate('photo-lighting-diagram', 'Lighting Setup Diagram', 'Softbox placement, fill reflectors, grid flags & power ratios', 'Photography', '#6366f1', [
    { title: 'Key Light', notes: [{ title: '120cm Octabox @ 45°', text: 'F/8 power ratio positioned 1.5m from subject.' }] },
    { title: 'Hair & Rim', notes: [{ title: 'Strip Box with Grid', text: 'Mounted high behind subject to separate from backdrop.' }] },
  ]),
  createRichTemplate('photo-call-sheet', 'Model & Location Call Sheet', 'Crew contacts, arrival times, weather & parking notes', 'Photography', '#6366f1', [
    { title: 'Location Details', notes: [{ title: 'Warehouse Studio 4B', text: 'Dock access for heavy gear from 7:00 AM.' }] },
    { title: 'Emergency Contacts', notes: [{ title: 'Producer: Alex Ray', text: '+1 (555) 019-2834 | First aid kit on site.' }] },
  ]),
  createRichTemplate('photo-gear-checklist', 'Gear & Equipment Checklist', 'Bodies, lenses, batteries, cards & backup drives', 'Photography', '#6366f1', [
    { title: 'Camera Bags', notes: [{ title: 'Primary Bodies', text: '2x Sony A7R V with formatted 128GB CFexpress cards.' }] },
    { title: 'Verification', tasks: [{ text: 'Pack 6 fully charged batteries', done: true }, { text: 'Calibrate light meter', done: true }] },
  ]),
  createRichTemplate('photo-post-processing', 'Post-Processing & Color Grading', 'LUT profiles, curve adjustments, frequency separation', 'Photography', '#6366f1', [
    { title: 'Color Grade Rules', notes: [{ title: 'Kodak Portra 400 Tone', text: 'Warm highlights, soft cyan shadows, organic film grain.' }] },
    { title: 'Retouch Workflow', tasks: [{ text: 'Frequency separation on skin blemishes', done: false }, { text: 'Dodge & burn dimension sculpting', done: false }] },
  ]),
  createRichTemplate('photo-client-proofing', 'Client Photo Proofing', 'Selects, rejected frames, client star ratings & retouch notes', 'Photography', '#6366f1', [
    { title: 'Selects (3 Stars)', notes: [{ title: 'Hero Campaign Selects', text: 'Frames 084, 112, and 149 approved by brand lead.' }] },
    { title: 'Client Feedback', notes: [{ title: 'Notes on Frame 112', text: 'Slightly reduce glare on model sunglasses.' }] },
  ]),
  createRichTemplate('photo-portrait-session', 'Portrait Session Plan', 'Wardrobe changes, expression prompts & backdrop choices', 'Photography', '#6366f1', [
    { title: 'Wardrobe Looks', notes: [{ title: 'Look 1: Dark Turtleneck', text: 'Timeless high-contrast black on neutral paper.' }] },
    { title: 'Prompting Cues', notes: [{ title: 'Spontaneous Laughs', text: 'Encourage movement and looking away then back.' }] },
  ]),
  createRichTemplate('photo-product-shoot', 'Commercial Product Shoot', 'Reflection control, turntable angles, acrylic risers', 'Photography', '#6366f1', [
    { title: 'Setup Specs', notes: [{ title: 'Zero Reflection Polarizer', text: 'Cross-polarized lights for matte finish packaging.' }] },
    { title: 'Angles Required', tasks: [{ text: 'Direct front 90° hero', done: true }, { text: '45° beauty angle with soft shadow', done: true }] },
  ]),
]

// -------------------------------------------------------------
// 13. Podcasting (6 templates)
// -------------------------------------------------------------
export const PODCASTING_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('pod-episode-planner', 'Podcast Episode Planner', 'Episode hook, talking points, ad spots & outro callouts', 'Podcasting', '#ec4899', [
    { title: 'Cold Open Hook', notes: [{ title: '0:00 - 1:30', text: 'Tease the unexpected career turning point from minute 28.' }] },
    { title: 'Core Discussion', notes: [{ title: 'Segment 1: The Zero to One Leap', text: 'How the founder funded their prototype with zero VC cash.' }] },
  ]),
  createRichTemplate('pod-series-architecture', 'Podcast Series Architecture', 'Season theme, episode sequencing & target guests', 'Podcasting', '#ec4899', [
    { title: 'Season 1 Theme', notes: [{ title: 'Craft Over Hype', text: '10 deep dives with independent software artisans.' }] },
    { title: 'Episodes', tasks: [{ text: 'Ep 1: The 10-Year Overnight Success', done: true }, { text: 'Ep 2: Designing in Public', done: false }] },
  ]),
  createRichTemplate('pod-guest-research', 'Guest Interview Prep & Research', 'Guest bio, provocative questions & past public statements', 'Podcasting', '#ec4899', [
    { title: 'Guest Profile', notes: [{ title: 'Dr. Elena Vance', text: 'Pioneer of human-computer generative interfaces.' }] },
    { title: 'Key Questions', notes: [{ title: 'Unconventional Question', text: 'What is one tool everyone praises that you secretly despise?' }] },
  ]),
  createRichTemplate('pod-audio-setup', 'Audio Gear & Recording Setup', 'Microphone gain staging, noise gate, room dampening', 'Podcasting', '#ec4899', [
    { title: 'Recording Chain', notes: [{ title: 'Shure SM7B + Cloudlifter', text: 'Direct into Focusrite Scarlett at +48dB gain level.' }] },
    { title: 'Pre-flight Check', tasks: [{ text: 'Test levels with 10-second test read', done: true }, { text: 'Turn off room AC and refrigeration hum', done: true }] },
  ]),
  createRichTemplate('pod-distribution', 'Podcast Distribution & Launch', 'RSS feed validation, Apple Podcasts, Spotify specs', 'Podcasting', '#ec4899', [
    { title: 'Metadata Checklist', notes: [{ title: 'Artwork Spec', text: '3000x3000px RGB JPEG under 512KB.' }] },
    { title: 'Launch Targets', tasks: [{ text: 'Submit RSS to Spotify Podcasters', done: true }, { text: 'Claim show in Apple Podcasts Connect', done: true }] },
  ]),
  createRichTemplate('pod-show-notes', 'Show Notes & Promotion', 'Timestamp bookmarks, mentioned links, quote graphics', 'Podcasting', '#ec4899', [
    { title: 'Timestamps', notes: [{ title: 'Key Moments', text: '04:15 - Why most startups fail in month 6.\n18:30 - The viral loop design.' }] },
    { title: 'Social Snippets', notes: [{ title: 'X Thread Draft', text: '5 counter-intuitive lessons from building a boot-strapped SaaS.' }] },
  ]),
]

// -------------------------------------------------------------
// 14. Product Management (6 templates)
// -------------------------------------------------------------
export const PRODUCT_MANAGEMENT_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('prod-roadmap', 'Product Roadmap', 'Quarterly milestones, feature epics & customer impact', 'Product Management', '#2563eb', [
    { title: 'Q1: Core Experience', notes: [{ title: 'Canvas Performance', text: 'Multi-touch gesture smoothing and WebGL canvas engine.' }] },
    { title: 'Q2: Collaboration', notes: [{ title: 'Multiplayer Cursors', text: 'Live presence avatars and instant board syncing.' }] },
    { title: 'Release Gate', tasks: [{ text: 'End-to-end latency benchmarks', done: false }, { text: 'Security penetration audit', done: false }] },
  ]),
  createRichTemplate('prod-prd', 'PRD (Product Requirements Doc)', 'User problem, acceptance criteria, edge cases & non-goals', 'Product Management', '#2563eb', [
    { title: 'Problem Statement', notes: [{ title: 'Context Loss on Board Switching', text: 'Users lose their train of thought when jumping sub-boards.' }] },
    { title: 'Acceptance Criteria', notes: [{ title: 'Instant Breadcrumb Navigation', text: 'Always-visible hierarchy path with 1-click jump.' }] },
  ]),
  createRichTemplate('prod-prioritization', 'Feature Prioritization Matrix', 'Value vs effort scoring, RICE metrics & quick wins', 'Product Management', '#2563eb', [
    { title: 'High Impact / Low Effort', notes: [{ title: 'Quick Wins', text: 'Keyboard shortcuts cheat-sheet modal and export to PDF.' }] },
    { title: 'Strategic Bets', notes: [{ title: 'Custom Template Market', text: 'High effort but unlocks major community flywheel.' }] },
  ]),
  createRichTemplate('prod-user-story-map', 'User Story Mapping', 'User backbone activities, release slices & MVP boundaries', 'Product Management', '#2563eb', [
    { title: 'Step 1: Discover Ideas', notes: [{ title: 'Collect References', text: 'Drag images, paste web links, sketch rough shapes.' }] },
    { title: 'Step 2: Synthesize', notes: [{ title: 'Group into Columns', text: 'Color-code items, add annotations, draw connectors.' }] },
  ]),
  createRichTemplate('prod-competitor-bench', 'Competitor Benchmark', 'Feature comparison matrix, pricing tiers & speed audits', 'Product Management', '#2563eb', [
    { title: 'Feature Parity Audit', notes: [{ title: 'Infinite Canvas Apps', text: 'Benchmarked against Miro, FigJam, and Milanote.' }] },
    { title: 'Our Core Moat', notes: [{ title: 'Creative Aesthetic Focus', text: 'Tailored for visual thinkers rather than enterprise charts.' }] },
  ]),
  createRichTemplate('prod-retro', 'Release Retrospective', 'What went well, what surprised us & process improvements', 'Product Management', '#2563eb', [
    { title: 'Celebrated Wins', notes: [{ title: 'Zero Downtime Release', text: 'Shipped v2.0 update with 99.98% sync reliability.' }] },
    { title: 'Process Improvements', tasks: [{ text: 'Implement automated visual regression tests', done: true }, { text: 'Speed up pull request review cycles', done: false }] },
  ]),
]

// -------------------------------------------------------------
// 15. Productivity (5 templates)
// -------------------------------------------------------------
export const PRODUCTIVITY_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('prod-weekly-planner', 'Weekly Planning Dashboard', 'Top 3 priorities, daily time blocks & wins review', 'Productivity', '#10b981', [
    { title: 'Weekly Big 3', notes: [{ title: 'Must-Win Results', text: '1. Ship v2.4 canvas update.\n2. Finalize client design brief.\n3. Run team QBR.' }] },
    { title: 'Daily Focus', tasks: [{ text: 'Monday: Planning and deep work', done: true }, { text: 'Wednesday: User interviews & reviews', done: false }] },
  ]),
  createRichTemplate('prod-daily-focus', 'Daily Focus & Time Blocking', 'Pomodoro sessions, urgent vs important quadrants', 'Productivity', '#10b981', [
    { title: 'Morning Deep Work', notes: [{ title: '08:00 - 11:30', text: 'Zero notifications. Primary high-cognition creative output.' }] },
    { title: 'Afternoon Admin', tasks: [{ text: 'Reply to high-priority client emails', done: true }, { text: 'Clear design review backlog', done: false }] },
  ]),
  createRichTemplate('prod-kanban', 'Project Kanban Board', 'Backlog, In Progress, Blocked, In Review & Done columns', 'Productivity', '#10b981', [
    { title: 'In Progress', notes: [{ title: 'Canvas Zoom Smoothing', text: 'Optimizing gesture event listener on touch displays.' }] },
    { title: 'Review Gate', tasks: [{ text: 'Peer code review on PR #42', done: true }, { text: 'QA verification across iOS Safari', done: false }] },
  ]),
  createRichTemplate('prod-goal-tracking', 'Goal Tracking Matrix', 'Habit scorecards, monthly progress bars & blockers', 'Productivity', '#10b981', [
    { title: 'Annual Milestones', notes: [{ title: 'Financial Independence', text: 'Maintain 6-month liquid operating expense cushion.' }] },
    { title: 'Habit Streaks', tasks: [{ text: '20 days daily code commit streak', done: true }, { text: '10 days unbroken morning meditation', done: true }] },
  ]),
  createRichTemplate('prod-meeting-notes', 'Meeting Notes & Action Items', 'Attendees, key decisions, assigned owners & deadlines', 'Productivity', '#10b981', [
    { title: 'Key Decisions', notes: [{ title: 'Architecture Pivot', text: 'Decided to adopt local-first sync with IndexedDB cache.' }] },
    { title: 'Action Items', tasks: [{ text: 'Ben: Draft data migration schema', done: false }, { text: 'Elena: Update client milestone timeline', done: true }] },
  ]),
]

// 16. Renovation & DIY and 17. Software Development: see renovationSoftwareTemplates.ts

// 18. Startups and 19. Students: see startupStudentTemplates.ts

// -------------------------------------------------------------
// 20. UX/UI/Product Design (remaining templates to complete 14)
// -------------------------------------------------------------
export const UX_UI_PRODUCT_DESIGN_TEMPLATES: BoardTemplate[] = [
  createRichTemplate('ux-wireframes', 'Wireframes & Screen Architecture', 'Low-fidelity layout blueprints, modal overlays & flow', 'UX/UI/Product Design', '#10b981', [
    { title: 'Mobile Viewport', notes: [{ title: '375x812px Screen Grid', text: 'Top app bar, scrollable content area, bottom sticky CTA bar.' }] },
    { title: 'Navigation Flow', notes: [{ title: 'Step-by-step Checkout', text: 'Cart &rarr; Shipping &rarr; Payment &rarr; Confirmation.' }] },
  ]),
  createRichTemplate('ux-user-persona', 'User Persona Canvas', 'Goals, pain points, technical comfort & behavioral habits', 'UX/UI/Product Design', '#10b981', [
    { title: 'Primary Persona', notes: [{ title: 'David (Creative Strategist)', text: 'Needs clean, visual presentation boards for client pitches.' }] },
    { title: 'Key Frustrations', notes: [{ title: 'Clunky Spreadsheets', text: 'Hates text-only tables that hide visual connections.' }] },
  ]),
  createRichTemplate('ux-usability-test', 'Usability Testing Script', 'Task scenarios, observation notes & usability metrics', 'UX/UI/Product Design', '#10b981', [
    { title: 'Scenario 1', notes: [{ title: 'Create a Moodboard', text: 'Observe how quickly user finds and drags image elements.' }] },
    { title: 'Success Metrics', tasks: [{ text: 'Task completion rate >90%', done: true }, { text: 'Time on task <60 seconds', done: true }] },
  ]),
  createRichTemplate('ux-mobile-app', 'Mobile App Concept', 'App icon design, splash screen, onboarding & core tabs', 'UX/UI/Product Design', '#10b981', [
    { title: 'Core Navigation', notes: [{ title: 'Bottom Tab Bar', text: 'Boards, Search, Starred, and Profile.' }] },
    { title: 'Gestures', notes: [{ title: 'Pinch to Overview', text: 'Pinch gesture zooms out to full workspace map.' }] },
  ]),
  createRichTemplate('ux-info-arch', 'Information Architecture', 'Taxonomy tree, content grouping & URL routing rules', 'UX/UI/Product Design', '#10b981', [
    { title: 'Hierarchy', notes: [{ title: 'Root / Workspaces / Boards', text: 'Nested sub-boards with breadcrumb traversal.' }] },
    { title: 'Access Control', notes: [{ title: 'Public / Workspace / Private', text: 'Permissions inherit down the tree.' }] },
  ]),
  createRichTemplate('ux-journey-map', 'Customer Journey Map', 'Awareness, Consideration, Purchase, Retention & Advocacy', 'UX/UI/Product Design', '#10b981', [
    { title: 'Phase: Onboarding', notes: [{ title: 'Aha! Moment', text: 'When the user drags their first template onto an empty canvas.' }] },
    { title: 'Opportunities', notes: [{ title: 'Interactive Hints', text: 'Gentle tooltips guiding first 3 interactions.' }] },
  ]),
  createRichTemplate('ux-empathy-map', 'Empathy Map', 'Says, Thinks, Does, Feels quadrants for user research', 'UX/UI/Product Design', '#10b981', [
    { title: 'Says', notes: [{ title: 'Direct Quotes', text: '“I want my clients to feel the mood before we write code.”' }] },
    { title: 'Feels', notes: [{ title: 'Emotional State', text: 'Excited during brainstorm, anxious before client sign-off.' }] },
  ]),
  createRichTemplate('ux-heuristic', 'Heuristic Evaluation', 'Nielsen Norman 10 heuristics audit & severity ratings', 'UX/UI/Product Design', '#10b981', [
    { title: 'Visibility of System Status', notes: [{ title: 'Auto-save Indicator', text: 'Clear status icon shows when changes sync to cloud.' }] },
    { title: 'User Control & Freedom', notes: [{ title: 'Emergency Exits', text: 'Full Cmd+Z undo stack and trash recovery.' }] },
  ]),
  createRichTemplate('ux-style-tile', 'UI Style Tile', 'Type specs, button styles, iconography & color chips', 'UX/UI/Product Design', '#10b981', [
    { title: 'Button System', notes: [{ title: 'Primary, Secondary, Ghost', text: 'Solid orange brand CTA, neutral gray border, icon button.' }] },
    { title: 'Card Radii', notes: [{ title: 'Rounded Corners', text: '12px outer radius on cards with 1px border stroke.' }] },
  ]),
]

// All remaining category templates consolidated
export const ALL_REMAINING_CATEGORY_TEMPLATES: BoardTemplate[] = [
  ...MARKETING_CAMPAIGN_TEMPLATES,
  ...MARKETING_STRATEGY_TEMPLATES,
  ...RENOVATION_DIY_TEMPLATES,
  ...SOFTWARE_DEV_TEMPLATES,
  ...STARTUPS_TEMPLATES,
  ...STUDENTS_TEMPLATES,
]
