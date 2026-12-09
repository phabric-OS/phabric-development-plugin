---
name: 1-4-4-resize-text
description: Text can be resized up to 200% without loss of content or functionality, excluding captions and images of text. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.4: Resize Text (Level AA)

## What This Criterion Requires

All visually rendered text — including controls, labels, and inputs — must be resizable up to **200% without loss of content or functionality**.

**Exempt from this criterion:**
- Captions for synchronized media
- Images of text

The user agent (browser) provides the zoom mechanism; authors are responsible for ensuring their content does not break or clip when text is enlarged.

---

## Intent

Users with mild to moderate low vision may not use full screen magnification software — they rely on browser text zoom or operating system font scaling. If content clips, overlaps, or loses functionality at 200%, these users are blocked.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Low vision (mild) | Can read enlarged text without AT magnification software |
| Aging-related vision decline | Standard browser zoom restores readability |
| All users | Consistent reading experience at preferred text size |

---

## Pass / Fail Examples

### Failures

| Scenario | Why It Fails |
|---|---|
| Text clips inside a fixed-height container at 200% zoom | Content lost |
| Button label truncates with `...` at 200% zoom | Functionality affected |
| Fixed `px` font sizes that ignore browser text-size preferences | User scaling prevented |
| `max-height` on a scrollable container hides text when zoomed | Content lost |
| Using `vw` units for font size without a minimum | Text does not scale with browser zoom |

### Passes

| Scenario | Why It Passes |
|---|---|
| Page reflows to single column at 200% zoom, all text visible | No content loss |
| Containers expand vertically to accommodate larger text | No clipping |
| Font sizes use `rem`/`em` units, scaling with browser font preference | Responsive to user scaling |
| Browser full-page zoom at 200% keeps all controls operable | Functionality preserved |

---

## Applicable Techniques

**Sufficient:**
- **G142** — Use technology with user agents that support zoom (HTML + CSS).
- **C12/C13/C14** — Use `%`, `em`, or named font sizes instead of absolute `px`.
- **C28** — Specify container sizes in `em` units.
- **SCR34** — Use script to resize text in relative units on demand.
- **G178/G179** — Provide on-page controls to scale text up to 200%.

**Failures:**
- **F69** — Failure to provide text resizing — text clips or loses content at 200%.
- **F80** — Text-based form controls do not resize when browser font size is changed.
- Using `overflow: hidden` on fixed-height containers that contain text.
- Using `vw` units alone for font sizes (bypasses browser text zoom).

---

## How to Apply This Skill

1. **Set browser zoom to 200%** (Ctrl/Cmd + `+` five times from 100%).
2. **Check for clipping** — any text cut off by `overflow: hidden` or fixed heights.
3. **Check for overlap** — text overflowing into adjacent content.
4. **Check controls** — buttons, inputs, dropdowns must still be fully labeled and operable.
5. **Set OS/browser font size to largest** — verify `rem`/`em` sizes scale accordingly.

### Quick Audit Checklist

- [ ] All font sizes use `rem`, `em`, or `%` — no `px`-only font sizes on text elements.
- [ ] Fixed-height containers with text use `min-height`, not `height`, to allow expansion.
- [ ] No `overflow: hidden` on text containers without scroll fallback.
- [ ] At 200% browser zoom, all text is visible and no content is clipped.
- [ ] At 200% zoom, all interactive controls (buttons, inputs, links) remain operable.
- [ ] Form field labels remain associated and visible at 200% zoom.
- [ ] `vw`-based font sizes include a `calc()` or `clamp()` minimum for zoom compatibility.

---

## Power Platform / React Specific Guidance

### Font Sizing — Use Relative Units

```css
/* FAIL — fixed px ignores browser font preference */
body { font-size: 14px; }
h1 { font-size: 24px; }

/* PASS — rem scales with browser base font size */
body { font-size: 1rem; }      /* 16px default, scales with user preference */
h1 { font-size: 1.5rem; }     /* 24px default */
```

### Container Heights — Allow Expansion

```css
/* FAIL — clips text at zoom */
.card { height: 120px; overflow: hidden; }

/* PASS — expands with content */
.card { min-height: 120px; overflow: visible; }
```

### Viewport Units for Font Size

```css
/* FAIL — vw does not scale with browser text zoom */
h1 { font-size: 4vw; }

/* PASS — clamp ensures minimum size and scales */
h1 { font-size: clamp(1.5rem, 4vw, 3rem); }
```

### React / Fluent UI

```tsx
// Fluent UI uses rem-based tokens by default — maintain that
import { tokens } from '@fluentui/react-components';

// PASS — Fluent token scales with browser font preference
const styles = {
  fontSize: tokens.fontSizeBase300,  // defined in rem
};

// FAIL — overriding with px breaks scaling
const styles = {
  fontSize: '14px',
};
```

### Power Apps Canvas Apps

Canvas Apps use absolute pixel layouts by default. Mitigations:

- Enable **Scale to fit** (`App.ScaleToFit = true`) — scales the entire app proportionally.
- For text readability at zoom, set font sizes relative to screen dimensions using formulas like `App.Width * 0.02`.
- Canvas Apps do not support browser text-zoom natively; they rely on the **Scale to fit** browser zoom of the whole WebView.

### PCF Components

```tsx
// PASS — use em/rem in PCF CSS, not px for font sizes
.pcf-container {
  font-size: 1rem;
  min-height: 3em;        /* expands with text, not fixed */
  overflow: visible;
}
```

---

## Related Criteria

- **1.4.8 Visual Presentation (AAA)** — Extends resize requirement: text must resize to 200% without horizontal scrolling on full-screen windows.
- **1.4.10 Reflow (AA)** — Content must reflow at 320 CSS pixels without two-dimensional scrolling.
- **1.4.12 Text Spacing (AA)** — Content must not clip when letter/word/line spacing is overridden.
