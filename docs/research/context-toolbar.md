# Milanote Selection & Contextual Floating Toolbar Specifications

## 1. Selection & Floating Toolbar Paradigm

In Milanote, formatting tools are not housed in a static top ribbon; instead, a **Floating Contextual Toolbar** dynamically attaches to whichever element is currently selected, floating directly above its top edge.

```
       +-------------------------------------------------------+
       | [Color Swatches] | [T v] [B] [I] [List] | [Link] [...] |  <-- Floating Toolbar
       +-------------------------------------------------------+
                                  v (Pointer triangle)
       +-------------------------------------------------------+
       |                                                       |
       |                   Selected Card                       |  <-- 2px Blue Ring
       |                                                       |      (#5882f8)
       +-------------------------------------------------------+
```

---

## 2. Floating Toolbar Positioning & Dimensions

* **Vertical Offset:** Docked `10px` above the selected element's top boundary (`top: selectedElem.y - 44px`).
* **Horizontal Alignment:** Centered above the element or left-aligned if width is small.
* **Bar Height:** `36px` to `40px`.
* **Background & Shadow:**
  * Background: Solid white (`#ffffff`).
  * Border: `1px` border in `#dfe1e2`.
  * Shadow: Elevated drop shadow (`0 4px 14px rgba(27, 37, 54, 0.1)`).
  * Rounded Corners: `8px` (`rounded-lg`).

---

## 3. Tool Controls Inventory

### A. Color Palette Swatches
* Circular color swatch pills (`20px` diameter, margin `2px`).
* 8 Curated Milanote Theme Colors:
  1. Cream / Pale Yellow (`#fffde6`)
  2. Mauve / Dusty Rose (`#fbe8ec`)
  3. Sky Blue (`#e8f2fe`)
  4. Mint Green (`#eaf7ed`)
  5. Peach (`#feede5`)
  6. Slate Gray (`#f0f1f3`)
  7. White (`#ffffff`)
  8. Charcoal (`#1b2536`)
* Clicking a swatch updates the note background or board header color instantly.

### B. Typography & Text Styling Controls
* **Text Size Dropdown:** Title, Subtitle, Normal Body Text, Caption.
* **Inline Styles:** Bold (`B`), Italic (`I`), Underline, Strikethrough.
* **Lists:** Bulleted list (`Unordered`), Checklist (`Todo`), Numbered list.
* **Alignment:** Left, Center, Right.

### C. Options Context Menu (`...`)
* **Duplicate (`Cmd+D`):** Clones the element and offsets it by `+60px, +60px` on the grid.
* **Copy Deep Link:** Copies element link e.g. `/1XtY4v1YWIbbWn/home#element-id` to clipboard.
* **Convert Element:** Allows converting a Note into a Board, Column, or Task list.
* **Move to Trash (`Backspace` / `Delete`):** Moves the element to the bottom Trash dock.

---

## 4. Multi-Selection & Marquee Tool

### Marquee Selection Box
* Clicking and dragging across empty canvas spawns an SVG/HTML marquee rectangle:
  * Fill: `rgba(88, 130, 248, 0.08)`
  * Border: `1px dashed #5882f8`
* Elements whose bounding box intersects the marquee become added to `selectedElementIds`.

### Multi-Selection Bounding Frame
* When multiple cards are selected:
  * A single unified dashed blue bounding box surrounds all selected items.
  * Dragging any one element moves all selected elements in unison by the same delta `(dx, dy)`.
  * The floating toolbar displays batch actions: **Group into Column**, **Align Left/Center/Right**, **Batch Delete**.
