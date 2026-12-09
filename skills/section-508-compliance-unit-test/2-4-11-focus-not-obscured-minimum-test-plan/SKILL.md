---
name: 2-4-11-focus-not-obscured-minimum-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.11 Focus Not Obscured (Minimum) — verify focused components are not entirely hidden by sticky author-created content. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.11: Focus Not Obscured (Minimum) (Level AA)

## Test Objective

Verify that when any keyboard-focusable UI component receives focus, it is not entirely hidden from view by sticky or fixed-position author-created content such as sticky headers, sticky footers, cookie banners, chat widgets, or notification bars — at least part of the focused element must remain visible.

## Skill Reference

→ [`skills/section-508-compliance/2-4-11-focus-not-obscured-minimum/SKILL.md`](../section-508-compliance/2-4-11-focus-not-obscured-minimum/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with sticky/fixed-position content active: sticky header, sticky footer, cookie consent banner, live chat widget |
| Tools — Automated | axe-core 4.x (`scrollable-region-focusable` — partial coverage) |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows) |
| Tools — Visual | Browser DevTools (Chrome/Edge) with element inspector and computed position styles; keyboard navigation session |
| Test data | Pages with sticky navigation header; pages with sticky footer bar; active cookie consent banner; page with bottom-anchored live chat button |

---

## Test Cases

### TC-1: Focus Near Sticky Header Is Partially Visible

**Method:** Manual — Visual Inspection  
**Platform:** All / Power Pages / React App Shell

**Steps:**
1. Load a page with a sticky/fixed top navigation bar.
2. Using keyboard-only navigation, Tab through elements until focus reaches an element positioned behind or near the sticky header (e.g., the first link in the main content area just below the nav).
3. Observe whether any portion of the focused element is visible (not entirely covered by the sticky header).
4. Note the computed `top` position of the sticky element and measure the focused element's bounding rect.

**Pass Criteria:**
- At least a portion of the focused element is visible and not obscured by the sticky header.
- `scroll-padding-top` is set to at least the sticky header height, ensuring elements scroll into partial view.

**Fail Criteria:**
- Focused element is 100% covered by the sticky header with no visible portion.
- Page does not scroll to reveal the focused element below the sticky bar.

---

### TC-2: Focus Near Sticky Footer Is Partially Visible

**Method:** Manual — Visual Inspection  
**Platform:** Power Pages / React App Shell / Model-Driven

**Steps:**
1. Load a page with a sticky/fixed bottom navigation bar or action bar.
2. Tab to elements positioned near the bottom of the viewport where the sticky footer overlaps page content.
3. Observe whether any part of the focused element is visible above the sticky footer.
4. Check that `scroll-padding-bottom` is set to at least the sticky footer height.

**Pass Criteria:**
- Focused elements near the bottom of the page are at least partially visible above the sticky footer.
- `scroll-padding-bottom` value matches or exceeds the sticky footer's computed height.

**Fail Criteria:**
- Focused element is entirely hidden behind the sticky footer.
- No `scroll-padding-bottom` is set; browser does not account for the footer when scrolling focused elements into view.

---

### TC-3: Cookie Consent Banner Does Not Fully Obscure Focused Elements

**Method:** Manual  
**Platform:** Power Pages / Public-Facing Portals

**Steps:**
1. Load the page with the cookie consent banner active (clear cookies to trigger it).
2. Tab through interactive elements while the banner is present.
3. Verify that elements focused while the banner is visible are not entirely behind the banner.
4. Activate the cookie consent decision (Accept/Reject); verify focus behavior after banner dismissal.

**Pass Criteria:**
- No focusable element is 100% obscured by the cookie consent banner during active Tab navigation.
- After banner dismissal, focus is on a meaningful element (not lost).

**Fail Criteria:**
- Cookie consent banner (fixed bottom or top) fully covers the focused element.
- Focus lands on an element obscured by the banner and the user has no way to interact with it.

---

### TC-4: In-Page Sticky Section Headers Do Not Obscure Focus

**Method:** Manual  
**Platform:** Model-Driven / PCF / Power Pages Long-Form Content

**Steps:**
1. Load a long-form page with in-page sticky section headers (e.g., a sticky form section heading or sticky table header row).
2. Tab through the form fields within and below the sticky section header.
3. Verify that focused form fields below the sticky header are not fully hidden behind it.

