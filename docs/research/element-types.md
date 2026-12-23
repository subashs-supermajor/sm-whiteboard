# Milanote Element Types & Card System Specifications

## 1. Element Architecture & Classification

In Milanote's client bundle, elements are registered under standardized tool identifiers:

```
Creation Toolbar (72px)
  ├── element-tool-card       --> Sticky Notes (Rich Text)
  ├── element-tool-link       --> Link Cards (Bookmarks / Previews)
  ├── element-tool-task-list  --> To-do Lists (Checklists)
  ├── element-tool-line       --> Relationship Connector Lines
  ├── element-tool-board      --> Nested Boards (Sub-boards)
  ├── META_MORE / Columns     --> Organizer Columns
  ├── ToolbarTool Image       --> Image Cards
  ├── ToolbarTool Upload      --> File Upload Cards
  └── DrawingTool             --> Freehand Vector Drawings
```

---

## 2. Sticky Notes (`element-tool-card`)

### Anatomy & Metrics
* **Default Dimensions:** Width: `240px` (or `200px` minimum), initial Height: `~120px` to `160px`.
* **Auto-Height Resizing:** Height grows dynamically as lines of text are typed; no internal vertical scrollbar is displayed on notes unless manually constrained.
* **Border Radius:** `6px` (`rounded-md`).
* **Shadow:** Subtle resting elevation `0 1px 3px rgba(0,0,0,0.06)`.

### Rich-Text Editing Engine
* **Technology:** Built on **TipTap** (ProseMirror framework), verified by the DOM root `#tiptap-popup-mount-point`.
* **Supported Formatting:**
  * Bold (`Cmd+B`), Italic (`Cmd+I`), Strikethrough
  * Headings: H1, H2, Regular Paragraph
  * Lists: Unordered bulleted lists (`- `), Ordered numbered lists (`1. `)
  * Quotes & Code Blocks
* **Color Palette (8 Verified Pastels):**
  * Pale Cream/Yellow (`#fffde6`)
  * Soft Mauve/Pink (`#fbe8ec`)
  * Sky Blue (`#e8f2fe`)
  * Mint Green (`#eaf7ed`)
  * Warm Peach (`#feede5`)
  * Slate Gray (`#f0f1f3`)
  * Crisp White (`#ffffff`)
  * Dark Charcoal (inverted dark note)

---

## 3. Columns (`element-tool-column`)

### Anatomy & Metrics
* **Default Width:** `260px` (fixed width, expandable vertically).
* **Header Area:**
  * Header Height: `~36px`
  * Column Title: Editable text (e.g. *"Inspiration"*, *"To Research"*)
  * Card Counter: Badge showing number of stacked child cards
  * Options Menu: Three-dot context trigger (`...`)
* **Stacking Area:**
  * Uses CSS Flexbox column layout with gap `12px` (`gap-3`)
  * Padding: `8px` horizontal, `8px` vertical
  * Background: Subtle translucent container or light border (`border-dashed border-gray-300`)
* **Nesting Capability:** Can contain Sticky Notes, Links, To-dos, Images, and File cards.

---

## 4. Link Cards (`element-tool-link`)

### Layout Modes
1. **Rich Preview Mode (Default):**
   * Dimensions: `240px` width × `~220px` height.
   * Top Section: OpenGraph cover image (`100%` width, aspect ratio `16:9`, `object-fit: cover`).
   * Middle Section: Article / page title (2-line clamp, semibold, font-size ~13px) + description excerpt.
   * Bottom Footer: Favicon (`16×16px`) + canonical domain name (e.g. `dribbble.com`).
2. **Compact Mode:**
   * Dimensions: `240px` width × `~52px` height.
   * Horizontal layout: Favicon on left, domain + title on right, external link icon on hover.
* **Click Behaviour:** Single-click selects card; clicking the URL link opens destination in a new tab; double-clicking text edits URL or title.

---

## 5. To-do Cards (`element-tool-task-list`)

### Anatomy & Metrics
* **Default Dimensions:** Width: `240px`, Height: dynamic (`~140px` for 3-4 tasks).
* **Card Header:** Editable list title (e.g. *"Action Items"*) + completed ratio counter (e.g. *"2/5 done"*).
* **Checkbox Item:**
  * Size: `16×16px` rounded square.
  * Unchecked: `1.5px` border in `#bbbec3`, white background.
  * Checked: Solid blue fill (`#5882f8`) with white checkmark SVG.
* **Text Behaviour:**
  * Checked tasks display strikethrough styling and muted gray text (`#a3a7ae`).
  * Pressing `Enter` at end of a task item instantly spawns a new item directly beneath.
  * Dragging handle on hover allows vertical reordering of task items within the card.

---

## 6. Image & Asset Cards

### Anatomy & Metrics
* **Width:** Standard grid width (`240px` or `300px`, resizable in 60px increments).
* **Height:** Automatically adapts to the source image aspect ratio to avoid distortion.
* **Caption Field:** Optional text area underneath the image for credits, annotations, or descriptions.
* **Upload Trigger (`ToolbarTool Upload`):** Clicking Upload triggers standard OS file picker; dragging any `.png`, `.jpg`, `.webp`, or `.gif` from OS file manager directly onto the canvas automatically instantiates an Image card at the drop location.

---

## 7. Nested Board Cards (`element-tool-board`)

### Anatomy & Metrics
* **Observed Dimensions:** `200px` width × `130px` height.
* **Header Color Strip:** `36px` height, default mauve (`#d3abb4`).
* **Drill-down Navigation:** Double-clicking triggers instant in-app router push to `/:boardId/:slug`.

---

## 8. Summary Comparison Table

| Element Type | Tool Class | Default Width | Default Height | Content Resizing | Key Interaction |
|---|---|---|---|---|---|
| **Sticky Note** | `element-tool-card` | `240px` | Auto (`~140px`) | Auto-expands height | TipTap inline rich text |
| **Column** | `element-tool-column` | `260px` | Auto (stacks items) | Grows with children | Vertical drag reorder |
| **Link Card** | `element-tool-link` | `240px` | `~220px` (Rich) | Fixed aspect cover | OpenGraph preview |
| **To-do List** | `element-tool-task-list` | `240px` | Auto (`~140px`) | Grows with tasks | Checkbox toggle, `Enter` to add |
| **Image** | `ToolbarTool Image` | `240px` | Aspect Ratio | Scales with width | OS drag-and-drop drop-zone |
| **Board Card** | `element-tool-board` | `200px` | `130px` | Fixed thumbnail | Double-click navigation |
