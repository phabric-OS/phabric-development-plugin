---
name: 3-2-6-consistent-help-test-plan
description: Unit test plan for WCAG 2.2 SC 3.2.6 Consistent Help — verify help mechanisms available on multiple pages appear in the same relative location. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.2.6: Consistent Help (Level A)

## Test Objective

Verify that help mechanisms — including help links, support contact information, chatbot/virtual assistant controls, and self-help pages — appear in the same relative position within the page layout on every page where they are present, so users can predictably locate assistance without searching each page individually.

## Skill Reference

→ [`skills/section-508-compliance/3-2-6-consistent-help/SKILL.md`](../section-508-compliance/3-2-6-consistent-help/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with at least 5 representative pages across different templates |
| Tools — Automated | axe-core 4.x (general scan); Playwright for position/DOM order comparison |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Elements panel; screenshot overlay comparison |
| Test data | Inventory of help mechanisms deployed in the application; pages from at least 3 different templates |

---

## Test Cases

### TC-1: Help Link/Button Appears in the Same Position Across All Pages

**Method:** Manual / Automated
**Platform:** Power Pages / Canvas App / Model-Driven

**Steps:**
1. Select at least 5 representative pages from different templates.
2. On each page, locate the primary help link or button (e.g., "Help", "?", "Support").
3. Identify its position relative to surrounding page structure: is it always in the header, always in the top-right corner of the main content, or always in the footer?
4. Verify that this relative position is the same on all pages where the help mechanism appears.

**Pass Criteria:**
- The help mechanism appears in the same relative position (e.g., always last item in header nav, or always in footer before copyright) on every page.

**Fail Criteria:**
- Help link is in the page header on some pages, in the sidebar on others, and in the footer on others.
- Help mechanism is absent from some pages where it should appear per the design pattern.

---

### TC-2: Help Mechanism DOM Order Is Consistent

**Method:** Automated / Manual
**Platform:** All / Power Pages

**Steps:**
1. On each of the 5+ representative pages, query the position of the help mechanism in the DOM relative to landmark elements.
2. Record the DOM order: which landmark (header, nav, main, footer) contains the help link and what is its sibling index.
3. Compare DOM positions across all pages.
4. Confirm no page places the help mechanism in a different landmark region.

**Pass Criteria:**
- Help mechanism is in the same landmark region (e.g., always inside `<header>`) with a consistent relative sibling order on all pages.

**Fail Criteria:**
- Help mechanism is inside `<header>` on some pages and inside `<footer>` on others without a legitimate structural reason.
- DOM sibling order of the help mechanism varies significantly between pages.

---

### TC-3: Chatbot / Virtual Assistant Is in the Same Corner on All Pages

**Method:** Manual / Visual Inspection
**Platform:** Power Pages / Canvas App

**Steps:**
1. Identify pages where a chatbot or virtual assistant widget is deployed.
2. On each page, note the visual position of the chat widget (e.g., always bottom-right corner).
3. Take screenshots or record CSS positioning values for the widget on at least 5 pages.
4. Confirm the widget is in the same corner with the same visual offset on all pages.
5. Verify the widget is keyboard accessible and its position does not change based on page state.

**Pass Criteria:**
- Chat widget is in the same corner with consistent positioning on all pages.
- Widget is keyboard accessible on all pages.

**Fail Criteria:**
- Widget appears in bottom-right on some pages and bottom-left on others.
- Widget is present on some pages but completely absent from others where it should appear.

---

### TC-4: Screen Reader Finds Help Mechanism at Consistent Landmark Position

**Method:** Manual — Screen Reader
**Platform:** All

**Steps:**
1. Open at least 3 different page templates with NVDA + Firefox.
2. Use NVDA Landmarks navigation (D key) to jump to the landmark containing the help mechanism.
3. Verify the help mechanism is always reachable within the same landmark (e.g., always in the `banner` or always in the `contentinfo` landmark).
4. Confirm the help link is announced with a consistent accessible name across all pages.

**Pass Criteria:**
- Help mechanism is always within the same ARIA landmark type on all pages.
- Screen reader announces the help link with the same accessible name on all pages.

**Fail Criteria:**
- Help mechanism is in `banner` landmark on some pages and `main` landmark on others.
- Help link accessible name varies between pages (e.g., "Help" on some, "Support" on others).

---

### TC-5: Support Contact Information Is Consistently Placed

**Method:** Manual / Visual Inspection
**Platform:** Power Pages

**Steps:**
1. Identify all pages that display support contact information (phone number, email, chat link).
2. Verify this information is in the same position (e.g., always in the footer, always in a right-sidebar "Need Help?" section) on all applicable pages.
3. Confirm the contact info is not buried differently on different pages.
4. Run a general axe-core scan on pages displaying contact info.

**Pass Criteria:**
- Support contact information appears in the same location on all pages where it is present.
- Contact info is accessible and passes axe-core scan.

**Fail Criteria:**
- Contact info is in the footer on most pages but in the body content on some pages.
- Contact info is present on general pages but absent from process-critical pages (e.g., checkout, form completion).

---

## Automated Test Pattern

```tsx
// Playwright — SC 3.2.6 Consistent Help position check
import { test, expect } from '@playwright/test';

const testPages = ['/home', '/services', '/contact', '/resources', '/about'];

test('SC 3.2.6: help link is in the same landmark region on all pages', async ({ page }) => {
  const landmarks: string[] = [];

  for (const path of testPages) {
    await page.goto(`https://your-app.example.com${path}`);
    const helpLink = page.locator('a[href*="help"], button[aria-label*="elp"], a[aria-label*="elp"]').first();

    if (await helpLink.isVisible()) {
      // Determine containing landmark
      const landmarkRole = await helpLink.evaluate((el) => {
        const landmark = el.closest('[role="banner"],[role="navigation"],[role="main"],[role="contentinfo"],header,nav,main,footer');
        return landmark?.getAttribute('role') ?? landmark?.tagName.toLowerCase() ?? 'unknown';
      });
      landmarks.push(landmarkRole);
    }
  }

  // All help links should be in the same landmark
  const uniqueLandmarks = [...new Set(landmarks)];
  expect(uniqueLandmarks.length).toBe(1);
});

