---
name: 2-4-5-multiple-ways-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.5 Multiple Ways — verify at least two navigation mechanisms exist to locate any non-process web page. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.5: Multiple Ways (Level AA)

## Test Objective

Verify that every non-process web page within the application can be reached via at least two distinct navigation mechanisms (e.g., site navigation menu plus site search, or navigation menu plus sitemap), and confirm that process-step pages (multi-step forms, checkout flows) are correctly exempt from this requirement.

## Skill Reference

→ [`skills/section-508-compliance/2-4-5-multiple-ways/SKILL.md`](../section-508-compliance/2-4-5-multiple-ways/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with full site navigation and search functionality active |
| Tools — Automated | None — criterion requires site-level manual audit |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge), site map document or navigation inventory spreadsheet |
| Test data | Site inventory listing all pages; identification of process pages (multi-step forms); search index populated with representative content |

---

## Test Cases

### TC-1: Site Navigation Menu Exists and Is Keyboard Accessible

**Method:** Manual  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Load the site home page.
2. Identify the primary navigation menu (header nav, sidebar, mega-menu).
3. Verify the navigation is operable by keyboard alone (Tab to menu, Enter/Space to open submenus, arrow keys to traverse, Escape to close).
4. Confirm that every page listed in the site inventory is reachable via the navigation menu.

**Pass Criteria:**
- A persistent navigation menu is present on all non-process pages.
- All pages in scope are reachable from the navigation without mouse interaction.

**Fail Criteria:**
- Navigation menu requires mouse hover to reveal submenus with no keyboard alternative.
- One or more pages are not linked from any navigation structure.

---

### TC-2: Site Search Provides a Second Navigation Mechanism

**Method:** Manual  
**Platform:** Power Pages / Model-Driven Portal

**Steps:**
1. Locate the site search input (header search bar, search page, or embedded search).
2. Enter a query that should return at least one page from the site inventory.
3. Verify search results contain links to internal pages.
4. Navigate to at least 3 pages exclusively via search (without using the navigation menu).

**Pass Criteria:**
- Site search is available and operable by keyboard.
- Search results include links to pages within the application.
- At least one page can be reached solely via search results.

**Fail Criteria:**
- Search returns only external results or content records but not navigation pages.
- Search is absent from the site entirely.
- Search input is not keyboard accessible.

---

### TC-3: Sitemap or Table of Contents Provides a Second Navigation Mechanism

**Method:** Manual  
**Platform:** Power Pages / Model-Driven Portal

**Steps:**
1. Locate the sitemap page, footer link index, or table of contents.
2. Verify the sitemap lists all major sections and pages of the site.
3. Confirm each sitemap entry is a functional link that navigates to the target page.
4. Verify the sitemap is keyboard accessible.

**Pass Criteria:**
- A sitemap or equivalent link directory is present and accessible.
- All major site pages are listed with functional links.

**Fail Criteria:**
- No sitemap, footer link list, or table of contents exists.
- Sitemap exists but is missing significant sections of the site.

---

### TC-4: Process Pages Are Correctly Exempt

**Method:** Manual  
**Platform:** All / Power Pages Multi-Step Forms

**Steps:**
1. Identify all multi-step process pages (registration wizard, checkout, multi-step form, guided setup).
2. Verify there is NO expectation of a second navigation mechanism for step 2, step 3, etc. of the process.
3. Confirm the process entry page (step 1) IS reachable via at least two navigation methods from outside the process.
4. Document exempted process pages in the accessibility conformance record.

**Pass Criteria:**
- Process step pages (steps 2-N) are acknowledged as exempt in the test record.
- The initial entry point to the process is reachable via two navigation mechanisms.

**Fail Criteria:**
- Non-process pages are incorrectly categorized as process pages to avoid the requirement.
- The entry point to a multi-step process itself lacks a second navigation route.

---

### TC-5: Model-Driven App Global Search Supplements Sitemap Navigation

**Method:** Manual  
**Platform:** Model-Driven Apps

**Steps:**
1. Open the Model-Driven app and identify the left-side navigation (sitemap areas, groups, and subarea links).
2. Locate the Global Search bar (top navigation search icon or Ctrl+Shift+F shortcut).
3. Perform a search for a record type available in the sitemap.
4. Verify the same records/pages are reachable via both the sitemap nav and Global Search.

**Pass Criteria:**
- Global Search returns results for entities accessible via the sitemap.
- Users can navigate to any major functional area via either the sitemap or search.

**Fail Criteria:**
- Global Search is disabled or returns no usable navigation results.
- Only the sitemap navigation is available; no secondary mechanism exists.

---

## Automated Test Pattern

```tsx
// SC 2.4.5 does not have a direct axe-core rule.
// Use jest-dom to verify structural presence of navigation + search landmarks.
import { render, screen } from '@testing-library/react';
import { SiteLayout } from './SiteLayout';

it('renders both a navigation landmark and a search landmark', () => {
  render(<SiteLayout />);
  // Primary navigation
  expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
  // Search mechanism
  const searchInput = screen.queryByRole('searchbox') ||
    screen.queryByRole('search');
  expect(searchInput).not.toBeNull();
});

it('sitemap link is present in the footer', () => {
  render(<SiteLayout />);
  const footer = screen.getByRole('contentinfo');
  expect(footer).toContainElement(screen.getByRole('link', { name: /sitemap/i }));
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Site Navigation Menu Exists and Is Keyboard Accessible | Manual | [ ] | [ ] |
| TC-2 | Site Search Provides a Second Navigation Mechanism | Manual | [ ] | [ ] |
| TC-3 | Sitemap or Table of Contents Provides Second Mechanism | Manual | [ ] | [ ] |
| TC-4 | Process Pages Are Correctly Exempt | Manual | [ ] | [ ] |
| TC-5 | Model-Driven Global Search Supplements Sitemap Nav | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps are typically single-screen applications navigated via buttons rather than a multi-page site; SC 2.4.5 generally does not apply. Document this scoping decision in the conformance record.
- **Model-Driven / Power Pages:** Power Pages portals may have a navigation menu but no site search configured. Enable the Bing-indexed search or Dataverse Search in portal settings to provide a second mechanism.
- **PCF / React:** React SPAs that are pure workflow tools (single path through the app) may qualify entirely as "process" — document the justification. For informational sections of an SPA, ensure both nav and search are available.

---

## Remediation on Failure

- Enable Power Pages Portal Search (Dataverse Search or Lucene FTS) and surface a `<search>` landmark with a search input in the portal header (Technique G125, G161).
- Add a Sitemap page to the Power Pages portal site with links to all top-level pages, linked from the footer navigation (Technique G63).
- For Model-Driven apps, ensure the app sitemap includes all relevant entities and that Global Search is not restricted by role-based security in a way that removes it as a navigation option (Technique G64).
- Document any process-page exemptions in the Voluntary Product Accessibility Template (VPAT) with justification referencing the multi-step form flow (WCAG 2.4.5 Exception).
