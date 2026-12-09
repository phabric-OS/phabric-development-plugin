---
name: 2-4-6-headings-and-labels-test-plan
description: Unit test plan for WCAG 2.2 SC 2.4.6 Headings and Labels — verify headings and form labels are descriptive of their associated content or control. Level AA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 2.4.6: Headings and Labels (Level AA)

## Test Objective

Verify that every heading element describes the content of its section, every form label uniquely identifies the control it is associated with, and no placeholder text serves as a substitute for a persistent visible label — ensuring users can predict content from headings alone and understand form field requirements without interacting with them.

## Skill Reference

→ [`skills/section-508-compliance/2-4-6-headings-and-labels/SKILL.md`](../section-508-compliance/2-4-6-headings-and-labels/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed with representative page content including multi-section articles and data-entry forms |
| Tools — Automated | axe-core 4.x (structural heading checks); no axe rule tests descriptiveness — manual review required |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools (Chrome/Edge), headings panel in Accessibility Insights or browser accessibility tree |
| Test data | Multi-section content page; multi-field data-entry form with at least 8 fields; page with a data grid |

---

## Test Cases

### TC-1: Heading Text Describes Associated Section Content

**Method:** Manual — Content Review  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Open the target page and extract all heading elements (`h1`–`h6`) via DevTools: `document.querySelectorAll('h1,h2,h3,h4,h5,h6')`.
2. For each heading, read only the heading text without reading the section body.
3. Determine whether the heading text accurately predicts the section content.
4. Flag headings that are generic: "Section", "Details", "Info", "Content", "Block 1", or repeated text appearing under multiple headings.

**Pass Criteria:**
- Every heading uniquely describes the content of its associated section.
- A user reading only the heading list can build an accurate mental model of the page.

**Fail Criteria:**
- Heading text is generic or identical across different sections of the page.
- Heading text describes something different from the section content below it.
- Heading text is entirely absent (empty `<h2></h2>`).

---

### TC-2: Form Labels Uniquely Identify Their Associated Controls

**Method:** Manual — Content Review  
**Platform:** All / Power Pages Forms / Canvas App

**Steps:**
1. Load a data-entry form page.
2. List all visible form labels and their associated input fields.
3. For each label, confirm it specifically names what data is expected (e.g., "Business Email Address" not just "Email", "Date of Birth (DD/MM/YYYY)" not just "Date").
4. Verify no two different input fields share the same label text without additional differentiation.

**Pass Criteria:**
- Each form label uniquely identifies its input and describes the expected format or scope where relevant.
- No two different fields share an identical label.

**Fail Criteria:**
- Multiple fields are labeled identically (e.g., two fields both labeled "Name" in the same form).
- Label text is so generic it does not identify the specific data required (e.g., "Field 1", "Input").

---

### TC-3: No Placeholder-Only Labels

**Method:** Manual + Automated  
**Platform:** All / PCF / Power Pages

**Steps:**
1. Query all inputs: `document.querySelectorAll('input, textarea, select')`.
2. For each input, check: does a visible `<label>` element (or `aria-label` / `aria-labelledby`) exist that persists when the field has content?
3. Identify inputs where `placeholder` attribute provides the only label-like text.
4. Clear any pre-filled input values and observe whether a visible, persistent label is present.

**Pass Criteria:**
- Every input has a visible persistent label that does not disappear when the user types.
- Placeholder text may supplement (but does not substitute for) a visible persistent label.

**Fail Criteria:**
- Input field has only a `placeholder` attribute and no `<label>`, `aria-label`, or `aria-labelledby`.
- The placeholder disappears on focus/input leaving the user without guidance on the field's purpose.

---

### TC-4: Data Grid Column Headers Are Descriptive

**Method:** Manual  
**Platform:** Model-Driven / PCF Grid / Power Pages Entity List

**Steps:**
1. Load a page containing a data grid or table.
2. Read each column header (`<th>` or `role="columnheader"`) text.
3. Verify each header uniquely identifies the data in its column.
4. Confirm abbreviated headers have a `title` or `aria-label` with the full description.

**Pass Criteria:**
- Each column header text clearly describes the column's data content.
- Abbreviations are explained via `title` attribute or are universally understood.

**Fail Criteria:**
- Column header is "Col1", "Field", or an internal system field name not meaningful to users.
- Two columns have identical header text containing different data.

---

### TC-5: Screen Reader Heading Navigation Reveals Page Structure

**Method:** Manual — Screen Reader  
**Platform:** All / Power Pages / Model-Driven

**Steps:**
1. Open the page with NVDA or JAWS active.
2. Open the headings list (NVDA: Insert+F7 → Headings; JAWS: Insert+F6).
3. Read through the entire headings list.
4. Verify that from the headings list alone, a screen reader user can understand the page's structure and navigate to any major section.

**Pass Criteria:**
- Headings list accurately reflects the page's sections in a logical hierarchy.
- Every major content area is represented by at least one heading.

**Fail Criteria:**
- Headings list is empty (no heading elements on the page).
- Headings list contains only one entry (typically the page `<h1>`) with no section-level headings.
- Multiple headings have identical text, making section navigation ambiguous.

---

## Automated Test Pattern

```tsx
// axe-core automated scan + jest-dom label checks — 2.4.6 Headings and Labels
import { axe } from 'jest-axe';
import { render, screen } from '@testing-library/react';
import { DataEntryForm } from './DataEntryForm';

it('passes axe heading-order check for SC 2.4.6', async () => {
  const { container } = render(<DataEntryForm />);
  const results = await axe(container, {
    rules: {
      'heading-order': { enabled: true },
      'label': { enabled: true },
      'label-title-only': { enabled: true }
    }
  });
  expect(results).toHaveNoViolations();
});

it('no input relies solely on placeholder for its label', () => {
  const { container } = render(<DataEntryForm />);
  const inputs = container.querySelectorAll('input[placeholder], textarea[placeholder]');
  inputs.forEach(input => {
    const hasLabel = input.labels?.length > 0 ||
      input.getAttribute('aria-label') ||
      input.getAttribute('aria-labelledby');
    expect(hasLabel).toBeTruthy();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Heading Text Describes Section Content | Manual | [ ] | [ ] |
| TC-2 | Form Labels Uniquely Identify Controls | Manual | [ ] | [ ] |
| TC-3 | No Placeholder-Only Labels | Manual + Automated | [ ] | [ ] |
| TC-4 | Data Grid Column Headers Are Descriptive | Manual | [ ] | [ ] |
| TC-5 | Screen Reader Heading Navigation Reveals Structure | Manual (Screen Reader) | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Control labels default to the Dataverse field's schema name (e.g., `cr5f3_businessemail`). Override with a human-readable label in the Label property; set the AccessibleLabel to the full descriptive name.
- **Model-Driven / Power Pages:** Dataverse entity form field labels inherit column display names. Ensure display names are descriptive end-user terms, not developer schema names. Use form editor to override label text per form.
- **PCF / React:** Custom PCF components often omit `<label>` elements in favour of `placeholder` attributes only. Add `<label htmlFor={inputId}>` with a descriptive string and connect via matching `id` on the input element.

---

## Remediation on Failure

- Replace generic heading text with specific descriptive titles that predict the section content (Technique G130).
- Add persistent visible `<label>` elements to all form inputs; remove reliance on `placeholder` as the sole labelling mechanism (Technique H44, G131).
- For repeated fields (e.g., address line 1 for "Billing" and "Shipping"), distinguish labels explicitly: "Billing Address Line 1" vs "Shipping Address Line 1" (Technique G131).
- Audit all Dataverse column display names used as auto-generated form labels, replacing schema names with plain-language descriptions (Power Platform: Form Editor label override).
