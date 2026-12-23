# Milanote Dashboard Technical Reverse Engineering Observations

## 1. REA Investigation Environment & Connection

The observable structure and runtime of the Milanote dashboard were inspected using the REA MCP server connected via Chrome DevTools Protocol (CDP):

* **REA Server Package:** `rea-agents` v6.9.0 (Server: `rea` v6.9.0, SDK: 2.3.1)
* **CDP Target ID:** `2F55E56EE3F9D44731D7AF817C69EE25`
* **Target URL:** `https://app.milanote.com/1XtY4v1YWIbbWn/home`
* **Browser Host:** Google Chrome `157.0.8103.79` (CDP Protocol version `1.3`)
* **Operating System:** Windows 10/11 (Session 6)
* **Viewport Resolution:** `1920 × 914` px

---

## 2. DOM & Accessibility Hierarchy Findings

### DOM Node Metrics
* **Total DOM Nodes Captured:** 700 nodes
* **Document Structure:**
  * Root HTML element with standard modern WebApp shell.
  * Inline stylesheet `<STYLE id="...">` containing `114,101` characters of compiled core CSS.
  * Static script and asset loads from `https://static.milanote.com/`.

### Accessibility Tree Metrics
* **Total Accessibility Nodes:** 309 nodes
* **Named Accessible Interactive Nodes:** 43 nodes
* **Key Accessible Elements Extracted:**
  1. `role=RootWebArea name='Milanote'`
  2. `role=link name='Refer a friend, get more space'` (id: 35)
  3. `role=StaticText name='Home'` (id: 34 — workspace breadcrumb)
  4. `role=button name='0'` (id: 40)
  5. `role=button name='Trash'` (id: 78) / `role=StaticText name='0'`
  6. `role=button name='0 Unsorted'` (id: 88)
  7. Creation Tools:
     * `role=StaticText name='Note'`
     * `role=StaticText name='Link'`
     * `role=StaticText name='To-do'`
     * `role=StaticText name='Line'`
     * `role=StaticText name='Board'`
     * `role=StaticText name='Column'`
     * `role=button name='Add image'`
     * `role=button name='Upload'`
     * `role=StaticText name='Draw'`
  8. Canvas Elements:
     * `role=StaticText name='Mood Board'` (id: 86 — board card header)
     * `role=StaticText name='0 cards'` (id: 426 — board item counter)

---

## 3. Web Bundle Analysis & Client-Side Route Map

Executing REA's `analyze_web_bundle` recovered **79 distinct client-side route paths** compiled inside the client bundle, revealing Milanote's underlying URL structure and features:

### Primary Canvas & Board Routes
| Route Pattern | Classification | Inferred Feature |
|---|---|---|
| `/` | `page` | Workspace root redirect |
| `/:currentBoardId` | `page` | Board container view |
| `/:currentBoardId(/:slug)` | `page` | Board view with human-readable slug (e.g. `/1XtY4v1YWIbbWn/home`) |
| `/e/:elementId` | `page` | Direct deep link to specific canvas element |
| `/elements/:elementId` | `page` | Canonical element view |

### Account & Workspace Management Routes
| Route Pattern | Inferred Feature |
|---|---|
| `/account` | Account settings portal |
| `/account/settings` | Profile, password, and personal preferences |
| `/account/plan` | Billing, subscription tier, and quota overview |
| `/account/plan/immediate-downgrade` | Plan downgrade flow |
| `/account/notifications` | Notification frequency and digest preferences |
| `/members` | Workspace member roster and collaborator invitations |
| `/preferences` | User UI preferences (themes, grid behavior) |
| `/shortcuts` | Keyboard shortcuts reference dialog |
| `/checkout/refer` | Referral incentive program ("Refer a friend, get more space") |

---

## 4. LocalStorage & State Persistence Keys

REA inspection of the origin's storage keys (`https://app.milanote.com`) revealed key client-side configuration states:

| Storage Key | Observed Value / Significance |
|---|---|
| `milanote.gridSize` | Controls coordinate snapping interval (observed: 60px) |
| `milanote.theme` | Current theme identifier (light mode default) |
| `milanote.lastNavigation.elementId` | Persists recently accessed board/element for navigation recovery |
| `milanote.returnState` | Preserves UI view state across reloads |
| `betterAuthSessionUser` | Authentication session user caching |
| `NRBA_SESSION::b83cb93f` | New Relic Browser Agent performance session |
| `milanote.amplitude_limit.*` | Telemetry throttling flags |

---

## 5. Asset & SVG Sprite Delivery Model

REA inspection of DOM URLs and link tags identified an SVG Sprite system for rendering iconography:
* Sprite symbol targets:
  * `#ElementColumnIcon__b` — used for column creation cards.
  * `#ToolbarTrashEmptyIcon__a` — used for empty trash state.
* Vendor bundles are loaded from high-performance CDN:
  * `https://static.milanote.com/vendor-007235de9fa0-modern.js`
  * `https://static.milanote.com/default~mobile-s...`

---

## 6. Synthesis: Recommended Architecture for Clone-Milanote

Based on our verified findings, the following architecture should be implemented for our original visual workspace:

### 1. Database Schema (Supabase PostgreSQL)
```sql
-- Workspaces
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  owner_id UUID REFERENCES auth.users NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Boards (Nested hierarchical boards)
CREATE TABLE boards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces ON DELETE CASCADE NOT NULL,
  parent_board_id UUID REFERENCES boards ON DELETE SET NULL, -- Null for 'Home' board
  name TEXT NOT NULL DEFAULT 'Untitled Board',
  slug TEXT NOT NULL,
  color TEXT DEFAULT '#d3abb4',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Unified Canvas Elements (Polymorphic entity model)
CREATE TABLE elements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID REFERENCES boards ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('board', 'note', 'link', 'todo', 'column', 'image', 'draw', 'line')),
  x NUMERIC NOT NULL DEFAULT 0,
  y NUMERIC NOT NULL DEFAULT 0,
  width NUMERIC NOT NULL DEFAULT 200,
  height NUMERIC NOT NULL DEFAULT 130,
  z_index INTEGER NOT NULL DEFAULT 1,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_unsorted BOOLEAN NOT NULL DEFAULT false,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Grid index for fast viewport spatial queries
CREATE INDEX idx_elements_board ON elements(board_id) WHERE NOT is_deleted;
```

### 2. Canvas & Snapping Engine (tldraw & React)
* Wrap `tldraw` (or a custom coordinate layer using `react-zoom-pan-pinch`) with a strict 60px grid constraint:
  ```typescript
  export const GRID_SIZE = 60

  export function snapToGrid(val: number): number {
    return Math.round(val / GRID_SIZE) * GRID_SIZE
  }
  ```
* Connect Supabase Realtime channels to broadcast cursor positions and element updates for real-time multiplayer collaboration.
