---
name: 1-4-1-use-of-color
description: Color is not used as the only visual means of conveying information, indicating an action, prompting a response, or distinguishing a visual element.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.4.1: Use of Color (Level A)

## What This Criterion Requires

Color alone must **never** be the sole method of conveying information, indicating an action, prompting a response, or distinguishing a visual element. A secondary visual cue — such as text, pattern, shape, or icon — must always accompany color-based indicators.

---

## Intent

Users with color vision deficiencies, partial sight, or monochrome displays cannot distinguish information conveyed only by color differences. This criterion ensures that all information is accessible through at least one non-color visual channel.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Color blindness / color vision deficiency | Cannot distinguish red/green, blue/yellow, etc. — non-color cue provides the signal |
| Low vision / partial sight | May perceive limited color range |
| Monochrome display users | No color information available at all |
| Aging-related vision loss | Reduced color sensitivity over time |

---

## Pass / Fail Examples

### Failures

| Scenario | Why It Fails |
|---|---|
| Required form fields shown only with a red border | Color is the sole indicator |
| Error state communicated only by turning text red | Color is the sole indicator |
| Links distinguished from body text by color only (no underline) | Color is the sole indicator |
| Chart legend where series differ only by color | Color is the sole distinguishing factor |
| "Green = approved, Red = rejected" status with no icon or label | Color is the sole indicator |

### Passes

| Scenario | Why It Passes |
|---|---|
| Required fields: red border + asterisk `*` + "Required" label | Text cue supplements color |
| Error text: red + error icon + descriptive message | Icon + text supplement color |
| Links: different color + underline | Underline supplements color |
| Chart: color + distinct patterns/shapes per series | Pattern supplements color |
| Status: colored badge + text label ("Approved" / "Rejected") | Text supplements color |

---

## Applicable Techniques

**Sufficient — Situation A (color in text/backgrounds):**
- Providing text descriptions of color-conveyed information.
- Adding textual cues alongside colored form labels.
- Including additional visual indicators (underline, border, icon) alongside color.
- Maintaining 3:1 contrast ratio with supplementary hover/focus cues.

**Sufficient — Situation B (color within images):**
- Combining color with patterns, textures, or shapes in charts/diagrams.
- Providing text alternatives that describe color-conveyed meaning.

**Failures:**
- Links distinguished from body text by color alone.
- Required/error fields identified by color differences only.
- Text alternatives that omit information conveyed by color differences.

---

## How to Apply This Skill

1. **Find every color-coded indicator** — required fields, errors, status badges, chart legends, links, highlighted rows.
2. **Remove color mentally** — if the information is still clear, it passes. If it's lost, it fails.
3. **Add a non-color cue** — icon, text label, pattern, underline, shape, or border style.
4. **Verify links** — links in body text must have a non-color distinguisher (underline is standard; if underline is removed, ensure 3:1 contrast against surrounding text).

### Quick Audit Checklist

- [ ] Required form fields marked with `*` or "Required" text, not only color.
- [ ] Error/validation states use an icon or text message, not only a red border.
- [ ] Links in body text are underlined or have a non-color visual differentiator.
- [ ] Chart/graph series use patterns or labels in addition to color.
- [ ] Status indicators (approved/rejected, pass/fail) include text or icon labels.
- [ ] No information is conveyed solely through background or text color changes.

---

## Power Platform / React Specific Guidance

### Required Fields

```tsx
// FAIL — color only
<input style={{ borderColor: 'red' }} />

// PASS — color + text marker
<label>
  Email <span aria-hidden="true" style={{ color: 'red' }}>*</span>
  <span className="sr-only"> (required)</span>
</label>
<input aria-required="true" />
```

### Error States

```tsx
// FAIL — color only
<input style={{ border: '2px solid red' }} />

// PASS — color + icon + text
<input aria-invalid="true" aria-describedby="email-err" style={{ border: '2px solid red' }} />
<span id="email-err" role="alert">
  <ErrorIcon aria-hidden={true} /> Enter a valid email address.
</span>
```

### Links Without Underlines

```css
/* FAIL — color only, no underline */
a { color: #0066cc; text-decoration: none; }

/* PASS — underline restores the non-color cue */
a { color: #0066cc; text-decoration: underline; }

/* PASS — if underline is removed, ensure 3:1 contrast against surrounding text */
a { color: #0052a3; text-decoration: none; } /* must verify contrast ratio */
```

### Charts (Fluent UI / Recharts / Chart.js)

```tsx
// PASS — use strokeDasharray or shape markers in addition to color
<Line stroke="#ff0000" strokeDasharray="5 5" dot={{ shape: 'triangle' }} />
<Line stroke="#0000ff" strokeDasharray="none" dot={{ shape: 'circle' }} />
```

### Power Apps Canvas Apps

- Use **Icon** controls alongside any color-coded status labels.
- Never rely on `Fill` color alone to convey state — pair with a visible text label in the control.
- For gallery rows with conditional fill colors, add a text or icon column that explicitly states the status.

### Fluent UI Status Indicators

```tsx
import { Badge } from '@fluentui/react-components';

// FAIL — color only badge
<Badge color="danger" />

// PASS — color + text label
<Badge color="danger">Rejected</Badge>
```

---

## Related Criteria

- **1.4.3 Contrast (Minimum)** — Ensures sufficient luminance contrast between text and background.
- **1.4.11 Non-text Contrast** — Ensures UI components and graphics have sufficient contrast.
- **1.3.3 Sensory Characteristics** — Instructions must not rely solely on color or other sensory properties.
