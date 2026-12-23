import type { CanvasElement } from '@/types/elements'
import type { BoardTemplate } from './boardTemplates'

function generateId(_prefix = 'elem'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

// ---------------------------------------------------------------------------
// 1. Architectural Project Plan (Image 1)
// ---------------------------------------------------------------------------
export const archProjectPlanTemplate: BoardTemplate = {
  id: 'arch-project-plan',
  title: 'Architectural Project Plan',
  description: 'Full residential architecture project plan: client brief, site planning, CAD drawings, schedules & sub-boards',
  category: 'Architecture',
  headerColor: '#10b981',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: Planning
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 640,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Planning', color: '#f8fafc' },
    })

    // Elevation image in Col 1
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
        caption: 'Ross Family Home - Torquay, Victoria',
      },
    })

    // Document in Col 1
    elements.push({
      id: generateId('document'),
      boardId: newBoardId,
      type: 'document',
      parentId: col1Id,
      x: 75,
      y: 290,
      width: 220,
      height: 75,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Client brief',
        html: '<p>19 words</p>',
      },
    })

    // Objectives Note in Col 1
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 385,
      width: 220,
      height: 195,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Objectives</h4><ul><li>Emphasis the homes existing historical coastal architecture</li><li>Sustainable building materials with a 6-star energy rated and approved</li><li>The home must adapt as the family grows and their needs change</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Contacts Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 340,
      y: 60,
      width: 240,
      height: 125,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Contacts</h4><p>Architects: <span style="color:#ea580c;font-weight:600;">Hone Design</span><br/>Builders: <span style="color:#ea580c;font-weight:600;">AJ Construction Pty Ltd</span><br/>Engineer: <span style="color:#ea580c;font-weight:600;">SL Worth Engineers</span></p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Existing home frontage image
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 340,
      y: 205,
      width: 240,
      height: 335,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&auto=format&fit=crop&q=80',
        caption: 'Existing home frontage',
      },
    })

    // Things to do Todo Checklist
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 340,
      y: 560,
      width: 240,
      height: 155,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Things to do',
        tasks: [
          { id: 't1', text: 'Council approval for land removal', done: true },
          { id: 't2', text: 'Order steel framing', done: false },
          { id: 't3', text: 'Get engineering approval', done: false, dueDate: '2028-10-28', reminder: true },
        ],
      },
    })

    // Large 3D CAD Drawing (Center)
    const cadImageId = generateId('image')
    elements.push({
      id: cadImageId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 620,
      y: 60,
      width: 440,
      height: 360,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80',
        caption: 'Rear extension to home',
      },
    })

    // Right Side Board Cards
    const interiorMoodboardId = generateId('board')
    elements.push({
      id: interiorMoodboardId,
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 1100,
      y: 120,
      width: 130,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Interior moodboard',
        childBoardId: generateId('board'),
        headerColor: '#78716c',
        appearance: 'icon',
        cardCount: 13,
      },
    })

    const landscapingBoardId = generateId('board')
    elements.push({
      id: landscapingBoardId,
      boardId: newBoardId,
      type: 'board',
      parentId: null,
      x: 1100,
      y: 330,
      width: 130,
      height: 110,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Landscaping',
        childBoardId: generateId('board'),
        headerColor: '#86efac',
        appearance: 'icon',
        cardCount: 0,
      },
    })

    // Connector from CAD image to Interior moodboard
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: cadImageId,
        targetId: interiorMoodboardId,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: {
          stroke: '#94a3b8',
          strokeWidth: 1.5,
          dash: 'solid',
          path: 'curved',
          arrowEnd: false,
        },
      },
    })

    // Connector from CAD image to Landscaping
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: cadImageId,
        targetId: landscapingBoardId,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: {
          stroke: '#94a3b8',
          strokeWidth: 1.5,
          dash: 'solid',
          path: 'curved',
          arrowEnd: false,
        },
      },
    })

    // Final CAD drawings green tag note
    const finalCadTagId = generateId('note')
    elements.push({
      id: finalCadTagId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 690,
      y: 470,
      width: 150,
      height: 60,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="text-align:center;font-weight:700;color:#14532d;margin-top:8px;">Final CAD drawings</p>',
        backgroundColor: '#86efac',
        fontSize: 'small',
      },
    })

    // Building Plans.swg File Card
    const buildingPlansFileId = generateId('file')
    elements.push({
      id: buildingPlansFileId,
      boardId: newBoardId,
      type: 'file',
      parentId: null,
      x: 900,
      y: 460,
      width: 140,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Building Plans.swg',
        size: 6291456,
        mimeType: 'application/x-cad',
      },
    })

    // Arrow Connector from Final CAD drawings to Building Plans.swg
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: finalCadTagId,
        targetId: buildingPlansFileId,
        sourceAnchor: 'right',
        targetAnchor: 'left',
        style: {
          stroke: '#1e293b',
          strokeWidth: 2,
          dash: 'solid',
          path: 'straight',
          arrowEnd: true,
        },
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 2. Architectural Design Brief (Image 2 - Rooster Bar & Bistro)
// ---------------------------------------------------------------------------
export const archDesignBriefTemplate: BoardTemplate = {
  id: 'arch-design-brief',
  title: 'Architectural Design Brief',
  description: 'Hospitality & commercial design brief: client vision, architectural deliverables, dining zones, color palette & finishes',
  category: 'Architecture',
  headerColor: '#ea580c',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: The client
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 660,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'The client', color: '#f8fafc' },
    })

    // Rooster Logo Image Card
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 220,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=600&auto=format&fit=crop&q=80',
        caption: 'Rooster BAR & BISTRO',
      },
    })

    // Rooster Bistro Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 330,
      width: 220,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Rooster Bistro</h4><p>The House Cafes group have asked us to present our high-level vision for their new French inspired cocktail bar and eatery Rooster Bar & Bistro.</p><p>The site was refurbished in 2012 and still houses some the original cabinetry built-in 1955 (which they\'d love to maintain)</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Key people Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 545,
      width: 220,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Key people</h4><p>Greta Simmons, Director<br/>+1 555 238 394<br/><span style="color:#ea580c;">greta.simmons@rooster.co</span></p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Column 2: About the project
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 330,
      y: 60,
      width: 250,
      height: 280,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'About the project', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 345,
      y: 110,
      width: 220,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Deliverables</h4><ul><li>Architectural and construction plans of the interior (including the courtyard) and front exterior of the building</li><li>Moodboard concepts for the 3 primary dining areas and bar</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Column 3: Creative direction
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 330,
      y: 360,
      width: 250,
      height: 380,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Creative direction', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col3Id,
      x: 345,
      y: 410,
      width: 220,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Dining zones</h4><ul><li>Restaurant to seat 52 patrons</li><li>Bar dining to seat 12 people</li><li>Separate landscaped outdoor courtyard area seating 24 people</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Color Swatches in Col 3
    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: col3Id,
      x: 345,
      y: 600,
      width: 105,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#1C404D',
        name: 'Blue Dianne',
      },
    })

    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: col3Id,
      x: 460,
      y: 600,
      width: 105,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#D37378',
        name: 'New York Pink',
      },
    })

    // Column 4: Goals
    const col4Id = generateId('col')
    elements.push({
      id: col4Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 600,
      y: 60,
      width: 250,
      height: 380,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Goals', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col4Id,
      x: 615,
      y: 110,
      width: 220,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Objective</h4><p>Develop a modern french interior style that\'s playful and suits the brand.</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col4Id,
      x: 615,
      y: 225,
      width: 220,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<ul><li>Dark and moody with a sense of familiarity to local diners</li><li>A mix of leather banquette and velvet couches as well as marble tables and classic No. 18 bentwood chairs.</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Cocktail image & audience note in center
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 600,
      y: 460,
      width: 250,
      height: 200,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&auto=format&fit=crop&q=80',
        caption: 'Cocktail lounge atmosphere',
      },
    })

    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 600,
      y: 675,
      width: 250,
      height: 70,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p style="font-size:12px;color:#475569;">Audience: Fashion-conscious young professionals who seek an intimate European inspired eatery</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Right Side Architectural & Material Inspo
    // Martini glass photo
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 880,
      y: 60,
      width: 280,
      height: 290,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=600&auto=format&fit=crop&q=80',
        caption: 'Classic bar service and marble finishes',
      },
    })

    // Bistro chair & turquoise tiled wall
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 980,
      y: 365,
      width: 200,
      height: 180,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?w=600&auto=format&fit=crop&q=80',
        caption: 'Courtyard seating concept',
      },
    })

    // Terrazzo material tile texture
    const terrazzoId = generateId('image')
    elements.push({
      id: terrazzoId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 920,
      y: 500,
      width: 170,
      height: 170,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=600&auto=format&fit=crop&q=80',
        caption: 'Terrazzo floor finish with green and pink chips',
      },
    })

    // Floorplan.pdf File Card
    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: null,
      x: 1120,
      y: 650,
      width: 120,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Floorplan.pdf',
        size: 356352,
        mimeType: 'application/pdf',
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 3. Architectural & Interior Moodboard (13-card Interior Moodboard)
// ---------------------------------------------------------------------------
export const archMoodboardTemplate: BoardTemplate = {
  id: 'arch-moodboard',
  title: 'Architectural & Interior Moodboard',
  description: 'Tactile physical materials, stone finishes, charred cladding, lighting fixtures & furniture selections',
  category: 'Architecture',
  headerColor: '#8b5cf6',
  iconName: 'Palette',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // 1. Material Palette Concept Note
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 60,
      y: 60,
      width: 260,
      height: 140,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h3>Material Palette</h3><p>Coastal minimalism, tactile natural materials, low-sheen finishes and organic textures to complement coastal light.</p>',
        backgroundColor: '#f8fafc',
        fontSize: 'medium',
      },
    })

    // 2. Color Swatch: Warm Travertine
    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 60,
      y: 220,
      width: 120,
      height: 110,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#E4DFD7',
        name: 'Warm Travertine',
      },
    })

    // 3. Color Swatch: Charred Timber
    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 200,
      y: 220,
      width: 120,
      height: 110,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#2C2E30',
        name: 'Charred Timber',
      },
    })

    // 4. Color Swatch: Honed Concrete
    elements.push({
      id: generateId('color'),
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 60,
      y: 350,
      width: 120,
      height: 110,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#78716C',
        name: 'Honed Concrete',
      },
    })

    // 5. Image: Architectural Concrete Wall
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 350,
      y: 60,
      width: 270,
      height: 320,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&auto=format&fit=crop&q=80',
        caption: 'Board-formed architectural concrete finish',
      },
    })

    // 6. Image: Charred Shou Sugi Ban Cladding
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 350,
      y: 400,
      width: 270,
      height: 240,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
        caption: 'External vertical timber cladding',
      },
    })

    // 7. Image: Open-Plan Living & Linen Finishes
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 650,
      y: 60,
      width: 320,
      height: 250,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=600&auto=format&fit=crop&q=80',
        caption: 'Living room layout with coastal linen textures',
      },
    })

    // 8. Image: Brushed Brass Hardware Sample
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 650,
      y: 330,
      width: 150,
      height: 150,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=80',
        caption: 'Brushed brass architectural hardware',
      },
    })

    // 9. Image: Honed Limestone Kitchen Island
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 820,
      y: 330,
      width: 260,
      height: 280,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80',
        caption: 'Honed limestone benchtop and oak cabinetry',
      },
    })

    // 10. Link: Marble Table Lamp
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: null,
      x: 1000,
      y: 60,
      width: 220,
      height: 120,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://flos.com/en/us/snoopy/M-snoopy.html',
        title: 'Flos Snoopy Table Lamp',
        description: 'White Carrara marble base with enameled metal reflector',
      },
    })

    // 11. Link: Lounge Armchair
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: null,
      x: 1000,
      y: 200,
      width: 220,
      height: 110,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://cassina.com/en/floating-armchair',
        title: 'Pierre Jeanneret Floating Armchair',
        description: 'Solid teak frame with hand-woven Viennese cane work',
      },
    })

    // 12. Checklist: Finishes Schedule
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: null,
      x: 60,
      y: 480,
      width: 260,
      height: 160,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Finishes Schedule',
        tasks: [
          { id: 'f1', text: 'External timber sample approved', done: true },
          { id: 'f2', text: 'Polished screed floor seal spec', done: true },
          { id: 'f3', text: 'Custom joinery finish signoff', done: false },
        ],
      },
    })

    // 13. File: Specification-Schedule.pdf
    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: null,
      x: 1100,
      y: 330,
      width: 140,
      height: 90,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Specification-Schedule.pdf',
        size: 1258291,
        mimeType: 'application/pdf',
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 4. Architectural Product List / FF&E (Image 3 / Upload 3)
// ---------------------------------------------------------------------------
export const archProductListTemplate: BoardTemplate = {
  id: 'arch-product-list',
  title: 'Architectural Product List',
  description: 'FF&E procurement schedule: furniture, tableware, bar glassware, pendant lighting, finishes & review feedback',
  category: 'Architecture',
  headerColor: '#f59e0b',
  iconName: 'CheckSquare',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: Furniture
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 260,
      height: 720,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Furniture', color: '#f8fafc' },
    })

    // Furniture checklist
    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 230,
      height: 155,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Furniture Checklist',
        hideTitle: true,
        tasks: [
          { id: 't1', text: 'Babela Chair velveteen 44 Moss Green', done: true },
          { id: 't2', text: '44 Moss Green', done: true, indent: 1 },
          { id: 't3', text: '22 178 Table in American Oak', done: false },
          { id: 't4', text: '6 W & B Bunker Chairs', done: false },
        ],
      },
    })

    // Willow & Blake bunker chair link
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col1Id,
      x: 75,
      y: 280,
      width: 230,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.stylecraft.com.au/project/track-record',
        title: 'Willow & Blake bunker chair',
        description: 'Velvet booth seating and compact circular dining tables',
        imageUrl: 'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?w=600&auto=format&fit=crop&q=80',
      },
    })

    // Babela Chair link
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col1Id,
      x: 75,
      y: 495,
      width: 230,
      height: 200,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.stylecraft.com.au/product/babela-chair',
        title: 'Babela Chair',
        description: 'Curved wood dining table and upholstered chairs',
        imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=600&auto=format&fit=crop&q=80',
      },
    })

    // Column 2: Tableware
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 350,
      y: 60,
      width: 260,
      height: 720,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Tableware', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col2Id,
      x: 365,
      y: 110,
      width: 230,
      height: 175,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Tableware Checklist',
        hideTitle: true,
        tasks: [
          { id: 'tw1', text: 'Amalfi 40 piece cutlery sets', done: false },
          { id: 'tw2', text: 'Churchill Accents - Jasper', done: true },
          { id: 'tw3', text: '80 large plates', done: true, indent: 1 },
          { id: 'tw4', text: '100 small plates', done: false, indent: 1 },
          { id: 'tw5', text: '80 coup bowls 182mm', done: true, indent: 1 },
        ],
      },
    })

    // Plate Coupe Blueberry
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col2Id,
      x: 365,
      y: 300,
      width: 230,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.chefshat.com.au/product/2213',
        title: 'Plate Coupe Blueberry',
        description: 'Ceramic coupe bowl with hand-painted reactive rim',
        imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=600&auto=format&fit=crop&q=80',
      },
    })

    // Plate Coupe Jasper Grey
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col2Id,
      x: 365,
      y: 495,
      width: 230,
      height: 130,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.chefshat.com.au/product/2104',
        title: 'Plate Coupe Jasper Grey',
        description: 'Homespun Accents, a modern and minimal derivative of the original design.',
      },
    })

    // Column 3: Bar supplies
    const col3Id = generateId('col')
    elements.push({
      id: col3Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 640,
      y: 60,
      width: 260,
      height: 740,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Bar supplies', color: '#f8fafc' },
    })

    elements.push({
      id: generateId('todo'),
      boardId: newBoardId,
      type: 'todo',
      parentId: col3Id,
      x: 655,
      y: 110,
      width: 230,
      height: 175,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Bar supplies Checklist',
        hideTitle: true,
        tasks: [
          { id: 'b1', text: '120 Glass Highball 490ml', done: true },
          { id: 'b2', text: '120 Glass Cognac 300ml', done: true },
          { id: 'b3', text: '80 Glass Tumbler DOF 370ml', done: false },
          { id: 'b4', text: '80 Glass Coupe Cocktail 220ml', done: false },
          { id: 'b5', text: '80 Glass stem Bianco 350ml', done: false },
        ],
      },
    })

    // Glass tumbler 370ml Link
    const tumblerCardId = generateId('link')
    elements.push({
      id: tumblerCardId,
      boardId: newBoardId,
      type: 'link',
      parentId: col3Id,
      x: 655,
      y: 300,
      width: 230,
      height: 250,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.chefshat.com.au/product/1944',
        title: 'Glass tumbler 370ml',
        description: "An elegant 1920's-inspired collection, which brings the glamour of trendy American jazz. ❤️ 1 👍 1",
        imageUrl: 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=600&auto=format&fit=crop&q=80',
      },
    })

    // Glass Stem Chianti
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: col3Id,
      x: 655,
      y: 565,
      width: 230,
      height: 90,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.chefshat.com.au/product/8501',
        title: 'Glass Stem Chianti',
        description: 'Lead-free Italian crystal wine glassware',
      },
    })

    // Right Side: Colorful Pendant Lamps Photo
    const pendantImageId = generateId('image')
    elements.push({
      id: pendantImageId,
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 930,
      y: 60,
      width: 320,
      height: 380,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&auto=format&fit=crop&q=80',
        caption: 'Flowerpot VP1 colorful pendant lighting',
      },
    })

    // Color Swatch: Supernova (#FFCB0F)
    const supernovaSwatchId = generateId('color')
    elements.push({
      id: supernovaSwatchId,
      boardId: newBoardId,
      type: 'color',
      parentId: null,
      x: 1280,
      y: 150,
      width: 110,
      height: 100,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        hex: '#FFCB0F',
        name: 'Supernova',
      },
    })

    // Connector from Supernova swatch to pendant lamps photo
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: supernovaSwatchId,
        targetId: pendantImageId,
        sourceAnchor: 'left',
        targetAnchor: 'right',
        style: {
          stroke: '#1e293b',
          strokeWidth: 2,
          dash: 'solid',
          path: 'straight',
          arrowEnd: true,
        },
      },
    })

    // FlowerPot VP1 Link Card
    elements.push({
      id: generateId('link'),
      boardId: newBoardId,
      type: 'link',
      parentId: null,
      x: 930,
      y: 460,
      width: 320,
      height: 110,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        url: 'https://www.light11.eu/andtradition/flowerpot-vp1-pendant-light.html',
        title: 'FlowerPot VP1 Pendant Light',
        description: 'Timeless Danish design 🔥 1',
      },
    })

    // Sonia comment card
    const soniaCommentId = generateId('note')
    elements.push({
      id: soniaCommentId,
      boardId: newBoardId,
      type: 'note',
      parentId: null,
      x: 1020,
      y: 590,
      width: 250,
      height: 110,
      zIndex: 3,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<p><strong>Sonia</strong> <span style="color:#94a3b8;font-size:11px;">24 July 2025</span></p><p>We should also buy some moss green pendants to hang in the restrooms.</p><p style="color:#ea580c;font-size:11px;font-weight:600;margin-top:4px;">Reply</p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Connector from Sonia comment to Bar supplies tumbler card
    elements.push({
      id: generateId('line'),
      boardId: newBoardId,
      type: 'line',
      parentId: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        sourceId: soniaCommentId,
        targetId: tumblerCardId,
        sourceAnchor: 'left',
        targetAnchor: 'right',
        style: {
          stroke: '#f43f5e',
          strokeWidth: 2,
          dash: 'solid',
          path: 'curved',
          arrowEnd: true,
        },
      },
    })

    return elements as CanvasElement[]
  },
}

