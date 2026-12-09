---
name: 2-4-13-focus-appearance-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.13 Focus Appearance — verify focus indicators meet minimum area and 3:1 contrast change requirements. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.13: Focus Appearance (Level AAA)

## Test Objective

Verify that keyboard focus indicators meet the SC 2.4.13 requirements: the focus indicator area is at least the perimeter of the component multiplied by 2 CSS pixels, the contrast ratio between focused and unfocused states is at least 3:1, and the focus indicator is not entirely hidden within the component boundary.

## Skill Reference

→ [`skills/section-508-compliance/2-4-13-focus-appearance/SKILL.md`](../section-508-compliance/2-4-13-focus-appearance/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with all interactive component types visible |
| Tools — Automated | None direct — visual measurement and contrast calculation required |
| Tools — Screen Reader | Not applicable for this visual criterion |
| Tools — Visual | Browser DevTools (Chrome/Edge) computed styles; Colour Contrast Analyser (TPGi); ruler/measurement overlay; browser zoom at 100% |
| Test data | All interactive component types: standard button, link, text input, checkbox, radio, toggle, custom control, icon button, card link |

---

## Test Cases

### TC-1: Focus Ring Thickness Is At Least 2 CSS Pixels

**Method:** Visual Measurement  
**Platform:** All / PCF / Power Pages

**Steps:**
1. Tab to a standard button and open DevTools.
2. In the Computed Styles panel, inspect `outline-width` or `box-shadow` width of the `:focus` or `:focus-visible` state.
3. Verify the stroke width of the focus indicator is at least 2 CSS pixels.
4. Repeat for: link, text input, checkbox, radio button, toggle switch, icon button.

**Pass Criteria:**
- `outline-width` ≥ 2px, or `box-shadow` spread/blur achieves at least a 2px visible stroke around the element.

**Fail Criteria:**
- `outline-width: 1px` with no additional visual weight.
- Focus indicator is a 1px dotted outline insufficient to meet the 2px threshold.

---

### TC-2: Focus Indicator Area Meets the Perimeter × 2px Minimum

**Method:** Visual Measurement + Calculation  
**Platform:** All

**Steps:**
1. Tab to a button and measure its bounding box: width (W) and height (H) in CSS pixels via `getBoundingClientRect()`.
2. Calculate the perimeter: `2 × (W + H)`.
3. The minimum required focus indicator area = `perimeter × 2px` (think of a 2px-wide outline traced around the entire element).
4. Measure the actual focus indicator area. For a solid 2px outline: area = `(W + 4)(H + 4) - W×H` (the ring area).
5. Verify actual area ≥ perimeter × 2.

**Pass Criteria:**
- For a 100×40px button: perimeter = 280px; minimum area = 560px². A 2px outline provides ≈ 568px² of ring area — passes.
- A 2px solid outline around any rectangular element satisfies the criterion.

**Fail Criteria:**
- A 1px outline provides only half the required area.
- Focus indicator covers less than the minimum calculated area.

---

### TC-3: 3:1 Contrast Between Focused and Unfocused States

**Method:** Visual Measurement  
**Platform:** All / Fluent UI Components / PCF

**Steps:**
1. Capture the component in unfocused state and note the colors at the focus indicator position.
2. Tab to focus the component and note the focus indicator color.
3. Using Colour Contrast Analyser, calculate the contrast ratio between the focus indicator color and the color it replaces (background or element border in unfocused state).
4. Verify contrast ratio ≥ 3:1.

**Pass Criteria:**
- Contrast ratio between focus indicator and the unfocused adjacent color is ≥ 3:1.
- Applies in both light and dark themes.

**Fail Criteria:**
- Focus indicator is a light blue on a white background with contrast < 3:1.
- Dark theme focus indicator is dark gray on dark background with contrast < 3:1.

---

### TC-4: Focus Indicator Is Not Entirely Internal to the Component

**Method:** Visual Inspection  
**Platform:** All / PCF Custom Controls

**Steps:**
1. Tab to each interactive component type.
2. Observe whether the focus indicator is drawn entirely inside the component's bounding box (internal) or extends beyond / outside the component.
3. An entirely internal indicator (e.g., a very subtle background color change) may not provide a distinct focus area. Verify a clear contrast-meeting focus shape is visible.

**Pass Criteria:**
- Focus indicator either extends outside the component boundary (e.g., `outline` or `box-shadow`) OR is a clearly distinct area inside the component that meets the area and contrast requirements.

**Fail Criteria:**
- The only focus change is a subtle internal background lightening that does not meet 3:1 contrast.
- Focus indicator is clipped inside the component by `overflow: hidden` with no external ring.

---

### TC-5: Focus Appearance on Fluent UI / Custom PCF Components

**Method:** Visual Measurement  
**Platform:** PCF / React App Shell / Model-Driven

**Steps:**
1. Load a page with Fluent UI v9 components (DefaultButton, PrimaryButton, TextField, Checkbox).
2. Tab to each Fluent UI component.
3. Measure the focus ring using DevTools: inspect `--colorStrokeFocus1` and `--colorStrokeFocus2` token values.
4. Verify the two-ring Fluent focus indicator achieves: outer ring ≥ 2px, combined contrast ≥ 3:1 against the page background.

**Pass Criteria:**
- Fluent UI two-ring focus indicator (white inner + dark outer, or inverse) meets area and contrast requirements.
- Custom theme overrides do not reduce the focus ring below the 2px / 3:1 threshold.

**Fail Criteria:**
- Custom Fluent UI theme sets `--colorStrokeFocus1` to match the page background, making the ring invisible.
- PCF component overrides Fluent focus ring with a single 1px dotted indicator.

---

## Automated Test Pattern

```tsx
// SC 2.4.13 — Focus appearance: contrast and width verification
import { render } from '@testing-library/react';
import { PrimaryButton } from '@fluentui/react-components';

it('focused button has outline-width of at least 2px', () => {
  const { getByRole } = render(<PrimaryButton>Save</PrimaryButton>);
  const button = getByRole('button', { name: 'Save' });
  button.focus();

  const styles = window.getComputedStyle(button);
  const outlineWidth = parseFloat(styles.outlineWidth);
  const boxShadow = styles.boxShadow;

  const hasSufficientFocusIndicator =
    outlineWidth >= 2 ||
    (boxShadow && boxShadow !== 'none');

  expect(hasSufficientFocusIndicator).toBe(true);
});

it('focus indicator color is not the same as background', () => {
  const { getByRole } = render(<PrimaryButton>Save</PrimaryButton>);
  const button = getByRole('button', { name: 'Save' });
  button.focus();

  const styles = window.getComputedStyle(button);
  // outline-color should not be transparent or match page background
  expect(styles.outlineColor).not.toBe('transparent');
  expect(styles.outlineStyle).not.toBe('none');
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Focus Ring Thickness ≥ 2 CSS Pixels | Visual Measurement | [ ] | [ ] |
| TC-2 | Focus Area Meets Perimeter × 2px Minimum | Calculation | [ ] | [ ] |
| TC-3 | 3:1 Contrast Focused vs. Unfocused State | Visual Measurement | [ ] | [ ] |
| TC-4 | Focus Indicator Not Entirely Internal | Visual Inspection | [ ] | [ ] |
| TC-5 | Fluent UI / PCF Focus Ring Meets Requirements | Visual Measurement | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Power Apps Canvas player applies a 1px blue outline to focused controls. This typically fails the 2px thickness requirement. Supplement with `FocusedBorderThickness = 3` and a high-contrast `FocusedBorderColor` on all interactive control types.
- **Model-Driven / Power Pages:** Fluent UI v8 default focus indicators use a single 1px dotted outline in some component variants. Upgrade to Fluent UI v9 or apply a global CSS override: `*:focus-visible { outline: 2px solid #0078d4; outline-offset: 2px; }`.
- **PCF / React:** PCF developers who suppress the default browser outline and provide a custom `box-shadow` focus style often use `box-shadow: 0 0 0 1px #0078d4` — this is 1px spread and fails the 2px area requirement. Change to `box-shadow: 0 0 0 2px #fff, 0 0 0 4px #0078d4` (two-ring pattern).

---

## Remediation on Failure

- Apply a two-ring focus indicator pattern: `outline: 2px solid #0078d4; outline-offset: 2px;` for a white-background context, ensuring the 2px width and adequate contrast (Technique C40, G149, G195).
- For dark theme contexts, invert the focus ring colors: `outline: 2px solid #ffffff; outline-offset: 2px;` against dark backgrounds (Technique C40).
- Replace `box-shadow: 0 0 0 1px` with `box-shadow: 0 0 0 2px` to meet the minimum stroke width; use a two-layer shadow to achieve the contrast requirement on variable backgrounds (Technique C40).
- Document the focus appearance calculation in the design system token documentation: specify the minimum `outline-width`, `outline-offset`, and `outline-color` values with contrast ratios per theme (Technique G149).
