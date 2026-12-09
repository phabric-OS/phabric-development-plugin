---
name: 3-2-4-consistent-identification-test-plan
description: Unit test plan for WCAG 2.2 SC 3.2.4 Consistent Identification — verify components with the same functionality are identified consistently across all pages. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.2.4: Consistent Identification (Level AA)

## Test Objective

Verify that UI components performing the same function are identified with the same accessible name, label, icon meaning, and visual presentation across every page where they appear, so users — especially those relying on screen readers or voice control — can reliably predict and reuse learned interactions.

## Skill Reference

→ [`skills/section-508-compliance/3-2-4-consistent-identification/SKILL.md`](../section-508-compliance/3-2-4-consistent-identification/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with at least 3 pages sharing common functional components |
| Tools — Automated | axe-core 4.x (general scan); custom DOM query scripts for label comparison |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools; component audit spreadsheet listing functional components and their labels per page |
| Test data | Inventory of shared components: search fields, close buttons, submit buttons, navigation icons, delete/edit actions |

---

## Test Cases

### TC-1: Search Field Has the Same Accessible Name on All Pages

**Method:** Manual / Automated
**Platform:** Power Pages / Model-Driven / Canvas App

**Steps:**
1. Identify all pages where a search field appears (header search, page-level search, filter search).
2. On each page, query the accessible name of the search input: use DevTools Accessibility panel or `input.getAttribute('aria-label')` / `label.textContent`.
3. Record the accessible name on each page.
4. Compare names across pages; confirm they are identical (or follow a documented consistent pattern such as "Search [page context]").

**Pass Criteria:**
- The search field has the same accessible name on every page where it appears (e.g., always "Search" or always "Search [Site Name]").
- No page uses a different label for the identical search functionality.

**Fail Criteria:**
- Search field is labeled "Search" on the home page but "Find" on results pages and "Filter" on list pages for the same functional component.

---

### TC-2: Dialog Close Buttons Have the Same Accessible Name Site-Wide

**Method:** Manual / Automated
**Platform:** All / Power Pages / PCF

**Steps:**
1. Open at least 5 different modal dialogs across the application.
2. For each dialog, query the close button's accessible name: `button.getAttribute('aria-label')` or `button.textContent`.
3. Record accessible names across all dialogs.
4. Confirm all close buttons use the same accessible name (e.g., always "Close" or always "Close dialog").

**Pass Criteria:**
- All dialog close buttons share the same accessible name across all dialogs and pages.
- Sighted users see consistent visual close button treatment (X icon with consistent label).

**Fail Criteria:**
- Some dialogs use "Close", others use "Dismiss", others use "Cancel", others use "X" with no accessible name — all for the same close-dialog functionality.

---

### TC-3: Submit/Save Button Labels Are Consistent for the Same Action

**Method:** Manual / Content Review
**Platform:** Canvas App / Power Pages / Model-Driven

**Steps:**
1. Inventory all primary form action buttons across the application.
2. For buttons that perform the same action (e.g., saving a record), record the label on each form.
3. Verify buttons performing identical functions use identical labels (e.g., all record-save buttons say "Save" — not "Save" on some forms and "Submit" on others unless the actions are meaningfully different).

**Pass Criteria:**
- Buttons performing identical functions have identical labels across all forms.
- If labels differ, the difference reflects a genuine functional distinction (e.g., "Save Draft" vs. "Submit for Approval").

**Fail Criteria:**
- Identical save-record functionality is labeled "Save" on one form, "Update" on another, and "Submit" on a third with no functional distinction.

---

### TC-4: Icon Meanings Are Consistent Site-Wide

**Method:** Manual / Visual Inspection
**Platform:** All

**Steps:**
1. Inventory all icon-only buttons and icon+text buttons in the application.
2. For each icon type (pencil/edit, trash/delete, magnifier/search, arrow/navigate), verify it is used consistently for the same action on every page.
3. Confirm icon-only buttons have consistent `aria-label` values matching the action (e.g., pencil icon always has `aria-label="Edit"`).
4. Verify no icon is repurposed for different actions in different contexts (e.g., magnifier used for both "Search" and "Zoom In").

**Pass Criteria:**
- Each icon type maps to exactly one action meaning throughout the application.
- Icon-only buttons have consistent accessible names matching the consistent icon meaning.

**Fail Criteria:**
- The same icon (e.g., star) is used for "Favorite" on one page and "Important" on another.
- Icon accessible names are inconsistent (e.g., `aria-label="Edit"` on some pages, `aria-label="Modify"` on others for the same pencil icon action).

---

### TC-5: Voice Control Usability — Consistent Names Enable Voice Navigation

**Method:** Manual — Voice Control
**Platform:** All / Power Pages / Canvas App

**Steps:**
1. Activate Windows Voice Access or Dragon NaturallySpeaking (or macOS Voice Control).
2. Navigate the application using voice commands to activate common controls (e.g., "Click Search", "Click Close", "Click Save").
3. Verify the voice control system can resolve each command consistently on every page where the control appears.
4. Test that using the same spoken command on different pages always activates the equivalent functional control.

**Pass Criteria:**
- Voice commands for common controls (Search, Close, Save, Edit, Delete) work consistently on every page.
- No page requires a different voice command for the same functional component.

**Fail Criteria:**
- "Click Close" works on some dialogs but fails on others because the close button has a different accessible name.
- User must discover different voice commands for the same functionality on different pages.

---

## Automated Test Pattern

```tsx
// Playwright cross-page accessible name consistency — SC 3.2.4
import { test, expect } from '@playwright/test';

const testPages = ['/dashboard', '/records', '/reports', '/settings'];

test('SC 3.2.4: search input has consistent accessible name across pages', async ({ page }) => {
  const names: string[] = [];

  for (const path of testPages) {
    await page.goto(`https://your-app.example.com${path}`);
    const searchInput = page.locator('input[type="search"], input[aria-label*="earch"]').first();
    if (await searchInput.isVisible()) {
      const label = await searchInput.getAttribute('aria-label')
        ?? await searchInput.getAttribute('placeholder')
        ?? '';
      names.push(label.trim());
    }
  }

  // All discovered search field names should be the same
  const uniqueNames = [...new Set(names)];
  expect(uniqueNames.length).toBe(1);
});

