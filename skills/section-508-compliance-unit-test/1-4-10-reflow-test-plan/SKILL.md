---
name: 1-4-10-reflow-test-plan
description: Unit test plan for WCAG 2.2 SC 1.4.10 Reflow — verify content does not require two-dimensional scrolling at 320 CSS pixels viewport width (equivalent to 400% zoom). Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.4.10: Reflow (Level AA)

## Test Objective

Content must reflow to a single-column layout at a viewport width of 320 CSS pixels (equivalent to a 1280px screen zoomed to 400%) without requiring horizontal scrolling to read any text or operate any functionality. Only content types that inherently require two-dimensional layout are exempt (data tables, complex maps, diagrams requiring spatial context, certain video players).

## Skill Reference

→ [`skills/section-508-compliance/1-4-10-reflow/SKILL.md`](../section-508-compliance/1-4-10-reflow/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment; accessible on a simulated or physical 320px viewport |
| Tools — Automated | axe-core 4.x (no direct rule — manual viewport test) |
| Tools — Screen Reader | Not required for this criterion |
| Tools — Visual | Chrome DevTools Device Toolbar set to 320px × 568px; or browser zoomed to 400% on a 1280px screen |
| Test data | All major page templates: homepage, dashboard, form pages, content pages, navigation, modal dialogs, sidebars, data grids |

---

## Test Cases

### TC-1: Page Content Reflows to Single Column at 320px Viewport Width

**Method:** Manual — DevTools Responsive Mode
**Platform:** All / Power Pages / PCF

**Steps:**
1. Open Chrome DevTools; activate Device Toolbar; set width to 320px and height to 568px.
2. Navigate to each major page template.
3. Verify no horizontal scroll bar appears in the main content area.
4. Scroll vertically through the entire page; confirm all text and content is fully visible.
5. Check that multi-column layouts collapse to a single column.
6. Confirm navigation menus collapse to a hamburger menu or equivalent that is accessible.

**Pass Criteria:**
- All text content is readable with vertical scrolling only at 320px viewport width.
- No horizontal scroll bar appears on the page body.
- Multi-column layouts collapse gracefully to a single column.

**Fail Criteria:**
- A two-column dashboard layout does not collapse at 320px; horizontal scrolling is required to see the right column.
- A fixed-width sidebar remains at 250px on a 320px viewport, leaving only 70px for main content.

---

### TC-2: Navigation Remains Accessible at 320px Viewport Width

**Method:** Manual — Functional Test
**Platform:** All / Power Pages / PCF

**Steps:**
1. Set viewport to 320px.
2. Verify primary navigation condenses to a hamburger menu, accordion, or equivalent compact navigation pattern.
3. Tab to the navigation toggle (hamburger button) using keyboard; verify it receives focus and is activatable.
4. Activate the navigation; verify all primary navigation links are accessible without horizontal scrolling.
5. Confirm the navigation can be closed via keyboard (Escape key or a visible close button).

**Pass Criteria:**
- Navigation is accessible via keyboard at 320px; all links are reachable without horizontal scroll.
- Navigation toggle has an accessible name (e.g., "Open menu").

**Fail Criteria:**
- Navigation overflows horizontally at 320px with no responsive breakpoint to collapse it.
- Navigation hamburger menu opens but requires horizontal scrolling to see all menu items.

---

### TC-3: Forms and Inputs Remain Fully Usable at 320px Viewport Width

**Method:** Manual — Functional Test
**Platform:** All / Power Pages / PCF

**Steps:**
1. Set viewport to 320px.
2. Navigate to each major form in the application.
3. Verify all form fields are fully visible (labels, inputs, select dropdowns, checkboxes, radio buttons, date pickers).
4. Verify no form field or label is cut off horizontally.
5. Tab through and complete the form at 320px; confirm the form can be submitted without requiring horizontal scrolling.
6. Check error messages display within the 320px width without overflow.

**Pass Criteria:**
- All form fields, labels, and buttons are fully visible and operable at 320px.
- Error messages and validation feedback are visible within the viewport width.

**Fail Criteria:**
- A multi-column form with labels in one column and inputs in another does not collapse at 320px; labels or inputs are hidden horizontally.
- A date picker calendar widget extends beyond 320px horizontally.

---

### TC-4: Data Tables Are Handled Correctly — Exempt or Adapted

**Method:** Manual — Visual Inspection
**Platform:** All / Model-Driven / Power Pages

**Steps:**
1. Set viewport to 320px.
2. Navigate to pages with data tables.
3. Determine if each table is a simple data table or a complex multi-column data table.
4. For simple tables, verify they either reflow to a card/list layout or have a horizontal scroll container scoped only to the table (not the entire page).
5. Verify the table's scroll container does not cause the entire page to scroll horizontally.
6. Confirm complex data tables are marked as exempt if horizontal scrolling of the table itself is unavoidable.

**Pass Criteria:**
- Simple data tables reflow or scroll within a contained `overflow-x: auto` wrapper.
- The table's horizontal scroll does not affect the rest of the page.
- Users are informed that the table requires horizontal scrolling (via visible text or screen reader announcement).

**Fail Criteria:**
- A wide data table causes the entire page body to scroll horizontally, affecting all page content — not just the table.

---

### TC-5: Modal Dialogs and Overlays Reflow at 320px

**Method:** Manual — Functional Test
**Platform:** All / Power Pages / PCF

**Steps:**
1. Set viewport to 320px.
2. Open each modal dialog, drawer, and overlay panel.
3. Verify the dialog fits within the 320px viewport width.
4. Confirm dialog title, body, and action buttons are all visible within the viewport.
5. Verify dialog can be scrolled vertically if content is tall, and all buttons remain reachable.
6. Confirm dialog close (X button or Escape key) is always accessible.

**Pass Criteria:**
- Dialogs render within 320px width; all content and controls are accessible without horizontal scrolling.

**Fail Criteria:**
- A dialog with a fixed minimum width of 480px overflows a 320px viewport, hiding the close button.

---

## Automated Test Pattern

```tsx
// jest — 1.4.10 Reflow: verify no inline fixed-width styles that would break at 320px
import { render } from '@testing-library/react';
import { DashboardLayout } from './DashboardLayout';

it('page layout containers use responsive widths, not fixed pixel widths (1.4.10)', () => {
  const { container } = render(<DashboardLayout />);
  // Check main layout containers for fixed-pixel widths that would prevent reflow
  const mainContent = container.querySelector('main, [role="main"], .main-content');
  if (mainContent) {
    const inlineStyle = mainContent.getAttribute('style') || '';
    expect(inlineStyle).not.toMatch(/(?<![min-|max-])width:\s*\d{3,}px/);
  }
});

it('sidebar container collapses or is responsive at narrow widths', () => {
  const { container } = render(<DashboardLayout />);
  const sidebar = container.querySelector('aside, [role="complementary"], .sidebar');
  if (sidebar) {
    const inlineStyle = sidebar.getAttribute('style') || '';
    // Fixed sidebar widths over 280px would overflow a 320px viewport
    const fixedWidthMatch = inlineStyle.match(/width:\s*(\d+)px/);
    if (fixedWidthMatch) {
      expect(parseInt(fixedWidthMatch[1], 10)).toBeLessThanOrEqual(280);
    }
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Page Content Reflows to Single Column at 320px | Manual | [ ] | [ ] |
| TC-2 | Navigation Accessible at 320px Without Horizontal Scroll | Manual — Functional | [ ] | [ ] |
| TC-3 | Forms and Inputs Usable at 320px | Manual — Functional | [ ] | [ ] |
| TC-4 | Data Tables Exempt or Handled With Contained Scroll | Manual | [ ] | [ ] |
| TC-5 | Modal Dialogs Reflow at 320px | Manual — Functional | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps use a fixed-pixel layout engine and do not reflow at 320px. The entire canvas is scaled as a unit. Canvas Apps inherently fail SC 1.4.10 unless the app is built with Power Apps responsive layout settings enabled. Document this as a platform limitation and provide an alternative form-based path for narrow viewport users.
- **Model-Driven / Power Pages:** PCF grid components and third-party portal themes frequently use fixed-width layouts. The Microsoft Fluent UI grid component handles responsive layouts well when used correctly; verify all custom PCF grid implementations use CSS Grid or Flexbox with `flex-wrap: wrap`.
- **PCF / React:** Dialog components from Fluent UI (`Dialog`, `Panel`) have configurable `minWidth` props; ensure dialog instances do not set `minWidth` values that exceed 300px to allow operation at 320px viewport widths.

---

## Remediation on Failure

- Replace fixed-pixel column widths with percentage widths, CSS Grid `minmax()`, or Flexbox `flex-wrap: wrap` so layouts collapse automatically at narrow viewports (technique C32, C31).
- Add responsive breakpoints at 320px that collapse multi-column layouts to a single column (technique C32).
- Wrap wide data tables in a `<div>` with `overflow-x: auto` to scope horizontal scrolling to the table only, preventing full-page horizontal scroll (technique C31).
- For Power Pages portal templates, add a 320px media query breakpoint to the theme CSS that converts the fixed-width sidebar layout to a stacked single-column layout.