test('SC 3.2.6: help link has consistent accessible name', async ({ page }) => {
  const names: string[] = [];

  for (const path of testPages) {
    await page.goto(`https://your-app.example.com${path}`);
    const helpLink = page.locator('a[href*="help"]').first();
    if (await helpLink.isVisible()) {
      names.push((await helpLink.getAttribute('aria-label')) ?? (await helpLink.textContent()) ?? '');
    }
  }

  const uniqueNames = [...new Set(names.map((n) => n.trim()))];
  expect(uniqueNames.length).toBe(1);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Help Link/Button in Same Position Across All Pages | Manual/Automated | [ ] | [ ] |
| TC-2 | Help Mechanism DOM Order Is Consistent | Automated/Manual | [ ] | [ ] |
| TC-3 | Chatbot/Virtual Assistant in Same Corner on All Pages | Manual/Visual | [ ] | [ ] |
| TC-4 | Screen Reader Finds Help at Consistent Landmark | Manual — Screen Reader | [ ] | [ ] |
| TC-5 | Support Contact Info Consistently Placed | Manual/Visual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Each Canvas App screen places a help button independently; different screens position it in different corners or omit it entirely without a shared component enforcing consistent placement.
- **Model-Driven / Power Pages:** Power Pages page templates place the help icon in different positions; inner pages override the master template header, moving the help link to a different location.
- **PCF / React:** PCF components that embed help tooltips or "?" icons place them relative to their parent container, which varies by page layout, making the help icon appear in unpredictable positions.

---

## Remediation on Failure

- Place the help mechanism in the master page template's header or footer and prevent individual page templates from overriding its position; use a Liquid `{% include 'help-widget' %}` that always renders in the same DOM position (Technique G220).
- For Canvas Apps, create a reusable help button component and establish a mandatory placement rule (e.g., always top-right of every screen at consistent X/Y coordinates) documented in the design system.
- Ensure the chatbot/virtual assistant widget script always uses fixed CSS positioning (`position: fixed; bottom: 1rem; right: 1rem;`) and is never overridden by page-specific stylesheets.
- Run the Playwright consistent-position test as part of CI to detect template changes that relocate the help mechanism.
