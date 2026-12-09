---
name: 2-5-8-target-size-minimum
description: Pointer input targets must be at least 24×24 CSS pixels, or have sufficient spacing so a 24px diameter circle centered on each target does not intersect adjacent targets. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.5.8: Target Size (Minimum) (Level AA)

## What This Criterion Requires

The **clickable/tappable area** for pointer inputs must be at least **24 × 24 CSS pixels**.

A target that is **smaller than 24×24** can still pass if the **spacing exception** is met: a 24-pixel diameter circle centered on each target's bounding box must **not intersect** any other target or its circle.

**The five exceptions:**

| Exception | Description |
|---|---|
| **Spacing** | Undersized target passes if surrounding space prevents adjacent target conflicts (24px diameter circle test) |
| **Equivalent** | Another control with identical functionality exists on the same page and meets the full criterion |
| **Inline** | Target is within a sentence or constrained by text line-height |
| **User Agent** | Browser/OS renders the target by default (and author has not modified it) |
| **Essential** | Target is fundamental to the information (dense map pins, legal form replica, data visualization) |

> **SC 2.5.5 (AAA)** sets the enhanced 44×44 px standard. This criterion (AA) is the minimum compliance bar.

---

## Intent

Small targets cause accidental activation errors — especially for users with hand tremors, spasticity, or who use touchscreens. The 24px minimum combined with the spacing rule ensures there is enough area or clearance that a misplaced tap on a small target does not trigger an adjacent target.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Tremor / spasticity | Larger area / clearance absorbs positional error |
| Fine motor difficulties | Reduced precision required for activation |
| Large fingers | Less accidental adjacent-target activation |
| One-handed users | Stable activation without precise positioning |
| Mobile / touch users | Compensates for imprecise finger contact |
| Environmental vibration (transit) | Wider target margin reduces accidental taps |

---

## The Spacing Test (Visual Explanation)

```
Each target gets a 24px diameter circle centered on it.
If no two circles overlap → spacing exception passes.

  [A]      [B]
  ←—24—→ ←—24—→
  sufficient gap → PASS even if A and B are 16px wide

  [A][B]
  circles overlap → FAIL (unless another exception applies)
```

---

## Pass / Fail Examples

### Failures

```css
/* FAIL — 20×20 target with no spacing; adjacent targets' circles overlap */
.icon-btn { width: 20px; height: 20px; margin: 2px; }
/* 20px target + 2px margin on each side = 24px total, but adjacent buttons overlap
   each other's 24px circles — depends on actual neighbor distance */
```

```tsx
/* FAIL — three 16px close buttons packed together with 1px gaps */
<div style={{ display: 'flex', gap: '1px' }}>
  <CloseButton style={{ width: 16, height: 16 }} />
  <CloseButton style={{ width: 16, height: 16 }} />
  <CloseButton style={{ width: 16, height: 16 }} />
</div>
```

### Passes

```css
/* PASS — meets 24×24 directly */
.btn { min-width: 24px; min-height: 24px; }

/* PASS — 20px button, 4px vertical margin above and below
   Total vertical span = 20 + 4 + 4 = 28px; spacing exception met vertically */
.small-btn { width: 80px; height: 20px; margin-block: 4px; }

/* PASS — padding expands hit area to 24×24 without changing visual size */
.icon-btn {
  width: 16px;
  height: 16px;
  padding: 4px;        /* 16 + 4×2 = 24px total hit area */
  box-sizing: content-box;
}
```

```tsx
/* PASS — inline link; exempt from 24×24 requirement */
<p>See the <a href="/guide">accessibility guide</a> for more.</p>

/* PASS — equivalent large button exists on same page */
<SmallIconBtn aria-label="Delete" style={{ width: 20, height: 20 }} />
<Button onClick={deleteAll}>Delete all items</Button>  {/* 44px height — equivalent */}
```

---

## Applicable Techniques

**Sufficient:**
- **C42** — Using `min-height` and `min-width` (or padding) on the target container to ensure at least 24×24 CSS pixels of tappable area.

**Advisory:**
- Provide user options to increase active target areas without changing visible sizes.
- Offer layout density controls (compact vs. comfortable) to give users spacing control.

