---
name: 1-3-1-info-and-relationships-test-plan
description: Unit test plan for WCAG 2.2 SC 1.3.1 Info and Relationships — verify that visual structure and relationships are programmatically determinable via semantic markup or ARIA. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 1.3.1: Info and Relationships (Level A)

## Test Objective

All information, structure, and relationships conveyed through visual presentation (headings, lists, tables, forms, groups, required fields) must be determinable programmatically through semantic HTML or ARIA roles and attributes so that assistive technology can expose them equivalently.

## Skill Reference

→ [`skills/section-508-compliance/1-3-1-info-and-relationships/SKILL.md`](../section-508-compliance/1-3-1-info-and-relationships/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative content including forms, data tables, and multi-section pages |
| Tools — Automated | axe-core 4.x / axe DevTools browser extension |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge), HeadingsMap browser extension |
| Test data | Pages containing: form with required fields, data table with row/column headers, ordered/unordered list, page with multiple landmark regions, grouped radio buttons |

---

## Test Cases

### TC-1: Heading Hierarchy Is Conveyed via Semantic Markup

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Install and activate the HeadingsMap extension; open the target page and review the heading outline.
2. Run axe-core with `heading-order` rule enabled.
3. Inspect the DOM: verify visual headings use `<h1>`–`<h6>` elements or `role="heading"` with `aria-level`; verify no heading levels are skipped.
4. Activate NVDA; press `H` to navigate by headings; confirm every visual section heading is announced at the correct heading level.

**Pass Criteria:**
- All visual headings are implemented as `<h1>`–`<h6>` or `role="heading"` with the appropriate `aria-level`.
- No heading levels are skipped (e.g., jumping from `<h2>` to `<h4>`).
- Screen reader heading navigation reflects the visual hierarchy.

**Fail Criteria:**
- Visual headings are styled `<div>` or `<p>` elements with no heading role.
- Heading levels are skipped or decorative text is marked as a heading.
- axe reports a `heading-order` violation.

---

### TC-2: Data Tables Have Properly Associated Headers

**Method:** Automated + Manual
**Platform:** All / Model-Driven / Power Pages / PCF

**Steps:**
1. Locate all data tables (not layout tables) in the application.
2. Run axe-core with `scope-attr-valid`, `td-headers-attr`, and `th-has-data-cells` rules.
3. Inspect each `<th>` for `scope="col"` or `scope="row"` as appropriate; verify complex tables use `id`/`headers` association.
4. Activate JAWS; navigate into a table cell and confirm JAWS announces the corresponding row and column header before the cell data.

**Pass Criteria:**
- All `<th>` elements have a `scope` attribute (`col`, `row`, `colgroup`, or `rowgroup`).
- Complex tables with multi-level headers use explicit `id`/`headers` association.
- Screen reader announces header context when entering each data cell.

**Fail Criteria:**
- Data tables use `<td>` for headers without `scope` or `role="columnheader"`.
- axe reports `scope-attr-valid` or `th-has-data-cells` violations.

---

### TC-3: Form Inputs Are Programmatically Associated with Their Labels

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF / Canvas App

**Steps:**
1. Run axe-core with `label` and `label-title-only` rules enabled on every form.
2. For each form input, inspect the DOM: verify `<label for="[id]">` matches the input `id`, or that `aria-labelledby` or `aria-label` is present.
3. Tab through the form with keyboard only; confirm screen reader announces the label immediately when each input receives focus.
4. For `title`-only labels, flag as marginal pass — `title` alone does not meet the label association standard for SC 1.3.1.

**Pass Criteria:**
- Every visible input (text, select, checkbox, radio) has a programmatically associated label via `<label for>`, `aria-label`, or `aria-labelledby`.
- Screen reader announces the full label text when the input receives focus.

**Fail Criteria:**
- Input has only placeholder text (not a label substitute) and no other label mechanism.
- axe reports a `label` violation.
- `title` attribute is the only labelling mechanism (acceptable per HTML but insufficient for complex contexts).

---

### TC-4: Required Fields Are Marked Programmatically

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Locate all required form fields; verify they have `aria-required="true"` or the native `required` attribute.
2. Confirm visual required indicator (asterisk, "required" text) is present AND supplemented by the programmatic attribute.
3. Run axe-core; review for inputs that are visually required but lack `aria-required`.
4. Tab to a required field using NVDA; confirm the screen reader announces "required" as part of the field's accessible description.