test('SC 3.2.4: close buttons on dialogs have consistent accessible name', async ({ page }) => {
  await page.goto('https://your-app.example.com/dashboard');
  const dialogTriggers = page.locator('[data-opens-dialog]');
  const count = await dialogTriggers.count();
  const closeNames: string[] = [];

  for (let i = 0; i < Math.min(count, 5); i++) {
    await dialogTriggers.nth(i).click();
    const closeBtn = page.locator('[role="dialog"] button[aria-label*="lose"]').first();
    if (await closeBtn.isVisible()) {
      closeNames.push((await closeBtn.getAttribute('aria-label')) ?? '');
      await closeBtn.click();
    }
  }

  const uniqueCloseNames = [...new Set(closeNames)];
  expect(uniqueCloseNames.length).toBeLessThanOrEqual(1);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Search Field Has Same Accessible Name on All Pages | Manual/Automated | [ ] | [ ] |
| TC-2 | Dialog Close Buttons Have Same Accessible Name Site-Wide | Manual/Automated | [ ] | [ ] |
| TC-3 | Submit/Save Button Labels Consistent for Same Action | Manual/Content Review | [ ] | [ ] |
| TC-4 | Icon Meanings Consistent Site-Wide | Manual/Visual | [ ] | [ ] |
| TC-5 | Voice Control — Consistent Names Enable Voice Navigation | Manual — Voice Control | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Individual Canvas App screens define button labels independently; different developers use "Save", "Submit", "Update", and "Apply" for the same record-save action without a shared design system enforcing consistency.
- **Model-Driven / Power Pages:** Power Pages page templates and custom pages use different button text for equivalent actions; model-driven app ribbon command labels vary by entity form.
- **PCF / React:** Shared PCF components have configurable `label` props, and different callers pass inconsistent label strings for the same functional button; add a label enum or constant file to enforce consistency.

---

## Remediation on Failure

- Establish a component vocabulary in the design system defining canonical accessible names for all shared components (e.g., always "Close", always "Search", always "Save"); enforce via design system documentation and code review (Technique G197).
- In Canvas Apps, create a shared configuration collection or environment variable containing canonical button labels and reference it from all screens rather than hardcoding label text.
- For Power Pages, consolidate common button components into reusable Liquid snippets that enforce the canonical label; prohibit per-page overrides of functional button labels.
- Add a CI test (Playwright or axe-based) that compares accessible names of shared functional components across the defined set of pages and fails the build if inconsistencies are detected.
