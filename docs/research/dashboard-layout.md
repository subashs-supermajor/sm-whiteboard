# Milanote Dashboard Layout & Visual Design Specifications

## 1. Overall Layout Grid & Dimensions

The Milanote dashboard layout is constructed with a viewport-filling root application frame divided into three primary zones:

```
+-----------------------------------------------------------------------------------------------+
|  Header (Fixed Top Bar): Height = 52px, Width = 100vw, Z-Index = 40                           |
+-------------------+---------------------------------------------------------------------------+
|                   |                                                                           |
|  Sidebar/Toolbar  |  Infinite Canvas (Main Workspace Area)                                    |
|  Width: 72px      |  Width: calc(100vw - 72px)                                                |
|  Top: 52px        |  Height: calc(100vh - 52px)                                               |
|  Bottom: 0px      |  Background: #ebedee (RGB 235, 237, 238)                                  |
|  Z-Index: 30      |  Grid Step: 60px x 60px                                                   |
|  Background:      |                                                                           |
|  #ebedee          |                                                                           |
|                   |                                                                           |
+-------------------+---------------------------------------------------------------------------+
```

### Measured Viewport & Layout Metrics
* **Total Viewport:** 1920 × 914 px (CDP inspected window)
* **Header Bar Height:** `52px` (y: `0px` to `52px`)
* **Header Left Padding:** `24px` to the first icon edge
* **Header Right Padding:** `24px` from viewport right edge
* **Sidebar Width:** `72px` (x: `0px` to `72px`)
* **Sidebar Top Offset:** `52px` (positioned directly beneath header)
* **Canvas Area:** 1848 × 862 px (fills all remaining viewport real estate)
* **Canvas Grid Spacing:** Exactly `60px` in both horizontal and vertical axes

---

## 2. Header Architecture & Component Measurements

Reference Screenshots:
* [header.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/header.png)
* [header-breadcrumb.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/header-breadcrumb.png)
* [header-actions.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/header-actions.png)

```
[M Logo] [Home v] -------- [Refer a friend pill] -------- [Search] [Bell] | [Share] [?] [Avatar]
  24px     63px                 1179px                      1489px 1539px    1745px     1865px
```

### Element Breakdown (Left to Right)
1. **Brand Mark (Milanote Logo):**
   * Bounding Box: `x: 24px - 51px` (width: 27px, height: ~24px)
   * Centered vertically at `y = 26px`
2. **Breadcrumb / Workspace Title ("Home"):**
   * Position: `x: 63px - 113px`
   * Typography: Semibold sans-serif (Inter / System Font stack), font size ~14px
   * Color: `#1b2536` (high-contrast charcoal)
   * Includes chevron/caret indicator to signify dropdown/parent hierarchy
3. **Growth Banner ("Refer a friend, get more space"):**
   * Position: `x: 1179px - 1453px` (width: 274px, height: 32px)
   * Style: Rounded pill button (`rounded-full`), light gray/lavender border (`#d1d3d6`)
   * Text color: `#5882f8` (accent blue) / `#1b2536`
   * Target URL: `/checkout/refer`
4. **Search Trigger Button:**
   * Position: `x: 1489px - 1515px` (width: 26px, height: 26px)
   * Icon: Magnifying glass SVG (`#1b2536`)
5. **Notifications (Bell) Trigger Button:**
   * Position: `x: 1539px - 1565px` (width: 26px, height: 26px)
   * Icon: Bell outline SVG
6. **Section Divider:**
   * Position: `x: 1589px - 1590px` (width: 1px, height: 20px, `#ededef`)
7. **Share & Options Buttons:**
   * Position: `x: 1615px - 1836px`
   * Sub-actions: Export/Export PDF, Share Board modal trigger
8. **User Profile Avatar:**
   * Position: `x: 1865px - 1897px` (width: 32px, height: 32px)
   * Shape: Circle (`rounded-full`), border `#d1d3d6`

---

## 3. Sidebar (Left Toolbar) Layout & Measurements

Reference Screenshots:
* [sidebar.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/sidebar.png)
* [sidebar-tools.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/sidebar-tools.png)
* [sidebar-bottom.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/sidebar-bottom.png)

### Layout Geometry
* **Total Dimensions:** `72px` width × `calc(100vh - 52px)` height
* **Background:** `#ebedee`
* **Border:** 1px right border (`#dfe1e2`) separating toolbar from canvas