// ---------------------------------------------------------------------------
// 5. Architectural Design Concept (Image 4 / Upload 4)
// ---------------------------------------------------------------------------
export const archDesignConceptTemplate: BoardTemplate = {
  id: 'arch-design-concept',
  title: 'Architectural Design Concept',
  description: 'Comprehensive residential design concept: 3D walkthrough video, site plans, construction timetable, kitchen & bedroom finishes',
  category: 'Architecture',
  headerColor: '#0ea5e9',
  iconName: 'Layout',
  generateContent: (newBoardId: string) => {
    const now = Date.now()
    const elements: any[] = []

    // Column 1: About the concept
    const col1Id = generateId('col')
    elements.push({
      id: col1Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 60,
      y: 60,
      width: 250,
      height: 640,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'About the concept', color: '#f8fafc' },
    })

    // Hero Elevation Image in Col 1
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: col1Id,
      x: 75,
      y: 110,
      width: 220,
      height: 160,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
        caption: 'Ross Family Home - Torquay, Victoria',
      },
    })

    // Mission Statement Note in Col 1
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 285,
      width: 220,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: "<p>Our design aims to enhance your home's functionality, aesthetics, and eco-consciousness while providing a nurturing sanctuary for your family.</p>",
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Objectives Note in Col 1
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col1Id,
      x: 75,
      y: 420,
      width: 220,
      height: 180,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Objectives</h4><ul><li>Emphasis the homes existing historical coastal architecture</li><li>Sustainable building materials with a 6-star energy rated and approved</li><li>The home must adapt as the family grows and their needs change</li></ul>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Column 2: Plans & construction
    const col2Id = generateId('col')
    elements.push({
      id: col2Id,
      boardId: newBoardId,
      type: 'column',
      parentId: null,
      x: 340,
      y: 60,
      width: 250,
      height: 640,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: { title: 'Plans & construction', color: '#f8fafc' },
    })

    // Building Plans.swg File Card in Col 2
    elements.push({
      id: generateId('file'),
      boardId: newBoardId,
      type: 'file',
      parentId: col2Id,
      x: 355,
      y: 110,
      width: 220,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        fileName: 'Building Plans.swg',
        size: 6291456,
        mimeType: 'application/x-cad',
      },
    })

    // Site Plans & Analysis Board Card
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 355,
      y: 195,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Site Plans & Analysis',
        childBoardId: generateId('board'),
        headerColor: '#f87171',
        cardCount: 0,
      },
    })

    // Sustainability Report Board Card
    elements.push({
      id: generateId('board'),
      boardId: newBoardId,
      type: 'board',
      parentId: col2Id,
      x: 355,
      y: 275,
      width: 220,
      height: 65,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Sustainability Report',
        childBoardId: generateId('board'),
        headerColor: '#b91c1c',
        cardCount: 0,
      },
    })

    // Contacts Note in Col 2
    elements.push({
      id: generateId('note'),
      boardId: newBoardId,
      type: 'note',
      parentId: col2Id,
      x: 355,
      y: 355,
      width: 220,
      height: 120,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        text: '<h4>Contacts</h4><p>Architects: <span style="color:#ea580c;font-weight:600;">Hone Design</span><br/>Builders: <span style="color:#ea580c;font-weight:600;">AJ Construction Pty Ltd</span><br/>Engineer: <span style="color:#ea580c;font-weight:600;">SL Worth Engineers</span></p>',
        backgroundColor: '#ffffff',
        fontSize: 'small',
      },
    })

    // Construction timetable Document in Col 2
    elements.push({
      id: generateId('document'),
      boardId: newBoardId,
      type: 'document',
      parentId: col2Id,
      x: 355,
      y: 490,
      width: 220,
      height: 70,
      zIndex: 2,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Construction timetable',
        html: '<p>0 words</p>',
      },
    })

    // Center Column: 3D Walkthrough Video
    elements.push({
      id: generateId('video'),
      boardId: newBoardId,
      type: 'video',
      parentId: null,
      x: 620,
      y: 60,
      width: 330,
      height: 250,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        title: 'Interior-walk-through.mp4',
        url: 'https://www.w3schools.com/html/mov_bbb.mp4',
      },
    })

    // Kitchen photo: Coastal sand and earth tones
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 620,
      y: 335,
      width: 330,
      height: 270,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80',
        caption: 'Coastal sand and earth tones',
      },
    })

    // Right Side: Frontage exterior photo
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 980,
      y: 60,
      width: 260,
      height: 310,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&auto=format&fit=crop&q=80',
        caption: 'Existing home frontage and timber entry alcove',
      },
    })

    // Minimalist bedroom photo
    elements.push({
      id: generateId('image'),
      boardId: newBoardId,
      type: 'image',
      parentId: null,
      x: 980,
      y: 390,
      width: 260,
      height: 330,
      zIndex: 1,
      createdAt: now,
      updatedAt: now,
      content: {
        imageUrl: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=600&auto=format&fit=crop&q=80',
        caption: 'Master bedroom with floor-to-ceiling forest view',
      },
    })

    return elements as CanvasElement[]
  },
}

// All 5 Architecture Templates Export
export const ALL_ARCHITECTURE_TEMPLATES: BoardTemplate[] = [
  archProjectPlanTemplate,
  archDesignBriefTemplate,
  archMoodboardTemplate,
  archProductListTemplate,
  archDesignConceptTemplate,
]
