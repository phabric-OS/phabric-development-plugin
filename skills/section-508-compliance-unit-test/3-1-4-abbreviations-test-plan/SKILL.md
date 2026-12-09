---
name: 3-1-4-abbreviations-test-plan
description: Unit test plan for WCAG 2.2 SC 3.1.4 Abbreviations — verify a mechanism exists to identify expanded forms or meanings of abbreviations and acronyms. Level AAA.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.1.4: Abbreviations (Level AAA)

## Test Objective

Verify that every abbreviation, acronym, and initialism on each page has an accessible mechanism to reveal its expanded form — whether through `<abbr title="...">`, first-use parenthetical expansion, a linked abbreviation list, or a glossary — and that the mechanism is operable by keyboard and screen reader users.

## Skill Reference

→ [`skills/section-508-compliance/3-1-4-abbreviations/SKILL.md`](../section-508-compliance/3-1-4-abbreviations/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with representative content |
| Tools — Automated | axe-core 4.x (general scan); no direct axe rule — supplement with custom DOM query |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools; abbreviation inventory spreadsheet |
| Test data | Page content containing abbreviations, acronyms, and initialisms; an accessible abbreviation list or glossary page |

---

## Test Cases

### TC-1: abbr Elements Have Non-Empty title Attributes

**Method:** Automated / Manual
**Platform:** All / Power Pages

**Steps:**
1. Query the DOM for all `<abbr>` elements: `document.querySelectorAll('abbr')`.
2. For each element, assert that the `title` attribute is present and non-empty.
3. Verify the `title` value is the full expanded form of the abbreviation, not a synonym or partial expansion.

**Pass Criteria:**
- Every `<abbr>` element has a non-empty `title` containing the expanded form.
- No `<abbr>` element has `title=""` or a missing `title` attribute.

**Fail Criteria:**
- `<abbr>` element is present without a `title` attribute or with an empty `title`.
- `title` value is the abbreviation itself repeated (e.g., `<abbr title="HTML">HTML</abbr>`).

---

### TC-2: First-Use Expansion in Parentheses for Abbreviations Without abbr

**Method:** Manual / Content Review
**Platform:** All

**Steps:**
1. Scan page content for abbreviations and acronyms (e.g., "API", "SLA", "MFA") that are not wrapped in `<abbr>` elements.
2. Locate the first occurrence of each such abbreviation on the page.
3. Verify the first occurrence is followed by the expanded form in parentheses (e.g., "API (Application Programming Interface)").
4. Confirm subsequent uses on the same page do not require re-expansion.

**Pass Criteria:**
- Every abbreviation not using `<abbr>` has a parenthetical expansion on its first occurrence.
- The expanded form is correct and complete.

**Fail Criteria:**
- Abbreviations appear throughout the page without any expansion mechanism.
- The only expansion is in the page title or metadata, not visible in body content.

---

### TC-3: abbr title Is Read by Screen Readers

**Method:** Manual — Screen Reader
**Platform:** All

**Steps:**
1. Open a page containing `<abbr title="...">` elements with NVDA + Firefox or JAWS + Chrome.
2. Navigate to each `<abbr>` element using virtual cursor (arrow keys).
3. Verify the screen reader announces the expanded form (from `title`) rather than the abbreviation alone.
4. Test with VoiceOver + Safari on macOS.

**Pass Criteria:**
- NVDA/JAWS announces the `title` text when focus lands on or passes through the `<abbr>` element.
- VoiceOver reads the expanded form.

**Fail Criteria:**
- Screen reader only reads the abbreviated text; `title` content is not announced.
- `title` attribute is empty or missing, so no expansion is available.

---

### TC-4: Abbreviation List or Glossary Is Available and Accessible

**Method:** Manual / Keyboard Navigation
**Platform:** Power Pages

**Steps:**
1. Verify a dedicated abbreviation list or glossary page exists and is linked from the primary navigation or a persistent help link.
2. Navigate to the abbreviation list using keyboard only.
3. Confirm the list is structured as a `<dl>` (definition list) or table with clear term/expansion columns.
4. Run axe-core on the abbreviation list page; confirm no violations.

**Pass Criteria:**
- An abbreviation list or glossary page is linked and reachable by keyboard.
- The list uses semantic markup (`<dl>/<dt>/<dd>` or `<table>` with headers).
- axe-core reports no violations.

**Fail Criteria:**
- No abbreviation list or glossary exists anywhere on the site.
- The list is present but not linked from pages that use the abbreviations.
- List markup is non-semantic (e.g., plain `<div>` without any programmatic association).

---

### TC-5: Column Header Abbreviations in PCF / Model-Driven Grids Are Expanded

**Method:** Manual / Code Review
**Platform:** PCF / Model-Driven

**Steps:**
1. Identify data grid or table column headers that use abbreviations (e.g., "Qty", "ETA", "PO #").
2. Inspect each abbreviated column header in DevTools.
3. Verify the header cell uses `<abbr title="Quantity">Qty</abbr>` pattern, or the full label is provided via `aria-label` on the `<th>`.
4. With NVDA, navigate the table using Table Mode (Ctrl+Alt+arrow); confirm column headers are announced with full expansions.

**Pass Criteria:**
- Abbreviated column headers use `<abbr title="...">` or `aria-label` with the full expanded form.
- Screen reader announces the full expanded form when reading column headers.

**Fail Criteria:**
- Column headers use abbreviations with no `title`, `aria-label`, or `aria-labelledby` expansion.
- Screen reader reads only "Qty" or "ETA" without any expansion.

---

## Automated Test Pattern

```tsx
// jest-dom check — SC 3.1.4 Abbreviations
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import DataGrid from './DataGrid';

expect.extend(toHaveNoViolations);

describe('SC 3.1.4 — Abbreviations', () => {
  it('all abbr elements have non-empty title attributes', () => {
    const { container } = render(
      <p>
        The <abbr title="Application Programming Interface">API</abbr> response time SLA
        <abbr title="Service Level Agreement"> SLA</abbr> is 200ms.
      </p>
    );
    const abbrElements = container.querySelectorAll('abbr');
    abbrElements.forEach((el) => {
      const title = el.getAttribute('title');
      expect(title).toBeTruthy();
      expect(title).not.toBe(el.textContent?.trim());
    });
  });

  it('column header abbreviations have accessible expansions', () => {
    render(<DataGrid columns={[{ key: 'qty', header: 'Qty', fullName: 'Quantity' }]} rows={[]} />);
    const th = screen.getByRole('columnheader', { name: /Quantity/i });
    expect(th).toBeInTheDocument();
  });

  it('passes general axe scan on content with abbreviations', async () => {
    const { container } = render(
      <p>Use the <abbr title="Command Line Interface">CLI</abbr> to deploy.</p>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | abbr Elements Have Non-Empty title Attributes | Automated | [ ] | [ ] |
| TC-2 | First-Use Parenthetical Expansion for Non-abbr Abbreviations | Manual/Content Review | [ ] | [ ] |
| TC-3 | abbr title Read by Screen Readers | Manual — Screen Reader | [ ] | [ ] |
| TC-4 | Abbreviation List or Glossary Is Available and Accessible | Manual/Keyboard | [ ] | [ ] |
| TC-5 | Column Header Abbreviations in PCF/Model-Driven Are Expanded | Manual/Code Review | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** Canvas App text labels use abbreviations in column headers and button labels without any expansion mechanism because native Canvas controls do not support `<abbr>`; use a PCF wrapper or append full text to the `AccessibleLabel` property.
- **Model-Driven / Power Pages:** Model-Driven field labels are frequently abbreviated in the display name (e.g., "Acct Mgr" for "Account Manager"); these labels render as plain text with no `<abbr>` or aria expansion.
- **PCF / React:** PCF grid components rendering Dataverse view column headers output plain `<th>` text from the metadata display name without checking if the display name is an abbreviation.

---

## Remediation on Failure

- Wrap all abbreviations in `<abbr title="Full Expanded Form">ABBR</abbr>` in HTML content (Technique H28).
- For content authored in Power Pages rich-text fields, provide a CKEditor plugin or authoring guide requiring `<abbr>` tags for all abbreviations.
- For Model-Driven field labels, update the Display Name in the solution to use full words, or add a PCF column header component that outputs `<abbr>` based on a configurable expansion mapping.
- Publish an abbreviation glossary page accessible from the main navigation and from inline links at first-use occurrences of undeclared abbreviations (Technique G102).