**Failures:**
- Targets less than 24×24 that do not satisfy any of the five exceptions.

---

## How to Apply This Skill

### Quick Audit Checklist

- [ ] All standalone buttons, links, and interactive controls are ≥ 24×24 CSS px (target area including padding).
- [ ] For controls below 24×24, apply the spacing circle test: no 24px-diameter circles overlap between adjacent targets.
- [ ] Icon-only buttons use padding to extend the touch area to ≥ 24×24 without enlarging the visible icon.
- [ ] Inline text links within sentences are documented as inline exceptions.
- [ ] Browser-default controls (date pickers, checkboxes) not customized by author are documented as user-agent exceptions.
- [ ] Dense data visualizations or legally-required form replicas are documented as essential exceptions.
- [ ] Any control failing the 24×24 minimum has a same-page equivalent that meets the requirement.

---

## Power Platform / React Specific Guidance

### Global CSS Baseline (Recommended)

```css
/* Ensure minimum interactive target size site-wide */
button,
[role="button"],
[role="link"],
input[type="checkbox"],
input[type="radio"],
input[type="submit"],
input[type="button"],
select,
a {
  min-height: 24px;
  min-width: 24px;
}
```

### Technique C42 — min-height / min-width on Container

```tsx
// Component wrapper ensures minimum size
function AccessibleIconButton({ icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      style={{
        minWidth: '24px',
        minHeight: '24px',
        padding: '4px',          // visual padding; also expands hit area
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon}
    </button>
  );
}
```

### Spacing Exception — Applying Enough Margin

```css
/* Small badge-style button in a toolbar — use margin to pass spacing exception */
.compact-action {
  width: 20px;
  height: 20px;
  margin: 2px;      /* each side: target center to neighbor center = 20+2+2 = 24px → passes */
}
```

### Fluent UI

Fluent UI default button heights vary by variant. Measure rendered output:

| Variant | Default Height | Passes 24px? |
|---|---|---|
| `size="small"` | ~24px | Borderline — verify |
| `size="medium"` (default) | ~32px | ✅ |
| `size="large"` | ~40px | ✅ |
| `CompoundButton` | ≥44px | ✅ |

For `size="small"` or icon buttons in dense toolbars, verify height + surrounding spacing meets the criterion.

### Checkbox / Radio in Forms

```tsx
// PASS — Fluent UI Checkbox renders accessible target with adequate size
<Checkbox label="I agree to the terms" />

// If using custom checkboxes, ensure the clickable label area is ≥ 24px tall
<label style={{ minHeight: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
  <input type="checkbox" style={{ width: '16px', height: '16px' }} />
  I agree to the terms
</label>
// The label element expands the click area — the full label row is the target
```

### Power Apps Canvas Apps

Set button Height ≥ 24 in the Power Apps Studio property panel. For small icon controls, use the `PaddingTop`, `PaddingBottom`, `PaddingLeft`, `PaddingRight` properties to increase the hit area.

### Power Pages

Audit rendered HTML for small `<a>` and `<button>` elements. Apply global CSS via the site's custom stylesheet. Use browser DevTools to measure rendered sizes and confirm spacing between adjacent interactive elements.

---

## Comparison: SC 2.5.8 (AA) vs SC 2.5.5 (AAA)

| Aspect | 2.5.8 (AA — Minimum) | 2.5.5 (AAA — Enhanced) |
|---|---|---|
| Minimum size | 24×24 CSS px | 44×44 CSS px |
| Spacing exception | Yes (24px circle test) | No |
| Conformance level | AA — required for 508 | AAA — best practice |
| Inline exception | Yes | Yes |
| Equivalent exception | Yes | Yes |

Aim for SC 2.5.5 (44×44) on high-priority controls; use SC 2.5.8 as the compliance floor.

---

## Related Criteria

- **2.5.5 Target Size Enhanced (AAA)** — 44×44 px with no spacing exception — the gold standard.
- **2.5.1 Pointer Gestures (A)** — Gesture alternatives for complex interactions.
- **1.4.10 Reflow (AA)** — Small targets may become even smaller after reflow at 320px — double-check.
- **2.5.7 Dragging Movements (AA)** — Drop targets should be large enough for accurate activation.
