export type ElementType =
  | 'board'
  | 'note'
  | 'link'
  | 'todo'
  | 'column'
  | 'image'
  | 'draw'
  | 'line'
  // Tools in the toolbar's "More" (•••) menu
  | 'sketch'
  | 'color'
  | 'document'
  | 'audio'
  | 'video'
  | 'map'
  | 'heading'
  | 'table'
  // A dropped or uploaded file (PDF, Word, Excel, PowerPoint, text, …)
  | 'file'

export type CanvasElementType = ElementType

export interface BaseElement {
  id: string
  type: ElementType
  boardId: string // Which board this element belongs to
  parentId: string | null // Canonical parent: null if on canvas, or columnId if inside a column
  order?: number // Sequential ordering index when stacked inside a column
  x: number
  y: number
  width: number
  height: number
  zIndex: number
  createdAt: number
  updatedAt: number
  locked?: boolean
}

// 1. Note Element
export interface NoteContent {
  text: string
  json?: any // TipTap JSON format for structured document storage
  backgroundColor: string // #fffde6 (cream), #fbe8ec (mauve), #e8f2fe (blue), #eaf7ed (green), etc.
  fontSize: 'small' | 'medium' | 'large'
  /** Text colour, for notes on a strong background (e.g. white on green) */
  textColor?: string
  textAlign?: 'left' | 'center'
  /** Editorial serif, used for labels such as "The Future Music Group" */
  fontFamily?: 'sans' | 'serif'
  /** Short label or diagram box: less padding, no minimum height, text centred vertically */
  compact?: boolean
}

export interface NoteElement extends BaseElement {
  type: 'note'
  content: NoteContent
}

// 2. Link Element
export interface LinkContent {
  url: string
  title: string
  description: string
  imageUrl?: string
  faviconUrl?: string
  domain?: string
  status?: 'idle' | 'loading' | 'success' | 'error'
  errorMessage?: string
}

export interface LinkElement extends BaseElement {
  type: 'link'
  content: LinkContent
}

// 3. To-do Element
export interface TodoTask {
  id: string
  text: string
  done: boolean
  /** 1 = sub-task shown indented under the task above */
  indent?: number
  /** Due date as YYYY-MM-DD; overdue dates show in red */
  dueDate?: string
  /** Optional time shown after the date, e.g. "8am" */
  dueTime?: string
  /** Show a reminder bell with the due date */
  reminder?: boolean
  /** Small coloured tag, e.g. { label: 'Urgent', color: '#e8445a' } */
  tag?: { label: string; color: string }
}

export interface TodoContent {
  title: string
  tasks: TodoTask[]
  /** Hide the title row (a plain checklist card) */
  hideTitle?: boolean
}

export interface TodoElement extends BaseElement {
  type: 'todo'
  content: TodoContent
}

// 4. Column Element (Canonical relationship: items inside column have parentId === column.id)
export interface ColumnContent {
  title: string
  color?: string
  collapsed?: boolean
}

export interface ColumnElement extends BaseElement {
  type: 'column'
  content: ColumnContent
}

// 5. Image Element
export interface ImageContent {
  title?: string
  description?: string
  assetId?: string // IndexedDB asset ID for uploaded binaries (this device only)
  cloudAssetId?: string // board_assets.id once uploaded to cloud storage
  storagePath?: string // "<boardId>/<file>" in the private board-assets bucket
  imageUrl: string // Remote URL or active blob URL (blob: URLs are never synced)
  caption?: string
  showCaption?: boolean
  captionBold?: boolean
  captionItalic?: boolean
  captionStrike?: boolean
  captionUnderline?: boolean
  captionAlign?: 'left' | 'center' | 'right'
  captionTextColor?: string
  captionSize?: 'small' | 'medium' | 'large'
  captionLink?: string
  backgroundColor?: string
  originalWidth?: number
  originalHeight?: number
  aspectRatio?: number
  /** Background removed: shown without the card frame */
  backgroundRemoved?: boolean
  /** The picture before its background was removed, to switch it back */
  bgOriginal?: ImageSource & { editSource?: ImageSource; editState?: ImageEditState }
  /** The uncropped picture, kept so Edit can always start from all of it */
  editSource?: ImageSource
  /** Crop, rotation and flips applied to editSource to make the shown picture */
  editState?: ImageEditState
}

export interface ImageEditState {
  rotation: number
  flipH: boolean
  flipV: boolean
  crop: { x: number; y: number; w: number; h: number }
}

/** Where an image's file lives (see ImageContent) */
export interface ImageSource {
  assetId?: string
  cloudAssetId?: string
  storagePath?: string
  imageUrl: string
  originalWidth?: number
  originalHeight?: number
  aspectRatio?: number
}

export interface ImageElement extends BaseElement {
  type: 'image'
  content: ImageContent
}

// 6. Board Element (Nested sub-board card)
export interface BoardContent {
  title: string
  childBoardId: string // ID of the referenced board
  headerColor: string // Default #d3abb4
  cardCount?: number
  templateId?: string
  /** New board whose template has not been chosen yet (shown as a grey tile) */
  pendingTemplate?: boolean
  icon?: string
  /** 'icon': coloured icon tile with the title and card count below (Milanote style) */
  appearance?: 'card' | 'icon'
  /** A board about a person (e.g. a team list): shows their badge instead of the icon */
  userId?: string
  /** Name for the badge of a person without an account (example people in templates) */
  person?: string
}

export interface BoardElement extends BaseElement {
  type: 'board'
  content: BoardContent
}

// 7. Draw Element (Freehand vector strokes)
export interface DrawPoint {
  x: number
  y: number
  /** Ink effect: thickness factor for this point (Settings → Preferences) */
  w?: number
}

