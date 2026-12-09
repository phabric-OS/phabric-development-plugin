---
name: 2-4-8-location-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.8 Location — verify users can determine their current location within a set of web pages. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.8: Location (Level AAA)

## Test Objective

Verify that every page within a multi-page application provides clear location information through at least one mechanism — such as a breadcrumb trail, active navigation indicator marked with `aria-current="page"`, or a sitemap — so users always know where they are within the site hierarchy.

## Skill Reference

→ [`skills/section-508-compliance/2-4-8-location/SKILL.md`](../section-508-compliance/2-4-8-location/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with at least 3 levels of page hierarchy (e.g., Home > Section > Detail page) |
| Tools — Automated | axe-core 4.x (landmark checks); no direct axe rule — manual inspection required |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge), accessibility tree inspector |
| Test data | Site with nested page hierarchy; active navigation states in the menu; breadcrumb-equipped page templates |

---

## Test Cases

### TC-1: Breadcrumb Trail Exists on Non-Root Pages

**Method:** Manual  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Navigate to a second-level or deeper page within the site hierarchy.
2. Inspect the page for a breadcrumb component that lists the path from home to the current page.
3. Verify the breadcrumb is rendered as a `<nav aria-label="Breadcrumb">` landmark containing an ordered or unordered list.
4. Confirm the current page is the last item in the breadcrumb and is either non-linked or marked with `aria-current="page"`.

**Pass Criteria:**
- A breadcrumb trail is visible on all pages below the root level.
- Breadcrumb shows the full path from the site root to the current page.
- Current page item is identifiable as the current location.

**Fail Criteria:**
- No breadcrumb exists on deep pages.
- Breadcrumb exists but does not include intermediate navigation levels.
- Current page item in breadcrumb is not distinguished from parent links.

---

### TC-2: Active Navigation Item Marked With aria-current="page"

**Method:** Manual + Automated  
**Platform:** All / Power Pages / React App Shell

**Steps:**
1. Load each major section page of the application.
2. Inspect the primary navigation (`<nav>`) in the accessibility tree.
3. Verify the nav item corresponding to the current page has `aria-current="page"` set.
4. Using a screen reader, navigate to the active nav link and confirm it is announced as "current" (NVDA: reads "current link"; JAWS: announces page flag).

**Pass Criteria:**
- The navigation item for the currently displayed page has `aria-current="page"`.
- Screen reader announces the active item's current state.
- Only one nav item has `aria-current="page"` at any given time.

**Fail Criteria:**
- No nav item has `aria-current` set on any page.
- `aria-current` uses an incorrect value (e.g., `aria-current="true"` instead of `"page"`).
- Multiple nav items simultaneously have `aria-current="page"`.

---

### TC-3: Breadcrumb Uses nav Landmark With Accessible Label

**Method:** Manual  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Open the accessibility tree in DevTools or the browser's built-in accessibility inspector.
2. Locate the breadcrumb component in the accessibility tree.
3. Verify it is a `<nav>` element or has `role="navigation"` with a unique `aria-label` (e.g., `aria-label="Breadcrumb"` or `aria-label="You are here"`).
4. Open the landmarks list in the screen reader (NVDA: Insert+F7 → Landmarks) and confirm the breadcrumb nav appears separately from the main navigation.

**Pass Criteria:**
- Breadcrumb is wrapped in a `<nav>` with a unique `aria-label` differentiating it from the main nav.
- Screen reader landmark list contains a separate "Breadcrumb" or "You are here" navigation landmark.

**Fail Criteria:**
- Breadcrumb is an unlabelled `<nav>`, causing it to be announced the same as the primary navigation.
- Breadcrumb is implemented as a plain `<div>` with no landmark role.

---

### TC-4: Model-Driven App Breadcrumb Reflects Current Record

**Method:** Manual  
**Platform:** Model-Driven Apps

