---
name: 2-4-10-section-headings-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.10 Section Headings — verify section headings are used to organize content into navigable regions. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.10: Section Headings (Level AAA)

## Test Objective

Verify that every visually distinct content section on a page is preceded by a heading element, that the heading hierarchy is logical and non-skipping, and that the heading structure enables screen reader users to navigate to any content section directly via heading-jump navigation without reading all intermediate content.

## Skill Reference

→ [`skills/section-508-compliance/2-4-10-section-headings/SKILL.md`](../section-508-compliance/2-4-10-section-headings/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with content-rich pages including dashboards, reports, multi-section forms, and knowledge base articles |
| Tools — Automated | axe-core 4.x (`heading-order` rule) |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools, Accessibility Insights — Headings visualization, HeadingsMap browser extension |
| Test data | Multi-section content page; dashboard with multiple widget panels; multi-step form with section groupings |

---

## Test Cases

### TC-1: Every Visually Distinct Content Section Has a Heading

**Method:** Manual — Content Audit  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Load the target page and visually identify all distinct content sections (by whitespace, borders, background color change, or visual grouping).
2. For each visual section, inspect the DOM to verify a heading element (`h1`–`h6`) exists at or near the section start.
3. Specifically check: sidebar panels, card widget areas, data summary blocks, tabbed panel contents, accordion sections, and footer content groups.
4. Flag any visually distinct section that starts with bold or large-font text styled to look like a heading but using a `<div>`, `<p>`, or `<span>`.

**Pass Criteria:**
- Every visually distinct content section has a preceding heading element.
- No section uses styled text (non-heading element) as a pseudo-heading without a heading role.

**Fail Criteria:**
- Visually distinct section has no heading; the section is unlabeled in the heading hierarchy.
- Section heading is implemented as `<div class="heading-style">` with no semantic heading element or `role="heading"`.

---

### TC-2: Heading Hierarchy Is Logical and Non-Skipping

**Method:** Automated + Manual  
**Platform:** All / Power Pages / PCF Dashboard

**Steps:**
1. Run axe-core with `heading-order` rule enabled.
2. Open HeadingsMap browser extension or use Accessibility Insights Headings view.
3. Read through the heading hierarchy (h1 → h2 → h3, etc.) and verify:
   - The page has exactly one `<h1>` (the page title).
   - Heading levels do not skip (no `h1` followed directly by `h4`).
   - Sub-sections under an `h2` use `h3`, not a repeat of `h2` or a jump to `h5`.

**Pass Criteria:**
- axe reports zero violations for `heading-order`.
- One `<h1>` per page; heading levels increase by at most one level at a time.

**Fail Criteria:**
- axe reports `heading-order` violation.
- Page contains two or more `<h1>` elements without ARIA landmark differentiation.
- Heading levels skip (e.g., `h2` directly followed by `h4`).

---

### TC-3: Screen Reader Heading Navigation Reaches All Sections

**Method:** Manual — Screen Reader  
**Platform:** All / Power Pages / PCF

**Steps:**
1. Open NVDA or JAWS on the target page.
2. Use heading navigation (NVDA: H to move forward through headings; Shift+H to go backward).
3. Navigate through every heading on the page.
4. Verify that heading navigation lands within or immediately before each major content section.
5. Verify no major content section is inaccessible via heading navigation.

**Pass Criteria:**
- Heading navigation traverses all major sections sequentially.
- Each heading announced corresponds to the content that follows it.

**Fail Criteria:**
- Major content section is unreachable via heading navigation (no heading above it).
- Heading navigation announces headings whose associated content appears much later in the DOM, confusing the user.

---

### TC-4: Dashboard Panels and Widget Areas Have Section Headings

**Method:** Manual  
**Platform:** Model-Driven / PCF Dashboard / Power Pages

**Steps:**
1. Load a dashboard page with multiple widget panels (charts, KPI tiles, recent records lists).
2. Inspect each panel for a heading element within the panel container.
3. Verify each panel's heading describes the panel's data content (e.g., "Monthly Revenue Chart", "Open Cases by Priority").

**Pass Criteria:**
- Every dashboard panel has a unique heading at an appropriate level (e.g., `h2` for top-level panels, `h3` for sub-panels).
- Panel headings are visible or visually-hidden-but-accessible (not `display:none` or `visibility:hidden`).

**Fail Criteria:**
- Dashboard panels have no headings; panels are anonymous content blocks.
- Panel headings are rendered as styled spans that are not in the heading hierarchy.

---

### TC-5: Accordion and Tab Content Sections Have Headings

**Method:** Manual  
**Platform:** All / PCF / Power Pages

**Steps:**
1. Identify accordion or tabbed panel components on the target page.
2. Expand each accordion section or activate each tab.
3. Inspect the revealed content for a heading element at the appropriate level within the expanded section.
4. Verify collapsed/inactive sections also have headings (even if content is hidden, the heading trigger should be a heading or the button should use an appropriate heading level).

**Pass Criteria:**
- Accordion toggle buttons use heading elements as wrappers (e.g., `<h3><button>Section Title</button></h3>`) or the button itself is announced at a heading level.
- Tab panel content begins with a heading at the appropriate level.

**Fail Criteria:**
- Accordion buttons are plain `<button>` elements with no heading association.
- Tab panel content has no internal heading; navigating by heading skips the entire tabbed section.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 2.4.10 Section Headings
import { axe } from 'jest-axe';
import { render } from '@testing-library/react';
import { DashboardPage } from './DashboardPage';

it('passes axe heading-order check for SC 2.4.10', async () => {
  const { container } = render(<DashboardPage />);
  const results = await axe(container, {
    rules: { 'heading-order': { enabled: true } }
  });
  expect(results).toHaveNoViolations();
});

it('page has exactly one h1 element', () => {
  const { container } = render(<DashboardPage />);
  const h1Elements = container.querySelectorAll('h1');
  expect(h1Elements.length).toBe(1);
});

it('every dashboard panel contains a heading', () => {
  const { container } = render(<DashboardPage />);
  const panels = container.querySelectorAll('[data-testid="dashboard-panel"]');
  panels.forEach(panel => {
    const heading = panel.querySelector('h1, h2, h3, h4, h5, h6, [role="heading"]');
    expect(heading).not.toBeNull();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Every Visual Section Has a Heading | Manual | [ ] | [ ] |
| TC-2 | Heading Hierarchy Is Logical and Non-Skipping | Automated + Manual | [ ] | [ ] |
| TC-3 | Screen Reader Heading Navigation Reaches All Sections | Manual (Screen Reader) | [ ] | [ ] |
| TC-4 | Dashboard Panels Have Section Headings | Manual | [ ] | [ ] |
| TC-5 | Accordion and Tab Content Sections Have Headings | Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas Apps render controls as positioned elements without semantic structure; heading elements are not used. Use Text controls with `role="heading"` aria properties via accessibility features, or structure screens so labeled group containers communicate hierarchy.
- **Model-Driven / Power Pages:** Dataverse form sections use `<div class="ms-formSection">` without heading elements for section titles. Customize the form renderer to wrap section labels in `<h2>` or `<h3>` elements, or add `role="heading" aria-level="2"` to existing section label elements.
- **PCF / React:** PCF dashboard components built with CSS Grid or Flexbox panels often style a `<span>` or `<p>` as a panel title. Replace with appropriate heading elements (`<h2>` for top-level panels) within each PCF component's render output.

---

## Remediation on Failure

- Replace visually-styled pseudo-headings (`<div class="section-title">`) with semantic heading elements at the appropriate level in the document hierarchy (Technique H42, G141).
- For Power Pages form sections, use the Form Editor to enable section headers and verify they render as `<h3>` or `<h4>` elements in the portal HTML output (Power Platform: Form section header setting).
- Implement heading levels consistently using a design system convention: `<h1>` = page title, `<h2>` = major sections, `<h3>` = sub-sections, `<h4>` = panel/widget titles (Technique G141).
- Add a `HeadingsMap` extension audit to the CI/CD accessibility pipeline to catch heading hierarchy regressions on every pull request (Technique G141).
