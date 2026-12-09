---
name: 1-4-11-non-text-contrast
description: User interface components and graphical objects have a contrast ratio of at least 3:1 against adjacent colors. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.11: Non-text Contrast (Level AA)

## What This Criterion Requires

**User interface components** and **graphical objects** must have a contrast ratio of at least **3:1** against adjacent color(s).

This criterion applies to the **visual presentation** of the element — specifically the parts needed to **identify** the component and understand its state.

**Exempt:**
- Inactive / disabled components.
- UI components whose appearance is determined solely by the user agent (browser default styles).
- Logos and brand elements.
- Decorative graphics with equivalent text alternatives.
- Photos and real-world scenes (where the content is not reducible to a graphic element).

---

## Intent

Users with moderately low vision (approximately 20/80 acuity) cannot distinguish UI elements that are too close in luminance to their surrounding colors. This criterion extends the contrast principle from text (SC 1.4.3) to controls and meaningful graphics.

**Critical note:** Values must not be rounded. `2.999:1` does **not** meet the 3:1 threshold.

---

## What Counts as a UI Component

The **visual indicator** necessary to identify the control and understand its state:

| Component | What to Measure |
|---|---|
| Text input / textarea | The visible border (or focus ring) against the background |
| Checkbox / radio | The checkbox box boundary or radio circle against background |
| Toggle switch | The track or thumb boundary against background |
| Button (no background image) | The button boundary (border or background edge) against surrounding background |
| Focus indicator | The focus ring against the adjacent color |
| Selected / active state | The selection indicator against adjacent colors |
| Slider | The thumb and track against the page background |
| Dropdown / select | The visible border or arrow indicator against background |

---

## What Counts as a Graphical Object

Standalone graphical elements where **understanding the content requires perceiving the graphic**:

| Element | What to Measure |
|---|---|
| Icon (standalone, no adjacent text) | Icon against its background |
| Line chart / bar chart | Data lines/bars against chart background |
| Pie chart segments | Segment boundaries against adjacent segments |
| Infographic elements | Parts needed to understand the information |
| SVG diagram | Lines, shapes needed for comprehension |

**Exempt graphical objects:**
- Logos and brand marks.
- Photographs and real-world scene images.
- Decorative graphics where equivalent text provides the information.
- Graphical elements where color is not the only differentiator (e.g., patterns).

---

## Focus Indicators and SC 1.4.11

Focus rings are UI component visual indicators and must meet 3:1 against adjacent colors. This aligns with SC 2.4.11 (Focus Appearance, AA in WCAG 2.2), which also governs focus visibility.

---

## Pass / Fail Examples

### UI Components

```css
/* FAIL — input border #cccccc on white #ffffff = 1.6:1 */
input { border: 1px solid #cccccc; background: #ffffff; }

/* PASS — input border #767676 on white #ffffff = 4.54:1 */
input { border: 1px solid #767676; background: #ffffff; }

/* FAIL — focus ring too low contrast */
:focus { outline: 2px solid #aaaaaa; } /* ~2.3:1 on white */

/* PASS — focus ring meets 3:1 */
:focus { outline: 2px solid #949494; } /* 2.85:1 — still fails; use #767676 or darker */
:focus { outline: 2px solid #595959; } /* 7.0:1 — passes */
```

### Graphical Objects

```tsx
// FAIL — icon color #aaaaaa on white = 2.3:1
<Icon style={{ color: '#aaaaaa' }} />

// PASS — icon color #767676 on white = 4.54:1
<Icon style={{ color: '#767676' }} />
```

---

## Applicable Techniques

**Sufficient:**
- **G195** — Use an author-supplied visible focus indicator with 3:1 contrast.
- **G207** — Ensure 3:1 contrast ratio for icons.
- **G209** — Provide sufficient contrast at color boundaries in graphical objects (e.g., pie chart segment boundaries).
- **G174** — Provide a control to switch to a sufficient-contrast presentation.

