# Milanote Dashboard Reverse Engineering — Executive Overview

## 1. Project Context & Objective
* **Target Application:** Milanote Web Application
* **Observed Target URL:** `https://app.milanote.com/1XtY4v1YWIbbWn/home`
* **Investigation Tool:** Reverse Engineer Anything (REA) MCP Server via Chrome DevTools Protocol (`rea-cdp-browser` v2)
* **Goal:** Investigate and document the observable user interface, visual layout, and interaction architecture of Milanote's dashboard to guide the clean-room implementation of our original visual workspace application (**Clone-Milanote**).

---

## 2. High-Level Dashboard Architecture

Milanote does not use a traditional table- or list-based dashboard. Instead, **the Dashboard IS an infinite canvas board** (titled "Home" with URL pattern `/:currentBoardId/home`).

In Milanote's design philosophy:
1. **The Canvas as the Root Container:** Workspace dashboards are top-level visual boards containing nested board cards, notes, columns, and assets positioned in 2D space.
2. **Fixed Frame UI Surrounding Canvas:**
   * **Top Navigation Bar:** Fixed height (52px), full viewport width, solid white (`#ffffff`) background with 1px bottom border (`#ededef`).
   * **Left Creation Toolbar (Sidebar):** Fixed width (72px), positioned from below the header down to the bottom of the viewport, styled in subtle off-white/canvas background (`#ebedee`).
   * **Central Infinite Canvas:** Dynamic 2D coordinate plane with a 60px snapping grid, tinted in soft warm gray (`#ebedee` / `#e9ebec`).
   * **Docked Utility Trays:** Trash and "Unsorted" drawers anchored at the bottom-left of the sidebar.

```
+-----------------------------------------------------------------------------------------+
| [M Logo]  Home                                 [Refer a friend] [Search] [Bell] [Avatar]|  (52px Header)
+---------+-------------------------------------------------------------------------------+
| [Note]  |                                                                               |
| [Link]  |                                                                               |
| [To-do] |                           +--------------------+                              |
| [Line]  |                           |     Mood Board     |                              |
| [Board] |                           | [Mauve Header Bar] |                              |  (Infinite Canvas
| [Column]|                           |      0 cards       |                              |   60px Grid)
| [Image] |                           +--------------------+                              |
| [Upload]|                                                                               |
| [Draw]  |                                                                               |
|         |                                                                               |
| [Trash] |                                                                               |
| [Unsort]|                                                                               |  (72px Sidebar)
+---------+-------------------------------------------------------------------------------+
```

---

## 3. Verified Observations vs Inferences vs Unknowns

### A. Verified Observations (Ground Truth from REA)
* **Viewport Resolution:** 1920 × 914 px inspected via REA viewport capture.
* **Header Height:** Exactly 52px, background `#ffffff` (94.9% of top strip), border `#ededef`.
* **Sidebar Width:** Exactly 72px, background `#ebedee`.
* **Canvas Background Color:** `#ebedee` (RGB 235, 237, 238) representing 77.52% of canvas pixels.
* **Canvas Grid Spacing:** Exactly 60px repeating grid rhythm, verified by pixel color variance and localStorage key `milanote.gridSize`.
* **Brand Primary Accent:** `#5882f8` (RGB 88, 130, 248), used for active selection and tool highlights.
* **Sidebar Tool Inventory (Top to Bottom):** Note, Link, To-do, Line, Board, Column, Add Image, Upload, Draw.
* **Docked Footer Utilities:** Trash Bin (reports item count `0`), Unsorted Tray (reports item count `0 Unsorted`).
* **Header Components (Left to Right):**
  * Brand Icon: Milanote 'M' symbol (`x: 24-51px`).
  * Breadcrumb/Workspace title: "Home" (`x: 63-113px`).
  * Referral Incentive Banner: "Refer a friend, get more space" pill link (`x: 1179-1453px`, href: `/checkout/refer`).
  * Action cluster (`x: 1470-1910px`): Search button (width 26px), Notifications button (width 26px), Vertical divider (1px), Share/Export controls, Help/Resource center, Profile Avatar (32×32px circle).
