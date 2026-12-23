# Milanote Column Container & Vertical Stacking Specifications

## 1. Column Concept & Role

In Milanote, **Columns** serve as structural layout organizers. While the main canvas allows freeform 2D positioning, a Column enforces **rigid 1D vertical stacking**, providing order for related groups of ideas, tasks, research bookmarks, or moodboard imagery.

```
+------------------------------------+
|  Column Header: "Research"   [ 3 ] |  <-- 36px Header with count & options
+------------------------------------+
|  +------------------------------+  |
|  | Sticky Note: Key Takeaways   |  |
|  +------------------------------+  |  <-- 12px vertical gap
|  +------------------------------+  |
|  | Image Card: UI Inspiration   |  |
|  +------------------------------+  |  <-- 12px vertical gap
|  +------------------------------+  |
|  | Link Card: Competitor Bench  |  |
|  +------------------------------+  |
+------------------------------------+  <-- Auto-expanding container
```

---

## 2. Geometric & Visual Specifications

### Dimensions & Spacing
* **Column Width:** `260px` fixed width (matches standard card width + padding).
* **Column Padding:** `8px` horizontal, `8px` vertical around child items.
* **Vertical Gap Between Children:** Exactly `12px` (`gap-3` in Tailwind).
* **Header Height:** `36px`, containing:
  * Left: Column Title text field (`font-semibold`, font size ~13px, color `#1b2536`).
  * Right: Counter badge (e.g. `[ 3 ]`) showing total child count.
  * Three-dot options menu (`...`).
* **Background & Border:**
  * Resting: Very subtle tinted background (`rgba(0, 0, 0, 0.02)`) or light border (`#dfe1e2`).
  * Drag-Over Active: Highlighted dashed border (`border-2 border-dashed border-milanote-blue`) indicating drop acceptance.

---

## 3. Drag-and-Drop Stacking Behaviour

### Dragging Cards INTO a Column
1. When a user drags any free-floating canvas element (Note, Image, Link, To-do) over a Column, the column becomes an active drop target.
2. A blue horizontal insertion indicator line (`h-[2px] bg-milanote-blue`) appears between adjacent items indicating the exact insertion slot.
3. On mouse release (`drop`):
   * The element is removed from the canvas-level coordinate list.
   * The element is appended or inserted at the target index in the Column's `childElementIds` array.
   * The Column smoothly expands its height with CSS transition to accommodate the newly added card.

### Dragging Cards OUT OF a Column
1. Clicking and dragging an item out of a column tears it away from the vertical stack.
2. The remaining items in the column animate upward to close the gap (`transition-transform duration-150`).
3. Releasing outside drops the element onto the freeform canvas, snapping its new `x, y` position to the nearest 60px grid coordinate.

---

## 4. Implementation Recommendations for Clone-Milanote

### Data Model Schema (Supabase & TypeScript)
```typescript
export interface ColumnElement extends BaseElement {
  type: 'column'
  data: {
    title: string
    color?: string
    childIds: string[] // Ordered array of child element IDs
  }
}
```

### React Component Implementation
```tsx
export function ColumnRenderer({ column, children, onDropItem }: ColumnProps) {
  return (
    <div className="w-[260px] bg-gray-50/80 rounded-xl border border-milanote-border p-2 flex flex-col shadow-card">
      {/* Header */}
      <div className="flex items-center justify-between px-2 py-1.5 border-b border-gray-200 mb-2">
        <h4 className="text-xs font-semibold text-milanote-dark">{column.data.title}</h4>
        <span className="text-[10px] text-milanote-muted bg-white px-1.5 py-0.5 rounded border border-gray-200">
          {column.data.childIds.length}
        </span>
      </div>

      {/* Vertical Stack Slot */}
      <div className="flex flex-col gap-3 min-h-[80px]">
        {children}
      </div>
    </div>
  )
}
```
