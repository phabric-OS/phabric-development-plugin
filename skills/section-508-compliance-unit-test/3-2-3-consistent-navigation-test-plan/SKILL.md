---
name: 3-2-3-consistent-navigation-test-plan
description: Unit test plan for WCAG 2.2 SC 3.2.3 Consistent Navigation — verify navigation mechanisms repeated across pages appear in the same relative order each time. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.2.3: Consistent Navigation (Level AA)

## Test Objective

Verify that navigation mechanisms repeated on multiple pages — including header navigation, footer links, breadcrumbs, and sidebars — appear in the same relative order in the DOM and visually on every page where they appear, and that this consistency is maintained across all page templates.

## Skill Reference

→ [`skills/section-508-compliance/3-2-3-consistent-navigation/SKILL.md`](../section-508-compliance/3-2-3-consistent-navigation/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with at least three distinct page templates rendered with content |
| Tools — Automated | axe-core 4.x (general scan); Playwright for multi-page DOM comparison |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Elements panel; screenshot comparison tool |
| Test data | At least 5 representative pages covering different templates (home, list, detail, form, about); navigation item inventory |

---

## Test Cases

### TC-1: Header Navigation Link Order Is Identical Across All Page Templates

**Method:** Manual / Automated
**Platform:** Power Pages / Model-Driven

**Steps:**
1. Select at least 5 representative pages across different page templates.
2. On each page, extract the header navigation links in DOM order: `document.querySelectorAll('nav[aria-label="Main"] a')` or equivalent selector.
3. Record the ordered list of link texts and hrefs for each page.
4. Compare lists across all pages for identical ordering.

**Pass Criteria:**
- The header navigation link order (text and relative sequence) is identical on all pages where the header appears.
- Page-specific content is inserted outside the navigation element, not within it.

**Fail Criteria:**
- Any page template reorders header navigation links relative to other pages.
- Page-specific items are inserted between existing navigation links, changing their relative order.

---

### TC-2: Footer Link Order Is Consistent Across All Pages

**Method:** Manual / Automated
**Platform:** Power Pages

**Steps:**
1. On each of the 5 representative pages, extract footer links: `document.querySelectorAll('footer a')`.
2. Record ordered list of link texts for each page.
3. Compare footer link order across all pages.
4. Verify any page-specific footer additions are appended after the shared footer links, not inserted within them.

**Pass Criteria:**
- Shared footer links appear in the same relative order on all pages.
- Page-specific additions do not alter the ordering of shared links.

**Fail Criteria:**
- Footer link order varies between page templates.
- A link is present on some pages but absent from others within the same nav block (without the absent link being a page-specific addition).

---

### TC-3: Breadcrumb Structure Is Consistent in DOM Position and Format

**Method:** Manual / Visual Inspection
**Platform:** Power Pages / Model-Driven

**Steps:**
1. Navigate to pages with breadcrumbs across multiple templates.
2. Verify the breadcrumb component appears in the same relative position (e.g., always after the main nav header and before the `<main>` content).
3. Confirm breadcrumb markup structure is consistent: `<nav aria-label="Breadcrumb"><ol>...</ol></nav>`.
4. Verify breadcrumb separator style and format are consistent across templates.

**Pass Criteria:**
- Breadcrumb is always in the same relative DOM position across all pages that include it.
- Breadcrumb uses consistent semantic markup on all pages.

**Fail Criteria:**
- Breadcrumb appears inside the main content area on some pages and in the header on others.
- Breadcrumb markup structure differs between templates (e.g., `<ul>` on some pages, `<ol>` on others).

---

### TC-4: Screen Reader Navigation Order Is Consistent

**Method:** Manual — Screen Reader
**Platform:** All

**Steps:**
1. Open at least 3 different page templates using NVDA + Firefox.
2. Use the Landmarks list (NVDA+F7 in browse mode) to verify the order of landmark regions is consistent.
3. Navigate the header navigation using virtual cursor on each page.
4. Confirm the same navigation landmarks and items are encountered in the same sequence on all pages.

**Pass Criteria:**
- Screen reader encounters navigation landmarks in the same order on all pages.
- Navigation items within each landmark are announced in the same sequence.

**Fail Criteria:**
- Screen reader encounters a different order of navigation items on different pages.
- A landmark present on some pages is absent on others (for shared template areas).

---

### TC-5: SPA Route Navigation Does Not Reorder Navigation Items

**Method:** Manual / Automated
**Platform:** Canvas App / PCF / React-based Power Pages

**Steps:**
1. Load the SPA home route and record the navigation item order in the DOM.
2. Navigate to at least 4 additional routes.
3. After each navigation, re-query and record the navigation item order.
4. Compare navigation item order at each route against the baseline.

**Pass Criteria:**
- Navigation item order remains identical across all SPA routes.
- Dynamic items (e.g., "active" indicator) are added via CSS class or ARIA state, not by reordering DOM nodes.

**Fail Criteria:**
- SPA route transition reorders navigation items (e.g., moves the active item to the top).
- Navigation re-renders with items in a different sequence after route changes.

---

## Automated Test Pattern

```tsx
// Playwright multi-page nav order comparison — SC 3.2.3 Consistent Navigation
import { test, expect } from '@playwright/test';

const pages = [
  '/home',
  '/about',
  '/services',
  '/contact',
  '/resources',
];

test('SC 3.2.3: header nav link order is identical across all pages', async ({ page }) => {
  let baselineOrder: string[] = [];

  for (const [index, path] of pages.entries()) {
    await page.goto(`https://your-app.example.com${path}`);
    const navLinks = await page.$$eval(
      'nav[aria-label="Main"] a, nav[aria-label="Primary"] a',
      (links) => links.map((l) => l.textContent?.trim() ?? '')
    );

    if (index === 0) {
      baselineOrder = navLinks;
    } else {
      expect(navLinks).toEqual(baselineOrder);
    }
  }
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Header Navigation Link Order Identical Across Templates | Manual/Automated | [ ] | [ ] |
| TC-2 | Footer Link Order Consistent Across All Pages | Manual/Automated | [ ] | [ ] |
| TC-3 | Breadcrumb Structure Consistent in Position and Format | Manual/Visual | [ ] | [ ] |
| TC-4 | Screen Reader Navigation Order Consistent | Manual — Screen Reader | [ ] | [ ] |
| TC-5 | SPA Route Navigation Does Not Reorder Items | Manual/Automated | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Different Canvas App screens implement their own navigation galleries with items in varying orders; each screen builds navigation independently rather than using a shared reusable component.
- **Model-Driven / Power Pages:** Power Pages page templates override the master template navigation block differently per template, causing navigation items to appear in different orders; all templates must inherit from a single master nav Liquid include.
- **PCF / React:** React navigation components that sort items alphabetically or by "active first" logic produce different orderings on different pages, violating consistent navigation.

---

## Remediation on Failure

- Consolidate all page templates in Power Pages to use a single Liquid `{% include 'header' %}` partial that renders navigation from a shared Web Link Set; never override navigation order in individual page templates (Technique G61).
- In Canvas Apps, create a single reusable Navigation component gallery on a hidden screen and use `Navigate()` to include it on all screens rather than duplicating it; alternatively use a custom PCF navigation bar component shared across screens.
- For React/PCF navigation components, remove any sort-by-active-first logic; use CSS or `aria-current="page"` to indicate the active item without reordering the DOM.
- Run the Playwright multi-page comparison test as part of CI/CD to catch any navigation reordering introduced by template changes.
