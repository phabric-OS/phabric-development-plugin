---
name: 2-4-13-focus-appearance
description: Keyboard focus indicators meet minimum area (2px perimeter of unfocused component) and contrast (3:1 change between focused and unfocused states) requirements. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.13: Focus Appearance (Level AAA)

## What This Criterion Requires

The keyboard focus indicator must meet **two requirements simultaneously**:

### 1. Area Requirement
The focus indicator must enclose an area **at least as large as the area of a 2 CSS pixel thick perimeter** of the unfocused component.

For a **90×30px button**: minimum focus area = `(90×2) + (30×2) + (2×2) + (2×2) = 248px²`... simplified: perimeter of unfocused component × 2px thickness.

The simplest approach: a **solid 2px outline** around the unfocused component always meets the area requirement.

### 2. Contrast Requirement
The focus indicator pixels must have a **contrast ratio of at least 3:1** between the **focused state** and the **unfocused state** of the same pixels.

This measures the **change in contrast** (focused vs. unfocused pixels) — not the contrast between the indicator and the background.

**Important:** Only the portion of the focus indicator that meets 3:1 contrast counts toward the area requirement.

---

## Intent

SC 2.4.7 (Level AA) only requires that focus is visible — it does not define minimum size or contrast. SC 2.4.13 establishes concrete thresholds so that the focus indicator is not only present but **reliably perceivable** for users with low vision, attention difficulties, or who rely heavily on keyboard navigation.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Low vision | Minimum size and contrast ensure the indicator is detectable |
| Attention / executive function | Large, high-contrast indicator easier to find when focus moves |
| Keyboard-only users | Confident identification of the focused component |
| Screen magnifier users | Indicator large enough to remain visible at high zoom levels |

---

## The Two Requirements Explained

### Area — What Counts

The focus indicator must cover an area ≥ the area of a 2px ring around the unfocused component.

| Shape | Simplest Compliant Approach |
|---|---|
| Rectangular button | 2px solid `outline` around the button |
| Circular radio button | 2px solid `outline` following the circle |
| Input field | 2px solid `outline` around the input boundary |
| Multi-line link | Treat as a single-line element for minimum area calculation |

An **offset outline** is fine as long as the outline area itself meets the minimum.

### Contrast — What Is Measured

Measure the **same pixels** in focused vs. unfocused states:

| Indicator Type | What to Compare |
|---|---|
| Outline | Pixels where outline appears (focused) vs. same pixels without outline (unfocused) |
| Background color change | Background pixels in focused state vs. same pixels in unfocused state |
| Border color change | Border pixels focused vs. same pixels unfocused |
| Inset indicator | Inner border pixels focused vs. same pixels unfocused |

**Gradients:** Only the portion of gradient pixels that exceed 3:1 contrast change count toward area.

---

## Exceptions

1. The user agent determines the focus indicator appearance **and** the author has not modified it.
2. The author has not modified the focus indicator **or** the background of the focused component.

In practice: if you touch focus styles with CSS, you own the full SC 2.4.13 requirement.

---

## Pass / Fail Examples

### Failures

```css
/* FAIL — outline too thin (1px may not meet area on small components) */
:focus-visible { outline: 1px solid #005fcc; }

/* FAIL — outline color too similar to background (insufficient contrast change) */
:focus-visible { outline: 2px solid #a0b0c0; }  /* light blue on white background — may fail 3:1 change */

/* FAIL F78 — indicator removed entirely */
:focus-visible { outline: none; }

/* FAIL F55 — focus removed via script */
element.addEventListener('focus', () => element.blur());
```

### Passes

```css
/* PASS — 2px solid outline with sufficient contrast change */
:focus-visible {
  outline: 2px solid #005fcc;   /* dark blue on white: verify 3:1 change from unfocused state */
  outline-offset: 2px;
}

/* PASS — 3px outline (exceeds minimum area) */
:focus-visible {
  outline: 3px solid #000000;
  outline-offset: 2px;
}

/* PASS — two-color indicator (C40) */
:focus-visible {
  outline: 3px solid #000000;    /* outer dark ring */
  box-shadow: 0 0 0 1px #ffffff; /* inner white ring — ensures visibility on any bg */
}

/* PASS — inset focus indicator within the component */
button:focus-visible {
  /* When outline is inside, it contrasts against the button background */
  outline: 2px solid #000000;
  outline-offset: -4px;   /* inset */
}
```

---

## Applicable Techniques

**Sufficient:**
- **G195** — Using an author-supplied, visible focus indicator that meets size and contrast requirements.
- **C40** — Creating a two-color focus indicator to ensure sufficient contrast (dark ring + light ring).
- **C41** — Creating a strong focus indicator within the component (inset, contrasting with component background).

