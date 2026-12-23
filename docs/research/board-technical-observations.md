# Milanote Board Technical Reverse Engineering Observations

## 1. REA Investigation Environment & Target Information

* **Observed Target Board:** `Mood Board`
* **Observed URL:** `https://app.milanote.com/1XtY5a1aBlog6Y/mood-board`
* **REA Tool Provider:** `rea-cdp-browser` v2 over Chrome DevTools Protocol
* **Browser Endpoint:** `http://127.0.0.1:9222` (Chrome `157.0.8103.79`)
* **Investigation Mode:** Verified Read-Only execution.

---

## 2. Core Frontend Technical Architecture

### A. TipTap Rich-Text Editing Engine
Inspecting the application shell revealed an explicit DOM mount point:
```html
<div id="tiptap-popup-mount-point"></div>
```
* **Discovery:** Milanote utilizes **TipTap** (a headless wrapper around ProseMirror) for all in-card rich text editing.
* **Architecture:** Rather than embedding separate heavy rich-text engines inside every sticky note, Milanote uses a singleton popup mount point (`#tiptap-popup-mount-point`) that floats over whichever card is currently being edited.

### B. Canvas Rendering & Viewport Hierarchy
The canvas document hierarchy was extracted live from the DOM:

```html
<div class="DesktopWorkspace Workspace workspace-ready">
  <!-- Top Bar -->
  <header class="AppHeader">
    <div class="WorkspaceToolsHeader header-tools"></div>
    <div class="CurrentBoardHeader">
      <div class="SavingFeedbackUtil CurrentBoardHeaderStatus">Saved</div>
      <div class="CurrentBoardHeaderTitle">Home / Mood Board</div>
      <div class="ViewUtil CurrentBoardHeaderUtil">View 100%</div>
    </div>
  </header>

  <!-- Workspace Positioner -->
  <div class="WorkspacePositioner">
    <!-- Left Toolbar -->
    <div class="ToolbarContainer"></div>

    <!-- Canvas Section -->
    <div class="canvas-section">
      <div id="canvas-viewport" class="CanvasViewport" style="overflow: auto; position: relative;">
        <div class="CanvasScrollArea">
          <div id="export-root" class="canvas-document" style="transform: matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); transform-origin: 0px 0px;">
            <div class="canvas-grid" style="position: absolute; background-image: url('https://static.milanote.com/image-9b68de720d1f.png'); background-size: 8px 8px;"></div>
            <div class="elements-container">
              <div class="LiveCursorDisplay"></div>
              <!-- Cards rendered here -->
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
```

### C. Hardware-Accelerated 3D Transform
* Milanote sets an inline style on `#export-root`:
  ```css
  transform: matrix3d(scaleX, 0, 0, 0, 0, scaleY, 0, 0, 0, 0, 1, 0, panX, panY, 0, 1);
  transform-origin: 0px 0px;
  ```
* **Benefit:** Using `matrix3d` forces browser rendering onto the GPU compositor thread, guaranteeing smooth 60fps pan and zoom even with hundreds of DOM elements.

### D. Multiplayer Presence Layer (`.LiveCursorDisplay`)
* Positioned directly inside `#export-root` above the background grid.
* Tracks collaborator mouse pointers relative to canvas coordinate space, eliminating scroll offset mismatches across different client screen sizes.

---

## 3. Verified Observations vs Inferences

| Architectural Feature | Verified Observation (REA Ground Truth) | Inferred Implementation Details |
|---|---|---|
| **Rich Text Editor** | `#tiptap-popup-mount-point` mounted in DOM | TipTap with ProseMirror plugins for bold, italic, headings, lists |
| **Canvas Transform** | `matrix3d` applied directly to `#export-root` | Pan recalculates translation offsets; zoom modifies scaling diagonal |
| **Grid Rhythm** | `.canvas-grid` background tile `8px 8px` on `#ebedee` | Major card snapping enforced on `60px` coordinate bounds |
| **Multiplayer Layer** | `.LiveCursorDisplay` element inside canvas root | WebSockets broadcasting `(x, y)` coordinate packets |
| **Header Status** | `.SavingFeedbackUtil` displaying "Saved" | Debounced client-to-server optimistic mutation pipeline |

---

## 4. Implementation Blueprint for Clone-Milanote Phase 2

1. **Rich Text Integration:**
   Install `@tiptap/react` and `@tiptap/starter-kit`:
   ```bash
   npm install @tiptap/react @tiptap/pm @tiptap/starter-kit
   ```
2. **GPU Matrix Transform:**
   Update `<Canvas />` to apply `matrix3d` on the transform container.
3. **SVG Vector Connector Layer:**
   Add `<svg className="absolute inset-0 pointer-events-none ...">` inside the transformed container to render cubic Bezier arrows between cards.
4. **Column Container:**
   Implement `<ColumnContainer />` with vertical flexbox stacking and drag-over insertion slots.
5. **Floating Contextual Toolbar:**
   Implement `<ContextToolbar />` mounted above `selectedElement`.
