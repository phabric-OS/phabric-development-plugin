---
name: 2-4-7-focus-visible
description: Any keyboard operable user interface has a mode where the keyboard focus indicator is visible on all interactive elements.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# WCAG 2.2 — Success Criterion 2.4.7: Focus Visible (Level AA)

## What This Criterion Requires

Any keyboard-operable user interface must have **at least one mode** in which the keyboard focus indicator is **visible** on all interactive elements receiving focus.

Focus indicators must not be removed or hidden by author styles. The indicator must be present when the user navigates via keyboard — it does not need to appear during mouse interaction (`:focus-visible` vs `:focus` is acceptable).

> **Note:** SC 2.4.7 only requires that focus is *visible* — it does not specify the size or contrast of the indicator. Those stronger requirements are in SC 2.4.11 (not obscured), 2.4.12 (fully visible), and 2.4.13 (focus appearance — AAA).

---

## Intent

Keyboard users must know which element currently has focus so they know where their input will go. Without a visible focus indicator, sighted keyboard users cannot operate the interface — they cannot tell which button they are about to activate or which link they are about to follow.

---

## Benefits

| User Group | How They Benefit |
|---|---|
| Keyboard-only users | See which element will receive their next keystroke |
| Switch access / scanning users | Confirm the current scan position |
| Cognitive / attention disabilities | Visible indicator helps maintain focus tracking |
| Low vision users | Visible indicator (with sufficient size/contrast per 2.4.13) aids orientation |

---

## Pass / Fail Examples

### Failures (F55, F78)

```css
/* FAIL F55 — removes all focus indicators globally */
* { outline: none; }
*:focus { outline: none; }

/* FAIL F78 — makes focus indicator invisible (white on white) */
:focus { outline: 1px solid white; }

/* FAIL — removes outline with no replacement */
button:focus { outline: 0; }
a:focus { outline: none; }
input:focus { outline: none; }
```

### Passes

```css
/* PASS — browser default focus indicator preserved */
/* (no outline removal rules) */

/* PASS — custom focus indicator replaces browser default */
:focus-visible {
  outline: 3px solid #005fcc;
  outline-offset: 2px;
}

/* PASS — different style per element type */
button:focus-visible {
  outline: 3px solid #005fcc;
  border-radius: 4px;
}

a:focus-visible {
  outline: 2px solid #005fcc;
  outline-offset: 1px;
}
```

---

## The `:focus` vs `:focus-visible` Distinction

| Selector | When Applied |
|---|---|
| `:focus` | Whenever element has focus (keyboard AND mouse/touch) |
| `:focus-visible` | Only when browser determines focus should be visibly shown (typically keyboard navigation only) |

Using `:focus-visible` is the modern approach — it avoids showing focus rings on click while preserving them for keyboard users. Always pair with a `:focus` fallback for browsers without `:focus-visible` support, or use the `focus-visible` polyfill.

```css
/* Modern approach — keyboard focus only */
:focus-visible {
  outline: 3px solid #005fcc;
  outline-offset: 2px;
}

/* Remove default only when :focus-visible is supported */
:focus:not(:focus-visible) {
  outline: none;
}
```

---

## Applicable Techniques

**Sufficient:**
- **G165** — Using the default focus indicator of the platform so that high-contrast mode still works.
- **G195** — Using an author-supplied, visible focus indicator.
- **C15** — Using CSS to change the presentation of a user interface component when it receives focus.
- **C45** — Using CSS `:focus-visible` to provide keyboard focus indication.
- **SCR31** — Using script to change the background color or border of the element with focus.

**Failures:**
- **F55** — Using script to remove focus when it is received (`.blur()` on focus events).
- **F78** — Styling focus indicators in ways that make them invisible.

---

## How to Apply This Skill

1. **Search for outline removal** — grep for `outline: none`, `outline: 0`, `outline: none !important`.
2. **Tab through the page** — every focused element must show a visible indicator.
3. **Check custom components** — custom buttons, cards, and interactive divs often lose browser defaults.
4. **Check all states** — links, buttons, inputs, selects, textareas, custom controls.
5. **Verify high-contrast mode** — in Windows high-contrast mode, the browser default outline still works; custom CSS outlines may need to be preserved.

### Quick Audit Checklist

- [ ] No global `outline: none` or `outline: 0` rules.
- [ ] Every interactive element shows a focus indicator when tabbed to.
- [ ] Custom interactive components (`div[role="button"]`, `span[tabindex="0"]`) show focus indicators.
- [ ] Focus indicator is not the same color as the background (i.e., not invisible).
- [ ] `:focus-visible` used instead of `:focus` for styling (prevents mouse-click rings).
- [ ] Focus indicator appears in Windows High Contrast Mode.
- [ ] `.blur()` is not called in `onfocus` / `onFocus` handlers (F55).
- [ ] Fluent UI or other component library focus overrides are not removing indicators.

---

## Power Platform / React Specific Guidance

### Global Reset — Common Problem

```css
/* FAIL — common in CSS resets and Tailwind base styles */
*, *::before, *::after {
  outline: none;    /* removes ALL focus indicators */
}

/* FIX — restore focus-visible indicator after reset */
:focus-visible {
  outline: 3px solid #005fcc;
  outline-offset: 2px;
}
```

### Tailwind CSS

```html
<!-- FAIL — Tailwind's outline-none removes focus -->
<button class="outline-none">Submit</button>

<!-- PASS — use focus-visible utility instead -->
<button class="focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
  Submit
</button>
```

### Fluent UI

Fluent UI components have built-in focus indicators. Common breakage patterns:

```tsx
// FAIL — CSS override removes Fluent focus ring
.fui-Button:focus { outline: none; }

// PASS — customize using Fluent focus token, not removal
import { makeStyles, tokens } from '@fluentui/react-components';
const useStyles = makeStyles({
  root: {
    ':focus-visible': {
      outlineColor: tokens.colorBrandForeground1,
    },
  },
});
```

### PCF Components

```css
/* PCF component CSS — never remove focus */
.pcf-root *:focus-visible {
  outline: 3px solid #005fcc;
  outline-offset: 2px;
}
```

### Power Apps Canvas Apps

- Canvas Apps have a platform-managed focus indicator — **FocusedBorderColor** property controls the focus ring color.
- Set **FocusedBorderColor** to a high-contrast value (e.g., `#005fcc`) on all interactive controls.
- Set **FocusedBorderThickness** to at least 2–3px for visibility.
- Never set `FocusedBorderColor` to match the control's background color.

### Power Pages

Add a global focus style to the Power Pages theme CSS file:

```css
/* Power Pages theme override */
*:focus-visible {
  outline: 3px solid #005fcc !important;
  outline-offset: 2px !important;
}
```

---

## Related Criteria

- **2.4.11 Focus Not Obscured (Minimum) (AA)** — Focused element must not be entirely hidden by sticky headers/footers.
- **2.4.13 Focus Appearance (AAA)** — Focus indicator must meet specific area (2px perimeter) and contrast (3:1 change) requirements.
- **2.1.1 Keyboard (A)** — All functionality must be keyboard accessible; 2.4.7 ensures keyboard users can see where they are.