**Pass Criteria:**
- Focused form fields are at least partially visible below or alongside the sticky section header.

**Fail Criteria:**
- Sticky table header row covers the first row of focusable cells when Tab moves into the table.
- Sticky form section label covers the first field of that section when Tab enters the section.

---

### TC-5: Scroll-Padding Compensates for All Fixed/Sticky Elements

**Method:** Manual — CSS Audit  
**Platform:** All

**Steps:**
1. Open DevTools and inspect the `<html>` or `<body>` element's computed styles.
2. Check for `scroll-padding-top` and `scroll-padding-bottom` values.
3. Measure the height of all fixed/sticky elements at the top and bottom of the viewport.
4. Verify `scroll-padding-top` ≥ sticky header height and `scroll-padding-bottom` ≥ sticky footer height.

**Pass Criteria:**
- `scroll-padding-top` is set and equals or exceeds the tallest sticky top element.
- `scroll-padding-bottom` is set and equals or exceeds the tallest sticky bottom element.

**Fail Criteria:**
- No `scroll-padding` is defined despite the presence of sticky elements.
- `scroll-padding-top` is set but does not match the actual sticky header height (e.g., set to 60px but header is 80px).

---

## Automated Test Pattern

```tsx
// axe-core partial coverage + structural check — 2.4.11 Focus Not Obscured Minimum
import { axe } from 'jest-axe';
import { render } from '@testing-library/react';
import { PageLayout } from './PageLayout';

it('passes axe scrollable-region-focusable check', async () => {
  const { container } = render(<PageLayout />);
  const results = await axe(container, {
    rules: { 'scrollable-region-focusable': { enabled: true } }
  });
  expect(results).toHaveNoViolations();
});

it('scroll-padding-top accounts for sticky header height', () => {
  const { container } = render(<PageLayout />);
  const stickyHeader = container.querySelector('[data-testid="sticky-header"]');
  if (stickyHeader) {
    const headerHeight = stickyHeader.getBoundingClientRect().height;
    const scrollPadding = parseInt(
      window.getComputedStyle(document.documentElement).scrollPaddingTop || '0'
    );
    expect(scrollPadding).toBeGreaterThanOrEqual(headerHeight);
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Focus Near Sticky Header Is Partially Visible | Manual | [ ] | [ ] |
| TC-2 | Focus Near Sticky Footer Is Partially Visible | Manual | [ ] | [ ] |
| TC-3 | Cookie Banner Does Not Fully Obscure Focus | Manual | [ ] | [ ] |
| TC-4 | In-Page Sticky Headers Do Not Obscure Focus | Manual | [ ] | [ ] |
| TC-5 | Scroll-Padding Compensates for Fixed/Sticky Elements | CSS Audit | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App controls use absolute positioning within the app canvas; sticky overlapping controls can be placed at z-index above interactive controls. Review canvas app layer order and ensure no control fully covers interactive controls when they would receive focus.
- **Model-Driven / Power Pages:** Power Pages portal themes often apply `position: sticky` to navigation bars without corresponding `scroll-padding-top` on `html`. Add `html { scroll-padding-top: 70px; }` to the portal's custom CSS file (adjust value to match the nav height).
- **PCF / React:** React components embedded in Model-Driven forms share the form's scroll container; sticky column headers in PCF grids can cover the first row's focusable cells. Add `scroll-padding-top` to the scroll container's CSS to account for the sticky header row height.

---

## Remediation on Failure

- Set `html { scroll-padding-top: [header-height]px; scroll-padding-bottom: [footer-height]px; }` in the global stylesheet to ensure the browser's scroll-into-view algorithm accounts for sticky elements (Technique C43).
- For cookie consent banners, ensure the banner has a low z-index relative to focused interactive elements, or use `scroll-padding-bottom` to prevent the footer-positioned banner from obscuring focused content above it (Technique C43).
- For React SPAs, use a CSS custom property `--sticky-top-height` set dynamically via `useLayoutEffect` and apply it to `scroll-padding-top` so it adapts when the header size changes responsively (Technique C43).
- Test with the browser's zoom set to 200% and 400% — sticky bars become proportionally larger at high zoom levels and are more likely to obscure focused elements (SC 1.4.4 interaction).
