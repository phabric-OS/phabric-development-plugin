---
name: 1-4-10-reflow
description: Content can be presented without loss of information or functionality, and without requiring scrolling in two dimensions at 320 CSS pixels wide (vertical content) or 256 CSS pixels tall (horizontal content). Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.10: Reflow (Level AA)

## What This Criterion Requires

Content must be presentable **without loss of information or functionality** and **without requiring scrolling in two dimensions** at:

- **320 CSS pixels wide** — for vertically scrolling content (equivalent to a 1280px desktop viewport at 400% zoom).
- **256 CSS pixels tall** — for horizontally scrolling content (equivalent to a 1024px desktop at 400% zoom).

Users must only need to scroll in **one direction** at maximum zoom — not both horizontally and vertically at the same time.

---

## Intent

Users with low vision who use browser zoom to enlarge content to 400% must be able to read that content in a single-direction scroll. When content extends off-screen horizontally at high zoom, users lose their reading position every time they scroll back and forth — dramatically increasing cognitive load and physical effort.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Low vision (zoom users) | Read continuously at 400% without horizontal panning |
| Magnification software users | Content reflows to fit the magnified viewport |
| Mobile users | Responsive layouts serve the same accessibility goal |
| Cognitive disabilities | No lost reading position from two-dimensional scrolling |

---

## Viewport Equivalents

| Scenario | CSS Pixels |
|---|---|
| 1280px desktop at 400% zoom | 320 CSS pixels wide |
| 1024px desktop at 400% zoom | 256 CSS pixels tall |
| iPhone SE (375px) native | ~375 CSS pixels wide |

The 320px threshold is deliberately demanding — content must respond like a narrow mobile layout.

---

## What Is Exempt (Two-Dimensional Content)

Content that **requires** two-dimensional layout by nature is exempt:

| Content Type | Example |
|---|---|
| Data tables | Wide financial or comparison tables |
| Maps | Geographic or floor plan maps |
| Diagrams requiring spatial context | Network topology, org charts |
| Images needed for understanding | Technical schematics |
| Video | Cannot reflow a video frame |
| Games | Spatial interaction required |
| Presentations / slideshows | Fixed slide layout |
| Interfaces with persistent toolbars | CAD, code editors with gutter |

**Important:** Related content around exempt two-dimensional content (pagination, search fields, column headers) must still reflow.

---

## Pass / Fail Examples

### Failures

| Scenario | Why It Fails |
|---|---|
| Fixed-width layout that doesn't respond at 320px | Horizontal scroll required |
| Text truncated or hidden at 320px viewport | Content lost |
| Navigation menu collapses but content column disappears | Content lost |
| Non-exempt table forces entire page to scroll horizontally | Two-dimensional scroll on non-exempt content |
| Absolutely positioned elements overflow at 320px | Horizontal scroll required |

### Passes

| Scenario | Why It Passes |
|---|---|
| Single-column responsive layout at 320px | Vertical scroll only |
| Data table with its own horizontal scroll container | Table scrolls independently; surrounding page reflows |
| Carousel showing one item at 320px | One item fits; horizontal scroll is within the component |
| Navigation collapses to hamburger menu at 320px | All nav items remain accessible |

---

## Applicable Techniques

**Sufficient:**
- **C31** — Use CSS Flexbox to reflow content.
- **C32** — Use CSS Grid with media queries to reflow columns.
- **C33** — Allow content to wrap to the next line (avoid `white-space: nowrap` on text).
- **C38** — Use CSS `width`, `max-width`, and `flexbox` for layout containers.
- **SCR34** — Use script to resize relative to viewport.
- **G206** — Provide a layout option that does not require the user to scroll horizontally.

**Failures:**
- Content disappears when reflowed to 320px.
- Non-exempt content forces horizontal scrolling at 320px.
- `overflow: hidden` clips content that would need to reflow.
- Fixed-pixel widths on layout containers that exceed 320px.

---

## How to Apply This Skill

1. **Open browser DevTools** — set viewport to 320px wide (or use Responsive Design Mode).
2. **Scroll vertically only** — all content must be reachable without horizontal scrolling.
3. **Check for clipping** — `overflow: hidden` on containers that contain text.
4. **Check interactive elements** — buttons, inputs, links must remain operable.
5. **Check exempt content** — wide tables should have their own scroll container, not force the page to scroll.

### Quick Audit Checklist

- [ ] Layout is single-column or fully readable at 320px viewport width.
- [ ] No horizontal scrollbar appears on the page at 320px (only on exempt content's own scroll container).
- [ ] No content is clipped or disappears at 320px.
- [ ] Navigation collapses gracefully (hamburger, accordion, or similar pattern).
- [ ] Wide tables use `overflow-x: auto` on a wrapper — not on `<body>`.
- [ ] Images use `max-width: 100%` so they shrink within 320px.
- [ ] No fixed-pixel widths on layout containers that exceed 320px.
- [ ] Text does not use `white-space: nowrap` where it would cause overflow.

---

## Power Platform / React Specific Guidance

### Responsive Layout Foundation

```css
/* PASS — flex-based single column at narrow viewports */
.layout {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

.sidebar { flex: 0 0 250px; }
.main-content { flex: 1 1 0; min-width: 0; } /* min-width:0 prevents overflow */

@media (max-width: 400px) {
  .sidebar { flex: 1 1 100%; }
}
```

### Images

```css
/* PASS — images shrink to fit */
img, video { max-width: 100%; height: auto; }
```

### Wide Tables

```tsx
// PASS — table scrolls independently, page does not
<div style={{ overflowX: 'auto' }} role="region" aria-label="Financial data table">
  <table>
    {/* wide table content */}
  </table>
</div>
```

### Avoiding Fixed Widths

```css
/* FAIL — breaks at 320px */
.card { width: 400px; }

/* PASS — shrinks to fit */
.card { width: 100%; max-width: 400px; }
```

### Power Apps Canvas Apps

- Canvas Apps use **Scale to fit** mode — the entire app scales proportionally with the viewport, satisfying reflow implicitly for the scaled content.
- For Model-Driven Apps and Power Pages, use responsive web design standards (CSS Grid / Flexbox) in custom web resources and page templates.
- Power Pages uses Bootstrap 4 grid by default — verify column breakpoints collapse correctly at 320px (`col-12` at `xs`).

### Power Pages Bootstrap Grid

```html
<!-- PASS — single column at xs (< 576px), two columns at sm+ -->
<div class="row">
  <div class="col-12 col-sm-6">Content A</div>
  <div class="col-12 col-sm-6">Content B</div>
</div>
```

---

## Related Criteria

- **1.4.4 Resize Text (AA)** — Text must resize to 200% without content loss; reflow addresses the layout at that zoom level.
- **1.4.8 Visual Presentation (AAA)** — At 200% zoom, no horizontal scrolling on a full-screen window.
- **1.3.4 Orientation (AA)** — Content must not be locked to one orientation; reflow and orientation compliance are related for narrow viewports.
