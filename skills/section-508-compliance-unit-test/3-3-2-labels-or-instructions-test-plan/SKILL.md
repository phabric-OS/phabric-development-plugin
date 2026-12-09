---
name: 3-3-2-labels-or-instructions-test-plan
description: Unit test plan for WCAG 2.2 SC 3.3.2 Labels or Instructions — verify labels or instructions are provided when user input is required. Level A.
metadata:
    author: Travis Sykes
    version: 1.0
    category: wcag
    tags: [wcag, section 508, acessibility]
---

# Unit Test Plan — SC 3.3.2: Labels or Instructions (Level A)

## Test Objective

Verify that every form control requiring user input has an associated programmatic label or visible instruction, that required fields are clearly marked, and that format expectations are communicated before the user interacts with the field — so users understand what is expected before submitting.

## Skill Reference

→ [`skills/section-508-compliance/3-3-2-labels-or-instructions/SKILL.md`](../section-508-compliance/3-3-2-labels-or-instructions/SKILL.md)

## Prerequisites

| Item | Requirement |
|---|---|
| Application state | Deployed to test environment with all form controls rendered |
| Tools — Automated | axe-core 4.x with `label`, `label-title-only` rules enabled |
| Tools — Screen Reader | NVDA + Firefox or JAWS + Chrome (Windows); VoiceOver + Safari (macOS/iOS) |
| Tools — Visual | Browser DevTools — Accessibility panel |
| Test data | Forms with text inputs, selects, checkboxes, radio groups, date pickers, file uploads, and textarea controls |

---

## Test Cases

### TC-1: Every Form Control Has a Programmatic Label

**Method:** Automated
**Platform:** All / Canvas App / Power Pages / PCF

**Steps:**
1. Run axe-core scan on all form pages with `label` rule enabled.
2. For each input, select, textarea, inspect the accessible name via DevTools Accessibility panel or `input.labels[0]?.textContent` / `input.getAttribute('aria-label')` / `input.getAttribute('aria-labelledby')`.
3. Verify every control has a non-empty accessible name.
4. Confirm placeholder text alone is NOT the only labeling mechanism (placeholder disappears on input).

**Pass Criteria:**
- Every form control has a non-empty accessible name via `<label>`, `aria-label`, or `aria-labelledby`.
- axe `label` rule reports no violations.
- No control relies solely on placeholder text for its label.

**Fail Criteria:**
- axe reports `label` violations for any input.
- A control's only identifiable text is the placeholder, which disappears when the user begins typing.

---

### TC-2: Required Fields Are Clearly Indicated

**Method:** Manual / Automated
**Platform:** All

**Steps:**
1. Identify all required form fields.
2. Verify each required field has at least one of:
   a. An asterisk (*) with a legend explaining "* Required" visible on the page.
   b. The word "Required" or "(required)" as part of the visible label or accessible name.
   c. `aria-required="true"` or `required` HTML attribute set on the input.
3. Confirm the "required" indicator is present BEFORE the field is submitted (not only shown as an error after submission).

**Pass Criteria:**
- Required fields are marked with a visual indicator AND `aria-required="true"` or HTML `required` attribute.
- A page-level legend explains the required field indicator before the first required field.

**Fail Criteria:**
- Required fields are only identifiable after form submission fails (no pre-submission indication).
- `aria-required` or `required` attribute is absent; screen readers cannot detect required state.

---

### TC-3: Format Instructions Are Provided for Expected Input Formats

**Method:** Manual / Visual Inspection
**Platform:** All / Power Pages / PCF

**Steps:**
1. Identify form fields with specific format requirements (date, phone number, ZIP code, account number, file type/size).
2. Verify format instructions are visible immediately adjacent to the field (e.g., "MM/DD/YYYY" for date fields, "(XXX) XXX-XXXX" for phone).
3. Confirm format instructions are programmatically associated with the field via `aria-describedby` so screen readers announce them.
4. Verify instructions appear before the user enters the field (not only after an error).

**Pass Criteria:**
- Format instructions are visible on screen adjacent to the field before user interaction.
- Instructions are linked via `aria-describedby` and announced by screen readers on field focus.

**Fail Criteria:**
- Date field shows only a calendar icon with no format instruction text.
- Format hint is in a tooltip only revealed on hover, not available on keyboard focus or via `aria-describedby`.

---

### TC-4: Radio Button and Checkbox Groups Have Group Labels

**Method:** Automated / Manual
**Platform:** All / Canvas App / Power Pages

**Steps:**
1. Identify all radio button groups and checkbox groups on the page.
2. Verify each group is wrapped in a `<fieldset>` with a `<legend>` providing the group label, OR uses `role="group"` with `aria-labelledby` referencing a group heading.
3. Run axe-core scan; confirm no `label` violations for grouped controls.
4. With NVDA, navigate to a radio group; confirm the screen reader announces the group label before each individual radio option.