**Pass Criteria:**
- All required inputs have `required` or `aria-required="true"`.
- Screen reader announces the field as required without user needing to identify it by color or asterisk alone.

**Fail Criteria:**
- Required status conveyed only by a red asterisk with no programmatic attribute.
- `aria-required="false"` set on a required field by mistake.

---

### TC-5: Landmark Regions Are Present and Uniquely Labelled

**Method:** Automated + Manual
**Platform:** All / Power Pages / PCF

**Steps:**
1. Run axe-core with `region` and `landmark-one-main` rules enabled.
2. Open DevTools Accessibility pane; confirm the page has at minimum: one `<main>` (or `role="main"`), a `<header>` / `role="banner"`, and `<nav>` / `role="navigation"`.
3. If multiple `<nav>` or `<section>` elements exist, verify each has a unique `aria-label` or `aria-labelledby`.
4. Activate NVDA; press `D` to cycle through landmark regions; confirm all major page sections are reachable and labelled.

**Pass Criteria:**
- Page contains `main`, `banner`, and at least one `navigation` landmark.
- Duplicate landmark types (e.g., two `<nav>` elements) have unique accessible labels.
- Screen reader landmark navigation exposes all major page regions.

**Fail Criteria:**
- All content is in a generic `<div>` with no landmark structure.
- axe reports `region` or `landmark-one-main` violations.
- Multiple `<nav>` elements share no distinguishing labels.

---

## Automated Test Pattern

```tsx
// axe-core automated scan — 1.3.1 Info and Relationships
import { axe, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';
import { UserForm } from './UserForm';

expect.extend(toHaveNoViolations);

it('passes axe accessibility check for info and relationships (1.3.1)', async () => {
  const { container } = render(<UserForm />);
  const results = await axe(container, {
    rules: {
      'label': { enabled: true },
      'label-title-only': { enabled: true },
      'region': { enabled: true },
      'scope-attr-valid': { enabled: true },
      'td-headers-attr': { enabled: true },
      'th-has-data-cells': { enabled: true },
      'heading-order': { enabled: true },
    },
  });
  expect(results).toHaveNoViolations();
});

it('associates required fields programmatically', () => {
  const { getByLabelText } = render(<UserForm />);
  const emailInput = getByLabelText(/email address/i);
  expect(emailInput).toHaveAttribute('aria-required', 'true');
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Heading Hierarchy Is Conveyed via Semantic Markup | Automated + Manual | [ ] | [ ] |
| TC-2 | Data Tables Have Properly Associated Headers | Automated + Manual | [ ] | [ ] |
| TC-3 | Form Inputs Are Programmatically Associated with Labels | Automated + Manual | [ ] | [ ] |
| TC-4 | Required Fields Are Marked Programmatically | Automated + Manual | [ ] | [ ] |
| TC-5 | Landmark Regions Are Present and Uniquely Labelled | Automated + Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App controls do not emit semantic HTML; heading-like text uses Label controls with no heading role. Use the `AccessibleLabel` property and document the intended heading structure for screen-reader testing; true heading hierarchy requires a custom PCF component.
- **Model-Driven / Power Pages:** Dataverse-generated forms often use `<div>` wrappers with visual labels that lack `for`/`id` binding. Required fields may only indicate requirement via a red asterisk CSS class without `aria-required`.
- **PCF / React:** React components must use native `<label>` or ARIA associations explicitly. Fluent UI `TextField` passes label correctly when `label` prop is set; custom wrappers that bypass the Fluent component must replicate the association manually.

---

## Remediation on Failure

- Replace visual-only heading styling with `<h1>`–`<h6>` elements (technique H42) or add `role="heading" aria-level="[n]"` to non-heading elements used as headings (technique ARIA12).
- Add `scope` attributes to all `<th>` elements (technique H63); for complex tables, use explicit `headers`/`id` pairing (technique H43).
- Bind every `<input>` to a `<label>` via matching `for`/`id` (technique H44) or apply `aria-labelledby` pointing to a visible label element (technique ARIA16).
- Add `aria-required="true"` to all required inputs alongside the visual asterisk indicator; in Power Pages portal forms, override the Dataverse form renderer with a custom template that injects the attribute.
