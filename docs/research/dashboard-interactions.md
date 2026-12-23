# Milanote Dashboard Interaction Specifications

## 1. Interaction Paradigm Overview

The Milanote dashboard is built around direct visual manipulation. The user does not interact through traditional tabular lists or page forms; instead, the primary interaction surface is an **infinite 2D coordinate plane with a 60px snapping grid**.

### Core Interaction Modalities
1. **Drag-to-Create:** Dragging card templates from the 72px left creation toolbar directly onto the canvas.
2. **Canvas Navigation:** Panning (via two-finger trackpad drag, spacebar + mouse drag, or middle-click drag) and Zooming.
3. **Card Direct Manipulation:** Selecting, dragging, resizing, and double-clicking board cards to enter nested boards.
4. **Header Overlay Controls:** Modal dialogs and flyout menus for Search, Notifications, Share, and User Settings.

---

## 2. Creation Toolbar (Sidebar) Interactions

Reference Screenshots:
* [sidebar.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/sidebar.png)
* [sidebar-tools.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/sidebar-tools.png)

### Drag-and-Drop Tool Workflow
* **Resting State:**
  * Tool items (Note, Link, To-do, Line, Board, Column, Add Image, Upload, Draw) appear as white square cards inside the 72px sidebar.
  * Border radius is `4px`, with a subtle 1px border.
* **Hover State:**
  * Cursor switches to `grab` (`cursor: grab`).
  * Tool card shifts up slightly (`translate-y-[-1px]`) with an elevated shadow and darkened border.
  * A tooltip flies out to the right of the sidebar: e.g. "Note (N)", "Board (B)" indicating keyboard shortcuts.
* **Drag Initiation (`dragstart`):**
  * As mouse mousedown + drag begins, a translucent `dragPreview` ghost appears following the cursor.
  * The original card in the toolbar remains in place (indicating template behavior, not removal).
* **Drop Target on Canvas (`dragover` & `drop`):**
  * When hovering over the canvas, a ghost highlight box snaps to the nearest `60px` grid interval (`Math.round(canvasX / 60) * 60`).
  * On release (`mouseup`), a new element record is created in the client state and animated onto the canvas with an entry fade/scale (`scale: [0.95, 1], opacity: [0, 1]`).
  * For text notes and board titles, text focus is automatically placed inside the element for immediate typing.

### Bottom Utility Drawers
1. **Trash Bin:**
   * Acts as a drop-zone: Dragging an existing canvas card over the Trash icon highlights the trash bin (turns red or active blue `#5882f8`). Releasing drops the element into trash.
   * Clicking the Trash button opens a slide-over modal/drawer displaying deleted items with recovery options.
2. **Unsorted Tray ("0 Unsorted"):**
   * Acts as a staging dock: Items can be dragged from the canvas into Unsorted to hide them from the board without deleting them.
   * Clicking "0 Unsorted" toggles a bottom slide-up tray displaying staged items for re-placement.

---

## 3. Board Card Interactions & State Transitions

Reference Screenshot:
* [board-card.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/board-card.png)

### Board Card ("Mood Board") States
```
+---------------------------------------+
|  [Mauve Bar] Mood Board          [...] |  <-- Hover reveals [...] options button
+---------------------------------------+
|                                       |
|               0 cards                 |
|                                       |
+---------------------------------------+
```

1. **Hover State:**
   * Border outline darkens or acquires an active subtle ring.
   * A three-dots context menu icon (`...`) appears in the top-right corner of the card header.
   * Cursor transitions to `pointer` or `grab`.
2. **Click & Selection:**
   * Single click selects the card.
   * A blue bounding box (`#5882f8`) appears around the card with transform resize handles at the corners.
3. **Double-Click (Drill-Down Navigation):**
   * Double clicking a Board card triggers a seamless board transition:
     * Current URL updates from `/1XtY4v1YWIbbWn/home` to `/1XtY4v1YWIbbWn/mood-board`.
     * Breadcrumb in the top header updates to `Home > Mood Board`.
     * The canvas smoothly clears current cards and loads the child elements of the selected board.
4. **Context Menu (`...` or Right-Click):**
   * Actions displayed:
     * **Change Color:** Color swatch palette to customize the header bar color (default mauve `#d3abb4`, blue, green, yellow, orange, charcoal).
     * **Rename:** Puts title into inline edit mode.
     * **Duplicate:** Creates an exact clone adjacent on the 60px grid.
     * **Copy Link:** Copies deep link `/1XtY4v1YWIbbWn/mood-board` to clipboard.
     * **Delete:** Moves card to Trash.

---

## 4. Header Bar Interactions

Reference Screenshots:
* [search.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/search.png)
* [profile-menu.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/profile-menu.png)

1. **Search Interaction (Magnifying Glass):**
   * Keyboard shortcut: `Cmd+K` / `Ctrl+K` or clicking the search icon (`x: 1489px`).
   * Opens a centered command palette modal:
     * Full-text search across all boards, notes, cards, and file attachments.
     * Instant results categorized by element type (`Boards`, `Notes`, `Images`).
     * Keyboard navigation (`Up`/`Down`/`Enter`) jumps directly to the element's board and pans canvas to center it.
2. **Notifications (Bell Icon):**
   * Clicking toggles a dropdown panel showing workspace activity, mentions, and collaborator edits.
3. **User Profile & Workspace Switcher (Avatar at `x: 1865px`):**
   * Clicking opens a dropdown menu:
     * User identity (display name, email).
     * Workspace Switcher: list of accessible workspaces with "Create new workspace" option.
     * Account Settings (`/account/settings`).
     * Plan & Billing (`/account/plan`).
     * Refer a Friend (`/checkout/refer`).
     * Keyboard Shortcuts list (`/shortcuts`).
     * Sign Out.

---

## 5. Event Listener Architecture & Frontend Implementation

### Technical Findings from REA Investigation
* **Event Delegation Pattern:** Inspecting event listeners on `button` and `a` elements via REA revealed that both bind to a single unified event listener at `https://static.milanote.com/vendor-007235de9fa0-modern.js` (line 1, column 585980).
* This indicates a modern React synthetic event delegation model: individual elements do not attach independent DOM listeners; instead, root-level listeners intercept bubbling events, resolving component handlers via React virtual fiber references.

### Implementation Architecture for Clone-Milanote
```tsx
'use client'

import React, { useState } from 'react'
import { useCanvasStore } from '@/lib/store/canvas-store'

export function SidebarToolItem({ type, label, icon: Icon, shortcut }: ToolItemProps) {
  const { setDraggingTool } = useCanvasStore()

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('application/milanote-tool', type)
    e.dataTransfer.effectAllowed = 'copy'
    setDraggingTool(type)
  }

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className="group relative flex flex-col items-center justify-center w-12 h-12 bg-white rounded border border-milanote-border hover:border-milanote-blue hover:shadow-sm cursor-grab active:cursor-grabbing transition-all"
    >
      <Icon className="w-5 h-5 text-milanote-dark group-hover:text-milanote-blue" />
      <span className="text-[10px] text-milanote-muted mt-0.5">{label}</span>
    </div>
  )
}
```