**Pass Criteria:**
- Every radio/checkbox group has a programmatic group label via `<fieldset>/<legend>` or `role="group"` + `aria-labelledby`.
- Screen reader announces group label when entering the group.

**Fail Criteria:**
- Radio buttons have individual labels but no group label; users cannot understand what they are choosing between.
- Group label is a visible heading with no programmatic association to the group.

---

### TC-5: Canvas App AccessibleLabel Property Is Set on All Input Controls

**Method:** Code Review / Manual
**Platform:** Canvas App

**Steps:**
1. Open the Canvas App in Power Apps Studio.
2. For each input control (TextInput, Dropdown, DatePicker, Toggle, Slider, Rating), review the `AccessibleLabel` property.
3. Verify `AccessibleLabel` is set to a non-empty, descriptive string that does not duplicate the hint text verbatim.
4. For required fields, verify `AccessibleLabel` includes "(required)" or the formula dynamically appends it.
5. Test in Play mode with a screen reader: confirm each control announces its label on focus.

**Pass Criteria:**
- Every Canvas App input control has a non-empty `AccessibleLabel`.
- Required fields include required indication in the `AccessibleLabel`.

**Fail Criteria:**
- `AccessibleLabel` is left empty (default) for any input control.
- `AccessibleLabel` is set to a generic value like "Input1" or "TextInput2".

---

## Automated Test Pattern

```tsx
// axe-core — SC 3.3.2 Labels or Instructions
import { axe, toHaveNoViolations } from 'jest-axe';
import { render, screen } from '@testing-library/react';
import RegistrationForm from './RegistrationForm';

expect.extend(toHaveNoViolations);

describe('SC 3.3.2 — Labels or Instructions', () => {
  it('passes axe label and label-title-only rules', async () => {
    const { container } = render(<RegistrationForm />);
    const results = await axe(container, {
      rules: {
        label: { enabled: true },
        'label-title-only': { enabled: true },
      },
    });
    expect(results).toHaveNoViolations();
  });

  it('required fields have aria-required="true"', () => {
    const { container } = render(<RegistrationForm />);
    const requiredInputs = container.querySelectorAll('[required], [aria-required="true"]');
    expect(requiredInputs.length).toBeGreaterThan(0);
  });

  it('date field has format instruction linked via aria-describedby', () => {
    render(<RegistrationForm />);
    const dateInput = screen.getByRole('textbox', { name: /date of birth/i });
    const describedById = dateInput.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();
    const hint = document.getElementById(describedById!);
    expect(hint?.textContent).toMatch(/MM\/DD\/YYYY|date format/i);
  });

  it('radio group has a fieldset with legend', () => {
    const { container } = render(<RegistrationForm />);
    const fieldset = container.querySelector('fieldset');
    expect(fieldset).toBeInTheDocument();
    expect(fieldset?.querySelector('legend')).toBeInTheDocument();
  });
});
```

---

## Acceptance Criteria Summary

| TC ID | Title | Method | Pass | Fail |
|---|---|---|---|---|
| TC-1 | Every Form Control Has a Programmatic Label | Automated | [ ] | [ ] |
| TC-2 | Required Fields Are Clearly Indicated | Manual/Automated | [ ] | [ ] |
| TC-3 | Format Instructions Provided and Programmatically Associated | Manual/Visual | [ ] | [ ] |
| TC-4 | Radio/Checkbox Groups Have Group Labels | Automated/Manual | [ ] | [ ] |
| TC-5 | Canvas App AccessibleLabel Set on All Controls | Code Review/Manual | [ ] | [ ] |

---

## Common Failure Patterns — Power Platform

- **Canvas Apps:** `AccessibleLabel` is empty by default on all Canvas App controls and must be manually set; most Canvas Apps shipped without this property configured, leaving all inputs unlabeled for screen readers.
- **Model-Driven / Power Pages:** Power Pages Dataverse forms use field display names as labels but custom PCF fields substituted on forms may not inherit the label association, breaking the programmatic label link.
- **PCF / React:** PCF input components that render a custom `<div>` as the interactive control (instead of a native `<input>`) may not receive the label association from the surrounding form framework; use `role="textbox"` with `aria-label` or associate a `<label>` via `htmlFor` pointing to a focusable inner element.

---

## Remediation on Failure

- Set `AccessibleLabel` property on every Canvas App input control using the formula `"[Field Name] (required)"` for required fields or `"[Field Name]"` for optional fields (Technique G131, ARIA9).
- For Power Pages forms, verify every `<input>` has a corresponding `<label for="...">` or `aria-label` in the rendered HTML; update form templates or add `aria-label` via JavaScript if the framework does not produce correct label associations.
- Wrap all related radio/checkbox sets in `<fieldset>/<legend>` pairs or use `role="group"` with `aria-labelledby`; this applies to both native HTML and PCF custom group controls (Technique H71).
- Add format hint elements with `id` attributes and reference them from the input's `aria-describedby`; position hint text visually adjacent to the field and before any error message (Technique G184).