**Failures:**
- **F55** — Using script to remove focus (`.blur()` on focus events).
- **F78** — Styling the focus indicator to be invisible or below minimum contrast/size.

---

## How to Apply This Skill

AAA level — apply for full conformance or when the audience includes users with low vision.

1. **Verify outline thickness** — 2px solid outline is the minimum; 3px recommended.
2. **Measure contrast change** — compare the focused pixels vs. the same pixels in unfocused state using a contrast checker.
3. **Verify area** — for non-standard focus shapes, calculate perimeter area manually.
4. **Check all interactive element types** — links, buttons, inputs, checkboxes, radios, selects, custom controls.
5. **Test in Windows High Contrast Mode** — the two-color technique (C40) is particularly robust here.

### Quick Audit Checklist

- [ ] All focus indicators are ≥ 2px thick (outline or equivalent).
- [ ] Focus indicator pixels have ≥ 3:1 contrast change between focused and unfocused states.
- [ ] No `outline: none` or `outline: 0` without a compliant replacement.
- [ ] Two-color technique used where background color is unknown or variable.
- [ ] Focus indicators tested on all interactive element types.
- [ ] Focus indicator visible in Windows High Contrast Mode.
- [ ] Inset focus indicators contrast ≥ 3:1 against the component's own background.
- [ ] Custom component focus styles match or exceed native element focus indicator quality.

---

## Power Platform / React Specific Guidance

### Recommended Global Focus Style

```css
/* Meets both SC 2.4.7 (AA) and SC 2.4.13 (AAA) */
:focus-visible {
  outline: 3px solid #005fcc;   /* blue on white: verify 3:1 contrast change */
  outline-offset: 2px;
  border-radius: 2px;
}

/* Two-color variant for unknown backgrounds */
:focus-visible {
  outline: 3px solid #005fcc;
  box-shadow: 0 0 0 5px #ffffff;  /* white halo pushes dark ring off any dark bg */
  outline-offset: 2px;
}
```

### Verifying Contrast Change

The "same pixels" comparison:
- **Unfocused button** — the pixels where the outline will appear = the button background color or the page background.
- **Focused button** — those same pixels now show the outline color.
- Calculate contrast between the outline color and the background at that location.

```
Outline: #005fcc (dark blue) on white page background (#ffffff)
Contrast: #005fcc vs #ffffff = ~5.9:1 ✓ passes 3:1 change requirement
```

### Fluent UI — Verify Custom Themes

```tsx
import { makeStyles, tokens } from '@fluentui/react-components';

// Fluent focus tokens — ensure they meet 3:1 on your theme background
const styles = makeStyles({
  button: {
    ':focus-visible': {
      outlineColor: tokens.colorBrandStroke1,  // verify this against page background
      outlineWidth: '2px',
      outlineStyle: 'solid',
      outlineOffset: '2px',
    },
  },
});
```

### Inset Focus Indicator (Inside Component)

Useful when the component background color is known:

```css
/* Button with blue background — inset white ring contrasts 21:1 */
.btn-primary:focus-visible {
  outline: 3px solid #ffffff;
  outline-offset: -5px;   /* insets the outline */
  /* Contrast change: white #fff vs blue #0052a3 background = ~7:1 ✓ */
}
```

### Power Apps Canvas Apps

- **FocusedBorderColor** controls the focus ring color — set to a value with ≥ 3:1 contrast change from the control's unfocused border/background.
- **FocusedBorderThickness** — set to at least 3 for AAA compliance.
- Canvas Apps use platform rendering; verify in the actual published app at 100% scale.

### Power Pages

```css
/* Power Pages global focus — apply in theme CSS */
*:focus-visible {
  outline: 3px solid #003b8e !important;   /* dark brand blue */
  outline-offset: 3px !important;
  box-shadow: 0 0 0 5px rgba(255,255,255,0.8) !important; /* white halo for any bg */
}
```

---

## Related Criteria

- **2.4.7 Focus Visible (AA)** — Baseline: focus must be visible. 2.4.13 specifies how visible.
- **2.4.11 Focus Not Obscured (Minimum) (AA)** — Focus must not be entirely covered. Size requirements here are irrelevant if focus is hidden.
- **2.4.12 Focus Not Obscured (Enhanced) (AAA)** — No part of focus indicator can be covered — pairs with 2.4.13's size requirement.
- **1.4.11 Non-text Contrast (AA)** — Focus indicators are UI component visual indicators and must meet 3:1 against adjacent colors.