export interface DrawStroke {
  points: DrawPoint[]
  strokeColor: string
  strokeWidth: number
}

export interface DrawContent {
  points: DrawPoint[]
  strokeColor: string
  strokeWidth: number
  strokes?: DrawStroke[]
}

export interface DrawElement extends BaseElement {
  type: 'draw'
  content: DrawContent
}

// 8. Line / Connector Element (SVG Relationship Connector Engine)
export type ConnectorAnchor = 'top' | 'right' | 'bottom' | 'left' | 'auto'

export interface ConnectorStyle {
  stroke: string
  strokeWidth: number
  dash: 'solid' | 'dashed' | 'dotted'
  path: 'straight' | 'curved'
  arrowStart?: boolean
  arrowEnd?: boolean
}

export interface LineContent {
  sourceId: string
  targetId: string
  sourceAnchor?: ConnectorAnchor
  targetAnchor?: ConnectorAnchor
  style: ConnectorStyle
  label?: string
  /** Label drawn as a solid tag in the line's colour with white text */
  labelFilled?: boolean
  /** Custom bend offset from the connector's default midpoint (in world px) */
  bendOffset?: { dx: number; dy: number } | null

  // Backward-compatibility aliases
  sourceElementId?: string
  targetElementId?: string
  arrowDirection?: 'none' | 'forward' | 'both'
  strokeColor?: string
}

export interface LineElement extends BaseElement {
  type: 'line'
  content: LineContent
}

// 9. Sketch: a small drawing pad
export interface SketchStroke {
  /** Flat list of x,y pairs in the sketch's view coordinates */
  points: number[]
  color: string
  width: number
}

export interface SketchContent {
  strokes: SketchStroke[]
  /** Coordinate space of the strokes; the pad scales them to the card size */
  viewWidth: number
  viewHeight: number
}

export interface SketchElement extends BaseElement {
  type: 'sketch'
  content: SketchContent
}

// 10. Colour swatch
export interface ColorContent {
  hex: string
  name: string
}

export interface ColorElement extends BaseElement {
  type: 'color'
  content: ColorContent
}

// 11. Document (rich text, edited in a larger editor)
export interface DocumentContent {
  title: string
  html: string
  /** 'icon': page icon with the title and word count below */
  appearance?: 'card' | 'icon'
  /** Page colour for the icon appearance */
  iconColor?: string
  /** Page orientation on the canvas */
  orientation?: 'portrait' | 'landscape'
}

export interface DocumentElement extends BaseElement {
  type: 'document'
  content: DocumentContent
}

// 12. Audio (uploaded file on this device, or a link)
export interface AudioContent {
  title: string
  /** Remote URL, or a blob: URL for a file stored on this device */
  url: string
  /** IndexedDB id of an uploaded file (this device only) */
  assetId?: string
  /** Cloud storage metadata */
  cloudAssetId?: string
  storagePath?: string
}

export interface AudioElement extends BaseElement {
  type: 'audio'
  content: AudioContent
}

// 13. Video (YouTube / Vimeo / direct link, or an uploaded file)
export interface VideoContent {
  title: string
  url: string
  fileName?: string
  size?: number
  assetId?: string
  cloudAssetId?: string
  storagePath?: string
  caption?: string
  showCaption?: boolean
  captionBold?: boolean
  captionItalic?: boolean
  captionStrike?: boolean
  captionUnderline?: boolean
  captionAlign?: 'left' | 'center' | 'right'
  captionTextColor?: string
  captionSize?: 'small' | 'medium' | 'large'
  captionLink?: string
  description?: string
}

export interface VideoElement extends BaseElement {
  type: 'video'
  content: VideoContent
}

// 14. Map
export interface MapContent {
  /** Place or address shown on the map */
  query: string
}

export interface MapElement extends BaseElement {
  type: 'map'
  content: MapContent
}

// 15. Heading
export interface HeadingContent {
  text: string
  size: 'large' | 'medium'
}

export interface HeadingElement extends BaseElement {
  type: 'heading'
  content: HeadingContent
}

// 16. Table
export interface TableContent {
  /** Row-major cell text; the first row is the header when headerRow is true */
  rows: string[][]
  headerRow: boolean
}

export interface TableElement extends BaseElement {
  type: 'table'
  content: TableContent
}

// 17. File (PDF, Word, Excel, PowerPoint, text, archives…)
/** Small read-only preview taken when the file is added */
export type FilePreview =
  | {
      kind: 'text'
      lines: string[]
      pages?: string[][]
      orientation?: 'portrait' | 'landscape'
      aspectRatio?: number
    }
  | {
      kind: 'table'
      rows: string[][]
      sheetName?: string
      orientation?: 'portrait' | 'landscape'
      aspectRatio?: number
    }

export interface FileContent {
  fileName: string
  mimeType: string
  /** Size in bytes */
  size: number
  /** IndexedDB id of the stored file (this device only) */
  assetId?: string
  /** Cloud storage metadata */
  cloudAssetId?: string
  storagePath?: string
  /** blob: URL for this tab, or a remote link to the file */
  url?: string
  preview?: FilePreview
  /** The web address a pasted or dropped file link came from */
  sourceUrl?: string
  /** Viewer page shown inside the card for a linked document (Google Docs, Office, PDF) */
  embedUrl?: string
}

export interface FileElement extends BaseElement {
  type: 'file'
  content: FileContent
}

// Discriminated Union
export type CanvasElement =
  | NoteElement
  | LinkElement
  | TodoElement
  | ColumnElement
  | ImageElement
  | BoardElement
  | DrawElement
  | LineElement
  | SketchElement
  | ColorElement
  | DocumentElement
  | AudioElement
  | VideoElement
  | MapElement
  | HeadingElement
  | TableElement
  | FileElement
