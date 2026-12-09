---
name: 1-4-3-contrast-minimum
description: Text and images of text have a contrast ratio of at least 4.5:1 against their background (3:1 for large text). Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.3: Contrast (Minimum) (Level AA)

## What This Criterion Requires

Text and images of text must have a **luminance contrast ratio** of at least:

| Text Type | Minimum Ratio |
|---|---|
| Normal text (< 18pt or < 14pt bold) | **4.5:1** |
| Large text (≥ 18pt / 24px, or ≥ 14pt / ~18.67px bold) | **3:1** |
| Decorative text (no informational value) | Exempt |
| Inactive UI component text | Exempt |
| Logotypes / brand names | Exempt |

---

## Intent

Users with low vision (approximately 20/40 visual acuity) require higher contrast to distinguish text from its background. The 4.5:1 ratio compensates for this vision loss level. Large text is more readable at lower contrast due to its size, hence the relaxed 3:1 threshold.

Contrast is calculated from **relative luminance** — a measure of perceived brightness — not simply color difference.

---

## Contrast Ratio Reference

| Ratio | Context |
|---|---|
| 21:1 | Black on white (maximum possible) |
| 7:1 | AAA standard for normal text (SC 1.4.6) |
| **4.5:1** | **AA standard for normal text (this criterion)** |
| **3:1** | **AA standard for large text (this criterion)** |
| 1:1 | No contrast (invisible) |

---

## How to Calculate

Use the WCAG relative luminance formula or a tool:

- **Browser DevTools** — Chrome/Edge Accessibility panel shows contrast ratio on selected elements.
- **Colour Contrast Analyser** (TPGi) — desktop tool, eyedropper input.
- **WebAIM Contrast Checker** — enter hex values online.
- **axe DevTools** — flags contrast failures automatically in-browser.

Formula: `Contrast = (L1 + 0.05) / (L2 + 0.05)` where L1 is the lighter luminance and L2 is the darker.

---

## Pass / Fail Examples

| Foreground | Background | Ratio | Normal Text | Large Text |
|---|---|---|---|---|
| `#000000` | `#ffffff` | 21:1 | Pass | Pass |
| `#595959` | `#ffffff` | 7:1 | Pass | Pass |
| `#767676` | `#ffffff` | 4.54:1 | Pass | Pass |
| `#777777` | `#ffffff` | 4.48:1 | **Fail** | Pass |
| `#949494` | `#ffffff` | 2.85:1 | **Fail** | **Fail** |
| `#0066cc` | `#ffffff` | 4.56:1 | Pass | Pass |
| `#5c9adf` | `#ffffff` | 2.86:1 | **Fail** | **Fail** |

---

## Applicable Techniques

**Sufficient:**
- **G18** — Ensure 4.5:1 contrast between text and background.
- **G145** — Ensure 3:1 contrast for large text.
- **G148** — Do not specify foreground/background colors; allow user agent defaults.
- **G174** — Provide a control to switch to a sufficient-contrast presentation.

**Failures:**
- **F24** — Specifying foreground color without background color (or vice versa), relying on unknown defaults.
- **F83** — Using background images behind text without verifying contrast across the full image.

---

## How to Apply This Skill

1. **Identify all text** — body copy, headings, labels, placeholder text, button text, link text, error messages.
2. **Determine text size** — is it large text (≥ 18pt/24px regular, or ≥ 14pt/~18.67px bold)?
3. **Sample the exact colors** — use DevTools or an eyedropper; beware gradients and images behind text.
4. **Calculate/check the ratio** — use a tool; apply the correct threshold (4.5:1 or 3:1).
5. **Check hover/focus states** — interactive element states must also meet contrast requirements.

### Quick Audit Checklist

- [ ] All normal body text meets 4.5:1 against background.
- [ ] All large text (≥ 24px or ≥ 18.67px bold) meets 3:1.
- [ ] Placeholder text meets 4.5:1 (placeholders are not exempt).
- [ ] Disabled/inactive text is exempt — verify it is truly non-interactive.
- [ ] Text on images/gradients: worst-case area of the image is checked.
- [ ] Hover and focus state text colors meet ratio requirements.
- [ ] Both foreground and background colors are explicitly defined (no partial specification).
- [ ] Decorative text with no informational value is truly decorative.

---

## Power Platform / React Specific Guidance

### CSS Color Pairs to Verify

```css
/* CHECK — common low-contrast pitfalls */
color: #999999;          /* on white: 2.85:1 — FAIL for normal text */
color: #767676;          /* on white: 4.54:1 — PASS */
color: #6c757d;          /* Bootstrap muted: ~4.6:1 on white — borderline */
color: #0066cc;          /* on white: 4.56:1 — PASS */
color: #0078d4;          /* Fluent UI blue: ~3.6:1 on white — FAIL normal text */
```

### Fluent UI Theme Tokens

```tsx
// Use Fluent UI design tokens — they are contrast-tested
import { tokens } from '@fluentui/react-components';

// Prefer semantic tokens over raw color values
color: tokens.colorNeutralForeground1     // tested for contrast on Neutral Background 1
color: tokens.colorBrandForeground1       // brand blue — verify on your background
```

> **Warning:** Customizing Fluent UI theme colors bypasses built-in contrast guarantees. Always re-verify custom brand colors.

### Placeholder Text

```css
/* FAIL — common default placeholder is too light */
::placeholder { color: #aaaaaa; } /* ~2.32:1 on white */

/* PASS */
::placeholder { color: #767676; } /* 4.54:1 on white */
```

### Text on Images / Hero Sections

```tsx
// Add a dark overlay to guarantee contrast
<div style={{ position: 'relative' }}>
  <img src="hero.jpg" alt="" aria-hidden={true} />
  <div style={{
    position: 'absolute', inset: 0,
    background: 'rgba(0,0,0,0.55)'  // verify ratio with specific image
  }} />
  <h1 style={{ color: '#ffffff', position: 'relative' }}>Title</h1>
</div>
```

### Power Apps Canvas Apps

- Use **Color** properties in Power Apps Studio and verify hex values externally using the Contrast Checker.
- The Canvas App theme editor does not automatically enforce contrast — manual verification is required.
- Avoid the default gray label color (`#919191`) on white backgrounds — it is 2.85:1 (fail).

### Model-Driven Apps / Power Pages

- Override default Dataverse theme colors only after verifying the new palette against 4.5:1.
- In Power Pages, use the CSS variable layer to define brand colors and run axe DevTools against each page template.

---

## Related Criteria

- **1.4.6 Contrast (Enhanced)** — AAA level: 7:1 for normal text, 4.5:1 for large text.
- **1.4.11 Non-text Contrast** — 3:1 for UI components and graphical objects.
- **1.4.1 Use of Color** — Color must not be the only visual means of conveying information.
