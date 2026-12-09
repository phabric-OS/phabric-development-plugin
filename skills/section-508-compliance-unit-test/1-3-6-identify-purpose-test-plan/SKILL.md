---
name: 1-3-6-identify-purpose-test-plan
description: Unit test plan for WCAG 2.2 SC 1.3.6 Identify Purpose — verify that the purpose of UI components, icons, and regions can be programmatically determined via ARIA roles, labels, and landmarks. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.3.6: Identify Purpose (Level AAA)

## Test Objective

The purpose of all user interface components, icons, and regions must be programmatically determinable so that user agents and assistive technology can identify and present them using symbols, personalised icons, or adapted representations meaningful to the individual user (supporting users with cognitive disabilities in particular).

## Skill Reference

→ [`skills/section-508-compliance/1-3-6-identify-purpose/SKILL.md`](../section-508-compliance/1-3-6-identify-purpose/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative pages including icon buttons, landmark regions, custom widgets, and navigation elements |
| Tools — Automated | axe-core 4.x (`landmark-unique`, `region` rules) |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools Accessibility pane; Accessibility Insights for Web |
| Test data | Pages containing: icon-only action buttons, multiple navigation landmarks, custom widget roles (tabs, dialogs, menus), repeated section patterns |

---

## Test Cases

### TC-1: All Icon-Only Buttons Expose Their Purpose via ARIA Label

**Method:** Automated + Manual
**Platform:** All / PCF / Canvas App

**Steps:**
1. Identify all buttons and interactive elements that use only an icon (SVG, image, or icon font) with no visible text label.
2. Run axe-core with `button-name` rule enabled.
3. Inspect each icon button in DevTools Accessibility pane; confirm it has a non-empty accessible name via `aria-label`, `aria-labelledby`, or a visually-hidden `<span>`.
4. Verify the accessible name describes the purpose of the action (e.g., "Delete record", "Expand sidebar"), not the icon appearance (e.g., "trash icon").

**Pass Criteria:**
- Every icon-only interactive element has a descriptive accessible name.
- The accessible name conveys the purpose/function, not the icon's visual description.

**Fail Criteria:**
- Button accessible name is empty, is the icon character, or is a raw class name.
- axe reports `button-name` violation.

---

### TC-2: Landmark Regions Are Present and Have Unique, Descriptive Labels

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core with `landmark-unique` and `region` rules enabled.
2. Open DevTools Accessibility pane; verify the page's landmark tree includes `main`, `banner`, `navigation`, and `contentinfo` at minimum.
3. For pages with multiple `<nav>` or `<section>` elements, verify each has a unique `aria-label` or `aria-labelledby` that describes its specific purpose (e.g., "Primary navigation", "Breadcrumb navigation", "Sidebar navigation").
4. Activate NVDA; press `D` to navigate landmarks; confirm each landmark is announced with its type and label.

**Pass Criteria:**
- Page has required landmark regions: `main`, `banner`, `navigation`, `contentinfo`.
- All duplicate landmark types have unique, descriptive labels.
- Screen reader landmark navigation exposes all regions with meaningful names.

**Fail Criteria:**
- Multiple `<nav>` elements share no label or share the same label.
- axe reports `landmark-unique` violation.
- Entire page content sits in an unlabelled `<div>` with no landmarks.

---

### TC-3: Custom Widget Roles Accurately Describe Component Purpose

**Method:** Manual + Screen Reader
**Platform:** PCF / Power Pages

**Steps:**
1. Identify all custom interactive widgets: tab panels, accordions, carousels, custom dropdowns, date pickers, color pickers.
2. Inspect each widget in DevTools Accessibility pane; verify the root element has an explicit ARIA role that matches its function: `role="tablist"`, `role="dialog"`, `role="menu"`, `role="combobox"`, etc.
3. Verify child elements have matching roles: `role="tab"`, `role="menuitem"`, `role="option"`.
4. Activate NVDA; interact with each widget and confirm the announced role matches the widget's visual function.

**Pass Criteria:**
- Each custom widget has a defined ARIA role that accurately reflects its purpose.
- Child components within composite widgets have appropriate child roles.
- Screen reader announces the correct widget type on focus.

**Fail Criteria:**
- A custom dropdown is implemented as styled `<div>` elements with `role="button"` on the trigger but no `role="listbox"` or `role="menu"` on the options container.
- Accordion panels have no role, making them indistinguishable from generic sections.

---

### TC-4: Repeated Section Patterns Are Consistently Identified

**Method:** Manual
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Identify repeated structural patterns (e.g., card grids, record lists, dashboard widgets).
2. Verify each repeating item uses consistent ARIA roles and landmark or grouping roles: `role="article"` for card items, `role="list"` + `role="listitem"` for record lists, `role="region"` with a unique `aria-labelledby` for labelled dashboard sections.
3. Confirm screen reader users can distinguish individual items from each other through their accessible names and roles.
4. Verify the pattern is identical across all instances (no inconsistency between first and subsequent items).

**Pass Criteria:**
- All instances of a repeated pattern use the same role and labelling strategy.
- Each item in a list or card grid has a unique accessible name.

**Fail Criteria:**
- First card in a grid has `role="article"` but subsequent cards are plain `<div>` elements.
- All cards have the same accessible name (e.g., all labelled "Card") with no distinguishing information.

---

### TC-5: Navigation Links and Controls Expose Their Current State

**Method:** Manual + Screen Reader
**Platform:** All / Power Pages / PCF

**Steps:**
1. Navigate to primary navigation and any tab-based navigation; identify the currently active page or tab.
2. Inspect the active item: verify it has `aria-current="page"` (for navigation links), `aria-current="true"`, or `aria-selected="true"` (for tabs/tree items) as appropriate.
3. Activate screen reader; move focus to the navigation; confirm the active or current item is announced with its state (e.g., "Home, current page" or "Reports tab, selected").
4. Confirm inactive items do not have `aria-current` or `aria-selected="true"`.

**Pass Criteria:**
- Active navigation link has `aria-current="page"`.
- Active tab has `aria-selected="true"`.
- Screen reader announces the active state as part of the element's description.

**Fail Criteria:**
- Active navigation item is distinguished only by a visual CSS class with no ARIA state attribute.
- All tab items have `aria-selected="false"` because the active state is toggled via a CSS class only.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 1.3.6 Identify Purpose
import { axe, toHaveNoViolations } from 'jest-axe';
import { render, screen } from '@testing-library/react';
import { AppShell } from './AppShell';

expect.extend(toHaveNoViolations);

it('passes axe landmark and region checks for identify purpose (1.3.6)', async () => {
  const { container } = render(<AppShell />);
  const results = await axe(container, {
    rules: {
      'landmark-unique': { enabled: true },
      'region': { enabled: true },
      'button-name': { enabled: true },
    },
  });
  expect(results).toHaveNoViolations();
});

it('active navigation item has aria-current="page"', () => {
  render(<AppShell currentPath="/dashboard" />);
  const activeLink = screen.getByRole('link', { name: /dashboard/i });
  expect(activeLink).toHaveAttribute('aria-current', 'page');
});

it('icon-only buttons have descriptive accessible names', () => {
  const { container } = render(<AppShell />);
  const iconButtons = container.querySelectorAll('button[aria-label]');
  iconButtons.forEach((btn) => {
    expect(btn.getAttribute('aria-label')?.length).toBeGreaterThan(3);
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Icon-Only Buttons Expose Purpose via ARIA Label | Automated + Manual | [ ] | [ ] |
| TC-2 | Landmark Regions Are Present and Uniquely Labelled | Automated + Manual | [ ] | [ ] |
| TC-3 | Custom Widget Roles Accurately Describe Purpose | Manual + Screen Reader | [ ] | [ ] |
| TC-4 | Repeated Section Patterns Are Consistently Identified | Manual | [ ] | [ ] |
| TC-5 | Navigation Links Expose Their Current State | Manual + Screen Reader | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App controls with a blank `AccessibleLabel` property are announced only as their control type (e.g., "Button"); the purpose is completely opaque to screen reader users. All interactive controls must have a non-blank `AccessibleLabel`.
- **Model-Driven / Power Pages:** Auto-generated portals produce generic `<div class="col-md-4">` structures with no landmark roles or ARIA labels. Custom portal templates must add `role` and `aria-label` attributes to all meaningful sections.
- **PCF / React:** Fluent UI `CommandBar` icon-only items require the `iconOnly` prop combined with `ariaLabel` to expose the button purpose; omitting `ariaLabel` results in an empty accessible name.

---

## Remediation on Failure

- Add `aria-label` or `aria-labelledby` to all icon-only interactive controls with descriptive action text, not icon descriptions (technique ARIA6, ARIA14).
- Add landmark roles to all major page regions and provide unique `aria-label` values on duplicate landmark types (technique ARIA11).
- Apply explicit ARIA roles to all custom widgets and ensure child roles are consistent with the parent composite widget role (technique ARIA4, ARIA5).
- Add `aria-current="page"` to the active navigation link and `aria-selected="true"` to active tab/tree items; do not rely solely on CSS class changes to communicate state (technique ARIA22).
