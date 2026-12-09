---
name: 2-5-8-target-size-minimum-test-plan
description: Unit test plan for WCAG 2.2 SC 2.5.8 Target Size (Minimum) — verify pointer targets are at least 24×24 CSS pixels or have sufficient spacing between adjacent targets. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.5.8: Target Size (Minimum) (Level AA)

## Test Objective

Verify that all interactive pointer targets are either at least 24×24 CSS pixels in size, or that smaller targets have sufficient spacing such that a 24px-diameter circle centered on each target does not intersect another target or its 24px-diameter circle — with inline text links being exempt from this requirement.

## Skill Reference

→ [`skills/section-508-compliance/2-5-8-target-size-minimum/SKILL.md`](../section-508-compliance/2-5-8-target-size-minimum/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed at 100% browser zoom on a 1920×1080 viewport and a 390px mobile viewport |
| Tools — Automated | axe-core 4.x with AA rules (`target-size` AA check) |
| Tools — Screen Reader | Not primary for this criterion |
| Tools — Visual | Browser DevTools computed layout; CSS pixel ruler; element spacing measurement |
| Test data | All interactive element types: buttons, icon buttons, checkboxes, radio buttons, select dropdowns, nav links, inline text links, data grid row action buttons, pagination controls |

---

## Test Cases

### TC-1: Standard Interactive Elements Are At Least 24×24 CSS Pixels

**Method:** Automated + Manual  
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core with `target-size` rule enabled (AA level).
2. Query all interactive elements and log `getBoundingClientRect()` for each.
3. Flag any element where both `width < 24` AND `height < 24`.
4. For flagged elements, proceed to TC-2 to check spacing compensation.

**Pass Criteria:**
- axe reports zero `target-size` violations (AA level).
- All interactive elements have width ≥ 24px AND height ≥ 24px.

**Fail Criteria:**
- Any interactive element is smaller than 24×24 CSS pixels without spacing compensation.
- Inline text links need not be measured — they are exempt.

---

### TC-2: Targets Smaller Than 24×24 Have Sufficient Spacing

**Method:** Manual — Spacing Measurement  
**Platform:** All / PCF / Fluent UI Compact Components

**Steps:**
1. Identify any interactive element with width < 24px or height < 24px.
2. For each undersized element, draw an imaginary 24px-diameter circle centered on the element.
3. Check whether this circle intersects any adjacent interactive element or any adjacent element's 24px-diameter circle.
4. Measure the gap between adjacent targets: `gap = distance_between_target_centers - 24px` must be ≥ 0 (circles must not overlap).

**Pass Criteria:**
- For elements smaller than 24×24px, the center-to-center distance to any adjacent interactive target is ≥ 24px.
- The 24px-diameter circles of adjacent targets do not overlap.

**Fail Criteria:**
- A 16×16px icon button sits 4px from another 16×16px icon button: circles overlap (16px center distance < 24px required minimum).
- Compact toolbar with 8 icon buttons packed with 2px gaps between them — all fail.

---

### TC-3: Data Grid Row Action Buttons Meet 24×24 or Spacing Requirement

**Method:** Manual  
**Platform:** PCF Grid / Model-Driven / Power Pages Entity List

**Steps:**
1. Load a data grid with per-row action buttons.
2. Measure each action button's target area via DevTools.
3. If row height forces buttons below 24px height, measure inter-button spacing.
4. Verify each button meets 24×24 OR spacing compensation requirement.

**Pass Criteria:**
- All grid row action buttons have at least 24×24 CSS pixel target size.
- OR adjacent action buttons in a row have spacing ensuring 24px circles do not intersect.

**Fail Criteria:**
- Grid row action icons are 16×16 with no padding and only 2px gap between them; circles overlap.
- Row height is 28px making a 24px height achievable but width is only 20px — fails on width.

---

### TC-4: Pagination Controls Meet 24×24 Minimum

**Method:** Manual  
**Platform:** Power Pages / PCF Grid / Model-Driven

**Steps:**
1. Load a page with pagination controls (First, Previous, page numbers, Next, Last).
2. Measure each pagination button's `getBoundingClientRect()`.
3. Verify each pagination element has width ≥ 24px and height ≥ 24px.
4. If page number buttons are smaller (e.g., "1", "2", "3" as compact inline buttons), verify spacing compensation.

**Pass Criteria:**
- All pagination controls meet 24×24 target size or spacing criteria.

**Fail Criteria:**
- Page number buttons are 20×20 with 1px gaps; 24px circles overlap adjacent page numbers.
- Previous/Next arrow buttons are 16px icons with no padding.

---

### TC-5: Mobile Viewport Does Not Shrink Targets Below 24×24

**Method:** Manual — Responsive Test  
**Platform:** All / Power Pages Mobile / Canvas App

**Steps:**
1. Set browser viewport to 390px width (iPhone 14 size).
2. Re-measure all interactive elements in TC-1 through TC-4 at mobile width.
3. Verify responsive layout changes do not cause any target to fall below 24×24 CSS pixels.
4. Specifically check: hamburger menu icon, mobile search icon, card action links, footer navigation.

**Pass Criteria:**
- All interactive elements remain at or above 24×24 CSS pixels at 390px viewport width.
- Responsive layout changes increase or maintain target sizes for touch contexts.

**Fail Criteria:**
- Desktop-sized controls shrink below 24×24 when the viewport narrows to mobile widths.
- Mobile navigation items collapse to 20×20px icons.

---

## Automated Test Pattern

```tsx
// axe-core AA target-size check — 2.5.8 Target Size Minimum
import { axe } from 'jest-axe';
import { render } from '@testing-library/react';
import { DataGrid } from './DataGrid';

it('passes axe target-size AA check for SC 2.5.8', async () => {
  const { container } = render(<DataGrid rows={mockRows} />);
  const results = await axe(container, {
    runOnly: { type: 'tag', values: ['wcag22aa'] },
    rules: { 'target-size': { enabled: true } }
  });
  expect(results).toHaveNoViolations();
});

it('all action buttons in data grid are at least 24x24 CSS pixels', () => {
  const { container } = render(<DataGrid rows={mockRows} />);
  const actionButtons = container.querySelectorAll('[data-testid="row-action-btn"]');
  actionButtons.forEach(button => {
    const rect = button.getBoundingClientRect();
    const meetsSize = rect.width >= 24 && rect.height >= 24;
    // If smaller, verify spacing compensation would need manual check
    // Auto-test verifies minimum size requirement
    expect(meetsSize).toBe(true);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Interactive Elements Are ≥ 24×24 CSS Pixels | Automated + Manual | [ ] | [ ] |
| TC-2 | Targets < 24×24 Have Sufficient Spacing | Manual (Measurement) | [ ] | [ ] |
| TC-3 | Grid Row Action Buttons Meet 24×24 or Spacing | Manual | [ ] | [ ] |
| TC-4 | Pagination Controls Meet 24×24 Minimum | Manual | [ ] | [ ] |
| TC-5 | Mobile Viewport Does Not Shrink Below 24×24 | Manual (Responsive) | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Default Canvas App icon buttons and small toggle controls render at 16–20px. Set `Height` and `Width` properties to a minimum of 24 on all interactive controls; apply a global theme that enforces these minimums across all screens.
- **Model-Driven / Power Pages:** Fluent UI compact button variants (`size="small"`) produce 24px height buttons that meet the minimum but may be below 24px width for icon-only variants. Apply `min-width: 24px` via CSS override on compact button elements.
- **PCF / React:** PCF grid action column buttons using Fluent UI `IconButton` render at 24px by default in v9 (meets minimum) but were 20px in v8. Verify the Fluent UI version in use and upgrade to v9 or apply padding overrides for v8.

---

## Remediation on Failure

- Apply `min-width: 24px; min-height: 24px;` to all interactive elements as a design system base rule; for compact contexts, use padding to expand hit areas without changing visual icon size (Technique G229).
- For densely packed icon toolbars, add `gap: 4px` between buttons so that two 24×24 buttons separated by 4px have center-to-center distance of 28px — meeting the 24px circle non-overlap requirement (Technique G229).
- Replace Fluent UI v8 `IconButton` components (20px default) with Fluent UI v9 `Button` + icon slot (24px default) or apply a size override theme token (Technique G229).
- At mobile breakpoints, use CSS to increase target sizes rather than decrease them: `@media (max-width: 768px) { .action-btn { min-width: 44px; min-height: 44px; } }` — targeting SC 2.5.5 AAA on mobile where touch accuracy is more critical (Technique G229).
