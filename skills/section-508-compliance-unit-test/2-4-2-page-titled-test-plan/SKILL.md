---
name: 2-4-2-page-titled-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.2 Page Titled — verify every page has a descriptive, non-generic title element. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.2: Page Titled (Level A)

## Test Objective

Verify that every web page contains a non-empty `<title>` element whose text describes the page's specific topic or purpose, and that SPA route changes update the document title dynamically so users are always oriented to current content.

## Skill Reference

→ [`skills/section-508-compliance/2-4-2-page-titled/SKILL.md`](../section-508-compliance/2-4-2-page-titled/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with at least 5 distinct pages/routes |
| Tools — Automated | axe-core 4.x / axe DevTools browser extension |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge), browser tab strip |
| Test data | Multi-page app with home, detail, form, error, and list pages; one SPA with client-side routing |

---

## Test Cases

### TC-1: Page Title Element Exists and Is Non-Empty

**Method:** Automated  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Load each page in scope.
2. Run axe-core scan with `document-title` rule enabled.
3. Independently verify via DevTools: `document.title` returns a non-empty string.

**Pass Criteria:**
- axe reports zero violations for `document-title` on all pages.
- `document.title` is a string with length > 0 on every page.

**Fail Criteria:**
- axe reports `document-title` violation (missing or empty `<title>`).
- `document.title` returns empty string `""` or `undefined`.

---

### TC-2: Title Text Is Descriptive and Page-Specific

**Method:** Manual  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Collect `document.title` values from all pages in the application.
2. Verify each title uniquely describes that page's topic or purpose.
3. Check that multiple pages do not share identical title text.
4. Verify the title conveys context without requiring the user to read page content (e.g., "Edit Account — CRM Portal" not just "Edit" or "Page").

**Pass Criteria:**
- Every page has a unique, descriptive title that identifies its specific purpose.
- Titles follow a consistent pattern such as "Page Name — Application Name".

**Fail Criteria:**
- Two or more pages share the same title (e.g., all pages titled "Home" or "My App").
- Title text is generic: "Untitled", "Page", "New Page", or the application name alone.
- Title does not change between different record detail pages.

---

### TC-3: SPA Route Change Updates Document Title

**Method:** Manual  
**Platform:** React App Shell / Power Pages SPA Portal

**Steps:**
1. Open the browser console and add: `let last = document.title; setInterval(() => { if(document.title !== last) { console.log('Title changed:', document.title); last = document.title; }}, 100);`
2. Navigate between at least 3 routes using in-app navigation links.
3. Observe console output for title change events after each route transition.
4. Verify screen reader announces new page title (NVDA: listen for virtual buffer refresh announcement).

**Pass Criteria:**
- `document.title` updates on every client-side route change within 500ms of navigation.
- Screen reader announces the updated title without requiring manual navigation.

**Fail Criteria:**
- `document.title` retains the initial page's title across all routes.
- Title updates are delayed by more than 2 seconds after route change.
- Screen reader receives no announcement of content change after navigation.

---

### TC-4: Power Pages Liquid Page Title Is Set

**Method:** Manual  
**Platform:** Power Pages

**Steps:**
1. Open Power Pages Studio; inspect each page's Page Settings for the "Title" field.
2. Preview each page and inspect `<title>` in page source.
3. Verify the rendered title follows the format "Page Name — Portal Name".

**Pass Criteria:**
- Each Power Pages page has a non-empty Title field set in Studio.
- Rendered `<title>` contains the page-specific title prepended to the site name.

**Fail Criteria:**
- Power Pages Title field is left empty; portal falls back to site name only.
- Title is set to a placeholder value such as "New page" or the URL slug.

---

### TC-5: Error and Empty-State Pages Have Descriptive Titles

**Method:** Manual  
**Platform:** All

**Steps:**
1. Navigate to a 404 / not-found URL in the application.
2. Check `document.title` on the error page.
3. Navigate to an empty list/search results page.
4. Check `document.title` on the empty-state page.

**Pass Criteria:**
- Error page title clearly indicates the error: "Page Not Found — Application Name".
- Empty-state pages retain their specific page title, not a generic fallback.

**Fail Criteria:**
- Error page inherits the previous page's title due to missing title update.
- Error page title is blank or shows a raw status code without description.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 2.4.2 Page Titled
import { axe } from 'jest-axe';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from './App';

it('passes axe document-title check for SC 2.4.2', async () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <App />
    </MemoryRouter>
  );
  const results = await axe(container, {
    rules: { 'document-title': { enabled: true } }
  });
  expect(results).toHaveNoViolations();
});

it('sets a descriptive document title on mount', () => {
  render(
    <MemoryRouter initialEntries={['/accounts']}>
      <App />
    </MemoryRouter>
  );
  expect(document.title).toMatch(/Accounts/i);
  expect(document.title.length).toBeGreaterThan(5);
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Page Title Element Exists and Is Non-Empty | Automated | [ ] | [ ] |
| TC-2 | Title Text Is Descriptive and Page-Specific | Manual | [ ] | [ ] |
| TC-3 | SPA Route Change Updates Document Title | Manual | [ ] | [ ] |
| TC-4 | Power Pages Liquid Page Title Is Set | Manual | [ ] | [ ] |
| TC-5 | Error and Empty-State Pages Have Descriptive Titles | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps render inside an iframe; the host page title may not reflect the active screen. Use `Set(varPageTitle, "Screen Name")` combined with a `Launch()` or URL parameter approach, and update the host page title via a PCF component or HTML iframe parent communication.
- **Model-Driven / Power Pages:** Dataverse record detail pages often use a generic title from the entity metadata. Override via Power Pages liquid: `{% assign page_title = entity.name | append: ' — CRM Portal' %}` in the `<title>` tag.
- **PCF / React:** React SPAs without `react-helmet`, `react-helmet-async`, or the `useTitle` hook will not update `document.title` on route change. Ensure every route-level component sets the title in a `useEffect`.

---

## Remediation on Failure

- Implement `react-helmet-async` or native `document.title` assignment in every route component's `useEffect` hook (Technique G88).
- For Power Pages, populate the "Browser Title" field in Page Settings for every page in the site (Technique G88).
- Adopt a `<PageTitle>` wrapper component that enforces the "Page — App" naming pattern and throws a build-time error when title prop is missing (Technique H25).
- Audit SPA navigation events with a `history.listen` callback that validates `document.title !== previousTitle` after each route change (Technique SCR38).
