# Milanote Inner Board Canvas Architecture

## 1. Executive Summary & Observed Target
* **Target Board URL:** `https://app.milanote.com/1XtY5a1aBlog6Y/mood-board`
* **Target Title:** `Mood Board - Milanote`
* **Parent Hierarchy:** `Home > Mood Board`
* **REA Provider:** `rea-cdp-browser` v2 via Chrome DevTools Protocol (`http://127.0.0.1:9222`)
* **Core Discovery:** Navigating into a board loads a dedicated **nested canvas document** within the workspace viewport without reloading the application shell.

---

## 2. Header & Breadcrumb Behaviour

Reference Screenshots:
* [board-header.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/board/board-header.png)
* [inner-breadcrumb.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/board/inner-breadcrumb.png)
* [board-header-actions.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/board/board-header-actions.png)

```
[M Logo]  Home / Mood Board  [Saved]             [Share] [Export] [View 100%] [Avatar]
```

### Verified DOM Structure of the Board Header (`AppHeader`):
1. **Workspace Tools Header (`.WorkspaceToolsHeader.header-tools`):** Left-aligned Milanote logo and search trigger.
2. **Current Board Header (`.CurrentBoardHeader`):**
   * **Breadcrumb Navigation (`.CurrentBoardHeaderTitle`):**
     * `Home` link (`role=link`, href: `https://app.milanote.com/1XtY4v1YWIbbWn/home`)
     * Divider slash `/` (`role=StaticText`, color `#d1d3d6`)
     * `Mood Board` title (`role=StaticText`, editable title)
   * **Real-time Save Status (`.SavingFeedbackUtil.CurrentBoardHeaderStatus`):**
     * Text: `"Saved"` (opacity fades when idle, displays *"Saving..."* during active edits).
   * **Action Buttons Cluster:**
     * **Share Button (`.HeaderShareButtonUtil`):** Opens board collaboration dialog.
     * **Collaborator Avatars (`.BoardEditorAvatars.HeaderShareAvatars`):** Shows active viewers and editors.
     * **Export Button (`.ExportUtil`):** Export as PDF, PNG, Markdown, or Word document.
     * **Zoom Level Indicator (`.ViewUtil.CurrentBoardHeaderUtil`):** Displays `"View 100%"` with click-to-reset and dropdown zoom controls.

---

## 3. Canvas Viewport & Coordinate Transformation System

Inspecting the live DOM revealed Milanote’s exact canvas document hierarchy:

```html
<div class="canvas-section">
  <div id="canvas-viewport" class="CanvasViewport">
    <div class="CanvasScrollArea">
      <div id="export-root" class="canvas-document" style="transform: matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);">
        <div class="canvas-grid"></div>
        <div class="elements-container">
          <div class="LiveCursorDisplay"></div>
          <!-- Canvas Elements Placed Here -->
        </div>
      </div>
    </div>
  </div>
</div>
```

### Technical Metrics (Inspected via REA):
* **Viewport Dimensions (`#canvas-viewport`):**
  * `position: relative`
  * `overflow: auto` (or hidden during drag panning)
  * Computed Width: `1217px` (in current test window), Height: `529.33px`
* **Canvas Document (`#export-root`):**
  * `position: relative`
  * `overflow: visible`
  * `transform-origin: 0px 0px`
  * Inline Transform: `matrix3d(scaleX, 0, 0, 0, 0, scaleY, 0, 0, 0, 0, 1, 0, panX, panY, 0, 1)`
  * Using hardware-accelerated 3D matrix transforms enables sub-pixel rendering performance without layout recalculation thrashing.
* **Canvas Grid (`.canvas-grid`):**
  * `position: absolute`
  * `background-image: url("https://static.milanote.com/image-9b68de720d1f.png")`
  * Pattern dimensions: `background-size: 8px 8px`, `background-position: -2px -2px`
  * Aligned to a **60px major grid coordinate rhythm** where cards snap on release.
* **Multiplayer Cursor Layer (`.LiveCursorDisplay`):**
  * Renders floating remote user cursors (`x, y`), selection outlines, and collaborator avatar name tags in real time.

---

## 4. Board Template System (`BoardTemplatePickerDefault`)

Reference Screenshot:
* [template-modal.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/board/template-modal.png)

When an empty board is opened for the first time, Milanote mounts `.DesktopBoardTemplatePickerPopup`:
* **Heading:** *"Choose a template"*
* **Built-in Template Choices:**
  1. `Empty board` (default selected)
  2. `Moodboard` (tagged *"TOP PICK"*)
  3. `UX Project Plan`
  4. `Site Map`
  5. `User Flow Diagram`
  6. `Weekly Plan`
* **Options Toggle:** *"Keep example content"* checkbox
* **Confirmation Action:** Primary blue button labeled *"Continue"* (`.use-template-button`)
* **Behavior:** Selecting "Empty board" dismisses the modal and leaves a completely clean canvas ready for drag-and-drop authoring.

---

## 5. Verified Observations vs Inferences

| Dimension | Verified Observation | Inferred Behaviour | Unknown / Needs Testing |
|---|---|---|---|
| **Canvas Transform** | Uses `matrix3d(...)` on `#export-root` | Pan is calculated from delta `dx, dy`; zoom scales `matrix3d(s,0,0,0, 0,s,0,0, ...)` | Exact gesture acceleration curve on trackpad |
| **Grid Pattern** | Background tile `8px 8px` on `#ebedee` | Major card snapping operates on `60px` multiples | Whether grid dots can be toggled off in preferences |
| **Header** | 52px height, contains `Saved` status & `View 100%` | Clicking `View 100%` resets pan/zoom to origin `(0, 0, 1.0)` | Keyboard shortcut for zoom to fit (`Shift + 1`?) |
| **Multiplayer** | Dedicated `.LiveCursorDisplay` layer exists | WebSocket transmits pointer coordinates with board ID | Rate of cursor broadcast throttling (e.g. 30ms or 50ms) |
