---
name: 1-3-3-sensory-characteristics
description: Instructions provided for understanding and operating content do not rely solely on sensory characteristics of components such as shape, color, size, visual location, orientation, or sound.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 1.3.3: Sensory Characteristics (Level A)

## What This Criterion Requires

Instructions for using or understanding content must **not** depend exclusively on sensory properties such as:

- Shape (e.g., "click the round button")
- Color (e.g., "fields highlighted in red are required")
- Size (e.g., "use the large icon")
- Visual location (e.g., "the menu on the right")
- Orientation (e.g., "see the section below")
- Sound (e.g., "after the beep, press submit")

Sensory cues **may** still be used — they must simply be accompanied by a non-sensory alternative (usually a text label or programmatic identifier).

---

## Intent

Users who are blind, have low vision, are color-blind, or use assistive technologies cannot rely on visual or auditory characteristics alone. This criterion ensures instructions remain functional without the ability to perceive shape, color, spatial position, or sound.

---

## Benefits

- **Blind / low vision users:** Cannot interpret shape, size, or location cues — text labels provide the fallback.
- **Color-blind users:** Cannot distinguish color-coded indicators without accompanying text.
- **Screen reader users:** Spatial descriptions ("on the left", "below the image") are meaningless without structural context.

---

## Pass / Fail Examples

### Failures

| Scenario | Why It Fails |
|---|---|
| "Events marked with a blue diamond play on Field A" (no text label on those events) | Relies solely on color and shape |
| "Click the round button to submit" | Relies solely on shape |
| "Required fields are shown in red" | Relies solely on color |
| "After the beep, press Enter" | Relies solely on sound |
| "Use the icon on the right" | Relies solely on visual location |

### Passes

| Scenario | Why It Passes |
|---|---|
| "Click the **Submit** button (green arrow, lower right)" | Text label + sensory cue |
| "Required fields are marked with * and highlighted in red" | Text marker + color |
| "Events marked with a blue diamond labeled 'Field A'" | Text label + sensory cue |
| "After the beep, a 'Ready' message will appear — press Enter" | Visual fallback + sound |

---

## Applicable Techniques

**Sufficient:**
- **G96** — Provide textual identification for items referenced by sensory characteristics alone.

**Failures to check:**
- **F14** — Content identified solely by shape or location.
- **F26** — Graphical symbols used to convey information without text alternatives.

---

## How to Apply This Skill

When reviewing UI instructions, labels, tooltips, error messages, or onboarding text:

1. **Find every instruction** that references a UI element.
2. **Check if the reference is purely sensory** — color, shape, size, location, or sound only.
3. **If purely sensory → add a text label** that uniquely identifies the element without requiring sensory perception.
4. **Do not remove** sensory cues — they help sighted and cognitive-accessibility users. Just ensure they are not the *only* identifier.

### Quick Audit Checklist

- [ ] No instruction says "the red button" without also naming the button.
- [ ] No instruction says "the icon on the left/right/top/bottom" without naming the icon.
- [ ] No required-field indicator relies on color alone (must include `*`, `required`, or equivalent text).
- [ ] No instruction references a shape (round, square, arrow) without a text label.
- [ ] No audio cue is the sole signal for an action — a visual/textual fallback exists.
- [ ] No instruction references position words (above, below, beside) as the sole identifier.

---

## Power Platform / React Specific Guidance

### Power Apps (Canvas & Model-Driven)

- Form field labels must explicitly mark required fields with text (e.g., append `*` or `(required)`) — do not rely on the red border alone.
- Icon buttons must have a `Tooltip` **and** an `AccessibleLabel` that names the action, not just describes the icon appearance.
- Use `aria-label` or `aria-labelledby` on custom components that reference position or color in their visual design.

### React / PCF Components

```tsx
// BAD — relies on color alone
<span style={{ color: 'red' }}>*</span>

// GOOD — color + text role
<span style={{ color: 'red' }} aria-hidden="true">*</span>
<span className="sr-only">Required</span>
```

```tsx
// BAD — shape/location only
<button aria-label="round button on the right" />

// GOOD — descriptive action label
<button aria-label="Submit form" />
```

### Error / Validation Messages

Always pair inline validation styling with explicit text:

```tsx
// BAD
<input style={{ border: '2px solid red' }} />

// GOOD
<input
  style={{ border: '2px solid red' }}
  aria-invalid="true"
  aria-describedby="email-error"
/>
<span id="email-error" role="alert">Email address is required.</span>
```

---

## Related Criteria

- **1.4.1 Use of Color** — Color must not be the only visual means of conveying information (overlaps with color-only references here).
- **1.1.1 Non-text Content** — Images and icons must have text alternatives.
- **2.4.6 Headings and Labels** — Labels must be descriptive enough to identify their purpose without sensory cues.