**Steps:**
1. Open a Model-Driven app and navigate from a list view to a record detail form.
2. Observe the breadcrumb in the command bar area (Entity Name > Record Name).
3. Navigate to a related record (e.g., from an Account to a related Contact).
4. Verify the breadcrumb updates to reflect the new navigation path.

**Pass Criteria:**
- Breadcrumb shows the entity type and record name for the current form view.
- Breadcrumb updates when navigating between related records.

**Fail Criteria:**
- Breadcrumb remains static and does not reflect the current record name.
- Breadcrumb is present visually but is not keyboard accessible or announced by screen readers.

---

### TC-5: Location Information Is Available After SPA Route Change

**Method:** Manual  
**Platform:** React App Shell / Power Pages SPA

**Steps:**
1. Navigate to a deep page via a client-side route change (do not use direct URL).
2. After route change, verify the breadcrumb and active nav indicator both update to reflect the new current page.
3. Refresh the page and verify location information is still correct (not dependent on navigation history).

**Pass Criteria:**
- After client-side route change, breadcrumb and active nav state both update immediately.
- After full page refresh, location information is correctly rendered from the page's own metadata.

**Fail Criteria:**
- Breadcrumb does not update after client-side navigation, showing previous page's path.
- Active nav indicator remains on the previous page's nav item after route change.

---

## Automated Test Pattern

```tsx
// SC 2.4.8 Location — aria-current and breadcrumb structure checks
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SiteLayout } from './SiteLayout';

it('active nav link has aria-current="page"', () => {
  render(
    <MemoryRouter initialEntries={['/reports']}>
      <SiteLayout />
    </MemoryRouter>
  );
  const activeLink = screen.getByRole('link', { current: 'page' });
  expect(activeLink).toBeInTheDocument();
  expect(activeLink).toHaveAttribute('aria-current', 'page');
});

it('breadcrumb nav landmark has a unique accessible label', () => {
  render(
    <MemoryRouter initialEntries={['/reports/annual']}>
      <SiteLayout />
    </MemoryRouter>
  );
  const breadcrumb = screen.getByRole('navigation', { name: /breadcrumb/i });
  expect(breadcrumb).toBeInTheDocument();
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Breadcrumb Trail Exists on Non-Root Pages | Manual | [ ] | [ ] |
| TC-2 | Active Nav Item Has aria-current="page" | Manual + Automated | [ ] | [ ] |
| TC-3 | Breadcrumb Uses nav Landmark With Accessible Label | Manual | [ ] | [ ] |
| TC-4 | Model-Driven Breadcrumb Reflects Current Record | Manual | [ ] | [ ] |
| TC-5 | Location Information Updated After SPA Route Change | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps do not support multi-page navigation in the browser URL sense; SC 2.4.8 generally does not apply to single-screen Canvas Apps. For multi-screen Canvas Apps, implement a visual breadcrumb label using a concatenated text control showing the navigation path.
- **Model-Driven / Power Pages:** Power Pages liquid breadcrumb tag (`{% include 'breadcrumb' %}`) must be enabled in the page template; some custom themes remove it. Verify the breadcrumb snippet is present in the layout template.
- **PCF / React:** React SPA breadcrumbs often use `aria-label="breadcrumb"` on a `<nav>` without updating on route change. Bind breadcrumb items to the router's current location state and regenerate the crumb list in a `useEffect` dependent on the current path.

---

## Remediation on Failure

- Add a `<nav aria-label="Breadcrumb"><ol>...<li aria-current="page">Current Page</li></ol></nav>` component to all page templates below the root level (Technique G65).
- Set `aria-current="page"` dynamically on the active navigation link using React Router's `NavLink` with `className` or `aria-current` prop, or Power Pages Liquid conditional markup (Technique G128, ARIA17).
- For Power Pages, enable the Breadcrumb web template and verify it is included in the master layout template's `<body>` before the main content landmark (Power Platform: Web Template customization).
- Ensure breadcrumbs update reactively on client-side navigation by binding them to router state rather than static server-rendered props (Technique SCR38).
