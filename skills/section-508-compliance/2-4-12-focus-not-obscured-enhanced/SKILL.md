---
name: 2-4-12-focus-not-obscured-enhanced
description: When a UI component receives keyboard focus, no part of the component is hidden by author-created content. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.12: Focus Not Obscured (Enhanced) (Level AAA)

## What This Criterion Requires

When a user interface component receives keyboard focus, **no part** of the component must be hidden by author-created content.

This is the AAA-level extension of SC 2.4.11 (Minimum). The key difference:

| Criterion | Requirement |
|---|---|
| **2.4.11 (AA)** | Component is **not entirely hidden** — partial obscuring is acceptable |
| **2.4.12 (AAA)** | **No part** of the component is hidden — fully visible at all times |

---

## Intent

Even partial obscuring of a focused element can make it difficult for low-vision users, screen magnifier users, and users with attention difficulties to see and interact with the focused component. Full visibility guarantees that the focus indicator and the entire interactive area are unobstructed.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Low vision / magnification | Full component visible in magnified viewport — no partial clipping |
| Keyboard-only users | Complete interactive area visible — no guessing obscured parts |
| Attention / cognitive disabilities | Unambiguous focus location reduces confusion |
| Switch / scanning users | Entire component visible confirms correct scan position |

---

## Common Causes of Partial Obscuring

| Cause | Description |
|---|---|
| Sticky header too short `scroll-padding` | Top portion of focused element hidden under header |
| Floating cookie banner | Bottom portion of an element partially behind the banner |
| Chat widget bottom-right | Overlaps elements in the bottom-right corner |
| Advertising overlays | Partially covers interactive elements |
| Sticky footer with insufficient scroll-margin | Lower portion of a tall interactive element hidden |
| Custom scroll containers | Inner scroll area cuts off top/bottom of focused element |

---

## Pass / Fail Examples

### Failure (AAA — partial obscuring)

```css
/* FAIL at AAA — scroll-padding is 40px but header is 60px */
/* Top 20px of focused input is hidden under header */
html { scroll-padding-top: 40px; }
header { position: sticky; top: 0; height: 60px; }
```

### Pass

```css
/* PASS at both AA and AAA — scroll-padding fully clears the header */
html { scroll-padding-top: 68px; }  /* header: 60px + 8px buffer */
header { position: sticky; top: 0; height: 60px; }

/* Also ensure scroll-padding-bottom clears footer */
html { scroll-padding-bottom: 64px; }
footer.sticky { position: fixed; bottom: 0; height: 56px; }
```

---

## Applicable Techniques

**Sufficient:**
- **CSS `scroll-padding`** on `<html>` — set to fully clear all sticky/fixed overlays (header height + footer height + buffer).
- **`scroll-margin`** on individual focusable elements — per-element override where needed.
- Positioning overlays (chat widgets, cookie banners) so they do not overlap any part of the interactive content area.

**Failures:**
- Sticky elements where `scroll-padding` is set to less than the element's height.
- Advertising or promotional content that partially covers focused components.
- Chat widgets or floating action buttons that partially overlap focused elements.
- Cookie banners with insufficient bottom `scroll-padding`.

---

## How to Apply This Skill

AAA level — apply for full WCAG conformance or where low-vision users are a primary audience.

1. **Measure all sticky/fixed overlays precisely** — use DevTools computed height.
2. **Set `scroll-padding`** to overlay height + at least 4–8px buffer.
3. **Tab through the page slowly** — check that 100% of each focused element is visible.
4. **Test at various viewport heights** — short viewports make footer obscuring more likely.
5. **Check chat widgets and floating buttons** — reposition or resize to avoid all interactive content areas.

### Quick Audit Checklist

- [ ] `scroll-padding-top` ≥ sticky header height + 8px buffer.
- [ ] `scroll-padding-bottom` ≥ sticky footer height + 8px buffer.
- [ ] No part of any focused element is hidden under sticky/fixed content at any scroll position.
- [ ] Chat widgets and floating buttons are positioned to avoid all interactive content regions.
- [ ] Cookie consent banners are positioned or sized to not partially cover any interactive element.
- [ ] Custom scroll containers have visible overflow so focused elements are fully visible.
- [ ] Advertising/promotional overlays do not partially cover interactive content.
- [ ] Tested across common viewport sizes (320px, 768px, 1280px, 1920px wide).

---

## Power Platform / React Specific Guidance

### Precise Scroll Padding Calculation

```css
:root {
  --header-height: 60px;
  --footer-height: 56px;
  --scroll-buffer: 8px;
}

html {
  scroll-padding-top: calc(var(--header-height) + var(--scroll-buffer));
  scroll-padding-bottom: calc(var(--footer-height) + var(--scroll-buffer));
}
```

### Per-Element scroll-margin (Override)

For tall elements that still get partially obscured even with global scroll-padding:

```css
/* Force full element visibility on focus */
.form-section:focus-within {
  scroll-margin-top: calc(var(--header-height) + 16px);
  scroll-margin-bottom: calc(var(--footer-height) + 16px);
}
```

### Repositioning Chat Widgets

```css
/* Move chat widget away from typical content area */
.chat-widget {
  position: fixed;
  bottom: calc(var(--footer-height) + 16px);  /* above sticky footer */
  right: 16px;
  /* Ensure it doesn't overlap primary action buttons in bottom-right */
}
```

### React — Verify Scroll Padding on Dynamic Header Resize

```tsx
const useFullClearScrollPadding = (headerRef: RefObject<HTMLElement>, footerRef: RefObject<HTMLElement>) => {
  useEffect(() => {
    const update = () => {
      const headerH = headerRef.current?.offsetHeight ?? 0;
      const footerH = footerRef.current?.offsetHeight ?? 0;
      document.documentElement.style.scrollPaddingTop = `${headerH + 8}px`;
      document.documentElement.style.scrollPaddingBottom = `${footerH + 8}px`;
    };
    update();
    const ro = new ResizeObserver(update);
    if (headerRef.current) ro.observe(headerRef.current);
    if (footerRef.current) ro.observe(footerRef.current);
    return () => ro.disconnect();
  }, [headerRef, footerRef]);
};
```

### Power Pages

```css
/* Power Pages — precise scroll padding */
/* Measure your portal header height in DevTools */
html {
  scroll-padding-top: 80px;    /* portal header */
  scroll-padding-bottom: 72px; /* portal footer bar if sticky */
}
```

---

## Comparison: AA vs AAA Focus Obscuring

| Scenario | 2.4.11 (AA) | 2.4.12 (AAA) |
|---|---|---|
| Focused element fully visible | Pass | Pass |
| Focused element 90% visible (10% under header) | **Pass** | Fail |
| Focused element 50% visible (50% under header) | **Pass** | Fail |
| Focused element 0% visible (entirely under header) | Fail | Fail |

---

## Related Criteria

- **2.4.11 Focus Not Obscured (Minimum) (AA)** — Baseline: not entirely hidden. Implement AA first; AAA requires full visibility.
- **2.4.7 Focus Visible (AA)** — Focus must be visible; 2.4.12 ensures it is fully unobstructed.
- **2.4.13 Focus Appearance (AAA)** — Focus indicator must meet size and contrast requirements; obscuring defeats these requirements.
