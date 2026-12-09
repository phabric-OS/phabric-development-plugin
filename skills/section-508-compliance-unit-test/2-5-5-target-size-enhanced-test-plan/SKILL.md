---
name: 2-5-5-target-size-enhanced-test-plan
description: Unit test plan for WCAG 2.2 SC 2.5.5 Target Size (Enhanced) — verify all pointer input targets are at least 44×44 CSS pixels. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.5.5: Target Size (Enhanced) (Level AAA)

## Test Objective

Verify that every interactive pointer target (buttons, links, inputs, checkboxes, radio buttons, icon controls) has a clickable/tappable area of at least 44×44 CSS pixels, with inline text links being the only exempted category.

## Skill Reference

→ [`skills/section-508-compliance/2-5-5-target-size-enhanced/SKILL.md`](../section-508-compliance/2-5-5-target-size-enhanced/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed at 100% browser zoom; tested on a 1920×1080 desktop viewport and a 390px mobile viewport |
| Tools — Automated | axe-core 4.x with AAA rules enabled (`target-size`); browser DevTools element sizing |
| Tools — Screen Reader | Not primary for this criterion |
| Tools — Visual | Browser DevTools (Chrome/Edge) computed layout; CSS pixel ruler; DevTools device emulation |
| Test data | All interactive element types: standard buttons, icon-only buttons, checkboxes, radio buttons, select dropdowns, nav links, icon action buttons in data grids |

---

## Test Cases

### TC-1: Standard Buttons Are At Least 44×44 CSS Pixels

**Method:** Automated + Manual  
**Platform:** All / Power Pages / PCF

**Steps:**
1. Query all `<button>` elements: `document.querySelectorAll('button')`.
2. For each button, call `getBoundingClientRect()` and log `width` and `height`.
3. Flag any button where `width < 44 || height < 44`.
4. Also check `padding` — the clickable area includes padding; verify computed `height` including padding is ≥ 44px.

**Pass Criteria:**
- All button elements have computed width ≥ 44px and height ≥ 44px.

**Fail Criteria:**
- Any button has width < 44px or height < 44px.
- Buttons rendered as 32×32px "small" variants fail the enhanced criterion.

---

### TC-2: Icon-Only Buttons Are At Least 44×44 CSS Pixels

**Method:** Manual  
**Platform:** PCF / Model-Driven / Power Pages / Fluent UI Components

**Steps:**
1. Identify all icon-only buttons (command bar icons, toolbar icons, grid row action icons).
2. Using DevTools, inspect each icon button's `getBoundingClientRect()`.
3. Verify computed width and height are both ≥ 44px including any padding.
4. Check Fluent UI compact/small icon button variants specifically.

**Pass Criteria:**
- All icon-only buttons have a pointer target area ≥ 44×44 CSS pixels.

**Fail Criteria:**
- Icon button renders at 24×24px or 32×32px with no padding extending the target to 44×44.
- The icon SVG is 16×16 inside a 32×32 button — button size fails even though the icon is small.

---

### TC-3: Checkboxes and Radio Buttons Have 44×44 Minimum Touch Target

**Method:** Manual  
**Platform:** All / Power Pages / Canvas App

**Steps:**
1. Identify all checkboxes and radio buttons on the page.
2. Measure the clickable target area using DevTools (the `<input>` + `<label>` combined clickable area).
3. Verify the label or the associated wrapper provides a ≥ 44×44 CSS pixel touch target.
4. Test on a mobile viewport (390px width).

**Pass Criteria:**
- Checkbox/radio with associated `<label>` provides a combined tap target ≥ 44×44.
- The `<label>` element's height and width, when measured, meets or exceeds 44px in at least one dimension, with padding providing the other.

**Fail Criteria:**
- `<input type="checkbox">` is 13×13 with no expanded label click target.
- Custom-styled checkbox component has a 20×20 hit area.

---

### TC-4: Navigation Links Have 44×44 Minimum Target

**Method:** Manual  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Inspect the primary and secondary navigation links.
2. Measure each nav link's `getBoundingClientRect()` height and width.
3. Verify each link's full clickable area (including padding) is ≥ 44×44 CSS pixels.
4. Test at mobile viewport widths where nav items may be condensed.

**Pass Criteria:**
- All navigation links have a pointer target ≥ 44×44 CSS pixels.
- Mobile nav items retain ≥ 44px height after responsive layout changes.

**Fail Criteria:**
- Horizontal nav bar items have height < 44px (common in compact navigation themes).
- Mobile menu items collapse to 36px height.

---

### TC-5: Data Grid Row Action Buttons Are At Least 44×44 CSS Pixels

**Method:** Manual  
**Platform:** PCF Grid / Model-Driven / Power Pages Entity List

**Steps:**
1. Load a page with a data grid containing per-row action buttons (Edit, Delete, View).
2. Measure each row action button's target area via DevTools.
3. Verify each button's height and width are ≥ 44×44 CSS pixels.
4. If row height is less than 44px, verify buttons have adequate padding or spacing to reach the 44px target.

**Pass Criteria:**
- All grid row action buttons have a pointer target area ≥ 44×44 CSS pixels.

**Fail Criteria:**
- Grid row action icon buttons are 24×24 or 32×32 with no padding extending to 44×44.
- Grid row height is 32px making 44×44 targets geometrically impossible without design changes.

---

## Automated Test Pattern

```tsx
// axe-core AAA target-size check — 2.5.5 Target Size Enhanced
import { axe } from 'jest-axe';
import { render } from '@testing-library/react';
import { ActionBar } from './ActionBar';

it('passes axe target-size AAA check for SC 2.5.5', async () => {
  const { container } = render(<ActionBar />);
  const results = await axe(container, {
    runOnly: {
      type: 'tag',
      values: ['wcag22aaa', 'best-practice']
    },
    rules: { 'target-size': { enabled: true } }
  });
  expect(results).toHaveNoViolations();
});

it('all buttons have computed height and width >= 44px', () => {
  const { container } = render(<ActionBar />);
  const buttons = container.querySelectorAll('button');
  buttons.forEach(button => {
    const rect = button.getBoundingClientRect();
    expect(rect.width).toBeGreaterThanOrEqual(44);
    expect(rect.height).toBeGreaterThanOrEqual(44);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Standard Buttons Are ≥ 44×44 CSS Pixels | Automated + Manual | [ ] | [ ] |
| TC-2 | Icon-Only Buttons Are ≥ 44×44 CSS Pixels | Manual | [ ] | [ ] |
| TC-3 | Checkboxes/Radio Buttons Have 44×44 Target | Manual | [ ] | [ ] |
| TC-4 | Navigation Links Have 44×44 Minimum Target | Manual | [ ] | [ ] |
| TC-5 | Data Grid Row Action Buttons Are ≥ 44×44 | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App default button height is 32px. Increase button height to minimum 44px via the control's Height property. Set a design system default: all button controls use `Height = 44` as a base.
- **Model-Driven / Power Pages:** Fluent UI command bar buttons (32px height) and grid action column icon buttons (24×24px) do not meet the 44×44 enhanced requirement. Apply CSS overrides: `.ms-CommandBar-Item { min-height: 44px; }` and `.ms-Button--icon { width: 44px; height: 44px; }`.
- **PCF / React:** PCF grid components using Fluent UI DetailsList action column render 24×24px icon buttons. Override the column `minWidth` and apply `padding` to button containers to achieve a 44×44 touch target area without enlarging the icon itself.

---

## Remediation on Failure

- Apply `min-width: 44px; min-height: 44px; padding: 10px;` to all interactive elements via the design system's base component tokens; document this as a non-negotiable minimum in the design system guide (Technique G223).
- For icon-only buttons that cannot be visually enlarged (e.g., inline grid actions), use CSS padding to expand the clickable area without changing the visual icon size: `button { padding: 10px; }` around a 24×24 icon results in a 44×44 target (Technique G223).
- Increase Canvas App control sizes to 44px height minimum across all screen templates; create a Canvas App custom theme with these as default property values (Power Platform: Canvas App control sizing).
- Apply `touch-action: manipulation` to interactive elements to prevent double-tap delays on mobile without reducing target size (supporting technique for mobile usability).