* **Board Card Geometry on Canvas:** "Mood Board" card placed at coordinates `x: 560-760px`, `y: 390-520px` (200px width × 130px height). Card header bar color is `#d3abb4` (dusty rose/mauve) with text "Mood Board" and secondary subtitle "0 cards".
* **Route Architecture:** REA bundle analysis recovered 79 client routes including `/:currentBoardId(/:slug)`, `/e/:elementId`, `/account/*`, `/members`, `/preferences`.
* **Storage Keys:** `milanote.gridSize`, `milanote.theme`, `milanote.lastNavigation.elementId`, `betterAuthSessionUser`.

### B. Inferred Behaviour (High Confidence from Frontend Architecture)
* **Routing Paradigm:** Navigating from the dashboard into a board updates the URL from `/:currentBoardId/home` to `/:currentBoardId/:boardSlug` without a full page reload, loading child elements in-place on the canvas.
* **Element Data Structure:** Canvas items are modeled as unified polymorphic entities (`elements`) with an `actionType` (`BOARD`, `NOTE`, `LINK`, `TODO`, `COLUMN`, `FILE`), spatial coordinates (`location`, `top`, `right`, `bottom`), and parent relationship (`currentBoardId`).
* **Drag-to-Create:** Dragging a tool from the 72px left sidebar onto the canvas instantiates a new element at the drop position, snapping its coordinates to the nearest 60px grid point.

### C. Unknown Behaviour (Requires Active Interaction / Testing)
* Multi-workspace switching UI (whether a dropdown exists on the breadcrumb or inside the profile menu).
* Granular zoom scale limits (min zoom, max zoom, and whether zoom percentage is exposed in the UI or controlled purely by gesture/wheel).
* Real-time multi-cursor collaboration data protocol (WebSocket message payload structures).

---

## 4. Screenshot Evidence Inventory

All screenshots are stored in `screenshots/dashboard/`:

| Screenshot File | Dimensions | Purpose & Content |
|---|---|---|
| [dashboard-full.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/dashboard-full.png) | 1920 × 914 | Full viewport capture of the authorized Milanote Home dashboard |
| [header.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/header.png) | 1920 × 52 | Full top navigation bar with breadcrumb, referral pill, and actions |
| [header-breadcrumb.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/header-breadcrumb.png) | 205 × 52 | Milanote logo and "Home" workspace breadcrumb |
| [header-actions.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/header-actions.png) | 445 × 52 | Search, Notifications, Share, Help, and Profile avatar buttons |
| [sidebar.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/sidebar.png) | 72 × 914 | Full left toolbar including creation tools and bottom drawers |
| [sidebar-tools.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/sidebar-tools.png) | 72 × 450 | Creation tools: Note, Link, To-do, Line, Board, Column, Image, Upload, Draw |
| [sidebar-bottom.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/sidebar-bottom.png) | 72 × 164 | Bottom docked Trash and Unsorted tray drawers |
| [board-card.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/board-card.png) | 200 × 130 | "Mood Board" canvas card with mauve header bar and 0 cards counter |
| [search.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/search.png) | 55 × 36 | Magnifying glass search trigger icon button |
| [profile-menu.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/profile-menu.png) | 55 × 36 | Profile avatar button trigger |
| [referral-pill.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/referral-pill.png) | 295 × 36 | "Refer a friend, get more space" incentive pill link |

---

## 5. Implementation Recommendations for Clone-Milanote

Our tech stack comprises:
* **Framework:** Next.js (App Router, React 19 / Server Components + Client Islands)
* **Language:** TypeScript (strict mode)
* **Styling:** Tailwind CSS (configured with Milanote design tokens: 60px grid, `#ebedee` canvas, `#5882f8` accent)
* **Canvas Engine:** `tldraw` (v2 custom canvas wrapper or headless coordinate system with 60px grid constraint)
* **Backend & Persistence:** Supabase (PostgreSQL, Row Level Security, Realtime broadcast channels, Auth, Storage)

### Architecture Blueprint
1. **Dynamic Routing:**
   `app/(workspace)/[boardId]/[[...slug]]/page.tsx`
   Directly mimics Milanote’s `/:currentBoardId(/:slug)` route pattern.
2. **Infinite Canvas Layout:**
   A fixed header (`h-[52px] w-full z-40 bg-white border-b border-gray-200`) and fixed sidebar (`w-[72px] top-[52px] bottom-0 left-0 z-30 bg-[#ebedee]`), leaving the remaining area for `<Canvas />`.
3. **Database Schema:**
   A unified `elements` table referencing `board_id`, with `type` enum (`board`, `note`, `link`, `todo`, `column`, `image`), `x`, `y`, `width`, `height`, and a jsonb `data` column.