### Vertical Item Sequence (Top Tool Palette)
Each tool item is a square or rectangular draggable card (`~48px × 48px` card container centered in the 72px column, margin horizontal = 12px):
1. **Note:** Rich text note card icon
2. **Link:** Web bookmark/link card icon
3. **To-do:** Checklist/task card icon
4. **Line:** Connecting arrow / line relationship tool
5. **Board:** Nested board folder card icon
6. **Column:** Vertical organizer column container
7. **Add Image:** Image asset placement tool
8. **Upload:** Local file upload trigger (`action: FILE`)
9. **Draw:** Freehand vector sketch tool

### Docked Bottom Utilities
Anchored to the viewport bottom:
1. **Trash Bin:**
   * Accessible Name: `Trash` / Count: `0`
   * Icon: `#ToolbarTrashEmptyIcon__a` (SVG sprite symbol)
   * Drop-zone target to delete elements dragged from canvas
2. **Unsorted Tray:**
   * Accessible Name: `0 Unsorted`
   * Counter badge: `0`
   * Slide-out drawer or temporary staging holding area for unplaced elements

---

## 4. Canvas & Board Card Visual Layout

Reference Screenshot:
* [board-card.png](file:///c:/Users/HP/Desktop/Super%20Major/Super%20Major%20company%20work/Work%20Files/Internal%20Tools%20Product/Clone-Milanote/screenshots/dashboard/board-card.png)

### The 60px Grid System
* The canvas renders a subtle dot matrix or coordinate intersection grid repeating exactly every `60px`.
* Background canvas tint: `#ebedee` (primary) and `#e9ebec` (secondary).
* Grid intersections are spaced at `x % 60 == 0` and `y % 60 == 0`.

### Board Card ("Mood Board") Anatomy
* **Bounding Dimensions:** `200px` width × `130px` height
* **Card Corner Radius:** `6px` to `8px` (`rounded-md`)
* **Shadow:** Subtle ambient shadow (`0 2px 6px rgba(0,0,0,0.06)`)
* **Header Color Strip:**
  * Height: `~36px`
  * Background Color: `#d3abb4` (RGB 211, 171, 180 — dusty rose / pastel mauve)
  * Header Text: "Mood Board" in `#ffffff` or darkened mauve `#9a757c`
* **Card Body:**
  * Background: `#ffffff`
  * Subtitle / Counter: "0 cards" (font size ~12px, color `#a3a7ae`)
  * Thumbnail Area: Blank / empty state preview when card count is 0

---

## 5. Color Palette & Design Tokens

| Token Name | Hex Value | RGB | UI Usage |
|---|---|---|---|
| `canvas-bg` | `#ebedee` | `235, 237, 238` | Main infinite canvas background, sidebar background |
| `surface-white` | `#ffffff` | `255, 255, 255` | Header bar background, card body, tool card surface |
| `accent-primary` | `#5882f8` | `88, 130, 248` | Active tool indicator, selection outlines, primary links |
| `board-header-mauve` | `#d3abb4` | `211, 171, 180` | Board thumbnail accent color (customizable per board) |
| `border-divider` | `#ededef` | `237, 237, 239` | Header bottom border |
| `border-sidebar` | `#dfe1e2` | `223, 225, 226` | Sidebar right border, card outlines |
| `border-muted` | `#d1d3d6` | `209, 211, 214` | Avatar border, referral pill border |
| `text-primary` | `#1b2536` | `27, 37, 54` | Primary titles, breadcrumbs, header button icons |
| `text-muted` | `#a3a7ae` | `163, 167, 174` | Secondary text, card count ("0 cards"), timestamps |
| `grid-dot` | `#d1d3d6` | `209, 211, 214` | 60px canvas grid points |

---

## 6. Implementation Specifications for Tailwind CSS & Next.js

### `tailwind.config.ts` Extension
```typescript
module.exports = {
  theme: {
    extend: {
      colors: {
        milanote: {
          canvas: '#ebedee',
          canvasAlt: '#e9ebec',
          blue: '#5882f8',
          mauve: '#d3abb4',
          dark: '#1b2536',
          muted: '#a3a7ae',
          border: '#dfe1e2',
          headerBorder: '#ededef',
        }
      },
      spacing: {
        'header': '52px',
        'sidebar': '72px',
        'grid-step': '60px',
      }
    }
  }
}
```

### Layout Component Hierarchy
```tsx
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-milanote-canvas">
      {/* 52px Fixed Header */}
      <DashboardHeader className="h-[52px] w-full shrink-0 bg-white border-b border-milanote-headerBorder z-40" />

      {/* Main Workspace Body */}
      <div className="flex flex-1 relative overflow-hidden">
        {/* 72px Creation Toolbar */}
        <DashboardSidebar className="w-[72px] h-full shrink-0 bg-milanote-canvas border-r border-milanote-border z-30" />

        {/* Central 2D Canvas */}
        <main className="flex-1 relative h-full w-full overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}
```
