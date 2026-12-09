---
name: 1-4-11-non-text-contrast-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.11 Non-text Contrast — verify that UI component boundaries and graphical objects have at least 3:1 contrast ratio against adjacent colors. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.11: Non-text Contrast (Level AA)

## Test Objective

The visual boundaries of user interface components (input borders, button outlines, checkbox/radio outlines, focus indicators) and informational graphical objects (icons, chart data markers, line graph lines) must have a contrast ratio of at least 3:1 against adjacent colors. This ensures sighted users with low vision can perceive interactive element boundaries and graphical information.

## Skill Reference

→ [`skills/section-508-compliance/1-4-11-non-text-contrast/SKILL.md`](../section-508-compliance/1-4-11-non-text-contrast/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with final theme applied; test all interactive control states (default, hover, focus, disabled) |
| Tools — Automated | axe-core 4.x (`color-contrast` rule has limited coverage for non-text elements — primarily manual) |
| Tools — Screen Reader | Not required for this criterion |
| Tools — Visual | Colour Contrast Analyser (TPGi) — eyedropper; Chrome DevTools computed styles |
| Test data | Pages with: form inputs (text fields, selects, checkboxes, radio buttons, sliders), buttons, icons used as informational content, charts and graphs, focus ring visibility |

---

## Test Cases

### TC-1: Form Input Borders Meet 3:1 Contrast Against Background

**Method:** Manual — Colour Contrast Analyser
**Platform:** All / Power Pages / PCF / Canvas App

**Steps:**
1. Navigate to a form with text input fields.
2. Use the Colour Contrast Analyser eyedropper to sample the border color of a text input in its default state and the background color immediately adjacent to the border (typically the page background).
3. Record the contrast ratio; verify it meets ≥ 3:1.
4. Repeat for: focused state, error state, and disabled state.
5. Note: disabled controls are exempt from this criterion.

**Pass Criteria:**
- Input border in default state achieves ≥ 3:1 against the page background.
- Input border in error state achieves ≥ 3:1.
- Input border in focused state achieves ≥ 3:1.

**Fail Criteria:**
- Light gray input border (`#d2d0ce`) on a white background = 1.59:1 — FAIL.
- Fluent UI default text field border is `#605e5c` on white = 5.74:1 — PASS; verify themed overrides do not lighten this.

---

### TC-2: Checkbox and Radio Button Boundaries Meet 3:1 Contrast

**Method:** Manual — Colour Contrast Analyser
**Platform:** All / Power Pages / PCF

**Steps:**
1. Navigate to a form with checkboxes and radio buttons.
2. Sample the border/outline color of an unchecked checkbox and the background color inside or adjacent to the checkbox.
3. Verify ≥ 3:1 contrast ratio.
4. Check the checked state: the filled interior (checkmark or radio dot fill) against the checkbox background.
5. Verify focus indicator on checkboxes meets ≥ 3:1 (this may be covered by SC 1.4.11 for the focus ring itself).

**Pass Criteria:**
- Unchecked checkbox border achieves ≥ 3:1 against page/input background.
- Checked state fill achieves ≥ 3:1 against the checkbox background.

**Fail Criteria:**
- A checkbox with a very light gray border (`#c8c6c4`) on white = 1.72:1 — FAIL.

---

### TC-3: Standalone Icons Used for Informational Purposes Meet 3:1 Contrast

**Method:** Manual — Colour Contrast Analyser
**Platform:** All / PCF / Power Pages

**Steps:**
1. Identify all icons that convey information independently (not purely decorative): status icons, navigation icons, warning icons, category markers.
2. Sample the icon color (stroke or fill) and the background color immediately behind the icon.
3. Verify ≥ 3:1 contrast ratio.
4. Check icons in all states: default, hover, disabled (disabled icons are exempt).
5. Note: icons that are supplemental to text (e.g., an icon placed next to a text label) may be treated as decorative if the text alone conveys the information.

**Pass Criteria:**
- All informational icons (those conveying information not available elsewhere) achieve ≥ 3:1 against their background.

**Fail Criteria:**
- A light gray info icon on a white card background = 1.9:1 — FAIL.
- A warning icon in yellow (`#FFD700`) on white = 1.1:1 — FAIL.

---

### TC-4: Focus Indicators Meet 3:1 Contrast Against Adjacent Colors

**Method:** Manual — Colour Contrast Analyser + Keyboard
**Platform:** All / Power Pages / PCF

**Steps:**
1. Tab through all interactive elements using keyboard only.
2. For each visible focus indicator (focus ring, outline, highlight), sample the focus indicator color and the adjacent color (either the element background or the page background, whichever is adjacent to the focus ring).
3. Verify the focus ring/outline achieves ≥ 3:1 against the adjacent color.
4. Also verify the focus indicator is visible (SC 2.4.11/2.4.12 for visibility, but contrast is verified here).

**Pass Criteria:**
- All focus rings/outlines achieve ≥ 3:1 against adjacent colors.

**Fail Criteria:**
- A light blue focus ring (`#80c8ff`) on a white background = 1.8:1 — FAIL.
- `outline: none` removes focus indicators entirely — a separate SC 2.4.7 violation as well.

---

### TC-5: Chart and Graph Data Elements Meet 3:1 Contrast

**Method:** Manual — Colour Contrast Analyser
**Platform:** All / Power Pages / PCF

**Steps:**
1. Locate all charts and data visualizations.
2. For each data series represented by lines, bars, or points, sample the data element color against the chart background.
3. Verify ≥ 3:1 contrast for each data series marker or line.
4. Verify chart axis lines and grid lines against the chart background achieve ≥ 3:1 (if they convey information — very faint decorative grid lines may be exempt).

**Pass Criteria:**
- All chart data elements (bars, lines, points, pie segments) achieve ≥ 3:1 against the chart background.
- Chart axes achieve ≥ 3:1 against the chart background.

**Fail Criteria:**
- A light yellow bar chart series on a white background = 1.2:1 — FAIL.
- Pale grid lines on a white background used to read off data values fail 3:1.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 1.4.11 Non-text Contrast (limited automated coverage)
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import { FormPage } from './FormPage';

expect.extend(toHaveNoViolations);

it('passes axe color-contrast check including non-text elements (1.4.11)', async () => {
  const { container } = render(<FormPage />);
  const results = await axe(container, {
    rules: {
      'color-contrast': { enabled: true },
    },
  });
  // Note: axe covers some non-text contrast cases but not all.
  // Full coverage requires manual Colour Contrast Analyser testing.
  expect(results).toHaveNoViolations();
});

it('checkboxes have a visible border class applied (1.4.11)', () => {
  const { container } = render(<FormPage />);
  const checkboxes = container.querySelectorAll('input[type="checkbox"]');
  checkboxes.forEach((checkbox) => {
    // Verify checkbox has not had its border removed via inline style
    const inlineStyle = checkbox.getAttribute('style') || '';
    expect(inlineStyle).not.toContain('border: none');
    expect(inlineStyle).not.toContain('border: 0');
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Form Input Borders Meet 3:1 Contrast | Manual | [ ] | [ ] |
| TC-2 | Checkbox/Radio Button Boundaries Meet 3:1 | Manual | [ ] | [ ] |
| TC-3 | Informational Icons Meet 3:1 Contrast | Manual | [ ] | [ ] |
| TC-4 | Focus Indicators Meet 3:1 Contrast | Manual + Keyboard | [ ] | [ ] |
| TC-5 | Chart/Graph Data Elements Meet 3:1 Contrast | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App input control borders default to a very light gray that often fails the 3:1 requirement against white backgrounds. Review and adjust the `BorderColor` property of all input controls in the Canvas App theme.
- **Model-Driven / Power Pages:** Fluent UI text field default border is `#605e5c` on white = 5.74:1 — this passes. However, themed overrides, especially lighter "modern" themes, may reduce this to a failing value. Run Colour Contrast Analyser after every theme change.
- **PCF / React:** Custom PCF chart components using a default color palette (e.g., Recharts, Chart.js defaults) often include light pastel colors that fail 3:1 against white chart backgrounds. Replace default color palettes with high-contrast accessible palettes.

---

## Remediation on Failure

- Darken form input borders to at least `#767676` on white backgrounds to achieve the 3:1 threshold (technique G195); Fluent UI's border color `#605e5c` (5.74:1) is a safe baseline.
- Replace low-contrast focus indicators with a high-contrast outline (e.g., `2px solid #000` with `outline-offset: 2px`) that achieves ≥ 3:1 against both the page background and the component background (technique G195).
- For chart components, define an accessible color palette for data series that achieves ≥ 3:1 against the chart background; store approved palette hex values in a shared design token.
- For informational icons in low-contrast colors (yellows, light greens), darken the icon color or add a dark stroke/border around the icon shape to improve contrast against light backgrounds.
