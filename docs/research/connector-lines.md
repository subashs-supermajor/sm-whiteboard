# Milanote Connector Lines & Relationship System Specifications

## 1. Connector Line Concept & Architecture

Milanote uses **Connector Lines** (`element-tool-line`) to visualize relationships, workflows, mind maps, and user flow diagrams between canvas elements.

```
+--------------------+                       +--------------------+
|   Element A        |                       |   Element B        |
|                    |---[Anchor Right]      |                    |
+--------------------+        \              +--------------------+
                               \                      ^
                                \                     |
                                 \----->[Anchor Top]--+
                                   (Cubic Bezier Path)
```

---

## 2. Rendering Technology: SVG Vector Overlay

* **Rendering Approach:** An absolute full-canvas SVG layer (`<svg className="absolute inset-0 pointer-events-none ...">`) positioned directly over the canvas document, sharing the same `matrix3d` coordinate transform as the cards.
* **Stroke Styling:**
  * Stroke Width: `2px` (or `3px` when selected)
  * Stroke Color: Default charcoal `#1b2536` or theme accents (`#5882f8`, `#d3abb4`, `#a3a7ae`)
  * Stroke Linecap & Linejoin: `round`
  * Optional Dashstyle: Solid (default) or dashed (`stroke-dasharray="4 4"`)
* **Directional Arrowheads:**
  * Defined via SVG `<defs><marker id="arrowhead" ...>`
  * Marker Dimensions: `10px × 7px`
  * Positioned at the target endpoint (`orient="auto"`)

---

## 3. Path Calculation: Smooth Cubic Bezier

Milanote draws smooth, organic bezier curves between anchor points:

```
Path String: M x1 y1 C cx1 cy1, cx2 cy2, x2 y2
```
Where:
* `(x1, y1)`: Source anchor coordinate
* `(x2, y2)`: Target anchor coordinate
* `(cx1, cy1)`: First control point offset in the direction of the source anchor normal
* `(cx2, cy2)`: Second control point offset in the direction of the target anchor normal
* Control point distance factor: `Math.max(Math.abs(x2 - x1) * 0.5, 40)`

---

## 4. Magnetic Anchor Snapping Points

Each rectangular element exposes **4 cardinal connection anchor points**:
1. `Top`: `(elem.x + elem.width / 2, elem.y)`
2. `Right`: `(elem.x + elem.width, elem.y + elem.height / 2)`
3. `Bottom`: `(elem.x + elem.width / 2, elem.y + elem.height)`
4. `Left`: `(elem.x, elem.y + elem.height / 2)`

### Dynamic Re-routing Behaviour:
* When either connected element is dragged across the canvas, the line **dynamically recalculates its nearest anchor pairs** (e.g. automatically switching from `Right -> Left` to `Bottom -> Top` if Card A is moved below Card B), preventing awkward line intersections.

---

## 5. Implementation Model for Clone-Milanote

```tsx
export function ConnectorLine({ sourceElem, targetElem, color = '#1b2536' }: ConnectorLineProps) {
  // Calculate optimal anchor pair
  const { start, end, control1, control2 } = getOptimalBezierPoints(sourceElem, targetElem)

  const d = `M ${start.x} ${start.y} C ${control1.x} ${control1.y}, ${control2.x} ${control2.y}, ${end.x} ${end.y}`

  return (
    <g className="pointer-events-auto cursor-pointer group">
      {/* Invisible wider hit-test stroke for easy hover/clicking */}
      <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
      {/* Visible line */}
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2}
        markerEnd="url(#arrowhead)"
        className="group-hover:stroke-milanote-blue transition-colors"
      />
    </g>
  )
}
```