**Failures:**
- **F78** — Styling focus indicators in ways that remove or obscure them.
- UI component boundaries that fail 3:1 against adjacent background.
- Icons conveying meaning that fail 3:1 against their background.
- Chart data elements where series cannot be distinguished at 3:1.

---

## How to Apply This Skill

1. **Identify all UI components** — inputs, checkboxes, buttons, toggles, sliders, dropdowns, focus rings.
2. **Identify all graphical objects** — standalone icons, chart series, diagram lines.
3. **Sample the boundary color and adjacent background color** — use DevTools or a contrast checker.
4. **Calculate the ratio** — must be ≥ 3:1 (exact; no rounding).
5. **Check all states** — default, hover, focus, selected, error states must each meet 3:1.
6. **Check disabled states** — disabled components are exempt, but verify they are truly non-interactive.

### Quick Audit Checklist

- [ ] All input/textarea borders meet 3:1 against page background.
- [ ] All checkboxes and radio buttons meet 3:1 against their background.
- [ ] All button boundaries (border or filled background edge) meet 3:1.
- [ ] Focus rings meet 3:1 against adjacent colors on all interactive elements.
- [ ] Toggle switch tracks/thumbs meet 3:1.
- [ ] Standalone icons (without adjacent text labels) meet 3:1 against background.
- [ ] Chart data series (bars, lines, points) meet 3:1 against chart background.
- [ ] Hover and active states maintain 3:1.
- [ ] Disabled components are verified as non-interactive (not just styled as disabled).

---

## Power Platform / React Specific Guidance

### Fluent UI Input Borders

```tsx
// Fluent UI default input border in some themes may fall below 3:1 — verify
// Use makeStyles with explicit border tokens
import { makeStyles, tokens } from '@fluentui/react-components';

const useStyles = makeStyles({
  input: {
    borderColor: tokens.colorNeutralStroke1,  // verify this token meets 3:1 in your theme
  },
});
```

> Fluent UI tokens are designed for accessibility but custom themes must be re-verified.

### Custom Focus Styles

```css
/* FAIL — browser default outline removed, no replacement */
*:focus { outline: none; }

/* PASS — custom focus ring with sufficient contrast */
*:focus-visible {
  outline: 3px solid #005fcc;  /* verify 3:1 against the adjacent background */
  outline-offset: 2px;
}
```

### SVG Icons

```tsx
// FAIL — icon too light
<svg fill="#bbbbbb" aria-label="Settings"><use href="#icon-settings" /></svg>

// PASS — icon meets 3:1 on white
<svg fill="#595959" aria-label="Settings"><use href="#icon-settings" /></svg>
```

### Chart.js / Recharts

```tsx
// PASS — verify each dataset color against chart background (usually white)
const datasets = [
  { label: 'Revenue', borderColor: '#0052a3', backgroundColor: '#0052a3' }, // 7:1 on white
  { label: 'Costs',   borderColor: '#b45309', backgroundColor: '#b45309' }, // verify
];

// Also add patterns for SC 1.4.1 compliance (color alone)
```

### Power Apps Canvas Apps

- Verify the **BorderColor** property of Text Input, Combo Box, and Dropdown controls against the screen background.
- Default Canvas App input border (`#767676` or equivalent) — check the actual rendered hex value.
- Check **FocusedBorderColor** property — this controls the focus ring color.

### Checkbox and Toggle in Power Apps

- **CheckboxBorderColor** and **CheckboxBackgroundColor** must produce 3:1 against the screen background.
- For Toggle controls, verify **FalseHoverFill**, **TrueFill**, and **HandleFill** against their adjacent colors.

---

## Related Criteria

- **1.4.3 Contrast (Minimum) (AA)** — 4.5:1 for text; 1.4.11 is the non-text equivalent at 3:1.
- **2.4.11 Focus Appearance (AA, WCAG 2.2)** — Focus indicators must meet specific size and contrast requirements; 1.4.11 covers the contrast component.
- **1.4.1 Use of Color (A)** — Color must not be the only visual differentiator; chart series must also use patterns or shapes.
